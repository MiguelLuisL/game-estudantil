# IA online no Mod IA

O Mod IA tem dois fornecedores online e um servidor Express funcional:

1. **OVHcloud AI Endpoints gratuito:** usa o modelo `gpt-oss-20b` para perguntas, código, criação de conteúdo e mini-jogos HTML5 (com pré-visualização isolada). O servidor deste repositório encaminha os pedidos para a OVHcloud sem exigir chave. Na Web, o cliente tenta primeiro o endpoint do próprio servidor, evitando CORS; em APK, usa o servidor se `VITE_GAME_AI_API_URL` estiver configurado e mantém a ligação Android nativa como fallback. O acesso anónimo tem limite publicado de 2 pedidos por minuto, por IP e por modelo. No proxy, o limite é aplicado globalmente ao IP do servidor, portanto todos os utilizadores desse servidor partilham essa quota. Não envies dados pessoais ou confidenciais. A OVHcloud publica o limite e a informação de privacidade ([limites](https://help.ovhcloud.com/csm/en-public-cloud-ai-endpoints-getting-started?id=kb_article_view&sysparm_article=KB0065403), [privacidade e capacidades](https://help.ovhcloud.com/csm/en-public-cloud-ai-endpoints-capabilities?id=kb_article_view&sysparm_article=KB0065421)).
2. **Google Gemini opcional no servidor:** alternativa de conversação paga, somente depois de configurar uma chave no servidor e confirmar Paid Services. A chave nunca vai para o cliente. A geração de jogos fica no fornecedor gratuito OVHcloud e não faz fallback para Gemini.

## Utilização imediata no APK

Não é necessária uma chave para o caminho gratuito. O Mod IA verifica a Internet e a disponibilidade real do fornecedor; quando a ligação cai, muda para modo offline e volta a verificar ao reconectar. No APK sem URL de servidor, os pedidos vão pela ponte nativa Android para evitar bloqueios CORS do WebView. Se o fornecedor falhar, o estado da Internet mantém-se separado do estado da IA e o serviço é reavaliado.

A pesquisa gratuita é limitada: o jogo consulta respostas rápidas da API pública DuckDuckGo através do servidor, quando esse servidor está configurado, e mostra fontes ou uma ligação para abrir os resultados. Sem o servidor de jogo, a IA gratuita pode responder a partir do seu conhecimento, mas não deve afirmar que verificou factos atuais. A pesquisa gratuita integrada usa respostas rápidas DuckDuckGo; os resultados são limitados. A integração Gemini não é ativada por uma chave gratuita no EEE; o projeto usa o fornecedor sem chave até existir uma configuração de Paid Services. A geração de jogos usa sempre o modelo gratuito sem chave e nunca envia pedidos de jogos para Gemini, para evitar custos inesperados.

## Servidor de IA online

1. Hospede o serviço Express deste repositório num serviço HTTPS ativo. O servidor OVHcloud gratuito fica ativo por omissão, sem chave. Comandos típicos: build `npm install --legacy-peer-deps && npm run build`; arranque `npm start`.
2. Configure **apenas no ambiente do servidor**:
   - `OVHCLOUD_AI_ENABLED=true`: ativa o serviço online gratuito; é o valor predefinido.
   - `OVHCLOUD_AI_REQUESTS_PER_MINUTE=2`: limite global local, máximo 2/minuto por servidor para respeitar a quota anónima publicada.
   - `GEMINI_API_KEY`: opcional, para alternativa paga de conversação. Nunca a inclua no APK, no frontend ou no repositório.
   - `GEMINI_API_PAID_TIER_CONFIRMED=true`: só depois de associar o projeto a Paid Services e confirmar que aceita os custos de utilização. A aplicação não consegue confirmar automaticamente o estado de faturação. No EEE, os termos do Google exigem Paid Services para disponibilizar clientes API a utilizadores.
   - `GEMINI_CHAT_MODEL`: por omissão `gemini-3.8-flash`; em Paid Services, as chamadas são cobradas segundo o preço e os limites atuais.
   - `GEMINI_ENABLE_GOOGLE_SEARCH`: deixa `false` por omissão; grounding pode gerar custos adicionais. A pesquisa alternativa usa respostas rápidas DuckDuckGo.
   - `ASSISTANT_ALLOWED_ORIGINS`: inclua `https://appassets.androidplatform.net` para o APK Android e a origem HTTPS do jogo, caso sejam diferentes.
3. Confirme que `GET https://SEU-SERVIDOR/api/assistant/status` responde com `configured: true` e `freeAvailable: true` quando a OVHcloud está alcançável. A resposta não revela chaves.
4. Para que o APK use o servidor, configure a variável GitHub `GAME_AI_API_URL` com a origem pública HTTPS (sem `/api`) e gere outro APK. Os workflows passam-na ao build como `VITE_GAME_AI_API_URL`. Sem URL configurado, o APK continua a usar o acesso nativo direto à OVHcloud.

Na versão Web servida pelo Express, a app usa automaticamente as rotas do mesmo domínio. O servidor tenta primeiro OVHcloud; se esse serviço falhar e Gemini estiver explicitamente configurado com Paid Services, pode usar Gemini para conversa. A geração de jogos nunca usa Gemini.

## Acesso ao Arena.ai

O Mod IA inclui um botão para abrir `https://arena.ai/chat` fora da app — no navegador do dispositivo — sem iframe nem chave de API. Não incorporamos o site porque os Termos oficiais do Arena proíbem framing/iframes ([Termos de Uso](https://help.arena.ai/articles/5629909088-terms-of-use)). Antes do botão, a app avisa que os prompts podem ser partilhados com fornecedores de IA e para investigação; evita enviar dados pessoais ou confidenciais.

## Segurança, privacidade e limites

- Nenhuma chave Gemini ou outra credencial é incluída no cliente ou no APK.
- O endpoint do jogo limita pedidos por IP; a pesquisa DuckDuckGo é limitada e os resultados ficam em cache por cinco minutos. A pré-visualização dos mini-jogos corre num iframe isolado, sem rede e sem acesso à janela do jogo.
- A OVHcloud recebe as mensagens enviadas à IA; a documentação indica alojamento na UE e que os dados não são armazenados nem partilhados durante ou após a utilização. O acesso anónimo está limitado a 2 pedidos por minuto, por IP e modelo, e pode ficar indisponível. Os termos do Google para utilizadores do EEE exigem Paid Services quando a API é disponibilizada num cliente. A pesquisa rápida também pode não ter resposta para certos temas.
- Sem Internet ou se ambos os serviços online falharem, o modo local continua disponível com conversas engraçadas e memória local.
