import { timingSafeEqual, createHash, createHmac, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const publicFiles = new Set([
  "index.html", "privacidade.html", "jreis-logo-completo-claro.svg",
  "assets/css/style.css", "assets/css/phase2.css", "assets/css/phase3.css",
  "assets/js/main.js", "assets/js/chat.js", "assets/js/demo-replies.mjs",
  "assets/js/salon-flow.mjs", "assets/img/og-jreis.png"
]);
const mime = { html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",mjs:"text/javascript; charset=utf-8",svg:"image/svg+xml",png:"image/png" };
const hash = s=>createHash("sha256").update(s).digest();

// Owner-only staging; no anonymous API calls. Never write credentials to source.
export function createStaging(env) {
  if(env.SERVE_SITE !== "true") return null;
  const origin = new URL(env.SITE_ORIGIN || "");
  const username = env.SITE_HTTP_USER || "";
  const password = env.SITE_HTTP_PASSWORD || "";
  if(origin.protocol!=="https:" || origin.origin!==env.SITE_ORIGIN || origin.username || origin.password
      || !username || username.includes(":") || password.length<16
      || !env.AI_BUDGET_DB || !env.AI_BUDGET_DB.startsWith("/data/")){
    throw Error("Invalid staging configuration (HTTPS origin, private credentials and persistent /data ledger required)");
  }
  const expected=hash("Basic "+Buffer.from(username+":"+password).toString("base64"));
  const sessionKey=hash("jreis-staging-cookie:"+username+":"+password);
  const cookieName="__Host-jreis-session";
  const lifetime=3600;
  let loginFailures=0, loginWindow=Date.now();
  const signature=value=>createHmac("sha256",sessionKey).update(value).digest("base64url");
  const safeEqual=(a,b)=>timingSafeEqual(hash(a),hash(b));
  const securityHeaders={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"same-origin","X-Robots-Tag":"noindex, nofollow","X-Frame-Options":"DENY"};
  function sessionCookie(){
    const value=(Math.floor(Date.now()/1000)+lifetime)+"."+randomBytes(16).toString("base64url");
    return cookieName+"="+value+"."+signature(value)+"; Path=/; Max-Age="+lifetime+"; HttpOnly; Secure; SameSite=Strict";
  }
  function validSession(req){
    const token=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(cookieName+"="))?.slice(cookieName.length+1)||"";
    const pieces=token.split(".");
    if(pieces.length!==3||!/^\d{10,12}$/.test(pieces[0])||! /^[A-Za-z0-9_-]{22}$/.test(pieces[1]))return false;
    const end=Number(pieces[0]), now=Math.floor(Date.now()/1000);
    return end>now&&end<=now+lifetime&&safeEqual(pieces[2],signature(pieces[0]+"."+pieces[1]));
  }
  function loginPage(res,status=200,error=""){
    const html=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>J Reis | Acesso privado</title><style>body{margin:0;background:#0e1728;color:#edf4ff;font:16px system-ui;min-height:100vh;display:grid;place-items:center}main{max-width:360px;width:calc(100% - 48px);padding:28px;border:1px solid #36506d;background:#182a40;border-radius:16px;box-sizing:border-box}h1{margin:0 0 10px}p{color:#c4d7ef;line-height:1.45}label{display:block;margin:16px 0 5px}input,button{width:100%;box-sizing:border-box;border-radius:9px;padding:12px;font:inherit}input{border:1px solid #6684a5;background:#0e1728;color:white}button{border:0;background:#335dff;color:white;font-weight:700;margin-top:20px}</style><main><h1>J Reis Tecnologia</h1><p>Homologação privada. Entre para testar os atendentes com dados fictícios.</p>${error?`<p role="alert">${error}</p>`:""}<form action="/login" method="post"><label for="username">Usuário</label><input id="username" name="username" autocomplete="username" required maxlength="100"><label for="password">Senha</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="200"><button type="submit">Entrar</button></form></main></html>`;
    res.writeHead(status,{...securityHeaders,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"});res.end(html);
  }
  async function handleLogin(req,res){
    if(req.url!=="/login")return false;
    if(req.method==="GET"){loginPage(res);return true;}
    if(req.method!=="POST"||req.headers.origin!==origin.origin||!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(req.headers["content-type"]||"")){loginPage(res,403,"Acesse a página de login diretamente e tente novamente.");return true;}
    if(Date.now()-loginWindow>=300_000){loginWindow=Date.now();loginFailures=0;}
    if(loginFailures>=15){loginPage(res,429,"Limite de tentativas atingido. Aguarde cinco minutos.");return true;}
    const chunks=[];let size=0;
    for await(const chunk of req.iterator({destroyOnReturn:false})){size+=chunk.length;if(size>2048){req.resume();loginPage(res,413,"Dados de acesso inválidos.");return true;}chunks.push(chunk);}
    const values=new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
    const candidate="Basic "+Buffer.from((values.get("username")||"")+":"+(values.get("password")||"")).toString("base64");
    if(!safeEqual(candidate,"Basic "+Buffer.from(username+":"+password).toString("base64"))){loginFailures++;loginPage(res,401,"Usuário ou senha incorretos.");return true;}
    loginFailures=0;
    res.writeHead(303,{...securityHeaders,"Location":"/#experiencia","Set-Cookie":sessionCookie()});res.end();return true;
  }
  function authorize(req,res){
    if(timingSafeEqual(hash(req.headers.authorization||""),expected)||validSession(req))return true;
    const path=new URL(req.url,"http://localhost").pathname;
    if((path==="/"||path==="/index.html")&&req.method==="GET"){res.writeHead(303,{...securityHeaders,Location:"/login"});res.end();return false;}
    if(path==="/api/demo"||path==="/api/verified-preview"){console.info("DEMO status=401 reason=auth_required");res.writeHead(401,{...securityHeaders,"Content-Type":"application/json; charset=utf-8"});res.end(JSON.stringify({ok:false,error:"auth_required"}));return false;}
    res.writeHead(401,securityHeaders);res.end("Homologação privada: acesso autorizado necessário.");return false;
  }
  async function serve(req,res){
    if(!["GET","HEAD"].includes(req.method))return false;
    const pathname=new URL(req.url,"http://localhost").pathname;
    const path=pathname==="/"?"index.html":pathname.slice(1);
    if(!publicFiles.has(path))return false;
    let contents=await readFile(fileURLToPath(new URL(path,root)));
    if(path==="index.html"){
      contents=Buffer.from(contents.toString("utf8")
        .replace(/connect-src [^;]+/, "connect-src 'self' https://challenges.cloudflare.com")
        .replace("<head>",'<head>\n<meta name="jreis-api-mode" content="same-origin">\n<meta name="robots" content="noindex,nofollow">')
        .replace("<body>",'<body>\n<div style="background:#14213a;color:#fff;text-align:center;padding:10px 16px;font:600 14px system-ui">HOMOLOGAÇÃO PRIVADA · GPT-6 Luna · use apenas dados fictícios</div>'));
    }
    const upgrade = path==="index.html" && !validSession(req) && timingSafeEqual(hash(req.headers.authorization||""),expected) ? {"Set-Cookie":sessionCookie()} : {};
    res.writeHead(200,{...upgrade,"Content-Type":mime[path.split(".").at(-1)],"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"same-origin","X-Robots-Tag":"noindex, nofollow","X-Frame-Options":"DENY","Content-Length":contents.length});
    res.end(req.method==="HEAD"?undefined:contents);
    return true;
  }
  return {authorize,serve,handleLogin};
}
