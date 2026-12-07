import React, { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bot, ExternalLink, Globe2, LoaderCircle, MessageCircle, Send, Wifi, WifiOff } from 'lucide-react';
import { Language } from '../types/game';
import { askFreeOnlineAI, isFreeOnlineAIReachable, searchFreeWeb } from '../utils/freeOnlineAI';

interface GameAIModProps {
  language: Language;
  onBack: () => void;
  onSecretTetris: () => void;
}

type ChatMessage = { role: 'user' | 'assistant'; text: string; sources?: { title: string; uri: string }[]; gameMode?: boolean };
type AgentServiceProblem = 'api-key' | 'paid-tier' | 'unavailable' | null;
type AgentProvider = 'server' | 'server-free' | 'free' | null;

const COPY: Record<Language, {
  title: string; subtitle: string; online: string; offline: string; checking: string;
  networkOnline: string; networkOffline: string; serviceUnavailable: string; serviceUnavailableNote: string;
  apiKeyMissing: string; paidTierRequired: string;
  placeholder: string; send: string; back: string; intro: string; offlineNote: string;
  freeOnline: string; freePrivacy: string;
  chatMode: string; gameMode: string; gameModeHint: string; gamePlaceholder: string;
  previewGame: string; hidePreview: string; copyHtml: string; codeCopied: string; copyFailed: string;
  unavailable: string; gameOffline: string; arenaOpen: string; arenaNotice: string; remember: string; remembered: string; secret: string;
}> = {
  'pt-PT': {
    title: 'Mod IA do Jogo', subtitle: 'A tua companheira digital — curiosa, útil e ligeiramente suspeita.',
    online: 'Google Gemini pronta', offline: 'Modo local · sem Internet', checking: 'A verificar ligação…', networkOnline: 'Internet ligada', networkOffline: 'Sem Internet', serviceUnavailable: 'IA online indisponível', serviceUnavailableNote: 'A Internet está ligada, mas nenhum serviço de IA online respondeu. Continuarei em modo local até ficar disponível.', apiKeyMissing: 'O servidor está online, mas falta configurar a chave Gemini nele.', paidTierRequired: 'A API Google para utilizadores do EEE requer um projeto com faturação ativa; a chave tem de ficar só no servidor.',
    placeholder: 'Pergunta algo, pede código ou uma ideia…', send: 'Enviar', back: 'Voltar',
    intro: 'Olá! Posso ajudar com perguntas, código, pesquisa na Web e ideias. Sem ligação, continuo por aqui com memória local e algumas piadas duvidosas. Escreve “lembra:” para me ensinares algo.',
    offlineNote: 'Offline: conversas e factos que me ensinares ficam guardados neste dispositivo. A pesquisa Web e as respostas avançadas só funcionam online.',
    freeOnline: 'IA grátis OVHcloud · jogos, código e conversa', freePrivacy: 'Modelo GPT-OSS alojado na UE. Sem chave; anónimo, limitado a 2 pedidos/minuto por IP e modelo. Evita dados pessoais.',
    chatMode: 'Conversar', gameMode: 'Gerar jogo', gameModeHint: 'Descreve a ideia. A IA grátis online cria um mini-jogo HTML jogável e isolado.', gameOffline: 'Para gerar um jogo é necessária Internet e o serviço gratuito OVHcloud. Está limitado a 2 pedidos por minuto; tenta novamente daqui a pouco.', gamePlaceholder: 'Descreve o jogo que queres criar…', previewGame: 'Pré-visualizar jogo', hidePreview: 'Fechar pré-visualização', copyHtml: 'Copiar HTML', codeCopied: 'HTML copiado.', copyFailed: 'Não foi possível copiar o HTML.',
    unavailable: 'Não consegui chegar à IA online. Vou responder em modo local por agora.',
 arenaOpen: 'Abrir Arena.ai', arenaNotice: 'O Arena.ai abre fora do jogo: os termos não permitem incorporá-lo numa iframe. Os prompts podem ser partilhados com fornecedores de IA e para investigação; não envies dados pessoais ou confidenciais.',
        remember: 'Não tenho nenhuma memória guardada ainda. Diz “lembra: …” para me ensinares uma coisa.',
    remembered: 'Anotado na minha memória local. O meu cérebro cabe num telemóvel, mas está a esforçar-se.',
    secret: '1984? Esse número abriu uma porta escondida. Preparado para uma partida de Tetris contra mim?',
  },
  'pt-BR': {
    title: 'Mod IA do Jogo', subtitle: 'Sua companheira digital — curiosa, útil e um pouquinho suspeita.',
    online: 'Google Gemini ativo', offline: 'Modo local · sem Internet', checking: 'Verificando conexão…', networkOnline: 'Internet conectada', networkOffline: 'Sem Internet', serviceUnavailable: 'IA online indisponível', serviceUnavailableNote: 'A Internet está conectada, mas nenhum serviço de IA online respondeu. Continuarei no modo local até ficar disponível.', apiKeyMissing: 'O servidor está online, mas falta configurar a chave Gemini nele.', paidTierRequired: 'A API do Google para usuários do EEE exige um projeto pago; a chave deve ficar somente no servidor.',
    placeholder: 'Pergunte algo, peça código ou uma ideia…', send: 'Enviar', back: 'Voltar',
    intro: 'Oi! Posso ajudar com perguntas, código, pesquisa na web e ideias. Sem conexão, continuo por aqui com memória local e algumas piadas duvidosas. Escreva “lembra:” para me ensinar algo.',
    offlineNote: 'Offline: conversas e fatos que você me ensinar ficam salvos neste dispositivo. Pesquisa na web e respostas avançadas só funcionam online.',
    freeOnline: 'IA grátis OVHcloud · jogos, código e conversa', freePrivacy: 'Modelo GPT-OSS hospedado na UE. Sem chave; anônimo, limitado a 2 pedidos/minuto por IP e modelo. Evite dados pessoais.',
    chatMode: 'Conversar', gameMode: 'Gerar jogo', gameModeHint: 'Descreva a ideia. A IA grátis online cria um minijogo HTML jogável e isolado.', gameOffline: 'Para gerar um jogo é necessária Internet e o serviço gratuito OVHcloud. Está limitado a 2 pedidos por minuto; tente novamente daqui a pouco.', gamePlaceholder: 'Descreva o jogo que quer criar…', previewGame: 'Pré-visualizar jogo', hidePreview: 'Fechar pré-visualização', copyHtml: 'Copiar HTML', codeCopied: 'HTML copiado.', copyFailed: 'Não foi possível copiar o HTML.',
    unavailable: 'Não consegui acessar a IA online. Vou responder localmente por enquanto.',
 arenaOpen: 'Abrir Arena.ai', arenaNotice: 'O Arena.ai abre fora do jogo: os termos não permitem incorporá-lo em um iframe. Os prompts podem ser compartilhados com provedores de IA e para pesquisa; não envie dados pessoais ou confidenciais.',
        remember: 'Ainda não guardei nenhuma memória. Diga “lembra: …” para me ensinar algo.',
    remembered: 'Anotado na minha memória local. Meu cérebro cabe num celular, mas está se esforçando.',
    secret: '1984? Esse número abriu uma passagem secreta. Preparado para jogar Tetris contra mim?',
  },
  es: {
    title: 'Mod IA del Juego', subtitle: 'Tu compañera digital: curiosa, útil y un poco sospechosa.',
    online: 'Google Gemini lista', offline: 'Modo local · sin Internet', checking: 'Comprobando conexión…', networkOnline: 'Internet conectada', networkOffline: 'Sin Internet', serviceUnavailable: 'IA en línea no disponible', serviceUnavailableNote: 'Internet está conectada, pero ningún servicio de IA respondió. Seguiré en modo local hasta que vuelva a estar disponible.', apiKeyMissing: 'El servidor está disponible, pero falta configurar la clave Gemini.', paidTierRequired: 'La API de Google para usuarios del EEE requiere un proyecto de pago; la clave debe permanecer solo en el servidor.',
    placeholder: 'Pregunta algo, pide código o una idea…', send: 'Enviar', back: 'Volver',
    intro: '¡Hola! Puedo ayudar con preguntas, código, búsquedas web e ideas. Sin conexión, sigo aquí con memoria local y chistes dudosos. Escribe «recuerda:» para enseñarme algo.',
    offlineNote: 'Sin conexión: las conversaciones y los datos que me enseñes se guardan en este dispositivo. La búsqueda web y las respuestas avanzadas requieren conexión.',
    freeOnline: 'IA gratuita de OVHcloud · juegos, código y chat', freePrivacy: 'Modelo GPT-OSS alojado en la UE. Sin clave; anónimo, limitado a 2 solicitudes/minuto por IP y modelo. No compartas datos personales.',
    chatMode: 'Conversar', gameMode: 'Crear juego', gameModeHint: 'Describe la idea. La IA gratuita en línea crea un minijuego HTML jugable y aislado.', gameOffline: 'Para crear un juego se necesita Internet y el servicio gratuito de OVHcloud. Está limitado a 2 solicitudes por minuto; inténtalo más tarde.', gamePlaceholder: 'Describe el juego que quieres crear…', previewGame: 'Vista previa del juego', hidePreview: 'Cerrar vista previa', copyHtml: 'Copiar HTML', codeCopied: 'HTML copiado.', copyFailed: 'No se pudo copiar el HTML.',
    unavailable: 'No pude conectar con la IA en línea. Responderé localmente por ahora.',
 arenaOpen: 'Abrir Arena.ai', arenaNotice: 'Arena.ai se abre fuera del juego: sus términos no permiten incrustarlo en un iframe. Los mensajes pueden compartirse con proveedores de IA y para investigación; no envíes datos personales ni confidenciales.',
        remember: 'Aún no guardé recuerdos. Escribe «recuerda: …» para enseñarme algo.',
    remembered: 'Anotado en mi memoria local. Mi cerebro cabe en un móvil, pero hace lo que puede.',
    secret: '¿1984? Ese número abrió una puerta oculta. ¿Listo para jugar Tetris contra mí?',
  },
  fr: {
    title: 'Mod IA du Jeu', subtitle: 'Ta compagne numérique : curieuse, utile et légèrement suspecte.',
    online: 'Google Gemini prêt', offline: 'Mode local · sans Internet', checking: 'Vérification de la connexion…', networkOnline: 'Internet connecté', networkOffline: 'Pas d’Internet', serviceUnavailable: 'IA en ligne indisponible', serviceUnavailableNote: 'Internet est connecté, mais aucun service IA en ligne ne répond. Je reste en mode local jusqu’à son retour.', apiKeyMissing: 'Le serveur est en ligne, mais sa clé Gemini n’est pas configurée.', paidTierRequired: 'L’API Google pour les utilisateurs de l’EEE exige un projet payant ; la clé doit rester uniquement sur le serveur.',
    placeholder: 'Pose une question, demande du code ou une idée…', send: 'Envoyer', back: 'Retour',
    intro: 'Salut ! Je peux aider avec des questions, du code, des recherches Web et des idées. Hors ligne, je reste là avec ma mémoire locale et des blagues discutables. Écris « retiens : » pour m’apprendre quelque chose.',
    offlineNote: 'Hors ligne : les conversations et les faits appris restent sur cet appareil. La recherche Web et les réponses avancées nécessitent une connexion.',
    freeOnline: 'IA gratuite OVHcloud · jeux, code et chat', freePrivacy: 'Modèle GPT-OSS hébergé dans l’UE. Sans clé ; anonyme, limité à 2 requêtes/minute par IP et modèle. Ne partage pas de données personnelles.',
    chatMode: 'Discuter', gameMode: 'Créer un jeu', gameModeHint: 'Décris ton idée. L’IA gratuite en ligne crée un mini-jeu HTML jouable et isolé.', gameOffline: 'La création de jeux nécessite Internet et le service gratuit OVHcloud. Limite de 2 requêtes par minute ; réessaie dans un instant.', gamePlaceholder: 'Décris le jeu que tu veux créer…', previewGame: 'Prévisualiser le jeu', hidePreview: 'Fermer l’aperçu', copyHtml: 'Copier le HTML', codeCopied: 'HTML copié.', copyFailed: 'Impossible de copier le HTML.',
    unavailable: 'Impossible de joindre l’IA en ligne. Je réponds localement pour le moment.',
 arenaOpen: 'Ouvrir Arena.ai', arenaNotice: 'Arena.ai s’ouvre hors du jeu : ses conditions interdisent l’intégration dans une iframe. Les prompts peuvent être partagés avec des fournisseurs d’IA et à des fins de recherche ; n’envoie pas de données personnelles ou confidentielles.',
        remember: 'Je n’ai encore rien mémorisé. Écris « retiens : … » pour m’apprendre quelque chose.',
    remembered: 'Noté dans ma mémoire locale. Mon cerveau tient dans un téléphone, mais il fait de son mieux.',
    secret: '1984 ? Ce nombre vient d’ouvrir un passage secret. Prêt à jouer à Tetris contre moi ?',
  },
  en: {
    title: 'Game AI Mod', subtitle: 'Your digital sidekick: curious, helpful, and slightly suspicious.',
    online: 'Google Gemini ready', offline: 'Local mode · no Internet', checking: 'Checking connection…', networkOnline: 'Internet connected', networkOffline: 'No Internet', serviceUnavailable: 'Online AI unavailable', serviceUnavailableNote: 'Internet is connected, but no online AI service responded. I will stay in local mode until one is available.', apiKeyMissing: 'The server is reachable, but its Gemini API key is not configured.', paidTierRequired: 'Google API clients for EEA users require a paid project; keep the key on the server only.',
    placeholder: 'Ask a question, request code, or brainstorm…', send: 'Send', back: 'Back',
    intro: 'Hi! I can help with questions, code, web research, and ideas. Offline, I’m still here with local memory and questionable jokes. Type “remember:” to teach me something.',
    offlineNote: 'Offline: chats and facts you teach me stay on this device. Web search and advanced answers need a connection.',
    freeOnline: 'Free OVHcloud AI · games, code, and chat', freePrivacy: 'GPT-OSS model hosted in the EU. No key; anonymous access is limited to 2 requests/minute per IP and model. Avoid personal data.',
    chatMode: 'Chat', gameMode: 'Generate game', gameModeHint: 'Describe your idea. Free online AI creates a playable, isolated HTML mini-game.', gameOffline: 'Game generation needs an internet connection and the free OVHcloud service. It is limited to 2 requests per minute; try again shortly.', gamePlaceholder: 'Describe the game you want to create…', previewGame: 'Preview game', hidePreview: 'Close preview', copyHtml: 'Copy HTML', codeCopied: 'HTML copied.', copyFailed: 'Could not copy the HTML.',
    unavailable: 'I could not reach the online AI. I will answer locally for now.',
 arenaOpen: 'Open Arena.ai', arenaNotice: 'Arena.ai opens outside the game: its terms prohibit embedding it in an iframe. Prompts may be shared with AI providers and for research; do not send personal or confidential data.',
        remember: 'I have no saved memories yet. Type “remember: …” to teach me something.',
    remembered: 'Saved to my local memory. My brain fits in a phone, but it is doing its best.',
    secret: '1984? That number opened a hidden passage. Ready to play Tetris against me?',
  },
  it: {
    title: 'Mod IA del Gioco', subtitle: 'La tua compagna digitale: curiosa, utile e un po’ sospetta.',
    online: 'Google Gemini pronta', offline: 'Modalità locale · senza Internet', checking: 'Verifica della connessione…', networkOnline: 'Internet connesso', networkOffline: 'Nessun Internet', serviceUnavailable: 'IA online non disponibile', serviceUnavailableNote: 'Internet è connesso, ma nessun servizio IA online ha risposto. Resto in modalità locale finché non sarà disponibile.', apiKeyMissing: 'Il server è raggiungibile, ma non è configurata la chiave API Gemini.', paidTierRequired: 'L’API Google per utenti del SEE richiede un progetto a pagamento; la chiave deve restare solo sul server.',
    placeholder: 'Fai una domanda, chiedi codice o un’idea…', send: 'Invia', back: 'Indietro',
    intro: 'Ciao! Posso aiutarti con domande, codice, ricerche Web e idee. Offline resto qui con memoria locale e battute discutibili. Scrivi «ricorda:» per insegnarmi qualcosa.',
    offlineNote: 'Offline: chat e informazioni che mi insegni restano su questo dispositivo. Ricerca Web e risposte avanzate richiedono una connessione.',
    freeOnline: 'IA gratuita OVHcloud · giochi, codice e chat', freePrivacy: 'Modello GPT-OSS ospitato nell’UE. Senza chiave; anonimo, limite di 2 richieste/minuto per IP e modello. Non condividere dati personali.',
    chatMode: 'Chat', gameMode: 'Crea gioco', gameModeHint: 'Descrivi l’idea. L’IA gratuita online crea un minigioco HTML giocabile e isolato.', gameOffline: 'Per generare un gioco servono Internet e il servizio gratuito OVHcloud. Limite di 2 richieste al minuto; riprova tra poco.', gamePlaceholder: 'Descrivi il gioco che vuoi creare…', previewGame: 'Anteprima gioco', hidePreview: 'Chiudi anteprima', copyHtml: 'Copia HTML', codeCopied: 'HTML copiato.', copyFailed: 'Impossibile copiare l’HTML.',
    unavailable: 'Non riesco a raggiungere l’IA online. Per ora risponderò localmente.',
 arenaOpen: 'Apri Arena.ai', arenaNotice: 'Arena.ai si apre fuori dal gioco: i suoi termini vietano l’incorporamento in un iframe. I prompt possono essere condivisi con fornitori di IA e per la ricerca; non inviare dati personali o riservati.',
        remember: 'Non ho ancora ricordi salvati. Scrivi «ricorda: …» per insegnarmi qualcosa.',
    remembered: 'Salvato nella memoria locale. Il mio cervello sta in un telefono, ma ce la mette tutta.',
    secret: '1984? Quel numero ha aperto un passaggio segreto. Pronto a giocare a Tetris contro di me?',
  },
  'zh-CN': {
    title: '游戏 AI 模组', subtitle: '你的数字伙伴：好奇、乐于助人，还有一点可疑。',
    online: 'Google Gemini 已就绪', offline: '本地模式 · 无互联网', checking: '正在检查连接…', networkOnline: '互联网已连接', networkOffline: '无互联网连接', serviceUnavailable: '在线 AI 不可用', serviceUnavailableNote: '互联网已连接，但没有在线 AI 服务响应。服务恢复前将继续使用本地模式。', apiKeyMissing: '服务器已连接，但尚未配置 Gemini API 密钥。', paidTierRequired: '面向欧洲经济区用户的 Google API 客户端必须使用付费项目；密钥只能保存在服务器上。',
    placeholder: '提问、请求代码或一起构思…', send: '发送', back: '返回',
    intro: '你好！我可以回答问题、协助编写代码、搜索网页和构思创意。离线时我也会用本地记忆陪你聊天，偶尔讲些冷笑话。输入“记住：”来教我新东西。',
    offlineNote: '离线时，你教我的内容和对话会保存在此设备上。网页搜索和高级回答需要联网。',
    freeOnline: 'OVHcloud 免费 AI · 游戏、代码和聊天', freePrivacy: 'GPT-OSS 模型托管于欧盟。无需密钥；匿名访问限制为每个 IP 和模型每分钟 2 次请求。请勿提交个人数据。',
    chatMode: '聊天', gameMode: '生成游戏', gameModeHint: '描述你的创意。免费在线 AI 会创建可玩的隔离 HTML 小游戏。', gameOffline: '生成游戏需要联网并使用免费的 OVHcloud 服务。每分钟限 2 次请求，请稍后重试。', gamePlaceholder: '描述你想创建的游戏…', previewGame: '预览游戏', hidePreview: '关闭预览', copyHtml: '复制 HTML', codeCopied: 'HTML 已复制。', copyFailed: '无法复制 HTML。',
    unavailable: '暂时无法连接在线 AI，我先用本地模式回答。',
 arenaOpen: '打开 Arena.ai', arenaNotice: 'Arena.ai 将在游戏外打开：其条款禁止通过 iframe 嵌入。提示内容可能会与 AI 提供商及研究项目共享；请勿提交个人或机密信息。',
        remember: '还没有保存的记忆。输入“记住：…”来教我新东西。',
    remembered: '已记入本地记忆。我的大脑装在手机里，不过还在努力。',
    secret: '1984？这个数字打开了一条隐藏通道。准备好和我来一场俄罗斯方块对战了吗？',
  },
};

const STORAGE_KEY = 'maldicao_game_ai_chat_v1';
const MEMORY_KEY = 'maldicao_game_ai_memory_v1';
const AI_API_BASE_RAW = (import.meta.env.VITE_GAME_AI_API_URL || '').trim();
const AI_API_BASE = AI_API_BASE_RAW.endsWith('/') ? AI_API_BASE_RAW.slice(0, -1) : AI_API_BASE_RAW;
const aiApiUrl = (path: string) => `${AI_API_BASE}${path}`;
const INITIAL_MESSAGES: ChatMessage[] = [{ role: 'assistant', text: '' }];

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage can be disabled or full. */ }
}

function offlineReply(prompt: string, memories: string[], copy: (typeof COPY)[Language]): { text: string; memory?: string } {
  const normalized = prompt.trim();
  const rememberMatch = normalized.match(/^(?:lembra|lembre-se|remember|recuerda|retiens|ricorda|记住)\s*:?\s*(.+)$/i);
  if (rememberMatch?.[1]) return { text: copy.remembered, memory: rememberMatch[1].slice(0, 240) };
  if (/o que (?:sabes|lembras)|what do you remember|qué recuerdas|que sais-tu|cosa ricordi|你记得/i.test(normalized)) {
    return { text: memories.length ? memories.slice(-8).map((item, index) => `${index + 1}. ${item}`).join('\n') : copy.remember };
  }
  const funny = [
    'O meu servidor está a dormir numa gaveta sem Wi-Fi. Ainda assim, posso guardar o que me ensinares.',
    'Resposta offline: a minha bola de cristal está sem bateria. Dá-me uma pista e tento lembrar-me da próxima vez.',
    'Estou em modo local. Consigo ouvir, aprender notas e fazer uma piada má — a última parte não precisa de Internet.',
    'Sem rede, sem pesquisa cósmica. Mas se escreveres “lembra: …”, prometo não esquecer (a menos que limpes os dados da app).',
  ];
  if (/c[oó]digo|code|program|script|bug|erro|error/i.test(normalized)) return { text: 'Posso ajudar a pensar na estrutura, mas estou offline e não consigo consultar documentação atual nem testar código. Guarda a linguagem e o objetivo com “lembra: …” e retomamos depois.\n\nDica universal: primeiro reproduzir o erro, depois reduzir o problema — como um fantasma, mas com menos lençóis.' };
  if (/pesquis|search|internet|web|net/i.test(normalized)) return { text: 'A pesquisa na Web só fica disponível quando estou online. Posso guardar o tema na memória local para voltarmos a ele.' };
  return { text: funny[Math.floor(Math.random() * funny.length)] };
}

function detectInternetConnection(): boolean {
  try {
    const raw = window.androidNativeApp?.getNetworkInfo?.();
    if (raw) {
      const nativeStatus = JSON.parse(raw) as { connected?: unknown; internet?: unknown };
      if (typeof nativeStatus.internet === 'boolean') return nativeStatus.internet;
      if (typeof nativeStatus.connected === 'boolean') return nativeStatus.connected;
    }
  } catch { /* use browser signals outside the Android APK */ }
  const connection = (navigator as Navigator & { connection?: { type?: string } }).connection;
  return navigator.onLine && connection?.type !== 'none';
}

const LANGUAGE_NAMES: Record<Language, string> = {
  'pt-PT': 'European Portuguese', 'pt-BR': 'Brazilian Portuguese', es: 'Spanish',
  fr: 'French', en: 'English', it: 'Italian', 'zh-CN': 'Simplified Chinese',
};

function needsWebResearch(prompt: string): boolean {
  return /(pesquis|procura|search|web|internet|not[ií]cia|news|atual|current|latest|today|hoje|agora|pre[cç]o|price|cotação|vers[aã]o|version|quem ganhou|who won)/i.test(prompt);
}

function extractGeneratedGame(text: string): string | null {
  const fenced = text.match(/```(?:html)?\s*([\s\S]*?)```/i)?.[1]?.trim();
  if (fenced && /<(?:!doctype\s+html|html|canvas|body)\b/i.test(fenced)) return fenced;
  const rawHtmlStart = text.search(/<!doctype\s+html|<html(?:\s|>)/i);
  return rawHtmlStart >= 0 ? text.slice(rawHtmlStart).trim() : null;
}

function generatedGameCommentary(text: string): string {
  if (!extractGeneratedGame(text)) return text.trim();
  return /```/.test(text) ? text.replace(/```(?:html)?\s*[\s\S]*?```/i, '').trim() : '';
}

function sandboxGeneratedGame(html: string): string {
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'">`;
  if (/<head(?:\s[^>]*)?>/i.test(html)) return html.replace(/<head(?:\s[^>]*)?>/i, (head) => `${head}${policy}`);
  if (/<html(?:\s[^>]*)?>/i.test(html)) return html.replace(/<html(?:\s[^>]*)?>/i, (root) => `${root}<head>${policy}<meta name="viewport" content="width=device-width,initial-scale=1"></head>`);
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${policy}</head><body>${html}</body></html>`;
}

export const GameAIMod: React.FC<GameAIModProps> = ({ language, onBack, onSecretTetris }) => {
  const copy = COPY[language] ?? COPY['pt-PT'];
  const storedMessages = readLocal<ChatMessage[]>(STORAGE_KEY, []);
  const [messages, setMessages] = useState<ChatMessage[]>(storedMessages.length ? storedMessages : [{ ...INITIAL_MESSAGES[0], text: copy.intro }]);
  const [memory, setMemory] = useState<string[]>(() => readLocal<string[]>(MEMORY_KEY, []));
  const [input, setInput] = useState('');
  const [gameGenerationMode, setGameGenerationMode] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [checking, setChecking] = useState(true);
  const [networkOnline, setNetworkOnline] = useState(() => typeof navigator !== 'undefined' && detectInternetConnection());
  const [serviceReady, setServiceReady] = useState(false);
  const [provider, setProvider] = useState<AgentProvider>(null);
  const [serviceProblem, setServiceProblem] = useState<AgentServiceProblem>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const serviceProblemText = serviceProblem === 'api-key' ? copy.apiKeyMissing : serviceProblem === 'paid-tier' ? copy.paidTierRequired : copy.serviceUnavailable;

  useEffect(() => {
    let disposed = false;
    let checkingService = false;
    let queuedServiceCheck = false;
    let checkService: () => Promise<void>;
    const finishServiceCheck = () => {
      checkingService = false;
      if (!disposed) setChecking(false);
      if (queuedServiceCheck && !disposed) {
        queuedServiceCheck = false;
        window.setTimeout(() => void checkService(), 0);
      }
    };
    const refreshNetwork = () => {
      const connected = detectInternetConnection();
      if (!disposed) {
        setNetworkOnline(connected);
        if (!connected) {
          setServiceReady(false);
          setProvider(null);
          setServiceProblem(null);
        }
      }
      return connected;
    };
    checkService = async () => {
      if (disposed) return;
      if (checkingService) {
        queuedServiceCheck = true;
        return;
      }
      const connected = refreshNetwork();
      if (!connected) {
        setServiceReady(false);
        setProvider(null);
        setServiceProblem(null);
        finishServiceCheck();
        return;
      }

      checkingService = true;
      let serverProblem: AgentServiceProblem = null;
      let geminiServerAvailable = false;
      const isAndroidApk = Boolean(window.androidNativeApp?.isAndroidApk?.());
      const canReachGameServer = !isAndroidApk || Boolean(AI_API_BASE);
      if (!canReachGameServer) serverProblem = 'unavailable';

      if (canReachGameServer) {
        try {
          const response = await fetch(aiApiUrl('/api/assistant/status'), { signal: AbortSignal.timeout(6500), cache: 'no-store' });
          const status = await response.json() as { configured?: boolean; freeAvailable?: boolean; geminiAvailable?: boolean; reason?: string | null };
          const stillConnected = detectInternetConnection();
          if (response.ok && status.configured && stillConnected) {
            if (status.freeAvailable) {
              if (!disposed) {
                setNetworkOnline(true);
                setServiceReady(true);
                setProvider('server-free');
                setServiceProblem(null);
                setChecking(false);
              }
              finishServiceCheck();
              return;
            }
            geminiServerAvailable = Boolean(status.geminiAvailable);
          } else {
            serverProblem = response.ok && status.reason === 'missing_api_key' ? 'api-key' : response.ok && status.reason === 'paid_tier_confirmation_required' ? 'paid-tier' : 'unavailable';
          }
        } catch {
          serverProblem = 'unavailable';
        }
      }

      try {
        const freeProviderAvailable = detectInternetConnection() && await isFreeOnlineAIReachable();
        if (freeProviderAvailable) {
          if (!disposed) {
            setNetworkOnline(true);
            setServiceReady(true);
            setProvider('free');
            setServiceProblem(null);
            setChecking(false);
          }
          finishServiceCheck();
          return;
        }
      } catch { /* no free provider, continue in local mode */ }

      if (geminiServerAvailable && detectInternetConnection()) {
        if (!disposed) {
          setNetworkOnline(true);
          setServiceReady(true);
          setProvider('server');
          setServiceProblem(null);
          setChecking(false);
        }
        finishServiceCheck();
        return;
      }

      if (!disposed) {
        setServiceReady(false);
        setProvider(null);
        setServiceProblem(serverProblem || 'unavailable');
      }
      finishServiceCheck();
    };
    const handleNetworkChange = () => { void checkService(); };
    const handleOffline = () => {
      setNetworkOnline(false);
      setServiceReady(false);
      setProvider(null);
      setServiceProblem(null);
      setChecking(false);
    };
    const connection = (navigator as Navigator & { connection?: EventTarget }).connection;
    void checkService();
    window.addEventListener('online', handleNetworkChange);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('native-network-change', handleNetworkChange);
    window.addEventListener('focus', handleNetworkChange);
    document.addEventListener('visibilitychange', handleNetworkChange);
    connection?.addEventListener('change', handleNetworkChange);
    const networkPoll = window.setInterval(refreshNetwork, 2000);
    const servicePoll = window.setInterval(() => { void checkService(); }, 30000);
    return () => {
      disposed = true;
      window.clearInterval(networkPoll);
      window.clearInterval(servicePoll);
      window.removeEventListener('online', handleNetworkChange);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('native-network-change', handleNetworkChange);
      window.removeEventListener('focus', handleNetworkChange);
      document.removeEventListener('visibilitychange', handleNetworkChange);
      connection?.removeEventListener('change', handleNetworkChange);
    };
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, sending]);
  useEffect(() => { writeLocal(STORAGE_KEY, messages.slice(-60)); }, [messages]);
  useEffect(() => { writeLocal(MEMORY_KEY, memory.slice(-80)); }, [memory]);
  useEffect(() => {
    if (messages.length === 1 && !messages[0].text) setMessages([{ role: 'assistant', text: copy.intro }]);
  }, [copy.intro, messages]);

  const send = useCallback(async (event?: FormEvent) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    if (checking && text !== '1984') { setNotice(copy.checking); return; }
    setInput('');
    const userMessage: ChatMessage = { role: 'user', text, gameMode: gameGenerationMode };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setNotice('');

    if (text === '1984') {
      setMessages([...nextMessages, { role: 'assistant', text: copy.secret }]);
      window.setTimeout(onSecretTetris, 850);
      return;
    }

    setSending(true);
    try {
      if (networkOnline && serviceReady && (!gameGenerationMode || provider === 'free' || provider === 'server-free')) {
        if (provider === 'free') {
          const canReachGameServer = !window.androidNativeApp?.isAndroidApk?.() || Boolean(AI_API_BASE);
          const webResearch = needsWebResearch(text) ? await searchFreeWeb(text, aiApiUrl, canReachGameServer) : null;
          const result = await askFreeOnlineAI(
            nextMessages.slice(-12).map(({ role, text: messageText }) => ({ role, text: messageText })),
            LANGUAGE_NAMES[language] || 'Portuguese',
            webResearch,
            gameGenerationMode,
          );
          setMessages((current) => [...current, { role: 'assistant', text: result.text, sources: result.sources, gameMode: gameGenerationMode }]);
        } else {
          const response = await fetch(aiApiUrl('/api/assistant'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              language,
              mode: gameGenerationMode ? 'game' : 'chat',
              webResearch: needsWebResearch(text) ? await searchFreeWeb(text, aiApiUrl, true) : null,
              messages: nextMessages.slice(-18).map(({ role, text: messageText }) => ({ role, text: messageText })),
            }),
            signal: AbortSignal.timeout(provider === 'server-free' ? 65000 : 45000),
          });
          const data = await response.json() as { text?: string; sources?: ChatMessage['sources']; error?: string };
          if (!response.ok || !data.text) {
            const error = new Error(data.error || 'assistant_unavailable');
            Object.assign(error, { status: response.status });
            throw error;
          }
          setMessages((current) => [...current, { role: 'assistant', text: data.text!, sources: data.sources, gameMode: gameGenerationMode }]);
        }
      } else {
        if (networkOnline && !serviceReady) setNotice(serviceProblemText);
        if (gameGenerationMode) {
          setMessages((current) => [...current, { role: 'assistant', text: copy.gameOffline }]);
        } else {
          const result = offlineReply(text, memory, copy);
          if (result.memory) setMemory((current) => [...current, result.memory!].slice(-80));
          setMessages((current) => [...current, { role: 'assistant', text: result.text }]);
        }
      }
    } catch (error) {
      const stillOnline = detectInternetConnection();
      const rateLimited = (error as { status?: number })?.status === 429;
      setNetworkOnline(stillOnline);
      setServiceReady(stillOnline && rateLimited);
      setProvider(stillOnline && rateLimited ? provider || 'free' : null);
      setServiceProblem(stillOnline && !rateLimited ? 'unavailable' : null);
      const rateLimitNotice: Record<Language, string> = {
        'pt-PT': 'A IA está online, mas atingiu o limite gratuito de 2 pedidos por minuto. Aguarda um pouco e tenta novamente.',
        'pt-BR': 'A IA está online, mas atingiu o limite gratuito de 2 pedidos por minuto. Aguarde um pouco e tente novamente.',
        es: 'La IA está en línea, pero alcanzó el límite gratuito de 2 solicitudes por minuto. Espera un poco e inténtalo de nuevo.',
        fr: 'L’IA est en ligne, mais la limite gratuite de 2 requêtes par minute est atteinte. Attends un peu puis réessaie.',
        en: 'The AI is online, but the free limit of 2 requests per minute was reached. Wait a moment and try again.',
        it: 'L’IA è online, ma è stato raggiunto il limite gratuito di 2 richieste al minuto. Attendi un po’ e riprova.',
        'zh-CN': 'AI 服务在线，但已达到每分钟 2 次的免费请求上限。请稍等片刻后重试。',
      };
      setNotice(rateLimited ? rateLimitNotice[language] : copy.unavailable);
      if (stillOnline && !rateLimited) {
        // A failed generation can be transient, not a Wi-Fi disconnect. Recheck instead of
        // leaving the mod stuck offline; HTTP 429 is handled separately as a rate limit.
        window.setTimeout(() => window.dispatchEvent(new Event('native-network-change')), 1500);
      }
      if (gameGenerationMode) {
        setMessages((current) => [...current, { role: 'assistant', text: copy.gameOffline }]);
      } else {
        const result = offlineReply(text, memory, copy);
        if (result.memory) setMemory((current) => [...current, result.memory!].slice(-80));
        setMessages((current) => [...current, { role: 'assistant', text: result.text }]);
      }
    } finally {
      setSending(false);
    }
  }, [checking, copy, input, language, memory, messages, networkOnline, onSecretTetris, provider, sending, serviceReady, gameGenerationMode]);

  const openArena = () => {
    if (window.androidNativeApp?.openArena) {
      window.androidNativeApp.openArena();
      return;
    }
    const opened = window.open('https://arena.ai/chat', '_blank', 'noopener,noreferrer');
    if (!opened) window.location.assign('https://arena.ai/chat');
  };

  const copyGeneratedHtml = async (html: string) => {
    try {
      if (!navigator.clipboard) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(html);
      setNotice(copy.codeCopied);
    } catch {
      setNotice(copy.copyFailed);
    }
  };

  return (
    <main className="w-full h-[100dvh] bg-[#08070c] text-zinc-100 flex flex-col">
      <header className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-7 py-3 border-b border-[#292237] bg-[#100d16]">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={onBack} className="min-h-10 min-w-10 flex items-center justify-center border border-zinc-700 bg-black/30 hover:bg-white/10" aria-label={copy.back}><ArrowLeft className="w-5 h-5" /></button>
          <div className="w-10 h-10 rounded-full bg-purple-950 border border-purple-500/60 flex items-center justify-center"><Bot className="w-5 h-5 text-purple-200" /></div>
          <div className="min-w-0"><h1 className="font-display text-xl sm:text-2xl truncate">{copy.title}</h1><p className="text-xs text-zinc-400 truncate">{copy.subtitle}</p></div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-1">
          <div className={`flex items-center gap-1.5 border px-2 py-1 text-[10px] sm:text-xs ${networkOnline ? 'text-emerald-200 border-emerald-800 bg-emerald-950/40' : 'text-zinc-300 border-zinc-700 bg-zinc-900/60'}`}>
            {networkOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{checking ? copy.checking : networkOnline ? copy.networkOnline : copy.networkOffline}</span>
          </div>
          <div className={`text-[9px] sm:text-[10px] ${serviceReady ? 'text-emerald-300' : networkOnline ? 'text-amber-300' : 'text-zinc-500'}`}>
            {checking ? copy.checking : serviceReady ? provider === 'free' || provider === 'server-free' ? copy.freeOnline : copy.online : networkOnline ? copy.serviceUnavailable : copy.offline}
          </div>
        </div>
      </header>

      <section className="flex-1 min-h-0 w-full max-w-4xl mx-auto flex flex-col px-3 sm:px-6 py-3">
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1" aria-live="polite">
          {provider && <div className="mx-auto max-w-2xl text-center text-[10px] text-zinc-500 px-3">{copy.freePrivacy}</div>}
          {!networkOnline ? <div className="mx-auto max-w-2xl text-center text-[11px] text-zinc-500 px-3">{copy.offlineNote}</div> : networkOnline && !serviceReady && !checking ? <div className="mx-auto max-w-2xl text-center text-[11px] text-amber-200/80 px-3">{serviceProblem === 'api-key' ? copy.apiKeyMissing : serviceProblem === 'paid-tier' ? copy.paidTierRequired : copy.serviceUnavailableNote}</div> : null}
          {notice && <div role="status" className="mx-auto max-w-2xl text-xs text-amber-200 bg-amber-950/40 border border-amber-800/50 px-3 py-2">{notice}</div>}
          {messages.map((message, index) => (
            <div key={`${index}-${message.role}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <article className={`max-w-[88%] sm:max-w-[78%] px-3.5 py-2.5 border whitespace-pre-wrap break-words text-sm leading-relaxed ${message.role === 'user' ? 'bg-purple-950/60 border-purple-700/60 text-purple-50' : 'bg-[#15121b] border-[#322b3a] text-zinc-100'}`}>
                {message.gameMode && extractGeneratedGame(message.text) ? (
                  <>
                    {generatedGameCommentary(message.text) && <p>{generatedGameCommentary(message.text)}</p>}
                    <pre className="mt-2 max-h-64 overflow-auto bg-black/50 border border-zinc-700 p-3 text-[11px] leading-relaxed"><code>{extractGeneratedGame(message.text)}</code></pre>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" onClick={() => setPreviewIndex(previewIndex === index ? null : index)} className="min-h-9 px-3 border border-cyan-700 bg-cyan-950/50 text-xs text-cyan-100">{previewIndex === index ? copy.hidePreview : copy.previewGame}</button>
                      <button type="button" onClick={() => { const html = extractGeneratedGame(message.text); if (html) void copyGeneratedHtml(html); }} className="min-h-9 px-3 border border-zinc-600 bg-black/30 text-xs text-zinc-200">{copy.copyHtml}</button>
                    </div>
                    {previewIndex === index && <iframe title={copy.previewGame} sandbox="allow-scripts" srcDoc={sandboxGeneratedGame(extractGeneratedGame(message.text)!)} className="mt-3 w-full h-80 bg-white border border-zinc-600" />}
                  </>
                ) : message.text}
                {message.sources?.length ? <ul className="mt-2 pt-2 border-t border-zinc-700/70 space-y-1">{message.sources.map((source) => <li key={source.uri}><a href={source.uri} target="_blank" rel="noreferrer" className="text-xs text-sky-300 underline underline-offset-2">{source.title || source.uri}</a></li>)}</ul> : null}
              </article>
            </div>
          ))}
          {sending && <div className="flex items-center gap-2 text-xs text-purple-200"><LoaderCircle className="w-4 h-4 animate-spin" />{provider === 'free' || provider === 'server-free' ? copy.freeOnline : copy.online}…</div>}
          <div ref={bottomRef} />
        </div>

        <div className="shrink-0 mt-3 border-t border-[#292237] pt-3">
          <div className="flex flex-wrap gap-2 mb-2">
            <button type="button" onClick={() => setGameGenerationMode(false)} className={`min-h-9 px-3 border text-xs font-semibold ${!gameGenerationMode ? 'bg-purple-800/70 border-purple-400 text-white' : 'bg-[#15121b] border-[#393045] text-zinc-400'}`}>{copy.chatMode}</button>
            <button type="button" onClick={() => setGameGenerationMode(true)} className={`min-h-9 px-3 border text-xs font-semibold ${gameGenerationMode ? 'bg-cyan-900/70 border-cyan-400 text-cyan-100' : 'bg-[#15121b] border-[#393045] text-zinc-400'}`}>{copy.gameMode}</button>
            <button type="button" onClick={openArena} className="min-h-9 px-3 border border-sky-700 bg-sky-950/40 text-xs font-semibold text-sky-100 flex items-center gap-1.5"><ExternalLink className="w-3.5 h-3.5" />{copy.arenaOpen}</button>
          </div>
          <p className="mb-2 text-[10px] leading-relaxed text-zinc-500">{copy.arenaNotice}</p>
          {gameGenerationMode && <p className="mb-2 text-[11px] text-cyan-200/80">{copy.gameModeHint}</p>}
          <form onSubmit={(event) => void send(event)} className="flex gap-2">
            <label className="sr-only" htmlFor="game-ai-input">{copy.placeholder}</label>
            <input id="game-ai-input" value={input} onChange={(event) => setInput(event.target.value)} maxLength={4000} placeholder={gameGenerationMode ? copy.gamePlaceholder : copy.placeholder} disabled={sending} className="min-w-0 flex-1 min-h-12 bg-[#15121b] border border-[#393045] px-4 text-sm outline-none focus:border-purple-400" autoComplete="off" />
            <button type="submit" disabled={!input.trim() || sending} className="min-h-12 px-4 sm:px-6 flex items-center gap-2 bg-purple-800 hover:bg-purple-700 disabled:opacity-40 border border-purple-500 text-sm font-semibold"><Send className="w-4 h-4" /><span className="hidden sm:inline">{copy.send}</span></button>
          </form>
          <div className="flex items-center justify-between gap-2 pt-2 text-[10px] text-zinc-500"><span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" />{memory.length} {language === 'en' ? 'local memories' : 'memórias locais'}</span>{networkOnline && serviceReady && <span className="flex items-center gap-1"><Globe2 className="w-3 h-3" />{provider === 'free' || provider === 'server-free' ? copy.freeOnline : language === 'en' ? 'Web search enabled' : 'Pesquisa Web ativa'}</span>}</div>
        </div>
      </section>
    </main>
  );
};
