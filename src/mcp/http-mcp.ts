import {
	McpServer,
	createMcpHandler,
	type AuthInfo,
} from '@modelcontextprotocol/server'
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/server/validators/ajv'
import { z } from 'zod'
import { type HomeMcpToolRegistry } from './tools.ts'

const homeMcpServerInfo = {
	name: 'home-mcp-starter',
	version: '0.1.0',
} as const

export const homeMcpHttpInstructions =
	'This is a home MCP starter. Tools run on this process. Kody connects over Streamable HTTP at /mcp after CIMD OAuth. Start with home_get_metadata, then notes_list, notes_read, notes_write, and notes_delete.'

export function createHomeMcpHttpHandler(input: {
	toolRegistry: HomeMcpToolRegistry
	instructions: string
}) {
	return createMcpHandler(
		() => {
			const server = new McpServer(homeMcpServerInfo, {
				instructions: input.instructions,
				jsonSchemaValidator: new AjvJsonSchemaValidator(),
			})
			for (const tool of input.toolRegistry.listHttp()) {
				server.registerTool(
					tool.name,
					{
						title: tool.title,
						description: tool.description,
						inputSchema: tool.sdkInputSchema ?? z.object({}),
						...(tool.sdkOutputSchema
							? { outputSchema: tool.sdkOutputSchema }
							: {}),
						...(tool.annotations ? { annotations: tool.annotations } : {}),
					},
					async (args) =>
						input.toolRegistry.call(
							tool.name,
							(args ?? {}) as Record<string, unknown>,
							{
								transport: 'http',
								source: 'mcp-http',
							},
						),
				)
			}
			return server
		},
		{
			onerror: (error) => {
				console.warn('home-mcp-http-error', error)
			},
		},
	)
}

export async function serveHomeMcpRequest(input: {
	request: Request
	handler: ReturnType<typeof createHomeMcpHttpHandler>
	authInfo: AuthInfo
}) {
	return input.handler.fetch(input.request, { authInfo: input.authInfo })
}
