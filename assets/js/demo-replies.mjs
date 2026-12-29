// Fictitious examples only. Shared by the browser and the free local mock.
export const scenarios = Object.freeze({
  salao: {
    title: "Salão de beleza",
    options: ["Quais serviços?", "Quanto custa?", "Quero agendar"],
    intents: [
      [/servic|corte|escova|manicure/, "Neste salão fictício, oferecemos corte, escova e manicure."],
      [/preco|valor|quanto|custa/, "Exemplo ilustrativo: corte R$ 60 e escova R$ 45. Os valores não são uma oferta real."],
      [/agend|horario|reserv|amanha|disponib/, "Exemplo: amanhã às 10h ou 15h. Qual horário prefere?"],
      [/10h|15h|confirm|sim|pode ser/, "Agendamento simulado! Nenhum horário real foi reservado."]
    ]
  },
  clinica: {
    title: "Clínica",
    options: ["Como marcar consulta?", "Qual o horário?"],
    intents: [
      [/consulta|agend|marcar|especialidade/, "A equipe fictícia pode orientar sobre especialidades e horários. Não envie informações de saúde; não oferecemos orientação médica."],
      [/horario|funciona|abre/, "Exemplo: segunda a sexta, das 8h às 18h."]
    ]
  },
  restaurante: {
    title: "Restaurante",
    options: ["Ver cardápio", "Fazer reserva"],
    intents: [
      [/cardapio|comida|prato|menu/, "Exemplo de cardápio: massas, pratos executivos e sobremesas."],
      [/reserv|mesa|horario/, "A equipe fictícia pode verificar disponibilidade. Nenhuma reserva real foi feita."]
    ]
  },
  loja: {
    title: "Loja",
    options: ["Quais produtos?", "Como comprar?"],
    intents: [
      [/produto|estoque|categoria/, "Exemplo: roupas, acessórios e produtos de beleza. O estoque real seria consultado em uma integração."],
      [/compr|entrega|pagamento|preco|valor/, "A equipe fictícia pode orientar sobre compra e entrega. Nenhuma compra ou pagamento foi realizado."]
    ]
  }
});

export function getReply(segment, message) {
  if (!Object.hasOwn(scenarios, segment)) return "Selecione um segmento válido.";
  const normalized = message.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  if (/^(oi|ola|bom dia|boa tarde|boa noite)[!.?\s]*$/.test(normalized)) {
    return "Olá! Sou o assistente da demonstração. Como posso ajudar? Pergunte sobre serviços, valores ou horários.";
  }
  return scenarios[segment].intents.find(([pattern]) => pattern.test(normalized))?.[1]
    ?? "Esta é uma simulação com respostas programadas. Experimente uma das perguntas de exemplo.";
}
