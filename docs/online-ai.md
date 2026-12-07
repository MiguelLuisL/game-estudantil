# IA online no Mod IA

O Mod IA tem agora dois caminhos para responder online:

1. **Gratuito, sem chave:** usa o modelo anónimo `openai-fast` do serviço Pollinations para perguntas, código e criação de conteúdo. A disponibilidade e o limite de pedidos dependem do fornecedor; não existe garantia de serviço. As mensagens enviadas por este caminho saem do dispositivo e são processadas por esse fornecedor — não escrevas dados pessoais ou confidenciais.
2. **Google Gemini opcional no servidor:** a API Gemini pode gerar respostas e mini-jogos HTML5, que são pré-visualizados num iframe isolado dentro do Mod IA. A chave fica apenas no servidor. Para servir utilizadores na UE/EEE, o Google exige Paid Services para clientes de API; por isso, a integração Gemini fica bloqueada até a configuração confirmar explicitamente um projeto pago.

## Utilização imediata no APK

Não é necessário adicionar uma chave ou URL ao APK para o caminho gratuito. Ao abrir o Mod IA com Internet, a aplicação verifica a disponibilidade do fornecedor gratuito sem chave (Pollinations) e tenta usá-lo. Se falhar, mantém as conversas e a memória locais, e informa que o serviço online não está acessível.

A pesquisa gratuita é limitada: o jogo consulta respostas rápidas da API pública DuckDuckGo através do servidor, quando esse servidor está configurado, e mostra fontes ou uma ligação para abrir os resultados. Sem o servidor de jogo, a IA gratuita pode responder a partir do seu conhecimento, mas não deve afirmar que verificou factos atuais. A pesquisa gratuita integrada usa respostas rápidas DuckDuckGo; os resultados são limitados. A integração Gemini não é ativada por uma chave gratuita no EEE; o projeto usa o fornecedor sem chave até existir uma configuração de Paid Services.

## Servidor Google Gemini opcional

1. Hospede o serviço Express deste repositório num serviço HTTPS ativo. Comandos típicos: build `npm install --legacy-peer-deps && npm run build`; arranque `npm start`.
2. Configure **apenas no ambiente do servidor**:
   - `GEMINI_API_KEY`: chave da API. Nunca a inclua no APK, no frontend ou no repositório.
   - `GEMINI_API_PAID_TIER_CONFIRMED=true`: só depois de associar o projeto a Paid Services e confirmar que aceita os custos de utilização. A aplicação não consegue confirmar automaticamente o estado de faturação. No EEE, os termos do Google exigem Paid Services para disponibilizar clientes API a utilizadores.
   - `GEMINI_CHAT_MODEL`: por omissão `gemini-3.8-flash`; em Paid Services, as chamadas são cobradas segundo o preço e os limites atuais.
   - `GEMINI_ENABLE_GOOGLE_SEARCH`: deixa `false` por omissão; grounding pode gerar custos adicionais. A pesquisa alternativa usa respostas rápidas DuckDuckGo.
   - `ASSISTANT_ALLOWED_ORIGINS`: inclua `https://appassets.androidplatform.net` para o APK Android e a origem HTTPS do jogo, caso sejam diferentes.
3. Confirme que `GET https://SEU-SERVIDOR/api/assistant/status` responde com `configured: true`. A resposta não revela a chave.
4. Se quiser que o APK prefira este servidor, configure a variável GitHub `GAME_AI_API_URL` com a origem pública HTTPS (sem `/api`) e gere outro APK. Os workflows passam-na ao build como `VITE_GAME_AI_API_URL`.

Na versão Web servida pelo Express, o servidor usa o mesmo domínio. No Android, o Mod IA usa a alternativa gratuita automaticamente se o servidor Gemini não estiver configurado ou não responder.

## Segurança, privacidade e limites

- Nenhuma chave Gemini ou outra credencial é incluída no cliente ou no APK.
- O endpoint do jogo limita pedidos por IP; a pesquisa DuckDuckGo é limitada e os resultados ficam em cache por cinco minutos. A pré-visualização dos mini-jogos corre num iframe isolado, sem rede e sem acesso à janela do jogo.
- O fornecedor gratuito escolhido recebe as mensagens enviadas à IA e pode aplicar limites ou indisponibilidades. Os termos do Google para utilizadores do EEE exigem Paid Services quando a API é disponibilizada num cliente. A pesquisa rápida também pode não ter resposta para certos temas.
- Sem Internet ou se ambos os serviços online falharem, o modo local continua disponível com conversas engraçadas e memória local.
