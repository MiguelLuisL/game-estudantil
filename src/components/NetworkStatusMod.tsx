import React, { RefObject, useCallback, useEffect, useState } from 'react';
import { Activity, ArrowLeft, Cable, CircleOff, Globe2, RefreshCw, ShieldCheck, Smartphone, Wifi, WifiOff } from 'lucide-react';
import { Language } from '../types/game';

type NetworkKind = 'wifi' | 'mobile' | 'ethernet' | 'vpn' | 'other' | 'none' | 'unknown';
interface NetworkStatus {
  connected: boolean;
  internet: boolean;
  type: NetworkKind;
  metered: boolean;
  native: boolean;
}
interface NetworkInformationLike extends EventTarget { type?: string }
interface NetworkStatusModProps { language: Language; onBack: () => void; containerRef: RefObject<HTMLDivElement | null> }

const COPY: Record<Language, {
  title: string; subtitle: string; back: string; refresh: string; connection: string; network: string;
  internet: string; cost: string; connected: string; disconnected: string; available: string;
  limited: string; noInternet: string; unknown: string; wifi: string; mobile: string; ethernet: string;
  vpn: string; other: string; none: string; metered: string; unmetered: string; updating: string;
  auto: string; androidNote: string; browserNote: string; details: string; unavailable: string;
}> = {
  'pt-PT': {
    title: 'Mod Rede', subtitle: 'Deteção automática da ligação e do tipo de rede.', back: 'Voltar', refresh: 'Atualizar',
    connection: 'Ligação', network: 'Tipo de rede', internet: 'Acesso à Internet', cost: 'Utilização de dados',
    connected: 'Ligado', disconnected: 'Desligado', available: 'Internet acessível', limited: 'Rede ligada, Internet não confirmada',
    noInternet: 'Sem acesso à Internet', unknown: 'Não identificado', wifi: 'Wi-Fi', mobile: 'Dados móveis',
    ethernet: 'Ethernet', vpn: 'VPN', other: 'Outra rede', none: 'Sem rede', metered: 'Rede com dados contabilizados',
    unmetered: 'Rede não contabilizada', updating: 'A verificar a ligação…', auto: 'A deteção atualiza automaticamente.',
    androidNote: 'No Android, o jogo lê o tipo de rede do sistema e acompanha alterações entre Wi-Fi e dados móveis.',
    browserNote: 'Este navegador pode ocultar o tipo de rede. Nesse caso, o estado da ligação é mostrado sem adivinhar se é Wi-Fi ou dados móveis.',
    details: 'Estado da rede', unavailable: 'Não foi possível ler os detalhes da ligação.',
  },
  'pt-BR': {
    title: 'Mod Rede', subtitle: 'Detecção automática da conexão e do tipo de rede.', back: 'Voltar', refresh: 'Atualizar',
    connection: 'Conexão', network: 'Tipo de rede', internet: 'Acesso à Internet', cost: 'Uso de dados',
    connected: 'Conectado', disconnected: 'Desconectado', available: 'Internet acessível', limited: 'Rede conectada, Internet não confirmada',
    noInternet: 'Sem acesso à Internet', unknown: 'Não identificado', wifi: 'Wi-Fi', mobile: 'Dados móveis',
    ethernet: 'Ethernet', vpn: 'VPN', other: 'Outra rede', none: 'Sem rede', metered: 'Rede com consumo medido',
    unmetered: 'Rede sem consumo medido', updating: 'Verificando conexão…', auto: 'A detecção é atualizada automaticamente.',
    androidNote: 'No Android, o jogo lê o tipo de rede do sistema e acompanha mudanças entre Wi-Fi e dados móveis.',
    browserNote: 'Este navegador pode ocultar o tipo de rede. Nesse caso, o estado é mostrado sem adivinhar se é Wi-Fi ou dados móveis.',
    details: 'Estado da rede', unavailable: 'Não foi possível ler os detalhes da conexão.',
  },
  es: {
    title: 'Mod Red', subtitle: 'Detección automática de la conexión y del tipo de red.', back: 'Volver', refresh: 'Actualizar',
    connection: 'Conexión', network: 'Tipo de red', internet: 'Acceso a Internet', cost: 'Uso de datos',
    connected: 'Conectado', disconnected: 'Desconectado', available: 'Internet disponible', limited: 'Red conectada; Internet sin confirmar',
    noInternet: 'Sin acceso a Internet', unknown: 'No identificado', wifi: 'Wi-Fi', mobile: 'Datos móviles',
    ethernet: 'Ethernet', vpn: 'VPN', other: 'Otra red', none: 'Sin red', metered: 'Red con datos medidos',
    unmetered: 'Red sin datos medidos', updating: 'Comprobando conexión…', auto: 'La detección se actualiza automáticamente.',
    androidNote: 'En Android, el juego lee el tipo de red del sistema y detecta cambios entre Wi-Fi y datos móviles.',
    browserNote: 'El navegador puede ocultar el tipo de red. En ese caso, se muestra el estado sin adivinar si es Wi-Fi o datos móviles.',
    details: 'Estado de la red', unavailable: 'No se pudieron leer los detalles de la conexión.',
  },
  fr: {
    title: 'Mod Réseau', subtitle: 'Détection automatique de la connexion et du type de réseau.', back: 'Retour', refresh: 'Actualiser',
    connection: 'Connexion', network: 'Type de réseau', internet: 'Accès Internet', cost: 'Utilisation des données',
    connected: 'Connecté', disconnected: 'Déconnecté', available: 'Internet accessible', limited: 'Réseau connecté, Internet non confirmé',
    noInternet: 'Pas d’accès Internet', unknown: 'Non identifié', wifi: 'Wi-Fi', mobile: 'Données mobiles',
    ethernet: 'Ethernet', vpn: 'VPN', other: 'Autre réseau', none: 'Aucun réseau', metered: 'Réseau avec données comptabilisées',
    unmetered: 'Réseau non comptabilisé', updating: 'Vérification de la connexion…', auto: 'La détection se met à jour automatiquement.',
    androidNote: 'Sur Android, le jeu lit le type de réseau système et détecte les changements entre Wi-Fi et données mobiles.',
    browserNote: 'Ce navigateur peut masquer le type de réseau. Dans ce cas, le statut est affiché sans deviner Wi-Fi ou données mobiles.',
    details: 'État du réseau', unavailable: 'Impossible de lire les détails de la connexion.',
  },
  en: {
    title: 'Network Mod', subtitle: 'Automatically detects connection status and network type.', back: 'Back', refresh: 'Refresh',
    connection: 'Connection', network: 'Network type', internet: 'Internet access', cost: 'Data usage',
    connected: 'Connected', disconnected: 'Disconnected', available: 'Internet available', limited: 'Network connected, Internet unverified',
    noInternet: 'No Internet access', unknown: 'Unknown', wifi: 'Wi-Fi', mobile: 'Mobile data',
    ethernet: 'Ethernet', vpn: 'VPN', other: 'Other network', none: 'No network', metered: 'Metered network',
    unmetered: 'Unmetered network', updating: 'Checking connection…', auto: 'Detection updates automatically.',
    androidNote: 'On Android, the game reads the system network type and detects switches between Wi-Fi and mobile data.',
    browserNote: 'This browser may hide the network type. If so, the status is shown without guessing Wi-Fi or mobile data.',
    details: 'Network status', unavailable: 'Could not read connection details.',
  },
  it: {
    title: 'Mod Rete', subtitle: 'Rilevamento automatico della connessione e del tipo di rete.', back: 'Indietro', refresh: 'Aggiorna',
    connection: 'Connessione', network: 'Tipo di rete', internet: 'Accesso a Internet', cost: 'Uso dei dati',
    connected: 'Connesso', disconnected: 'Disconnesso', available: 'Internet disponibile', limited: 'Rete connessa, Internet non verificato',
    noInternet: 'Nessun accesso a Internet', unknown: 'Sconosciuto', wifi: 'Wi-Fi', mobile: 'Dati mobili',
    ethernet: 'Ethernet', vpn: 'VPN', other: 'Altra rete', none: 'Nessuna rete', metered: 'Rete a consumo',
    unmetered: 'Rete non a consumo', updating: 'Verifica della connessione…', auto: 'Il rilevamento si aggiorna automaticamente.',
    androidNote: 'Su Android, il gioco legge il tipo di rete di sistema e rileva il passaggio tra Wi-Fi e dati mobili.',
    browserNote: 'Il browser potrebbe nascondere il tipo di rete. In tal caso, lo stato viene mostrato senza fare supposizioni.',
    details: 'Stato della rete', unavailable: 'Impossibile leggere i dettagli della connessione.',
  },
  'zh-CN': {
    title: '网络模组', subtitle: '自动检测连接状态和网络类型。', back: '返回', refresh: '刷新',
    connection: '连接', network: '网络类型', internet: '互联网访问', cost: '流量使用',
    connected: '已连接', disconnected: '未连接', available: '互联网可用', limited: '网络已连接，互联网状态未验证',
    noInternet: '无法访问互联网', unknown: '未知', wifi: 'Wi-Fi', mobile: '移动数据',
    ethernet: '以太网', vpn: 'VPN', other: '其他网络', none: '无网络', metered: '按流量计费网络',
    unmetered: '非计量网络', updating: '正在检查连接…', auto: '网络状态会自动更新。',
    androidNote: '在 Android 上，游戏读取系统网络类型，并检测 Wi-Fi 与移动数据之间的切换。',
    browserNote: '此浏览器可能隐藏网络类型。此时只显示连接状态，不会猜测 Wi-Fi 或移动数据。',
    details: '网络状态', unavailable: '无法读取连接详细信息。',
  },
};

const EMPTY_STATUS: NetworkStatus = { connected: false, internet: false, type: 'unknown', metered: false, native: false };

function normalizeType(type: unknown): NetworkKind {
  if (type === 'wifi' || type === 'mobile' || type === 'cellular' || type === 'ethernet' || type === 'vpn' || type === 'none') {
    return type === 'cellular' ? 'mobile' : type;
  }
  if (type === 'other') return 'other';
  return 'unknown';
}

function readNetworkStatus(): NetworkStatus {
  const bridge = window.androidNativeApp;
  if (bridge?.getNetworkInfo) {
    try {
      const data = JSON.parse(bridge.getNetworkInfo()) as Partial<NetworkStatus>;
      if (typeof data.connected === 'boolean' && typeof data.internet === 'boolean') {
        return {
          connected: data.connected,
          internet: data.internet,
          type: normalizeType(data.type),
          metered: Boolean(data.metered),
          native: true,
        };
      }
    } catch { /* fall back to browser network APIs */ }
  }

  const connection = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  const rawType = connection?.type;
  const type = normalizeType(rawType);
  const connected = navigator.onLine;
  return {
    connected,
    internet: connected,
    type: connected ? type : 'none',
    metered: type === 'mobile',
    native: false,
  };
}

export const NetworkStatusMod: React.FC<NetworkStatusModProps> = ({ language, onBack, containerRef }) => {
  const copy = COPY[language];
  const [status, setStatus] = useState<NetworkStatus>(EMPTY_STATUS);
  const [checking, setChecking] = useState(true);
  const refresh = useCallback(() => {
    setStatus(readNetworkStatus());
    setChecking(false);
  }, []);

  useEffect(() => {
    refresh();
    const handleChange = () => refresh();
    const connection = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
    window.addEventListener('online', handleChange);
    window.addEventListener('offline', handleChange);
    window.addEventListener('native-network-change', handleChange);
    window.addEventListener('focus', handleChange);
    document.addEventListener('visibilitychange', handleChange);
    connection?.addEventListener('change', handleChange);
    const interval = window.setInterval(handleChange, 2500);
    return () => {
      window.removeEventListener('online', handleChange);
      window.removeEventListener('offline', handleChange);
      window.removeEventListener('native-network-change', handleChange);
      window.removeEventListener('focus', handleChange);
      document.removeEventListener('visibilitychange', handleChange);
      connection?.removeEventListener('change', handleChange);
      window.clearInterval(interval);
    };
  }, [refresh]);

  const typeCopy = {
    wifi: copy.wifi, mobile: copy.mobile, ethernet: copy.ethernet, vpn: copy.vpn,
    other: copy.other, none: copy.none, unknown: copy.unknown,
  }[status.type];
  const TypeIcon = status.type === 'wifi' ? Wifi
    : status.type === 'mobile' ? Smartphone
      : status.type === 'ethernet' ? Cable
        : status.type === 'none' ? WifiOff : Activity;
  const hasConnection = status.connected;

  return (
    <main ref={containerRef} className="min-h-[100dvh] w-full overflow-y-auto bg-[#08070c] px-4 py-5 text-zinc-100 sm:px-8 sm:py-8">
      <div className="mx-auto flex min-h-[calc(100dvh-2.5rem)] w-full max-w-3xl flex-col justify-center gap-6">
        <header className="flex items-center justify-between gap-3 border-b border-[#292237] pb-4">
          <div className="flex items-center gap-3">
            <button data-gp-item="true" onClick={onBack} className="flex h-11 w-11 items-center justify-center border border-zinc-700 bg-black/30 hover:bg-white/10" aria-label={copy.back}><ArrowLeft className="h-5 w-5" /></button>
            <div><h1 className="font-display text-2xl sm:text-3xl">{copy.title}</h1><p className="mt-1 text-xs text-zinc-400 sm:text-sm">{copy.subtitle}</p></div>
          </div>
          <button data-gp-item="true" onClick={refresh} className="flex min-h-11 items-center gap-2 border border-cyan-700/50 bg-cyan-950/30 px-3 text-sm text-cyan-100 hover:bg-cyan-950/60"><RefreshCw className="h-4 w-4" /> <span className="hidden sm:inline">{copy.refresh}</span></button>
        </header>

        <section className={`border p-5 sm:p-7 ${hasConnection && status.native && status.internet ? 'border-emerald-500/40 bg-emerald-950/25' : hasConnection ? 'border-amber-500/40 bg-amber-950/20' : 'border-rose-500/40 bg-rose-950/20'}`}>
          <div className="flex items-center gap-4">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border ${hasConnection && status.native && status.internet ? 'border-emerald-400/40 bg-emerald-950/50 text-emerald-200' : hasConnection ? 'border-amber-400/40 bg-amber-950/50 text-amber-200' : 'border-rose-400/40 bg-rose-950/50 text-rose-200'}`}><TypeIcon className="h-7 w-7" /></div>
            <div className="min-w-0"><p className="text-xs uppercase tracking-[0.22em] text-zinc-400">{copy.details}</p><h2 className="mt-1 text-xl font-semibold sm:text-2xl">{checking ? copy.updating : hasConnection ? copy.connected : copy.disconnected}</h2><p className="mt-1 text-sm text-zinc-300">{hasConnection ? status.native ? status.internet ? copy.available : copy.noInternet : copy.limited : copy.noInternet}</p></div>
          </div>
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-black/35"><div className={`h-full transition-all ${status.native && status.internet ? 'w-full bg-emerald-400' : hasConnection ? 'w-1/3 bg-amber-400' : 'w-0 bg-rose-400'}`} /></div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="border border-white/10 bg-[#101018] p-4"><div className="flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-500"><TypeIcon className="h-4 w-4" />{copy.network}</div><p className="mt-2 text-lg font-semibold text-cyan-100">{typeCopy}</p></div>
          <div className="border border-white/10 bg-[#101018] p-4"><div className="flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-500"><Globe2 className="h-4 w-4" />{copy.internet}</div><p className={`mt-2 text-lg font-semibold ${status.native && status.internet ? 'text-emerald-200' : hasConnection ? 'text-amber-200' : 'text-rose-200'}`}>{hasConnection ? status.native ? status.internet ? copy.available : copy.noInternet : copy.limited : copy.noInternet}</p></div>
          {status.native && hasConnection && <div className="border border-white/10 bg-[#101018] p-4 sm:col-span-2"><div className="flex items-center gap-2 text-xs uppercase tracking-wider text-zinc-500"><ShieldCheck className="h-4 w-4" />{copy.cost}</div><p className="mt-2 text-sm text-zinc-200">{status.metered ? copy.metered : copy.unmetered}</p></div>}
        </section>

        <div className="space-y-2 border-l-2 border-cyan-500/50 pl-4 text-sm leading-relaxed text-zinc-400"><p>{status.native ? copy.androidNote : copy.browserNote}</p><p className="flex items-center gap-2 text-xs text-zinc-500"><Activity className="h-3.5 w-3.5" />{copy.auto}</p></div>
      </div>
    </main>
  );
};
