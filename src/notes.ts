import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

export type HomeNote = {
	id: string
	title: string
	body: string
	updatedAt: string
}

export type HomeNoteDraft = {
	id?: string
	title: string
	body: string
}

export type HomeNotesStore = {
	listNotes(): Array<HomeNote>
	readNote(id: string): HomeNote | null
	writeNote(draft: HomeNoteDraft): HomeNote
	deleteNote(id: string): HomeNote | null
}

function assertNonEmptyString(value: unknown, fieldName: string) {
	if (typeof value !== 'string' || value.trim().length === 0) {
		throw new Error(`${fieldName} must be a non-empty string.`)
	}
	return value
}

function assertNote(value: unknown): HomeNote {
	if (value == null || typeof value !== 'object' || Array.isArray(value)) {
		throw new Error('Each note must be an object.')
	}
	const record = value as Record<string, unknown>
	return {
		id: assertNonEmptyString(record.id, 'id'),
		title: assertNonEmptyString(record.title, 'title'),
		body: assertNonEmptyString(record.body, 'body'),
		updatedAt: assertNonEmptyString(record.updatedAt, 'updatedAt'),
	}
}

function readNotesFile(notesPath: string): Array<HomeNote> {
	try {
		const raw = readFileSync(notesPath, 'utf8')
		if (raw.trim().length === 0) return []
		const parsed: unknown = JSON.parse(raw)
		if (!Array.isArray(parsed)) {
			throw new Error('Notes file must contain a JSON array.')
		}
		return parsed.map((entry) => assertNote(entry))
	} catch (error) {
		if (
			error &&
			typeof error === 'object' &&
			'code' in error &&
			error.code === 'ENOENT'
		) {
			return []
		}
		throw error
	}
}

function writeNotesFile(notesPath: string, notes: Array<HomeNote>) {
	mkdirSync(path.dirname(notesPath), { recursive: true })
	writeFileSync(notesPath, `${JSON.stringify(notes, null, '\t')}\n`, 'utf8')
}

export function listNotes(notesPath: string): Array<HomeNote> {
	return readNotesFile(notesPath)
}

export function readNote(notesPath: string, id: string): HomeNote | null {
	const notes = readNotesFile(notesPath)
	return notes.find((note) => note.id === id) ?? null
}

export function writeNote(notesPath: string, draft: HomeNoteDraft): HomeNote {
	const title = assertNonEmptyString(draft.title, 'title')
	const body = assertNonEmptyString(draft.body, 'body')
	const notes = readNotesFile(notesPath)
	const id = draft.id?.trim() || crypto.randomUUID()
	const updatedAt = new Date().toISOString()
	const next: HomeNote = { id, title, body, updatedAt }
	const index = notes.findIndex((note) => note.id === id)
	if (index === -1) {
		notes.push(next)
	} else {
		notes[index] = next
	}
	writeNotesFile(notesPath, notes)
	return next
}

export function deleteNote(notesPath: string, id: string): HomeNote | null {
	const notes = readNotesFile(notesPath)
	const index = notes.findIndex((note) => note.id === id)
	if (index === -1) return null
	const [removed] = notes.splice(index, 1)
	writeNotesFile(notesPath, notes)
	return removed ?? null
}

export function createHomeNotesStore(input: {
	notesPath: string
}): HomeNotesStore {
	return {
		listNotes() {
			return listNotes(input.notesPath)
		},
		readNote(id) {
			return readNote(input.notesPath, id)
		},
		writeNote(draft) {
			return writeNote(input.notesPath, draft)
		},
		deleteNote(id) {
			return deleteNote(input.notesPath, id)
		},
	}
}
