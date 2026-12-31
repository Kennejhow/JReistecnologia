import {startCustom,advanceCustom} from "./custom-flow.mjs?v=20261230-maison";
const $=id=>document.getElementById(id);
const log=$("custom-log"),actions=$("custom-actions"),status=$("custom-status");
const phases=["agenda","payment","service","followup"];
let current;
function add(text,type){
  const p=document.createElement("p");p.className=type==="user"?"demo-user":"demo-reply";p.textContent=text;log.append(p);log.scrollTop=log.scrollHeight;
}
function render(){
  actions.replaceChildren();
  for(const option of current.options){
    const btn=document.createElement("button");btn.type="button";btn.textContent=option.label;btn.addEventListener("click",()=>submit(option.id));actions.append(btn);
  }
  for(const [key,value] of Object.entries(current.board)){
    $("custom-"+key).textContent=value.label;$("custom-"+key).dataset.state=value.state;$("custom-"+key+"-detail").textContent=value.detail;
  }
  const idx=phases.indexOf(current.step);
  for(const li of document.querySelectorAll("[data-custom-step]")){
    const i=phases.indexOf(li.dataset.customStep);
    if(i===idx&&current.phase!=="done"&&current.phase!=="cancelled")li.setAttribute("aria-current","step");else li.removeAttribute("aria-current");
    li.dataset.done=String(current.phase!=="cancelled"&&(i<idx||current.phase==="done"));
  }
  status.textContent=current.phase==="done"||current.phase==="cancelled"?"Simulação encerrada. Clique em Reiniciar para testar novamente.":"Fluxo ilustrativo, sem cobrança, reserva ou envio de mensagens reais.";
}
function submit(id){
  const option=current.options.find(o=>o.id===id);if(!option)return;
  add(option.label,"user");current=advanceCustom(current,id);add(current.reply,"reply");render();
}
function reset(){log.replaceChildren();current=startCustom();add(current.reply,"reply");render();}
$("custom-reset").addEventListener("click",reset);reset();
