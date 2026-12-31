(()=>{
const form=document.getElementById('diagnostico'),btn=document.getElementById('send'),status=document.getElementById('status'),result=document.getElementById('success'),formArea=document.getElementById('formArea'),key=document.querySelector('meta[name="jreis-turnstile-sitekey"]').content;
const base='https://jreis-homologacao.kuvmds.easypanel.host/api/public-diagnostico';
const validOrigin=location.origin==='https://kennejhow.github.io';let token='',widget=null,busy=false,finished=false,blocked=false,requestId=null;
const check=()=>{btn.disabled=busy||finished||blocked||!token;};
const message=t=>{status.textContent=t;};
function resetVerification(){token='';check();if(widget!==null)try{turnstile.reset(widget);}catch{message('Verificação indisponível. Use o WhatsApp abaixo.');}}
function load(){
 if(!validOrigin){message('Formulário disponível somente no site oficial.');return;}
 const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
 script.onload=()=>{try{widget=turnstile.render('#diag-verification',{sitekey:key,action:'jreis_diagnostico',theme:'dark',size:window.innerWidth<400?'compact':'flexible',callback:value=>{token=value;message('Verificação concluída.');check();},'expired-callback':()=>{message('Renove a verificação para continuar.');resetVerification();},'error-callback':()=>{token='';check();message('Não foi possível verificar. Tente novamente ou fale pelo WhatsApp.');}});}catch{message('Verificação indisponível. Fale pelo WhatsApp.');}};
 script.onerror=()=>message('Verificação indisponível. Fale pelo WhatsApp.');document.head.append(script);
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!validOrigin||busy||finished||blocked||!form.checkValidity()||!token)return;
 const x=Object.fromEntries(new FormData(form));
 requestId ||= crypto.randomUUID();
 const payload={empresa:x.empresa,responsavel:x.responsavel,contato:x.contato,segmento:x.segmento,interesse:x.interesse,objetivo:x.objetivo,prazo:x.prazo,autorizacao:form.elements.autorizacao.checked,website:x.website||'',requestId,challenge:token};
 busy=true;check();message('Enviando com segurança...');
 try{const r=await fetch(base,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(22000)});const data=await r.json();
 if(r.ok&&data.ok===true){finished=true;form.reset();formArea.hidden=true;result.hidden=false;result.focus();return;}
 if(r.status===400){message('Revise os campos, incluindo WhatsApp ou e-mail comercial.');requestId=null;}
 else if(r.status===403){message('Verificação expirada ou inválida. Renove para tentar novamente.');requestId=null;}
 else if(r.status===429){message('Estamos recebendo muitas solicitações. Aguarde ou fale pelo WhatsApp.');requestId=null;}
 else{blocked=true;message('Não foi possível confirmar o registro. Para evitar duplicidade, fale pelo WhatsApp.');}
 }catch{blocked=true;message('Não foi possível confirmar o registro. Para evitar duplicidade, fale pelo WhatsApp.');}
 finally{busy=false;if(!finished&&!blocked)resetVerification();else{token='';check();}}
});load();
})();
