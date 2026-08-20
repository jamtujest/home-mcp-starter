# Connecting Kody

Kody is an MCP client. This process is the MCP server. After the public hostname
and Access policies are in place, add the server on the account page.

## Add the server

1. Open [`/account/mcp-servers`](https://kody.codes/account/mcp-servers).
2. Add a server named `home`.
3. Use the HTTPS MCP URL, for example `https://home.example.com/mcp`.
4. Leave the static bearer field empty. This starter uses OAuth, not a shared
   token.

Kody returns an authorization URL.

## Approve

1. Open the authorization URL in a browser.
2. Complete Cloudflare Access if the policy prompts you. `/authorize` is the
   protected human path.
3. Approve the client on the Home MCP page. The LAN origin is trusted; this step
   is the public-hostname gate plus MCP OAuth.

Kody's `client_id` is `https://kody.codes/oauth/client-metadata.json` and the
redirect is `https://kody.codes/account/mcp-servers/oauth/callback`. See
[OAuth and CIMD](./oauth-cimd.md).

## Use the tools

When the connection is ready, search capabilities under `mcp:home`. Calls look
like `kody.mcp["home"].home_get_metadata()` and `kody.mcp["home"].notes_list()`.

Start with `home_get_metadata` to confirm `serverId`, `mcpUrl`, and `toolCount`.
Then try the notes tools or whatever you registered in
[Adding tools](./adding-tools.md).

## Troubleshooting

- `/health` on the public hostname should return JSON without Access. If it does
  not, the Bypass list is wrong.
- `/authorize` should require Access. If anyone on the internet can load it,
  tighten the Allow policy.
- Authorize failures about `resource` mean `HOME_MCP_PUBLIC_BASE_URL` does not
  match the URL you pasted into Kody.
- A 401 on `/mcp` with `WWW-Authenticate` and `resource_metadata` is the
  unauthenticated challenge. Complete OAuth instead of pasting a static bearer.
