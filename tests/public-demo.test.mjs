import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createPublicGate, PUBLIC_ACTION, PUBLIC_HOSTNAME, PUBLIC_ORIGIN, PUBLIC_PATH } from "../api/public-demo.mjs";
import { openBudget, costMicros } from "../api/budget.mjs";
import { DatabaseSync } from "node:sqlite";
const env={PUBLIC_DEMO_ENABLED:"true",DEMO_MODE:"generative",AI_ENABLED:"true",TURNSTILE_SECRET:"test-fixture-not-production"};

test("public gate requires explicit production configuration and validates hostname, action, and single-use response",async()=>{
  assert.equal(createPublicGate({},true),null);
  assert.equal(createPublicGate(env,null),null);
  for(const value of ["","1x0000000000000000000000000000000AA","2x0000000000000000000000000000000AA"])assert.equal(createPublicGate({...env,TURNSTILE_SECRET:value},true),null);
  let calls=0, used=new Set();
  const verify=createPublicGate(env,true,async(url,request)=>{
    calls++;
    assert.equal(url,"https://challenges.cloudflare.com/turnstile/v0/siteverify");
    assert.equal(request.body.get("secret"),env.TURNSTILE_SECRET);
    const token=request.body.get("response");
    assert.equal(request.redirect,"error");
    if(token==="network")throw Error("offline");
    let result={success:!used.has(token),hostname:PUBLIC_HOSTNAME,action:PUBLIC_ACTION};
    used.add(token);
    if(token==="bad-host")result.hostname="other.example";
    if(token==="bad-action")result.action="other";
    return {ok:true,json:async()=>result};
  });
  for(const token of [undefined,""," ".repeat(20),"x".repeat(2049),{}])assert.equal(await verify(token),false);
  assert.equal(calls,0);
  for(const token of ["bad-host","bad-action","network"])assert.equal(await verify(token),false);
  assert.equal(await verify("valid-one"),true);
  assert.equal(await verify("valid-one"),false);
});

test("old ledger migration preserves private reservations and public cap survives restarts, with Brazilian midnight rollover",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"jreis-public-"));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,"ledger.sqlite"), day=new Date("2026-12-29T02:30:00Z");
  const old=new DatabaseSync(path);
  old.exec("CREATE TABLE ai_budget(id TEXT PRIMARY KEY, month TEXT NOT NULL, micros INTEGER NOT NULL, status TEXT NOT NULL); INSERT INTO ai_budget VALUES ('old','2026-12',100000,'settled')");
  old.close();
  const db=openBudget(path);
  assert.equal(db.used(day),100000);
  const r=db.reserve(500000,0,day,true);assert.ok(r);
  assert.equal(db.reserve(50000,0,day,true),null);
  assert.ok(db.reserve(100000,0,day,false));
  db.close();
  const again=openBudget(path);
  assert.equal(again.used(day),100000+costMicros(500000,0)+costMicros(100000,0));
  assert.equal(again.reserve(50000,0,day,true),null);
  assert.ok(again.reserve(50000,0,new Date("2026-12-29T03:00:00Z"),true));
  assert.ok(again.settle(r,{input_tokens:1,output_tokens:1}));
  assert.ok(again.reserve(500000,0,day,true));
  again.close();
});

test("public route is closed by default and cannot bypass owner login",async t=>{
  const child=spawn(process.execPath,["api/server.mjs"],{env:{...process.env,PORT:"0",DEMO_MODE:"mock",SERVE_SITE:"true",SITE_ORIGIN:"https://stage.example",SITE_HTTP_USER:"owner",SITE_HTTP_PASSWORD:"test-password-fixture-only",AI_BUDGET_DB:"/data/budget.sqlite",PUBLIC_DEMO_ENABLED:"false"},stdio:["ignore","pipe","inherit"]});
  t.after(()=>child.kill());
  const [line]=await once(child.stdout,"data");
  const base="http://127.0.0.1:"+/local: (\d+)/.exec(String(line))[1];
  const headers={Origin:PUBLIC_ORIGIN,"Content-Type":"application/json"};
  const body=JSON.stringify({segment:"salao",message:"Oi!",challenge:"fake"});
  assert.equal((await fetch(base+PUBLIC_PATH,{method:"POST",headers,body})).status,404);
  assert.equal((await fetch(base+"/api/demo",{method:"POST",headers,body})).status,401);
  assert.equal((await fetch(base+"/",{redirect:"manual"})).status,303);
});

test("private preview verifies only the staging hostname even when anonymous public access is disabled",async()=>{
  const config={...env,PUBLIC_DEMO_ENABLED:"false",SITE_ORIGIN:"https://jreis-homologacao.kuvmds.easypanel.host"};
  let hostname=PUBLIC_HOSTNAME;
  const verify=createPublicGate(config,true,async()=>({ok:true,json:async()=>({success:true,hostname,action:PUBLIC_ACTION})}),true);
  assert.ok(verify);
  assert.equal(await verify("fixture"),false);
  hostname=new URL(config.SITE_ORIGIN).hostname;
  assert.equal(await verify("fixture"),true);
  assert.equal(createPublicGate(config,true),null);
});
