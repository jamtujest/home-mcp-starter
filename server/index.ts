import http from 'node:http'
import { startHomeMcpApp } from '../src/app.ts'
import { createFetchRequestListener } from '../src/http-listener.ts'

const signalExitCodeByName = {
	SIGINT: 130,
	SIGTERM: 143,
} as const

function installGracefulShutdownHandlers(input: {
	server: http.Server
	app: ReturnType<typeof startHomeMcpApp>
}) {
	let shutdownPromise: Promise<void> | null = null

	async function closeServerWithWatchdog() {
		await new Promise<void>((resolve) => {
			const watchdog = setTimeout(() => {
				input.server.closeAllConnections()
				resolve()
			}, 5_000)
			input.server.close(() => {
				clearTimeout(watchdog)
				resolve()
			})
		})
	}

	function shutdown(reason: string) {
		if (shutdownPromise) return shutdownPromise
		shutdownPromise = (async () => {
			console.info(`Shutting down home MCP server reason=${reason}`)
			await closeServerWithWatchdog()
			input.app.close()
		})()
		return shutdownPromise
	}

	for (const signal of ['SIGINT', 'SIGTERM'] as const) {
		process.once(signal, () => {
			void shutdown(`signal:${signal}`).finally(() => {
				process.exit(signalExitCodeByName[signal])
			})
		})
	}
}

async function main() {
	const app = startHomeMcpApp()
	const server = http.createServer(
		createFetchRequestListener({
			publicBaseUrl: app.config.publicBaseUrl,
			fetch: (request) => app.handle(request),
		}),
	)

	await new Promise<void>((resolve, reject) => {
		server.once('error', reject)
		server.listen(app.config.port, '0.0.0.0', () => {
			server.off('error', reject)
			resolve()
		})
	})

	console.info(
		`Home MCP listening on http://0.0.0.0:${String(app.config.port)} (public ${app.config.mcpUrl})`,
	)

	installGracefulShutdownHandlers({ server, app })
}

await main()
