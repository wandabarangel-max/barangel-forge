import http from "node:http";
import crypto from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const PORT = Number(process.env.PORT || 8787);
const MCP_TOKEN = process.env.FORGE_MCP_TOKEN;
if (!MCP_TOKEN) throw new Error("Set FORGE_MCP_TOKEN before starting Forge MCP.");
const sessions = new Map();
const pairing = new Map();
const pending = new Map();
const wss = new WebSocketServer({ noServer: true });

function sendToBrowser(sessionId, action, payload = {}, timeoutMs = 20000) {
  const session = sessions.get(sessionId);
  if (!session || session.readyState !== WebSocket.OPEN) throw new Error("No Forge browser is paired. Open Forge and pair it first.");
  const id = crypto.randomUUID();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error("Forge browser did not respond in time.")); }, timeoutMs);
    pending.set(id, { resolve, reject, timer });
    session.send(JSON.stringify({ id, action, payload }));
  });
}
function auth(req) {
  return req.headers.authorization === `Bearer ${MCP_TOKEN}`;
}
const ALLOWED_ORIGINS = new Set([
  "https://barangel-forge.vercel.app",
  "https://wandabarangel-max.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
]);
function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (!ALLOWED_ORIGINS.has(origin)) return false;
  res.setHeader("access-control-allow-origin", origin);
  res.setHeader("vary", "Origin");
  res.setHeader("access-control-allow-methods", "POST,OPTIONS");
  res.setHeader("access-control-allow-headers", "content-type,authorization");
  return true;
}
function json(res, status, body) {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}
function createMcp() {
  const mcp = new McpServer({ name: "barAngel Forge", version: "0.1.0" });
  mcp.tool("forge_pair_browser", "Create a short-lived pairing code. Enter it in the Forge website's External AI Agent panel.", {}, async () => {
    const code = String(crypto.randomInt(100000, 999999));
    pairing.set(code, { expires: Date.now() + 5 * 60 * 1000 });
    return { content: [{ type: "text", text: `Pairing code: ${code}. It expires in five minutes. In Forge, enter this code and connect.` }] };
  });
  mcp.tool("forge_status", "Check whether a Forge browser is paired and ready.", {}, async () => {
    const connected = [...sessions.values()].some(s => s.readyState === WebSocket.OPEN);
    return { content: [{ type: "text", text: JSON.stringify({ pairedBrowserConnected: connected, project: "barAngel Forge", capabilities: ["scene inspection", "scene commands", "code execution in browser workers", "compile and run", "animation preview"] }) }] };
  });
  mcp.tool("forge_inspect", "Read the active Forge project and scene summary.", {}, async () => {
    const sessionId = [...sessions.entries()].find(([,s]) => s.readyState === WebSocket.OPEN)?.[0];
    if (!sessionId) throw new Error("No browser is paired. Pair Forge first.");
    const result = await sendToBrowser(sessionId, "inspect");
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  });
  mcp.tool("forge_apply_scene_commands", "Apply validated object creation, transform, spin and keyframe commands to the active Forge scene. Ask the user before destructive changes.", {
    commands: z.array(z.object({
      op: z.enum(["add", "update", "delete", "spin", "keyframe", "camera", "sky"]),
      id: z.string().max(100).optional(),
      type: z.string().max(40).optional(),
      position: z.array(z.number().finite()).length(3).optional(),
      rotation: z.array(z.number().finite()).length(3).optional(),
      scale: z.array(z.number().finite()).length(3).optional(),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
      time: z.number().min(0).max(3600).optional(),
      rpm: z.number().min(-10000).max(10000).optional(),
      axis: z.enum(["x", "y", "z"]).optional(),
      params: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])).optional()
    })).max(100)
  }, async ({ commands }) => {
    const sessionId = [...sessions.entries()].find(([,s]) => s.readyState === WebSocket.OPEN)?.[0];
    if (!sessionId) throw new Error("No browser is paired. Pair Forge first.");
    const result = await sendToBrowser(sessionId, "applyCommands", { commands });
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  });
  mcp.tool("forge_run_code", "Run code in the paired Forge browser's isolated code worker. Supports Python and JavaScript only; compilation of other languages uses forge_compile.", {
    language: z.enum(["python", "javascript"]),
    code: z.string().min(1).max(30000)
  }, async ({ language, code }) => {
    const sessionId = [...sessions.entries()].find(([,s]) => s.readyState === WebSocket.OPEN)?.[0];
    if (!sessionId) throw new Error("No browser is paired. Pair Forge first.");
    const result = await sendToBrowser(sessionId, "runCode", { language, code }, 60000);
    return { content: [{ type: "text", text: JSON.stringify(result) }] };
  });
  mcp.tool("forge_compiler_catalog", "List the currently available hosted compilers and language versions.", {}, async () => {
    const r = await fetch("https://wandbox.org/api/list.json");
    if (!r.ok) throw new Error("Wandbox compiler catalogue unavailable: " + r.status);
    const catalog = await r.json();
    return { content: [{ type: "text", text: JSON.stringify(catalog.map(c => ({ language: c.language, name: c.name, version: c.version, display_name: c["display-name"] }))) }] };
  });
  mcp.tool("forge_compile", "Compile and run source code using a compiler currently advertised by Wandbox. Do not submit secrets or confidential source.", {
    language: z.string().min(1).max(40),
    code: z.string().min(1).max(30000),
    stdin: z.string().max(10000).optional(),
    compiler: z.string().optional()
  }, async ({ language, code, stdin = "", compiler }) => {
    const listRes = await fetch("https://wandbox.org/api/list.json");
    if (!listRes.ok) throw new Error("Compiler catalogue unavailable.");
    const list = await listRes.json();
    const chosen = compiler ? list.find(c => c.name === compiler) : list.find(c => String(c.language).toLowerCase() === language.toLowerCase());
    if (!chosen) throw new Error("No current compiler found for " + language);
    const r = await fetch("https://wandbox.org/api/compile.json", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ compiler: chosen.name, code, stdin, options: "warning" }) });
    if (!r.ok) throw new Error("Compile request failed: " + r.status);
    const out = await r.json();
    return { content: [{ type: "text", text: JSON.stringify({ compiler: chosen["display-name"] || chosen.name, version: chosen.version, compiler_error: out.compiler_error, program_output: out.program_output, program_error: out.program_error, status: out.status }) }] };
  });
  return mcp;
}

const server = http.createServer(async (req, res) => {
  if (!applyCors(req, res)) return json(res, 403, { error: "Origin not allowed" });
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  if (req.url === "/health") return json(res, 200, { ok: true, service: "barAngel Forge MCP" });
  if (req.url === "/pair/claim" && req.method === "POST") {
    let body = ""; for await (const chunk of req) body += chunk;
    let code; try { code = JSON.parse(body).code; } catch {}
    const ticket = pairing.get(String(code || ""));
    if (!ticket || ticket.expires < Date.now()) return json(res, 401, { error: "Invalid or expired pairing code" });
    pairing.delete(String(code));
    const sessionId = crypto.randomUUID();
    const bridgeToken = crypto.randomBytes(32).toString("hex");
    sessions.set(sessionId, { readyState: WebSocket.CLOSED, token: bridgeToken });
    return json(res, 200, { sessionId, bridgeToken, websocket: process.env.FORGE_PUBLIC_WS_URL || `ws://localhost:${PORT}/bridge` });
  }
  if (req.url === "/mcp" && req.method === "POST") {
    if (!auth(req)) return json(res, 401, { error: "Unauthorized" });
    let body = ""; for await (const chunk of req) body += chunk;
    let parsed; try { parsed = JSON.parse(body); } catch { return json(res, 400, { error: "Invalid JSON" }); }
    const mcp = createMcp();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => { transport.close(); mcp.close(); });
    await mcp.connect(transport);
    await transport.handleRequest(req, res, parsed);
    return;
  }
  json(res, 404, { error: "Not found" });
});
server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname !== "/bridge") return socket.destroy();
  const session = sessions.get(url.searchParams.get("sessionId"));
  if (!session || url.searchParams.get("token") !== session.token) return socket.destroy();
  wss.handleUpgrade(req, socket, head, ws => wss.emit("connection", ws, req, session));
});
wss.on("connection", (ws, req, session) => {
  const sessionId = [...sessions.entries()].find(([,s]) => s === session)?.[0];
  sessions.set(sessionId, ws);
  ws.on("message", raw => {
    let msg; try { msg = JSON.parse(raw.toString()); } catch { return; }
    const job = pending.get(msg.id);
    if (job) { clearTimeout(job.timer); pending.delete(msg.id); job.resolve(msg.result ?? msg.error); }
  });
  ws.on("close", () => { sessions.delete(sessionId); });
});
server.listen(PORT, () => console.log(`barAngel Forge MCP listening on :${PORT}`));
