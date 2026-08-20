import { z } from 'zod'
import { type HomeMcpConfig } from '../config.ts'
import { type HomeNotesStore } from '../notes.ts'
import {
	buildToolInputSchema,
	type ToolInputSchema,
} from './tool-input-schema.ts'

export type HomeMcpToolCallResult = {
	isError?: boolean
	content: Array<{ type: 'text'; text: string }>
	structuredContent?: unknown
}

export type HomeMcpToolDescriptor = {
	name: string
	title: string
	description: string
	inputSchema: Record<string, unknown>
	outputSchema?: Record<string, unknown>
	annotations?: Record<string, unknown>
}

type HomeMcpRegisteredToolDescriptor = HomeMcpToolDescriptor & {
	sdkInputSchema?: ToolInputSchema
	sdkOutputSchema?: ToolInputSchema
}

export type HomeMcpHttpToolDescriptor = HomeMcpToolDescriptor & {
	sdkInputSchema?: ToolInputSchema
	sdkOutputSchema?: ToolInputSchema
}

export type HomeMcpToolCallContext = {
	requestId?: string
	sessionId?: string
	transport?: string
	source?: string
}

type HomeMcpToolHandler = (
	args: Record<string, unknown>,
	context?: HomeMcpToolCallContext,
) => Promise<HomeMcpToolCallResult>

export type HomeMcpToolRegistry = {
	list(): Array<HomeMcpToolDescriptor>
	listHttp(): Array<HomeMcpHttpToolDescriptor>
	call(
		name: string,
		args?: Record<string, unknown>,
		context?: HomeMcpToolCallContext,
	): Promise<HomeMcpToolCallResult>
}

function isZodSchema(schema: ToolInputSchema): schema is z.ZodTypeAny {
	return (
		typeof schema === 'object' &&
		schema !== null &&
		'safeParse' in schema &&
		typeof schema.safeParse === 'function'
	)
}

function toZodSchema(schema: ToolInputSchema) {
	return isZodSchema(schema) ? schema : z.object(schema)
}

function structuredTextResult(
	text: string,
	structuredContent: unknown,
): HomeMcpToolCallResult {
	return {
		content: [
			{
				type: 'text',
				text,
			},
		],
		structuredContent,
	}
}

function invalidToolArgumentsResult(
	toolName: string,
	error: z.ZodError,
): HomeMcpToolCallResult {
	const issues = error.issues.map((issue) => ({
		path: issue.path.map(String).join('.'),
		message: issue.message,
		code: issue.code,
	}))
	const issueSummary = issues
		.map((issue) =>
			issue.path ? `${issue.path}: ${issue.message}` : issue.message,
		)
		.join('; ')
	const message = `Invalid arguments for ${toolName}: ${issueSummary}`
	return {
		isError: true,
		content: [
			{
				type: 'text',
				text: message,
			},
		],
		structuredContent: {
			error: {
				code: 'invalid_tool_arguments',
				message,
				issues,
			},
		},
	}
}

function validateToolArgs(
	descriptor: HomeMcpRegisteredToolDescriptor,
	args: Record<string, unknown>,
) {
	if (!descriptor.sdkInputSchema) {
		return { success: true as const, args }
	}
	const result = toZodSchema(descriptor.sdkInputSchema).safeParse(args)
	if (result.success) {
		return {
			success: true as const,
			args: result.data as Record<string, unknown>,
		}
	}
	return { success: false as const, error: result.error }
}

function readOptionalEnvString(
	env: NodeJS.ProcessEnv,
	name: string,
): string | null {
	const value = env[name]?.trim()
	return value ? value : null
}

export function createHomeMcpToolRegistry(input: {
	config: HomeMcpConfig
	notes: HomeNotesStore
	env?: NodeJS.ProcessEnv
}): HomeMcpToolRegistry {
	const env = input.env ?? process.env
	const tools = new Map<
		string,
		{
			descriptor: HomeMcpToolDescriptor
			sdkInputSchema?: ToolInputSchema
			sdkOutputSchema?: ToolInputSchema
			handler: HomeMcpToolHandler
		}
	>()

	function registerTool(
		descriptor: HomeMcpRegisteredToolDescriptor,
		handler: HomeMcpToolHandler,
	) {
		const instrumentedHandler: HomeMcpToolHandler = async (args) => {
			const validation = validateToolArgs(descriptor, args)
			if (!validation.success) {
				return invalidToolArgumentsResult(descriptor.name, validation.error)
			}
			return handler(validation.args)
		}
		const { sdkInputSchema, sdkOutputSchema, ...publicDescriptor } = descriptor
		tools.set(descriptor.name, {
			descriptor: publicDescriptor,
			sdkInputSchema,
			sdkOutputSchema,
			handler: instrumentedHandler,
		})
	}

	registerTool(
		{
			name: 'home_get_metadata',
			title: 'Get Home MCP Metadata',
			description:
				'Read runtime metadata for this home MCP server, including server id, public MCP URL, Node version, uptime, commit SHA, and tool count.',
			inputSchema: {},
			annotations: {
				readOnlyHint: true,
				idempotentHint: true,
			},
		},
		async () => {
			const metadata = {
				serverId: input.config.serverId,
				publicBaseUrl: input.config.publicBaseUrl,
				mcpUrl: input.config.mcpUrl,
				nodeVersion: process.version,
				processUptimeSeconds: Math.floor(process.uptime()),
				appCommitSha: readOptionalEnvString(env, 'APP_COMMIT_SHA'),
				toolCount: tools.size,
			}
			return structuredTextResult(
				`Home MCP metadata for ${metadata.serverId} (${metadata.appCommitSha ?? 'unknown commit'}).`,
				metadata,
			)
		},
	)

	registerTool(
		{
			name: 'notes_list',
			title: 'List Household Notes',
			description:
				'List household notes stored on this server. Returns id, title, and updatedAt for each note.',
			inputSchema: {},
			annotations: {
				readOnlyHint: true,
				idempotentHint: true,
			},
		},
		async () => {
			const notes = input.notes.listNotes().map((note) => ({
				id: note.id,
				title: note.title,
				updatedAt: note.updatedAt,
			}))
			return structuredTextResult(
				notes.length === 0
					? 'No household notes are stored yet.'
					: notes.map((note) => `- ${note.title} (${note.id})`).join('\n'),
				{ notes },
			)
		},
	)

	registerTool(
		{
			name: 'notes_read',
			title: 'Read Household Note',
			description: 'Read one household note by id, including title and body.',
			...buildToolInputSchema({
				id: z.string().min(1),
			}),
			annotations: {
				readOnlyHint: true,
				idempotentHint: true,
			},
		},
		async (args) => {
			const id = String(args.id)
			const note = input.notes.readNote(id)
			if (!note) {
				const message = `Note ${id} was not found.`
				return {
					isError: true,
					content: [{ type: 'text', text: message }],
					structuredContent: {
						error: { code: 'note_not_found', message, id },
					},
				}
			}
			return structuredTextResult(`${note.title}\n\n${note.body}`, { note })
		},
	)

	registerTool(
		{
			name: 'notes_write',
			title: 'Write Household Note',
			description:
				'Create or update a household note. Omit id to create a new note. Provide an existing id to update it.',
			...buildToolInputSchema({
				id: z.string().min(1).optional(),
				title: z.string().min(1),
				body: z.string().min(1),
			}),
		},
		async (args) => {
			const note = input.notes.writeNote({
				id: args.id == null ? undefined : String(args.id),
				title: String(args.title),
				body: String(args.body),
			})
			return structuredTextResult(`Saved note ${note.title} (${note.id}).`, {
				note,
			})
		},
	)

	registerTool(
		{
			name: 'notes_delete',
			title: 'Delete Household Note',
			description: 'Permanently delete a household note by id.',
			...buildToolInputSchema({
				id: z.string().min(1),
			}),
			annotations: {
				destructiveHint: true,
			},
		},
		async (args) => {
			const id = String(args.id)
			const note = input.notes.deleteNote(id)
			if (!note) {
				const message = `Note ${id} was not found.`
				return {
					isError: true,
					content: [{ type: 'text', text: message }],
					structuredContent: {
						error: { code: 'note_not_found', message, id },
					},
				}
			}
			return structuredTextResult(`Deleted note ${note.title} (${note.id}).`, {
				deleted: true,
				note,
			})
		},
	)

	return {
		list() {
			return [...tools.values()].map((entry) => entry.descriptor)
		},
		listHttp() {
			return [...tools.values()].map((entry) => ({
				...entry.descriptor,
				...(entry.sdkInputSchema
					? { sdkInputSchema: entry.sdkInputSchema }
					: {}),
				...(entry.sdkOutputSchema
					? { sdkOutputSchema: entry.sdkOutputSchema }
					: {}),
			}))
		},
		call(name, args = {}, context) {
			const tool = tools.get(name)
			if (!tool) {
				throw new Error(`Unknown home MCP tool "${name}".`)
			}
			return tool.handler(args, context)
		},
	}
}
