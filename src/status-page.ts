import { type HomeMcpConfig } from './config.ts'
import { type HomeMcpToolRegistry } from './mcp/tools.ts'

export type HomeMcpHealthPayload = {
	ok: true
	mcpUrl: string
	toolCount: number
	serverId: string
}

const docsBaseUrl = 'https://github.com/kody-bot/home-mcp-starter/blob/main'

function escapeHtml(value: string) {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
}

export function createHealthPayload(input: {
	config: HomeMcpConfig
	tools: HomeMcpToolRegistry
}): HomeMcpHealthPayload {
	return {
		ok: true,
		mcpUrl: input.config.mcpUrl,
		toolCount: input.tools.list().length,
		serverId: input.config.serverId,
	}
}

export function renderStatusPage(input: {
	config: HomeMcpConfig
	tools: HomeMcpToolRegistry
}) {
	const health = createHealthPayload(input)
	return `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title>Home MCP</title>
	<style>
		:root { color-scheme: light dark; }
		body { font-family: ui-sans-serif, system-ui, sans-serif; margin: 2rem auto; max-width: 40rem; line-height: 1.5; padding: 0 1rem; }
		code { word-break: break-all; }
		ul { padding-left: 1.2rem; }
	</style>
</head>
<body>
	<main>
		<h1>Home MCP</h1>
		<p>This process is a Streamable HTTP MCP server you can connect to Kody.</p>
		<p>Public MCP URL: <code>${escapeHtml(health.mcpUrl)}</code></p>
		<p>Server id: <code>${escapeHtml(health.serverId)}</code> · Tools: ${String(health.toolCount)}</p>
		<h2>Docs</h2>
		<ul>
			<li><a href="${docsBaseUrl}/docs/getting-started.md">Getting started</a></li>
			<li><a href="${docsBaseUrl}/docs/connecting-kody.md">Connect to Kody</a></li>
			<li><a href="${docsBaseUrl}/docs/oauth-cimd.md">CIMD OAuth</a></li>
			<li><a href="${docsBaseUrl}/docs/adding-tools.md">Add tools</a></li>
			<li><a href="${docsBaseUrl}/README.md">README</a></li>
		</ul>
	</main>
</body>
</html>
`
}

export function handleStatusRequest(input: {
	request: Request
	config: HomeMcpConfig
	tools: HomeMcpToolRegistry
}): Response | null {
	const url = new URL(input.request.url)
	if (url.pathname === '/health') {
		if (input.request.method !== 'GET' && input.request.method !== 'HEAD') {
			return new Response('Method Not Allowed', { status: 405 })
		}
		return Response.json(createHealthPayload(input))
	}
	if (url.pathname === '/') {
		if (input.request.method !== 'GET' && input.request.method !== 'HEAD') {
			return new Response('Method Not Allowed', { status: 405 })
		}
		return new Response(renderStatusPage(input), {
			headers: { 'Content-Type': 'text/html; charset=utf-8' },
		})
	}
	return null
}
