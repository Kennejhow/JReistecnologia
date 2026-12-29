import http from "node:http";
import { randomUUID } from "node:crypto";
import { scenarios, getSessionLimit } from "../assets/js/demo-replies.mjs";
import { advanceConversation, cleanState } from "../assets/js/salon-flow.mjs";

const mode = process.env.DEMO_MODE || "disabled";
const endpoint = process.env.N8N_WEBHOOK_URL;
const secret = process.env.N8N_WEBHOOK_SECRET;
const origin = process.env.SITE_ORIGIN || "http://127.0.0.1:8080";
const port = Number(process.env.PORT || 8787);
const sessions = new Map();
const limits = new Map();
const ttl = 15 * 60 * 1000;
let globalWindow = Date.now(), globalCount = 0, inflight = 0;
const isMock = mode === "mock";

function validEndpoint() {
  if (mode !== "n8n" || !endpoint || !secret) return false;
  try {
    const url = new URL(endpoint);
    return !url.username && !url.password && (url.protocol === "https:"
      || (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)));
  } catch { return false; }
}

function sweep(now = Date.now()) {
  for (const [key, value] of sessions) if (!value.busy && value.expires <= now) sessions.delete(key);
  for (const [key, value] of limits) if (value.expires <= now) limits.delete(key);
}
setInterval(sweep, 60_000).unref();

function send(res, status, data) {
  if (res.destroyed || res.writableEnded) return;
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  // Do not destroy the request before returning a meaningful 413.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 4096) { req.resume(); throw new Error("too_large"); }
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function readUpstream(response) {
  if (!response.ok || !response.body) throw new Error("upstream");
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) { await reader.cancel(); throw new Error("upstream_size"); }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (data.ok !== true || typeof data.reply !== "string" || !data.reply.trim()
    || data.reply.length > 1500 || data.mode !== "scripted") throw new Error("upstream_format");
  return data;
}

const server = http.createServer(async (req, res) => {
  if (req.headers.origin !== origin) return send(res, 403, { ok: false, error: "origin" });
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  if (req.url !== "/api/demo") return send(res, 404, { ok: false, error: "not_found" });
  if (req.method === "OPTIONS") {
    res.writeHead(204, { "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" });
    return res.end();
  }
  if (req.method !== "POST") return send(res, 405, { ok: false, error: "method" });
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) {
    return send(res, 415, { ok: false, error: "content_type" });
  }
  if (!isMock && !validEndpoint()) return send(res, 503, { ok: false, error: "not_configured" });
  if (Number(req.headers["content-length"] || 0) > 4096) {
    req.resume();
    return send(res, 413, { ok: false, error: "too_large" });
  }

  const now = Date.now();
  sweep(now);
  if (now - globalWindow >= 3600000) { globalWindow = now; globalCount = 0; }
  const ip = req.socket.remoteAddress || "unknown";
  let limit = limits.get(ip);
  if (!limit) {
    if (limits.size >= 10000) return send(res, 429, { ok: false, error: "limit" });
    limit = { count: 0, expires: now + ttl };
    limits.set(ip, limit);
  }
  if (limit.count >= 60 || globalCount >= 100 || inflight >= 5) {
    return send(res, 429, { ok: false, error: "limit" });
  }
  limit.count++;
  globalCount++;
  inflight++;

  try {
    let body;
    try { body = await readBody(req); }
    catch (error) {
      return send(res, error.message === "too_large" ? 413 : 400, { ok: false, error: "invalid_body" });
    }
    if (!body || typeof body.segment !== "string" || !Object.hasOwn(scenarios, body.segment)
      || typeof body.message !== "string" || !body.message.trim() || body.message.length > 300
      || (body.session !== undefined && (typeof body.session !== "string" || body.session.length > 64))) {
      return send(res, 400, { ok: false, error: "invalid_request" });
    }
    const message = body.message.trim();
    let id = body.session || "";
    let session = sessions.get(id);
    if (!session || session.segment !== body.segment || session.ip !== ip) {
      if (sessions.size >= 1000) return send(res, 429, { ok: false, error: "limit" });
      id = randomUUID();
      session = { segment: body.segment, ip, state: body.segment === "salao" ? cleanState(null) : null, count: 0, expires: now + ttl, busy: false };
      sessions.set(id, session);
    }
    if (session.count >= getSessionLimit(body.segment) || session.busy) return send(res, 429, { ok: false, error: "session_limit" });
    session.count++;
    session.busy = true;
    try {
      if (isMock) {
        const next = advanceConversation(body.segment, message, session.state);
        session.state = next.state;
        return send(res, 200, { ok: true, reply: next.reply, suggestions: next.suggestions, mode: "mock", session: id });
      }
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-JReis-Secret": secret },
        body: JSON.stringify({ segment: body.segment, message, ...(body.segment === "salao" ? {state: session.state} : {}) }),
        signal: AbortSignal.timeout(15000),
        redirect: "error"
      });
      const data = await readUpstream(response);
      session.state = body.segment === "salao" ? cleanState(data.state) : null;
      const suggestions = Array.isArray(data.suggestions) ? data.suggestions.filter(value => typeof value === "string" && value.trim() && value.length <= 80).slice(0, 4) : [];
      return send(res, 200, { ok: true, reply: data.reply, suggestions, mode: data.mode, session: id });
    } finally {
      session.expires = Date.now() + ttl;
      session.busy = false;
    }
  } catch {
    return send(res, 502, { ok: false, error: "upstream_failed" });
  } finally { inflight--; }
});
server.requestTimeout = 20000;
server.headersTimeout = 10000;
server.listen(port, "127.0.0.1", () => console.log("J Reis API local: " + server.address().port));
