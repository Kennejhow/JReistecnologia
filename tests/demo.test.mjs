import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { runInNewContext } from "node:vm";
import { scenarios, getReply } from "../assets/js/demo-replies.mjs";
import { advanceConversation, cleanState } from "../assets/js/salon-flow.mjs";

test("four profiles, accent-insensitive typed replies and unknown inputs", () => {
  assert.equal(Object.keys(scenarios).length, 4);
  for (const [key, profile] of Object.entries(scenarios)) {
    assert.match(getReply(key, "Oi!"), /Olá|Oi!/);
    for (const question of profile.options) assert.doesNotMatch(getReply(key, question), /Experimente uma das perguntas/);
  }
  assert.match(getReply("salao", "Quanto custa?"), /R\$ 60/);
  assert.match(getReply("salao", "Amanhã tem horário?"), /10h/);
  assert.match(getReply("salao", "10h"), /simulado/);
  assert.equal(scenarios.salao.examples.length,29);
  assert.deepEqual([1,2,3].map(block=>scenarios.salao.examples.filter(row=>row.block===block).length),[10,9,10]);
  assert.match(getReply("salao", "Preciso remarcar o corte para amanhã às 10h, por favor"), /quinta/);
  assert.match(getReply("salao", "É muito caro, tem desconto?"), /R\$ 95/);
  assert.match(getReply("salao", "Tenho alergia à amônia, posso colorir o cabelo?"), /alergia/);
  assert.match(getReply("salao", "13h30"), /13h30/);
  assert.match(getReply("salao", "sexta 11h"), /sexta/);
  assert.match(getReply("__proto__", "oi"), /válido/);
});

async function launch(t, mode, config = {}) {
  const env = { ...process.env, PORT: "0", DEMO_MODE: mode, SITE_ORIGIN: "http://127.0.0.1:8080" };
  delete env.N8N_WEBHOOK_URL; delete env.N8N_WEBHOOK_SECRET;
  Object.assign(env, config);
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
    assert.equal(result.reply,advanceConversation(segment,profile.options[0],null).reply);
    assert.ok(result.session);
    if (segment === "salao") {
      for (let i=1;i<30;i++) assert.equal((await request(url,{segment,message:"Oi",session:result.session})).status,200);
      assert.equal((await request(url,{segment,message:"Oi",session:result.session})).status,429);
      const other=await (await request(url,{segment:"loja",message:"Oi",session:result.session})).json();
      assert.notEqual(other.session,result.session);
    }
  }
  let result;
  for (let i=0;i<60;i++) { result=await request(url,{segment:"loja",message:"Oi"}); if(result.status===429)break; }
  assert.equal(result.status,429);
});
test("API disabled by default; no paid call", async t => {
  const url = await launch(t,"disabled");
  assert.equal((await request(url,{segment:"salao",message:"Oi"})).status,503);
});

const workflow = JSON.parse(await readFile(new URL("../workflows/jreis-demo.json", import.meta.url), "utf8"));
const code = workflow.nodes.find(node => node.type === "n8n-nodes-base.code").parameters.jsCode;
function runRules(body) {
  const result = runInNewContext("(function () { " + code + "\n})()", { $json: { body } }, { timeout: 1000 });
  return JSON.parse(JSON.stringify(result[0].json));
}
test("n8n workflow has only three nodes; scripted replies match all local rules", () => {
  assert.equal(workflow.active, false);
  assert.deepEqual(workflow.nodes.map(node => node.type), [
    "n8n-nodes-base.webhook", "n8n-nodes-base.code", "n8n-nodes-base.respondToWebhook"
  ]);
  assert.equal(workflow.nodes[0].parameters.authentication, "headerAuth");
  for (const [segment, profile] of Object.entries(scenarios)) {
    for (const example of profile.examples) {
      assert.equal(getReply(segment,example.question),example.reply);
      assert.deepEqual(runRules({segment,message:example.question}),{ok:true,...advanceConversation(segment,example.question,null),mode:"scripted"});
    }
    for (const message of ["Oi!", ...profile.options, "texto desconhecido", "Quanto custa?", "10h"]) {
      assert.deepEqual(runRules({segment,message}), {ok:true, ...advanceConversation(segment,message,null), mode:"scripted"});
    }
  }
  for (const invalid of [null, {}, {segment:"__proto__",message:"Oi"}, {segment:"loja",message:" "}, {segment:"salao",message:"x".repeat(301)}]) {
    assert.deepEqual(runRules(invalid), {ok:false,error:"invalid_request"});
  }
});

test("API n8n mode sends only message and enumerated session state; rejects AI mode", async t => {
  let requests=0;
  const webhook=createServer(async (req,res) => {
    try {
      assert.equal(req.headers["x-jreis-secret"],"fake-test-secret");
      assert.equal(req.method,"POST");
      assert.equal(req.url,"/webhook/jreis-demo-programado");
      const chunks=[];
      for await(const c of req) chunks.push(c);
      const body=JSON.parse(Buffer.concat(chunks).toString());
      assert.deepEqual(Object.keys(body).sort(),body.segment==="salao"?["message","segment","state"]:["message","segment"]);
      if(body.segment==="salao")assert.deepEqual(body.state,cleanState(body.state));
      requests++;
      res.writeHead(200,{"Content-Type":"application/json"});
      const result=runRules(body);
      // Old or unexpected model response must not be accepted.
      if(body.message==="modo-invalido") result.mode="ai";
      res.end(JSON.stringify(result));
    } catch {res.writeHead(500).end();}
  });
  webhook.listen(0,"127.0.0.1");
  await once(webhook,"listening");
  t.after(()=>webhook.close());
  const url=await launch(t,"n8n",{
    N8N_WEBHOOK_URL:"http://127.0.0.1:"+webhook.address().port+"/webhook/jreis-demo-programado",
    N8N_WEBHOOK_SECRET:"fake-test-secret"
  });
  for (const [segment, profile] of Object.entries(scenarios)) {
    const res=await request(url,{segment,message:profile.options[0]});
    assert.equal(res.status,200);
    const result=await res.json();
    assert.equal(result.mode,"scripted");
    assert.equal(result.reply,advanceConversation(segment,profile.options[0],null).reply);
    assert.ok(result.session);
  }
  assert.equal((await request(url,{segment:"salao",message:"modo-invalido"})).status,502);
  let session="";
  for(const [message,pattern] of [["Quero agendar uma manicure",/manicure/i],["De manhã",/manicure.*10h/i],["Pode sim",/Agendamento simulado concluído.*manicure.*10h/i]]){
    const res=await request(url,{segment:"salao",message,session});
    assert.equal(res.status,200);const data=await res.json();assert.match(data.reply,pattern);session=data.session;
  }
  assert.equal(requests,8);
});

test("salon conversation: preserves service, day and time; confirms only on yes",()=>{
  let state=cleanState(null);
  const ask=(message)=>{const r=advanceConversation("salao",message,state);state=r.state;return r;};
  assert.match(ask("Quero agendar uma manicure").reply,/manicure.*R\$ 35/i);
  assert.equal(state.service,"manicure");
  assert.match(ask("De manhã").reply,/confirmar.*manicure.*10h/i);
  assert.equal(state.phase,"confirm");
  assert.doesNotMatch(ask("Não").reply,/concluído/);
  assert.notEqual(state.phase,"done");
  assert.match(ask("15h").reply,/confirmar.*manicure.*15h/i);
  assert.match(ask("Pode sim").reply,/Agendamento simulado concluído.*manicure.*15h/i);
  assert.equal(state.phase,"done");
  assert.match(ask("Não quero cancelar").reply,/Nenhum cancelamento/i);
  assert.match(ask("Quero falar com uma pessoa de verdade").reply,/equipe/i);
});
test("salon conversation: new schedule, reschedule, explicit cancel and invalid slots",()=>{
  let state=cleanState(null);
  const ask=(message)=>{const r=advanceConversation("salao",message,state);state=r.state;return r;};
  assert.match(ask("10h").reply,/Qual serviço/i);
  assert.match(ask("Manicure").reply,/manicure.*10h/i);
  assert.match(ask("Não quero remarcar, quero cancelar").reply,/cancelar manicure/i);
  assert.equal(state.action,"cancel");
  assert.match(ask("Só cancelar mesmo").reply,/Cancelamento simulado concluído/);
  assert.match(ask("Preciso remarcar o corte de amanhã às 10h").reply,/quinta.*14h.*sexta.*11h/i);
  assert.match(ask("Qui 14h").reply,/confirmar.*corte.*quinta.*14h/i);
  assert.match(ask("Confirmar").reply,/Remarcação simulada concluída/);
  state=cleanState(null);
  assert.match(ask("Tem vaga sábado?").reply,/Qual serviço/i);
  assert.equal(state.day,"sabado");
  assert.match(ask("Manicure").reply,/sábado/i);
  assert.match(ask("18h").reply,/não está disponível/);
  assert.notEqual(state.phase,"done");
  assert.match(ask("15h").reply,/sábado.*15h/i);
});
