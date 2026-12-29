import http from 'node:http';
import { randomUUID } from 'node:crypto';
const mock=process.env.DEMO_MODE==='mock';
const endpoint=process.env.N8N_WEBHOOK_URL;
const secret=process.env.N8N_WEBHOOK_SECRET;
const origin=process.env.SITE_ORIGIN||'http://localhost:8080';
const port=Number(process.env.PORT||8787);
const segments=new Set(['salao','clinica','restaurante','loja']);
const sessions=new Map(),limits=new Map();
const ttl=15*60*1000;let globalWindow=Date.now(),globalCount=0,inflight=0;
const sweep=()=>{const now=Date.now();for(const [k,v] of sessions)if(v.expires<now)sessions.delete(k);for(const [k,v] of limits)if(v.expires<now)limits.delete(k)};
setInterval(sweep,60000).unref();
function send(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))}
async function body(req){let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>4096)throw Error('too_large');chunks.push(c)}return JSON.parse(Buffer.concat(chunks).toString('utf8'))}
const server=http.createServer(async(req,res)=>{
 if(req.headers.origin!==origin)return send(res,403,{ok:false,error:'origin'});
 res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
 if(req.url!=='/api/demo')return send(res,404,{ok:false,error:'not_found'});
 if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'});return res.end()}
 if(req.method!=='POST')return send(res,405,{ok:false,error:'method'});
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(res,415,{ok:false,error:'content_type'});
 if(!mock&&(!endpoint||!secret))return send(res,503,{ok:false,error:'not_configured'});
 sweep();const now=Date.now();if(now-globalWindow>=3600000){globalWindow=now;globalCount=0}
 const ip=req.socket.remoteAddress||'unknown';let limit=limits.get(ip);if(!limit){if(limits.size>=10000)return send(res,429,{ok:false,error:'limit'});limit={count:0,expires:now+ttl};limits.set(ip,limit)}
 if(limit.count>=20||globalCount>=100||inflight>=5)return send(res,429,{ok:false,error:'limit'});
 limit.count++;globalCount++;inflight++;
 try{const b=await body(req);if(!b||!segments.has(b.segment)||typeof b.message!=='string'||!b.message.trim()||b.message.length>300)return send(res,400,{ok:false,error:'invalid_request'});
 let id=typeof b.session==='string'?b.session:'';let s=sessions.get(id);if(!s||s.segment!==b.segment||s.ip!==ip){if(sessions.size>=1000)return send(res,429,{ok:false,error:'limit'});id=randomUUID();s={segment:b.segment,ip,history:[],count:0,expires:now+ttl};sessions.set(id,s)}
 if(s.count>=10||s.busy)return send(res,429,{ok:false,error:'session_limit'});s.count++;s.busy=true;
 try{if(mock){s.expires=Date.now()+ttl;return send(res,200,{ok:true,reply:'Teste integrado de '+b.segment+': mensagem recebida pela API local. Nenhuma IA foi acionada.',mode:'mock',session:id})}const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-JReis-Secret':secret},body:JSON.stringify({segment:b.segment,message:b.message.trim(),history:s.history}),signal:AbortSignal.timeout(15000),redirect:'error'});if(!r.ok)throw Error('upstream');const raw=await r.text();if(raw.length>8192)throw Error('upstream_size');const out=JSON.parse(raw);if(out.ok!==true||typeof out.reply!=='string'||out.reply.length>1500)throw Error('upstream_format');if(out.mode==='ai'){s.history.push({role:'user',content:b.message.trim()},{role:'assistant',content:out.reply});s.history=s.history.slice(-6)}s.expires=Date.now()+ttl;return send(res,200,{ok:true,reply:out.reply,mode:out.mode==='ai'?'ai':'setup',session:id})}finally{s.busy=false}
 }catch(e){return send(res,e.message==='too_large'?413:e instanceof SyntaxError?400:502,{ok:false,error:'request_failed'})}finally{inflight--}
});server.requestTimeout=20000;server.headersTimeout=10000;server.listen(port,'127.0.0.1',()=>console.log('J Reis API local: '+port));
