# Homologação privada na VPS EletricHost
O site oficial do GitHub Pages não muda. Esta implantação separada roda o site e API Node no mesmo domínio HTTPS; n8n continua responsável pelo fluxo e pela credencial Apiário. O servidor não deve expor a porta 8787 diretamente.

## 1 — EasyPanel e n8n
1. Crie o projeto `jreis`; instale a versão estável do template n8n com volume persistente `/home/node/.n8n`.
2. Confira HTTPS do domínio gerado antes de inserir credenciais. Crie o usuário administrador, senha longa, fuso `America/Sao_Paulo`; guarde a chave de criptografia fora do servidor. Não utilize credenciais padrão. Não abra a porta 5678 publicamente.
3. Importe `workflows/jreis-generativo-apiario.json` da branch de homologação. No webhook configure Header Auth: nome `X-JReis-Secret`, valor aleatório forte (32 bytes ou mais). No nó GPT-6 Luna configure outra credencial Header Auth: nome `Authorization`, valor `Bearer <chave Apiário>`. Não copie a chave em chat ou Git.
4. Valide configurações de retenção do workflow e publique-o. Copie a URL HTTPS **de produção**, terminando em `/webhook/jreis-demo-luna`. Não execute o nó de IA repetidamente para testar; não há retentativa automática.

## 2 — Site/API no mesmo VPS
No EasyPanel, crie um App service (Git público `https://github.com/Kennejhow/JReistecnologia.git`, branch `jreis-fase-3`), build Dockerfile na raiz, 1 réplica. Configure volume persistente montado em `/data`; o processo roda como usuário node (UID 1000); o volume precisa estar gravável por ele. Nunca apague o ledger mensal ou exponha o arquivo SQLite. Domínio HTTPS automático, target port 8787, sem publicar uma porta no host. Exija HTTPS com redirecionamento HTTP. Desative auto-deploy até validar.

Variáveis de ambiente **no EasyPanel** (substitua placeholders):
```
SERVE_SITE=true
PORT=8787
SITE_ORIGIN=https://<dominio-https-do-app>
SITE_HTTP_USER=<usuario-da-homologacao>
SITE_HTTP_PASSWORD=<senha-aleatoria-de-pelo-menos-16-caracteres>
DEMO_MODE=generative
AI_ENABLED=false
AI_MONTHLY_CAP_BRL=18
AI_BUDGET_DB=/data/budget.sqlite
N8N_WEBHOOK_URL=http://jreis_n8n:5678/webhook/jreis-demo-luna
N8N_WEBHOOK_SECRET=<mesmo-segredo-do-webhook>
```
Na VPS, a rota HTTP interna fixa do Docker é permitida apenas neste ambiente privado; o acesso externo ao site e ao n8n continua HTTPS. Não exponha a porta 5678. Não forneça esses segredos em mensagens ou variáveis públicas. O site oferece login privado em HTTPS com cookie de sessão assinado, Secure, HttpOnly e SameSite=Strict; a API exige a sessão ou HTTP Basic para verificação técnica; é para homologação pelo proprietário, não para clientes. Não publique o endereço no site oficial. Primeiro abra o site, confirme a aparência, o redirecionamento anônimo ao login e que a API anônima retorna 401. Com as credenciais e volume confirmados, altere `AI_ENABLED=true` e redeploy uma vez. Faça uma chamada de teste via chat, confira saldo no Apiário e o bloqueio de orçamento. Não faça chamadas pagas antes de o proprietário concluir a configuração.

## 3 — Depois da validação
O site de produção público precisará de revisão adicional de segurança e consentimento para publicação. A autenticação de homologação nunca deve ser desativada apenas para contornar um erro de acesso. O modo local no GitHub Pages continua gratuito; não misture os ambientes. Reavalie recursos da VPS, HTTPS, backups externos e proteção contra abuso antes de produção.

## Proteção pública (preparação, desativada por padrão)
A homologação permanece protegida por login e usa `/api/demo`. Não publicar a
branch na main nem ativar o acesso anônimo sem autorização e validação final.

- Criar um widget **gratuito**, modo Managed no [Cloudflare Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile), com hostname `kennejhow.github.io` (não inclui o caminho /JReistecnologia). Não precisa trocar DNS.
- A site key é pública: preencher somente `jreis-turnstile-sitekey` em `index.html`.
- A secret key é privada: inserir exclusivamente em `TURNSTILE_SECRET` no ambiente EasyPanel do app; nunca no GitHub, no front-end ou no chat.
- `PUBLIC_DEMO_ENABLED=false` (padrão). Ativar apenas após aprovar a publicação,
  mantendo `SERVE_SITE=true`, `DEMO_MODE=generative` e o controle de orçamento.
- Endpoint público: `https://jreis-homologacao.kuvmds.easypanel.host/api/public-demo`.
  Somente origem `https://kennejhow.github.io`; não aceita cookies como
  autorização pública. Antes da primeira resposta, valida token de uso único
  via Siteverify e confere hostname e action `jreis_demo`. A sessão aleatória
  fica em memória por 15 minutos de inatividade e permite até 10 mensagens.
- Limite público persistente de R$0,60 por dia no horário de São Paulo; teto
  global compartilhado de R$18 por mês, com reserva conservadora por requisição,
  sem reenvio automático. O limite disponibilizado não é cobrança fixa.
  O site volta ao modo programado se a chave pública não for configurada;
  com a chave presente e API fechada, falha de modo explícito sem chamar IA.
- Testar sem crédito com tentativas sem token, token inválido/repetido, origem
  incorreta, troca de segmento e sessão privada. Confirmar a verificação real
  e um diálogo fictício antes de liberar aos visitantes. Validar aviso de
  privacidade e jamais usar dados reais de clientes/pacientes.

### Validação privada do widget real
Adicione também `jreis-homologacao.kuvmds.easypanel.host` aos hostnames
permitidos no mesmo widget. Após configurar a secret key e implantar a branch,
entre na homologação e acesse `/?protecao=teste#experiencia`. O endpoint
`/api/verified-preview` exige login do proprietário, valida Turnstile para o
hostname da homologação e compartilha o limite diário com a futura API pública.
O modo privado normal continua disponível sem Turnstile. A rota pública
permanece fechada até habilitação expressa.
