import http from "node:http";
import { createDiagnosticHandler, DIAG_PATH } from "./diagnostic.mjs";
import { createStaging } from "./staging.mjs";
import { validWebhookUrl } from "./endpoints.mjs";
import { createPublicGate, PUBLIC_PATH, PUBLIC_ORIGIN, PREVIEW_PATH } from "./public-demo.mjs";
import { randomUUID } from "node:crypto";
import { scenarios, getSessionLimit } from "../assets/js/demo-replies.mjs";
import { advanceConversation, cleanState } from "../assets/js/salon-flow.mjs";
import { buildGenerationRequest, cleanHistory, blockedMessage, defaultSuggestions, MAX_AI_TURNS, MAX_OUTPUT_TOKENS, AI_MODEL } from "./generative.mjs";

const mode = process.env.DEMO_MODE || "disabled";
const endpoint = process.env.N8N_WEBHOOK_URL;
const secret = process.env.N8N_WEBHOOK_SECRET;
const origin = process.env.SITE_ORIGIN || "http://127.0.0.1:8080";
const port = Number(process.env.PORT || 8787);
const staging = createStaging(process.env);
const publicGate = createPublicGate(process.env, staging);
const previewGate = createPublicGate(process.env, staging, fetch, true);
const diagnosticHandler = createDiagnosticHandler(process.env, staging);
const sessions = new Map();
const limits = new Map();
const ttl = 15 * 60 * 1000;
let globalWindow = Date.now(), globalCount = 0, inflight = 0;
const isMock = mode === "mock";
const isAI = mode === "generative";
let budget = null;
// Requires explicit opt-in plus valid local ledger. Failure is fail-closed.
if (isAI && process.env.AI_ENABLED === "true") {
  try {
    const { openBudget } = await import("./budget.mjs");
    const cap = Number(process.env.AI_MONTHLY_CAP_BRL || "18");
    budget = openBudget(process.env.AI_BUDGET_DB || undefined, cap);
  } catch { console.error("AI disabled: local budget ledger unavailable or invalid."); }
}

function validEndpoint() {
  if ((!isAI && mode !== "n8n") || (isAI && !budget) || !endpoint || !secret) return false;
  return validWebhookUrl(endpoint, isAI, Boolean(staging));
}

function sweep(now = Date.now()) {
  for (const [key, value] of sessions) if (!value.busy && value.expires <= now) sessions.delete(key);
  for (const [key, value] of limits) if (value.expires <= now) limits.delete(key);
}
setInterval(sweep, 60_000).unref();

function send(res, status, data) {
  if (res.destroyed || res.writableEnded) return;
  if(staging && data?.ok===false && typeof data.error==="string") console.info("DEMO status="+status+" reason="+data.error);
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

async function readUpstream(response, expectedMode = "scripted") {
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
    || data.reply.length > 1500 || data.mode !== expectedMode) throw new Error("upstream_format");
  return data;
}

const server = http.createServer(async (req, res) => {
  if(req.url === DIAG_PATH) { if(!diagnosticHandler)return send(res,404,{ok:false,error:"not_found"}); return diagnosticHandler(req,res); }
  const publicRequest = req.url === PUBLIC_PATH;
  const previewRequest = req.url === PREVIEW_PATH;
  const verifiedRequest = publicRequest || previewRequest;
  const requestScope = publicRequest ? "public" : previewRequest ? "preview" : "private";
  if(publicRequest){
    if(!publicGate || !validEndpoint()) return send(res,404,{ok:false,error:"not_found"});
  } else if(staging){
    try { if(await staging.handleLogin(req,res))return; } catch { return send(res,400,{ok:false,error:"login_failed"}); }
    if(!staging.authorize(req,res))return;
    if(previewRequest && (!previewGate || !validEndpoint())) return send(res,404,{ok:false,error:"not_found"});
    if(req.url==="/healthz")return send(res,200,{ok:true,configured:isMock||validEndpoint()});
    if(req.url!=="/api/demo" && !previewRequest){
      try{if(await staging.serve(req,res))return;}catch{return send(res,500,{ok:false,error:"static_unavailable"});}
      return send(res,404,{ok:false,error:"not_found"});
    }
  }
  const allowedOrigin = publicRequest ? PUBLIC_ORIGIN : origin;
  if (req.headers.origin !== allowedOrigin) { if(staging)console.info("DEMO status=403 reason=origin_"+(req.headers.origin===undefined?"missing":req.headers.origin==="null"?"null":"mismatch")); return send(res, 403, { ok: false, error: "origin" }); }
  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader("Vary", "Origin");
  if (req.url !== "/api/demo" && !(previewRequest && staging) && !publicRequest) return send(res, 404, { ok: false, error: "not_found" });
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
  if (limit.count >= (isAI ? 20 : 60) || globalCount >= 100 || inflight >= 5) {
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
    if (verifiedRequest && id && (!session || session.scope !== requestScope || session.expires <= now || session.segment !== body.segment || session.ip !== ip)) {
      return send(res, 403, {ok:false,error:"verification_required"});
    }
    if (!session || session.scope !== requestScope || session.segment !== body.segment || session.ip !== ip) {
      if (verifiedRequest && !(await (publicRequest?publicGate:previewGate)(body.challenge))) return send(res,403,{ok:false,error:"verification_required"});
      if (sessions.size >= 1000) return send(res, 429, { ok: false, error: "limit" });
      id = randomUUID();
      session = { scope:requestScope, segment: body.segment, ip, state: body.segment === "salao" ? cleanState(null) : null, history: [], count: 0, expires: now + ttl, busy: false };
      sessions.set(id, session);
    }
    if (session.count >= (isAI ? MAX_AI_TURNS : getSessionLimit(body.segment)) || session.busy) return send(res, 429, { ok: false, error: "session_limit" });
    session.count++;
    session.busy = true;
    try {
      if (isMock) {
        const next = advanceConversation(body.segment, message, session.state);
        session.state = next.state;
        return send(res, 200, { ok: true, reply: next.reply, suggestions: next.suggestions, mode: "mock", session: id });
      }
      if (isAI) {
        const blocked = blockedMessage(body.segment, message);
        if (blocked) return send(res, 200, {ok:true,reply:blocked,suggestions:defaultSuggestions(body.segment),mode:"screened",session:id});
        // Only constrained input and recent history are passed to the fixed n8n workflow.
        const history = cleanHistory(session.history, body.segment);
        const providerRequest = buildGenerationRequest(body.segment,message,history);
        // UTF-8 bytes are a conservative text-token upper bound; add chat framing margin.
        const inputBound = Buffer.byteLength(JSON.stringify(providerRequest), "utf8") + 1024;
        if (inputBound > 10000) return send(res, 400,{ok:false,error:"input_limit"});
        const reservation = budget.reserve(inputBound,MAX_OUTPUT_TOKENS,new Date(),verifiedRequest);
        if (!reservation) return send(res, 429,{ok:false,error:verifiedRequest?"public_budget_exhausted":"budget_exhausted"});
        const aiResponse = await fetch(endpoint, {
          method:"POST",headers:{"Content-Type":"application/json","X-JReis-Secret":secret},
          body:JSON.stringify({segment:body.segment,message,history}),
          signal:AbortSignal.timeout(15000),redirect:"error"
        });
        if(aiResponse.status===402)return send(res,503,{ok:false,error:"credit_exhausted"});
        const data = await readUpstream(aiResponse,"ai");
        const usage=data.usage;
        if(data.model !== AI_MODEL) throw Error("unexpected_model");
        if(!usage||!Number.isSafeInteger(usage.input_tokens)||!Number.isSafeInteger(usage.output_tokens)
          ||usage.input_tokens<1||usage.output_tokens<1||usage.output_tokens>MAX_OUTPUT_TOKENS){
          throw Error("usage_missing_or_invalid");
        }
        // Reconcile successful requests only. Keep the full reservation for errors/timeouts.
        if(usage.input_tokens>inputBound)throw Error("input_boundary_exceeded");
        if(!budget.settle(reservation,usage))throw Error("budget_reconcile_failed");
        const reply=data.reply.slice(0,600);
        session.history=cleanHistory([...history,{role:"user",content:message},{role:"assistant",content:reply}],body.segment);
        return send(res,200,{ok:true,reply,suggestions:defaultSuggestions(body.segment),mode:"ai",session:id});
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
server.listen(port, staging?"0.0.0.0":"127.0.0.1", () => console.log("J Reis API local: " + server.address().port));
