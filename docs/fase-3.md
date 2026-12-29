# Fase 3 — preparação e validação local

A branch integra a versão mais recente do site oficial, incluindo o botão circular WhatsApp sem Instagram. O modo público padrão continua gratuito, com quatro segmentos, mensagens digitadas, perguntas rápidas e etiquetas explícitas de simulação. Nenhuma mensagem é transmitida no modo local. O modo integrado pode ser testado localmente sem Docker ou API paga (ver [teste integrado](teste-integrado.md)).

## n8n e OpenAI
Dois workflows separados, inativos, com Header Auth a configurar, sem credenciais. O workflow OpenAI continua preparado, com modelo a confirmar na conta, limite de tokens, instruções restritas e sem ferramentas. O backend local gerencia sessões temporárias e limitações; o teste mock não acessa o provedor. Veja [API](../api/README.md) e [OpenAI](openai.md).

## Antes de disponibilizar IA real
- Importar e validar os workflows na versão instalada de n8n.
- Configurar credenciais e modelo disponível, aprovar orçamento e testar com dados fictícios.
- Configurar backend HTTPS protegido, limites persistentes, política de retenção e documentação de privacidade.
- Validar o deploy e a acessibilidade/desempenho em ambiente publicado; aprovar publicação na main.

Não há deploy de IA real nem cobrança autorizada nesta revisão.
