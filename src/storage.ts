import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { type HomeMcpConfig } from './config.ts'
import { initializeOAuthSchema } from './oauth/store.ts'

type SqliteStatement = {
	all(...params: Array<SQLInputValue>): Array<unknown>
	get(...params: Array<SQLInputValue>): unknown
	run(...params: Array<SQLInputValue>): unknown
}

type SqliteDatabase = {
	exec(sql: string): void
	query(sql: string): SqliteStatement
	close(): void
}

export type HomeMcpStorage = {
	db: SqliteDatabase
	close(): void
}

function ensureParentDirectory(dbPath: string) {
	if (dbPath === ':memory:') return
	mkdirSync(path.dirname(dbPath), {
		recursive: true,
	})
}

function createSqliteDatabase(dbPath: string): SqliteDatabase {
	const db = new DatabaseSync(dbPath)
	return {
		exec(sql) {
			db.exec(sql)
		},
		query(sql) {
			const statement = db.prepare(sql)
			return {
				all(...params) {
					return statement.all(...params)
				},
				get(...params) {
					return statement.get(...params)
				},
				run(...params) {
					return statement.run(...params)
				},
			}
		},
		close() {
			db.close()
		},
	}
}

export function createHomeMcpStorage(config: HomeMcpConfig): HomeMcpStorage {
	ensureParentDirectory(config.dbPath)
	const db = createSqliteDatabase(config.dbPath)
	db.exec('PRAGMA foreign_keys = ON;')
	initializeOAuthSchema(db)
	return {
		db,
		close() {
			db.close()
		},
	}
}
