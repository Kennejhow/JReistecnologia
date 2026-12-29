# Fase 3 — teste do atendimento generativo via Pix

## Provedor e orçamento
O gateway brasileiro **Apiário Dev** oferece o modelo OpenAI GPT-6 Luna, ID `openai/gpt-6-luna`, com cobrança pré-paga em reais via Pix. Ele é um provedor de inferência, não a conta oficial da OpenAI. Consulte os [preços atuais](https://apiario.dev/modelos/gpt-6-luna), [documentação](https://apiario.dev/docs) e [privacidade](https://apiario.dev/privacidade/) antes da recarga. O ChatGPT Plus não inclui estas chamadas. Nada foi comprado ou ativado nesta revisão.

- Teto autorizado: **R$ 20 mensais** (recarga manual total e consumo).
- Iniciar com R$10, sem recarga automática; nunca depositar mais de R$20 no mesmo mês.
- Tabela consultada em 29/12/2026: R$0,77/milhão de tokens de entrada e R$3,83/milhão de saída. Exemplo de 6 respostas por conversa, 1.500 tokens de entrada + 200 de saída em cada: cerca de R$0,01153 por conversa; mil conversas ≈ R$11,53. Varia com o tamanho da conversa, tarifas vigentes e funcionalidades do provedor.
- Backend bloqueia novos pedidos conforme **limite local conservador de R$18/mês**, deixando margem de R$2. A contabilidade SQLite persistente reserva o custo antes da chamada com margens nos preços por token e reconcilia somente com uso informado; erros e timeouts mantêm a reserva. Não é a fatura do fornecedor. A proteção de saldo pré-pago sem recarga automática é adicional. Verifique preços no painel antes de ativar e monitore o consumo real. Não use a chave para aplicações paralelas.

## Preparar o teste real (local)
1. Acesse [Apiário Dev](https://apiario.dev/), crie a conta, revise termos e política de privacidade. Confira o valor da recarga e o modelo; efetue apenas a recarga manual que estiver dentro do orçamento. Não compartilhe a chave de API no chat.
2. No n8n local, importe `workflows/jreis-generativo-apiario.json`. O workflow está inativo e sem credenciais. No Webhook, configure Header Auth: `X-JReis-Secret` e um segredo local escolhido por você. No nó “GPT-6 Luna — Apiário”, configure outra credencial Header Auth: `Authorization` com valor `Bearer SUA_CHAVE_APIARIO`. Não salve segredos no GitHub ou em capturas.
3. Confirme que salvar dados de execução está desabilitado e ative/publique somente o workflow local depois da revisão.
4. Use Node.js 22.13+ (recomendado 24). Na raiz do repositório, copie `api/.env.example` para `api/.env`. Preencha:
   - `DEMO_MODE=generative`
   - `AI_ENABLED=true` (somente após a aprovação e configuração acima)
   - `AI_MONTHLY_CAP_BRL=18` (pode ser menor; não permite maior)
   - `N8N_WEBHOOK_URL=http://127.0.0.1:5678/webhook/jreis-demo-luna`
   - `N8N_WEBHOOK_SECRET` com o segredo do Webhook, não a chave do provedor.
5. Na raiz do projeto, terminal 1: `node tools/static-server.mjs`; terminal 2: `node --env-file=api/.env api/server.mjs`. Abra `http://127.0.0.1:8080/?demo=integrado#experiencia`. Envie perguntas fictícias e confirme que aparece “GPT-6 Luna — simulação com dados fictícios”. Verifique uso e saldo no painel do Apiário.

## Arquitetura e proteções
Site → API Node.js com limite e saldo reservado → webhook autenticado n8n → Apiário Dev / GPT-6 Luna. Apenas a chave local do n8n é usada pelo Node; a chave do provedor fica no n8n.

- Quatro bases separadas, com os prompts fornecidos pelo proprietário: Sofia (salão), Clara (clínica odontológica), Bia (restaurante) e Lia (loja de roupas). Enviamos apenas a base do setor escolhido e últimas seis mensagens temporárias (15 minutos); nenhuma execução real, sem ferramentas e sem dados pessoais. O prompt limita o assunto ao segmento e evita repetir o aviso de simulação, mantido na interface. Há triagem simples de dados pessoais, pedidos médicos e menções comuns de urgência odontológica (orientação imediata ao pronto-socorro ou SAMU 192, sem chamada ao modelo) e instruções de desvio; isso reduz riscos, não garante que toda entrada ou saída esteja correta.
- 10 mensagens por sessão no modo generativo; 20 requisições por IP/15 min, 100 por hora global, 5 simultâneas; 300 caracteres de entrada e 200 tokens de saída por `max_completion_tokens`, raciocínio desligado (`reasoning_effort: none`); uma chamada por mensagem, sem ferramentas e sem retentativas automáticas.
- SQLite local `api/.budget.sqlite` ignorado pelo Git; não apague ou reinicie o arquivo para liberar gasto. Se não puder abrir o ledger, a IA fica desligada. O total não deve ser reinicializado quando o processo reinicia.
- Quando não houver saldo ou orçamento, a API bloqueia novas chamadas; o modo mock/local gratuito continua independente. Não simular que IA real respondeu.
- O gateway informa que prompts são enviados ao provedor do modelo ([política](https://apiario.dev/privacidade/)); teste somente com dados fictícios. Antes de disponibilizar a visitantes reais, revise a privacidade, retenção, hospedagem HTTPS, proteção de webhook e orçamento persistente em produção.

## Validação
`node --test` usa apenas webhook simulado, sem credenciais ou chamadas pagas. O workflow real ainda deve ser importado, configurado e validado na sua instância. A fase 3 fica isolada na branch `jreis-fase-3`; nenhuma alteração na main.
