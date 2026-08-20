import { homedir } from 'node:os'
import path from 'node:path'

export const defaultHomeMcpPublicBaseUrl = 'http://127.0.0.1:4040'
export const homeMcpPath = '/mcp'

export type HomeMcpConfig = {
	serverId: string
	publicBaseUrl: string
	mcpPath: typeof homeMcpPath
	mcpUrl: string
	dataPath: string
	dbPath: string
	notesPath: string
	port: number
}

const serverIdRulesMessage =
	'lowercase letters, numbers, and dashes; start and end with a letter or number; max 64 characters'

function trimTrailingSlash(value: string) {
	let trimmed = value
	while (trimmed.endsWith('/')) {
		trimmed = trimmed.slice(0, -1)
	}
	return trimmed
}

function normalizeServerId(rawValue: string) {
	return rawValue
		.trim()
		.toLowerCase()
		.replaceAll('_', '-')
		.replaceAll(/\s+/g, '-')
}

function isValidServerId(value: string) {
	return /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(value)
}

function resolveServerId(
	rawValue: string | null | undefined,
	fieldName = 'HOME_MCP_SERVER_ID',
) {
	const serverId = normalizeServerId(rawValue ?? 'default')
	if (!isValidServerId(serverId)) {
		throw new Error(`${fieldName} must be kebab-case: ${serverIdRulesMessage}.`)
	}
	return serverId
}

function resolvePublicBaseUrl() {
	return trimTrailingSlash(
		process.env.HOME_MCP_PUBLIC_BASE_URL?.trim() || defaultHomeMcpPublicBaseUrl,
	)
}

function resolveDataPath() {
	return (
		process.env.HOME_MCP_DATA_PATH?.trim() ||
		path.join(homedir(), '.kody', 'home-mcp')
	)
}

function resolveDbPath(dataPath: string) {
	return (
		process.env.HOME_MCP_DB_PATH?.trim() ||
		path.join(dataPath, 'home-mcp.sqlite')
	)
}

function resolveNotesPath(dataPath: string) {
	return (
		process.env.HOME_MCP_NOTES_PATH?.trim() || path.join(dataPath, 'notes.json')
	)
}

export function loadHomeMcpConfig(): HomeMcpConfig {
	const port = Number.parseInt(process.env.PORT ?? '4040', 10)
	const serverId = resolveServerId(process.env.HOME_MCP_SERVER_ID)
	const publicBaseUrl = resolvePublicBaseUrl()
	const mcpPath = homeMcpPath
	const dataPath = resolveDataPath()
	return {
		serverId,
		publicBaseUrl,
		mcpPath,
		mcpUrl: `${publicBaseUrl}${mcpPath}`,
		dataPath,
		dbPath: resolveDbPath(dataPath),
		notesPath: resolveNotesPath(dataPath),
		port: Number.isFinite(port) ? port : 4040,
	}
}
