import { Language } from '../types/game';

export const THREE_D_MOD_TRANSLATIONS: Record<Language, {
  name: string;
  button: string;
  description: string;
  enabled: string;
  disabled: string;
  instructions: string;
}> = {
  'pt-PT': {
    name: '3D Mod', button: '3D Mod · Primeira pessoa',
    description: 'Explora a escola em primeira pessoa. Modo separado; o jogo original não é alterado.',
    enabled: 'ATIVADO', disabled: 'DESATIVADO',
    instructions: 'Ativa esta opção e regressa ao menu para aparecer o botão “3D Mod”. Controlos: WASD + rato, toque no ecrã ou analógicos do gamepad.',
  },
  'pt-BR': {
    name: '3D Mod', button: '3D Mod · Primeira pessoa',
    description: 'Explore a escola em primeira pessoa. Modo separado; o jogo original não é alterado.',
    enabled: 'ATIVADO', disabled: 'DESATIVADO',
    instructions: 'Ative esta opção e volte ao menu para mostrar “3D Mod”. Controles: WASD + mouse, toque na tela ou analógicos do gamepad.',
  },
  es: {
    name: '3D Mod', button: '3D Mod · Primera persona',
    description: 'Explora la escuela en primera persona. Modo separado; el juego original no cambia.',
    enabled: 'ACTIVADO', disabled: 'DESACTIVADO',
    instructions: 'Activa esta opción y vuelve al menú para mostrar “3D Mod”. Controles: WASD + ratón, pantalla táctil o mandos analógicos.',
  },
  fr: {
    name: 'Mod 3D', button: 'Mod 3D · Première personne',
    description: "Explorez l'école à la première personne. Mode séparé; le jeu original reste inchangé.",
    enabled: 'ACTIVÉ', disabled: 'DÉSACTIVÉ',
    instructions: 'Activez cette option et revenez au menu pour afficher le mod 3D. Commandes : WASD + souris, écran tactile ou manettes.',
  },
  en: {
    name: '3D Mod', button: '3D Mod · First person',
    description: 'Explore the school in first person. Separate mode; the original game remains unchanged.',
    enabled: 'ENABLED', disabled: 'DISABLED',
    instructions: 'Enable this option and return to the menu to show “3D Mod”. Controls: WASD + mouse, touch screen, or gamepad sticks.',
  },
  it: {
    name: 'Mod 3D', button: 'Mod 3D · Prima persona',
    description: 'Esplora la scuola in prima persona. Modalità separata; il gioco originale non cambia.',
    enabled: 'ATTIVATO', disabled: 'DISATTIVATO',
    instructions: 'Attiva questa opzione e torna al menu per mostrare “Mod 3D”. Comandi: WASD + mouse, touchscreen o levette del gamepad.',
  },
  'zh-CN': {
    name: '3D 模组', button: '3D 模组 · 第一人称',
    description: '以第一人称探索学校。独立模式，不会更改原版游戏。',
    enabled: '已启用', disabled: '已禁用',
    instructions: '启用此选项并返回菜单，即可显示“3D 模组”。操作：WASD + 鼠标、触屏或手柄摇杆。',
  },
};
