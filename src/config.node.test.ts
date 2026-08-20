import { homedir } from 'node:os'
import path from 'node:path'
import { expect, test } from 'vitest'
import {
	defaultHomeMcpPublicBaseUrl,
	homeMcpPath,
	loadHomeMcpConfig,
} from './config.ts'
import { createTemporaryEnv } from './test-config.ts'

test('defaults the public MCP URL to loopback and the server id to default', () => {
	using _env = createTemporaryEnv({
		HOME_MCP_PUBLIC_BASE_URL: undefined,
		HOME_MCP_SERVER_ID: undefined,
		HOME_MCP_DATA_PATH: undefined,
		HOME_MCP_DB_PATH: undefined,
		HOME_MCP_NOTES_PATH: undefined,
		PORT: undefined,
	})

	const config = loadHomeMcpConfig()
	expect(config.serverId).toBe('default')
	expect(config.publicBaseUrl).toBe(defaultHomeMcpPublicBaseUrl)
	expect(config.mcpPath).toBe(homeMcpPath)
	expect(config.mcpUrl).toBe(`${defaultHomeMcpPublicBaseUrl}${homeMcpPath}`)
	expect(config.port).toBe(4040)
	expect(config.dataPath).toBe(path.join(homedir(), '.kody', 'home-mcp'))
	expect(config.dbPath).toBe(
		path.join(homedir(), '.kody', 'home-mcp', 'home-mcp.sqlite'),
	)
	expect(config.notesPath).toBe(
		path.join(homedir(), '.kody', 'home-mcp', 'notes.json'),
	)
})

test('HOME_MCP_PUBLIC_BASE_URL overrides the published MCP origin', () => {
	using _env = createTemporaryEnv({
		HOME_MCP_PUBLIC_BASE_URL: 'https://home.example.com/',
	})

	const config = loadHomeMcpConfig()
	expect(config.publicBaseUrl).toBe('https://home.example.com')
	expect(config.mcpUrl).toBe('https://home.example.com/mcp')
})

test('normalizes HOME_MCP_SERVER_ID to kebab-case', () => {
	using _env = createTemporaryEnv({
		HOME_MCP_SERVER_ID: ' Living Room ',
	})

	expect(loadHomeMcpConfig().serverId).toBe('living-room')
})

test('rejects invalid HOME_MCP_SERVER_ID values', () => {
	using _env = createTemporaryEnv({
		HOME_MCP_SERVER_ID: '-bad',
	})
	expect(() => loadHomeMcpConfig()).toThrow('HOME_MCP_SERVER_ID')
})

test('data path drives default db and notes paths unless overridden', () => {
	{
		using _env = createTemporaryEnv({
			HOME_MCP_DATA_PATH: '/tmp/home-mcp-data',
			HOME_MCP_DB_PATH: undefined,
			HOME_MCP_NOTES_PATH: undefined,
		})

		const config = loadHomeMcpConfig()
		expect(config.dataPath).toBe('/tmp/home-mcp-data')
		expect(config.dbPath).toBe('/tmp/home-mcp-data/home-mcp.sqlite')
		expect(config.notesPath).toBe('/tmp/home-mcp-data/notes.json')
	}

	{
		using _env = createTemporaryEnv({
			HOME_MCP_DATA_PATH: '/tmp/home-mcp-data',
			HOME_MCP_DB_PATH: '/tmp/custom-home-mcp.sqlite',
			HOME_MCP_NOTES_PATH: '/tmp/custom-notes.json',
		})

		const config = loadHomeMcpConfig()
		expect(config.dbPath).toBe('/tmp/custom-home-mcp.sqlite')
		expect(config.notesPath).toBe('/tmp/custom-notes.json')
	}
})

test('PORT overrides the listen port', () => {
	using _env = createTemporaryEnv({
		PORT: '4041',
	})
	expect(loadHomeMcpConfig().port).toBe(4041)
})
