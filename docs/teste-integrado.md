# Teste integrado sem Docker
Requer Node.js 22+. Na raiz do repositório:

1. Terminal 1: `node tools/static-server.mjs`
2. Terminal 2: `node --env-file=api/.env.test api/server.mjs`
3. Abra `http://127.0.0.1:8080/?demo=integrado#experiencia`. Teste qualquer segmento com dados fictícios. As sugestões e as mensagens digitadas passam pela mesma API mock que retorna as mesmas respostas da simulação.
4. Sem o parâmetro `demo=integrado`, o chat roda inteiramente no navegador. Em domínio público o parâmetro é ignorado.
5. `node --test tests/demo.test.mjs` executa os testes de API e das respostas locais.

O modo mock não chama n8n nem OpenAI; não há custo de modelo. O modo integrado aparece só no endereço local acima. Reiniciar ou mudar de segmento cancela a espera e inicia nova sessão no browser; não garante cancelamento de uma requisição já processada pelo servidor. Nenhuma publicação comercial autorizada nesta revisão.
