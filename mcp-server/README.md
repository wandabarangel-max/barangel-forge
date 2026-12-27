# barAngel Forge MCP bridge

This is a self-hostable Model Context Protocol (MCP) server so external AI clients can operate a paired Forge browser.

## What it exposes
- `forge_pair_browser`: create a one-time pairing code.
- `forge_status`: check the browser bridge.
- `forge_inspect`: inspect the active project/scene.
- `forge_apply_scene_commands`: create and modify scene objects and keyframes.
- `forge_run_code`: run Python/JavaScript in the paired browser's isolated workers.
- `forge_compiler_catalog`: read the live compiler catalogue.
- `forge_compile`: compile and run through the public Wandbox service.

## Run it
Use Node.js 20+:
```sh
cd mcp-server
npm install
export FORGE_MCP_TOKEN='generate-a-long-random-secret'
export FORGE_PUBLIC_WS_URL='wss://YOUR-HOST/bridge'
npm start
``

The MCP endpoint is `https://YOUR-HOST/mcp`. Configure the same bearer token in your MCP client. Keep the token private. Put the service behind HTTPS.

## Pairing the Forge browser
1. Connect the MCP server in your AI client.
2. Ask it to call `forge_pair_browser`.
3. Copy the short-lived code into Forge's External AI Agent panel.
4. Forge claims the code and opens an authenticated WebSocket bridge.
5. The AI client can now inspect the active scene and call the exposed tools.

## Security
- Use a unique high-entropy token and HTTPS/WSS.
- Pairing codes expire after five minutes and are single-use.
- The browser receives a separate random bridge token.
- Tool schemas validate command types, vector lengths, colour formats, ranges and payload sizes.
- Public compiler services receive submitted source code. Never submit credentials, private source or personal data.
- Do not expose this server without authentication, rate limits, audit logging and user-scoped authorization.
- This starter uses an in-memory session registry. It is suitable for a single-process prototype, not a horizontally scaled production deployment. Use Redis/Durable Objects or another shared session broker before scaling.

## Two-way integration
External AI clients call Forge through MCP tools. Forge can independently call a provider API for in-app assistance; those provider credentials should be stored server-side in a production deployment. The MCP server does not magically grant one AI vendor access to another vendor's private account or API key.
