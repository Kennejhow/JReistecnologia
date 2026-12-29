# Teste integrado gratuito

Requer Node.js 22+. Na raiz do repositório:

## Opção 1 — sem n8n ou Docker
1. Terminal 1: `node tools/static-server.mjs`
2. Terminal 2: `node --env-file=api/.env.test api/server.mjs`
3. Abra `http://127.0.0.1:8080/?demo=integrado#experiencia`. Teste perguntas e mensagens livres nos quatro setores. Ambas passam pela API mock, sem serviços externos.
4. Sem `demo=integrado`, o chat roda inteiramente no navegador. Em domínio público o parâmetro é ignorado.

## Opção 2 — consultar o n8n de verdade, sem usar modelos
1. Inicie o n8n local e importe `workflows/jreis-demo.json`.
2. No Webhook, selecione/crie credencial Header Auth de nome `X-JReis-Secret` e um valor secreto de sua escolha. Ative/publique somente este workflow no ambiente de teste local.
3. No PowerShell, na raiz do repositório, copie o exemplo: `Copy-Item api/.env.example api/.env`. Edite api/.env e configure `DEMO_MODE=n8n` e `N8N_WEBHOOK_SECRET` com o valor da credencial. Nunca envie esse arquivo nem o segredo pelo chat ou GitHub.
4. Terminal 1: `node tools/static-server.mjs`. Terminal 2: `node --env-file=api/.env api/server.mjs` (pare o processo mock anterior caso esteja aberto).
5. Abra o mesmo endereço de teste. Digite “Quero agendar uma manicure”, depois “De manhã”, confirme com “Pode sim” e verifique se a simulação mantém manicure e 10h. Teste também “Não quero cancelar”. A resposta do n8n deve vir rotulada “n8n — resposta programada, sem IA”. Teste os quatro segmentos e reinicie a conversa.

Não há chave de OpenAI nem consumo de modelo. Não é necessário expor o n8n à internet. Testes automatizados: `node --test`. Reiniciar ou trocar segmento cancela a espera local; uma requisição já processada pelo servidor pode não ser cancelada. Nenhuma publicação comercial nesta revisão.
