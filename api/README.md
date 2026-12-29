# API intermediária — protótipo local

Requer Node.js 22+. Não há dependências npm. Executar node --env-file=.env server.mjs dentro de api. O servidor escuta somente 127.0.0.1. Copiar .env.example para .env e preencher valores locais. Não publicar o .env.

Configurar autenticação Header Auth no webhook n8n com X-JReis-Secret e o mesmo segredo. O workflow existente ainda não possui credencial associada; manter inativo até configurar. O frontend permanece local e não chama esta API nesta revisão.

POST /api/demo: {segment,message,session?}. Resposta {ok,reply,mode,session}. Sessão aleatória, vinculada a segmento e IP, expira após 15 minutos; até 6 mensagens de histórico somente quando upstream retorna mode ai. Limites locais: 10 mensagens por sessão, 20 por IP/15 min, 100 requisições/hora globais, 5 simultâneas. Reiniciar processo limpa tudo. Não é proteção distribuída nem garantia de orçamento. Não confiar em X-Forwarded-For sem configurar proxy confiável. Antes de produção: TLS, proxy, limites persistentes/distribuídos, autenticação do webhook, testes de carga, revisão de privacidade e política de retenção do n8n. Não registrar mensagens em logs. Não enviar dados pessoais. Configurar modelo e limites de tokens no n8n antes de ativar mode ai.

Teste local: enviar POST com Origin igual a SITE_ORIGIN e Content-Type application/json. Sem credenciais a API retorna 503. Nenhuma API paga foi configurada.
