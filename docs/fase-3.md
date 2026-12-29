# Fase 3 — demonstração local e integração generativa opcional

A versão da Fase 3 usa quatro segmentos, perguntas rápidas e mensagens livres com respostas por regras programadas. O salão agora mantém estado temporário de serviço, data, horário e confirmação; os demais segmentos continuam com respostas programadas simples. A simulação pública padrão continua rodando no navegador e não envia mensagens. O modo de teste n8n usa a mesma tabela de respostas, sem chamadas a modelos de IA e sem credenciais de OpenAI. A integração anterior foi removida da branch; o histórico Git a preserva.

O [roteiro completo](roteiro-demo.md) inclui perguntas clicáveis por segmento, valores e horários fictícios e respostas de exemplo. As mesmas regras são usadas no site, no mock e no workflow. As respostas do roteiro são referências; o fluxo conversacional do salão pergunta e confirma escolhas antes de simular agendamento, remarcação ou cancelamento.

## Workflow n8n
Importe [jreis-demo.json](../workflows/jreis-demo.json). O fluxo Webhook → Code → Respond to Webhook valida o segmento e a mensagem, seleciona uma resposta fictícia, e retorna JSON. Não há ações reais, agendamentos, solicitações médicas, pedidos ou pagamentos. O webhook requer Header Auth com segredo configurado somente no n8n e no servidor local. Não enviar dados pessoais.

## Validação
- Testes locais de regras, API, frontend simulado e código do workflow: `node --test`.
- O teste com a instância real do n8n é feito com dados fictícios, após importar e configurar Header Auth.
- Antes de integrar ao site público, validar a aparência em navegador, configurar backend HTTPS e controles persistentes, revisar privacidade e obter aprovação para publicação.

Veja [guia de teste](teste-integrado.md) e [README da API](../api/README.md). A simulação não usa IA paga em nenhum modo.


## Opção generativa, por autorização posterior
A API via Pix e o Gemma 4 12B foram preparados em um workflow separado e inativo. Ver [guia de configuração, segurança e orçamento](fase-3-generativa.md). O modo público continua gratuito no navegador até aprovação de integração e publicação.
