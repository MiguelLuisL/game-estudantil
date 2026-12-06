import { Language } from '../types/game';

export const THREE_D_MOD_TRANSLATIONS: Record<Language, {
  name: string;
  button: string;
  description: string;
  enabled: string;
  disabled: string;
  instructions: string;
  classicSaveHint: string;
}> = {
  'pt-PT': {
    name: '3D Mod', button: '3D Mod · Primeira pessoa',
    description: 'Explora a escola em primeira pessoa. Modo separado; o jogo original não é alterado.',
    enabled: 'ATIVADO', disabled: 'DESATIVADO',
    instructions: 'Ativa esta opção e escolhe “3D Mod” no menu principal para jogar em primeira pessoa. As gravações antigas continuam na versão original. Controlos: WASD + rato, toque ou gamepad.',
    classicSaveHint: 'Esta gravação pertence ao jogo original. Desativa o 3D Mod para a continuar.'
  },
  'pt-BR': {
    name: '3D Mod', button: '3D Mod · Primeira pessoa',
    description: 'Explore a escola em primeira pessoa. Modo separado; o jogo original não é alterado.',
    enabled: 'ATIVADO', disabled: 'DESATIVADO',
    instructions: 'Ative esta opção e escolha “3D Mod” no menu principal. O modo abre em primeira pessoa; os saves antigos permanecem no jogo original. Controles: WASD + mouse, toque ou gamepad.',
    classicSaveHint: 'Este save pertence ao jogo original. Desative o 3D Mod para continuar.'
  },
  es: {
    name: '3D Mod', button: '3D Mod · Primera persona',
    description: 'Explora la escuela en primera persona. Modo separado; el juego original no cambia.',
    enabled: 'ACTIVADO', disabled: 'DESACTIVADO',
    instructions: 'Activa esta opción y elige “3D Mod” para revivir la historia en primera persona. Las partidas guardadas siguen en el juego original. Controles: WASD + ratón, pantalla táctil o mando.',
    classicSaveHint: 'Esta partida guardada pertenece al juego original. Desactiva el mod 3D para continuar.'
  },
  fr: {
    name: 'Mod 3D', button: 'Mod 3D · Première personne',
    description: "Explorez l'école à la première personne. Mode séparé; le jeu original reste inchangé.",
    enabled: 'ACTIVÉ', disabled: 'DÉSACTIVÉ',
    instructions: 'Activez cette option puis choisissez le mod 3D dans le menu. Les anciennes sauvegardes restent dans le jeu original. Commandes : WASD + souris, écran tactile ou manette.',
    classicSaveHint: 'Cette sauvegarde appartient au jeu original. Désactivez le mod 3D pour la reprendre.'
  },
  en: {
    name: '3D Mod', button: '3D Mod · First person',
    description: 'Explore the school in first person. Separate mode; the original game remains unchanged.',
    enabled: 'ENABLED', disabled: 'DISABLED',
    instructions: 'Enable this option, then choose “3D Mod” to experience the original story in first person. Existing saves remain in the original game. Controls: WASD + mouse, touch screen, or gamepad.',
    classicSaveHint: 'This save belongs to the original game. Turn off the 3D Mod to continue it.'
  },
  it: {
    name: 'Mod 3D', button: 'Mod 3D · Prima persona',
    description: 'Esplora la scuola in prima persona. Modalità separata; il gioco originale non cambia.',
    enabled: 'ATTIVATO', disabled: 'DISATTIVATO',
    instructions: 'Attiva questa opzione e scegli “Mod 3D” dal menu principale. I salvataggi esistenti restano nel gioco originale. Comandi: WASD + mouse, touchscreen o gamepad.',
    classicSaveHint: 'Questo salvataggio appartiene al gioco originale. Disattiva il mod 3D per riprenderlo.'
  },
  'zh-CN': {
    name: '3D 模组', button: '3D 模组 · 第一人称',
    description: '以第一人称探索学校。独立模式，不会更改原版游戏。',
    enabled: '已启用', disabled: '已禁用',
    instructions: '启用此选项后，在主菜单选择“3D 模组”以第一人称体验原版故事。旧存档仍在原版游戏中。操作：WASD + 鼠标、触屏或手柄摇杆。',
    classicSaveHint: '此存档属于原版游戏。关闭3D模组后可继续。'
  },
};
