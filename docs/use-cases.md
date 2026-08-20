# Use cases

This starter is a process that already sits on your LAN. Kody is not. Tools here
run next to the devices, files, and CLIs you want to reach.

## Household notes and Obsidian

The example tools read and write a JSON notes file on disk. That is enough to
prove the OAuth and Streamable HTTP path. Replace those tools with a vault
sidecar if you want Kody to append daily notes, search a local markdown tree, or
create a capture file that Obsidian already watches.

Keep the file on the same machine as this process. Do not proxy an entire
personal notebook to the public internet.

## Home devices on the LAN

Many lights, speakers, thermostats, and media players only listen on private
addresses. A cloud assistant cannot open those sockets. A home MCP server can,
because it already has a route to `192.168.0.0/16` and friends.

Add one tool per action you are willing to let an assistant take. Prefer
read-only inventory tools plus a small set of confirmed writes.

## Local CLIs

If you already trust a command on this box — a backup script, a media scanner, a
printer queue helper — wrap that command as a typed tool. Pass structured
arguments. Do not expose a generic `exec` or shell.

## NAS-hosted automations

A NAS is a convenient place to keep this process running: it stays on, it has
disk, and Docker or Container Manager is already there. Pair the container with
a named volume (or a bind mount under `~/.kody/home-mcp`) so OAuth tokens and
notes survive image updates. See [Docker](./docker.md).

## Why Kody cannot reach localhost

Kody's workers run off your network. `http://127.0.0.1:4040/mcp` from Kody is
Kody's own loopback, not yours. The public MCP URL — typically an HTTPS hostname
in front of Cloudflare Tunnel — is the path Kody uses. The tunnel forwards that
traffic to this process on `:4040`.
