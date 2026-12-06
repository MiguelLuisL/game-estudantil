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
  controls: string;
}

export const LILY_3D_TRANSLATIONS: Record<Language, Lily3DStoryCopy> = {
  'pt-PT': {
    menuButton: 'Jogo extra 3D · A Fuga de Lily',
    title: 'A FUGA DE LILY',
    subtitle: 'Dois anos depois · A escola voltou a abrir as portas',
    start: 'Começar a fuga', quit: 'Desistir', restart: 'Tentar novamente',
    objective: 'Encontra os 14 livros espalhados pela escola para quebrar a nova maldição.',
    introLines: [
      'Dois anos depois dos acontecimentos na Academia São Silvestre, a escola voltou a mergulhar no silêncio.',
      'Um aluno encontrou uma forma de libertar o Zelador. Agora, ele percorre novamente os corredores à procura de uma vítima.',
      'Lily ficou presa lá dentro. Para escapar e acabar com a maldição, terá de recuperar 14 livros antigos. O Zelador já a está a seguir…',
    ],
    gameOverTitle: 'GAME OVER · LILY FOI APANHADA',
    gameOverMessage: 'O Zelador voltou a fechar a escola. A fuga falhou desta vez.',
    escapedTitle: 'A MALDIÇÃO ACABOU',
    escapedMessage: 'Com os 14 livros reunidos, Lily selou a maldição, deteve o Zelador novamente e conseguiu escapar da escola.',
    bookProgress: 'LIVROS', caughtStatus: 'O Zelador apanhou Lily!', bookFound: 'Livro recuperado',
    controls: 'WASD mover · rato olhar · E abrir portas / apanhar livros · F lanterna · Shift correr · H esconder · Esc pausa',
  },
  'pt-BR': {
    menuButton: 'Jogo extra 3D · A Fuga de Lily', title: 'A FUGA DE LILY',
    subtitle: 'Dois anos depois · A escola voltou a abrir as portas', start: 'Começar a fuga', quit: 'Desistir', restart: 'Tentar novamente',
    objective: 'Encontre os 14 livros espalhados pela escola para quebrar a nova maldição.',
    introLines: ['Dois anos depois dos acontecimentos na Academia São Silvestre, a escola voltou ao silêncio.', 'Um aluno encontrou uma forma de libertar o Zelador. Agora, ele percorre novamente os corredores à procura de uma vítima.', 'Lily ficou presa lá dentro. Para escapar e acabar com a maldição, terá de recuperar 14 livros antigos. O Zelador já a está seguindo…'],
    gameOverTitle: 'GAME OVER · LILY FOI CAPTURADA', gameOverMessage: 'O Zelador voltou a fechar a escola. A fuga falhou desta vez.',
    escapedTitle: 'A MALDIÇÃO ACABOU', escapedMessage: 'Com os 14 livros reunidos, Lily selou a maldição, deteve o Zelador novamente e conseguiu escapar da escola.',
    bookProgress: 'LIVROS', caughtStatus: 'O Zelador pegou Lily!', bookFound: 'Livro recuperado',
    controls: 'WASD mover · mouse olhar · E abrir portas / pegar livros · F lanterna · Shift correr · H esconder · Esc pausa',
  },
  es: {
    menuButton: 'Extra 3D · La huida de Lily', title: 'LA HUIDA DE LILY',
    subtitle: 'Dos años después · La escuela vuelve a abrir sus puertas', start: 'Comenzar la huida', quit: 'Abandonar', restart: 'Intentarlo de nuevo',
    objective: 'Encuentra los 14 libros repartidos por la escuela para romper la nueva maldición.',
    introLines: ['Dos años después de los sucesos en la Academia São Silvestre, la escuela vuelve a quedar en silencio.', 'Un alumno encontró la forma de liberar al Conserje. Ahora vuelve a recorrer los pasillos en busca de una víctima.', 'Lily ha quedado atrapada. Para escapar y acabar con la maldición, debe recuperar 14 libros antiguos. El Conserje ya la sigue…'],
    gameOverTitle: 'GAME OVER · LILY HA SIDO ATRAPADA', gameOverMessage: 'El Conserje ha vuelto a cerrar la escuela. Esta vez la huida ha fallado.',
    escapedTitle: 'LA MALDICIÓN HA TERMINADO', escapedMessage: 'Con los 14 libros reunidos, Lily selló la maldición, volvió a detener al Conserje y logró escapar de la escuela.',
    bookProgress: 'LIBROS', caughtStatus: '¡El Conserje atrapó a Lily!', bookFound: 'Libro recuperado',
    controls: 'WASD mover · ratón mirar · E abrir puertas / recoger libros · F linterna · Shift correr · H esconderse · Esc pausa',
  },
  fr: {
    menuButton: 'Extra 3D · La fuite de Lily', title: 'LA FUITE DE LILY',
    subtitle: 'Deux ans plus tard · L’école a rouvert ses portes', start: 'Commencer la fuite', quit: 'Abandonner', restart: 'Réessayer',
    objective: 'Retrouvez les 14 livres cachés dans l’école pour briser la nouvelle malédiction.',
    introLines: ['Deux ans après les événements de l’Académie São Silvestre, le silence est retombé sur l’école.', 'Un élève a trouvé le moyen de libérer le Concierge. Il arpente de nouveau les couloirs à la recherche d’une victime.', 'Lily est piégée à l’intérieur. Pour s’échapper et briser la malédiction, elle doit retrouver 14 livres anciens. Le Concierge la suit déjà…'],
    gameOverTitle: 'GAME OVER · LILY A ÉTÉ ATTRAPÉE', gameOverMessage: 'Le Concierge a refermé l’école. La fuite a échoué cette fois.',
    escapedTitle: 'LA MALÉDICTION EST BRISÉE', escapedMessage: 'Avec les 14 livres réunis, Lily a scellé la malédiction, a de nouveau arrêté le Concierge et a réussi à s’échapper.',
    bookProgress: 'LIVRES', caughtStatus: 'Le Concierge a attrapé Lily !', bookFound: 'Livre récupéré',
    controls: 'WASD se déplacer · souris regarder · E ouvrir / prendre les livres · F lampe · Shift courir · H se cacher · Échap pause',
  },
  en: {
    menuButton: '3D Extra Game · Lily’s Escape', title: 'LILY’S ESCAPE',
    subtitle: 'Two years later · The school has opened its doors again', start: 'Begin the escape', quit: 'Give up', restart: 'Try again',
    objective: 'Find all 14 books hidden across the school to break the new curse.',
    introLines: ['Two years after the events at São Silvestre Academy, silence has fallen over the school again.', 'A student found a way to release the Janitor. He is back in the corridors, searching for someone to hunt.', 'Lily is trapped inside. To escape and end the curse, she must recover 14 old books. The Janitor is already following her…'],
    gameOverTitle: 'GAME OVER · LILY WAS CAUGHT', gameOverMessage: 'The Janitor has sealed the school again. This escape attempt has failed.',
    escapedTitle: 'THE CURSE IS OVER', escapedMessage: 'With all 14 books gathered, Lily sealed the curse, contained the Janitor again, and escaped the school.',
    bookProgress: 'BOOKS', caughtStatus: 'The Janitor caught Lily!', bookFound: 'Book recovered',
    controls: 'WASD move · mouse look · E open doors / collect books · F flashlight · Shift sprint · H hide · Esc pause',
  },
  it: {
    menuButton: 'Extra 3D · La fuga di Lily', title: 'LA FUGA DI LILY',
    subtitle: 'Due anni dopo · La scuola ha riaperto le porte', start: 'Inizia la fuga', quit: 'Rinuncia', restart: 'Riprova',
    objective: 'Trova i 14 libri nascosti nella scuola per spezzare la nuova maledizione.',
    introLines: ['Due anni dopo gli eventi all’Accademia São Silvestre, il silenzio è tornato nella scuola.', 'Uno studente ha trovato il modo di liberare il Bidello. Ora percorre di nuovo i corridoi in cerca di una vittima.', 'Lily è intrappolata. Per fuggire e porre fine alla maledizione, deve recuperare 14 libri antichi. Il Bidello la sta già seguendo…'],
    gameOverTitle: 'GAME OVER · LILY È STATA CATTURATA', gameOverMessage: 'Il Bidello ha sigillato di nuovo la scuola. Questa fuga è fallita.',
    escapedTitle: 'LA MALEDIZIONE È FINITA', escapedMessage: 'Con tutti i 14 libri, Lily ha sigillato la maledizione, fermato di nuovo il Bidello ed è riuscita a fuggire.',
    bookProgress: 'LIBRI', caughtStatus: 'Il Bidello ha catturato Lily!', bookFound: 'Libro recuperato',
    controls: 'WASD muovi · mouse visuale · E apri / raccogli libri · F torcia · Shift corri · H nasconditi · Esc pausa',
  },
  'zh-CN': {
    menuButton: '3D额外游戏 · 莉莉逃生', title: '莉莉逃生',
    subtitle: '两年后 · 学校再次敞开大门', start: '开始逃生', quit: '放弃', restart: '重新尝试',
    objective: '在学校中找到全部14本书，解除新的诅咒。',
    introLines: ['圣西尔维斯特学院事件两年后，学校再次陷入寂静。', '一名学生找到了释放校工的方法。他又回到了走廊，寻找新的猎物。', '莉莉被困在学校里。她必须找回14本旧书才能逃出去并终结诅咒。校工已经开始追踪她……'],
    gameOverTitle: '游戏结束 · 莉莉被抓住了', gameOverMessage: '校工再次封锁了学校。这次逃跑失败了。',
    escapedTitle: '诅咒终结', escapedMessage: '找齐14本书后，莉莉封印了诅咒，再次制伏校工，并成功逃离学校。',
    bookProgress: '书籍', caughtStatus: '校工抓住了莉莉！', bookFound: '已找到一本书',
    controls: 'WASD移动 · 鼠标视角 · E开门/拾取书本 · F手电筒 · Shift奔跑 · H躲藏 · Esc暂停',
  },
};
