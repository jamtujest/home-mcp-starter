import { expect, test } from 'vitest'
import { type AuthInfo } from '@modelcontextprotocol/server'
import { createHomeMcpHttpHandler, serveHomeMcpRequest } from './http-mcp.ts'
import { type HomeMcpToolRegistry } from './tools.ts'

function createRegistry(): HomeMcpToolRegistry {
	return {
		list() {
			return [
				{
					name: 'ping',
					title: 'Ping',
					description: 'Return pong.',
					inputSchema: { type: 'object', properties: {} },
				},
			]
		},
		listHttp() {
			return [
				{
					name: 'ping',
					title: 'Ping',
					description: 'Return pong.',
					inputSchema: { type: 'object', properties: {} },
				},
			]
		},
		async call() {
			return {
				content: [{ type: 'text', text: 'pong' }],
			}
		},
	}
}

test('authorized Streamable HTTP initialize reaches the tool server', async () => {
	const handler = createHomeMcpHttpHandler({
		toolRegistry: createRegistry(),
		instructions: 'test home mcp',
	})
	const authInfo = {
		token: 'test-token',
		clientId: 'https://kody.codes/oauth/client-metadata.json',
		scopes: ['mcp'],
		expiresAt: Math.floor(Date.now() / 1000) + 3600,
		resource: new URL('https://home.example.com/mcp'),
	} satisfies AuthInfo
	const response = await serveHomeMcpRequest({
		request: new Request('https://home.example.com/mcp', {
			method: 'POST',
			headers: {
				Accept: 'application/json, text/event-stream',
				'Content-Type': 'application/json',
				'MCP-Protocol-Version': '2025-03-26',
			},
			body: JSON.stringify({
				jsonrpc: '2.0',
				id: 1,
				method: 'initialize',
				params: {
					protocolVersion: '2025-03-26',
					capabilities: {},
					clientInfo: { name: 'test', version: '0.0.0' },
				},
			}),
		}),
		handler,
		authInfo,
	})
	expect(response.status).toBeLessThan(500)
	const text = await response.text()
	expect(text).toContain('home-mcp-starter')
})
