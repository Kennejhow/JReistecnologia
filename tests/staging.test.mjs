import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createStaging } from "../api/staging.mjs";
import { validWebhookUrl } from "../api/endpoints.mjs";

test("staging refuses insecure credentials, HTTP origin, and ephemeral ledger",()=>{
  const valid={SERVE_SITE:"true",SITE_ORIGIN:"https://staging.example.com",SITE_HTTP_USER:"owner",SITE_HTTP_PASSWORD:"test-password-only-for-fixture",AI_BUDGET_DB:"/data/budget.sqlite"};
  assert.ok(createStaging(valid));
  for(const bad of [{SITE_ORIGIN:"http://staging.example.com"},{SITE_HTTP_PASSWORD:"short"},{AI_BUDGET_DB:"/tmp/budget.sqlite"},{SITE_ORIGIN:"https://staging.example.com/foo"}])assert.throws(()=>createStaging({...valid,...bad}),/Invalid staging configuration/);
  assert.equal(createStaging({}),null);
});

test("private staging serves site, protects API, forbids source and uses same-origin endpoint",async t=>{
  const origin="https://staging.example.com";
  const user="staging-test", password="test-password-only-for-fixture";
  const child=spawn(process.execPath,["api/server.mjs"],{env:{...process.env,PORT:"0",DEMO_MODE:"mock",SERVE_SITE:"true",SITE_ORIGIN:origin,SITE_HTTP_USER:user,SITE_HTTP_PASSWORD:password,AI_BUDGET_DB:"/data/budget.sqlite"},stdio:["ignore","pipe","inherit"]});
  t.after(()=>child.kill());const [line]=await once(child.stdout,"data");const base="http://127.0.0.1:"+/local: (\d+)/.exec(String(line))[1];
  const auth="Basic "+Buffer.from(user+":"+password).toString("base64");
  const headers={Authorization:auth};
  let anon=await fetch(base+"/",{redirect:"manual"}); assert.equal(anon.status,303); assert.equal(anon.headers.get("location"),"/login");
  const login=await fetch(base+"/login");assert.equal(login.status,200);assert.match(await login.text(),/Acesso privado/);
  assert.equal((await fetch(base+"/assets/js/chat.js")).status,401);
  let r=await fetch(base+"/",{headers});assert.equal(r.status,200);assert.match(r.headers.get("x-robots-tag"),/noindex/);assert.match(r.headers.get("set-cookie"),/HttpOnly; Secure; SameSite=Strict/);assert.equal(r.headers.get("referrer-policy"),"same-origin");const html=await r.text();assert.match(html,/jreis-api-mode" content="same-origin"/);assert.match(html,/connect-src 'self'/);assert.doesNotMatch(html,/connect-src 'none'/);
  r=await fetch(base+"/assets/js/chat.js",{headers});assert.equal(r.status,200);const chatSource=await r.text(); assert.match(chatSource,/hosted \? "\/api\/demo"/);assert.match(chatSource,/referrerPolicy: "same-origin"/);
  for(const url of ["/api/.env","/api/generative.mjs","/workflows/jreis-generativo-apiario.json","/assets/../api/server.mjs"])assert.equal((await fetch(base+url,{headers})).status,404);
  const req=(authorization,requestedOrigin)=>fetch(base+"/api/demo",{method:"POST",headers:{Authorization:authorization,Origin:requestedOrigin,"Content-Type":"application/json"},body:JSON.stringify({segment:"salao",message:"Oi!"})});
  assert.equal((await req("Basic Zm9vOmJhcg==",origin)).status,401);
  assert.equal((await req(auth,"https://another.example.com")).status,403);
  assert.equal((await req(auth,"null")).status,403);
  r=await req(auth,origin);assert.equal(r.status,200);assert.equal((await r.json()).mode,"mock");
  const loginRequest=(u,p,from)=>fetch(base+"/login",{method:"POST",redirect:"manual",headers:{Origin:from,"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({username:u,password:p})});
  assert.equal((await loginRequest(user,password,"https://other.example.com")).status,403);
  assert.equal((await loginRequest(user,"wrong",origin)).status,401);
  r=await loginRequest(user,password,origin); assert.equal(r.status,303); const setCookie=r.headers.get("set-cookie");assert.match(setCookie,/HttpOnly; Secure; SameSite=Strict/);
  const cookie=setCookie.split(";")[0]; assert.ok(cookie.startsWith("__Host-jreis-session="));
  assert.equal((await fetch(base+"/",{headers:{Cookie:cookie}})).status,200);
  assert.equal((await fetch(base+"/api/demo",{method:"POST",headers:{Cookie:cookie,Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({segment:"salao",message:"Oi!"})})).status,200);
  assert.equal((await fetch(base+"/api/demo",{method:"POST",headers:{Cookie:cookie+"x",Origin:origin,"Content-Type":"application/json"},body:"{}"})).status,401);
});


test("private staging only allows the fixed internal n8n webhook over HTTP",()=>{
  const internal="http://jreis_n8n:5678/webhook/jreis-demo-luna";
  assert.equal(validWebhookUrl(internal,true,true),true);
  assert.equal(validWebhookUrl(internal,true,false),false);
  assert.equal(validWebhookUrl(internal,false,true),false);
  for(const bad of [internal+"?x=1", internal+"#x", internal.replace(":5678",":80"),internal.replace("jreis_n8n","outside.example.com"),internal.replace("jreis-demo-luna","other")])assert.equal(validWebhookUrl(bad,true,true),false);
  assert.equal(validWebhookUrl("https://n8n.example.com/webhook/jreis-demo-luna",true,true),true);
});
