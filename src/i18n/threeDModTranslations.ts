import { Language } from '../types/game';

export interface Lily3DStoryCopy {
  menuButton: string;
  title: string;
  subtitle: string;
  start: string;
  quit: string;
  restart: string;
  objective: string;
  introLines: string[];
  gameOverTitle: string;
  gameOverMessage: string;
  escapedTitle: string;
  escapedMessage: string;
  bookProgress: string;
  caughtStatus: string;
  bookFound: string;
  batteryFound: string;
  controls: string;
}

export const LILY_3D_TRANSLATIONS: Record<Language, Lily3DStoryCopy> = {
  'pt-PT': {
    menuButton: 'DLC 3D · A Fuga de Lily',
    title: 'A FUGA DE LILY',
    subtitle: 'Pátio da escola · 14 livros · Sobrevive ao Fantasma do Zelador',
    start: 'Começar a fuga', quit: 'Desistir', restart: 'Tentar novamente',
    objective: 'Procura os 14 livros espalhados pelo pátio escolar. Recolhe-os antes que o Fantasma do Zelador te encontre.',
    introLines: [
      'Dois anos depois, os colegas de Lily abrem o livro amaldiçoado no pátio da Academia São Silvestre. O Fantasma do Zelador ergue-se das páginas e a noite cai sobre a escola.',
      'Lily está sozinha no pátio. Tem de encontrar os 14 livros e selar a maldição — mas alguma coisa já se move entre as árvores.',
    ],
    gameOverTitle: 'GAME OVER · LILY FOI APANHADA',
    gameOverMessage: 'O Fantasma do Zelador voltou a fechar a escola. A fuga falhou desta vez.',
    escapedTitle: 'A MALDIÇÃO ACABOU',
    escapedMessage: 'Com os 14 livros reunidos, Lily selou a maldição, deteve o Zelador novamente e conseguiu escapar da escola.',
    bookProgress: 'LIVROS', caughtStatus: 'O Fantasma do Zelador apanhou Lily!', bookFound: 'Livro recuperado', batteryFound: 'Pilha da lanterna encontrada',
    controls: 'WASD mover · rato olhar · E abrir portas / apanhar livros · F lanterna · Shift correr · H esconder · Esc pausa',
  },
  'pt-BR': {
    menuButton: 'DLC 3D · A Fuga de Lily', title: 'A FUGA DE LILY',
    subtitle: 'Pátio da escola · 14 livros · Sobreviva ao Fantasma do Zelador', start: 'Começar a fuga', quit: 'Desistir', restart: 'Tentar novamente',
    objective: 'Procure os 14 livros espalhados pelo pátio escolar. Recolha-os antes que o Fantasma do Zelador encontre você.',
    introLines: ['Dois anos depois, os colegas de Lily abrem o livro amaldiçoado no pátio da Academia São Silvestre. O Fantasma do Zelador se ergue das páginas e a noite cai sobre a escola.', 'Lily está sozinha no pátio. Ela precisa encontrar os 14 livros e selar a maldição — mas algo já se move entre as árvores.'],
    gameOverTitle: 'GAME OVER · LILY FOI CAPTURADA', gameOverMessage: 'O Fantasma do Zelador voltou a fechar a escola. A fuga falhou desta vez.',
    escapedTitle: 'A MALDIÇÃO ACABOU', escapedMessage: 'Com os 14 livros reunidos, Lily selou a maldição, deteve o Zelador novamente e conseguiu escapar da escola.',
    bookProgress: 'LIVROS', caughtStatus: 'O Fantasma do Zelador pegou Lily!', bookFound: 'Livro recuperado', batteryFound: 'Pilha da lanterna encontrada',
    controls: 'WASD mover · mouse olhar · E abrir portas / pegar livros · F lanterna · Shift correr · H esconder · Esc pausa',
  },
  es: {
    menuButton: 'DLC 3D · La huida de Lily', title: 'LA HUIDA DE LILY',
    subtitle: 'Patio escolar · 14 libros · Sobrevive al fantasma del Conserje', start: 'Comenzar la huida', quit: 'Abandonar', restart: 'Intentarlo de nuevo',
    objective: 'Busca los 14 libros por el patio de la escuela antes de que el fantasma del Conserje te encuentre.',
    introLines: ['Dos años después, los compañeros de Lily abren el libro maldito en el patio de la Academia São Silvestre. El fantasma del Conserje se alza de sus páginas y cae la noche.', 'Lily está sola en el patio. Debe encontrar los 14 libros y sellar la maldición, mientras algo se mueve entre los árboles…'],
    gameOverTitle: 'GAME OVER · LILY HA SIDO ATRAPADA', gameOverMessage: 'El fantasma del Conserje ha cerrado la escuela otra vez. La huida ha fallado.',
    escapedTitle: 'LA MALDICIÓN HA TERMINADO', escapedMessage: 'Con los 14 libros reunidos, Lily selló la maldición, volvió a detener al Conserje y logró escapar de la escuela.',
    bookProgress: 'LIBROS', caughtStatus: '¡El fantasma del Conserje atrapó a Lily!', bookFound: 'Libro recuperado', batteryFound: 'Pila de linterna encontrada',
    controls: 'WASD mover · ratón mirar · E abrir puertas / recoger libros · F linterna · Shift correr · H esconderse · Esc pausa',
  },
  fr: {
    menuButton: 'DLC 3D · La fuite de Lily', title: 'LA FUITE DE LILY',
    subtitle: 'Cour de l’école · 14 livres · Survivre au fantôme du Concierge', start: 'Commencer la fuite', quit: 'Abandonner', restart: 'Réessayer',
    objective: 'Retrouvez les 14 livres dans la cour avant que le fantôme du Concierge ne vous trouve.',
    introLines: ['Deux ans plus tard, les camarades de Lily ouvrent le livre maudit dans la cour de l’Académie São Silvestre. Le fantôme du Concierge se dresse hors des pages et la nuit tombe.', 'Lily est seule dans la cour. Elle doit retrouver les 14 livres et sceller la malédiction, tandis que quelque chose bouge entre les arbres…'],
    gameOverTitle: 'GAME OVER · LILY A ÉTÉ ATTRAPÉE', gameOverMessage: 'Le fantôme du Concierge a refermé l’école. La fuite a échoué cette fois.',
    escapedTitle: 'LA MALÉDICTION EST BRISÉE', escapedMessage: 'Avec les 14 livres réunis, Lily a scellé la malédiction, a de nouveau arrêté le Concierge et a réussi à s’échapper.',
    bookProgress: 'LIVRES', caughtStatus: 'Le fantôme du Concierge a attrapé Lily !', bookFound: 'Livre récupéré', batteryFound: 'Pile de lampe trouvée',
    controls: 'WASD se déplacer · souris regarder · E ouvrir / prendre les livres · F lampe · Shift courir · H se cacher · Échap pause',
  },
  en: {
    menuButton: '3D DLC · Lily’s Escape', title: 'LILY’S ESCAPE',
    subtitle: 'School courtyard · 14 books · Survive the Janitor Ghost', start: 'Begin the escape', quit: 'Give up', restart: 'Try again',
    objective: 'Search the school courtyard for all 14 books before the Janitor Ghost finds you.',
    introLines: ['Two years later, Lily’s classmates open the cursed book in São Silvestre Academy’s courtyard. The Janitor Ghost rises from its pages as night closes over the school.', 'Lily is alone in the courtyard. She must find all 14 books and seal the curse while something moves between the trees…'],
    gameOverTitle: 'GAME OVER · LILY WAS CAUGHT', gameOverMessage: 'The Janitor Ghost has sealed the school again. This escape attempt has failed.',
    escapedTitle: 'THE CURSE IS OVER', escapedMessage: 'With all 14 books gathered, Lily sealed the curse, contained the Janitor again, and escaped the school.',
    bookProgress: 'BOOKS', caughtStatus: 'The Janitor Ghost caught Lily!', bookFound: 'Book recovered', batteryFound: 'Flashlight battery found',
    controls: 'WASD move · mouse look · E open doors / collect books · F flashlight · Shift sprint · H hide · Esc pause',
  },
  it: {
    menuButton: 'DLC 3D · La fuga di Lily', title: 'LA FUGA DI LILY',
    subtitle: 'Cortile della scuola · 14 libri · Sopravvivi al fantasma del Bidello', start: 'Inizia la fuga', quit: 'Rinuncia', restart: 'Riprova',
    objective: 'Cerca i 14 libri nel cortile prima che il fantasma del Bidello ti trovi.',
    introLines: ['Due anni dopo, i compagni di Lily aprono il libro maledetto nel cortile dell’Accademia São Silvestre. Il fantasma del Bidello si alza dalle pagine e cala la notte.', 'Lily è sola nel cortile. Deve trovare tutti e 14 i libri e sigillare la maledizione, mentre qualcosa si muove tra gli alberi…'],
    gameOverTitle: 'GAME OVER · LILY È STATA CATTURATA', gameOverMessage: 'Il fantasma del Bidello ha sigillato di nuovo la scuola. Questa fuga è fallita.',
    escapedTitle: 'LA MALEDIZIONE È FINITA', escapedMessage: 'Con tutti i 14 libri, Lily ha sigillato la maledizione, fermato di nuovo il Bidello ed è riuscita a fuggire.',
    bookProgress: 'LIBRI', caughtStatus: 'Il fantasma del Bidello ha catturato Lily!', bookFound: 'Libro recuperato', batteryFound: 'Batteria della torcia trovata',
    controls: 'WASD muovi · mouse visuale · E apri / raccogli libri · F torcia · Shift corri · H nasconditi · Esc pausa',
  },
  'zh-CN': {
    menuButton: '3D DLC · 莉莉逃生', title: '莉莉逃生',
    subtitle: '学校庭院 · 14本书 · 躲避校工幽灵', start: '开始逃生', quit: '放弃', restart: '重新尝试',
    objective: '在校工幽灵找到你之前，搜遍庭院找齐14本书。',
    introLines: ['两年后，莉莉的同学在圣西尔维斯特学院庭院打开了那本诅咒之书。校工幽灵从书页中升起，夜幕笼罩校园。', '莉莉独自困在庭院里。她必须找齐14本书并封印诅咒，而树影间似乎有什么正在移动……'],
    gameOverTitle: '游戏结束 · 莉莉被抓住了', gameOverMessage: '校工幽灵再次封锁了学校。这次逃跑失败了。',
    escapedTitle: '诅咒终结', escapedMessage: '找齐14本书后，莉莉封印了诅咒，再次制伏校工，并成功逃离学校。',
    bookProgress: '书籍', caughtStatus: '校工幽灵抓住了莉莉！', bookFound: '已找到一本书', batteryFound: '找到手电筒电池',
    controls: 'WASD移动 · 鼠标视角 · E开门/拾取书本 · F手电筒 · Shift奔跑 · H躲藏 · Esc暂停',
  },
};
