import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDiagnosticHandler,validateDiagnostic,DIAG_ACTION } from '../api/diagnostic.mjs';
let saves=0,verifies=0,fail=false,proof={success:true,hostname:'kennejhow.github.io',action:DIAG_ACTION};
const f=async(url,init)=>{if(url.includes('siteverify')){verifies++;return {ok:true,json:async()=>proof};}assert.equal(url,'http://jreis_n8n:5678/webhook/jreis-diagnostico-crm');assert.equal(init.headers['X-JReis-Secret'],'fake-key-for-unit-test-only');saves++;if(fail)throw Error('timeout');const body=JSON.parse(init.body);assert(!Object.hasOwn(body,'challenge'));return {ok:true,text:async()=>JSON.stringify({ok:true,lead_id:body.lead_id})};};
const env={TURNSTILE_SECRET:'fake-turnstile-key-only-test',N8N_WEBHOOK_SECRET:'fake-key-for-unit-test-only',N8N_WEBHOOK_URL:'http://jreis_n8n:5678/webhook/jreis-demo-luna',PUBLIC_DEMO_ENABLED:'true'};
const dir=mkdtempSync(join(tmpdir(),'jr-diag-test-')),dbPath=join(dir,'db.sqlite');
let h=createDiagnosticHandler(env,true,{fetch:f,dbPath});assert(h);
const valid={requestId:randomUUID(),empresa:'Empresa fictícia',responsavel:'Contato fictício',contato:'teste@example.invalid',segmento:'Loja / comércio',interesse:'Site / landing page',objetivo:'Teste interno',prazo:'Em até 30 dias',autorizacao:true,website:'',challenge:'fake-token'};
let num=0;
async function send(body,options={}){
 const raw=JSON.stringify(body), req=Readable.from([Buffer.from(raw)]);
 req.method=options.method||'POST';req.headers={origin:'https://kennejhow.github.io','content-type':'application/json',...options.headers};
 const res={headers:{},setHeader(k,v){this.headers[k]=v},writeHead(code,headers){this.code=code;Object.assign(this.headers,headers)},end(data){this.body=data?JSON.parse(data):null;this.writableEnded=true;}};
 await h(req,res);return res;
}
async function check(name,b,status,options){const r=await send(b,options);assert.equal(r.code,status,name);num++;console.log(name,'OK');return r;}
await check('preflight',{},204,{method:'OPTIONS'});await check('origem inválida',valid,403,{headers:{origin:'https://example.com'}});await check('método GET',valid,405,{method:'GET'});await check('tipo inválido',valid,415,{headers:{'content-type':'text/plain'}});await check('sem consentimento',{...valid,autorizacao:false},400);await check('honeypot',{...valid,website:'spam'},400);await check('campo obrigatório',{...valid,responsavel:''},400);await check('campo muito grande',{...valid,objetivo:'x'.repeat(501)},400);await check('e-mail inválido',{...valid,contato:'email'},400);await check('sem token',{...valid,challenge:''},403);proof={success:true,hostname:'outro.example',action:DIAG_ACTION};await check('token hostname errado',valid,403);
proof={success:true,hostname:'kennejhow.github.io',action:'jreis_demo'};await check('token de outro formulário',valid,403);
proof={success:false};await check('token rejeitado',valid,403);
proof={success:true,hostname:'kennejhow.github.io',action:DIAG_ACTION}; 
await check('cadastro válido',valid,200);assert.equal(saves,1);await check('idempotência',valid,200);assert.equal(saves,1);await check('id reutilizado com dados diferentes',{...valid,objetivo:'Outro'},409);
h.close();h=createDiagnosticHandler(env,true,{fetch:f,dbPath});await check('idempotência após reinício',valid,200);assert.equal(saves,1);
fail=true;const another={...valid,requestId:randomUUID()};await check('timeout sem confirmação',another,502);await check('não repetir gravação incerta',another,409);assert.equal(saves,2);
assert.equal(validateDiagnostic({...valid,contato:'(13) 99999-0000'}).contato,'+5513999990000');num++;
h.close();rmSync(dir,{recursive:true,force:true});console.log(num+' cenários aprovados; zero chamadas reais');
