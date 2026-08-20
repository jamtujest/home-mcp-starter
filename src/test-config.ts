import { type HomeMcpConfig, homeMcpPath } from './config.ts'

export function createTemporaryEnv(values: Record<string, string | undefined>) {
	const previousValues = Object.fromEntries(
		Object.keys(values).map((key) => [key, process.env[key]]),
	)

	for (const [key, value] of Object.entries(values)) {
		if (typeof value === 'undefined') {
			delete process.env[key]
			continue
		}
		process.env[key] = value
	}

	return {
		[Symbol.dispose]: () => {
			for (const [key, value] of Object.entries(previousValues)) {
				if (typeof value === 'undefined') {
					delete process.env[key]
					continue
				}
				process.env[key] = value
			}
		},
	}
}

export function createTestHomeMcpConfig(
	overrides: Partial<HomeMcpConfig> = {},
): HomeMcpConfig {
	const publicBaseUrl = overrides.publicBaseUrl ?? 'https://home.example.com'
	const mcpPath = overrides.mcpPath ?? homeMcpPath
	const defaults: HomeMcpConfig = {
		serverId: 'default',
		publicBaseUrl,
		mcpPath,
		mcpUrl: `${publicBaseUrl}${mcpPath}`,
		dataPath: '/tmp',
		dbPath: ':memory:',
		notesPath: '/tmp/home-mcp-notes.json',
		port: 4040,
	}
	return {
		...defaults,
		...overrides,
		publicBaseUrl: overrides.publicBaseUrl ?? defaults.publicBaseUrl,
		mcpPath: overrides.mcpPath ?? defaults.mcpPath,
		mcpUrl:
			overrides.mcpUrl ??
			`${overrides.publicBaseUrl ?? defaults.publicBaseUrl}${overrides.mcpPath ?? defaults.mcpPath}`,
	}
}
