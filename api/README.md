# API intermediária — protótipo local
Requer Node.js 22+. Sem dependências npm. Execute a partir da raiz do repo:
`node --env-file=api/.env.test api/server.mjs`.
O mock não usa serviços externos. Para o teste integrado, veja [o guia](../docs/teste-integrado.md).

Para testes futuros no n8n, copie api/.env.example para api/.env (não versionar), mantenha o servidor vinculado a 127.0.0.1, configure SITE_ORIGIN e o webhook e selecione DEMO_MODE=n8n explicitamente. Configure Header Auth no n8n (X-JReis-Secret). A API permanece desativada por padrão sem configuração explícita. O workflow provisório usa /webhook/jreis-demo-mock e o workflow OpenAI /webhook/jreis-demo; ambos são inativos e requerem credenciais próprias. Não use credenciais reais nos testes mock.

POST /api/demo: {segment,message,session?}; resposta {ok,reply,mode,session}. Sessão aleatória, vinculada ao segmento e IP; expira após 15 minutos, até 6 mensagens de histórico somente para respostas de IA. Limites locais: 10 mensagens por sessão, 20 requisições por IP/15 min, 100 globais/hora, 5 simultâneas. Corpo de entrada até 4096 bytes; saída do webhook até 8192 bytes e timeout de 15 s. Nenhuma mensagem registrada em logs pela API. O reinício do processo limpa memória.

**Não é um backend pronto para publicação.** CORS não autentica clientes; IP local não diferencia visitantes reais. Antes de produção: HTTPS, proxy confiável, limites persistentes e distribuídos, orçamento de consumo, autenticação, monitoramento, privacidade, retenção n8n, testes reais e autorização. Não expor o processo diretamente à internet.
