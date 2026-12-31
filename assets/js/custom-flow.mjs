// Local-only illustrative workflow. No calendar, Pix, WhatsApp or AI integrations.
const opt=(id,label)=>({id,label});
const slots=[opt("slot10","Amanhã às 10h"),opt("slot15","Amanhã às 15h")];
const status=(label,detail,state="waiting")=>({label,detail,state});
const initialBoard=()=>({
  calendar:status("Disponível","Horários fictícios: 10h e 15h."),
  payment:status("Não gerado","Corte feminino · R$ 90,00"),
  service:status("Pendente","Aguardando agendamento."),
  followup:status("Pendente","Envio condicionado à autorização.")
});
export function startCustom(){return {step:"agenda",phase:"choose",reply:"Olá! Sou a assistente da Maison Belle. O corte feminino parte de R$ 90. Consultei a agenda de exemplo: qual horário você prefere?",options:slots,board:initialBoard()};}
export function advanceCustom(current,id){
  const option=current.options.find(o=>o.id===id);
  if(!option)return current;
  const next=(phase,step,reply,options,patch={},extra={})=>({...current,...extra,phase,step,reply,options,board:{...current.board,...patch}});
  const cancelled=()=>next("cancelled","agenda","Certo! Agendamento cancelado nesta demonstração, sem cobrança.",[],{calendar:status("Cancelado",current.slot||"Nenhuma reserva real"),payment:status("Não gerado","Nenhuma cobrança efetuada."),service:status("Cancelado","Nenhum atendimento realizado."),followup:status("Não enviado","Sem contato de pós-venda.")});
  switch(current.phase){
    case "choose": return next("confirm","agenda",`Corte feminino, ${option.label.toLowerCase()}, valor inicial de R$ 90. Posso confirmar?`,[opt("confirm","Confirmar agendamento"),opt("change","Escolher outro horário"),opt("cancel","Cancelar")],{calendar:status("A confirmar",option.label,"active")},{slot:option.label});
    case "confirm":
      if(id==="change")return startCustom();
      if(id==="cancel")return cancelled();
      return next("charge","payment",`Tudo certo! Seu horário ficou reservado para ${current.slot.toLowerCase()}. Quer visualizar a cobrança ilustrativa por Pix?`,[opt("pix","Gerar Pix de exemplo"),opt("cancel","Cancelar agendamento")],{calendar:status("Agendado",current.slot,"done"),service:status("Agendado","Corte feminino · "+current.slot,"active")});
    case "charge":
      if(id==="cancel")return cancelled();
      return next("payment","payment","Pix de exemplo: R$ 90,00. Nenhum código real é gerado. Vamos simular a confirmação automática do pagamento?",[opt("paid","Simular pagamento confirmado"),opt("unpaid","Simular pagamento pendente")],{payment:status("Aguardando","R$ 90,00 · cobrança fictícia","active")});
    case "payment":
      if(id==="unpaid")return next("payment","payment","Ainda não recebemos a confirmação do pagamento. A confirmação só ocorre após o retorno do sistema de cobrança.",[opt("paid","Simular pagamento confirmado"),opt("unpaid","Continuar aguardando")]);
      return next("service","service","Pagamento de exemplo confirmado! Seu atendimento está marcado. Você poderá simular a conclusão do serviço.",[opt("complete","Simular atendimento concluído")],{payment:status("Confirmado","R$ 90,00 · retorno fictício do provedor","done")});
    case "service": return next("consent","followup","Atendimento concluído! Gostaria de receber uma mensagem de acompanhamento após sua visita?",[opt("yes","Sim, receber pós-venda"),opt("no","Não, obrigado")],{service:status("Concluído","Corte feminino · serviço finalizado","done"),followup:status("A confirmar","Aguardando autorização.","active")});
    case "consent":
      if(id==="no")return next("done","followup","Tudo bem! Obrigado pela visita.",[],{followup:status("Não enviado","Preferência respeitada.","done")});
      return next("followup","followup","No dia seguinte: Olá! Aqui é a assistente de pós-venda da Maison Belle. Como foi sua experiência com o atendimento?",[opt("positive","Gostei muito!"),opt("negative","Preciso falar com alguém")],{followup:status("Programado","Mensagem ilustrada após 24h.","done")});
    case "followup": return next("done","followup", id==="positive"?"Que bom! Obrigado pelo retorno. Até a próxima!":"Obrigado pelo retorno! Em um atendimento real, a equipe receberia sua solicitação.",[],{followup:status("Concluído",id==="positive"?"Feedback positivo registrado (exemplo).":"Retorno à equipe (exemplo).","done")});
    default:return current;
  }
}
