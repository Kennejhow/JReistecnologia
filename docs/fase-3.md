# Fase 3 — integração futura

O chat publicado nesta branch é local e usa regras, não IA. Não envia mensagens nem usa armazenamento persistente. Limite de 10 mensagens livres por reinício é apenas de interface, não proteção de servidor.

## n8n
Importar workflows/jreis-demo.json em instância de teste. O workflow está inativo e retorna resposta provisória. Não expor o webhook diretamente na internet. Antes de ativar, configurar autenticação entre proxy e n8n, HTTPS, validação, limite por IP/sessão e limite global de custos, timeout, política de retenção e desativação de registros de execução que contenham mensagens. CORS não substitui autenticação.

## Modelo de IA
Após escolher provedor, substituir Resposta provisória por uma ramificação que rejeite entradas inválidas e invoque o modelo somente para entradas válidas. Usar system como instrução de sistema e message como mensagem de usuário, sem ferramentas de execução. Credenciais apenas no servidor. Limitar tokens e validar saída. Nunca confirmar ações reais. Não encaminhar dados pessoais ao modelo.

## Contrato futuro
POST /api/demo com JSON {segment,message}; resposta {ok,reply,mode}. O proxy deverá aplicar os controles acima e devolver erros HTTP adequados. Não há endpoint ativo nesta versão. Memória futura temporária, com TTL e isolamento por sessão; ainda não implementada. Atualizar aviso de privacidade antes de transmitir mensagens.

## Testes pendentes
Importação e execução real do workflow, testes de navegador e acessibilidade, testes de abuso, integração com provedor e aprovação de publicação.
