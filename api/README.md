# API intermediária — demonstração programada
Requer Node.js 22+. Sem dependências npm. Para teste sem n8n, execute da raiz do repositório:
`node --env-file=api/.env.test api/server.mjs`.
Esse modo usa a mesma tabela de respostas no backend, sem serviços externos.

## Teste com n8n
O workflow `workflows/jreis-demo.json` possui apenas Webhook, Code (validação e regras locais), Respond to Webhook. Não existe nó de IA, chamada de modelo ou necessidade de credencial de IA.

1. Importe o workflow na instância local do n8n. Configure uma credencial Header Auth no Webhook: nome `X-JReis-Secret`, valor um segredo local. Não versionar.
2. Ative/publique apenas este workflow na sua instância de teste; o caminho de produção é `/webhook/jreis-demo-programado`.
3. Copie api/.env.example para api/.env. Configure `DEMO_MODE=n8n`, `N8N_WEBHOOK_URL=http://127.0.0.1:5678/webhook/jreis-demo-programado`, `N8N_WEBHOOK_SECRET` igual ao da credencial. Execute `node --env-file=api/.env api/server.mjs`.
4. Abra `http://127.0.0.1:8080/?demo=integrado#experiencia` com o servidor estático iniciado. O rótulo “n8n — resposta programada, sem IA” aparece quando a API recebe resposta válida.

A API fica desativada por padrão e só escuta 127.0.0.1. POST /api/demo: {segment,message,session?}; resposta {ok,reply,mode,session}. Sessão aleatória, sem histórico de mensagens, com contexto temporário de serviço, dia, horário e etapa para o salão, vinculada ao segmento e IP, com expiração de 15 minutos. Limites locais: 30 mensagens por sessão no salão e 10 nos demais segmentos, 60 requisições por IP/15 min, 100 globais/hora, 5 simultâneas. Corpo até 4096 bytes, saída do webhook até 8192 bytes, timeout de 15 s. API só aceita retorno `scripted` do n8n; o modo mock não contata nenhum webhook. O reinício do processo limpa memória.

Não expor o n8n ou o processo diretamente à internet. Antes de produção: HTTPS, proxy confiável, limites persistentes e distribuídos, monitoramento, privacidade e política de retenção. CORS não autentica clientes. Não registrar mensagens em logs; confirmar configurações de execução do workflow antes de publicar. Nenhuma cobrança de modelo; eventual hospedagem pode ter custo.

## Modo generativo opcional
Consulte [o guia Apiário Dev via Pix](../docs/fase-3-generativa.md). O novo workflow está inativo. O backend bloqueia chamadas se AI_ENABLED não for true ou se o ledger SQLite não estiver disponível.
