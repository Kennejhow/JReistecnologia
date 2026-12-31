import {startEssential,advanceEssential} from "./essential-flow.mjs?v=20261230-maison";
const $=id=>document.getElementById(id);
const panel=$("essential-panel"), pro=$("professional-panel"), custom=$("custom-panel");
const planButtons=[...document.querySelectorAll("[data-demo-plan]")];
const selectPlan=plan=>{
  panel.hidden=plan!=="essential";
  pro.hidden=plan!=="professional";
  custom.hidden=plan!=="custom";
  for(const button of planButtons)button.setAttribute("aria-pressed",String(button.dataset.demoPlan===plan));
};
for(const button of planButtons)button.addEventListener("click",()=>selectPlan(button.dataset.demoPlan));
const log=$("essential-log"), actions=$("essential-actions"), input=$("essential-input"), form=$("essential-form"), send=$("essential-send"), status=$("essential-status");
let current;
function add(text,type){
  const p=document.createElement("p");
  p.className=type==="user"?"demo-user":"demo-reply";p.textContent=text;
  log.append(p);log.scrollTop=log.scrollHeight;
}
function render(){
  actions.replaceChildren();
  for(const choice of current.options){
    const btn=document.createElement("button");btn.type="button";
    btn.textContent=choice.number+" · "+choice.label;
    btn.addEventListener("click",()=>submit(choice.number));
    actions.append(btn);
  }
  const done=current.step==="done";
  input.disabled=done;send.disabled=done;
  input.placeholder=current.step==="other"?"Ex.: sábado, às 14h":"Digite o número da opção";
  input.inputMode=current.step==="other"?"text":"numeric";
  status.textContent=done?"Simulação concluída. Clique em Reiniciar para testar novamente.":"Respostas programadas, sem IA e sem ações reais.";
}
function submit(raw){
  if(current.step==="done"||!String(raw||"").trim())return;
  const text=String(raw).trim().slice(0,80);
  const option=current.options.find(x=>x.number===text);
  add(current.step==="other"?"Horário sugerido":option?option.number+" · "+option.label:text,"user");
  current=advanceEssential(current,text);
  add(current.reply,"reply");input.value="";render();
}
function reset(){
  log.replaceChildren();current=startEssential();add(current.reply,"reply");input.value="";render();
}
form.addEventListener("submit",event=>{event.preventDefault();submit(input.value);});
$("essential-reset").addEventListener("click",reset);
reset();
const requestedPlan=new URLSearchParams(location.search).get("plano");
selectPlan(requestedPlan==="profissional"?"professional":requestedPlan==="personalizado"?"custom":"essential");
