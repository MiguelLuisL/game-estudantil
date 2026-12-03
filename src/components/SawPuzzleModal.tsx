import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Scissors, ShieldAlert, Volume2, Wrench, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';
import { Difficulty, Language } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { useGamepadNav } from '../utils/useGamepadNav';

export type SawTrialId =
  | 'acid_wires'
  | 'pendulum_code'
  | 'gas_valves'
  | 'gym_gears'
  | 'teacher_collar';

interface SawPuzzleCopy {
  badge: string;
  timerLabel: string;
  wrongPenalty: string;
  abortButton: string;
  unlockButton: string;
  clearButton: string;
  stepLabel: string;
  wireOrderLabel: string;
  wires: { red: string; blue: string; amber: string; gray: string };
  pressureLabel: string;
  pressureTargetLabel: string;
  pinHintLabel: string;
  freqLabel: string;
  trials: Record<
    SawTrialId,
    {
      title: string;
      hostages: string;
      clue: string;
    }
  >;
}

const PUZZLE_COPY: Record<Language, SawPuzzleCopy> = {
  'pt-PT': {
    badge: 'JOGO MORTAL · S. JULIÃO',
    timerLabel: 'Tempo Restante',
    wrongPenalty: 'Erro! Penalização de tempo aplicada.',
    abortButton: 'Recuar',
    unlockButton: 'Confirmar Desarme',
    clearButton: 'Limpar',
    stepLabel: 'Ordem selecionada',
    wireOrderLabel: 'Corta os 4 fios pela ordem da pista:',
    wires: { red: 'Fio Sangue (Vermelho)', blue: 'Fio Frio (Azul)', amber: 'Fio Dourado (Âmbar)', gray: 'Fio Silêncio (Cinzento)' },
    pressureLabel: 'Pressão atual',
    pressureTargetLabel: 'Alvo exato',
    pinHintLabel: 'Seleciona o pino final do colar (10 Alunos + 1 Professor):',
    freqLabel: 'Frequência do detonador (alvo: 114 Hz)',
    trials: {
      acid_wires: {
        title: 'Desafio 1 · Grua do Ácido',
        hostages: 'Reféns: Beatriz e Tiago (2 Alunos)',
        clue: '«1.º cor de sangue · 2.º energia fria · 3.º aviso dourado · 4.º silêncio metálico.»',
      },
      pendulum_code: {
        title: 'Desafio 2 · Pêndulos da Cave',
        hostages: 'Reféns: Inês, Diogo e Sofia (3 Alunos)',
        clue: '«O relógio parou à meia-noite (00), mas a lâmina bate às 3 badaladas e 7 cortes (0307).»',
      },
      gas_valves: {
        title: 'Desafio 3 · Câmara do Gás Tóxico',
        hostages: 'Reféns: Martim e Leonor (2 Alunos)',
        clue: '«Abre exatamente as válvulas cuja soma atinja 15 BAR antes que o gás inunde os pulmões.»',
      },
      gym_gears: {
        title: 'Desafio 4 · Engrenagens do Ginásio',
        hostages: 'Reféns: Tomás, Mariana e Afonso (3 Alunos)',
        clue: '«Ordem exata: 1.º Relógio (⏱) · 2.º Corrente (⛓) · 3.º Engrenagem (⚙) · 4.º Chave (🔑).»',
      },
      teacher_collar: {
        title: 'Desafio 5 · O Colar Mortal',
        hostages: 'Refém: Prof. Henrique (1 Professor)',
        clue: '«Sintoniza 114 Hz no recetor e corta o Pino 11 (10 Alunos + 1 Professor).»',
      },
    },
  },
  'pt-BR': {
    badge: 'JOGO MORTAL · S. JULIÃO',
    timerLabel: 'Tempo Restante',
    wrongPenalty: 'Erro! Penalidade de tempo aplicada.',
    abortButton: 'Recuar',
    unlockButton: 'Confirmar Desarme',
    clearButton: 'Limpar',
    stepLabel: 'Ordem selecionada',
    wireOrderLabel: 'Corte os 4 fios na ordem da pista:',
    wires: { red: 'Fio Sangue (Vermelho)', blue: 'Fio Frio (Azul)', amber: 'Fio Dourado (Âmbar)', gray: 'Fio Silêncio (Cinza)' },
    pressureLabel: 'Pressão atual',
    pressureTargetLabel: 'Alvo exato',
    pinHintLabel: 'Selecione o pino final do colar (10 Alunos + 1 Professor):',
    freqLabel: 'Frequência do detonador (alvo: 114 Hz)',
    trials: {
      acid_wires: {
        title: 'Desafio 1 · Tanque de Ácido',
        hostages: 'Reféns: Beatriz e Tiago (2 Alunos)',
        clue: '"1.º cor de sangue · 2.º energia fria · 3.º aviso dourado · 4.º silêncio metálico."',
      },
      pendulum_code: {
        title: 'Desafio 2 · Pêndulos do Porão',
        hostages: 'Reféns: Inês, Diogo e Sofia (3 Alunos)',
        clue: '"O relógio parou à meia-noite (00), mas a lâmina bate às 3 badaladas e 7 cortes (0307)."',
      },
      gas_valves: {
        title: 'Desafio 3 · Câmara de Gás Tóxico',
        hostages: 'Reféns: Martim e Leonor (2 Alunos)',
        clue: '"Abra exatamente as válvulas cuja soma atinja 15 BAR antes que o gás tome a sala."',
      },
      gym_gears: {
        title: 'Desafio 4 · Engrenagens do Ginásio',
        hostages: 'Reféns: Tomás, Mariana e Afonso (3 Alunos)',
        clue: '"Ordem exata: 1.º Relógio (⏱) · 2.º Corrente (⛓) · 3.º Engrenagem (⚙) · 4.º Chave (🔑)."',
      },
      teacher_collar: {
        title: 'Desafio 5 · O Colar Mortal',
        hostages: 'Refém: Prof. Henrique (1 Professor)',
        clue: '"Sintonize 114 Hz no receptor e corte o Pino 11 (10 Alunos + 1 Professor)."',
      },
    },
  },
  es: {
    badge: 'JUEGO MORTAL · S. JULIÃO',
    timerLabel: 'Tiempo Restante',
    wrongPenalty: '¡Error! Penalización de tiempo.',
    abortButton: 'Retroceder',
    unlockButton: 'Desactivar Trampa',
    clearButton: 'Limpiar',
    stepLabel: 'Orden seleccionado',
    wireOrderLabel: 'Corta los 4 cables en el orden de la pista:',
    wires: { red: 'Cable Sangre (Rojo)', blue: 'Cable Frío (Azul)', amber: 'Cable Dorado (Ámbar)', gray: 'Cable Silencio (Gris)' },
    pressureLabel: 'Presión actual',
    pressureTargetLabel: 'Objetivo exacto',
    pinHintLabel: 'Elige el pin final del collar (10 Alumnos + 1 Profesor):',
    freqLabel: 'Frecuencia del detonador (objetivo: 114 Hz)',
    trials: {
      acid_wires: {
        title: 'Prueba 1 · Grúa de Ácido',
        hostages: 'Rehenes: Beatriz y Tiago (2 Alumnos)',
        clue: '«1.º color sangre · 2.º energía fría · 3.º aviso dorado · 4.º silencio metálico.»',
      },
      pendulum_code: {
        title: 'Prueba 2 · Péndulos del Sótano',
        hostages: 'Rehenes: Inês, Diogo y Sofia (3 Alumnos)',
        clue: '«El reloj se detuvo a medianoche (00), pero la hoja golpea 3 campanadas y 7 cortes (0307).»',
      },
      gas_valves: {
        title: 'Prueba 3 · Laboratorio de Gas',
        hostages: 'Rehenes: Martim y Leonor (2 Alumnos)',
        clue: '«Abre las válvulas cuya suma alcance exactamente 15 BAR.»',
      },
      gym_gears: {
        title: 'Prueba 4 · Engranajes del Gimnasio',
        hostages: 'Rehenes: Tomás, Mariana y Afonso (3 Alumnos)',
        clue: '«Orden exacto: 1.º Reloj (⏱) · 2.º Cadena (⛓) · 3.º Engranaje (⚙) · 4.º Llave (🔑).»',
      },
      teacher_collar: {
        title: 'Prueba 5 · El Collar Mortal',
        hostages: 'Rehén: Prof. Henrique (1 Profesor)',
        clue: '«Ajusta 114 Hz en el receptor y corta el Pin 11 (10 Alumnos + 1 Profesor).»',
      },
    },
  },
  fr: {
    badge: 'JEU MORTEL · S. JULIÃO',
    timerLabel: 'Temps Restant',
    wrongPenalty: 'Erreur ! Pénalité de temps.',
    abortButton: 'Reculer',
    unlockButton: 'Désarmer le Piège',
    clearButton: 'Effacer',
    stepLabel: 'Ordre choisi',
    wireOrderLabel: 'Coupez les 4 fils dans l’ordre de l’indice :',
    wires: { red: 'Fil Sang (Rouge)', blue: 'Fil Froid (Bleu)', amber: 'Fil Doré (Ambre)', gray: 'Fil Silence (Gris)' },
    pressureLabel: 'Pression actuelle',
    pressureTargetLabel: 'Cible exacte',
    pinHintLabel: 'Choisissez la broche finale du collier (10 Élèves + 1 Professeur) :',
    freqLabel: 'Fréquence du détonateur (cible : 114 Hz)',
    trials: {
      acid_wires: {
        title: 'Épreuve 1 · Cuve d’Acide',
        hostages: 'Otages : Beatriz & Tiago (2 Élèves)',
        clue: '« 1er couleur sang · 2e énergie froide · 3e alerte dorée · 4e silence métallique. »',
      },
      pendulum_code: {
        title: 'Épreuve 2 · Pendules du Sous-sol',
        hostages: 'Otages : Inês, Diogo & Sofia (3 Élèves)',
        clue: '« L’horloge s’est figée à minuit (00), mais la lame frappe 3 coups et 7 entailles (0307). »',
      },
      gas_valves: {
        title: 'Épreuve 3 · Chambre à Gaz',
        hostages: 'Otages : Martim & Leonor (2 Élèves)',
        clue: '« Ouvrez les valves dont la somme atteint exactement 15 BAR. »',
      },
      gym_gears: {
        title: 'Épreuve 4 · Engrenages du Gymnase',
        hostages: 'Otages : Tomás, Mariana & Afonso (3 Élèves)',
        clue: '« Ordre exact : 1er Horloge (⏱) · 2e Chaîne (⛓) · 3e Engrenage (⚙) · 4e Clé (🔑). »',
      },
      teacher_collar: {
        title: 'Épreuve 5 · Le Collier Mortel',
        hostages: 'Otage : Prof. Henrique (1 Professeur)',
        clue: '« Réglez 114 Hz sur le récepteur et coupez la Broche 11 (10 Élèves + 1 Professeur). »',
      },
    },
  },
  en: {
    badge: 'DEATH GAME · S. JULIÃO',
    timerLabel: 'Time Remaining',
    wrongPenalty: 'Wrong! Time penalty applied.',
    abortButton: 'Back Out',
    unlockButton: 'Disarm Trap',
    clearButton: 'Clear',
    stepLabel: 'Selected order',
    wireOrderLabel: 'Cut all 4 wires in exact clue order:',
    wires: { red: 'Blood Wire (Red)', blue: 'Cold Wire (Blue)', amber: 'Gold Wire (Amber)', gray: 'Silent Wire (Gray)' },
    pressureLabel: 'Current pressure',
    pressureTargetLabel: 'Exact target',
    pinHintLabel: 'Select the final collar pin (10 Students + 1 Teacher):',
    freqLabel: 'Detonator frequency (target: 114 Hz)',
    trials: {
      acid_wires: {
        title: 'Trial 1 · Acid Vat Hoist',
        hostages: 'Hostages: Beatriz & Tiago (2 Students)',
        clue: '"1st color of blood · 2nd cold energy · 3rd golden warning · 4th metallic silence."',
      },
      pendulum_code: {
        title: 'Trial 2 · Basement Pendulums',
        hostages: 'Hostages: Inês, Diogo & Sofia (3 Students)',
        clue: '"The clock stopped at midnight (00), yet the blade strikes 3 chimes and 7 cuts (0307)."',
      },
      gas_valves: {
        title: 'Trial 3 · Toxic Gas Lab',
        hostages: 'Hostages: Martim & Leonor (2 Students)',
        clue: '"Open valves whose combined pressure equals exactly 15 BAR."',
      },
      gym_gears: {
        title: 'Trial 4 · Saw Blade Gym',
        hostages: 'Hostages: Tomás, Mariana & Afonso (3 Students)',
        clue: '"Exact sequence: 1st Clock (⏱) · 2nd Chain (⛓) · 3rd Gear (⚙) · 4th Key (🔑)."',
      },
      teacher_collar: {
        title: 'Trial 5 · The Reverse Collar',
        hostages: 'Hostage: Prof. Henrique (1 Teacher)',
        clue: '"Tune receiver to 114 Hz and sever Pin 11 (10 Students + 1 Teacher)."',
      },
    },
  },
  it: {
    badge: 'GIOCO MORTALE · S. JULIÃO',
    timerLabel: 'Tempo Rimanente',
    wrongPenalty: 'Errore! Penalità di tempo.',
    abortButton: 'Indietro',
    unlockButton: 'Disinnesca Trappola',
    clearButton: 'Cancella',
    stepLabel: 'Ordine scelto',
    wireOrderLabel: 'Taglia i 4 cavi nell’ordine dell’indizio:',
    wires: { red: 'Cavo Sangue (Rosso)', blue: 'Cavo Freddo (Blu)', amber: 'Cavo Oro (Ambra)', gray: 'Cavo Silenzio (Grigio)' },
    pressureLabel: 'Pressione attuale',
    pressureTargetLabel: 'Obiettivo esatto',
    pinHintLabel: 'Seleziona il perno finale del collare (10 Studenti + 1 Professore):',
    freqLabel: 'Frequenza detonatore (obiettivo: 114 Hz)',
    trials: {
      acid_wires: {
        title: 'Prova 1 · Vasca d’Acido',
        hostages: 'Ostaggi: Beatriz e Tiago (2 Studenti)',
        clue: '«1° colore del sangue · 2° energia fredda · 3° avviso dorato · 4° silenzio metallico.»',
      },
      pendulum_code: {
        title: 'Prova 2 · Pendoli del Seminterrato',
        hostages: 'Ostaggi: Inês, Diogo e Sofia (3 Studenti)',
        clue: '«L’orologio si è fermato a mezzanotte (00), ma la lama batte 3 rintocchi e 7 tagli (0307).»',
      },
      gas_valves: {
        title: 'Prova 3 · Laboratorio del Gas',
        hostages: 'Ostaggi: Martim e Leonor (2 Studenti)',
        clue: '«Apri le valvole la cui somma raggiunge esattamente 15 BAR.»',
      },
      gym_gears: {
        title: 'Prova 4 · Ingranaggi della Palestra',
        hostages: 'Ostaggi: Tomás, Mariana e Afonso (3 Studenti)',
        clue: '«Ordine esatto: 1° Orologio (⏱) · 2° Catena (⛓) · 3° Ingranaggio (⚙) · 4° Chiave (🔑).»',
      },
      teacher_collar: {
        title: 'Prova 5 · Il Collare Mortale',
        hostages: 'Ostaggio: Prof. Henrique (1 Professore)',
        clue: '«Sintonizza 114 Hz sul ricevitore e taglia il Perno 11 (10 Studenti + 1 Professore).»',
      },
    },
  },
  'zh-CN': {
    badge: '致命游戏 · 圣若昂中学',
    timerLabel: '剩余时间',
    wrongPenalty: '错误！时间扣除。',
    abortButton: '退回',
    unlockButton: '确认拆除机关',
    clearButton: '清除',
    stepLabel: '已选顺序',
    wireOrderLabel: '按线索顺序剪断 4 根导线：',
    wires: { red: '血色线（红）', blue: '寒流线（蓝）', amber: '警戒线（金）', gray: '寂静线（灰）' },
    pressureLabel: '当前气压',
    pressureTargetLabel: '目标气压',
    pinHintLabel: '选择项圈最终插销（10 名学生 + 1 名老师）：',
    freqLabel: '引爆器频率（目标：114 Hz）',
    trials: {
      acid_wires: {
        title: '试炼 1 · 强酸吊机',
        hostages: '人质：Beatriz 与 Tiago（2 名学生）',
        clue: '「第1血红 · 第2寒蓝 · 第3金黄警告 · 第4金属寂静。」',
      },
      pendulum_code: {
        title: '试炼 2 · 地下室摆锤',
        hostages: '人质：Inês、Diogo 与 Sofia（3 名学生）',
        clue: '「钟停在午夜 00 点，但巨刃敲响 3 声并斩落 7 次（0307）。」',
      },
      gas_valves: {
        title: '试炼 3 · 毒气实验室',
        hostages: '人质：Martim 与 Leonor（2 名学生）',
        clue: '「开启总和恰好等于 15 BAR 的阀门。」',
      },
      gym_gears: {
        title: '试炼 4 · 体育馆锯轮阵',
        hostages: '人质：Tomás、Mariana 与 Afonso（3 名学生）',
        clue: '「正确顺序：1 时钟(⏱) · 2 锁链(⛓) · 3 齿轮(⚙) · 4 钥匙(🔑)。」',
      },
      teacher_collar: {
        title: '试炼 5 · 死亡项圈',
        hostages: '人质：Henrique 老师（1 名老师）',
        clue: '「调至 114 Hz 并剪断 11 号插销（10 名学生 + 1 名老师）。」',
      },
    },
  },
};

type WireId = 'red' | 'blue' | 'amber' | 'gray';
const GEAR_SYMBOLS = ['⏱', '⛓', '⚙', '🔑'] as const;
const VALVE_WEIGHTS = [2, 3, 5, 6, 7] as const;

interface SawPuzzleModalProps {
  trialId: SawTrialId;
  language: Language;
  difficulty: Difficulty;
  onSuccess: () => void;
  onTimeOut: () => void;
  onAbort: () => void;
}

export const SawPuzzleModal: React.FC<SawPuzzleModalProps> = ({
  trialId,
  language,
  difficulty,
  onSuccess,
  onTimeOut,
  onAbort,
}) => {
  const copy = PUZZLE_COPY[language] ?? PUZZLE_COPY['pt-PT'];
  const trial = copy.trials[trialId];
  const baseLimit =
    trialId === 'teacher_collar'
      ? 70
      : trialId === 'pendulum_code'
        ? 65
        : trialId === 'gas_valves'
          ? 55
          : 60;
  const totalSec =
    difficulty === 'nightmare'
      ? Math.max(38, baseLimit - 18)
      : difficulty === 'hard'
        ? Math.max(45, baseLimit - 10)
        : baseLimit;
  const penaltySec = difficulty === 'nightmare' ? 12 : difficulty === 'hard' ? 9 : 6;

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);

  // Puzzle 1: Wires
  const [wireSeq, setWireSeq] = useState<WireId[]>([]);
  // Puzzle 2: Keypad digits
  const [digits, setDigits] = useState<number[]>([]);
  // Puzzle 3: Valves
  const [openValves, setOpenValves] = useState<boolean[]>([false, false, false, false, false]);
  // Puzzle 4: 4 Gear slots
  const [gearSlots, setGearSlots] = useState<[number, number, number, number]>([2, 0, 3, 1]);
  // Puzzle 5: Teacher Collar (frequency + pin)
  const [freq, setFreq] = useState<number>(106);
  const [selectedPin, setSelectedPin] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const timedOutRef = useRef(false);
  const { layout } = useViewportLayout();
  const ds = useDualScreen();

  useGamepadNav({
    active: !solved,
    navKey: trialId,
    containerRef,
    onBack: onAbort,
  });

  useEffect(() => {
    voiceEngine.speak(`${trial.title}. ${trial.clue}`, 'fg_puppet', 'menacing', 'male');
    return () => voiceEngine.stop();
  }, [trial.clue, trial.title]);

  useEffect(() => {
    if (solved) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          if (!timedOutRef.current) {
            timedOutRef.current = true;
            window.clearInterval(id);
            soundEngine.playSawBuzz();
            voiceEngine.speak(copy.wrongPenalty, 'fg_puppet', 'menacing', 'male');
            window.setTimeout(() => onTimeOut(), 160);
          }
          return 0;
        }
        if (next <= 12) {
          soundEngine.playTimerTick(next <= 5);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [onTimeOut, solved]);

  const applyWrong = useCallback(() => {
    soundEngine.playSawBuzz();
    voiceEngine.speak(copy.wrongPenalty, 'fg_puppet', 'menacing', 'male');
    setStatusError(copy.wrongPenalty);
    setTimeLeft((prev) => {
      const next = Math.max(0, prev - penaltySec);
      if (next <= 0 && !timedOutRef.current) {
        timedOutRef.current = true;
        window.setTimeout(() => onTimeOut(), 180);
      }
      return next;
    });
  }, [copy.wrongPenalty, onTimeOut, penaltySec]);

  const handleConfirm = useCallback(() => {
    if (solved || timedOutRef.current) return;
    let ok = false;

    if (trialId === 'acid_wires') {
      ok =
        wireSeq.length === 4 &&
        wireSeq[0] === 'red' &&
        wireSeq[1] === 'blue' &&
        wireSeq[2] === 'amber' &&
        wireSeq[3] === 'gray';
      if (!ok) setWireSeq([]);
    } else if (trialId === 'pendulum_code') {
      ok = digits.join('') === '0307';
      if (!ok) setDigits([]);
    } else if (trialId === 'gas_valves') {
      const totalBar = VALVE_WEIGHTS.reduce((sum, w, idx) => sum + (openValves[idx] ? w : 0), 0);
      ok = totalBar === 15;
    } else if (trialId === 'gym_gears') {
      ok =
        gearSlots[0] === 0 &&
        gearSlots[1] === 1 &&
        gearSlots[2] === 2 &&
        gearSlots[3] === 3;
    } else if (trialId === 'teacher_collar') {
      ok = freq === 114 && selectedPin === 11;
    }

    if (ok) {
      setSolved(true);
      setStatusError(null);
      soundEngine.playSecretPassage();
      window.setTimeout(() => onSuccess(), 420);
    } else {
      applyWrong();
    }
  }, [applyWrong, digits, freq, gearSlots, onSuccess, openValves, selectedPin, solved, trialId, wireSeq]);

  const currentPressure = VALVE_WEIGHTS.reduce(
    (sum, w, idx) => sum + (openValves[idx] ? w : 0),
    0
  );

  const urgent = timeLeft <= 15;
  const maxW = layout === 'pc' && !ds.active ? 'max-w-xl' : 'max-w-md';

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        className={`w-full ${maxW} bg-[#0b090d] border ${
          urgent ? 'border-red-500 shadow-[0_0_32px_rgba(220,38,38,0.35)]' : 'border-red-800/75'
        } p-4 sm:p-6 space-y-4 text-zinc-100`}
      >
        {/* Header & Countdown */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a1d24] pb-3">
          <div className="min-w-0">
            <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-red-400">
              {copy.badge}
            </div>
            <h2 className="font-display text-lg sm:text-xl text-[#f7efef] truncate">
              {trial.title}
            </h2>
            <p className="text-xs text-amber-300/95 font-medium">{trial.hostages}</p>
          </div>

          <div
            className={`px-3 py-2 border font-mono-tabular text-right shrink-0 ${
              urgent
                ? 'bg-red-950/90 border-red-500 text-red-200 animate-pulse'
                : 'bg-[#140e14] border-red-800/60 text-amber-200'
            }`}
          >
            <div className="text-[10px] uppercase tracking-wider text-zinc-400 flex items-center gap-1 justify-end">
              <Clock className="w-3 h-3" />
              {copy.timerLabel}
            </div>
            <div className="text-xl sm:text-2xl font-bold leading-tight">
              00:{String(timeLeft).padStart(2, '0')}
            </div>
          </div>
        </div>

        {/* Clue banner */}
        <div className="bg-[#140d12] border border-[#312229] px-3.5 py-2.5 text-xs sm:text-sm text-zinc-200 leading-relaxed flex items-start justify-between gap-2.5">
          <span>{trial.clue}</span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              voiceEngine.speak(`${trial.title}. ${trial.clue}`, 'fg_puppet', 'menacing', 'male');
            }}
            aria-label={trial.title}
            className="p-1.5 bg-[#1d1419] hover:bg-red-950 border border-red-800/60 text-red-200 cursor-pointer shrink-0"
          >
            <Volume2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Puzzle body */}
        {trialId === 'acid_wires' && (
          <div className="space-y-3">
            <div className="text-xs text-zinc-400">{copy.wireOrderLabel}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(
                [
                  { id: 'blue', cls: 'border-sky-600/80 bg-sky-950/45 text-sky-200' },
                  { id: 'gray', cls: 'border-zinc-500/80 bg-zinc-900/75 text-zinc-200' },
                  { id: 'red', cls: 'border-red-600/80 bg-red-950/55 text-red-200' },
                  { id: 'amber', cls: 'border-amber-500/80 bg-amber-950/45 text-amber-200' },
                ] as const
              ).map((w) => {
                const pickedIdx = wireSeq.indexOf(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    data-gp-item="true"
                    disabled={pickedIdx !== -1 || solved}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setStatusError(null);
                      setWireSeq((prev) => (prev.includes(w.id) ? prev : [...prev, w.id]));
                    }}
                    className={`min-h-[46px] px-3 py-2 border text-xs sm:text-sm font-medium flex items-center justify-between gap-2 cursor-pointer transition-opacity ${
                      w.cls
                    } ${pickedIdx !== -1 ? 'opacity-45 cursor-not-allowed' : 'hover:brightness-110'}`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Scissors className="w-4 h-4 shrink-0" />
                      <span className="truncate">{copy.wires[w.id]}</span>
                    </span>
                    {pickedIdx !== -1 && (
                      <span className="font-mono-tabular font-bold text-white">#{pickedIdx + 1}</span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
              <span>
                {copy.stepLabel}:{' '}
                <strong className="text-zinc-200">
                  {wireSeq.length}/4
                </strong>
              </span>
              {wireSeq.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setWireSeq([]);
                  }}
                  className="text-amber-300 underline cursor-pointer"
                >
                  {copy.clearButton}
                </button>
              )}
            </div>
          </div>
        )}

        {trialId === 'pendulum_code' && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2 max-w-[260px] mx-auto">
              {[0, 1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className="h-12 bg-[#070609] border border-red-700/70 flex items-center justify-center font-mono-tabular text-2xl font-bold text-red-300"
                >
                  {digits[slot] !== undefined ? digits[slot] : '·'}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((num) => (
                <button
                  key={num}
                  type="button"
                  data-gp-item="true"
                  disabled={solved}
                  onClick={() => {
                    soundEngine.playCodeBeep();
                    setStatusError(null);
                    setDigits((prev) => (prev.length < 4 ? [...prev, num] : prev));
                  }}
                  className="min-h-[44px] bg-[#16121a] hover:bg-[#241c29] border border-[#3a2c3c] font-mono-tabular text-base font-semibold text-zinc-100 cursor-pointer"
                >
                  {num}
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setDigits([]);
                }}
                className="text-xs text-amber-300 underline cursor-pointer"
              >
                {copy.clearButton}
              </button>
            </div>
          </div>
        )}

        {trialId === 'gas_valves' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-[#130d12] border border-[#2f232c] px-3.5 py-2 text-xs sm:text-sm font-mono-tabular">
              <span>
                {copy.pressureLabel}:{' '}
                <strong className={currentPressure === 15 ? 'text-emerald-300' : 'text-amber-300'}>
                  {currentPressure} BAR
                </strong>
              </span>
              <span className="text-zinc-400">
                {copy.pressureTargetLabel}: <strong className="text-white">15 BAR</strong>
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {VALVE_WEIGHTS.map((w, idx) => {
                const active = openValves[idx];
                return (
                  <button
                    key={w}
                    type="button"
                    data-gp-item="true"
                    disabled={solved}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setStatusError(null);
                      setOpenValves((prev) => prev.map((v, i) => (i === idx ? !v : v)));
                    }}
                    className={`min-h-[54px] px-1 py-2 border flex flex-col items-center justify-center gap-0.5 cursor-pointer font-mono-tabular ${
                      active
                        ? 'bg-emerald-950/75 border-emerald-400 text-emerald-100'
                        : 'bg-[#16121a] border-[#382b3a] text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span className="text-sm font-bold">+{w}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {trialId === 'gym_gears' && (
          <div className="grid grid-cols-4 gap-2">
            {gearSlots.map((symIdx, slotIdx) => (
              <button
                key={slotIdx}
                type="button"
                data-gp-item="true"
                disabled={solved}
                onClick={() => {
                  soundEngine.playUiClick();
                  setStatusError(null);
                  setGearSlots((prev) => {
                    const next: [number, number, number, number] = [...prev] as [
                      number,
                      number,
                      number,
                      number,
                    ];
                    next[slotIdx] = (next[slotIdx] + 1) % GEAR_SYMBOLS.length;
                    return next;
                  });
                }}
                className="min-h-[68px] bg-[#151118] hover:bg-[#221b27] border border-red-800/65 flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <span className="text-[10px] font-mono-tabular text-zinc-400">#{slotIdx + 1}</span>
                <span className="text-2xl">{GEAR_SYMBOLS[symIdx]}</span>
              </button>
            ))}
          </div>
        )}

        {trialId === 'teacher_collar' && (
          <div className="space-y-3">
            <div className="bg-[#140e14] border border-[#31222b] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-300">
                <span>{copy.freqLabel}</span>
                <strong className="font-mono-tabular text-base text-amber-300">{freq} Hz</strong>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[-4, -1, 1, 4].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    data-gp-item="true"
                    disabled={solved}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setStatusError(null);
                      setFreq((f) => Math.max(100, Math.min(130, f + delta)));
                    }}
                    className="min-h-[40px] bg-[#1c1520] hover:bg-[#29202e] border border-[#3d2e42] font-mono-tabular text-xs font-bold text-zinc-100 cursor-pointer"
                  >
                    {delta > 0 ? `+${delta}` : delta} Hz
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-zinc-400">{copy.pinHintLabel}</div>
              <div className="grid grid-cols-4 gap-2">
                {[7, 9, 11, 13].map((pin) => (
                  <button
                    key={pin}
                    type="button"
                    data-gp-item="true"
                    disabled={solved}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setStatusError(null);
                      setSelectedPin(pin);
                    }}
                    className={`min-h-[44px] border font-mono-tabular text-sm font-bold cursor-pointer ${
                      selectedPin === pin
                        ? 'bg-red-900/80 border-red-400 text-white'
                        : 'bg-[#16121a] border-[#382b3a] text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    PIN {pin}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Feedback banner */}
        {statusError && (
          <div className="flex items-center gap-2 bg-red-950/75 border border-red-600/80 px-3 py-2 text-xs text-red-200">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{statusError}</span>
          </div>
        )}

        {solved && (
          <div className="flex items-center gap-2 bg-emerald-950/75 border border-emerald-500/80 px-3 py-2 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{copy.unlockButton}!</span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#261c23]">
          <button
            type="button"
            data-gp-item="true"
            disabled={solved}
            onClick={() => {
              soundEngine.playUiClick();
              onAbort();
            }}
            className="min-h-[44px] px-4 py-2 bg-[#161219] hover:bg-[#231d28] border border-[#352a38] text-xs sm:text-sm text-zinc-300 flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{copy.abortButton}</span>
          </button>

          <button
            type="button"
            data-gp-item="true"
            disabled={solved}
            onClick={handleConfirm}
            className="min-h-[44px] px-5 py-2 bg-red-800 hover:bg-red-700 border border-red-400/80 text-xs sm:text-sm font-semibold text-white flex items-center gap-2 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{copy.unlockButton}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
