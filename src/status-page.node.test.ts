import { expect, test } from 'vitest'
import { createHomeNotesStore } from './notes.ts'
import { createHomeMcpToolRegistry } from './mcp/tools.ts'
import {
	createHealthPayload,
	handleStatusRequest,
	renderStatusPage,
} from './status-page.ts'
import { createTestHomeMcpConfig } from './test-config.ts'

function createTools() {
	const config = createTestHomeMcpConfig({
		notesPath: '/tmp/does-not-need-to-exist-for-status.json',
	})
	return {
		config,
		tools: createHomeMcpToolRegistry({
			config,
			notes: createHomeNotesStore({ notesPath: config.notesPath }),
		}),
	}
}

test('health payload reports ok, mcpUrl, toolCount, and serverId', () => {
	const { config, tools } = createTools()
	expect(createHealthPayload({ config, tools })).toEqual({
		ok: true,
		mcpUrl: 'https://home.example.com/mcp',
		toolCount: tools.list().length,
		serverId: 'default',
	})
})

test('status page includes the public MCP URL and docs links', () => {
	const { config, tools } = createTools()
	const html = renderStatusPage({ config, tools })
	expect(html).toContain('Home MCP')
	expect(html).toContain('https://home.example.com/mcp')
	expect(html).toContain('docs/connecting-kody.md')
})

test('handleStatusRequest serves / and /health', async () => {
	const { config, tools } = createTools()
	const home = handleStatusRequest({
		request: new Request('https://home.example.com/'),
		config,
		tools,
	})
	expect(home?.status).toBe(200)
	expect(home?.headers.get('Content-Type')).toContain('text/html')
	expect(await home?.text()).toContain('Home MCP')

	const health = handleStatusRequest({
		request: new Request('https://home.example.com/health'),
		config,
		tools,
	})
	expect(health?.status).toBe(200)
	expect(await health?.json()).toMatchObject({
		ok: true,
		mcpUrl: config.mcpUrl,
		serverId: 'default',
	})

	expect(
		handleStatusRequest({
			request: new Request('https://home.example.com/other'),
			config,
			tools,
		}),
	).toBeNull()
})
