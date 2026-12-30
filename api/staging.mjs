import { timingSafeEqual, createHash } from "node:crypto";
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
  function authorize(req,res){
    if(timingSafeEqual(hash(req.headers.authorization||""),expected))return true;
    res.writeHead(401,{"WWW-Authenticate":'Basic realm="J Reis Homologacao", charset="UTF-8"',"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"});
    res.end("Homologação privada: acesso autorizado necessário.");
    return false;
  }
  async function serve(req,res){
    if(!["GET","HEAD"].includes(req.method))return false;
    const pathname=new URL(req.url,"http://localhost").pathname;
    const path=pathname==="/"?"index.html":pathname.slice(1);
    if(!publicFiles.has(path))return false;
    let contents=await readFile(fileURLToPath(new URL(path,root)));
    if(path==="index.html"){
      contents=Buffer.from(contents.toString("utf8")
        .replace("<head>",'<head>\n<meta name="jreis-api-mode" content="same-origin">\n<meta name="robots" content="noindex,nofollow">')
        .replace("<body>",'<body>\n<div style="background:#14213a;color:#fff;text-align:center;padding:10px 16px;font:600 14px system-ui">HOMOLOGAÇÃO PRIVADA · GPT-6 Luna · use apenas dados fictícios</div>'));
    }
    res.writeHead(200,{"Content-Type":mime[path.split(".").at(-1)],"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"same-origin","X-Robots-Tag":"noindex, nofollow","X-Frame-Options":"DENY","Content-Length":contents.length});
    res.end(req.method==="HEAD"?undefined:contents);
    return true;
  }
  return {authorize,serve};
}
