import { loadHomeMcpConfig, type HomeMcpConfig } from './config.ts'
import {
	createHomeMcpHttpHandler,
	homeMcpHttpInstructions,
	serveHomeMcpRequest,
} from './mcp/http-mcp.ts'
import {
	createHomeMcpToolRegistry,
	type HomeMcpToolRegistry,
} from './mcp/tools.ts'
import { createHomeNotesStore, type HomeNotesStore } from './notes.ts'
import { createHomeMcpOAuthHandler } from './oauth/http.ts'
import { handleStatusRequest } from './status-page.ts'
import { createHomeMcpStorage, type HomeMcpStorage } from './storage.ts'

export type HomeMcpApp = {
	config: HomeMcpConfig
	storage: HomeMcpStorage
	notes: HomeNotesStore
	tools: HomeMcpToolRegistry
	oauth: ReturnType<typeof createHomeMcpOAuthHandler>
	mcpHttp: ReturnType<typeof createHomeMcpHttpHandler>
	handle(request: Request): Promise<Response>
	close(): void
}

export function createHomeMcpApp(
	config: HomeMcpConfig = loadHomeMcpConfig(),
): HomeMcpApp {
	const storage = createHomeMcpStorage(config)
	const notes = createHomeNotesStore(config)
	const tools = createHomeMcpToolRegistry({ config, notes })
	const oauth = createHomeMcpOAuthHandler({ config, storage })
	const mcpHttp = createHomeMcpHttpHandler({
		toolRegistry: tools,
		instructions: homeMcpHttpInstructions,
	})

	return {
		config,
		storage,
		notes,
		tools,
		oauth,
		mcpHttp,
		async handle(request) {
			const oauthResponse = await oauth.handle(request)
			if (oauthResponse) return oauthResponse

			const url = new URL(request.url)
			if (url.pathname === config.mcpPath) {
				const auth = await oauth.authenticateMcp(request)
				if (auth instanceof Response) return auth
				return serveHomeMcpRequest({
					request,
					handler: mcpHttp,
					authInfo: auth,
				})
			}

			const status = handleStatusRequest({ request, config, tools })
			if (status) return status
			return new Response('Not Found', { status: 404 })
		},
		close() {
			storage.close()
		},
	}
}

export function startHomeMcpApp(
	config: HomeMcpConfig = loadHomeMcpConfig(),
): HomeMcpApp {
	return createHomeMcpApp(config)
}
