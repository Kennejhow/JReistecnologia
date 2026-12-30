// Exemplos fictícios, sem serviços reais. A mesma tabela alimenta site, API mock e workflow n8n.
const row = (question, pattern, reply, block, priority = 0) => ({ question, pattern, reply, block, priority });
const greet = /^(oi|ola|opa|bom dia|boa tarde|boa noite)([!, .?]*tudo bem[?.!]*)?[!.?\s]*$/;
const thanks = /\b(obrigad[oa]|valeu|agradeco|tchau|ate logo)\b/;
const human = /\b(human[oa]|atendente|pessoa real|falar com alguem|whatsapp)\b/;

export const scenarios = Object.freeze({
  salao: {
    title: "Salão de beleza",
    options: ["Quais serviços vocês têm?", "Quanto é o corte?", "Tem vaga amanhã?"],
    examples: [
      row("Oi!", greet, "Oi! 😊 Tudo bem? Demo do salão aqui. Te ajudo com serviços, valores, horários ou regras.", 1, 50),
      row("Onde fica e tem estacionamento?", /onde fica|localiza|endere[cç]o|estacionamento/, "Na simulação, fica na região central, com estacionamento conveniado no local. Quer ver preços ou agenda?", 1, 50),
      row("Quanto é o corte?", /preco|valor|quanto|custa/, "Nesta demo: corte R$ 60, escova R$ 45 e manicure R$ 35. Combo corte + escova: R$ 95. Qual te interessa?", 1, 20),
      row("Quais serviços vocês têm?", /servic|corte|escova|manicure|pedicure|coloracao|hidratacao|cabelo|unha/, "Cortes (masculino e feminino), escova, manicure, pedicure, coloração e hidratação. Sobre qual serviço quer saber mais?", 1, 0),
      row("Tem vaga amanhã?", /amanha|disponib|agend|reserv|horario.*(livre|vaga)|tem vaga/, "Opções ilustrativas: 10h, 13h30 ou 15h. Qual serviço e horário prefere?", 1, 35),
      row("10h, corte e escova.", /^(?:(?:quero|prefiro|pode ser)\s+)?(?:as\s+)?10(?:h|:00)(?:\b|$)/, "Fechado! Agendamento simulado: amanhã, 10h (corte + escova, cerca de 1h30). Sem reserva real. 😊", 1, 70),
      row("Horário e reagendamento?", /horario|funciona|abre|fecha|regra.*reagend|politica.*reagend/, "Demo: terça a sábado, das 9h às 18h. Para reagendar sem taxa, pedimos 24h de aviso.", 1, 15),
      row("Pix, cartão e parcelamento?", /pix|cartao|pagamento|parcel|dinheiro/, "Demo: Pix, débito e crédito (parcelamento ilustrativo). Não pedimos pagamento aqui.", 1, 50),
      row("Quero falar com atendente.", human, "No atendimento real, enviaria o resumo para a equipe. Aqui, use o botão de diagnóstico da J Reis Tecnologia.", 1, 60),
      row("Valeu!", thanks, "Eu que agradeço! 😊 Quer testar remarcação, atraso ou alergia?", 1, 45),
      row("Preciso remarcar o corte de amanhã às 10h.", /remarc|reagend|mudar.*horario|trocar.*horario/, "Tranquilo! 😊 Com mais de 24h de antecedência, não há taxa na demo. Tenho quinta às 14h ou sexta às 11h. Qual prefere?", 2, 95),
      row("Qui 14h.", /\b(qui(?:nta)?(?:-feira)?\s*(?:as\s*)?14(?:h|:00)|14h)\b/, "Show! Remarcação simulada para quinta às 14h (corte). A agenda real não muda. 😊", 2, 85),
      row("Vou cancelar a manicure de hoje.", /cancel|desmarc/, "Certo. No atendimento real, vale a política de cancelamento. Aqui, o cancelamento é ilustrativo. Quer outra data?", 2, 80),
      row("Só cancelar mesmo.", /\b(so|apenas|somente)\s+cancel|cancel.*mesmo|nao quero (remarcar|reagendar)/, "Beleza! Se precisar de algo mais, é só chamar.", 2, 95),
      row("Tô no trânsito, atraso uns 15 min.", /atras.*15|15\s*min.*atras|transito/, "Valeu por avisar! 😊 Na demo, até 15 minutos de atraso costumam caber na agenda, conforme o dia.", 2, 90),
      row("E se atrasar 30 min?", /atras.*30|30\s*min.*atras|meia hora.*atras/, "Com 30 minutos de atraso, no atendimento real pode ser necessário encurtar ou remarcar o serviço. Quer simular outro horário?", 2, 100),
      row("Alergia a amônia, posso colorir?", /alerg|reacao|alergico/, "Boa pergunta! Não posso confirmar a segurança por aqui. Em um atendimento real, informe sua alergia e procure avaliação profissional antes de colorir.", 2, 110),
      row("Tem sem amônia ou falo com alguém?", /sem amonia|livre de amonia|coloracao.*amonia/, "Há linhas sem amônia na demo, mas a escolha depende do fio. Use o botão de diagnóstico da J Reis Tecnologia.", 2, 105),
      row("Entendi como o bot funciona.", /entendi.*(bot|robo)|entendi como funciona/, "Ótimo! 😊 Quer testar dúvidas extras ou objeções?", 2, 100),
      row("Tá meio caro esse corte de R$ 60, não tem desconto?", /caro|desconto|promoc|mais barato|negoci/, "Entendo! 😊 Na demo, o combo corte + escova sai por R$ 95. No atendimento real, a equipe avalia pacotes ou promoções pontuais.", 3, 85),
      row("Ah, e se eu não gostar do corte?", /nao gostar|nao gostei|insatisfeit|ficar ruim/, "Faz sentido o receio. Na demo, o ideal é alinhar a referência na cadeira; no atendimento real, fale com a recepção sobre ajustes.", 3, 85),
      row("Demora muito o corte + escova? Tenho pressa.", /demora|pressa|duracao|quanto tempo|tempo.*(corte|escova)/, "Estimativa da demo: cerca de 1h30. Se tiver pouco tempo, dá para focar só no corte ou encaixar outro dia.", 3, 85),
      row("Posso levar meu filho ou acompanhante?", /filh[oa]|acompanhante|crianca/, "Na simulação, acompanhante costuma ser permitido se houver espaço; criança depende da agenda do dia.", 3, 85),
      row("Vocês usam produto vegano ou cruelty-free?", /vegan|cruelty.?free|teste.*animais/, "Na demo, não confirmo marca por aqui. Em um caso real, a equipe confere o rótulo na hora.", 3, 85),
      row("Fazem escova em cabelo cacheado/crespo?", /cachead|crespo/, "Sim, na demo! No atendimento real, vale confirmar a técnica e o tempo antes de fechar.", 3, 85),
      row("Isso é um robô mesmo? Prefiro não falar com IA.", /robo|\bbot\b|\bia\b|inteligencia artificial/, "Sim, é um robô demonstrativo com respostas programadas, sem IA conectada. 😊 No atendimento real, te encaminharia para a equipe. Use o botão da J Reis Tecnologia.", 3, 80),
      row("Não tenho certeza se quero ir agora, posso só guardar o contato?", /guardar.*contato|salvar.*contato|sem compromisso|nao tenho certeza|vou pensar/, "Claro! Sem pressão. Na demo, não guardamos seu contato; quando quiser, volte aqui.", 3, 85),
      row("Vocês dão nota fiscal ou recibo?", /nota fiscal|recibo|comprovante/, "Cenário ilustrativo: a emissão segue a regra do salão no caixa. Não cobramos por aqui.", 3, 85),
      row("Tem alguma taxa escondida no final?", /taxa escondida|taxa extra|cobranca extra|valor extra|surpresa no final/, "Na demo, não há cobrança. No atendimento real, valores extras (por exemplo, excesso de produto) são avisados antes.", 3, 90)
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
