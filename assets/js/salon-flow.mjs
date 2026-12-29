import { scenarios, getReply } from "./demo-replies.mjs";

// State deliberately contains only enumerated sample choices, never free-text or personal data.
const SERVICES = {
  corte: ["corte", "R$ 60"], escova: ["escova", "R$ 45"],
  manicure: ["manicure", "R$ 35"], combo: ["corte + escova", "R$ 95"],
  pedicure: ["pedicure", ""], coloracao: ["coloração", ""], hidratacao: ["hidratação", ""]
};
const DAYS = { hoje:"hoje", amanha:"amanhã", terca:"terça-feira", quarta:"quarta-feira",
  quinta:"quinta-feira", sexta:"sexta-feira", sabado:"sábado" };
const TIMES = ["10h","13h30","15h","14h","11h"];
const ACTIONS = ["idle","book","reschedule","cancel"];
const PHASES = ["idle","service","period","time","confirm","done"];
const INITIAL = ["Quero agendar", "Quanto custa?", "Quais serviços?"];
const SERVICE_OPTIONS = ["Corte", "Manicure", "Escova", "Corte + escova"];
const norm = text => String(text ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
const known = (obj,key) => typeof key === "string" && Object.hasOwn(obj,key);
export function cleanState(value) {
  const state = value && typeof value === "object" ? value : {};
  return {
    action: ACTIONS.includes(state.action) ? state.action : "idle",
    phase: PHASES.includes(state.phase) ? state.phase : "idle",
    service: known(SERVICES,state.service) ? state.service : "",
    day: known(DAYS,state.day) ? state.day : "",
    time: TIMES.includes(state.time) ? state.time : "",
    period: ["morning","afternoon"].includes(state.period) ? state.period : ""
  };
}
const reset = () => cleanState(null);
const capitalize = value => value.charAt(0).toUpperCase()+value.slice(1);
const money = service => SERVICES[service]?.[1] || "";
const name = service => SERVICES[service]?.[0] || "serviço";
const label = day => DAYS[day] || "";
function serviceFrom(text) {
  // Do not treat an explicitly excluded service as selected.
  const positive=text.replace(/\bnao\s+(?:quero|vou|pretendo|preciso)?\s*(?:fazer|marcar)?\s*(?:uma?\s+)?(?:escova|corte|manicure|pedicure|coloracao|hidratacao)\b/g,"")
    .replace(/\bsem\s+(?:a\s+)?(?:escova|corte|manicure|pedicure|coloracao|hidratacao)\b/g,"");
  if (/\bcombo\b/.test(positive)||(/\b(cort[eo]|cortar)\b/.test(positive)&&/\bescova\b/.test(positive))) return "combo";
  if (/\b(cort[eo]|cortar)\b/.test(positive)) return "corte";
  return ["escova","manicure","pedicure","coloracao","hidratacao"].find(s=>positive.includes(s))||"";
}
function dayFrom(text) {
  const matched=text.match(/\b(hoje|amanha|terca|quarta|quinta|qui|sexta|sex|sabado|domingo|segunda)\b/);
  const day=matched?.[1]||"";
  return day==="qui"?"quinta":day==="sex"?"sexta":day;
}
function timeFrom(text) {
  const match=text.match(/\b(1[01345])(?:\s*h\s*(30)?|:(00|30))\b/);
  if(!match) return "";
  const candidate=match[1]+"h"+((match[2]||match[3])==="30"?"30":"");
  return TIMES.includes(candidate)?candidate:"";
}
function periodFrom(text) {
  if (/\b(manha|matutino|cedo)\b/.test(text)) return "morning";
  if (/\b(tarde|vespertino)\b/.test(text)) return "afternoon";
  return "";
}
const affirmative = /^(?:sim|pode(?: sim| confirmar| ser)?|confirmo|confirmar(?: sim)?|fechado|ok|isso|cert[oa]|combinado|so cancelar mesmo)[!.?\s]*$/;
const negative = /^(?:nao|nao quero|agora nao|melhor nao|negativo)[!.?\s]*$/;
function suggestionsFor(s) {
  if(s.phase==="service") return SERVICE_OPTIONS;
  if(s.phase==="confirm") return ["Confirmar","Alterar escolha","Desistir da simulação"];
  if(s.action==="reschedule") return ["Qui 14h","Sex 11h","Desistir da simulação"];
  if(s.phase==="period") return ["De manhã","À tarde","Sábado"];
  if(s.phase==="time") return s.day ? (s.period==="morning"?["10h","Outro horário"]:["13h30","15h","Outro dia"]):["Amanhã","Sábado"];
  if(s.phase==="done") return ["Quero agendar","Quero remarcar","Quero cancelar"];
  return INITIAL;
}
function result(s,reply,options) {return {reply,state:cleanState(s),suggestions:options||suggestionsFor(s)}}
function ask(s, prefix="") {
  const text=prefix?prefix+" ":"";
  if(s.action==="cancel") {
    if(!s.service){s.phase="service";return result(s,text+"Qual serviço você quer cancelar?");}
    s.phase="confirm";
    const date=s.day?", "+label(s.day):"";
    return result(s,text+"Você quer cancelar "+name(s.service)+date+" nesta demonstração. Posso confirmar o cancelamento simulado?");
  }
  if(!s.service) {s.phase="service";return result(s,text+"Claro! Qual serviço você gostaria de "+(s.action==="reschedule"?"remarcar":"agendar")+"?");}
  if(s.action==="reschedule"){
    if(!s.day||!s.time) {
      s.phase="time";
      return result(s,text+"Para remarcar "+name(s.service)+", tenho quinta às 14h ou sexta às 11h na demo. Qual prefere?");
    }
  } else {
    if(!s.day) s.day="amanha"; // Stated fictional default, never a real calendar lookup.
    if(!s.time){
      if(!s.period){s.phase="period";return result(s,text+"Para "+label(s.day)+", você prefere de manhã ou à tarde?");}
      if(s.period==="morning") s.time="10h";
      else {s.phase="time";return result(s,text+"Para "+label(s.day)+" à tarde, tenho 13h30 ou 15h nesta simulação. Qual horário prefere?");}
    }
  }
  s.phase="confirm";
  const price=money(s.service);
  return result(s,text+"Só para confirmar: "+name(s.service)+", "+label(s.day)+" às "+s.time+(price?" ("+price+")":"")+". Posso confirmar "+(s.action==="reschedule"?"a remarcação simulada":"o agendamento simulado")+"?");
}

export function advanceConversation(segment,message,previous) {
  if(segment!=="salao") return {reply:getReply(segment,message),state:null,suggestions:scenarios[segment]?.options||[]};
  let s=cleanState(previous);
  const text=norm(message);
  const service=serviceFrom(text),day=dayFrom(text),time=timeFrom(text),period=periodFrom(text);
  const mentionsTime=/\b(?:[01]?\d|2[0-3])(?:h(?:[0-5]\d)?|:[0-5]\d)\b/.test(text);
  const noCancel=/\bnao\s+(?:quero|vou|preciso|gostaria de)\s+cancel/.test(text);
  const noReschedule=/\bnao\s+(?:quero|vou|preciso|gostaria de)\s+(?:remarc|reagend)/.test(text);
  const noBook=/\bnao\s+(?:quero|vou|preciso|gostaria de)\s+(?:agend|marc)/.test(text);
  const positive=text.replace(/\bnao\s+(?:quero|vou|preciso|gostaria de)\s+(?:cancel\w*|remarc\w*|reagend\w*|agend\w*|marc\w*)/g,"");
  const cancel=/\b(cancel\w*|desmarc\w*)\b/.test(positive);
  const reschedule=/\b(remarc\w*|reagend\w*)\b/.test(positive);
  const booking=/\b(agend\w*|marcar|vaga|reserv\w*|disponib\w*)\b|quero (?:fazer|um|uma|o|a)/.test(positive);
  const greeting=/^(oi|ola|opa|bom dia|boa tarde|boa noite)([!, .?]*tudo bem[?.!]*)?[!.?\s]*$/.test(text);
  const human=/atendente|recepcao|pessoa (?:real|de verdade)|falar com (?:alguem|uma pessoa)|humano/.test(text);
  const allergy=/alerg|reacao|sem amonia/.test(text);
  const pricing=/quanto (?:e|custa)|preco|valor|custa|caro|desconto|promoc/.test(text)&&!/quanto tempo|demora/.test(text);
  const informational=/horario de funcionamento|funcionamento|estacionamento|onde fica|localiza|endereco|nota fiscal|recibo|taxa escondida|taxa extra|vegano|cruelty|acompanhante|crianca|filh[oa]|atras|demora|pressa|quanto tempo|nao gostar|nao gostei|cachead|crespo|pix|cartao|pagamento|parcel|guardar.*contato|salvar.*contato|entendi como|\brobo\b|\bbot\b/.test(text);
  // Polite interruption and safety questions must not accidentally schedule or cancel.
  if(human) return result(s,"Claro! Em um atendimento real, encaminharia você para a equipe. Aqui, você pode usar o botão de diagnóstico da J Reis Tecnologia.",["Voltar ao atendimento","Quero agendar"]);
  if(allergy) return result(s,getReply(segment,message));
  if(/desistir da simulacao|encerrar simulacao/.test(text)||negative.test(text)&&s.action==="cancel") return result(reset(),"Tudo bem! Nenhuma solicitação real foi feita. Posso ajudar com outra coisa?");
  if(noCancel&&!cancel&&!reschedule&&!booking) {
    if(s.action==="cancel")s=reset();
    return result(s,"Tudo bem! Nenhum cancelamento foi realizado. Podemos continuar de onde paramos.");
  }
  if((noReschedule||noBook)&&!cancel&&!reschedule&&!booking){
    if((noReschedule&&s.action==="reschedule")||(noBook&&s.action==="book"))s=reset();
    return result(s,"Tudo bem, não vou confirmar nenhuma alteração. Quer continuar ou consultar outra informação?");
  }
  if(greeting)return result(s,getReply(segment,message));
  if(pricing) {
    if(service&&!/caro|desconto|promoc/.test(text)) {
      if(s.action==="idle"||s.phase==="done") {s=reset();s.service=service;}
      return result(s,money(service)?capitalize(name(service))+" custa "+money(service)+" nesta demo. Quer que eu confira um horário?":"O valor de "+name(service)+" seria confirmado pela equipe. Quer simular um horário?",["Quero agendar","Ver serviços","Outro assunto"]);
    }
    return result(s,getReply(segment,message));
  }
  if(informational||/reagendamento\b.*\?|regra.*reagend|politica.*reagend/.test(text))return result(s,getReply(segment,message));
  if(/^(?:obrigad[oa]|valeu|tchau)[!.?\s]*$/.test(text))return result(s,getReply(segment,message));
  if(/ver servicos|quais servicos|servicos disponiveis/.test(text))return result(s,getReply(segment,message));
  if(/voltar ao atendimento/.test(text))return s.action==="idle"?result(s,"Claro! Como posso ajudar?"):ask(s);

  // Confirm only a recap that was explicitly shown previously.
  if(s.phase==="confirm"&&affirmative.test(text)){
    const action=s.action;
    const details=name(s.service)+(s.day?", "+label(s.day):"")+(s.time?" às "+s.time:"");
    s.phase="done";
    return result(s,(action==="reschedule"?"Remarcação simulada concluída":action==="cancel"?"Cancelamento simulado concluído":"Agendamento simulado concluído")+": "+details+". Nenhuma agenda real foi alterada. 😊");
  }
  if(s.phase==="confirm"&&!cancel&&!reschedule&&(negative.test(text)||/alterar escolha|alterar horario|outro horario|outro dia/.test(text))){
    if(s.action==="cancel")return result(reset(),"Tudo bem! Nenhum cancelamento foi feito.");
    s.time="";s.period="";if(/outro dia/.test(text))s.day="";
    return ask(s,"Sem problema!");
  }

  const selectedAction=cancel?"cancel":reschedule?"reschedule":booking?"book":"";
  if(selectedAction&&(selectedAction!==s.action||["idle","done"].includes(s.phase))){
    const remembered=(s.phase==="done"&&selectedAction==="book")?"":s.service;
    s=reset();s.action=selectedAction;s.service=service||remembered;
    if(selectedAction==="book"){s.day=known(DAYS,day)?day:"";s.time=["10h","13h30","15h"].includes(time)?time:"";s.period=period;}
    // The date or time in a remarcation request can refer to the old appointment.
    if(selectedAction==="cancel")s.day=known(DAYS,day)?day:"";
    if(day==="domingo"||day==="segunda")return result(s,"No horário fictício, o salão atende de terça a sábado. Qual desses dias você prefere?",["Terça","Sábado"]);
    if(selectedAction==="book"&&mentionsTime&&!s.time)return result(s,"Esse horário não está disponível na demo. Tenho 10h, 13h30 ou 15h.",["10h","13h30","15h"]);
    return ask(s, service&&money(service)&&selectedAction==="book"?capitalize(name(service))+" custa "+money(service)+".":"");
  }
  if(s.action==="idle"||s.phase==="done"){
    // A lone time must never create a fictitious combo booking by assumption.
    if(service||time||day||period||mentionsTime){s=reset();s.action="book";s.service=service;s.day=known(DAYS,day)?day:"";s.time=["10h","13h30","15h"].includes(time)?time:"";s.period=period;
      if(day==="domingo"||day==="segunda")return result(s,"No exemplo, atendemos de terça a sábado. Qual dia prefere?",["Terça","Sábado"]);
      if(mentionsTime&&!s.time)return result(s,"Esse horário não está disponível na demo. Tenho 10h, 13h30 ou 15h.",["10h","13h30","15h"]);
      return ask(s,service&&money(service)?capitalize(name(service))+" custa "+money(service)+".":"");}
    return result(s,"Não consegui identificar sua dúvida. Posso ajudar com serviços, preços, agendamento ou falar com a equipe.",["Quero agendar","Quanto custa?","Falar com atendente"]);
  }

  if(day==="domingo"||day==="segunda")return result(s,"No exemplo, atendemos de terça a sábado. Qual desses dias você prefere?",["Terça","Sábado"]);
  if(service&&service!==s.service){s.service=service;}
  if(s.action==="book"&&mentionsTime&&!["10h","13h30","15h"].includes(time)){s.time="";s.phase="time";return result(s,"Esse horário não está disponível na demo. Tenho 10h, 13h30 ou 15h.",["10h","13h30","15h"]);}
  if(s.action==="reschedule"){
    if(day==="quinta"){s.day="quinta";s.time="14h";}
    else if(day==="sexta"){s.day="sexta";s.time="11h";}
    else if(time==="14h"){s.day="quinta";s.time=time;}
    else if(time==="11h"){s.day="sexta";s.time=time;}
  } else {
    if(day&&known(DAYS,day)&&day!==s.day){s.day=day;if(!time)s.time="";}
    if(time) {
      if(s.action==="book"&&!["10h","13h30","15h"].includes(time))return result(s,"Esse horário não está disponível no exemplo. Tenho 10h, 13h30 ou 15h.",["10h","13h30","15h"]);
      s.time=time;
    }
    if(period&&period!==s.period){s.period=period;if(!time)s.time="";}
  }
  if(/outro horario|outro dia/.test(text)){s.time="";s.period="";if(/outro dia/.test(text))s.day="";}
  return ask(s);
}
