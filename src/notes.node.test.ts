import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, test } from 'vitest'
import {
	createHomeNotesStore,
	deleteNote,
	listNotes,
	readNote,
	writeNote,
} from './notes.ts'

function createNotesPath() {
	return path.join(
		mkdtempSync(path.join(tmpdir(), 'home-mcp-notes-')),
		'notes.json',
	)
}

test('writes, lists, reads, and deletes household notes', () => {
	const notesPath = createNotesPath()
	const created = writeNote(notesPath, {
		title: 'Trash day',
		body: 'Bins go out Tuesday night.',
	})
	expect(created.id).toMatch(
		/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
	)
	expect(created.title).toBe('Trash day')
	expect(created.body).toBe('Bins go out Tuesday night.')
	expect(created.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)

	expect(listNotes(notesPath)).toEqual([
		{
			id: created.id,
			title: created.title,
			body: created.body,
			updatedAt: created.updatedAt,
		},
	])
	expect(readNote(notesPath, created.id)).toEqual(created)

	const updated = writeNote(notesPath, {
		id: created.id,
		title: 'Trash day',
		body: 'Bins go out Wednesday night.',
	})
	expect(updated.id).toBe(created.id)
	expect(updated.body).toBe('Bins go out Wednesday night.')
	expect(readNote(notesPath, created.id)?.body).toBe(
		'Bins go out Wednesday night.',
	)

	expect(deleteNote(notesPath, created.id)).toMatchObject({
		id: created.id,
		title: 'Trash day',
	})
	expect(readNote(notesPath, created.id)).toBeNull()
	expect(listNotes(notesPath)).toEqual([])
})

test('creates a note when writeNote receives an unused id', () => {
	const notesPath = createNotesPath()
	const note = writeNote(notesPath, {
		id: 'custom-id',
		title: 'Wifi',
		body: 'Guest network is on the fridge.',
	})
	expect(note.id).toBe('custom-id')
	expect(readNote(notesPath, 'custom-id')?.title).toBe('Wifi')
})

test('rejects empty title and body', () => {
	const notesPath = createNotesPath()
	expect(() => writeNote(notesPath, { title: '  ', body: 'ok' })).toThrow(
		'title must be a non-empty string.',
	)
	expect(() => writeNote(notesPath, { title: 'ok', body: '' })).toThrow(
		'body must be a non-empty string.',
	)
})

test('createHomeNotesStore binds the notes path', () => {
	const notesPath = createNotesPath()
	const store = createHomeNotesStore({ notesPath })
	const note = store.writeNote({
		title: 'Spare key',
		body: 'Under the third pot.',
	})
	expect(store.listNotes()).toHaveLength(1)
	expect(store.readNote(note.id)?.body).toBe('Under the third pot.')
	expect(store.deleteNote(note.id)?.id).toBe(note.id)
	expect(store.readNote(note.id)).toBeNull()
})
