# IA online no Mod IA

O Mod IA tem agora dois caminhos para responder online:

1. **Gratuito, sem chave:** usa o modelo anónimo `openai-fast` do serviço Pollinations para perguntas, código e criação de conteúdo. A disponibilidade e o limite de pedidos dependem do fornecedor; não existe garantia de serviço. As mensagens enviadas por este caminho saem do dispositivo e são processadas por esse fornecedor — não escrevas dados pessoais ou confidenciais.
2. **Google Gemini gratuito opcional:** quando existe um servidor Gemini configurado, o Mod IA usa a API Gemini 3.8 Flash no nível gratuito. A chave fica apenas no servidor. A geração de jogos devolve um mini-jogo HTML5 que pode ser pré-visualizado numa janela isolada dentro do Mod IA.

## Utilização imediata no APK

Não é necessário adicionar uma chave ou URL ao APK para o caminho gratuito. Ao abrir o Mod IA com Internet, a aplicação verifica a disponibilidade do modelo gratuito e tenta usá-lo. Se falhar, mantém as conversas e a memória locais, e informa que o serviço online não está acessível.

A pesquisa gratuita é limitada: o jogo consulta respostas rápidas da API pública DuckDuckGo através do servidor, quando esse servidor está configurado, e mostra fontes ou uma ligação para abrir os resultados. Sem o servidor de jogo, a IA gratuita pode responder a partir do seu conhecimento, mas não deve afirmar que verificou factos atuais. A pesquisa gratuita integrada usa respostas rápidas DuckDuckGo; os resultados são limitados. O Google Gemini gratuito neste projeto não ativa Google Search grounding por omissão.

## Servidor Google Gemini opcional

1. Hospede o serviço Express deste repositório num serviço HTTPS ativo. Comandos típicos: build `npm install --legacy-peer-deps && npm run build`; arranque `npm start`.
2. Configure **apenas no ambiente do servidor**:
   - `GEMINI_API_KEY`: chave criada gratuitamente no [Google AI Studio](https://aistudio.google.com/api-keys). Nunca a inclua no APK, no frontend ou no repositório.
   - `GEMINI_CHAT_MODEL`: por omissão `gemini-3.8-flash`, que tem quota gratuita sujeita aos limites do Google.
   - `GEMINI_ENABLE_GOOGLE_SEARCH`: deixa `false` no nível gratuito. O Google Search grounding pode ter regras/custos separados; a pesquisa integrada gratuita usa respostas rápidas DuckDuckGo.
   - `ASSISTANT_ALLOWED_ORIGINS`: inclua `https://appassets.androidplatform.net` para o APK Android e a origem HTTPS do jogo, caso sejam diferentes.
3. Confirme que `GET https://SEU-SERVIDOR/api/assistant/status` responde com `configured: true`. A resposta não revela a chave.
4. Se quiser que o APK prefira este servidor, configure a variável GitHub `GAME_AI_API_URL` com a origem pública HTTPS (sem `/api`) e gere outro APK. Os workflows passam-na ao build como `VITE_GAME_AI_API_URL`.

Na versão Web servida pelo Express, o servidor usa o mesmo domínio. No Android, o Mod IA usa a alternativa gratuita automaticamente se o servidor Gemini não estiver configurado ou não responder.

## Segurança, privacidade e limites

- Nenhuma chave Gemini ou outra credencial é incluída no cliente ou no APK.
- O endpoint do jogo limita pedidos por IP; a pesquisa DuckDuckGo é limitada e os resultados ficam em cache por cinco minutos. A pré-visualização dos mini-jogos corre num iframe isolado, sem rede e sem acesso à janela do jogo.
- O fornecedor gratuito escolhido recebe as mensagens enviadas à IA e pode aplicar limites ou indisponibilidades. No nível gratuito do Google, os termos podem permitir o uso dos pedidos para melhorar produtos. A pesquisa rápida também pode não ter resposta para certos temas.
- Sem Internet ou se ambos os serviços online falharem, o modo local continua disponível com conversas engraçadas e memória local.
