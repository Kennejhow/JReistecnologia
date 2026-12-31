import { DatabaseSync } from 'node:sqlite';
import { createHmac } from 'node:crypto';
import { PUBLIC_ORIGIN, PUBLIC_HOSTNAME } from './public-demo.mjs';
import { validWebhookUrl } from './endpoints.mjs';
export const DIAG_PATH='/api/public-diagnostico', DIAG_ACTION='jreis_diagnostico';
export const SEGMENTS=['Loja / comércio','Salão / estética','Clínica / saúde','Restaurante / alimentação','Serviços profissionais','Outro'];
export const INTERESTS=['Site / landing page','Atendimento automático','Agente de IA','Agenda e reservas','Pagamentos via Pix','Pós-venda','Integrações / outro'];
export const TERMS=['O quanto antes','Em até 30 dias','Em 1 a 3 meses','Estou pesquisando'];
function clean(value,max){if(typeof value!=='string'||value.length>max||/[\x00-\x1f\x7f]/.test(value))return '';return value.trim();}
export function validateDiagnostic(b) {
 if(!b||typeof b!=='object'||Array.isArray(b)||b.autorizacao!==true||typeof b.requestId!=='string'||!(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/).test(b.requestId)||b.website!=='' )return null;
 const empresa=clean(b.empresa,100), responsavel=clean(b.responsavel,80), objetivo=clean(b.objetivo,500);
 let contato=clean(b.contato,120);
 if(/^[\w.+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(contato)){contato=contato.toLowerCase();}
 else if(/^[+\d() .-]+$/.test(contato)){let digits=contato.replace(/\D/g,'');if(digits.length===10||digits.length===11)digits='55'+digits;if(!/^55[1-9][1-9]\d{8,9}$/.test(digits))return null;contato='+'+digits;}
 else return null;
 if(!empresa||!responsavel||!objetivo||!SEGMENTS.includes(b.segmento)||!INTERESTS.includes(b.interesse)||!TERMS.includes(b.prazo))return null;
 const isTest=/@example\.invalid$/i.test(contato);
 if(isTest&&(!/^Empresa fictícia/i.test(empresa)||!/^Contato fictício/i.test(responsavel)))return null;
 return {lead_id:(isTest?'TESTE-SITE-':'SITE-')+b.requestId,empresa,responsavel,contato,segmento:b.segmento,interesse:b.interesse,objetivo,prazo:b.prazo,origem:isTest?'Teste do site':'Site J Reis Tecnologia',autorizacao_retorno:'Sim',etapa:'Novo',prioridade:b.prazo==='O quanto antes'?'Alta':'Normal',proximo_contato:'',observacoes:isTest?'Homologação — não contatar':'Retorno solicitado pelo formulário'};
}
function openLedger(path){
 const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS diag_requests(id TEXT PRIMARY KEY,digest TEXT NOT NULL,created INTEGER NOT NULL,status TEXT NOT NULL);');
 const read=db.prepare('SELECT digest,status FROM diag_requests WHERE id=?'), insert=db.prepare("INSERT INTO diag_requests VALUES(?,?,?,'pending')"), done=db.prepare("UPDATE diag_requests SET status='saved' WHERE id=? AND status='pending'"), count=db.prepare('SELECT COUNT(*) AS total FROM diag_requests WHERE created>=?'), prune=db.prepare('DELETE FROM diag_requests WHERE created<?');
 return {reserve(id,digest,now){db.exec('BEGIN IMMEDIATE');try{prune.run(now-7*86400000);const prev=read.get(id);let result;if(prev)result=prev.digest!==digest?'conflict':prev.status;else if(Number(count.get(now-86400000).total)>=50)result='limit';else{insert.run(id,digest,now);result='new';}db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}, saved(id){return Number(done.run(id).changes)===1;},close(){db.close();}};
}
async function jsonBody(req){
 let size=0, chunks=[];for await(const c of req.iterator({destroyOnReturn:false})){size+=c.length;if(size>8192){req.resume();throw Error('too_large');}chunks.push(c);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function createDiagnosticHandler(env,staging,opts={}){
 const secret=env.TURNSTILE_SECRET||'', webhookSecret=env.N8N_WEBHOOK_SECRET||'', upstream=env.N8N_WEBHOOK_URL||'';
 if(!staging||env.PUBLIC_DEMO_ENABLED!=='true'||secret.length<20||/^(?:1x|2x|3x)0{8}/.test(secret)||webhookSecret.length<20||!validWebhookUrl(upstream,true,true))return null;
 const endpoint=new URL('/webhook/jreis-diagnostico-crm',upstream).href;
 const f=opts.fetch||fetch;let ledger;try{ledger=openLedger(opts.dbPath||'/data/diagnostic.sqlite');}catch{return null;}
 let minute=0,attempts=0,inflight=0;
 const send=(res,code,data)=>{if(!res.writableEnded&&!res.destroyed){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}};
 const bad=(res,code,error)=>send(res,code,{ok:false,error});
 async function handler(req,res){
  if(req.headers.origin!==PUBLIC_ORIGIN)return bad(res,403,'origin');
  res.setHeader('Access-Control-Allow-Origin',PUBLIC_ORIGIN);res.setHeader('Vary','Origin');
  if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'300'});return res.end();}
  if(req.method!=='POST')return bad(res,405,'method');
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return bad(res,415,'content_type');
  if(Number(req.headers['content-length']||0)>8192){req.resume();return bad(res,413,'too_large');}
  const now=Date.now(),window=Math.floor(now/60000);
  if(window!==minute){minute=window;attempts=0;}
  if(attempts>=30||inflight>=5)return bad(res,429,'limit');
  attempts++;inflight++;
  try{
    let b;try{b=await jsonBody(req);}catch(e){return bad(res,e.message==='too_large'?413:400,'invalid_request');}
    const lead=validateDiagnostic(b);if(!lead)return bad(res,400,'invalid_request');
    if(typeof b.challenge!=='string'||!b.challenge.trim()||b.challenge.length>2048)return bad(res,403,'verification_required');
    let proof;try{const verify=await f('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({secret,response:b.challenge}),signal:AbortSignal.timeout(5000),redirect:'error'});if(!verify.ok)throw Error('verification');proof=await verify.json();}catch{return bad(res,403,'verification_required');}
    if(proof.success!==true||proof.hostname!==PUBLIC_HOSTNAME||proof.action!==DIAG_ACTION)return bad(res,403,'verification_required');
    const digest=createHmac('sha256',webhookSecret).update(JSON.stringify(lead)).digest('hex');
    const id=b.requestId,state=ledger.reserve(id,digest,now);
    if(state==='saved')return send(res,200,{ok:true});
    if(state==='limit')return bad(res,429,'limit');
    if(state!=='new')return bad(res,409,'not_confirmed');
    try{const r=await f(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-JReis-Secret':webhookSecret},body:JSON.stringify(lead),signal:AbortSignal.timeout(12000),redirect:'error'});
      if(!r.ok)throw Error('upstream');
      const raw=await r.text();if(raw.length>1024)throw Error('format');
      const value=JSON.parse(raw);if(value.ok!==true||value.lead_id!==lead.lead_id)throw Error('format');
      if(!ledger.saved(id))throw Error('ledger');
      return send(res,200,{ok:true});
    }catch{return bad(res,502,'not_confirmed');}
  }catch{return bad(res,503,'unavailable');}finally{inflight--;}
 }
 handler.close=()=>ledger.close();return handler;
}
