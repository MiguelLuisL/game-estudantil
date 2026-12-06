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
    subtitle: 'Dois anos depois · 6 pisos · Sobrevive ao Zelador',
    start: 'Começar a fuga', quit: 'Desistir', restart: 'Tentar novamente',
    objective: 'Encontra os 14 livros espalhados pelos seis pisos da escola para acabar com a maldição e deter o Zelador.',
    introLines: [
      'Dois anos depois, os colegas de Lily encontram um livro amaldiçoado na Academia São Silvestre e abrem-no. O espírito do Zelador é libertado das suas páginas e volta a percorrer os corredores.',
      'Lily ficou presa lá dentro. Para escapar e acabar com a maldição, terá de recuperar 14 livros antigos. O Zelador já a está a seguir…',
    ],
    gameOverTitle: 'GAME OVER · LILY FOI APANHADA',
    gameOverMessage: 'O Zelador voltou a fechar a escola. A fuga falhou desta vez.',
    escapedTitle: 'A MALDIÇÃO ACABOU',
    escapedMessage: 'Com os 14 livros reunidos, Lily selou a maldição, deteve o Zelador novamente e conseguiu escapar da escola.',
    bookProgress: 'LIVROS', caughtStatus: 'O Zelador apanhou Lily!', bookFound: 'Livro recuperado', batteryFound: 'Pilha da lanterna encontrada',
    controls: 'WASD mover · rato olhar · E abrir portas / apanhar livros · F lanterna · Shift correr · H esconder · Esc pausa',
  },
  'pt-BR': {
    menuButton: 'DLC 3D · A Fuga de Lily', title: 'A FUGA DE LILY',
    subtitle: 'Dois anos depois · 6 pisos · Sobrevive ao Zelador', start: 'Começar a fuga', quit: 'Desistir', restart: 'Tentar novamente',
    objective: 'Encontre os 14 livros espalhados pelos seis andares da escola para acabar com a maldição e deter o Zelador.',
    introLines: ['Dois anos depois, os colegas de Lily encontram um livro amaldiçoado na Academia São Silvestre e o abrem. O espírito do Zelador é libertado de suas páginas.', 'O espírito do Zelador está solto outra vez e persegue Lily pelos corredores enquanto ela fica presa na escola.', 'Lily precisa recuperar 14 livros antigos para escapar e acabar com a maldição. O Zelador já está atrás dela…'],
    gameOverTitle: 'GAME OVER · LILY FOI CAPTURADA', gameOverMessage: 'O Zelador voltou a fechar a escola. A fuga falhou desta vez.',
    escapedTitle: 'A MALDIÇÃO ACABOU', escapedMessage: 'Com os 14 livros reunidos, Lily selou a maldição, deteve o Zelador novamente e conseguiu escapar da escola.',
    bookProgress: 'LIVROS', caughtStatus: 'O Zelador pegou Lily!', bookFound: 'Livro recuperado', batteryFound: 'Pilha da lanterna encontrada',
    controls: 'WASD mover · mouse olhar · E abrir portas / pegar livros · F lanterna · Shift correr · H esconder · Esc pausa',
  },
  es: {
    menuButton: 'DLC 3D · La huida de Lily', title: 'LA HUIDA DE LILY',
    subtitle: 'Dos años después · 6 pisos · Sobrevive al Conserje', start: 'Comenzar la huida', quit: 'Abandonar', restart: 'Intentarlo de nuevo',
    objective: 'Encuentra los 14 libros repartidos por los seis pisos de la escuela para acabar con la maldición y detener al Conserje.',
    introLines: ['Dos años después, los compañeros de Lily encuentran un libro maldito en la Academia São Silvestre y lo abren. El espíritu del Conserje queda libre de sus páginas.', 'El Conserje vuelve a acechar los pasillos mientras Lily queda atrapada en la escuela.', 'Lily ha quedado atrapada. Para escapar y acabar con la maldición, debe recuperar 14 libros antiguos. El Conserje ya la sigue…'],
    gameOverTitle: 'GAME OVER · LILY HA SIDO ATRAPADA', gameOverMessage: 'El Conserje ha vuelto a cerrar la escuela. Esta vez la huida ha fallado.',
    escapedTitle: 'LA MALDICIÓN HA TERMINADO', escapedMessage: 'Con los 14 libros reunidos, Lily selló la maldición, volvió a detener al Conserje y logró escapar de la escuela.',
    bookProgress: 'LIBROS', caughtStatus: '¡El Conserje atrapó a Lily!', bookFound: 'Libro recuperado', batteryFound: 'Pila de linterna encontrada',
    controls: 'WASD mover · ratón mirar · E abrir puertas / recoger libros · F linterna · Shift correr · H esconderse · Esc pausa',
  },
  fr: {
    menuButton: 'DLC 3D · La fuite de Lily', title: 'LA FUITE DE LILY',
    subtitle: 'Deux ans plus tard · 6 étages · Survivre au Concierge', start: 'Commencer la fuite', quit: 'Abandonner', restart: 'Réessayer',
    objective: 'Retrouvez les 14 livres dans les six étages de l’école pour briser la malédiction et arrêter le Concierge.',
    introLines: ['Deux ans plus tard, les camarades de Lily trouvent un livre maudit à l’Académie São Silvestre et l’ouvrent. Le fantôme du Concierge est libéré de ses pages.', 'Le Concierge hante de nouveau les couloirs tandis que Lily est piégée dans l’école.', 'Lily est piégée à l’intérieur. Pour s’échapper et briser la malédiction, elle doit retrouver 14 livres anciens. Le Concierge la suit déjà…'],
    gameOverTitle: 'GAME OVER · LILY A ÉTÉ ATTRAPÉE', gameOverMessage: 'Le Concierge a refermé l’école. La fuite a échoué cette fois.',
    escapedTitle: 'LA MALÉDICTION EST BRISÉE', escapedMessage: 'Avec les 14 livres réunis, Lily a scellé la malédiction, a de nouveau arrêté le Concierge et a réussi à s’échapper.',
    bookProgress: 'LIVRES', caughtStatus: 'Le Concierge a attrapé Lily !', bookFound: 'Livre récupéré', batteryFound: 'Pile de lampe trouvée',
    controls: 'WASD se déplacer · souris regarder · E ouvrir / prendre les livres · F lampe · Shift courir · H se cacher · Échap pause',
  },
  en: {
    menuButton: '3D DLC · Lily’s Escape', title: 'LILY’S ESCAPE',
    subtitle: 'Two years later · Six floors · Survive the Janitor', start: 'Begin the escape', quit: 'Give up', restart: 'Try again',
    objective: 'Find all 14 books across the school’s six floors to end the curse and contain the Janitor again.',
    introLines: ['Two years later, Lily’s classmates find a cursed book inside São Silvestre Academy and open it. The Janitor’s ghost is released from its pages.', 'He is loose in the school again, stalking the corridors while Lily is trapped inside.', 'Lily is trapped inside. To escape and end the curse, she must recover 14 old books. The Janitor is already following her…'],
    gameOverTitle: 'GAME OVER · LILY WAS CAUGHT', gameOverMessage: 'The Janitor has sealed the school again. This escape attempt has failed.',
    escapedTitle: 'THE CURSE IS OVER', escapedMessage: 'With all 14 books gathered, Lily sealed the curse, contained the Janitor again, and escaped the school.',
    bookProgress: 'BOOKS', caughtStatus: 'The Janitor caught Lily!', bookFound: 'Book recovered', batteryFound: 'Flashlight battery found',
    controls: 'WASD move · mouse look · E open doors / collect books · F flashlight · Shift sprint · H hide · Esc pause',
  },
  it: {
    menuButton: 'DLC 3D · La fuga di Lily', title: 'LA FUGA DI LILY',
    subtitle: 'Due anni dopo · 6 piani · Sopravvivi al Bidello', start: 'Inizia la fuga', quit: 'Rinuncia', restart: 'Riprova',
    objective: 'Trova i 14 libri sparsi sui sei piani della scuola per spezzare la maledizione e fermare il Bidello.',
    introLines: ['Due anni dopo, i compagni di Lily trovano un libro maledetto all’Accademia São Silvestre e lo aprono. Il fantasma del Bidello viene liberato dalle sue pagine.', 'Il Bidello è tornato a infestare i corridoi mentre Lily è intrappolata nella scuola.', 'Lily è intrappolata. Per fuggire e porre fine alla maledizione, deve recuperare 14 libri antichi. Il Bidello la sta già seguendo…'],
    gameOverTitle: 'GAME OVER · LILY È STATA CATTURATA', gameOverMessage: 'Il Bidello ha sigillato di nuovo la scuola. Questa fuga è fallita.',
    escapedTitle: 'LA MALEDIZIONE È FINITA', escapedMessage: 'Con tutti i 14 libri, Lily ha sigillato la maledizione, fermato di nuovo il Bidello ed è riuscita a fuggire.',
    bookProgress: 'LIBRI', caughtStatus: 'Il Bidello ha catturato Lily!', bookFound: 'Libro recuperato', batteryFound: 'Batteria della torcia trovata',
    controls: 'WASD muovi · mouse visuale · E apri / raccogli libri · F torcia · Shift corri · H nasconditi · Esc pausa',
  },
  'zh-CN': {
    menuButton: '3D DLC · 莉莉逃生', title: '莉莉逃生',
    subtitle: '两年后 · 六层楼 · 躲避校工', start: '开始逃生', quit: '放弃', restart: '重新尝试',
    objective: '在学校六层楼中找齐14本书，解除诅咒并再次制伏校工。',
    introLines: ['两年后，莉莉的同学在圣西尔维斯特学院找到一本被诅咒的书并将其打开，校工的鬼魂从书页中重获自由。', '校工的鬼魂再次徘徊在走廊里，而莉莉被困在学校中。', '莉莉被困在学校里。她必须找回14本旧书才能逃出去并终结诅咒。校工已经开始追踪她……'],
    gameOverTitle: '游戏结束 · 莉莉被抓住了', gameOverMessage: '校工再次封锁了学校。这次逃跑失败了。',
    escapedTitle: '诅咒终结', escapedMessage: '找齐14本书后，莉莉封印了诅咒，再次制伏校工，并成功逃离学校。',
    bookProgress: '书籍', caughtStatus: '校工抓住了莉莉！', bookFound: '已找到一本书', batteryFound: '找到手电筒电池',
    controls: 'WASD移动 · 鼠标视角 · E开门/拾取书本 · F手电筒 · Shift奔跑 · H躲藏 · Esc暂停',
  },
};
