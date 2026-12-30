import test from "node:test";
import assert from "node:assert/strict";

class Element {
  constructor() { this.children = []; this.handlers = {}; this.attributes = {}; this.dataset = {}; this.value = ""; this.textContent = ""; this.hidden = true; this.disabled = false; }
  append(element) { this.children.push(element); }
  replaceChildren() { this.children = []; }
  addEventListener(type, handler) { (this.handlers[type] ??= []).push(handler); }
  setAttribute(key, value) { this.attributes[key] = value; }
  querySelector() { return this.button; }
  focus() {}
  click() { if (!this.disabled) this.emit("click"); }
  emit(type) { for (const handler of this.handlers[type] ?? []) handler({ preventDefault() {} }); }
}

function fixture(remote) {
  const elements = Object.fromEntries(["demo-form","demo-input","demo-log","demo-title","demo-actions","demo-mode","demo-reset","demo-guide-panel","demo-guide"].map(id => [id,new Element()]));
  elements["demo-form"].button = new Element();
  const segments = ["salao","clinica","restaurante","loja"].map(segment => {
    const el = new Element(); el.dataset.segment = segment; return el;
  });
  globalThis.document = {
    getElementById: id => elements[id],
    querySelectorAll: () => segments,
    createElement: () => new Element()
  };
  globalThis.location = { hostname: remote ? "127.0.0.1" : "example.com", search: "?demo=integrado" };
  return { elements, segments };
}

test("chat: local typed input and quick buttons share reset, limit and segment", async () => {
  const { elements: e, segments } = fixture(false);
  let calls=0;
  const prior=globalThis.fetch;
  globalThis.fetch=() => { calls++; throw Error("unexpected network"); };
  try {
    await import("../assets/js/chat.js?local-test");
    assert.equal(e["demo-form"].hidden,false);
    for (const [i, segment] of segments.entries()) {
      segment.click();
      assert.equal(segment.attributes["aria-pressed"],"true");
      assert.equal(e["demo-log"].children.length,1);
      e["demo-input"].value="Oi!";
      e["demo-form"].emit("submit");
      assert.match(e["demo-log"].children.at(-1).textContent,/Olá|Oi!/);
      e["demo-actions"].children[0].click();
      assert.equal(e["demo-log"].children.length,5);
      assert.ok(e["demo-title"].textContent);
      assert.equal(e["demo-guide-panel"].hidden,false);
      const guideItems=e["demo-guide"].children.flatMap(group=>group.children.at(-1).children);
      assert.ok(guideItems.length>=9);
      if(i===0) {
        assert.equal(guideItems.length,29);
        assert.equal(e["demo-guide"].children.length,3);
        assert.deepEqual(e["demo-guide"].children.map(group=>group.children.at(-1).attributes.start),["1","11","20"]);
      }
      const guideItem=guideItems[1];
      assert.ok(guideItem.children[0].textContent);
      assert.ok(guideItem.children[1].children[1].textContent);
      if (i===0) {
        guideItem.children[0].click();
        assert.equal(e["demo-log"].children.at(-1).textContent,guideItem.children[1].children[1].textContent);
        e["demo-reset"].click();
        const fullGuide=e["demo-guide"].children.flatMap(group=>group.children.at(-1).children);
        fullGuide.forEach(item=>item.children[0].click());
        assert.equal(e["demo-log"].children.length,59);
        assert.equal(e["demo-form"].button.disabled,false);
        fullGuide[0].children[0].click();
        assert.equal(e["demo-form"].button.disabled,true);
      }
      if(i===3) {
        for(let j=0;j<8;j++)e["demo-actions"].children[0].click();
        assert.equal(e["demo-form"].button.disabled,true);
        assert.equal(e["demo-actions"].children.every(el=>el.disabled),true);
        assert.equal(guideItems.every(el=>el.children[0].disabled),true);
        e["demo-reset"].click();
        assert.equal(e["demo-log"].children.length,1);
        assert.equal(e["demo-form"].button.disabled,false);
      }
    }
    assert.equal(calls,0);
  } finally { globalThis.fetch=prior; }
});

test("chat: integrated request, safe text rendering and stale response cancellation",async () => {
  const { elements:e, segments }=fixture(true);
  const prior=globalThis.fetch;
  let requests=[], resolve;
  globalThis.fetch=(url,options)=> {
    requests.push({url, ...options});
    return new Promise(r=>{resolve=r;});
  };
  try {
    await import("../assets/js/chat.js?integrated-test");
    e["demo-actions"].children[0].click();
    assert.equal(requests.length,1);
    assert.equal(e["demo-form"].button.disabled,true);
    assert.equal(e["demo-actions"].children.every(x=>x.disabled),true);
    assert.equal(JSON.parse(requests[0].body).segment,"salao");
    const old=resolve;
    segments[1].click();
    assert.equal(requests[0].signal.aborted,true);
    old({ok:true,json:async()=>({ok:true,reply:"Resposta antiga",session:"abc",mode:"mock"})});
    await new Promise(r=>setImmediate(r));
    assert.equal(e["demo-log"].children.length,1);
    e["demo-input"].value="Consulta";
    e["demo-form"].emit("submit");
    assert.equal(requests.length,2);
    assert.equal(JSON.parse(requests[1].body).segment,"clinica");
    assert.equal(JSON.parse(requests[1].body).session,"");
    resolve({ok:true,json:async()=>({ok:true,reply:"<b>Texto, não HTML</b>",session:"new",mode:"scripted"})});
    await new Promise(r=>setImmediate(r));
    assert.equal(e["demo-log"].children.at(-1).textContent,"<b>Texto, não HTML</b>");
    assert.equal(e["demo-form"].button.disabled,false);
    assert.match(e["demo-mode"].textContent,/n8n.*resposta programada, sem IA/);
  } finally { globalThis.fetch=prior; }
});

test("chat explicitly labels generative and budget exhaustion without pretending response", async()=>{
  const {elements:e}=fixture(true);
  const prior=globalThis.fetch;
  let n=0;
  globalThis.fetch=async()=>{
    n++;
    if(n===1)return {ok:true,json:async()=>({ok:true,mode:"ai",reply:"Manicure custa R$ 35.",session:"one",suggestions:["Quero agendar"]})};
    return {ok:false,json:async()=>({ok:false,error:"budget_exhausted"})};
  };
  try {
    await import("../assets/js/chat.js?generative-ui");
    e["demo-input"].value="Quanto custa a manicure?";
    e["demo-form"].emit("submit");
    await new Promise(r=>setImmediate(r));
    assert.match(e["demo-mode"].textContent,/GPT-6 Luna/);
    assert.equal(e["demo-log"].children.at(-1).textContent,"Manicure custa R$ 35.");
    e["demo-actions"].children[0].click();
    await new Promise(r=>setImmediate(r));
    assert.match(e["demo-log"].children.at(-1).textContent,/limite mensal/);
    assert.match(e["demo-mode"].textContent,/indisponível/);
  }finally{globalThis.fetch=prior;}
});

test("private hosted chat uses same-origin authenticated requests and the selected persona",async()=>{
  const {elements:e,segments}=fixture(false);
  globalThis.document.querySelector=()=>({content:"same-origin"});
  const prior=globalThis.fetch;
  let request;
  globalThis.fetch=async(url,options)=>{
    request={url,options};
    return {ok:true,json:async()=>({ok:true,mode:"ai",reply:"A avaliação custa R$ 100.",session:"one",suggestions:["Quero agendar avaliação"]})};
  };
  try{
    await import("../assets/js/chat.js?hosted-test");
    segments[1].click();
    assert.match(e["demo-log"].children[0].textContent,/Clara/);
    assert.equal(e["demo-guide-panel"].hidden,true);
    e["demo-actions"].children[0].click();
    await new Promise(r=>setImmediate(r));
    assert.equal(request.url,"/api/demo");
    assert.equal(request.options.credentials,"same-origin");
    assert.equal(JSON.parse(request.options.body).segment,"clinica");
    assert.equal(e["demo-log"].children.at(-1).textContent,"A avaliação custa R$ 100.");
  }finally{globalThis.fetch=prior;}
});

test("CTA follows selected segment and never includes conversation content",async()=>{
  const {elements:e,segments}=fixture(false);
  for(const id of ["demo-lead-title","demo-lead-benefit","demo-lead-link"])e[id]=new Element();
  const prior=globalThis.fetch;globalThis.fetch=()=>{throw Error("unexpected network")};
  try{
    await import("../assets/js/chat.js?cta-context");
    for(const [i,niche] of ["salão de beleza","clínica odontológica","restaurante","loja de roupas"].entries()){
      segments[i].click();
      const link=e["demo-lead-link"];
      const url=new URL(link.attributes.href);
      assert.equal(url.origin,"https://wa.me");
      assert.equal(url.pathname,"/5513992117985");
      assert.equal(link.attributes["data-wa"],"demo-"+segments[i].dataset.segment);
      assert.ok(url.searchParams.get("text").includes(niche));
      assert.ok(url.searchParams.get("text").includes("diagnóstico gratuito"));
      assert.ok(e["demo-lead-title"].textContent);
      e["demo-input"].value="Mensagem privada exemplo";
      e["demo-form"].emit("submit");
      assert.equal(link.attributes.href,url.href);
      assert.ok(!url.searchParams.get("text").includes("Mensagem privada exemplo"));
    }
  }finally{globalThis.fetch=prior;}
});

test("public demo waits for verification and does not send the token with later turns",async()=>{
  const {elements:e}=fixture(false);
  e["demo-verification"]=new Element();e["demo-turnstile"]=new Element();
  globalThis.location.hostname="kennejhow.github.io";
  globalThis.document.querySelector=selector=>selector.includes("turnstile")?{content:"fixture-key-not-a-real-sitekey"}:null;
  let callbacks, removed=0, requests=[];
  globalThis.turnstile={render:(_node,opts)=>{callbacks=opts;return "fixture";},remove:()=>removed++,reset:()=>{}};
  const prior=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{
    requests.push({url,options});
    return {ok:true,json:async()=>({ok:true,mode:"ai",reply:"Corte R$ 60.",session:"public-session",suggestions:["Quero agendar"]})};
  };
  try{
    await import("../assets/js/chat.js?public-demo-test");
    await new Promise(r=>setImmediate(r));
    assert.equal(e["demo-form"].button.disabled,true);
    e["demo-actions"].children[0].click();assert.equal(requests.length,0);
    assert.equal(callbacks.action,"jreis_demo");
    callbacks.callback("fixture-token");
    e["demo-actions"].children[0].click();
    await new Promise(r=>setImmediate(r));
    assert.equal(requests[0].url,"https://jreis-homologacao.kuvmds.easypanel.host/api/public-demo");
    assert.equal(requests[0].options.credentials,"omit");
    assert.equal(JSON.parse(requests[0].options.body).challenge,"fixture-token");
    assert.equal(e["demo-verification"].hidden,true);
    e["demo-actions"].children[0].click();
    await new Promise(r=>setImmediate(r));
    assert.equal(JSON.parse(requests[1].options.body).session,"public-session");
    assert.equal(JSON.parse(requests[1].options.body).challenge,undefined);
    e["demo-reset"].click();
    assert.ok(removed>0);
    assert.equal(e["demo-form"].button.disabled,true);
  }finally{globalThis.fetch=prior;delete globalThis.turnstile;}
});

test("private protected preview uses authenticated same-origin endpoint",async()=>{
  const {elements:e}=fixture(false);
  e["demo-verification"]=new Element();e["demo-turnstile"]=new Element();
  globalThis.location={hostname:"jreis-homologacao.kuvmds.easypanel.host",search:"?protecao=teste"};
  globalThis.document.querySelector=selector=>({content:selector.includes("turnstile")?"fixture-key-not-a-real-sitekey":"same-origin"});
  let callbacks,request;
  globalThis.turnstile={render:(_node,opts)=>{callbacks=opts;return "fixture";},remove:()=>{},reset:()=>{}};
  const prior=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{
    request={url,options};
    return {ok:true,json:async()=>({ok:true,mode:"screened",reply:"Atendimento do salão.",session:"preview-session",suggestions:[]})};
  };
  try{
    await import("../assets/js/chat.js?verified-preview-test");
    await new Promise(r=>setImmediate(r));
    assert.equal(e["demo-form"].button.disabled,true);
    callbacks.callback("fixture-preview-token");
    e["demo-actions"].children[0].click();
    await new Promise(r=>setImmediate(r));
    assert.equal(request.url,"/api/verified-preview");
    assert.equal(request.options.credentials,"same-origin");
    assert.equal(JSON.parse(request.options.body).challenge,"fixture-preview-token");
  }finally{globalThis.fetch=prior;delete globalThis.turnstile;}
});
