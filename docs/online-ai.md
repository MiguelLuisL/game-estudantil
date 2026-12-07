# IA online no Mod IA

O Mod IA tem agora dois caminhos para responder online:

1. **Gratuito, sem chave:** usa o modelo `gpt-oss-20b` anónimo da OVHcloud AI Endpoints para perguntas, código, criação de conteúdo e geração de mini-jogos HTML5 (com pré-visualização isolada no Mod IA). A geração de jogos funciona sem chave no APK. O acesso anónimo tem limite de 2 pedidos por minuto, por IP e por modelo; pode ficar temporariamente indisponível. As mensagens enviadas por este caminho saem do dispositivo e são processadas por esse fornecedor — não escrevas dados pessoais ou confidenciais. A OVHcloud publica o limite anónimo de 2 pedidos por minuto/IP/modelo e indica que os dados não são armazenados nem partilhados durante ou após o uso ([limites](https://help.ovhcloud.com/csm/en-public-cloud-ai-endpoints-getting-started?id=kb_article_view&sysparm_article=KB0065403), [privacidade e capacidades](https://help.ovhcloud.com/csm/en-public-cloud-ai-endpoints-capabilities?id=kb_article_view&sysparm_article=KB0065421)).
2. **Google Gemini opcional no servidor:** pode servir como alternativa paga para conversas. A chave fica apenas no servidor. Para servir utilizadores na UE/EEE, o Google exige Paid Services para clientes de API; por isso, a integração Gemini fica bloqueada até a configuração confirmar explicitamente um projeto pago. A geração de jogos no Mod IA usa sempre a alternativa gratuita OVHcloud e nunca envia esses pedidos para Gemini.

## Utilização imediata no APK

Não é necessário adicionar uma chave ou URL ao APK para o caminho gratuito. O Mod IA verifica a Internet validada no Android e faz uma verificação leve ao mesmo host da OVHcloud (sem descarregar o catálogo inteiro); quando a ligação cai, muda para modo offline e volta a verificar ao reconectar. Ao enviar, tenta a API anónima. Se o fornecedor não responder, mantém as conversas e a memória locais e mostra o estado indisponível.

A pesquisa gratuita é limitada: o jogo consulta respostas rápidas da API pública DuckDuckGo através do servidor, quando esse servidor está configurado, e mostra fontes ou uma ligação para abrir os resultados. Sem o servidor de jogo, a IA gratuita pode responder a partir do seu conhecimento, mas não deve afirmar que verificou factos atuais. A pesquisa gratuita integrada usa respostas rápidas DuckDuckGo; os resultados são limitados. A integração Gemini não é ativada por uma chave gratuita no EEE; o projeto usa o fornecedor sem chave até existir uma configuração de Paid Services. A geração de jogos usa sempre o modelo gratuito sem chave e nunca envia pedidos de jogos para Gemini, para evitar custos inesperados.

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

Na versão Web servida pelo Express, o servidor usa o mesmo domínio. O Mod IA tenta primeiro o modelo gratuito sem chave. O Gemini é usado apenas como alternativa de conversa; a geração de jogos não recorre ao Gemini, mesmo quando o servidor está configurado.

## Acesso ao Arena.ai

O Mod IA inclui um botão para abrir `https://arena.ai/chat` fora da app — no navegador do dispositivo — sem iframe nem chave de API. Não incorporamos o site porque os Termos oficiais do Arena proíbem framing/iframes ([Termos de Uso](https://help.arena.ai/articles/5629909088-terms-of-use)). Antes do botão, a app avisa que os prompts podem ser partilhados com fornecedores de IA e para investigação; evita enviar dados pessoais ou confidenciais.

## Segurança, privacidade e limites

- Nenhuma chave Gemini ou outra credencial é incluída no cliente ou no APK.
- O endpoint do jogo limita pedidos por IP; a pesquisa DuckDuckGo é limitada e os resultados ficam em cache por cinco minutos. A pré-visualização dos mini-jogos corre num iframe isolado, sem rede e sem acesso à janela do jogo.
- A OVHcloud recebe as mensagens enviadas à IA; a documentação indica alojamento na UE e que os dados não são armazenados nem partilhados durante ou após a utilização. O acesso anónimo está limitado a 2 pedidos por minuto, por IP e modelo, e pode ficar indisponível. Os termos do Google para utilizadores do EEE exigem Paid Services quando a API é disponibilizada num cliente. A pesquisa rápida também pode não ter resposta para certos temas.
- Sem Internet ou se ambos os serviços online falharem, o modo local continua disponível com conversas engraçadas e memória local.
