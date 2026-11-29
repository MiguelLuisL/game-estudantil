import { Difficulty, ExtraChapterId, Language } from '../types/game';

export interface ExtraChapterMeta {
  id: ExtraChapterId;
  recommendedDifficulty: Difficulty;
  libraryFloors: number;
  secretsTotal: number;
}

export const EXTRA_CHAPTERS: ExtraChapterMeta[] = [
  {
    id: 'extra_yumo_request',
    recommendedDifficulty: 'medium',
    libraryFloors: 9,
    secretsTotal: 4,
  },
  {
    id: 'extra_missing_1985',
    recommendedDifficulty: 'medium',
    libraryFloors: 2,
    secretsTotal: 3,
  },
  {
    id: 'extra_year_1984',
    recommendedDifficulty: 'hard',
    libraryFloors: 4,
    secretsTotal: 3,
  },
  {
    id: 'extra_the_move',
    recommendedDifficulty: 'hard',
    libraryFloors: 2,
    secretsTotal: 1,
  },
];

export interface ExtraChapterCopy {
  chapterTag: string;
  title: string;
  subtitle: string;
  description: string;
  objectiveHud: string;
  introLines: string[];
  victoryTitle: string;
  victorySubtitle: string;
  victoryEpilogue: string;
  homeReflection: string;
  bellNote: string;
}

export interface ExtraTranslationDict {
  menuButton: string;
  menuTag: string;
  menuLockedTag: string;
  menuUnlockedTag: string;
  screenTitle: string;
  screenSubtitle: string;
  lockedTitle: string;
  lockedDesc: string;
  quickEndingsWarning: string;
  trueEndingLabel: string;
  quickEndingsLabel: string;
  playButton: string;
  continueButton: string;
  savedCheckpointLabel: string;
  replayButton: string;
  completedBadge: string;
  bestTimeLabel: string;
  difficultyLabel: string;
  floorsLabel: string;
  objectiveLabel: string;
  secretsFoundLabel: string;
  victoryBadge: string;
  backToExtraMenu: string;
  chapters: Record<ExtraChapterId, ExtraChapterCopy>;
}

export const EXTRA_TRANSLATIONS: Record<Language, ExtraTranslationDict> = {
  'pt-PT': {
    menuButton: 'História Extra',
    menuTag: '4 Caps.',
    menuLockedTag: 'Bloqueado',
    menuUnlockedTag: 'Liberado',
    screenTitle: 'História Extra · Capítulos da Escola',
    screenSubtitle: 'Histórias paralelas e segredos vividos nos corredores originais da academia.',
    lockedTitle: 'História Extra Bloqueada',
    lockedDesc:
      'Para liberar a História Extra, precisas de concluir o Final Verdadeiro (Final Secreto — A Verdade da Fundação) ao purificar o Santuário e abrir o Portão Principal com a verdade.',
    quickEndingsWarning:
      'Aviso: Finais rápidos (Terraço com Pé-de-Cabra, Pacto Carmesim ou fugas sem purificar a maldição) NÃO contam para liberar a História Extra.',
    trueEndingLabel: 'Final Verdadeiro (Obrigatório)',
    quickEndingsLabel: 'Finais rápidos concluídos (não desbloqueiam)',
    playButton: 'Jogar Capítulo',
    continueButton: 'Continuar Capítulo',
    savedCheckpointLabel: 'Progresso guardado',
    replayButton: 'Jogar Novamente',
    completedBadge: 'Concluído',
    bestTimeLabel: 'Melhor Tempo',
    difficultyLabel: 'Dificuldade',
    floorsLabel: 'Biblioteca Oculta',
    objectiveLabel: 'Objetivo',
    secretsFoundLabel: 'Segredos descobertos',
    victoryBadge: 'Capítulo Concluído',
    backToExtraMenu: 'Voltar à História Extra',
    chapters: {
      extra_yumo_request: {
        chapterTag: 'Capítulo 1',
        title: 'O Pedido de Yumo',
        subtitle: 'Piso 3 · A Biblioteca Oculta de 9 Pisos',
        description:
          'Regressas ao 3.º Piso da escola, mas os acessos ao 1.º e 2.º pisos estão completamente bloqueados. A Yumo pede-te ajuda para encontrar o Livro de Maldições no 9.º e último piso de uma biblioteca oculta. O perseguidor regressa e o nosso tempo não pára — enfrenta enigmas, salas secretas e sustos imprevisíveis antes do sino tocar.',
        objectiveHud: 'Livro de Maldições (Piso 9/9) → Entregar à Yumo',
        introLines: [
          'Precisas de encontrar o livro amaldiçoado para quebrar uma maldição que ficou para trás.',
          'O que terei de fazer para o encontrar?',
          'Terás de ir à biblioteca oculta. O nosso tempo não pára...',
        ],
        victoryTitle: 'O Despertar ao Som do Sino',
        victorySubtitle: 'Regresso a Casa',
        victoryEpilogue:
          'Entregaste o Livro de Maldições à Yumo a tempo. Com lágrimas de alívio, ela agradeceu-te por nunca a deixares sozinha naquela escuridão. No instante em que o sino da escola ecoou pelos corredores, tudo se dissolveu em luz.',
        bellNote: 'O sino da escola tocou... e abriste os olhos na tua própria cama.',
        homeReflection:
          'Acordei no meu quarto, com o coração a bater forte e o eco distante do sino ainda nos ouvidos. Terá sido um pesadelo nascido daquela escola... ou a última súplica real da Yumo? Olho pela janela para a madrugada fria, sabendo que jamais esquecerei os nove pisos daquela biblioteca.',
      },
      extra_missing_1985: {
        chapterTag: 'Capítulo 2',
        title: 'Desaparecido de 1985',
        subtitle: '26 de Outubro de 1985 · Memória a Preto e Branco',
        description:
          'Entras na pele de Sebastian, um estudante de cabelos loiros e olhos azuis — o quarto desaparecido da escola. Preso nos corredores antigos de 1985 sob uma memória sombria a preto e branco, foge do perseguidor por áreas inéditas do 1.º piso, salas de enigmas, passagens secretas e sustos sinistros enquanto recolhes páginas sobre os acontecimentos de 1984.',
        objectiveHud: 'Sobreviver a 26 de Outubro de 1985',
        introLines: [],
        victoryTitle: 'Fuga Pela Janela · Final Alternativo',
        victorySubtitle: 'Sobrevivente de 1985',
        victoryEpilogue:
          'Com todas as seis páginas do diário de 1984 em mãos, Sebastian descobriu a verdade sobre o pacto do zelador e evitou a emboscada mortal no 2.º piso, lançando-se pela janela para a noite fria de Outubro ainda com vida.',
        bellNote: 'A janela abriu-se para o pátio escuro de 26 de Outubro de 1985...',
        homeReflection:
          'Consegui escapar por aquela janela antes que aqueles olhos vermelhos me apanhassem no corredor. Corri para fora dos muros sem olhar para trás, apertando contra o peito as seis páginas sobre 1984 — a prova viva do que se esconde dentro desta escola.',
      },
      extra_year_1984: {
        chapterTag: 'Capítulo 3',
        title: 'Ano de 1984',
        subtitle: 'Outono de 1984 · O Primeiro Desaparecido',
        description:
          'Vive a noite tempestuosa de Outono de 1984 na pele de Mateus, o primeiro aluno a desaparecer na Academia São Silvestre. Testemunha o ritual atrás do retrato da Direção, desce à cave onde o guarda-noturno perde o rosto, sela a espada sob a fonte do 3.º piso e corre até ao último portão no clímax desta tragédia canónica.',
        objectiveHud: 'Desvendar 1984 e alcançar o Último Portão',
        introLines: [],
        victoryTitle: 'Antes do Último Portão',
        victorySubtitle: 'Outono de 1984 · Memória Eterna',
        victoryEpilogue:
          'Mateus sobreviveu ao ritual da Direção, testemunhou o nascimento do Vigilante sem rosto na cave, ocultou a espada do cavaleiro no 3.º piso e vislumbrou o futuro no Grande Espelho — mas caiu a escassos passos da chuva livre no Último Portão.',
        bellNote: 'A chuva gelada de 1984 caiu sobre as correntes do portão encerrado...',
        homeReflection:
          'Caí antes de chegar ao último portão... Mas deixei a espada escondida sob a fonte e o meu eco gravado no espelho do 4.º piso. Um dia alguém há de cruzar o vidro, ler os cinco atos e purificar esta escola por nós.',
      },
      extra_the_move: {
        chapterTag: 'Capítulo 4',
        title: 'A Mudança',
        subtitle: 'Duelo RPG no 2.º Piso · Rumo a Lake Street',
        description:
          'Em vésperas da mudança para Lake Street, forças sobrenaturais teletransportam-te de volta ao 2.º piso da escola. O espírito de Yumo traz a Espada Purificadora para um duelo RPG tático e exigente contra o Vigilante — vence-o para selar a lenda da escola para sempre e parte de carro ao amanhecer.',
        objectiveHud: 'Derrotar o Vigilante no 2.º Piso e partir para Lake Street',
        introLines: [],
        victoryTitle: 'Rumo a Lake Street',
        victorySubtitle: 'Amanhecer de Paz',
        victoryEpilogue:
          'Com a Espada Purificadora entregue pelo espírito da Yumo, derrotaste o Vigilante Sem Rosto em combate. Teletransportado de volta a casa na manhã ensolarada, desceste as escadas ao chamado da tua mãe e partiste de carro para a nova cidade.',
        bellNote: 'A escola ficou para trás como uma lenda... enquanto o carro segue estrada fora para Lake Street.',
        homeReflection: 'Tenho que me preparar para os novos desafios',
      },
    },
  },
  'pt-BR': {
    menuButton: 'História Extra',
    menuTag: '4 Caps.',
    menuLockedTag: 'Bloqueado',
    menuUnlockedTag: 'Liberado',
    screenTitle: 'História Extra · Capítulos da Escola',
    screenSubtitle: 'Histórias paralelas e segredos vividos nos corredores originais da escola.',
    lockedTitle: 'História Extra Bloqueada',
    lockedDesc:
      'Para liberar a História Extra, você precisa completar o Final Verdadeiro (Final Secreto — A Verdade da Fundação), purificando o Santuário e abrindo o Portão Principal pela verdade.',
    quickEndingsWarning:
      'Atenção: Finais rápidos (Terraço com Pé-de-Cabra, Pacto Carmesim ou fugas sem purificar) NÃO contam para liberar a História Extra.',
    trueEndingLabel: 'Final Verdadeiro (Obrigatório)',
    quickEndingsLabel: 'Finais rápidos feitos (não liberam)',
    playButton: 'Jogar Capítulo',
    continueButton: 'Continuar Capítulo',
    savedCheckpointLabel: 'Progresso salvo',
    replayButton: 'Jogar Novamente',
    completedBadge: 'Concluído',
    bestTimeLabel: 'Melhor Tempo',
    difficultyLabel: 'Dificuldade',
    floorsLabel: 'Biblioteca Oculta',
    objectiveLabel: 'Objetivo',
    secretsFoundLabel: 'Segredos descobertos',
    victoryBadge: 'Capítulo Concluído',
    backToExtraMenu: 'Voltar à História Extra',
    chapters: {
      extra_yumo_request: {
        chapterTag: 'Capítulo 1',
        title: 'O Pedido de Yumo',
        subtitle: '3.º Andar · A Biblioteca Oculta de 9 Andares',
        description:
          'Você retorna ao 3.º andar da escola, mas os acessos ao 1.º e 2.º andares estão bloqueados. Yumo pede ajuda para encontrar o Livro de Maldições no 9.º e último andar de uma biblioteca oculta. O perseguidor retorna e o tempo não para — supere enigmas, locais secretos e sustos aleatórios até o sinal tocar.',
        objectiveHud: 'Livro de Maldições (Andar 9/9) → Entregar para Yumo',
        introLines: [
          'Você precisa encontrar o livro amaldiçoado para quebrar uma maldição que ficou para trás.',
          'O que eu terei que fazer?',
          'Você terá que ir à biblioteca oculta. O nosso tempo não para...',
        ],
        victoryTitle: 'O Despertar ao Som do Sinal',
        victorySubtitle: 'De Volta ao Quarto',
        victoryEpilogue:
          'Você entregou o Livro de Maldições para Yumo antes que fosse tarde. Ela agradeceu sinceramente pela sua coragem. Assim que o sinal escolar ressoou pelos corredores, a escuridão se partiu em claridade.',
        bellNote: 'O sinal da escola tocou... e você acordou em casa.',
        homeReflection:
          'Acordei em casa com o coração acelerado e o eco do sinal escolar ainda vibrando na memória. Tudo parecia assustadoramente real — os nove andares, o perseguidor, o agradecimento da Yumo. Mesmo seguro no meu quarto, sei que aquela escola ainda guarda sombras que não esquecerei.',
      },
      extra_missing_1985: {
        chapterTag: 'Capítulo 2',
        title: 'Desaparecido de 1985',
        subtitle: '26 de Outubro de 1985 · Memória em Preto e Branco',
        description:
          'Jogue como Sebastian, um jovem de cabelos loiros e olhos azuis — o quarto desaparecido da história. Preso na escola de 1985 dentro de uma memória sombria em preto e branco, fuja do perseguidor por áreas inéditas do 1.º andar, salas com enigmas, locais secretos e sustos aleatórios enquanto coleta páginas sobre 1984.',
        objectiveHud: 'Sobreviver a 26 de Outubro de 1985',
        introLines: [],
        victoryTitle: 'Fuga Pela Janela · Final Alternativo',
        victorySubtitle: 'Sobrevivente de 1985',
        victoryEpilogue:
          'Com todas as seis páginas do diário de 1984 reunidas, Sebastian evitou o destino fatal no 2.º andar e saltou pela janela para a noite fria de 26 de Outubro de 1985 com vida.',
        bellNote: 'A janela se abriu para o pátio escuro de 1985...',
        homeReflection:
          'Escapei por aquela janela antes que aqueles olhos vermelhos me alcançassem no corredor. Levo comigo as seis páginas sobre 1984 e a certeza terrível de quem realmente controla os horrores daquela escola.',
      },
      extra_year_1984: {
        chapterTag: 'Capítulo 3',
        title: 'Ano de 1984',
        subtitle: 'Outono de 1984 · O Primeiro Desaparecido',
        description:
          'Reviva a noite de tempestade no Outono de 1984 como Mateus, o primeiro aluno a desaparecer na academia. Testemunhe o ritual oculto atrás do retrato da Direção, desça ao porão onde o vigia perde o rosto, sele a espada na fonte do 3.º andar e lute até o último portão.',
        objectiveHud: 'Sobreviver a 1984 até o Último Portão',
        introLines: [],
        victoryTitle: 'Antes do Último Portão',
        victorySubtitle: 'Outono de 1984 · Memória Eterna',
        victoryEpilogue:
          'Mateus enfrentou o ritual da Direção, presenciou o nascimento do Vigia sem rosto no porão, ocultou a espada do cavaleiro no 3.º andar e encarou o Grande Espelho — caindo a poucos passos da liberdade no Último Portão.',
        bellNote: 'A chuva fria de 1984 castigava os portões trancados por dentro...',
        homeReflection:
          'Caí antes de alcançar o último portão... Mas escondi a espada sob a fonte e gravei o meu apelo no espelho. Quando alguém voltar do futuro, o pergaminho vai revelar como purificar este lugar.',
      },
      extra_the_move: {
        chapterTag: 'Capítulo 4',
        title: 'A Mudança',
        subtitle: 'Duelo RPG no 2.º Andar · Rumo a Lake Street',
        description:
          'Às vésperas de se mudar para Lake Street, motivos sobrenaturais teletransportam você de volta ao 2.º andar da escola. O espírito da Yumo traz a Espada Purificadora para um duelo RPG tático e implacável contra o Vigilante — derrote-o para pôr fim aos desaparecimentos e pegue a estrada de manhã com sua mãe.',
        objectiveHud: 'Derrotar o Vigilante no 2.º Andar e partir para Lake Street',
        introLines: [],
        victoryTitle: 'A Estrada para Lake Street',
        victorySubtitle: 'Manhã de Recomeço',
        victoryEpilogue:
          'Empunhando a Espada Purificadora confiada pelo espírito da Yumo, você derrotou o Vigilante Sem Rosto no 2.º andar. De volta a casa sob o sol da manhã, desceu as escadas quando sua mãe chamou e entrou no carro rumo à nova cidade.',
        bellNote: 'Nunca mais haverá desaparecidos naquela escola... e a viagem para Lake Street começou.',
        homeReflection: 'Tenho que me preparar para os novos desafios',
      },
    },
  },
  es: {
    menuButton: 'Historia Extra',
    menuTag: '4 Caps.',
    menuLockedTag: 'Bloqueado',
    menuUnlockedTag: 'Desbloqueado',
    screenTitle: 'Historia Extra · Capítulos de la Escuela',
    screenSubtitle: 'Relatos paralelos y misterios ocultos dentro de la academia original.',
    lockedTitle: 'Historia Extra Bloqueada',
    lockedDesc:
      'Para desbloquear la Historia Extra debes lograr el Final Verdadero (Final Secreto — La Verdad de la Fundación), purificando el Santuario y abriendo el Portón Principal con la verdad.',
    quickEndingsWarning:
      'Aviso: Los finales rápidos (Azotea con Palanca, Pacto Carmesí o escapes sin purificar) NO desbloquean la Historia Extra.',
    trueEndingLabel: 'Final Verdadero (Obligatorio)',
    quickEndingsLabel: 'Finales rápidos logrados (no cuentan)',
    playButton: 'Jugar Capítulo',
    continueButton: 'Continuar Capítulo',
    savedCheckpointLabel: 'Progreso guardado',
    replayButton: 'Jugar de Nuevo',
    completedBadge: 'Completado',
    bestTimeLabel: 'Mejor Tiempo',
    difficultyLabel: 'Dificultad',
    floorsLabel: 'Biblioteca Oculta',
    objectiveLabel: 'Objetivo',
    secretsFoundLabel: 'Secretos hallados',
    victoryBadge: 'Capítulo Completado',
    backToExtraMenu: 'Volver a Historia Extra',
    chapters: {
      extra_yumo_request: {
        chapterTag: 'Capítulo 1',
        title: 'La Petición de Yumo',
        subtitle: 'Piso 3 · La Biblioteca Oculta de 9 Pisos',
        description:
          'Regresas al 3.º piso de la escuela, pero los accesos a los pisos 1 y 2 están bloqueados. Yumo te pide encontrar el Libro de Maldiciones en el 9.º y último piso de una biblioteca oculta. Tu perseguidor regresa y el tiempo no se detiene: resuelve acertijos, zonas secretas y sustos aleatorios.',
        objectiveHud: 'Libro de Maldiciones (Piso 9/9) → Entregar a Yumo',
        introLines: [
          'Tienes que encontrar el libro maldito para romper una maldición que quedó atrás.',
          '¿Qué tendré que hacer?',
          'Tendrás que ir a la biblioteca oculta. Nuestro tiempo no se detiene...',
        ],
        victoryTitle: 'El Despertar tras la Campana',
        victorySubtitle: 'Regreso a Casa',
        victoryEpilogue:
          'Lograste entregar el Libro de Maldiciones a Yumo. Ella te agradeció con el corazón en la mano justo antes de que la campana escolar resonara con fuerza.',
        bellNote: 'Sonó la campana de la escuela... y despertaste en casa.',
        homeReflection:
          'Desperté en mi propia cama, aún escuchando el timbre de la escuela en mi cabeza. Pienso en los nueve pisos ocultos, en la sombra que me perseguía sin tregua y en la mirada agradecida de Yumo... ¿Fue un sueño o un recuerdo que nadie más recuerda?',
      },
      extra_missing_1985: {
        chapterTag: 'Capítulo 2',
        title: 'Desaparecido de 1985',
        subtitle: '26 de Octubre de 1985 · Memoria en Blanco y Negro',
        description:
          'Encarna a Sebastian, un joven rubio de ojos azules y el cuarto desaparecido de la academia. Atrapado el 26 de octubre de 1985 en un recuerdo siniestro en blanco y negro, explora zonas inéditas del 1.er piso, acertijos, áreas secretas y páginas de 1984 mientras escapas del perseguidor.',
        objectiveHud: 'Sobrevivir al 26 de Octubre de 1985',
        introLines: [],
        victoryTitle: 'Huida por la Ventana · Final Alternativo',
        victorySubtitle: 'Superviviente de 1985',
        victoryEpilogue:
          'Con las seis páginas del diario de 1984 reunidas, Sebastian evitó el destino mortal en el 2.º piso y escapó con vida por la ventana hacia la noche fría de octubre.',
        bellNote: 'La ventana se abrió hacia la oscuridad de 1985...',
        homeReflection:
          'Salté por esa ventana antes de que aquellos ojos rojos me alcanzaran en el pasillo. Con las seis páginas sobre 1984 en mis manos, sé la terrible verdad sobre quién controla a la criatura.',
      },
      extra_year_1984: {
        chapterTag: 'Capítulo 3',
        title: 'Año de 1984',
        subtitle: 'Otoño de 1984 · El Primer Desaparecido',
        description:
          'Vive la noche tormentosa de otoño de 1984 como Mateo, el primer alumno en desaparecer en la academia. Descubre el ritual tras el retrato de Dirección, baja al sótano donde el velador pierde el rostro, oculta la espada bajo la fuente del 3.er piso y corre hacia la puerta final.',
        objectiveHud: 'Descubrir 1984 y alcanzar el Último Portón',
        introLines: [],
        victoryTitle: 'Antes del Último Portón',
        victorySubtitle: 'Otoño de 1984 · Recuerdo Eterno',
        victoryEpilogue:
          'Mateo presenció el pacto oculto tras el retrato, sobrevivió al despertar sin rostro del velador, selló la espada bajo la fuente y contempló el Gran Espejo, cayendo a unos pasos de la lluvia libre ante el Último Portón.',
        bellNote: 'La tormenta de 1984 golpeaba las cadenas del portón cerrado...',
        homeReflection:
          'Caí antes de cruzar la última puerta... Pero oculté la espada del caballero bajo la fuente y dejé mi voz atrapada en el espejo para quien algún día pueda purificar esta escuela.',
      },
      extra_the_move: {
        chapterTag: 'Capítulo 4',
        title: 'La Mudanza',
        subtitle: 'Duelo RPG en el 2.º Piso · Rumbo a Lake Street',
        description:
          'Justo antes de mudarte a Lake Street, fuerzas sobrenaturales te teletransportan de regreso al 2.º piso de la escuela. El espíritu de Yumo te entrega la Espada Purificadora para un exigente duelo RPG por turnos contra el Acechador: véncelo, despierta de mañana en casa y parte en coche hacia la nueva ciudad.',
        objectiveHud: 'Derrotar al Acechador en el 2.º Piso y partir a Lake Street',
        introLines: [],
        victoryTitle: 'Viaje a Lake Street',
        victorySubtitle: 'Mañana Luminosa',
        victoryEpilogue:
          'Con la Espada Purificadora que trajo el espíritu de Yumo, venciste al Acechador Sin Rostro. De vuelta en casa bajo el sol matutino, bajaste las escaleras al llamado de tu madre y subiste al coche rumbo a Lake Street.',
        bellNote: 'La escuela quedó atrás convertida en leyenda... rumbo a Lake Street.',
        homeReflection: 'Tengo que prepararme para los nuevos desafíos',
      },
    },
  },
  fr: {
    menuButton: 'Histoire Extra',
    menuTag: '4 Chap.',
    menuLockedTag: 'Verrouillé',
    menuUnlockedTag: 'Débloqué',
    screenTitle: 'Histoire Extra · Chapitres de l’École',
    screenSubtitle: 'Récits parallèles et secrets enfouis dans les couloirs de l’école originale.',
    lockedTitle: 'Histoire Extra Verrouillée',
    lockedDesc:
      'Pour débloquer l’Histoire Extra, terminez la Vraie Fin (Fin Secrète — La Vérité de la Fondation) en purifiant le Sanctuaire et en ouvrant le Grand Portail par la vérité.',
    quickEndingsWarning:
      'Attention : les fins rapides (Toit au Pied-de-Biche, Pacte Cramoisi ou fuites incomplètes) ne débloquent PAS l’Histoire Extra.',
    trueEndingLabel: 'Vraie Fin (Requise)',
    quickEndingsLabel: 'Fins rapides obtenues (ne comptent pas)',
    playButton: 'Jouer le Chapitre',
    continueButton: 'Continuer le Chapitre',
    savedCheckpointLabel: 'Progression sauvegardée',
    replayButton: 'Rejouer',
    completedBadge: 'Terminé',
    bestTimeLabel: 'Meilleur Temps',
    difficultyLabel: 'Difficulté',
    floorsLabel: 'Bibliothèque Cachée',
    objectiveLabel: 'Objectif',
    secretsFoundLabel: 'Secrets découverts',
    victoryBadge: 'Chapitre Terminé',
    backToExtraMenu: 'Retour à Histoire Extra',
    chapters: {
      extra_yumo_request: {
        chapterTag: 'Chapitre 1',
        title: 'La Requête de Yumo',
        subtitle: '3e Étage · La Bibliothèque Cachée à 9 Étages',
        description:
          'Vous revenez au 3e étage de l’école, mais les accès aux 1er et 2e étages sont bloqués. Yumo vous demande de retrouver le Livre des Malédictions au 9e et dernier étage d’une bibliothèque cachée. Le traqueur revient et le temps ne s’arrête jamais.',
        objectiveHud: 'Livre des Malédictions (9e/9) → Remettre à Yumo',
        introLines: [
          'Vous devez trouver le livre maudit pour briser une malédiction restée derrière nous.',
          'Que vais-je devoir faire ?',
          'Vous devrez vous rendre à la bibliothèque cachée. Le temps ne s’arrête pas...',
        ],
        victoryTitle: 'Réveil au Son de la Cloche',
        victorySubtitle: 'Retour à la Maison',
        victoryEpilogue:
          'Vous avez remis le Livre des Malédictions à Yumo. Elle vous a remercié du fond du cœur juste au moment où la cloche de l’école a retenti dans les couloirs.',
        bellNote: 'La cloche a sonné... et vous vous êtes réveillé chez vous.',
        homeReflection:
          'Je me suis réveillé dans mon lit, le cœur battant encore au rythme de la cloche. Ces neuf étages interdits, la traque incessante et le merci de Yumo semblaient si réels... Je reste pensif face à l’aube, sachant que ce cauchemar garde une part de vérité.',
      },
      extra_missing_1985: {
        chapterTag: 'Chapitre 2',
        title: 'Disparu de 1985',
        subtitle: '26 Octobre 1985 · Souvenir Noir et Blanc',
        description:
          'Incarnez Sebastian, un jeune élève blond aux yeux bleus — le quatrième disparu. Piégé dans l’école le 26 octobre 1985 au cœur d’un souvenir sinistre en noir et blanc, fuyez le traqueur à travers des zones inédites du 1er étage, des énigmes et les pages de 1984.',
        objectiveHud: 'Survivre au 26 Octobre 1985',
        introLines: [],
        victoryTitle: 'Évasion par la Fenêtre · Fin Alternative',
        victorySubtitle: 'Survivant de 1985',
        victoryEpilogue:
          'Avec les six pages du journal de 1984 en main, Sebastian a déjoué l’embuscade mortelle au 2e étage et s’est enfui vivant par la fenêtre dans la nuit froide d’octobre.',
        bellNote: 'La fenêtre s’est ouverte sur la cour sombre de 1985...',
        homeReflection:
          'J’ai sauté par cette fenêtre avant que ces yeux rouges ne me rattrapent dans le couloir. Les six pages sur 1984 prouvent ce qui se cache véritablement dans cette école.',
      },
      extra_year_1984: {
        chapterTag: 'Chapitre 3',
        title: 'Année 1984',
        subtitle: 'Automne 1984 · Le Premier Disparu',
        description:
          'Revivez la nuit d’orage de l’automne 1984 dans la peau de Mateus, le premier élève disparu. Surprenez le rituel derrière le portrait de la Direction, descendez au sous-sol où le gardien perd son visage, scellez l’épée sous la fontaine et courez vers le dernier portail.',
        objectiveHud: 'Survivre à 1984 jusqu’au Dernier Portail',
        introLines: [],
        victoryTitle: 'Devant le Dernier Portail',
        victorySubtitle: 'Automne 1984 · Mémoire Éternelle',
        victoryEpilogue:
          'Mateus a surpris le pacte des fondateurs, vu le gardien perdre son visage dans la cave, scellé l’épée sous la fontaine du 3e étage et contemplé le Grand Miroir — avant de tomber à quelques pas de la pluie libre.',
        bellNote: 'La pluie d’automne 1984 battait contre le portail verrouillé de l’intérieur...',
        homeReflection:
          'Je suis tombé avant d’atteindre le dernier portail... Mais l’épée repose sous la fontaine et mon souvenir veille dans le miroir pour celui qui viendra purifier ces murs.',
      },
      extra_the_move: {
        chapterTag: 'Chapitre 4',
        title: 'Le Déménagement',
        subtitle: 'Duel RPG au 2e Étage · En route pour Lake Street',
        description:
          'Sur le point de déménager à Lake Street, une force surnaturelle vous téléporte au 2e étage de l’école. L’esprit de Yumo vous remet l’Épée Purificatrice pour un duel RPG exigeant contre le Traqueur : terrassez-le, réveillez-vous chez vous au matin et partez en voiture vers la nouvelle ville.',
        objectiveHud: 'Vaincre le Traqueur au 2e Étage et partir à Lake Street',
        introLines: [],
        victoryTitle: 'En Route vers Lake Street',
        victorySubtitle: 'Matin d’Espoir',
        victoryEpilogue:
          'Armé de l’Épée Purificatrice apportée par l’esprit de Yumo, vous avez vaincu le Traqueur Sans Visage. Téléporté chez vous au petit matin, vous avez rejoint votre mère en bas et pris la route en voiture vers Lake Street.',
        bellNote: 'L’école appartient désormais à la légende... cap sur Lake Street.',
        homeReflection: 'Je dois me préparer aux nouveaux défis',
      },
    },
  },
  en: {
    menuButton: 'Extra Story',
    menuTag: '4 Chs.',
    menuLockedTag: 'Locked',
    menuUnlockedTag: 'Unlocked',
    screenTitle: 'Extra Story · Side Chapters',
    screenSubtitle: 'Additional side tales and hidden mysteries set inside the original school.',
    lockedTitle: 'Extra Story Locked',
    lockedDesc:
      'To unlock Extra Story, complete the True Ending (Secret Ending — Truth of the Foundation) by purifying the Sanctuary Altar and unlocking the Main Gate with the truth.',
    quickEndingsWarning:
      'Note: Quick endings (Rooftop Crowbar Escape, Crimson Door Pact, or unpurified exits) do NOT count toward unlocking Extra Story.',
    trueEndingLabel: 'True Ending (Required)',
    quickEndingsLabel: 'Quick / partial endings cleared (do not unlock)',
    playButton: 'Play Chapter',
    continueButton: 'Continue Chapter',
    savedCheckpointLabel: 'Saved checkpoint',
    replayButton: 'Play Again',
    completedBadge: 'Completed',
    bestTimeLabel: 'Best Time',
    difficultyLabel: 'Difficulty',
    floorsLabel: 'Hidden Library',
    objectiveLabel: 'Objective',
    secretsFoundLabel: 'Secrets found',
    victoryBadge: 'Chapter Cleared',
    backToExtraMenu: 'Back to Extra Story',
    chapters: {
      extra_yumo_request: {
        chapterTag: 'Chapter 1',
        title: "Yumo's Request",
        subtitle: 'Floor 3 · The 9-Floor Hidden Library',
        description:
          'Return to Floor 3 of the original school, where stairs down to Floors 1 and 2 are sealed shut. Yumo asks you to retrieve the Book of Curses from the 9th and final floor of a hidden library. Your stalker returns and time never stops — face puzzles, secret chambers, and sudden jumpscares before the school bell rings.',
        objectiveHud: 'Book of Curses (Floor 9/9) → Bring to Yumo',
        introLines: [
          'You have to find the cursed book to break a curse that was left behind.',
          'What will I have to do?',
          'You will have to go to the hidden library. Time never stops...',
        ],
        victoryTitle: 'Awakening to the School Bell',
        victorySubtitle: 'Back Home',
        victoryEpilogue:
          'You delivered the Book of Curses to Yumo against the clock. She thanked you warmly for braving the nine dark floors — and the moment the school bell tolled, the nightmare dissolved into morning light.',
        bellNote: 'The school bell rang... and you woke up at home.',
        homeReflection:
          'I woke up in my bedroom with my pulse racing and the echo of the school bell lingering in the air. Was that nine-floor labyrinth merely a nightmare, or did Yumo truly reach out from beyond? Looking out at the quiet morning, I reflect on everything that happened behind those walls.',
      },
      extra_missing_1985: {
        chapterTag: 'Chapter 2',
        title: 'Missing of 1985',
        subtitle: 'October 26, 1985 · Monochrome Memory',
        description:
          'Play as Sebastian, a blonde-haired, blue-eyed student and the fourth missing victim in school history. Trapped on October 26, 1985 inside a sinister black-and-white memory, evade the stalker across unseen Floor 1 wings, puzzle rooms, secret chambers, and 1984 diary pages.',
        objectiveHud: 'Survive October 26, 1985',
        introLines: [],
        victoryTitle: 'Window Escape · Alternative Ending',
        victorySubtitle: 'Survivor of 1985',
        victoryEpilogue:
          'With all six 1984 diary pages gathered, Sebastian escaped the deadly ambush on Floor 2 and leaped out through the corridor window alive into the cold October night.',
        bellNote: 'The corridor window gave way to the dark 1985 courtyard...',
        homeReflection:
          'I slipped through that window moments before those red eyes could catch me in the hallway. Holding the six 1984 pages tight, I know the terrifying truth behind the creature.',
      },
      extra_year_1984: {
        chapterTag: 'Chapter 3',
        title: 'Year of 1984',
        subtitle: 'Autumn 1984 · The First Missing Student',
        description:
          'Experience the stormy autumn night of 1984 as Mateus, the very first student to vanish from St. Silvestre Academy. Witness the secret ritual behind the Director’s portrait, descend to the basement where the night watchman loses his face, seal the sword beneath Floor 3’s fountain, and race to the Final Gate.',
        objectiveHud: 'Uncover 1984 and reach the Final Gate',
        introLines: [],
        victoryTitle: 'Before the Final Gate',
        victorySubtitle: 'Autumn 1984 · Eternal Memory',
        victoryEpilogue:
          'Mateus uncovered the founders’ pact behind the portrait, watched the watchman lose his face in the cellar, sealed the knight’s sword beneath Floor 3’s fountain, and gazed into the Great Mirror — falling just steps short of the rain-swept Final Gate.',
        bellNote: 'Cold 1984 autumn rain struck the locked iron chains outside...',
        homeReflection:
          'I fell before reaching the final gate... Yet I left the knight’s sword under the fountain and pressed my warning into the mirror. Someday someone will step through the glass and purify these halls.',
      },
      extra_the_move: {
        chapterTag: 'Chapter 4',
        title: 'The Move',
        subtitle: 'Floor 2 RPG Duel · Bound for Lake Street',
        description:
          'As you prepare to move to Lake Street, supernatural forces warp you back to Floor 2 of the school. Yumo’s spirit brings the Purifying Sword to launch a punishing turn-based RPG duel against the Stalker — defeat it to end the disappearances forever, wake up at home in the morning, and drive off to your new city.',
        objectiveHud: 'Defeat the Stalker on Floor 2 & drive to Lake Street',
        introLines: [],
        victoryTitle: 'Road to Lake Street',
        victorySubtitle: 'Morning Departure',
        victoryEpilogue:
          'Wielding the Purifying Sword delivered by Yumo’s spirit, you vanquished the Faceless Stalker on Floor 2. Returned home to bright morning light, you hurried downstairs at your mother’s call and clicked into the car bound for Lake Street.',
        bellNote: 'No one will ever vanish inside that school again... the road to Lake Street begins.',
        homeReflection: 'I have to get ready for the new challenges ahead',
      },
    },
  },
  it: {
    menuButton: 'Storia Extra',
    menuTag: '4 Cap.',
    menuLockedTag: 'Bloccato',
    menuUnlockedTag: 'Sbloccato',
    screenTitle: 'Storia Extra · Capitoli della Scuola',
    screenSubtitle: 'Capitoli extra e segreti ambientati tra le mura della scuola originale.',
    lockedTitle: 'Storia Extra Bloccata',
    lockedDesc:
      'Per sbloccare la Storia Extra devi completare il Vero Finale (Finale Segreto — La Verità della Fondazione), purificando il Santuario e aprendo il Cancello Principale con la verità.',
    quickEndingsWarning:
      'Nota: I finali rapidi (Terrazza con Piede di Porco, Patto Cremisi o fughe incomplete) NON sbloccano la Storia Extra.',
    trueEndingLabel: 'Vero Finale (Richiesto)',
    quickEndingsLabel: 'Finali rapidi ottenuti (non contano)',
    playButton: 'Gioca Capitolo',
    continueButton: 'Continua Capitolo',
    savedCheckpointLabel: 'Progresso salvato',
    replayButton: 'Gioca Ancora',
    completedBadge: 'Completato',
    bestTimeLabel: 'Miglior Tempo',
    difficultyLabel: 'Difficoltà',
    floorsLabel: 'Biblioteca Nascosta',
    objectiveLabel: 'Obiettivo',
    secretsFoundLabel: 'Segreti scoperti',
    victoryBadge: 'Capitolo Completato',
    backToExtraMenu: 'Torna alla Storia Extra',
    chapters: {
      extra_yumo_request: {
        chapterTag: 'Capitolo 1',
        title: 'La Richiesta di Yumo',
        subtitle: '3° Piano · La Biblioteca Nascosta di 9 Piani',
        description:
          'Torni al 3° piano della scuola, ma gli accessi al 1° e al 2° piano sono bloccati. Yumo ti chiede di recuperare il Libro delle Maledizioni al 9° e ultimo piano di una biblioteca nascosta. Il persecutore ritorna e il tempo non si ferma mai: affronta enigmi, stanze segrete e jumpscare casuali.',
        objectiveHud: 'Libro delle Maledizioni (Piano 9/9) → Porta a Yumo',
        introLines: [
          'Devi trovare il libro maledetto per spezzare una maledizione rimasta indietro.',
          'Cosa dovrò fare?',
          'Dovrai andare alla biblioteca nascosta. Il nostro tempo non si ferma...',
        ],
        victoryTitle: 'Risveglio al Suono della Campanella',
        victorySubtitle: 'A Casa',
        victoryEpilogue:
          'Sei riuscito a consegnare il Libro delle Maledizioni a Yumo. Lei ti ha ringraziato con sincerità proprio mentre la campanella della scuola risuonava ovunque.',
        bellNote: 'La campanella è suonata... e ti sei svegliato a casa.',
        homeReflection:
          'Mi sono svegliato nel mio letto con il cuore in gola e l’eco della campanella ancora nelle orecchie. Ripenso ai nove piani nascosti, all’inseguimento senza sosta e alla gratitudine di Yumo... Forse nulla di tutto ciò era davvero finito.',
      },
      extra_missing_1985: {
        chapterTag: 'Capitolo 2',
        title: 'Scomparso nel 1985',
        subtitle: '26 Ottobre 1985 · Memoria in Bianco e Nero',
        description:
          'Vesti i panni di Sebastian, un ragazzo biondo dagli occhi azzurri — il quarto scomparso della scuola. Intrappolato il 26 ottobre 1985 in un ricordo sinistro in bianco e nero, sfuggi al persecutore tra aree inedite del 1° piano, enigmi, zone segrete e pagine del 1984.',
        objectiveHud: 'Sopravvivere al 26 Ottobre 1985',
        introLines: [],
        victoryTitle: 'Fuga dalla Finestra · Finale Alternativo',
        victorySubtitle: 'Sopravvissuto del 1985',
        victoryEpilogue:
          'Con tutte le sei pagine del diario del 1984 in mano, Sebastian ha evitato la trappola mortale al 2° piano ed è fuggito vivo dalla finestra nella fredda notte d’ottobre.',
        bellNote: 'La finestra si è aperta sul cortile buio del 1985...',
        homeReflection:
          'Sono scappato da quella finestra prima che quegli occhi rossi mi raggiungessero nel corridoio. Stringendo le sei pagine sul 1984, conosco la verità su chi controlla davvero la creatura.',
      },
      extra_year_1984: {
        chapterTag: 'Capitolo 3',
        title: 'Anno 1984',
        subtitle: 'Autunno 1984 · Il Primo Scomparso',
        description:
          'Rivivi la notte di tempesta dell’autunno 1984 nei panni di Mateus, il primo studente scomparso dell’istituto. Assisti al rituale dietro il ritratto del Preside, scendi nei sotterranei dove il guardiano perde il volto, sigilla la spada sotto la fontana e corri verso l’ultimo cancello.',
        objectiveHud: 'Svelare il 1984 e raggiungere l’Ultimo Cancello',
        introLines: [],
        victoryTitle: 'Davanti all’Ultimo Cancello',
        victorySubtitle: 'Autunno 1984 · Memoria Eterna',
        victoryEpilogue:
          'Mateus scoprì il patto dei fondatori, vide il guardiano perdere il volto nei sotterranei, nascose la spada sotto la fontana del 3° piano e scrutò il Grande Specchio — cadendo a pochi passi dalla pioggia libera dell’Ultimo Cancello.',
        bellNote: 'La pioggia fredda del 1984 batteva sulle catene del cancello chiuso...',
        homeReflection:
          'Caddi prima dell’uscita... Ma lasciai la spada sotto la fontana e il mio eco nello specchio del 4° piano per chi un giorno verrà a purificare queste mura.',
      },
      extra_the_move: {
        chapterTag: 'Capitolo 4',
        title: 'Il Trasloco',
        subtitle: 'Duello RPG al 2° Piano · Verso Lake Street',
        description:
          'Mentre ti prepari al trasloco verso Lake Street, forze soprannaturali ti teletrasportano al 2° piano della scuola. Lo spirito di Yumo porta la Spada Purificatrice per un duro duello RPG a turni contro il Persecutore: sconfiggilo per sempre, risvegliati a casa al mattino e parti in auto.',
        objectiveHud: 'Sconfiggere il Persecutore al 2° Piano e partire per Lake Street',
        introLines: [],
        victoryTitle: 'Verso Lake Street',
        victorySubtitle: 'Mattina Serena',
        victoryEpilogue:
          'Con la Spada Purificatrice portata dallo spirito di Yumo hai sconfitto il Persecutore Senza Volto. Riportato a casa nella luce del mattino, sei sceso dalle scale al richiamo di tua madre e sei partito in auto verso la nuova città.',
        bellNote: 'In quella scuola non scomparirà mai più nessuno... inizia il viaggio verso Lake Street.',
        homeReflection: 'Devo prepararmi alle nuove sfide che mi aspettano',
      },
    },
  },
  'zh-CN': {
    menuButton: '外传故事',
    menuTag: '4章',
    menuLockedTag: '未解锁',
    menuUnlockedTag: '已解锁',
    screenTitle: '外传故事 · 校园番外篇',
    screenSubtitle: '发生在原作圣西尔维斯特学院中的额外篇章与隐秘过往。',
    lockedTitle: '外传故事尚未解锁',
    lockedDesc:
      '必须完成「真结局」（隐藏真相结局 — 净化圣坛并携真相开启正门），才能解锁外传故事。',
    quickEndingsWarning:
      '注意：速通结局（天台撬棍逃脱、猩红契约门、或未净化的逃离）均不计入外传故事解锁条件。',
    trueEndingLabel: '真结局（必须完成）',
    quickEndingsLabel: '已达成的速通/常规结局（无法解锁外传故事）',
    playButton: '开始篇章',
    continueButton: '继续篇章',
    savedCheckpointLabel: '已保存进度',
    replayButton: '再次游玩',
    completedBadge: '已完成',
    bestTimeLabel: '最佳时间',
    difficultyLabel: '难度',
    floorsLabel: '隐藏图书馆',
    objectiveLabel: '目标',
    secretsFoundLabel: '已发现秘密',
    victoryBadge: '篇章完成',
    backToExtraMenu: '返回外传故事',
    chapters: {
      extra_yumo_request: {
        chapterTag: '第1章',
        title: '由茉的请求',
        subtitle: '3楼 · 九层隐藏图书馆',
        description:
          '你重新回到原作学校的3楼，但通往1楼和2楼的通道已被彻底封死。由茉请求你深入隐藏图书馆，在最后第9层寻回《诅咒之书》。追踪者再度现身，而时间从未停歇——在铃声响起前突破谜题、秘密区域与随机惊吓！',
        objectiveHud: '诅咒之书（第9/9层） → 交给由茉',
        introLines: [
          '你必须找到那本被诅咒的书，去打破遗留下来的诅咒。',
          '那我得去做什么？',
          '你必须前往隐藏图书馆。时间不会停下……',
        ],
        victoryTitle: '校铃声中的苏醒',
        victorySubtitle: '回到家中',
        victoryEpilogue:
          '你终于将《诅咒之书》交到由茉手中。她满怀感激地道谢，就在校铃响彻走廊的瞬间，一切化作黎明的光芒。',
        bellNote: '学校的铃声响起了……你在自己家中醒来。',
        homeReflection:
          '我在家中猛然惊醒，耳边仍回响着那阵清脆却诡异的校铃声。九层图书馆里的步步惊魂、黑暗中的追踪者，还有由茉真挚的道谢……我望着窗外的晨光，久久思索着刚才发生的一切。',
      },
      extra_missing_1985: {
        chapterTag: '第2章',
        title: '1985年的失踪者',
        subtitle: '1985年10月26日 · 黑白记忆',
        description:
          '扮演金发蓝眼的少年塞巴斯蒂安——校史上的第四位失踪者。1985年10月26日，被困在阴森黑白记忆中的校园里，躲避追踪者并探索1楼全新区域、谜题房间、秘密通道以及记载1984年事件的日记残页。',
        objectiveHud: '逃离1985年10月26日的夜晚',
        introLines: [],
        victoryTitle: '破窗逃生 · 隐藏结局',
        victorySubtitle: '1985年幸存者',
        victoryEpilogue:
          '集齐全部六页1984年日记残页后，塞巴斯蒂安识破了2楼的致命伏击，在寒冷的十月夜色中翻出走廊窗户成功逃生。',
        bellNote: '走廊的窗户在1985年的黑夜中缓缓开启……',
        homeReflection:
          '在那双红眼睛抓到我之前，我翻出了那扇窗户。怀里紧紧攥着记载1984年真相的六页日记，我终于知道是谁在暗中操控那头怪物。',
      },
      extra_year_1984: {
        chapterTag: '第3章',
        title: '1984年之夜',
        subtitle: '1984年秋 · 首位失踪者',
        description:
          '化身圣西尔维斯特学院首位失踪学生马特乌斯，亲历1984年秋夜暴雨。目睹校长室画像后的血色密契、潜入地下见证夜班守卫被撕下面孔、将骑士之剑封印在3楼喷泉之下，并拼死冲向最后铁门。',
        objectiveHud: '揭开1984年真相并抵达最后铁门',
        introLines: [],
        victoryTitle: '倒在最后铁门前',
        victorySubtitle: '1984年秋 · 永恒记忆',
        victoryEpilogue:
          '马特乌斯看穿了校长室画像后的密契，目睹守卫在地下沦为无面追踪者，将骑士之剑封入3楼喷泉，并凝望四楼巨镜——却在距最后铁门仅数步之遥时倒下。',
        bellNote: '1984年秋夜的冰雨敲打着从内部反锁的铁门……',
        homeReflection:
          '我倒在了最后的铁门之前……但我把剑藏在了喷泉之下，并将警告刻进了镜中。终有一天，会有后来者穿过镜面，彻底净化这所学校。',
      },
      extra_the_move: {
        chapterTag: '第4章',
        title: '搬家启程',
        subtitle: '2楼RPG对决 · 前往湖街 (Lake Street)',
        description:
          '就在准备搬去湖街（Lake Street）前夕，一股超自然力量将你传送回旧校2楼。由茉的灵魂带来净化之剑，开启高难度回合制RPG对决——击败追踪者让校园永不再有失踪者，在晨光中醒于家中，下楼乘车前往新城市。',
        objectiveHud: '在2楼击败追踪者并驱车前往湖街',
        introLines: [],
        victoryTitle: '驶向湖街',
        victorySubtitle: '晨光启程',
        victoryEpilogue:
          '你挥舞由茉灵魂带来的净化之剑击败了无面追踪者。在明媚的清晨被传回家中，听见母亲呼唤便走下楼梯乘上汽车，奔赴崭新的城市。',
        bellNote: '那所学校永远不会再有人失踪……前往湖街的旅程正式开始。',
        homeReflection: '我必须为即将到来的新挑战做好准备',
      },
    },
  },
};
