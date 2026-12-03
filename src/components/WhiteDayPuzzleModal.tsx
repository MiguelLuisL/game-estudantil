import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Flame, Music, Palette, RotateCcw, Sparkles, Volume2, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';
import { Language } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

export type WhiteDayTrialId =
  | 'sketch_digits'
  | 'canvas_order'
  | 'music_chimes'
  | 'boiler_valves'
  | 'diary_ritual';

interface WhiteDayCopy {
  badge: string;
  subtitle: string;
  wrongMsg: string;
  confirmBtn: string;
  resetBtn: string;
  closeBtn: string;
  selectedOrder: string;
  chimeTargetLabel: string;
  valveCurrentLabel: string;
  valveTargetLabel: string;
  paintings: { dawn: string; mirror: string; tears: string; whitenight: string };
  elements: { wood: string; fire: string; earth: string; water: string };
  trials: Record<
    WhiteDayTrialId,
    {
      title: string;
      reward: string;
      clue: string;
    }
  >;
}

const COPY: Record<Language, WhiteDayCopy> = {
  'pt-PT': {
    badge: 'WHITE DAY · LABIRINTO DA NOITE BRANCA',
    subtitle: 'Decifra os enigmas escolares para purificar os elementos.',
    wrongMsg: 'A energia do labirinto rejeitou essa combinação! Tenta outra vez.',
    confirmBtn: 'Confirmar Selo',
    resetBtn: 'Reiniciar',
    closeBtn: 'Recuar',
    selectedOrder: 'Sequência selecionada',
    chimeTargetLabel: 'Afinação pedida: [4 · 2 · 5 · 3]',
    valveCurrentLabel: 'Temperatura atual',
    valveTargetLabel: 'Alvo exato',
    paintings: {
      dawn: '1. Alvorada na Escola',
      mirror: '2. Espelho Partido',
      tears: '3. Lágrimas da Galeria',
      whitenight: '4. Noite Branca',
    },
    elements: {
      wood: 'Madeira',
      fire: 'Fogo',
      earth: 'Terra',
      water: 'Água',
    },
    trials: {
      sketch_digits: {
        title: 'Cadeado da Sala de Artes',
        reward: 'Recompensa: Chave da Sala de Artes',
        clue: 'Esboço do Siko: «0314 — O dia 14 de março (White Day) em que prometi entregar o meu desenho à Milita.»',
      },
      canvas_order: {
        title: 'Restauro das Quatro Telas',
        reward: 'Recompensa: Talismã da Terra + Chave do Pátio',
        clue: 'Ordena os quadros da história escolar: Alvorada → Espelho → Lágrimas → Noite Branca.',
      },
      music_chimes: {
        title: 'Sinos da Fonte Ressonante',
        reward: 'Recompensa: Talismã da Água + Chave do Auditório',
        clue: 'Ajusta as 4 campainhas da fonte exatamente para os tons 4, 2, 5 e 3.',
      },
      boiler_valves: {
        title: 'Caldeira Térmica da Cave',
        reward: 'Recompensa: Talismã do Fogo',
        clue: 'Liga as válvulas necessárias para estabilizar a caldeira exatamente em 240°C.',
      },
      diary_ritual: {
        title: 'Ritual Final — Diário da Milita',
        reward: 'Purificação do Labirinto Escolar',
        clue: 'Alinha os 4 Talismãs segundo o Diário da Milita: Madeira → Fogo → Terra → Água.',
      },
    },
  },
  'pt-BR': {
    badge: 'WHITE DAY · LABIRINTO DA NOITE BRANCA',
    subtitle: 'Decifre os enigmas da escola para purificar os elementos.',
    wrongMsg: 'A energia do labirinto rejeitou essa combinação! Tente novamente.',
    confirmBtn: 'Confirmar Selo',
    resetBtn: 'Limpar',
    closeBtn: 'Voltar',
    selectedOrder: 'Sequência selecionada',
    chimeTargetLabel: 'Afinação exata: [4 · 2 · 5 · 3]',
    valveCurrentLabel: 'Temperatura atual',
    valveTargetLabel: 'Alvo exato',
    paintings: {
      dawn: '1. Alvorada na Escola',
      mirror: '2. Espelho Partido',
      tears: '3. Lágrimas da Galeria',
      whitenight: '4. Noite Branca',
    },
    elements: {
      wood: 'Madeira',
      fire: 'Fogo',
      earth: 'Terra',
      water: 'Água',
    },
    trials: {
      sketch_digits: {
        title: 'Cadeado da Sala de Artes',
        reward: 'Recompensa: Chave da Sala de Artes',
        clue: 'Caderno do Siko: "0314 — O dia 14 de março (White Day) em que prometi mostrar meu retrato à Milita."',
      },
      canvas_order: {
        title: 'Ordem das Quatro Telas',
        reward: 'Recompensa: Talismã da Terra + Chave do Pátio',
        clue: 'Selecione as telas na ordem: Alvorada → Espelho → Lágrimas → Noite Branca.',
      },
      music_chimes: {
        title: 'Sinos da Fonte Ressonante',
        reward: 'Recompensa: Talismã da Água + Chave do Auditório',
        clue: 'Ajuste os 4 sinos da fonte exatamente para os níveis 4, 2, 5 e 3.',
      },
      boiler_valves: {
        title: 'Caldeira Térmica do Porão',
        reward: 'Recompensa: Talismã do Fogo',
        clue: 'Ative as válvulas corretas para atingir exatamente 240°C de pressão.',
      },
      diary_ritual: {
        title: 'Ritual Final — Diário da Milita',
        reward: 'Purificação do Labirinto Escolar',
        clue: 'Alinhe os 4 Talismãs como no Diário da Milita: Madeira → Fogo → Terra → Água.',
      },
    },
  },
  es: {
    badge: 'WHITE DAY · LABERINTO DE LA NOCHE BLANCA',
    subtitle: 'Resuelve los enigmas escolares para purificar los elementos.',
    wrongMsg: '¡El laberinto rechazó esa combinación! Inténtalo de nuevo.',
    confirmBtn: 'Confirmar Sello',
    resetBtn: 'Reiniciar',
    closeBtn: 'Volver',
    selectedOrder: 'Orden elegido',
    chimeTargetLabel: 'Afinación requerida: [4 · 2 · 5 · 3]',
    valveCurrentLabel: 'Temperatura actual',
    valveTargetLabel: 'Objetivo exacto',
    paintings: {
      dawn: '1. Alba Escolar',
      mirror: '2. Espejo Roto',
      tears: '3. Lágrimas de Galería',
      whitenight: '4. Noche Blanca',
    },
    elements: {
      wood: 'Madera',
      fire: 'Fuego',
      earth: 'Tierra',
      water: 'Agua',
    },
    trials: {
      sketch_digits: {
        title: 'Candado del Aula de Artes',
        reward: 'Recompensa: Llave del Aula de Artes',
        clue: 'Boceto de Siko: «0314 — El 14 de marzo (White Day) prometido a Milita.»',
      },
      canvas_order: {
        title: 'Orden de los Cuatro Lienzos',
        reward: 'Recompensa: Talismán de Tierra + Llave del Patio',
        clue: 'Ordena los cuadros: Alba Escolar → Espejo Roto → Lágrimas → Noche Blanca.',
      },
      music_chimes: {
        title: 'Campanas de la Fuente',
        reward: 'Recompensa: Talismán de Agua + Llave del Auditorio',
        clue: 'Ajusta las 4 campanas exactamente a los tonos 4, 2, 5 y 3.',
      },
      boiler_valves: {
        title: 'Caldera Térmica del Sótano',
        reward: 'Recompensa: Talismán de Fuego',
        clue: 'Abre las válvulas exactas para estabilizar la caldera en 240°C.',
      },
      diary_ritual: {
        title: 'Ritual Final — Diario de Milita',
        reward: 'Purificación del Laberinto',
        clue: 'Alinea los Talismanes según el Diario de Milita: Madera → Fuego → Tierra → Agua.',
      },
    },
  },
  fr: {
    badge: 'WHITE DAY · LABYRINTHE DE LA NUIT BLANCHE',
    subtitle: 'Résolvez les énigmes scolaires pour purifier les éléments.',
    wrongMsg: 'Le labyrinthe rejette cette combinaison ! Réessayez.',
    confirmBtn: 'Valider le Sceau',
    resetBtn: 'Réinitialiser',
    closeBtn: 'Reculer',
    selectedOrder: 'Ordre choisi',
    chimeTargetLabel: 'Accord requis : [4 · 2 · 5 · 3]',
    valveCurrentLabel: 'Température actuelle',
    valveTargetLabel: 'Cible exacte',
    paintings: {
      dawn: '1. Aube Scolaire',
      mirror: '2. Miroir Brisé',
      tears: '3. Larmes de la Galerie',
      whitenight: '4. Nuit Blanche',
    },
    elements: {
      wood: 'Bois',
      fire: 'Feu',
      earth: 'Terre',
      water: 'Eau',
    },
    trials: {
      sketch_digits: {
        title: 'Cadenas de la Salle d’Arts',
        reward: 'Récompense : Clé de la Salle d’Arts',
        clue: 'Croquis de Siko : « 0314 — Le 14 mars (White Day) promis à Milita. »',
      },
      canvas_order: {
        title: 'Ordre des Quatre Toiles',
        reward: 'Récompense : Talisman de Terre + Clé de la Cour',
        clue: 'Placez les tableaux dans l’ordre : Aube → Miroir → Larmes → Nuit Blanche.',
      },
      music_chimes: {
        title: 'Cloches de la Fontaine',
        reward: 'Récompense : Talisman d’Eau + Clé de l’Auditorium',
        clue: 'Réglez les 4 cloches exactement sur les hauteurs 4, 2, 5 et 3.',
      },
      boiler_valves: {
        title: 'Chaudière du Sous-sol',
        reward: 'Récompense : Talisman de Feu',
        clue: 'Ouvrez les valves exactes pour atteindre exactement 240°C.',
      },
      diary_ritual: {
        title: 'Rituel Final — Journal de Milita',
        reward: 'Purification du Labyrinthe',
        clue: 'Alignez les Talismans selon le Journal : Bois → Feu → Terre → Eau.',
      },
    },
  },
  en: {
    badge: 'WHITE DAY · LABYRINTH OF THE WHITE NIGHT',
    subtitle: 'Solve each school mystery to purify the elemental seals.',
    wrongMsg: 'The labyrinth barrier rejects that combination! Try again.',
    confirmBtn: 'Confirm Seal',
    resetBtn: 'Reset',
    closeBtn: 'Back',
    selectedOrder: 'Selected sequence',
    chimeTargetLabel: 'Required chime pitch: [4 · 2 · 5 · 3]',
    valveCurrentLabel: 'Current pressure temp',
    valveTargetLabel: 'Exact target',
    paintings: {
      dawn: '1. School Dawn',
      mirror: '2. Shattered Mirror',
      tears: '3. Gallery Tears',
      whitenight: '4. White Night',
    },
    elements: {
      wood: 'Wood',
      fire: 'Fire',
      earth: 'Earth',
      water: 'Water',
    },
    trials: {
      sketch_digits: {
        title: 'Art Classroom Padlock',
        reward: 'Reward: Art Classroom Key',
        clue: 'Siko’s Sketchbook: "0314 — March 14th (White Day), the day I promised Milita my portrait."',
      },
      canvas_order: {
        title: 'Four Cursed Canvases',
        reward: 'Reward: Earth Talisman + Courtyard Key',
        clue: 'Select paintings chronologically: School Dawn → Shattered Mirror → Gallery Tears → White Night.',
      },
      music_chimes: {
        title: 'Resonant Fountain Chimes',
        reward: 'Reward: Water Talisman + Auditorium Key',
        clue: 'Tune all 4 fountain bells to pitches 4, 2, 5, and 3.',
      },
      boiler_valves: {
        title: 'Thermal Boiler Valves',
        reward: 'Reward: Fire Talisman',
        clue: 'Engage the brass valves that sum to exactly 240°C.',
      },
      diary_ritual: {
        title: 'Final Ritual — Milita’s Diary',
        reward: 'Purifies the School Labyrinth',
        clue: 'Place the 4 Talismans in Milita’s Diary order: Wood → Fire → Earth → Water.',
      },
    },
  },
  it: {
    badge: 'WHITE DAY · LABIRINTO DELLA NOTTE BIANCA',
    subtitle: 'Risolvi gli enigmi della scuola per purificare i sigilli.',
    wrongMsg: 'Il labirinto respinge questa combinazione! Riprova.',
    confirmBtn: 'Conferma Sigillo',
    resetBtn: 'Azzera',
    closeBtn: 'Indietro',
    selectedOrder: 'Sequenza scelta',
    chimeTargetLabel: 'Accordatura richiesta: [4 · 2 · 5 · 3]',
    valveCurrentLabel: 'Temperatura attuale',
    valveTargetLabel: 'Obiettivo esatto',
    paintings: {
      dawn: '1. Alba a Scuola',
      mirror: '2. Specchio Infranto',
      tears: '3. Lacrime in Galleria',
      whitenight: '4. Notte Bianca',
    },
    elements: {
      wood: 'Legno',
      fire: 'Fuoco',
      earth: 'Terra',
      water: 'Acqua',
    },
    trials: {
      sketch_digits: {
        title: 'Lucchetto dell’Aula d’Arte',
        reward: 'Ricompensa: Chiave dell’Aula d’Arte',
        clue: 'Album di Siko: "0314 — Il 14 marzo (White Day) promesso a Milita."',
      },
      canvas_order: {
        title: 'Ordine delle Quattro Tele',
        reward: 'Ricompensa: Talismano della Terra + Chiave del Cortile',
        clue: 'Seleziona i quadri in ordine: Alba → Specchio → Lacrime → Notte Bianca.',
      },
      music_chimes: {
        title: 'Campane della Fontana',
        reward: 'Ricompensa: Talismano dell’Acqua + Chiave Auditorium',
        clue: 'Imposta le 4 campane esattamente su 4, 2, 5 e 3.',
      },
      boiler_valves: {
        title: 'Valvole della Caldaia',
        reward: 'Ricompensa: Talismano del Fuoco',
        clue: 'Apri le valvole corrette per raggiungere esattamente 240°C.',
      },
      diary_ritual: {
        title: 'Rituale Finale — Diario di Milita',
        reward: 'Purifica il Labirinto Scolastico',
        clue: 'Allinea i Talismani secondo il Diario: Legno → Fuoco → Terra → Acqua.',
      },
    },
  },
  'zh-CN': {
    badge: 'WHITE DAY · 白夜迷宫',
    subtitle: '解开校园谜题，逐一净化四枚五行护符。',
    wrongMsg: '迷宫结界排斥了这个组合！请再试一次。',
    confirmBtn: '确认封印',
    resetBtn: '重置',
    closeBtn: '返回',
    selectedOrder: '当前顺序',
    chimeTargetLabel: '目标音阶：[4 · 2 · 5 · 3]',
    valveCurrentLabel: '当前温度',
    valveTargetLabel: '目标温度',
    paintings: {
      dawn: '1. 校园晨曦',
      mirror: '2. 破碎魔镜',
      tears: '3. 画廊之泪',
      whitenight: '4. 白色之夜',
    },
    elements: {
      wood: '木之护符',
      fire: '火之护符',
      earth: '土之护符',
      water: '水之护符',
    },
    trials: {
      sketch_digits: {
        title: '美术教室四位密码锁',
        reward: '奖励：美术教室钥匙',
        clue: 'Siko 的素描本：“0314 —— 白色情人节（3月14日），与米莉塔的约定之日。”',
      },
      canvas_order: {
        title: '四幅诅咒油画归位',
        reward: '奖励：土之护符 + 喷泉中庭钥匙',
        clue: '按顺序排列画作：校园晨曦 → 破碎魔镜 → 画廊之泪 → 白色之夜。',
      },
      music_chimes: {
        title: '回响喷泉调音钟',
        reward: '奖励：水之护符 + 礼堂钥匙',
        clue: '将四枚水钟音阶准确调至 4、2、5、3。',
      },
      boiler_valves: {
        title: '地下锅炉温控阀门',
        reward: '奖励：火之护符',
        clue: '开启指定组合的黄铜阀门，使锅炉温度恰好达到 240°C。',
      },
      diary_ritual: {
        title: '终章仪式 — 米莉塔的日记',
        reward: '净化白夜迷宫圣坛',
        clue: '依照米莉塔日记残页的记载依次放置：木 → 火 → 土 → 水。',
      },
    },
  },
};

const PAINTING_IDS = ['whitenight', 'mirror', 'dawn', 'tears'] as const;
const CORRECT_PAINTINGS = ['dawn', 'mirror', 'tears', 'whitenight'] as const;

const CHIME_TARGET = [4, 2, 5, 3];
const BOILER_VALVES = [
  { id: 'v1', label: 'A (+50°C)', value: 50 },
  { id: 'v2', label: 'B (+80°C)', value: 80 },
  { id: 'v3', label: 'C (+110°C)', value: 110 },
  { id: 'v4', label: 'D (+60°C)', value: 60 },
];

const RITUAL_ELEMENTS = ['water', 'wood', 'earth', 'fire'] as const;
const CORRECT_RITUAL = ['wood', 'fire', 'earth', 'water'] as const;

interface WhiteDayPuzzleModalProps {
  trialId: WhiteDayTrialId;
  lang: Language;
  onSuccess: (trialId: WhiteDayTrialId) => void;
  onClose: () => void;
}

export const WhiteDayPuzzleModal: React.FC<WhiteDayPuzzleModalProps> = ({
  trialId,
  lang,
  onSuccess,
  onClose,
}) => {
  const copy = COPY[lang] || COPY['en'];
  const trial = copy.trials[trialId];
  const ds = useDualScreen();
  const { layout } = useViewportLayout();
  const modalRef = React.useRef<HTMLDivElement | null>(null);

  const [digits, setDigits] = useState<number[]>([0, 0, 0, 0]);
  const [canvasSeq, setCanvasSeq] = useState<string[]>([]);
  const [chimes, setChimes] = useState<number[]>([1, 1, 1, 1]);
  const [activeValves, setActiveValves] = useState<Set<string>>(new Set());
  const [ritualSeq, setRitualSeq] = useState<string[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);

  useGamepadNav({
    containerRef: modalRef,
    active: true,
    onBack: onClose,
  });

  useEffect(() => {
    setDigits([0, 0, 0, 0]);
    setCanvasSeq([]);
    setChimes([1, 1, 1, 1]);
    setActiveValves(new Set());
    setRitualSeq([]);
    setErrorText(null);
    voiceEngine.speak(`${trial.title}. ${trial.clue}`, 'wl_milita', 'determined', 'male');
    return () => voiceEngine.stop();
  }, [trialId, trial.clue, trial.title]);

  const currentTemp = BOILER_VALVES.reduce(
    (sum, v) => (activeValves.has(v.id) ? sum + v.value : sum),
    0
  );

  const handleConfirm = useCallback(() => {
    let ok = false;
    if (trialId === 'sketch_digits') {
      ok = digits.join('') === '0314';
    } else if (trialId === 'canvas_order') {
      ok =
        canvasSeq.length === CORRECT_PAINTINGS.length &&
        CORRECT_PAINTINGS.every((id, idx) => canvasSeq[idx] === id);
    } else if (trialId === 'music_chimes') {
      ok = CHIME_TARGET.every((val, idx) => chimes[idx] === val);
    } else if (trialId === 'boiler_valves') {
      ok = currentTemp === 240;
    } else if (trialId === 'diary_ritual') {
      ok =
        ritualSeq.length === CORRECT_RITUAL.length &&
        CORRECT_RITUAL.every((id, idx) => ritualSeq[idx] === id);
    }

    if (ok) {
      soundEngine.playCodeBeep(true);
      onSuccess(trialId);
    } else {
      soundEngine.playCodeBeep(false);
      voiceEngine.speak(copy.wrongMsg, 'wl_spirit', 'menacing', 'male');
      setErrorText(copy.wrongMsg);
    }
  }, [activeValves, canvasSeq, chimes, copy.wrongMsg, currentTemp, digits, onSuccess, ritualSeq, trialId]);

  const handleReset = useCallback(() => {
    soundEngine.playUiClick();
    setErrorText(null);
    if (trialId === 'sketch_digits') setDigits([0, 0, 0, 0]);
    if (trialId === 'canvas_order') setCanvasSeq([]);
    if (trialId === 'music_chimes') setChimes([1, 1, 1, 1]);
    if (trialId === 'boiler_valves') setActiveValves(new Set());
    if (trialId === 'diary_ritual') setRitualSeq([]);
  }, [trialId]);

  const compact = ds.active || layout === 'smartphone';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className={`w-full ${
          compact ? 'max-w-md p-4' : 'max-w-xl p-6'
        } bg-[#0b101b] border-2 border-sky-400/50 shadow-2xl text-slate-100 flex flex-col gap-4 max-h-[92dvh] overflow-y-auto`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-sky-900/60 pb-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-sky-300 font-semibold">
              {copy.badge}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5">{trial.title}</h2>
            <p className="text-xs text-emerald-300 mt-0.5">{trial.reward}</p>
          </div>
          <button
            onClick={onClose}
            aria-label={copy.closeBtn}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-slate-950/90 border border-sky-900/70 p-3 text-xs sm:text-sm text-sky-100 leading-relaxed flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <span>{trial.clue}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              voiceEngine.speak(`${trial.title}. ${trial.clue}`, 'wl_milita', 'determined', 'male');
            }}
            aria-label={trial.title}
            className="p-1.5 bg-slate-900 hover:bg-sky-950 border border-sky-700/60 text-sky-200 cursor-pointer shrink-0"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {trialId === 'sketch_digits' && (
          <div className="flex items-center justify-center gap-3 py-2">
            {digits.map((d, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center gap-1.5 bg-slate-900 border border-sky-700/70 p-2.5 min-w-[60px]"
              >
                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    setErrorText(null);
                    setDigits((prev) => prev.map((v, i) => (i === idx ? (v + 1) % 10 : v)));
                  }}
                  className="w-full py-1 bg-slate-800 hover:bg-sky-900/70 text-sky-200 font-bold text-sm cursor-pointer"
                >
                  ▲
                </button>
                <span className="font-mono text-2xl font-bold text-white">{d}</span>
                <button
                  onClick={() => {
                    soundEngine.playUiClick();
                    setErrorText(null);
                    setDigits((prev) => prev.map((v, i) => (i === idx ? (v + 9) % 10 : v)));
                  }}
                  className="w-full py-1 bg-slate-800 hover:bg-sky-900/70 text-sky-200 font-bold text-sm cursor-pointer"
                >
                  ▼
                </button>
              </div>
            ))}
          </div>
        )}

        {trialId === 'canvas_order' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {PAINTING_IDS.map((pid) => {
                const pos = canvasSeq.indexOf(pid);
                const selected = pos !== -1;
                return (
                  <button
                    key={pid}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setErrorText(null);
                      setCanvasSeq((prev) =>
                        prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid]
                      );
                    }}
                    className={`p-3 border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-sky-950/90 border-sky-400 text-white'
                        : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs sm:text-sm font-medium">
                      <Palette className="w-4 h-4 text-sky-300 shrink-0" />
                      {copy.paintings[pid]}
                    </span>
                    {selected && (
                      <span className="px-2 py-0.5 text-xs font-bold bg-sky-500 text-slate-950">
                        #{pos + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-400">
              {copy.selectedOrder}:{' '}
              <span className="text-sky-200">
                {canvasSeq.length === 0
                  ? '—'
                  : canvasSeq.map((p) => copy.paintings[p as keyof typeof copy.paintings]).join(' → ')}
              </span>
            </p>
          </div>
        )}

        {trialId === 'music_chimes' && (
          <div className="space-y-3">
            <p className="text-xs text-sky-300 font-mono text-center">{copy.chimeTargetLabel}</p>
            <div className="grid grid-cols-4 gap-2.5">
              {chimes.map((val, idx) => (
                <div
                  key={idx}
                  className="bg-slate-900 border border-sky-800/70 p-2.5 flex flex-col items-center gap-2"
                >
                  <Music className="w-4 h-4 text-sky-300" />
                  <button
                    onClick={() => {
                      const nextVal = val >= 6 ? 1 : val + 1;
                      soundEngine.playWhiteDayChime(nextVal);
                      setErrorText(null);
                      setChimes((prev) => prev.map((c, i) => (i === idx ? nextVal : c)));
                    }}
                    className="w-full py-1 bg-slate-800 hover:bg-sky-900/70 text-sky-200 font-bold text-xs cursor-pointer"
                  >
                    ▲
                  </button>
                  <span className="font-mono text-xl font-bold text-white">{val}</span>
                  <button
                    onClick={() => {
                      const nextVal = val <= 1 ? 6 : val - 1;
                      soundEngine.playWhiteDayChime(nextVal);
                      setErrorText(null);
                      setChimes((prev) => prev.map((c, i) => (i === idx ? nextVal : c)));
                    }}
                    className="w-full py-1 bg-slate-800 hover:bg-sky-900/70 text-sky-200 font-bold text-xs cursor-pointer"
                  >
                    ▼
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {trialId === 'boiler_valves' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-slate-900 border border-slate-700 px-3 py-2 text-xs sm:text-sm">
              <span>
                {copy.valveCurrentLabel}:{' '}
                <strong className={currentTemp === 240 ? 'text-emerald-300' : 'text-amber-300'}>
                  {currentTemp}°C
                </strong>
              </span>
              <span className="text-sky-300 font-semibold">{copy.valveTargetLabel}: 240°C</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {BOILER_VALVES.map((v) => {
                const active = activeValves.has(v.id);
                return (
                  <button
                    key={v.id}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setErrorText(null);
                      setActiveValves((prev) => {
                        const next = new Set(prev);
                        if (next.has(v.id)) next.delete(v.id);
                        else next.add(v.id);
                        return next;
                      });
                    }}
                    className={`p-3 border flex items-center justify-between text-xs sm:text-sm font-semibold cursor-pointer ${
                      active
                        ? 'bg-orange-950/80 border-orange-400 text-orange-100'
                        : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Flame className={`w-4 h-4 ${active ? 'text-orange-400' : 'text-slate-500'}`} />
                      {v.label}
                    </span>
                    <span className="font-mono text-[11px]">{active ? 'ON' : 'OFF'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {trialId === 'diary_ritual' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {RITUAL_ELEMENTS.map((el) => {
                const pos = ritualSeq.indexOf(el);
                const selected = pos !== -1;
                return (
                  <button
                    key={el}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setErrorText(null);
                      setRitualSeq((prev) =>
                        prev.includes(el) ? prev.filter((x) => x !== el) : [...prev, el]
                      );
                    }}
                    className={`p-3 border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-sky-950/90 border-sky-300 text-white'
                        : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-200'
                    }`}
                  >
                    <span className="font-semibold text-sm">{copy.elements[el]}</span>
                    {selected && (
                      <span className="px-2 py-0.5 text-xs font-bold bg-sky-400 text-slate-950">
                        #{pos + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-400">
              {copy.selectedOrder}:{' '}
              <span className="text-sky-200">
                {ritualSeq.length === 0
                  ? '—'
                  : ritualSeq.map((el) => copy.elements[el as keyof typeof copy.elements]).join(' → ')}
              </span>
            </p>
          </div>
        )}

        {errorText && (
          <div className="bg-red-950/80 border border-red-600/80 px-3 py-2 text-xs text-red-200">
            {errorText}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <button
            onClick={handleReset}
            className="min-h-[42px] px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {copy.resetBtn}
          </button>
          <button
            onClick={handleConfirm}
            className="min-h-[42px] px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {copy.confirmBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
