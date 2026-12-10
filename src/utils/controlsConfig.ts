import { ControlAction, InputBindings, Language } from '../types/game';

export const CONTROL_ACTION_ORDER: ControlAction[] = [
  'up',
  'down',
  'left',
  'right',
  'interact',
  'sprint',
  'inventory',
  'pause',
  'shoot',
];

export const DEFAULT_INPUT_BINDINGS: InputBindings = {
  keyboard: {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    interact: 'KeyE',
    sprint: 'ShiftLeft',
    inventory: 'KeyI',
    pause: 'Escape',
    shoot: 'KeyF',
  },
  gamepad: {
    up: 12,
    down: 13,
    left: 14,
    right: 15,
    interact: 0,
    sprint: 2,
    inventory: 3,
    pause: 9,
    shoot: 5,
  },
};

export function normalizeInputBindings(raw?: Partial<InputBindings> | null): InputBindings {
  const keyboard = { ...DEFAULT_INPUT_BINDINGS.keyboard };
  const gamepad = { ...DEFAULT_INPUT_BINDINGS.gamepad };

  for (const action of CONTROL_ACTION_ORDER) {
    const keyCode = raw?.keyboard?.[action];
    if (typeof keyCode === 'string' && keyCode.trim().length > 0 && keyCode.length <= 32) {
      keyboard[action] = keyCode;
    }

    const buttonIndex = raw?.gamepad?.[action];
    if (typeof buttonIndex === 'number' && Number.isInteger(buttonIndex) && buttonIndex >= 0 && buttonIndex <= 127) {
      gamepad[action] = buttonIndex;
    }
  }

  return { keyboard, gamepad };
}

export function formatKeyCodeLabel(code: string): string {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'Shift';
  if (code === 'ControlLeft' || code === 'ControlRight') return 'Ctrl';
  if (code === 'Space') return 'Space';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  return code;
}

export function formatGamepadButtonLabel(idx: number): string {
  switch (idx) {
    case 0:
      return 'A / ✕';
    case 1:
      return 'B / ○';
    case 2:
      return 'X / □';
    case 3:
      return 'Y / △';
    case 4:
      return 'LB / L1';
    case 5:
      return 'RB / R1';
    case 6:
      return 'LT / L2';
    case 7:
      return 'RT / R2';
    case 8:
      return 'Back';
    case 9:
      return 'Start';
    case 10:
      return 'L3';
    case 11:
      return 'R3';
    case 12:
      return 'D-Up';
    case 13:
      return 'D-Down';
    case 14:
      return 'D-Left';
    case 15:
      return 'D-Right';
    default:
      return `Btn ${idx}`;
  }
}

export function keyMatchesCode(e: KeyboardEvent, boundCode: string): boolean {
  if (!boundCode) return false;
  if (e.code === boundCode) return true;
  if (boundCode === 'ShiftLeft' && e.code === 'ShiftRight') return true;
  if (boundCode === 'ControlLeft' && e.code === 'ControlRight') return true;
  const k = e.key.toLowerCase();
  if (boundCode.startsWith('Key') && k === boundCode.slice(3).toLowerCase()) return true;
  return false;
}

export interface ControlsUiCopy {
  controlsTitle: string;
  configureControlsBtn: string;
  controlsModalTitle: string;
  controlsModalSub: string;
  keyboardColumn: string;
  gamepadColumn: string;
  waitingKey: string;
  waitingGamepad: string;
  resetDefaults: string;
  actions: Record<ControlAction, string>;
}

export const CONTROLS_UI_TEXT: Record<Language, ControlsUiCopy> = {
  'pt-PT': {
    controlsTitle: 'Configuração de Controlos',
    configureControlsBtn: 'Configurar Teclas & Comando',
    controlsModalTitle: 'Configurar Teclado e Gamepad',
    controlsModalSub: 'Clica num campo para capturar a tecla ou botão pretendido. Esc / B cancela.',
    keyboardColumn: 'Teclado',
    gamepadColumn: 'Gamepad',
    waitingKey: 'Prime tecla...',
    waitingGamepad: 'Prime botão...',
    resetDefaults: 'Repor Padrão',
    actions: {
      up: 'Mover Cima',
      down: 'Mover Baixo',
      left: 'Mover Esquerda',
      right: 'Mover Direita',
      interact: 'Interagir / Confirmar',
      sprint: 'Correr',
      inventory: 'Abrir Mochila',
      pause: 'Pausa / Menu',
      shoot: 'Lanterna / Disparo',
    },
  },
  'pt-BR': {
    controlsTitle: 'Configuração de Controles',
    configureControlsBtn: 'Configurar Teclas e Controle',
    controlsModalTitle: 'Configurar Teclado e Gamepad',
    controlsModalSub: 'Clique em um campo para capturar a tecla ou botão desejado. Esc / B cancela.',
    keyboardColumn: 'Teclado',
    gamepadColumn: 'Gamepad',
    waitingKey: 'Aperte tecla...',
    waitingGamepad: 'Aperte botão...',
    resetDefaults: 'Restaurar Padrão',
    actions: {
      up: 'Mover Cima',
      down: 'Mover Baixo',
      left: 'Mover Esquerda',
      right: 'Mover Direita',
      interact: 'Interagir / Confirmar',
      sprint: 'Correr',
      inventory: 'Abrir Mochila',
      pause: 'Pausa / Menu',
      shoot: 'Lanterna / Tiro',
    },
  },
  es: {
    controlsTitle: 'Configuración de Controles',
    configureControlsBtn: 'Configurar Teclas y Mando',
    controlsModalTitle: 'Configurar Teclado y Mando',
    controlsModalSub: 'Pulsa una casilla y presiona la tecla o botón que desees. Esc / B cancela.',
    keyboardColumn: 'Teclado',
    gamepadColumn: 'Mando',
    waitingKey: 'Pulsa tecla...',
    waitingGamepad: 'Pulsa botón...',
    resetDefaults: 'Restaurar',
    actions: {
      up: 'Arriba',
      down: 'Abajo',
      left: 'Izquierda',
      right: 'Derecha',
      interact: 'Interactuar',
      sprint: 'Correr',
      inventory: 'Mochila',
      pause: 'Pausa',
      shoot: 'Disparo / Luz',
    },
  },
  fr: {
    controlsTitle: 'Configuration des Commandes',
    configureControlsBtn: 'Configurer Touches & Manette',
    controlsModalTitle: 'Configurer Clavier & Manette',
    controlsModalSub: 'Cliquez sur une case puis appuyez sur la touche ou le bouton. Échap / B annule.',
    keyboardColumn: 'Clavier',
    gamepadColumn: 'Manette',
    waitingKey: 'Touche...',
    waitingGamepad: 'Bouton...',
    resetDefaults: 'Réinitialiser',
    actions: {
      up: 'Haut',
      down: 'Bas',
      left: 'Gauche',
      right: 'Droite',
      interact: 'Interagir',
      sprint: 'Courir',
      inventory: 'Sac à dos',
      pause: 'Pause',
      shoot: 'Tir / Lampe',
    },
  },
  en: {
    controlsTitle: 'Control Bindings',
    configureControlsBtn: 'Configure Keys & Gamepad',
    controlsModalTitle: 'Configure Keyboard & Gamepad',
    controlsModalSub: 'Choose a slot and press a key or controller button. Esc / B cancels.',
    keyboardColumn: 'Keyboard',
    gamepadColumn: 'Gamepad',
    waitingKey: 'Press key...',
    waitingGamepad: 'Press btn...',
    resetDefaults: 'Reset Defaults',
    actions: {
      up: 'Move Up',
      down: 'Move Down',
      left: 'Move Left',
      right: 'Move Right',
      interact: 'Interact / Confirm',
      sprint: 'Sprint',
      inventory: 'Backpack',
      pause: 'Pause / Menu',
      shoot: 'Fire / Light',
    },
  },
  it: {
    controlsTitle: 'Configurazione Comandi',
    configureControlsBtn: 'Configura Tasti e Controller',
    controlsModalTitle: 'Configura Tastiera e Gamepad',
    controlsModalSub: 'Fai clic su uno slot e premi il tasto o pulsante desiderato. Esc / B annulla.',
    keyboardColumn: 'Tastiera',
    gamepadColumn: 'Gamepad',
    waitingKey: 'Premi tasto...',
    waitingGamepad: 'Premi btn...',
    resetDefaults: 'Ripristina',
    actions: {
      up: 'Su',
      down: 'Giù',
      left: 'Sinistra',
      right: 'Destra',
      interact: 'Interagisci',
      sprint: 'Corri',
      inventory: 'Zaino',
      pause: 'Pausa',
      shoot: 'Spara / Luce',
    },
  },
  'zh-CN': {
    controlsTitle: '按键配置',
    configureControlsBtn: '自定义键盘与手柄按键',
    controlsModalTitle: '自定义键盘与手柄按键',
    controlsModalSub: '点击任意按键槽位，然后按下想要绑定的键盘按键或手柄按钮。按 Esc 或手柄 B 取消。',
    keyboardColumn: '键盘',
    gamepadColumn: '手柄',
    waitingKey: '请按键...',
    waitingGamepad: '请按按钮...',
    resetDefaults: '恢复默认',
    actions: {
      up: '向上移动',
      down: '向下移动',
      left: '向左移动',
      right: '向右移动',
      interact: '交互 / 确认',
      sprint: '奔跑',
      inventory: '打开背包',
      pause: '暂停菜单',
      shoot: '射击 / 照明',
    },
  },
};
