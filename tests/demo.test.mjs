import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { scenarios, getReply } from "../assets/js/demo-replies.mjs";

test("four profiles, accent-insensitive typed replies and unknown inputs", () => {
  assert.equal(Object.keys(scenarios).length, 4);
  for (const [key, profile] of Object.entries(scenarios)) {
    assert.match(getReply(key, "Oi!"), /Olá/);
    for (const question of profile.options) assert.doesNotMatch(getReply(key, question), /Experimente uma das perguntas/);
  }
  assert.match(getReply("salao", "Quanto custa?"), /R\$ 60/);
  assert.match(getReply("salao", "Amanhã tem horário?"), /10h/);
  assert.match(getReply("salao", "10h"), /simulado/);
  assert.match(getReply("__proto__", "oi"), /válido/);
});

async function launch(t, mode) {
  const env = { ...process.env, PORT: "0", DEMO_MODE: mode, SITE_ORIGIN: "http://127.0.0.1:8080" };
  delete env.N8N_WEBHOOK_URL; delete env.N8N_WEBHOOK_SECRET;
  const child = spawn(process.execPath, ["api/server.mjs"], { env, stdio: ["ignore", "pipe", "inherit"] });
  t.after(() => child.kill());
  const [line] = await once(child.stdout, "data");
  const port = /local: (\d+)/.exec(line.toString())[1];
  return "http://127.0.0.1:" + port + "/api/demo";
}
function request(url, body, headers = {}) {
  return fetch(url, { method: "POST", headers: { Origin: "http://127.0.0.1:8080", "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
}
test("API mock, preflight, validation, session isolation, rate limits", async t => {
  const url = await launch(t, "mock");
  const preflight = await fetch(url, { method: "OPTIONS", headers: { Origin: "http://127.0.0.1:8080" } });
  assert.equal(preflight.status, 204);
  assert.equal((await request(url, { segment:"salao", message:"Oi" }, { Origin:"https://invalid.example" })).status, 403);
  assert.equal((await request(url, { segment:"salao", message:"Oi" }, {"Content-Type":"text/plain"})).status, 415);
  assert.equal((await request(url, { segment:"__proto__", message:"Oi" })).status, 400);
  assert.equal((await request(url, { segment:"salao", message:"a".repeat(301) })).status, 400);
  assert.equal((await request(url, { segment:"salao", message:"a".repeat(5000) })).status, 413);
  for (const [segment, profile] of Object.entries(scenarios)) {
    const first = await request(url, { segment, message:profile.options[0] });
    assert.equal(first.status, 200);
    const result = await first.json();
    assert.equal(result.mode,"mock");
    assert.equal(result.reply,getReply(segment,profile.options[0]));
    assert.ok(result.session);
    if (segment === "salao") {
      for (let i=1;i<10;i++) assert.equal((await request(url,{segment,message:"Oi",session:result.session})).status,200);
      assert.equal((await request(url,{segment,message:"Oi",session:result.session})).status,429);
      const other=await (await request(url,{segment:"loja",message:"Oi",session:result.session})).json();
      assert.notEqual(other.session,result.session);
    }
  }
  let result;
  for (let i=0;i<10;i++) { result=await request(url,{segment:"loja",message:"Oi"}); if(result.status===429)break; }
  assert.equal(result.status,429);
});
test("API disabled by default; no paid call", async t => {
  const url = await launch(t,"disabled");
  assert.equal((await request(url,{segment:"salao",message:"Oi"})).status,503);
});
