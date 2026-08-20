import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, test } from 'vitest'
import { createHomeMcpApp } from './app.ts'
import { createTestHomeMcpConfig } from './test-config.ts'

function createApp() {
	const dataPath = mkdtempSync(path.join(tmpdir(), 'home-mcp-app-'))
	return createHomeMcpApp(
		createTestHomeMcpConfig({
			dataPath,
			dbPath: ':memory:',
			notesPath: path.join(dataPath, 'notes.json'),
		}),
	)
}

test('app handle serves health and the status page', async () => {
	const app = createApp()
	try {
		const health = await app.handle(
			new Request('https://home.example.com/health'),
		)
		expect(health.status).toBe(200)
		expect(await health.json()).toMatchObject({
			ok: true,
			mcpUrl: 'https://home.example.com/mcp',
			serverId: 'default',
		})

		const home = await app.handle(new Request('https://home.example.com/'))
		expect(home.status).toBe(200)
		expect(await home.text()).toContain('Home MCP')
	} finally {
		app.close()
	}
})

test('authorization metadata has CIMD and no registration_endpoint', async () => {
	const app = createApp()
	try {
		const response = await app.handle(
			new Request(
				'https://home.example.com/.well-known/oauth-authorization-server',
			),
		)
		expect(response.status).toBe(200)
		const body = (await response.json()) as Record<string, unknown>
		expect(body.client_id_metadata_document_supported).toBe(true)
		expect(body.registration_endpoint).toBeUndefined()
	} finally {
		app.close()
	}
})
