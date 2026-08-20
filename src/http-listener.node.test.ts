import { type IncomingMessage } from 'node:http'
import { Readable } from 'node:stream'
import { expect, test } from 'vitest'
import { nodeRequestToFetchRequest } from './http-listener.ts'

function createIncoming(input: {
	method: string
	url: string
	headers?: IncomingMessage['headers']
	body?: string | Buffer
}) {
	const req = Readable.from(input.body ?? Buffer.alloc(0)) as IncomingMessage
	req.method = input.method
	req.url = input.url
	req.headers = input.headers ?? {}
	return req
}

test('maps a GET onto the public origin', () => {
	const request = nodeRequestToFetchRequest(
		createIncoming({
			method: 'GET',
			url: '/health',
			headers: { host: '127.0.0.1:4040' },
		}),
		'https://home.example.com',
	)
	expect(request.method).toBe('GET')
	expect(request.url).toBe('https://home.example.com/health')
})

test('converts a Node request with a body into a Fetch Request', async () => {
	const request = nodeRequestToFetchRequest(
		createIncoming({
			method: 'POST',
			url: '/authorize',
			headers: {
				host: '127.0.0.1:4040',
				'content-type': 'application/x-www-form-urlencoded',
			},
			body: Buffer.from('title=hello'),
		}),
		'http://127.0.0.1:4040',
	)
	expect(request.method).toBe('POST')
	expect(request.url).toBe('http://127.0.0.1:4040/authorize')
	expect(request.headers.get('content-type')).toBe(
		'application/x-www-form-urlencoded',
	)
	expect(await request.text()).toBe('title=hello')
})
