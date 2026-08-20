import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, test } from 'vitest'
import { createHomeNotesStore } from '../notes.ts'
import { createTestHomeMcpConfig } from '../test-config.ts'
import { createHomeMcpToolRegistry } from './tools.ts'

function createRegistry() {
	const notesPath = path.join(
		mkdtempSync(path.join(tmpdir(), 'home-mcp-tools-')),
		'notes.json',
	)
	const config = createTestHomeMcpConfig({ notesPath })
	const notes = createHomeNotesStore({ notesPath })
	return createHomeMcpToolRegistry({
		config,
		notes,
		env: { APP_COMMIT_SHA: 'abc1234' },
	})
}

test('home_get_metadata reports server id, MCP URL, and tool count', async () => {
	const tools = createRegistry()
	const result = await tools.call('home_get_metadata')
	expect(result.isError).toBeFalsy()
	const metadata = result.structuredContent as {
		serverId: string
		publicBaseUrl: string
		mcpUrl: string
		nodeVersion: string
		appCommitSha: string | null
		toolCount: number
	}
	expect(metadata.serverId).toBe('default')
	expect(metadata.publicBaseUrl).toBe('https://home.example.com')
	expect(metadata.mcpUrl).toBe('https://home.example.com/mcp')
	expect(metadata.nodeVersion).toMatch(/^v\d+/)
	expect(metadata.appCommitSha).toBe('abc1234')
	expect(metadata.toolCount).toBe(tools.list().length)
	expect(tools.list().map((tool) => tool.name)).toEqual([
		'home_get_metadata',
		'notes_list',
		'notes_read',
		'notes_write',
		'notes_delete',
	])
})

test('notes tools create, list, read, update, and delete', async () => {
	const tools = createRegistry()
	const created = await tools.call('notes_write', {
		title: 'Garage code',
		body: '1234 then enter.',
	})
	const createdNote = (
		created.structuredContent as {
			note: { id: string; title: string; body: string }
		}
	).note
	expect(createdNote.title).toBe('Garage code')

	const listed = await tools.call('notes_list')
	expect(
		(listed.structuredContent as { notes: Array<{ id: string }> }).notes,
	).toHaveLength(1)

	const read = await tools.call('notes_read', { id: createdNote.id })
	expect((read.structuredContent as { note: { body: string } }).note.body).toBe(
		'1234 then enter.',
	)

	const updated = await tools.call('notes_write', {
		id: createdNote.id,
		title: 'Garage code',
		body: '5678 then enter.',
	})
	expect(
		(updated.structuredContent as { note: { id: string; body: string } }).note
			.id,
	).toBe(createdNote.id)

	const deleted = await tools.call('notes_delete', { id: createdNote.id })
	expect((deleted.structuredContent as { deleted: boolean }).deleted).toBe(true)

	const missing = await tools.call('notes_read', { id: createdNote.id })
	expect(missing.isError).toBe(true)
})

test('notes_write rejects an empty title', async () => {
	const tools = createRegistry()
	const result = await tools.call('notes_write', {
		title: '',
		body: 'body',
	})
	expect(result.isError).toBe(true)
})
