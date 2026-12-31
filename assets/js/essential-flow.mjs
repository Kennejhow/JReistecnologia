import {maisonServices} from "./maison-catalog.mjs?v=20261230-maison";
// Browser-only demonstration. No external connections, personal data or real bookings.
const menu = [
  {number:"1",label:"Agendar horário"},{number:"2",label:"Consultar agendamento"},{number:"3",label:"Cancelar agendamento"}
];
const services = maisonServices.map((s,i)=>({number:String(i+1),label:s.name}));
const times = [
  {number:"1",label:"15h"},{number:"2",label:"Sexta-feira, às 15h"},{number:"3",label:"Sugerir outro horário"}
];
const confirmCancel = [{number:"1",label:"Sim, cancelar"},{number:"2",label:"Não, manter"}];
const returnMenu = [{number:"1",label:"Voltar ao menu"}];
const noOptions = [];
const greet = "Olá! Sou Dora, assistente virtual da Maison Belle. Como posso ajudar?";
const example = "Corte feminino, sexta-feira, às 15h.";
const state = (step,reply,options=noOptions,extra={})=>({step,reply,options,...extra});
export function startEssential(){return state("menu",greet,menu);}
export function advanceEssential(current,raw){
  const input=String(raw??"").trim();
  const chosen=current.options.find(option=>option.number===input);
  if(current.step==="done")return current;
  if(current.step==="other"){
    if(!input||input.length>80)return state("other","Informe um dia e horário fictícios, por exemplo: sábado, às 14h.",[],{service:current.service});
    return state("done","Perfeito! Em um atendimento real, eu encaminharia sua preferência à equipe para verificar a disponibilidade. Simulação encerrada.");
  }
  if(!chosen)return state(current.step,"Escolha um dos números apresentados abaixo.",current.options,{service:current.service});
  const n=chosen.number;
  if(current.step==="menu"){
    if(n==="1")return state("service","Qual serviço você gostaria de agendar?",services);
    if(n==="2")return state("consult","Agendamento de exemplo: "+example,returnMenu);
    return state("cancel","Agendamento de exemplo: "+example+" Deseja cancelar?",confirmCancel);
  }
  if(current.step==="consult")return startEssential();
  if(current.step==="cancel")return state("done",n==="1"?"Cancelamento ilustrado. Nenhuma agenda real foi alterada.":"Tudo bem! O agendamento de exemplo foi mantido.");
  if(current.step==="service")return state("time","Para "+chosen.label.toLowerCase()+", temos estas opções ilustrativas:",times,{service:chosen.label});
  if(current.step==="time"){
    if(n==="3")return state("other","Perfeito! Informe o dia e horário que prefere. Em um atendimento real, a equipe verificaria a disponibilidade.",[],{service:current.service});
    return state("done","Solicitação de horário simulada: "+current.service+", "+chosen.label+". Nenhuma reserva real foi feita.");
  }
  return startEssential();
}
