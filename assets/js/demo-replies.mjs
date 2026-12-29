// Exemplos fictícios, sem serviços reais. A mesma tabela alimenta site, API mock e workflow n8n.
const row = (question, pattern, reply) => ({ question, pattern, reply });
const greet = /^(oi|ola|opa|bom dia|boa tarde|boa noite)([!, .?]*tudo bem[?.!]*)?[!.?\s]*$/;
const thanks = /\b(obrigad[oa]|valeu|agradeco|tchau|ate logo)\b/;
const human = /\b(human[oa]|atendente|pessoa real|falar com alguem|whatsapp)\b/;

export const scenarios = Object.freeze({
  salao: {
    title: "Salão de beleza",
    options: ["Quais serviços?", "Quanto custa?", "Quero agendar"],
    examples: [
      row("Oi!", greet, "Olá! 😊 Tudo bem? Seja bem-vindo ao nosso salão de demonstração. Posso te ajudar com serviços, valores ou horários."),
      row("Quanto custa o corte?", /preco|valor|quanto|custa/, "Claro! Nesta simulação, o corte sai por R$ 60, a escova por R$ 45 e a manicure por R$ 35. Qual desses serviços você tem interesse?"),
      row("Quais serviços vocês oferecem?", /servic|corte|escova|manicure|cabelo|unha/, "Temos corte feminino e masculino, escova e manicure. Qual serviço você gostaria de conhecer?"),
      row("Tem horário amanhã?", /amanha|disponib|agend|reserv|horario.*(livre|vaga)/, "Tenho duas opções de horário ilustrativas para amanhã: 10h ou 15h. Qual fica melhor para você?"),
      row("10h", /\b(10h|15h|10:00|15:00)\b|confirmar (o )?agendamento/, "Perfeito! Agendamento simulado para o horário escolhido. Nenhum horário real foi reservado. 😊"),
      row("Qual o horário de funcionamento?", /horario|funciona|abre|fecha/, "No cenário de exemplo, atendemos de terça a sábado, das 9h às 18h."),
      row("Aceita Pix ou cartão?", /pix|cartao|pagamento|parcel|dinheiro/, "Neste exemplo aceitamos Pix e cartão de débito ou crédito. Não solicitamos pagamento por aqui."),
      row("Quero falar com uma atendente", human, "Claro! Em um atendimento real, eu encaminharia sua conversa para a equipe. Aqui você pode usar o botão de diagnóstico para conversar com a J Reis Tecnologia."),
      row("Obrigado!", thanks, "Eu que agradeço! 😊 Se precisar de mais alguma informação, estarei por aqui.")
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

export function getReply(segment, message) {
  if (!Object.hasOwn(scenarios, segment)) return "Selecione um segmento válido.";
  const normalized = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  return scenarios[segment].examples.find(({ pattern }) => pattern.test(normalized))?.reply
    ?? "Ainda não tenho uma resposta programada para essa pergunta. 😊 Experimente uma das perguntas de exemplo no roteiro de teste.";
}
