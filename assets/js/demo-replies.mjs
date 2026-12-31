import {maisonServices, maisonService, maisonPackages, serviceSummary, priceSummary, priceLabel} from "./maison-catalog.mjs?v=20261230-maison";
// Exemplos fictícios, sem serviços reais. A mesma tabela alimenta site, API mock e workflow n8n.
const row = (question, pattern, reply, block, priority = 0) => ({ question, pattern, reply, block, priority });
const greet = /^(oi|ola|opa|bom dia|boa tarde|boa noite)([!, .?]*tudo bem[?.!]*)?[!.?\s]*$/;
const thanks = /\b(obrigad[oa]|valeu|agradeco|tchau|ate logo)\b/;
const human = /\b(human[oa]|atendente|pessoa real|falar com alguem|whatsapp)\b/;

export const scenarios = Object.freeze({
  salao: {
    title: "Maison Belle",
    options: ["Quais serviços vocês têm?", "Quanto é o corte feminino?", "Tem vaga amanhã?"],
    examples: [
      row("Oi!", greet, "Oi! 😊 Sou a Sofia, da Maison Belle. Posso ajudar com serviços, valores e solicitações de horário.", 1, 50),
      row("Onde fica e tem estacionamento?", /onde fica|localiza|endere[cç]o|estacionamento/, "A Maison Belle fica em São Vicente, SP. O endereço e informações de estacionamento seriam confirmados pela equipe.", 1, 50),
      row("Quanto é o corte feminino?", /preco|valor|quanto|custa/, "O corte feminino parte de R$ 90. Temos valores iniciais para todos os serviços do catálogo; qual deseja consultar?", 1, 20),
      row("Quais serviços vocês têm?", /servic|corte|escova|manicure|pedicure|coloracao|hidratacao|cabelo|unha|sobrancelha|maquiagem|penteado|spa|mechas/, "Oferecemos: "+serviceSummary+". Qual te interessa?", 1, 0),
      row("Tem vaga amanhã?", /amanha|disponib|agend|reserv|horario.*(livre|vaga)|tem vaga/, "Horários ilustrativos: 10h, 13h30 ou 15h. Qual serviço gostaria de solicitar?", 1, 35),
      row("10h, corte feminino.", /^(?:(?:quero|prefiro|pode ser)\s+)?(?:as\s+)?10(?:h|:00)(?:\b|$)/, "Solicitação ilustrativa de corte feminino às 10h, com valor inicial de R$ 90. A equipe confirmaria o horário.", 1, 70),
      row("Horário e reagendamento?", /horario|funciona|abre|fecha|regra.*reagend|politica.*reagend/, "Atendemos de terça a sábado, das 9h às 19h. Reagendamento e cancelamento são sujeitos à confirmação da equipe.", 1, 15),
      row("Pix, cartão e parcelamento?", /pix|cartao|pagamento|parcel|dinheiro/, "Aceitamos Pix, débito e crédito neste exemplo. A equipe confirmaria as condições de parcelamento.", 1, 50),
      row("Quero falar com atendente.", human, "Em um atendimento real, encaminharia sua dúvida à equipe. Aqui, use o botão de diagnóstico da J Reis Tecnologia.", 1, 60),
      row("Valeu!", thanks, "Eu que agradeço! 😊 Se precisar de algo mais, é só chamar.", 1, 45),
      row("Preciso remarcar meu corte.", /remarc|reagend|mudar.*horario|trocar.*horario/, "Podemos simular uma solicitação de remarcação para quinta às 14h ou sexta às 11h. A equipe confirmaria.", 2, 95),
      row("Qui 14h.", /\b(qui(?:nta)?(?:-feira)?\s*(?:as\s*)?14(?:h|:00)|14h)\b/, "Solicitação ilustrativa de remarcação para quinta às 14h. Nenhuma agenda real é alterada.", 2, 85),
      row("Quero cancelar meu horário.", /cancel|desmarc/, "Posso simular a solicitação. Ao vivo, a equipe confirmaria as regras do salão.", 2, 80),
      row("Só cancelar mesmo.", /\b(so|apenas|somente)\s+cancel|cancel.*mesmo/, "Tudo bem! Nenhuma agenda real foi modificada.", 2, 95),
      row("Tô no trânsito, atraso uns 15 min.", /atras.*15|15\s*min.*atras|transito/, "Obrigada por avisar! A equipe verificaria a agenda e confirmaria se é possível manter o atendimento.", 2, 90),
      row("E se atrasar 30 min?", /atras.*30|30\s*min.*atras/, "A equipe precisaria confirmar se poderá manter ou reagendar o atendimento.", 2, 100),
      row("Alergia a amônia, posso colorir?", /alerg|reacao|alergico|sem amonia/, "Não posso garantir a segurança de produtos. A profissional precisa avaliar antes de indicar produtos ou proceder ao serviço.", 2, 110),
      row("Tem sem amônia ou falo com alguém?", /sem amonia|livre de amonia/, "A profissional precisa avaliar os produtos e a adequação ao seu cabelo. A equipe confirmaria as opções.", 2, 105),
      row("Entendi como o bot funciona.", /entendi.*(bot|robo)|entendi como funciona/, "Ótimo! 😊 Quer tirar alguma outra dúvida?", 2, 100),
      row("Não tem desconto?", /caro|desconto|promoc|mais barato|negoci/, "Os valores do catálogo são iniciais. Podemos conferir os rituais combinados; a equipe confirmaria o orçamento final.", 3, 85),
      row("Ah, e se eu não gostar do corte?", /nao gostar|nao gostei|insatisfeit|ficar ruim/, "Faz sentido o receio. A profissional alinharia suas referências e a equipe avaliaria eventuais ajustes.", 3, 85),
      row("Quanto tempo demora?", /demora|pressa|duracao|quanto tempo|tempo.*(corte|escova)/, "Os tempos variam entre 30 e 180 minutos conforme o serviço. Qual gostaria de consultar?", 3, 85),
      row("Posso levar acompanhante?", /filh[oa]|acompanhante|crianca/, "A equipe confirmaria a política de acompanhantes.", 3, 85),
      row("Vocês usam produto vegano ou cruelty-free?", /vegan|cruelty.?free|teste.*animais/, "A equipe precisaria confirmar as marcas e os rótulos.", 3, 85),
      row("Fazem escova em cabelo cacheado ou crespo?", /cachead|crespo/, "O serviço de escova e finalização é apresentado no catálogo; a profissional confirmaria a técnica e o tempo de acordo com os fios.", 3, 85),
      row("Isso é um robô mesmo?", /robo|\bbot\b|\bia\b|inteligencia artificial/, "Sou uma assistente virtual demonstrativa. Em um atendimento real, você também poderia conversar com a equipe.", 3, 80),
      row("Posso só guardar o contato?", /guardar.*contato|salvar.*contato|sem compromisso|vou pensar/, "Claro! Sem pressão. Nesta demonstração não guardamos seu contato.", 3, 85),
      row("Vocês dão nota fiscal ou recibo?", /nota fiscal|recibo|comprovante/, "A equipe confirmaria a emissão conforme as regras do estabelecimento.", 3, 85),
      row("Tem alguma taxa escondida?", /taxa escondida|taxa extra|cobranca extra|valor extra|surpresa no final/, "Os preços são iniciais e ilustrativos; o orçamento final depende da avaliação profissional.", 3, 90)
    ]
  },
  clinica: {
    title: "Clínica",
    options: ["Como marcar consulta?", "Qual o horário?", "Aceita convênio?"],
    examples: [
      row("Oi!", greet, "Olá! Seja bem-vindo à clínica de demonstração. Posso ajudar com informações administrativas, horários e agendamento. Não compartilhe dados de saúde."),
      row("Quanto custa uma consulta?", /preco|valor|quanto|custa/, "Os valores variam conforme a especialidade. Em um atendimento real, a recepção confirmaria a informação atualizada antes do agendamento."),
      row("Aceita convênio?", /convenio|plano de saude|seguro/, "No cenário ilustrativo, há atendimento particular e alguns convênios. A equipe real confirmaria a cobertura antes da consulta."),
      row("Tem consulta amanhã?", /amanha|disponib|vaga|horario.*(livre|vaga)/, "Posso simular uma consulta amanhã às 9h ou 14h. Qual período você prefere? Nenhuma consulta real será marcada."),
      row("Quero marcar às 14h", /\b(9h|14h|09:00|14:00)\b|confirmar (a )?consulta/, "Simulação de solicitação de consulta concluída. Em atendimento real, a recepção confirmaria o horário e os dados necessários. Nenhuma consulta foi marcada."),
      row("Como marcar consulta?", /consulta|agend|marcar|especialidade/, "Posso orientar sobre a marcação de consulta. Você gostaria de verificar horários? A confirmação seria feita pela equipe da clínica."),
      row("Qual o horário de funcionamento?", /horario|funciona|abre|fecha/, "No cenário fictício, a recepção atende de segunda a sexta, das 8h às 18h."),
      row("Pode indicar um tratamento?", /tratamento|sintoma|diagnostic|medicamento|remedio|dor|exame/, "Não posso avaliar sintomas ou indicar tratamento. Para isso, converse com um profissional de saúde. Não compartilhe informações médicas nesta demonstração."),
      row("Quero falar com a recepção", /recepcao|human[oa]|atendente|pessoa real|whatsapp/, "Claro! Em uma clínica real, eu encaminharia sua dúvida à recepção. Neste ambiente, nenhuma mensagem será enviada a terceiros."),
      row("Obrigado!", thanks, "Por nada! 😊 Se precisar de mais informações administrativas, estou à disposição.")
    ]
  },
  restaurante: {
    title: "Restaurante",
    options: ["Ver cardápio", "Fazer reserva", "Vocês fazem entrega?"],
    examples: [
      row("Oi!", greet, "Olá! 😊 Seja bem-vindo ao restaurante de demonstração. Quer dar uma olhada no cardápio, saber sobre entregas ou simular uma reserva?"),
      row("Quanto custa o prato executivo?", /preco|valor|quanto|custa/, "No cardápio fictício, o prato executivo custa R$ 32 e a massa do dia R$ 38. Quer conhecer as opções?"),
      row("Ver cardápio", /cardapio|comida|prato|menu|massa|sobremesa/, "Temos pratos executivos, massas e sobremesas no cardápio de exemplo. Posso te mostrar valores ou explicar como funcionaria a reserva."),
      row("Fazer reserva", /reserv|mesa|lugar|agend/, "Claro! Para esta simulação, há opção de mesa às 19h ou 21h. Qual horário seria melhor?"),
      row("19h", /\b(19h|21h|19:00|21:00)\b|confirmar (a )?reserva/, "Ótimo! Reserva simulada para o horário escolhido. Nenhuma mesa real foi reservada."),
      row("Vocês fazem entrega?", /entrega|delivery|retirada|pedido|pedir/, "Nesta demonstração, imagine que oferecemos retirada e entrega. O prazo e a taxa seriam confirmados pelo restaurante real."),
      row("Qual o horário de funcionamento?", /horario|funciona|abre|fecha/, "No exemplo, o restaurante abre de terça a domingo, das 11h às 22h."),
      row("Aceita Pix ou cartão?", /pix|cartao|pagamento|dinheiro/, "Neste cenário aceitamos Pix e cartão. Nenhum pagamento ou pedido será feito na simulação."),
      row("Quero falar com um atendente", human, "Com certeza! Em um atendimento real, a equipe assumiria a conversa para ajudar com detalhes específicos."),
      row("Obrigado!", thanks, "Foi um prazer te ajudar! 😊 Volte sempre.")
    ]
  },
  loja: {
    title: "Loja",
    options: ["Quais produtos?", "Como comprar?", "Fazem entrega?"],
    examples: [
      row("Oi!", greet, "Olá! 😊 Seja bem-vindo à nossa loja de demonstração. Posso ajudar com produtos, preços, entrega ou formas de pagamento."),
      row("Quanto custa uma camiseta?", /preco|valor|quanto|custa/, "No catálogo fictício, temos camisetas a partir de R$ 49,90 e acessórios a partir de R$ 29,90. Quer conhecer as opções?"),
      row("Tem em estoque?", /estoque|disponib|tem (em )?estoque|tamanho|cor\b/, "Em uma loja integrada, eu consultaria o estoque em tempo real. Nesta simulação, os produtos e tamanhos são apenas exemplos."),
      row("Quais produtos vocês vendem?", /produto|categoria|camiseta|roupa|acessorio|catalogo/, "Temos roupas, acessórios e itens de beleza no catálogo fictício. Qual categoria você gostaria de conhecer?"),
      row("Fazem entrega?", /entrega|frete|prazo|retirada|envi/, "Neste exemplo há entrega e retirada. O prazo e o frete de uma compra real dependeriam do endereço e seriam confirmados antes do pagamento."),
      row("Aceita Pix ou cartão?", /pix|cartao|pagamento|parcel|dinheiro/, "No cenário fictício, aceitamos Pix e cartão. Não solicitamos dados bancários nem processamos pagamentos na demonstração."),
      row("Como comprar?", /compr|pedido|finalizar|carrinho/, "Você escolheria o produto, verificaria a disponibilidade e confirmaria a entrega e o pagamento com a loja. Aqui não realizamos compras reais."),
      row("Como funcionam as trocas?", /troca|devolu|reembolso/, "Em uma loja real, a equipe explicaria a política de troca de acordo com o produto e o canal de compra. Nenhuma solicitação real é registrada nesta simulação."),
      row("Quero falar com um vendedor", /vendedor|atendente|human[oa]|pessoa real|whatsapp/, "Claro! Em uma loja integrada, eu passaria sua conversa para um vendedor. Quer saber como essa automação poderia funcionar no seu negócio?"),
      row("Obrigado!", thanks, "Eu que agradeço! 😊 Se tiver outras dúvidas sobre os produtos, conte comigo.")
    ]
  }
});

export function getSessionLimit(segment) {
  return segment === "salao" ? 30 : 10;
}

export const guideBlocks = [
  "Fluxo principal",
  "Reagendamento, cancelamento, atraso e alergia",
  "Perguntas extras e objeções"
];
const normalize = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

export function getReply(segment, message) {
  if (!Object.hasOwn(scenarios, segment)) return "Selecione um segmento válido.";
  const normalized = normalize(message);
  if(segment==="salao"){
    const found=maisonService(message);
    if(/\b(barba|barbear|barbearia|corte masculino)\b/.test(normalized))return "Esse serviço não está no catálogo da Maison Belle.";
    if(/(quanto tempo|duracao|demora)/.test(normalized)&&found)return found.name+" leva cerca de "+found.minutes+" minutos, sujeito à avaliação.";
    if(/preco|valor|quanto|custa/.test(normalized)&&!(/quanto tempo|demora|caro|desconto/.test(normalized)))return found?found.name+": "+priceLabel(found.price)+", sujeito à avaliação.":"Valores iniciais: "+priceSummary+".";
    if(/combo|ritua[il]|essence|belle ritual|maison experience/.test(normalized))return "Rituais combinados: "+maisonPackages.map(x=>x.name+" ("+priceLabel(x.price)+")").join("; ")+". Valores ilustrativos.";
  }
  const examples = scenarios[segment].examples;
  const comparable = text => normalize(text).replace(/[!?.,;:]+$/g, "").replace(/\s+/g, " ");
  const exact = examples.find(item => comparable(item.question) === comparable(message));
  if (exact) return exact.reply;
  // Match specific intent before general service or price terms, without reordering the published script.
  const matching = examples.filter(({ pattern }) => pattern.test(normalized)).sort((a,b) => b.priority - a.priority);
  if (segment === "salao") {
    if (/^(?:(?:quero|prefiro|pode ser)\s+)?(?:as\s+)?(?:13h30|13:30|15h|15:00)(?:\b|$)/.test(normalized)) {
      const time = normalized.includes("13") ? "13h30" : "15h";
      return "Fechado! Horário simulado para amanhã, " + time + ". Nenhuma reserva real foi feita. 😊";
    }
    if (/^(?:sex(?:ta)?(?:-feira)?\s*(?:as\s*)?)?11(?:h|:00)(?:\b|$)/.test(normalized)) {
      return "Show! Remarcação simulada para sexta às 11h. A agenda real não muda. 😊";
    }
  }
  return matching[0]?.reply
    ?? "Ainda não tenho uma resposta programada para essa pergunta. 😊 Experimente uma das perguntas de exemplo no roteiro de teste.";
}
