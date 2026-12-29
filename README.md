# J Reis Tecnologia

Site institucional e portfólio de automação, agentes de IA, chatbots e desenvolvimento web.

## Estrutura

- `index.html`: conteúdo e estrutura da landing page.
- `assets/css/style.css`: estilos e responsividade.
- `assets/js/main.js`: animações, ano do rodapé e eventos de contato.
- `sitemap.xml`: URL pública de produção.

## Desenvolvimento

Abra a pasta com um servidor HTTP local (por exemplo, Live Server no VS Code). Não há etapa de build nem dependências npm para esta versão.

A branch `main` é preservada; alterações da versão 2 são feitas em `jreis-v2`. Revisar e testar antes de publicar.

## Segurança e privacidade

Nunca incluir tokens, senhas ou chaves de API no repositório. Futuras integrações com n8n e IA devem usar um backend protegido, validação e limites de uso. As chamadas opcionais de analytics não inicializam serviços de rastreamento por si só.

## Checklist antes de publicar

- Testar desktop e celular, teclado e movimento reduzido.
- Verificar links de WhatsApp e carregamento dos recursos.
- Validar metadados sociais, sitemap e desempenho.
- Revisar tratamento de dados e política de privacidade antes de ativar rastreamento ou formulários.
