import { pipeline } from 'node:stream/promises'
import { Readable, Transform } from 'node:stream'
import { type IncomingMessage, type ServerResponse } from 'node:http'

const hopByHopHeaderNames = new Set([
	'connection',
	'keep-alive',
	'proxy-connection',
	'transfer-encoding',
	'upgrade',
])

type RequestInitWithDuplex = RequestInit & {
	duplex?: 'half'
}

function hasRequestBody(method: string) {
	return method !== 'GET' && method !== 'HEAD'
}

function incomingBodyToWebStream(req: IncomingMessage) {
	const encoded = req.pipe(
		new Transform({
			transform(chunk, encoding, callback) {
				if (typeof chunk === 'string') {
					callback(
						null,
						Buffer.from(chunk, encoding === 'buffer' ? 'utf8' : encoding),
					)
					return
				}
				callback(null, chunk)
			},
		}),
	)
	return Readable.toWeb(encoded) as ReadableStream<Uint8Array>
}

export function nodeRequestToFetchRequest(
	req: IncomingMessage,
	publicBaseUrl: string,
): Request {
	const origin = new URL(publicBaseUrl)
	const incomingUrl = new URL(req.url ?? '/', origin)
	const url = new URL(`${incomingUrl.pathname}${incomingUrl.search}`, origin)
	const headers = new Headers()
	for (const [key, value] of Object.entries(req.headers)) {
		if (value == null) continue
		if (hopByHopHeaderNames.has(key.toLowerCase())) continue
		if (Array.isArray(value)) {
			for (const entry of value) headers.append(key, entry)
			continue
		}
		headers.set(key, value)
	}
	const method = req.method ?? 'GET'
	const init: RequestInitWithDuplex = {
		method,
		headers,
	}
	if (hasRequestBody(method)) {
		init.body = incomingBodyToWebStream(req)
		init.duplex = 'half'
	}
	return new Request(url, init)
}

export async function writeFetchResponse(
	res: ServerResponse,
	response: Response,
) {
	res.statusCode = response.status
	res.statusMessage = response.statusText
	const headers = new Headers(response.headers)
	headers.delete('transfer-encoding')
	for (const [key, value] of headers.entries()) {
		res.appendHeader(key, value)
	}
	if (!response.body) {
		res.end()
		return
	}
	await pipeline(
		Readable.fromWeb(response.body as import('node:stream/web').ReadableStream),
		res,
	)
}

export function createFetchRequestListener(input: {
	publicBaseUrl: string
	fetch: (request: Request) => Promise<Response>
}) {
	return function handleNodeRequest(req: IncomingMessage, res: ServerResponse) {
		void (async () => {
			try {
				const request = nodeRequestToFetchRequest(req, input.publicBaseUrl)
				const response = await input.fetch(request)
				await writeFetchResponse(res, response)
			} catch (error) {
				console.error('home-mcp-http-listener-error', error)
				if (res.headersSent) {
					res.destroy(error instanceof Error ? error : undefined)
					return
				}
				res.statusCode = 500
				res.setHeader('Content-Type', 'text/plain; charset=utf-8')
				res.end('Internal Server Error')
			}
		})()
	}
}
