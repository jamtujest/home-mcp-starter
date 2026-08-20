# Getting started

## Requirements

- Node 24, or Docker with the published image
- A machine that stays on your LAN (desktop, mini PC, or NAS)
- An HTTPS hostname you control if you want Kody to connect (Cloudflare Tunnel
  is the documented path)

## Clone and run locally

```bash
git clone https://github.com/kody-bot/home-mcp-starter.git
cd home-mcp-starter
cp .env.example .env
npm install
npm run dev
```

`npm run dev` watches `server/dev-server.ts` and defaults
`HOME_MCP_PUBLIC_BASE_URL` to `http://127.0.0.1:4040`.

Open:

- `http://127.0.0.1:4040/` — status page
- `http://127.0.0.1:4040/health` — `{ ok, mcpUrl, toolCount, serverId }`
- `http://127.0.0.1:4040/mcp` — Streamable HTTP MCP (bearer required)

OAuth metadata lives at `/.well-known/oauth-authorization-server` and
`/.well-known/oauth-protected-resource/mcp`.

## Environment

| Variable                   | Default                               | Purpose                                        |
| -------------------------- | ------------------------------------- | ---------------------------------------------- |
| `HOME_MCP_PUBLIC_BASE_URL` | `http://127.0.0.1:4040`               | Public origin used in OAuth issuer and MCP URL |
| `HOME_MCP_SERVER_ID`       | `default`                             | Persistence namespace (kebab-case)             |
| `HOME_MCP_DATA_PATH`       | `~/.kody/home-mcp`                    | Directory for SQLite and notes                 |
| `HOME_MCP_DB_PATH`         | `$HOME_MCP_DATA_PATH/home-mcp.sqlite` | OAuth code and token store                     |
| `HOME_MCP_NOTES_PATH`      | `$HOME_MCP_DATA_PATH/notes.json`      | Household notes JSON file                      |
| `PORT`                     | `4040`                                | Listen port. The process binds `0.0.0.0`       |
| `APP_COMMIT_SHA`           | unset                                 | Reported by `home_get_metadata`                |

Copy `.env.example` and set `HOME_MCP_PUBLIC_BASE_URL` to the HTTPS hostname you
publish before connecting Kody.

## Checks

```bash
npm run validate
```

That runs format check, lint, and unit tests.

## Publish and connect

1. Run with Docker or `npm start` on the home machine. See
   [Docker](./docker.md).
2. Put Cloudflare Tunnel in front of `:4040`. See
   [Cloudflare Tunnel](./cloudflare-tunnel.md).
3. Protect `/authorize` and `/` with Access. Bypass the machine OAuth and MCP
   paths. See [Cloudflare Access](./cloudflare-access.md).
4. Add the server in Kody. See [Connecting Kody](./connecting-kody.md).

## Replace the notes tools

Notes exist so the OAuth path is easy to try. Swap them for purpose-built LAN
tools when you are ready. See [Adding tools](./adding-tools.md).
