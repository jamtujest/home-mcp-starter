process.env.NODE_ENV ??= 'development'
process.env.HOME_MCP_PUBLIC_BASE_URL ??= 'http://127.0.0.1:4040'

await import('./index.ts')
