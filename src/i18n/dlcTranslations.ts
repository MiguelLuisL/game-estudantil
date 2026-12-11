import { Difficulty, DlcChapterId, Language } from '../types/game';

export interface DlcChapterMeta {
  id: DlcChapterId;
  recommendedDifficulty: Difficulty;
  accentColor: 'amber' | 'red' | 'emerald' | 'sky';
}

export const DLC_CHAPTERS: DlcChapterMeta[] = [
  { id: 'dlc_lake_street', recommendedDifficulty: 'medium', accentColor: 'amber' },
  { id: 'dlc_red_curse', recommendedDifficulty: 'medium', accentColor: 'red' },
  { id: 'dlc_final_game', recommendedDifficulty: 'medium', accentColor: 'emerald' },
  { id: 'dlc_white_labyrinth', recommendedDifficulty: 'medium', accentColor: 'sky' },
];

export interface DlcChapterCopy {
  title: string;
  subtitle: string;
  description: string;
  objectiveHud: string;
  introLines: string[];
  victoryTitle: string;
  victoryEpilogue: string;
}

export interface LilyEscapeCopy {
  title: string;
  subtitle: string;
  description: string;
  narratorLabel: string;
  lilyName: string;
  introNarration: string[];
  lilyIntroLine: string;
  continueHint: string;
  skipButton: string;
  booksObjective: string;
  homeNarration: string[];
  lilyReliefLine: string;
  startButton: string;
  gameOverTitle: string;
  caughtText: string;
  retryButton: string;
  giveUpButton: string;
  returnButton: string;
}

export interface DlcTranslationDict {
  lilyEscape: LilyEscapeCopy;
  menuButton: string;
  menuLockedTag: string;
  menuUnlockedTag: string;
  screenTitle: string;
  screenSubtitle: string;
  lockedTitle: string;
  lockedDesc: string;
  quickEndingsWarning: string;
  trueEndingLabel: string;
  quickEndingsLabel: string;
  unlockedBanner: string;
  playButton: string;
  continueButton: string;
  savedCheckpointLabel: string;
  replayButton: string;
  completedBadge: string;
  bestTimeLabel: string;
  difficultyLabel: string;
  objectiveLabel: string;
  victoryBadge: string;
  backToDlcMenu: string;
  amuletUnlockedLabel: string;
  farewellCaption: string;
  restoredCorridorCaption: string;
  narratorContinuation: string;
  selectableDifficultyHints: {
    medium: string;
    hard: string;
    nightmare: string;
  };
  redCurseDifficultyHints: {
    medium: string;
    hard: string;
    nightmare: string;
  };
  redCurseEnding: {
    amnesiaBadge: string;
    amnesiaTitle: string;
    amnesiaText: string;
    readDiaryButton: string;
    rememberedTitle: string;
    rememberedText: string;
    diaryEmptyZeroDeaths: string;
    diarySummaryBadge: string;
    loopLabel: string;
    causeLabels: Record<'stalker' | 'sanity' | 'trap', string>;
    partsAtDeathLabel: string;
    hintRemainingLabel: string;
  };
  finalGameDifficultyHints: {
    medium: string;
    hard: string;
    nightmare: string;
  };
  finalGameEnding: {
    escapedBadge: string;
    escapedTitle: string;
    escapedText: string;
    arrestedBadge: string;
    arrestedTitle: string;
    arrestedText: string;
    savedCounterLabel: string;
    secretsCounterLabel: string;
    killerStatusEscaped: string;
    killerStatusArrested: string;
  };
  whiteLabyrinthDifficultyHints: {
    medium: string;
    hard: string;
    nightmare: string;
  };
  whiteLabyrinthEnding: {
    dawnBadge: string;
    dawnTitle: string;
    dawnText: string;
    sealedBadge: string;
    sealedTitle: string;
    sealedText: string;
    talismansCounterLabel: string;
    diaryPagesCounterLabel: string;
    secretsCounterLabel: string;
    giftStatusLabel: string;
    giftDeliveredYes: string;
    giftDeliveredNo: string;
  };
  chapters: Record<DlcChapterId, DlcChapterCopy>;
}

export const DLC_TRANSLATIONS: Record<Language, DlcTranslationDict> = {
  'pt-PT': {
    menuButton: 'DLC',
    lilyEscape: {
      title: 'Fuga da Lily',
      subtitle: 'Dois anos depois dos eventos principais',
      description: 'Dois anos após os eventos principais, Lily fica presa na Biblioteca Infinita quando os colegas despertam o fantasma do zelador. Recolhe os 16 livros proibidos para escapar.',
      narratorLabel: 'Narração',
      lilyName: 'Lily',
      introNarration: [
        'Dois anos passaram desde a noite em que a escola nos devolveu quase inteiros. Lily tentou esquecer. Quase conseguiu.',
        'Mas os colegas dela encontraram a sala proibida do zelador e, por brincadeira, leram em voz alta o nome escrito na porta. Algo acordou.',
        'Quando as luzes voltaram, Lily estava sozinha. As estantes não tinham fim, os corredores repetiam-se, e o ar cheirava a papel velho e a cera queimada.',
        'Dezasseis livros proibidos mantêm a Biblioteca Infinita fechada. Só quando o último for recolhido a porta de saída voltará a existir. E o zelador não quer que ela saia.',
      ],
      lilyIntroLine: 'Dezasseis livros… Está bem. Eu quero ir para casa. Vou encontrá-los todos.',
      continueHint: 'Toca no ecrã, Enter ou A para continuar',
      skipButton: 'Saltar',
      booksObjective: 'Livros proibidos',
      homeNarration: [
        'O último livro fechou-se com um estalo seco. As estantes dobraram-se sobre si mesmas e, pela primeira vez em horas, apareceu uma porta de verdade.',
        'Lily não olhou para trás. Correu pelo pátio vazio, pela rua escura, até à luz amarela que conhecia desde criança.',
        'Quando a porta de casa se fechou atrás dela, as pernas cederam. Encostou-se à madeira, de olhos fechados, e deixou o ar sair devagar. Estava em casa. Estava a salvo.',
      ],
      lilyReliefLine: 'Acabou… Estou em casa. Nunca mais volto àquela biblioteca.',
      startButton: 'Começar',
      gameOverTitle: 'Fim de jogo',
      caughtText: 'Foste apanhada pelo fantasma do zelador. Tenta outra vez ou desiste.',
      retryButton: 'Tentar de novo',
      giveUpButton: 'Desistir',
      returnButton: 'Voltar ao DLC',
    },
    menuLockedTag: 'Bloqueado',
    menuUnlockedTag: 'Liberado',
    screenTitle: 'DLC · Crónicas Pós-Maldição',
    screenSubtitle: 'Capítulo jogável extra para quem quebrou a maldição na raiz.',
    lockedTitle: 'Conteúdo DLC Bloqueado',
    lockedDesc:
      'Para liberar a DLC, precisas de concluir o Final Verdadeiro (Final Secreto — A Verdade da Fundação) ao purificar o Santuário e abrir o Portão Principal com a verdade.',
    quickEndingsWarning:
      'Aviso: Finais rápidos (Terraço com Pé-de-Cabra, Pacto Carmesim ou fugas sem purificar a maldição) NÃO contam para liberar a DLC.',
    trueEndingLabel: 'Final Verdadeiro (Obrigatório)',
    quickEndingsLabel: 'Finais rápidos concluídos (não desbloqueiam)',
    unlockedBanner: 'Final Verdadeiro concluído — A DLC está disponível para jogar.',
    playButton: 'Jogar DLC',
    continueButton: 'Continuar DLC',
    savedCheckpointLabel: 'Progresso guardado',
    replayButton: 'Jogar Novamente',
    completedBadge: 'Concluída',
    bestTimeLabel: 'Melhor Tempo',
    difficultyLabel: 'Dificuldade',
    objectiveLabel: 'Objetivo',
    victoryBadge: 'DLC Concluída',
    backToDlcMenu: 'Voltar à DLC',
    amuletUnlockedLabel: 'Amuleto da Lucy obtido · Necessário para a próxima aventura',
    farewellCaption: 'Despedida no Portão de Lake Street — {name} e Lucy',
    restoredCorridorCaption:
      'A escola voltou ao normal — {name} conversa feliz com os amigos no corredor antes das aulas começarem',
    narratorContinuation:
      'A tua aventura não terminou, ainda tens mais a descobrir e a resolver, a jornada do pesadelo ainda não terminou.',
    selectableDifficultyHints: {
      medium: 'Experiência equilibrada pelos 20 pisos.',
      hard: 'A Loira do Banheiro fica mais esperta e arma emboscadas de surpresa.',
      nightmare:
        'Emboscadas + armadilhas rápidas + espelhos ilusórios + Pistola Infinita secreta no WC do 2.º Piso.',
    },
    redCurseDifficultyHints: {
      medium: 'Busca pelo Corpo equilibrada à meia-noite com reinício às 00:00 e Diário Vermelho.',
      hard: 'A Pessoa de Vermelho patrulha mais depressa, ouve passos à distância e vigia as alas principais.',
      nightmare:
        'Perseguição implacável + armadilhas sangrentas + ilusões sombrias em cada ciclo das 00:00.',
    },
    redCurseEnding: {
      amnesiaBadge: 'Amanhecer · Memória Apagada',
      amnesiaTitle: 'Acordaste... mas não te lembras de nada',
      amnesiaText:
        'O sol nasce sobre a escola. Sobreviveste à Busca pelo Corpo e a maldição desapareceu — porém, tal como ditam as regras da Pessoa de Vermelho, todas as memórias da noite sangrenta foram apagadas da tua mente. Nas tuas mãos apertas um caderno manchado de carmesim: o teu próprio Diário Vermelho.',
      readDiaryButton: 'Ler o Diário Vermelho para Lembrar',
      rememberedTitle: 'Memória Restaurada — Tudo Faz Sentido',
      rememberedText:
        'Ao virar cada página escrita por ti durante a meia-noite eterna, as lembranças regressam num arrepio: o caixão na capela, cada parte do corpo reunida e a sombra da Pessoa de Vermelho. Nunca esquecerás como sobreviveste à Maldição de Vermelho.',
      diaryEmptyZeroDeaths:
        'Sobreviveste sem morrer uma única vez! Nas páginas finais escreveste apenas: «00:00 — Encontrei todas as 6 partes do corpo e selei o caixão antes que a Pessoa de Vermelho me apanhasse.»',
      diarySummaryBadge: 'Registos do Diário Vermelho ({count} mortes)',
      loopLabel: 'Ciclo da Morte #{loop}',
      causeLabels: {
        stalker: 'Apanhado pela Pessoa de Vermelho',
        sanity: 'Colapso sob a maldição da meia-noite',
        trap: 'Preso na armadilha sangrenta',
      },
      partsAtDeathLabel: 'Partes no caixão',
      hintRemainingLabel: 'Última pista anotada',
    },
    finalGameDifficultyHints: {
      medium: 'Provas cronometradas justas na Escola S. Julião e combate 2D equilibrado.',
      hard: 'Temporizadores mais curtos, lâminas mais rápidas e o Zelador mais agressivo no duelo 2D.',
      nightmare: 'Tempo limite extremo nos quebra-cabeças, armadilhas letais e duelo final implacável.',
    },
    finalGameEnding: {
      escapedBadge: 'Final 1 · Fuga Sem Rosto',
      escapedTitle: 'Todos fugiram... mas o assassino escapou',
      escapedText:
        'Atravessaste o portão da Escola S. Julião com os sobreviventes antes da meia-noite terminar. As sirenes ecoam ao longe, mas dentro da escola vazia o boneco volta a rir na escuridão: o verdadeiro mentor nunca foi desmascarado nem preso.',
      arrestedBadge: 'Final 2 · Justiça na S. Julião',
      arrestedTitle: 'O Zelador foi desmascarado e preso!',
      arrestedText:
        'Ficaste para trás enquanto os {saved} reféns corriam para a rua em segurança. No covil secreto, arrancaste a máscara ao assassino — revelando ser o Zelador da própria Escola S. Julião — e venceste-o no combate final, entregando-o algemado à polícia.',
      savedCounterLabel: 'Pessoas salvas',
      secretsCounterLabel: 'Áreas secretas',
      killerStatusEscaped: 'Assassino à solta (identidade oculta)',
      killerStatusArrested: 'Zelador da Escola S. Julião preso',
    },
    whiteLabyrinthDifficultyHints: {
      medium: 'Fuga de terror equilibrada pelos corredores sombrios com o Zelador Possuído.',
      hard: 'O Zelador Possuído patrulha mais depressa e ouve a lanterna e corridas à distância.',
      nightmare: 'Lanterna limitada, perseguição implacável pelos 5 elementos e enigmas sem margem para erro.',
    },
    whiteLabyrinthEnding: {
      dawnBadge: 'Final 1 · Alvorada Branca (Com a Milita)',
      dawnTitle: 'Saíste com a Milita antes do sol nascer',
      dawnText:
        'Com os 4 Talismãs dos Elementos alinhados sobre o Diário da Milita, a barreira do labirinto desfaz-se em pétalas de luz branca. Entre os primeiros raios do amanhecer, Siko devolve o diário à Milita — e entrega-lhe finalmente o presente do White Day.',
      sealedBadge: 'Final 2 · Obra Selada na Noite Branca',
      sealedTitle: 'Selaste o Labirinto por dentro para proteger a Milita',
      sealedText:
        'Quando os espíritos da escola tentaram arrastar a Milita de volta para o Santuário, Siko escolheu permanecer entre os quadros amaldiçoados para trancar o selo pelo lado de dentro. A Milita acorda em segurança ao amanhecer com o seu diário completo, jurando nunca esquecer o rapaz apaixonado pelas artes.',
      talismansCounterLabel: 'Talismãs Reunidos',
      diaryPagesCounterLabel: 'Páginas do Diário',
      secretsCounterLabel: 'Áreas Secretas',
      giftStatusLabel: 'Presente do White Day',
      giftDeliveredYes: 'Entregue à Milita',
      giftDeliveredNo: 'Guardado consigo',
    },
    chapters: {
      dlc_lake_street: {
        title: 'A Maldição da Loira',
        subtitle: '1 Ano Depois · Lake Street (20 Pisos)',
        description:
          'Um ano após escapar da tua escola, investigas os 20 pisos da escola abandonada de Lake Street após invocações da Loira do Banheiro. Resolve enigmas, encontra passagens secretas, descobre a verdade do passado de Lucy e quebra o Espelho Amaldiçoado no 20.º piso!',
        objectiveHud: 'A Maldição da Loira: 20.º Piso → Espelho → Portão',
        introLines: [
          'Passou exatamente um ano desde que escapaste com vida da tua antiga escola. Agora os rumores levaram-te aos 20 pisos da escola abandonada de Lake Street.',
          'Dizem que invocaram a Loira do Banheiro nestes corredores e muitos alunos começaram a desaparecer.',
          'Tenho de encontrar o Sal Consagrado, a Vela Negra e o Fragmento de Prata e subir até ao 20.º piso para destruir o Espelho Amaldiçoado.',
        ],
        victoryTitle: 'A Maldição da Loira Quebrada',
        victoryEpilogue:
          'No 20.º piso, o Espelho Amaldiçoado desfaz-se em mil estilhaços e a Loira do Banheiro desaparece para sempre. A maldição foi quebrada, a escola voltou finalmente ao normal e, na manhã luminosa antes do toque de entrada, {name} já sorri e conversa alegremente com os amigos no corredor.',
      },
      dlc_red_curse: {
        title: 'A Maldição de Vermelho',
        subtitle: 'Re/Member · Ciclo da Meia-Noite (Solo)',
        description:
          'Inspirado em Re/Member: preso sozinho às 00:00 pela Pessoa de Vermelho, procura as 6 partes do corpo espalhadas pela escola e coloca-as no Caixão da Capela. Cada vez que morres, a noite reinicia à meia-noite e anotas tudo num Diário Vermelho — até venceres, perderes a memória ao amanhecer e leres o diário para recordar!',
        objectiveHud: 'Busca pelo Corpo: Partes no Caixão {count}/6',
        introLines: [
          'As badaladas ecoam às 00:00. Estou sozinho dentro da escola banhada em vermelho... e uma voz infantil sussurra atrás de mim: «Procura o meu corpo...»',
          'Tenho de encontrar todas as 6 partes do corpo escondidas pela escola e trazê-las até ao Caixão na Capela. Mas se a Pessoa de Vermelho me matar, a noite recomeça às 00:00.',
          'Vou guardar este Diário Vermelho comigo: se eu morrer enquanto procuro, anotarei cada pista antes que o novo ciclo comece.',
        ],
        victoryTitle: 'A Busca pelo Corpo Concluída',
        victoryEpilogue:
          'As 6 partes do corpo repousam finalmente juntas dentro do Caixão da Capela. A Pessoa de Vermelho desfaz-se em cinzas ao amanhecer — mas {name} acorda sem qualquer memória da noite inteira, precisando ler cada página do Diário Vermelho para se lembrar de tudo.',
      },
      dlc_final_game: {
        title: 'Jogo Final',
        subtitle: 'Saw · Escola S. Julião, Portugal (00:00)',
        description:
          'Inspirado em Saw: atraído à Escola S. Julião em Portugal à meia-noite por uma mensagem anónima, ficas trancado por um boneco macabro. Supera perigos mortais, encontra áreas secretas, resolve quebra-cabeças em contrarrelógio para salvar 10 alunos e 1 professor — e escolhe entre fugir com todos ou ficar para trás e derrotar o assassino numa luta 2D estilo Street Fighter!',
        objectiveHud: 'Jogo Final: Reféns Salvos {count}/11',
        introLines: [
          '00:00 em ponto — Escola S. Julião, Portugal. Recebeste uma mensagem estranha para explorar a escola à meia-noite... e assim que entraste, os portões fecharam-se com aço.',
          'Num televisor antigo no átrio, um boneco sinistro de bochechas em espiral aparece com um sorriso frio: «Bem-vindo ao teu Jogo Final.»',
          'Tenho de superar armadilhas, descobrir passagens secretas e salvar os 10 alunos e o professor antes que o tempo de cada prova se esgote!',
        ],
        victoryTitle: 'O Jogo Final Terminou',
        victoryEpilogue:
          'Na Escola S. Julião, o pesadelo da meia-noite chega ao fim. {name} sobreviveu aos jogos mortais e decidiu o destino dos reféns e do verdadeiro culpado.',
      },
      dlc_white_labyrinth: {
        title: 'Labirinto da Noite Branca',
        subtitle: 'White Day · Siko & Milita (00:00)',
        description:
          'Baseado em White Day: A Labyrinth Named School: joga na pele de Siko, um estudante apaixonado pelas artes. Quando entra na escola à meia-noite para devolver o diário que a Milita deixou para trás e oferecer-lhe um presente do White Day, os portões trancam-se e a escola vira um labirinto sobrenatural patrulhado por um Zelador Possuído.',
        objectiveHud: 'Noite Branca: Talismãs {count}/4 · Diário',
        introLines: [
          'Meu nome é Siko. Sou apenas um estudante apaixonado pelas artes... e vim à escola depois da meia-noite por causa de uma única pessoa: a Milita.',
          'Ela deixou o seu diário para trás na carteira antes do fecho. Eu só queria devolvê-lo e entregar este presente do White Day...',
          'Mas num piscar de olhos as grades caíram, o relógio parou nas 00:00 e o som de chaves enferrujadas ecoa nos corredores. A vida acabou de mudar para um pesadelo.',
        ],
        victoryTitle: 'O Labirinto da Noite Branca Desfez-se',
        victoryEpilogue:
          'Os 4 Talismãs dos Elementos purificaram o Santuário Escolar ao redor do Diário da Milita. {name} enfrentou o terror da meia-noite e selou o destino desta Noite Branca.',
      },
    },
  },
  'pt-BR': {
    menuButton: 'DLC',
    lilyEscape: {
      title: 'Fuga da Lily',
      subtitle: 'Dois anos depois dos eventos principais',
      description: 'Dois anos após os eventos principais, Lily fica presa na Biblioteca Infinita quando os colegas despertam o fantasma do zelador. Recolha os 16 livros proibidos para escapar.',
      narratorLabel: 'Narração',
      lilyName: 'Lily',
      introNarration: [
        'Dois anos se passaram desde a noite em que a escola nos devolveu quase inteiros. Lily tentou esquecer. Quase conseguiu.',
        'Mas os colegas dela encontraram a sala proibida do zelador e, por brincadeira, leram em voz alta o nome escrito na porta. Algo acordou.',
        'Quando as luzes voltaram, Lily estava sozinha. As estantes não tinham fim, os corredores se repetiam, e o ar cheirava a papel velho e cera queimada.',
        'Dezesseis livros proibidos mantêm a Biblioteca Infinita fechada. Só quando o último for recolhido a porta de saída vai existir de novo. E o zelador não quer que ela saia.',
      ],
      lilyIntroLine: 'Dezesseis livros… Tudo bem. Eu quero ir para casa. Vou encontrar todos.',
      continueHint: 'Toque na tela, Enter ou A para continuar',
      skipButton: 'Pular',
      booksObjective: 'Livros proibidos',
      homeNarration: [
        'O último livro se fechou com um estalo seco. As estantes se dobraram sobre si mesmas e, pela primeira vez em horas, apareceu uma porta de verdade.',
        'Lily não olhou para trás. Correu pelo pátio vazio, pela rua escura, até a luz amarela que conhecia desde criança.',
        'Quando a porta de casa se fechou atrás dela, as pernas cederam. Encostou-se na madeira, de olhos fechados, e deixou o ar sair devagar. Estava em casa. Estava a salvo.',
      ],
      lilyReliefLine: 'Acabou… Estou em casa. Nunca mais volto àquela biblioteca.',
      startButton: 'Começar',
      gameOverTitle: 'Fim de jogo',
      caughtText: 'O fantasma do zelador pegou você. Tente de novo ou desista.',
      retryButton: 'Tentar de novo',
      giveUpButton: 'Desistir',
      returnButton: 'Voltar ao DLC',
    },
    menuLockedTag: 'Bloqueado',
    menuUnlockedTag: 'Liberado',
    screenTitle: 'DLC · Crônicas Pós-Maldição',
    screenSubtitle: 'Capítulo jogável extra para quem quebrou a maldição na raiz.',
    lockedTitle: 'Conteúdo DLC Bloqueado',
    lockedDesc:
      'Para liberar a DLC, você precisa completar o Final Verdadeiro (Final Secreto — A Verdade da Fundação), purificando o Santuário e abrindo o Portão Principal pela verdade.',
    quickEndingsWarning:
      'Atenção: Finais rápidos (Terraço com Pé-de-Cabra, Pacto Carmesim ou fugas sem purificar) NÃO contam para liberar a DLC.',
    trueEndingLabel: 'Final Verdadeiro (Obrigatório)',
    quickEndingsLabel: 'Finais rápidos feitos (não liberam)',
    unlockedBanner: 'Final Verdadeiro concluído — A DLC está liberada para jogar.',
    playButton: 'Jogar DLC',
    continueButton: 'Continuar DLC',
    savedCheckpointLabel: 'Progresso salvo',
    replayButton: 'Jogar Novamente',
    completedBadge: 'Concluída',
    bestTimeLabel: 'Melhor Tempo',
    difficultyLabel: 'Dificuldade',
    objectiveLabel: 'Objetivo',
    victoryBadge: 'DLC Concluída',
    backToDlcMenu: 'Voltar para DLC',
    amuletUnlockedLabel: 'Amuleto da Lucy obtido · Necessário para a próxima aventura',
    farewellCaption: 'Despedida no Portão de Lake Street — {name} e Lucy',
    restoredCorridorCaption:
      'A escola voltou ao normal — {name} conversa feliz com os amigos no corredor antes das aulas começarem',
    narratorContinuation:
      'A tua aventura não terminou, ainda tens mais a descobrir e a resolver, a jornada do pesadelo ainda não terminou.',
    selectableDifficultyHints: {
      medium: 'Experiência equilibrada pelos 20 andares.',
      hard: 'A Loira do Banheiro fica mais esperta e arma emboscadas de surpresa.',
      nightmare:
        'Emboscadas + armadilhas rápidas + espelhos ilusórios + Pistola Infinita secreta no banheiro do 2.º Andar.',
    },
    redCurseDifficultyHints: {
      medium: 'Busca pelo Corpo equilibrada à meia-noite com reinício às 00:00 e Diário Vermelho.',
      hard: 'A Pessoa de Vermelho caça mais rápido, ouve passos de longe e cerca as alas principais.',
      nightmare:
        'Perseguição implacável + armadilhas sangrentas + ilusões sombrias em cada ciclo das 00:00.',
    },
    redCurseEnding: {
      amnesiaBadge: 'Amanhecer · Memória Apagada',
      amnesiaTitle: 'Você acordou... mas não se lembra de nada',
      amnesiaText:
        'O sol nasce sobre a escola. Você sobreviveu à Busca pelo Corpo e a maldição desapareceu — porém, como ditam as regras da Pessoa de Vermelho, todas as memórias da noite sangrenta foram apagadas da sua mente. Em suas mãos há um caderno manchado de carmesim: o seu próprio Diário Vermelho.',
      readDiaryButton: 'Ler o Diário Vermelho para Lembrar',
      rememberedTitle: 'Memória Restaurada — Tudo Volta à Tona',
      rememberedText:
        'Ao virar cada página que você escreveu durante a meia-noite eterna, as lembranças retornam de repente: o caixão na capela, cada parte do corpo reunida e a silhueta da Pessoa de Vermelho. Você jamais esquecerá como venceu a Maldição de Vermelho.',
      diaryEmptyZeroDeaths:
        'Você sobreviveu sem morrer nenhuma vez! Nas páginas finais escreveu apenas: "00:00 — Encontrei todas as 6 partes do corpo e selei o caixão antes que a Pessoa de Vermelho me pegasse."',
      diarySummaryBadge: 'Registros do Diário Vermelho ({count} mortes)',
      loopLabel: 'Ciclo da Morte #{loop}',
      causeLabels: {
        stalker: 'Pego pela Pessoa de Vermelho',
        sanity: 'Colapso sob a maldição da meia-noite',
        trap: 'Preso na armadilha sangrenta',
      },
      partsAtDeathLabel: 'Partes no caixão',
      hintRemainingLabel: 'Última pista anotada',
    },
    finalGameDifficultyHints: {
      medium: 'Provas cronometradas justas na Escola S. Julião e combate 2D equilibrado.',
      hard: 'Temporizadores mais curtos, lâminas mais rápidas e o Zelador mais agressivo no duelo 2D.',
      nightmare: 'Tempo limite extremo nos quebra-cabeças, armadilhas letais e duelo final implacável.',
    },
    finalGameEnding: {
      escapedBadge: 'Final 1 · Fuga Sem Rosto',
      escapedTitle: 'Todos fugiram... mas o assassino escapou',
      escapedText:
        'Você atravessou o portão da Escola S. Julião com os sobreviventes antes da meia-noite terminar. As sirenes tocam ao longe, mas dentro da escola vazia o boneco volta a rir na escuridão: o verdadeiro mentor nunca foi desmascarado nem preso.',
      arrestedBadge: 'Final 2 · Justiça em S. Julião',
      arrestedTitle: 'O Zelador foi desmascarado e preso!',
      arrestedText:
        'Você ficou para trás enquanto os {saved} reféns corriam para a rua em segurança. No covil secreto, arrancou a máscara do assassino — revelando ser o Zelador da própria Escola S. Julião — e o derrotou no combate final, entregando-o algemado à polícia.',
      savedCounterLabel: 'Pessoas salvas',
      secretsCounterLabel: 'Áreas secretas',
      killerStatusEscaped: 'Assassino à solta (identidade oculta)',
      killerStatusArrested: 'Zelador da Escola S. Julião preso',
    },
    whiteLabyrinthDifficultyHints: {
      medium: 'Fuga de terror equilibrada pelos corredores sombrios com o Zelador Possuído.',
      hard: 'O Zelador Possuído patrulha mais rápido e percebe a lanterna e passos à distância.',
      nightmare: 'Lanterna limitada, perseguição implacável pelos 5 elementos e enigmas sem margem para erro.',
    },
    whiteLabyrinthEnding: {
      dawnBadge: 'Final 1 · Alvorada Branca (Com a Milita)',
      dawnTitle: 'Você saiu com a Milita antes do sol nascer',
      dawnText:
        'Com os 4 Talismãs dos Elementos alinhados sobre o Diário da Milita, a barreira do labirinto se desfaz em pétalas de luz branca. Entre os primeiros raios do amanhecer, Siko devolve o diário à Milita — e entrega a ela o presente do White Day.',
      sealedBadge: 'Final 2 · Obra Selada na Noite Branca',
      sealedTitle: 'Você selou o Labirinto por dentro para proteger a Milita',
      sealedText:
        'Quando os espíritos tentaram puxar a Milita de volta para o Santuário, Siko escolheu permanecer entre os quadros amaldiçoados para trancar o selo por dentro. Milita acorda segura ao amanhecer com seu diário completo, jurando nunca esquecer o estudante apaixonado pelas artes.',
      talismansCounterLabel: 'Talismãs Reunidos',
      diaryPagesCounterLabel: 'Páginas do Diário',
      secretsCounterLabel: 'Áreas Secretas',
      giftStatusLabel: 'Presente do White Day',
      giftDeliveredYes: 'Entregue à Milita',
      giftDeliveredNo: 'Guardado com você',
    },
    chapters: {
      dlc_lake_street: {
        title: 'A Maldição da Loira',
        subtitle: '1 Ano Depois · Lake Street (20 Andares)',
        description:
          'Um ano após escapar da escola original, investigue os 20 andares da escola abandonada de Lake Street onde a Loira do Banheiro foi invocada. Desvende puzzles e passagens secretas, descubra o passado de Lucy e quebre o Espelho no 20.º andar!',
        objectiveHud: 'A Maldição da Loira: 20.º Andar → Espelho → Portão',
        introLines: [
          'Um ano inteiro se passou desde que você escapou com vida da nossa escola. Agora você decide investigar a escola abandonada de Lake Street e seus 20 andares.',
          'Boatos dizem que invocaram a Loira do Banheiro aqui, e muitos alunos começaram a desaparecer.',
          'Preciso reunir o Sal Consagrado, a Vela Negra e o Fragmento de Prata e chegar ao 20.º andar para destruir o Espelho Amaldiçoado.',
        ],
        victoryTitle: 'A Maldição da Loira Quebrada',
        victoryEpilogue:
          'No 20.º andar, o Espelho Amaldiçoado se estilhaça e a Loira do Banheiro se desfaz na luz. Com a maldição quebrada, a escola volta totalmente ao normal e {name} aparece sorrindo e conversando com os amigos no corredor antes de as aulas começarem.',
      },
      dlc_red_curse: {
        title: 'A Maldição de Vermelho',
        subtitle: 'Re/Member · Ciclo da Meia-Noite (Solo)',
        description:
          'Baseado em Re/Member: preso sozinho às 00:00 pela Pessoa de Vermelho, encontre as 6 partes do corpo escondidas na escola e coloque-as no Caixão da Capela. Cada vez que morrer tentando, você anota tudo no Diário Vermelho e a noite reinicia — e ao vencer, perde a memória e precisa ler o diário para lembrar!',
        objectiveHud: 'Busca pelo Corpo: Partes no Caixão {count}/6',
        introLines: [
          'O relógio marca 00:00 em ponto. Estou sozinho dentro da escola tingida de vermelho... e uma voz infantil ecoa: "Procure o meu corpo..."',
          'Preciso encontrar as 6 partes do corpo espalhadas pelas alas da escola e colocá-las no Caixão da Capilla. Se a Pessoa de Vermelho me matar, volto para a meia-noite.',
          'Vou anotar tudo o que acontecer neste Diário Vermelho a cada morte, para nunca perder as pistas do que descobri.',
        ],
        victoryTitle: 'A Busca pelo Corpo Concluída',
        victoryEpilogue:
          'Todas as 6 partes do corpo descansam dentro do Caixão da Capela. Ao amanhecer a maldição se desfaz, mas {name} desperta sem nenhuma lembrança do pesadelo — lendo cada registro do próprio Diário Vermelho para recuperar a memória.',
      },
      dlc_final_game: {
        title: 'Jogo Final',
        subtitle: 'Saw · Escola S. Julião, Portugal (00:00)',
        description:
          'Baseado em Saw: atraído à Escola S. Julião em Portugal à meia-noite por uma mensagem, você fica preso por um boneco sinistro. Enfrente perigos mortais, ache áreas secretas, resolva quebra-cabeças com tempo limite para salvar 10 alunos e 1 professor — e decida entre fugir com todos ou ficar para trás e derrotar o assassino numa luta 2D estilo Street Fighter!',
        objectiveHud: 'Jogo Final: Reféns Salvos {count}/11',
        introLines: [
          '00:00 em ponto — Escola S. Julião, Portugal. Você recebeu uma mensagem convidando para explorar a escola à meia-noite... mas assim que entrou, tudo foi trancado.',
          'Numa TV velha no átrio, um boneco sinistro aparece com um sorriso macabro: "Bem-vindo ao seu Jogo Final."',
          'Preciso vencer os perigos, descobrir passagens secretas e salvar os 10 alunos e o professor antes que o tempo de cada desafio acabe!',
        ],
        victoryTitle: 'O Jogo Final Terminou',
        victoryEpilogue:
          'Na Escola S. Julião, os jogos mortais chegam ao fim. {name} sobreviveu à meia-noite e definiu o destino dos reféns e do verdadeiro assassino.',
      },
      dlc_white_labyrinth: {
        title: 'Labirinto da Noite Branca',
        subtitle: 'White Day · Siko & Milita (00:00)',
        description:
          'Baseado em White Day: A Labyrinth Named School: jogue na pele de Siko, um estudante apaixonado pelas artes. Ao entrar na escola à meia-noite para devolver o diário que Milita deixou para trás e dar a ela um presente do White Day, tudo muda para um pesadelo com um Zelador Possuído e enigmas dos elementos.',
        objectiveHud: 'Noite Branca: Talismãs {count}/4 · Diário',
        introLines: [
          'Meu nome é Siko. Sou apenas um estudante apaixonado pelas artes... e entrei na escola após a meia-noite por causa de uma única pessoa: a Milita.',
          'Ela deixou o diário dela para trás antes de fechar o portão. Eu só queria devolvê-lo junto com este presente do White Day...',
          'Mas de repente as grades desceram, o relógio parou às 00:00 e um molho de chaves enferrujadas ecoa pelo corredor. Tudo virou um pesadelo.',
        ],
        victoryTitle: 'O Labirinto da Noite Branca Se Desfez',
        victoryEpilogue:
          'Os 4 Talismãs dos Elementos purificaram o Santuário ao redor do Diário da Milita. {name} venceu o terror da meia-noite e decidiu o desfecho desta Noite Branca.',
      },
    },
  },
  es: {
    menuButton: 'DLC',
    lilyEscape: {
      title: 'La huida de Lily',
      subtitle: 'Dos años después de los acontecimientos principales',
      description: 'Dos años después de los sucesos principales, Lily queda atrapada en la Biblioteca Infinita cuando sus compañeros despiertan al fantasma del conserje. Recoge los 16 libros prohibidos para escapar.',
      narratorLabel: 'Narración',
      lilyName: 'Lily',
      introNarration: [
        'Han pasado dos años desde la noche en que la escuela nos devolvió casi enteros. Lily intentó olvidar. Casi lo consiguió.',
        'Pero sus compañeros encontraron la sala prohibida del conserje y, por juego, leyeron en voz alta el nombre escrito en la puerta. Algo despertó.',
        'Cuando volvieron las luces, Lily estaba sola. Las estanterías no tenían fin, los pasillos se repetían y el aire olía a papel viejo y cera quemada.',
        'Dieciséis libros prohibidos mantienen cerrada la Biblioteca Infinita. Solo cuando recoja el último volverá a existir la puerta de salida. Y el conserje no quiere que ella salga.',
      ],
      lilyIntroLine: 'Dieciséis libros… Está bien. Quiero volver a casa. Los encontraré todos.',
      continueHint: 'Toca la pantalla, Enter o A para continuar',
      skipButton: 'Saltar',
      booksObjective: 'Libros prohibidos',
      homeNarration: [
        'El último libro se cerró con un chasquido seco. Las estanterías se plegaron sobre sí mismas y, por primera vez en horas, apareció una puerta de verdad.',
        'Lily no miró atrás. Corrió por el patio vacío, por la calle oscura, hasta la luz amarilla que conocía desde niña.',
        'Cuando la puerta de casa se cerró tras ella, las piernas le fallaron. Se apoyó en la madera, con los ojos cerrados, y dejó salir el aire despacio. Estaba en casa. Estaba a salvo.',
      ],
      lilyReliefLine: 'Se acabó… Estoy en casa. Nunca volveré a esa biblioteca.',
      startButton: 'Empezar',
      gameOverTitle: 'Fin del juego',
      caughtText: 'El fantasma del conserje te ha atrapado. Inténtalo otra vez o abandona.',
      retryButton: 'Intentarlo de nuevo',
      giveUpButton: 'Abandonar',
      returnButton: 'Volver al DLC',
    },
    menuLockedTag: 'Bloqueado',
    menuUnlockedTag: 'Desbloqueado',
    screenTitle: 'DLC · Crónicas Posmaldición',
    screenSubtitle: 'Capítulo jugable extra por completar el Final Verdadero.',
    lockedTitle: 'Contenido DLC Bloqueado',
    lockedDesc:
      'Para desbloquear la DLC debes lograr el Final Verdadero (Final Secreto — La Verdad de la Fundación), purificando el Santuario y abriendo el Portón Principal con la verdad.',
    quickEndingsWarning:
      'Aviso: Los finales rápidos (Azotea con Palanca, Pacto Carmesí o escapes sin purificar) NO desbloquean la DLC.',
    trueEndingLabel: 'Final Verdadero (Obligatorio)',
    quickEndingsLabel: 'Finales rápidos logrados (no cuentan)',
    unlockedBanner: 'Final Verdadero completado — La DLC está lista para jugar.',
    playButton: 'Jugar DLC',
    continueButton: 'Continuar DLC',
    savedCheckpointLabel: 'Progreso guardado',
    replayButton: 'Rejugar',
    completedBadge: 'Completada',
    bestTimeLabel: 'Mejor Tiempo',
    difficultyLabel: 'Dificultad',
    objectiveLabel: 'Objetivo',
    victoryBadge: 'DLC Completada',
    backToDlcMenu: 'Volver a la DLC',
    amuletUnlockedLabel: 'Amuleto de Lucy obtenido · Necesario para la próxima aventura',
    farewellCaption: 'Despedida ante el Portón de Lake Street — {name} y Lucy',
    restoredCorridorCaption:
      'La escuela volvió a la normalidad — {name} charla feliz con sus amigos en el pasillo antes de empezar las clases',
    narratorContinuation:
      'Tu aventura no ha terminado; aún tienes mucho por descubrir y resolver, la jornada de la pesadilla aún no ha terminado.',
    selectableDifficultyHints: {
      medium: 'Recorrido equilibrado por los 20 pisos.',
      hard: 'La Rubia del Baño es más astuta y tiende emboscadas por sorpresa.',
      nightmare:
        'Emboscadas + trampas rápidas + espejos engañosos + Pistola Infinita secreta en el baño del 2.º piso.',
    },
    redCurseDifficultyHints: {
      medium: 'Búsqueda del Cuerpo equilibrada a medianoche con reinicio a las 00:00 y Diario Rojo.',
      hard: 'La Persona de Rojo patrulla más rápido, oye pasos lejanos y vigila las alas clave.',
      nightmare:
        'Persecución implacable + trampas sangrientas + ilusiones oscuras en cada bucle de las 00:00.',
    },
    redCurseEnding: {
      amnesiaBadge: 'Amanecer · Memoria Borrada',
      amnesiaTitle: 'Despertaste... pero no recuerdas nada',
      amnesiaText:
        'Sale el sol sobre la escuela. Sobreviviste a la Búsqueda del Cuerpo y la maldición desapareció, pero todos los recuerdos de la noche sangrienta fueron borrados de tu mente. En tus manos sostienes tu propio Diario Rojo.',
      readDiaryButton: 'Leer el Diario Rojo para Recordar',
      rememberedTitle: 'Memoria Restaurada — Todo Regresa',
      rememberedText:
        'Al leer cada página escrita por ti durante el bucle de medianoche, los recuerdos vuelven de golpe: el ataúd en la capilla, cada parte reunida y la figura de la Persona de Rojo.',
      diaryEmptyZeroDeaths:
        '¡Sobreviviste sin morir ni una sola vez! En las páginas finales escribiste: "00:00 — Hallé las 6 partes del cuerpo y sellé el ataúd antes de caer ante la Persona de Rojo."',
      diarySummaryBadge: 'Registros del Diario Rojo ({count} muertes)',
      loopLabel: 'Ciclo de Muerte #{loop}',
      causeLabels: {
        stalker: 'Atrapado por la Persona de Rojo',
        sanity: 'Colapso bajo la maldición de medianoche',
        trap: 'Atrapado en una trampa sangrienta',
      },
      partsAtDeathLabel: 'Partes en el ataúd',
      hintRemainingLabel: 'Última pista anotada',
    },
    finalGameDifficultyHints: {
      medium: 'Pruebas contrarreloj equilibradas en S. Julião y duelo 2D justo.',
      hard: 'Menos tiempo en cada rompecabezas, sierras veloces y Conserje agresivo en combate 2D.',
      nightmare: 'Cuenta atrás extrema, trampas letales y un duelo 2D implacable contra el Conserje.',
    },
    finalGameEnding: {
      escapedBadge: 'Final 1 · Huida Sin Rostro',
      escapedTitle: 'Todos escaparon... pero el asesino huyó',
      escapedText:
        'Cruzaste el portón de la Escuela S. Julião junto a los supervivientes. La policía llega al lugar, pero en la escuela vacía el muñeco ríe de nuevo: el asesino jamás fue desenmascarado ni arrestado.',
      arrestedBadge: 'Final 2 · Justicia en S. Julião',
      arrestedTitle: '¡El Conserje fue desenmascarado y arrestado!',
      arrestedText:
        'Te quedaste atrás mientras los {saved} rehenes huían a salvo. En la guarida oculta desenmascaraste al asesino — revelando ser el Conserje de S. Julião — y lo derrotaste en combate 2D hasta verlo arrestado.',
      savedCounterLabel: 'Personas salvadas',
      secretsCounterLabel: 'Zonas secretas',
      killerStatusEscaped: 'Asesino suelto (identidad oculta)',
      killerStatusArrested: 'Conserje de S. Julião arrestado',
    },
    whiteLabyrinthDifficultyHints: {
      medium: 'Supervivencia equilibrada entre pasillos oscuros frente al Conserje Poseído.',
      hard: 'El Conserje Poseído patrulla más rápido y detecta pasos y linterna a distancia.',
      nightmare: 'Acecho implacable por los 4 talismanes y acertijos bajo presión total.',
    },
    whiteLabyrinthEnding: {
      dawnBadge: 'Final 1 · Alba Blanca (Con Milita)',
      dawnTitle: 'Escapaste junto a Milita antes del amanecer',
      dawnText:
        'Con los 4 Talismanes Elementales alineados sobre el Diario de Milita, la barrera del laberinto se rompe en luz blanca. Siko devuelve el diario a Milita y por fin le entrega su regalo del White Day.',
      sealedBadge: 'Final 2 · Obra Sellada en la Noche Blanca',
      sealedTitle: 'Sellaste el Laberinto desde dentro para salvar a Milita',
      sealedText:
        'Cuando los espíritus intentaron arrastrar a Milita de vuelta al Santuario, Siko eligió quedarse entre los lienzos malditos para cerrar el sello desde dentro. Milita despierta a salvo al alba con su diario intacto, sin olvidar jamás al joven artista.',
      talismansCounterLabel: 'Talismanes Reunidos',
      diaryPagesCounterLabel: 'Páginas del Diario',
      secretsCounterLabel: 'Zonas Secretas',
      giftStatusLabel: 'Regalo de White Day',
      giftDeliveredYes: 'Entregado a Milita',
      giftDeliveredNo: 'Conservado contigo',
    },
    chapters: {
      dlc_lake_street: {
        title: 'La Maldición de la Rubia',
        subtitle: '1 Año Después · Lake Street (20 Pisos)',
        description:
          'Un año después de escapar, explora los 20 pisos de la escuela abandonada de Lake Street tras invocaciones de la Rubia del Baño. Resuelve acertijos, descubre sitios secretos, acompaña al espíritu de Lucy y rompe el Espejo Maldito en el piso 20.',
        objectiveHud: 'La Maldición de la Rubia: Piso 20 → Espejo → Portón',
        introLines: [
          'Ha pasado exactamente un año desde que escapé vivo de nuestra escuela. Hoy vengo a investigar los 20 pisos de Lake Street.',
          'Dicen que invocaron a la Rubia del Baño aquí y varios alumnos comenzaron a desaparecer.',
          'Debo hallar las 3 reliquias y subir hasta el piso 20 para romper el Espejo Maldito antes de que ella me alcance.',
        ],
        victoryTitle: 'La Maldición de la Rubia Rota',
        victoryEpilogue:
          'En el piso 20, el Espejo Maldito vuela en mil pedazos y la maldición queda destruida. La escuela regresa por completo a la normalidad y, antes de que comiencen las clases, {name} conversa alegremente con sus amigos en el luminoso pasillo.',
      },
      dlc_red_curse: {
        title: 'La Maldición de Rojo',
        subtitle: 'Re/Member · Bucle de Medianoche (Solo)',
        description:
          'Basado en Re/Member: atrapado solo a las 00:00 por la Persona de Rojo, busca las 6 partes del cuerpo por la escuela y colócalas en el Ataúd de la Capilla. Cada muerte reinicia la noche y queda escrita en tu Diario Rojo — al terminar pierdes la memoria y lees el diario para recordar.',
        objectiveHud: 'Búsqueda del Cuerpo: Ataúd {count}/6',
        introLines: [
          'Las campanadas suenan a las 00:00. Estoy completamente solo bajo la luz roja... y una voz susurra: "Busca mi cuerpo..."',
          'Debo encontrar las 6 partes del cuerpo repartidas por la escuela y llevarlas al Ataúd de la Capilla. Si la Persona de Rojo me mata, volveré a la medianoche.',
          'Llevaré conmigo este Diario Rojo para anotar todo lo ocurrido en cada muerte antes del próximo bucle.',
        ],
        victoryTitle: 'Búsqueda del Cuerpo Completada',
        victoryEpilogue:
          'Las 6 partes reposan juntas en el Ataúd. La maldición se disipa al alba, pero {name} despierta sin recuerdos de la noche y lee cada página de su Diario Rojo para recordar todo lo vivido.',
      },
      dlc_final_game: {
        title: 'Juego Final',
        subtitle: 'Saw · Escuela S. Julião, Portugal (00:00)',
        description:
          'Inspirado en Saw: atraído a medianoche a la Escuela S. Julião en Portugal por un mensaje, quedas atrapado por un siniestro muñeco. Supera peligros mortales, descubre áreas secretas, resuelve puzles contrarreloj para rescatar a 10 alumnos y 1 profesor — ¡y elige huir con todos o quedarte atrás a derrotar al asesino en un combate 2D estilo Street Fighter!',
        objectiveHud: 'Juego Final: Rehenes Salvados {count}/11',
        introLines: [
          '00:00 en punto — Escuela S. Julião, Portugal. Recibiste un mensaje invitándote a explorar la escuela a medianoche... y al entrar, las puertas se sellaron.',
          'En un viejo televisor, un macabro muñeco sonríe: "Bienvenido a tu Juego Final."',
          'Debo superar sierras y trampas, hallar zonas secretas y salvar a los 10 alumnos y al profesor antes de que acabe el tiempo.',
        ],
        victoryTitle: 'El Juego Final Terminó',
        victoryEpilogue:
          'La pesadilla de medianoche en la Escuela S. Julião termina. {name} sobrevivió a las pruebas y selló el destino de todos.',
      },
      dlc_white_labyrinth: {
        title: 'Laberinto de la Noche Blanca',
        subtitle: 'White Day · Siko & Milita (00:00)',
        description:
          'Basado en White Day: A Labyrinth Named School: juega como Siko, un estudiante apasionado por las artes. Al colarte en la escuela de noche para devolver el diario que Milita dejó atrás, las puertas se sellan y el Conserje Poseído convierte todo en una pesadilla.',
        objectiveHud: 'Noche Blanca: Talismanes {count}/4 · Diario',
        introLines: [
          'Me llamo Siko, un estudiante apasionado por las artes. Entré a la escuela después de medianoche solo por una persona: Milita.',
          'Dejó su diario olvidado sobre el pupitre antes de irse. Yo solo quería devolvérselo junto con mi regalo del White Day...',
          'Pero las persianas de acero cayeron, el reloj se congeló en las 00:00 y unas llaves oxidadas resuenan por el pasillo. Todo se volvió una pesadilla.',
        ],
        victoryTitle: 'El Laberinto de la Noche Blanca Cede',
        victoryEpilogue:
          'Los 4 Talismanes Elementales purificaron el Santuario junto al Diario de Milita. {name} sobrevivió a la medianoche y selló el destino de la Noche Blanca.',
      },
    },
  },
  fr: {
    menuButton: 'DLC',
    lilyEscape: {
      title: 'La fuite de Lily',
      subtitle: 'Deux ans après les événements principaux',
      description: 'Deux ans après les événements principaux, Lily est piégée dans la Bibliothèque Infinie lorsque ses camarades réveillent le fantôme du concierge. Récupérez les 16 livres interdits pour vous échapper.',
      narratorLabel: 'Narration',
      lilyName: 'Lily',
      introNarration: [
        'Deux ans ont passé depuis la nuit où l’école nous a rendus presque entiers. Lily a essayé d’oublier. Elle a presque réussi.',
        'Mais ses camarades ont trouvé la salle interdite du concierge et, pour rire, ont lu à voix haute le nom gravé sur la porte. Quelque chose s’est réveillé.',
        'Quand la lumière est revenue, Lily était seule. Les rayonnages n’avaient pas de fin, les couloirs se répétaient et l’air sentait le vieux papier et la cire brûlée.',
        'Seize livres interdits gardent la Bibliothèque Infinie fermée. La porte de sortie ne réapparaîtra qu’une fois le dernier ramassé. Et le concierge ne veut pas qu’elle sorte.',
      ],
      lilyIntroLine: 'Seize livres… D’accord. Je veux rentrer à la maison. Je les trouverai tous.',
      continueHint: 'Touche l’écran, Entrée ou A pour continuer',
      skipButton: 'Passer',
      booksObjective: 'Livres interdits',
      homeNarration: [
        'Le dernier livre s’est refermé dans un claquement sec. Les rayonnages se sont repliés sur eux-mêmes et, pour la première fois depuis des heures, une vraie porte est apparue.',
        'Lily n’a pas regardé en arrière. Elle a couru à travers la cour vide, la rue sombre, jusqu’à la lumière jaune qu’elle connaissait depuis l’enfance.',
        'Quand la porte de la maison s’est refermée derrière elle, ses jambes ont lâché. Elle s’est adossée au bois, les yeux fermés, et a laissé l’air sortir lentement. Elle était chez elle. Elle était en sécurité.',
      ],
      lilyReliefLine: 'C’est fini… Je suis à la maison. Je ne retournerai jamais dans cette bibliothèque.',
      startButton: 'Commencer',
      gameOverTitle: 'Fin de partie',
      caughtText: 'Le fantôme du concierge t’a attrapée. Réessaie ou abandonne.',
      retryButton: 'Réessayer',
      giveUpButton: 'Abandonner',
      returnButton: 'Retour au DLC',
    },
    menuLockedTag: 'Verrouillé',
    menuUnlockedTag: 'Débloqué',
    screenTitle: 'DLC · Chroniques Après-Malédiction',
    screenSubtitle: 'Chapitre jouable débloqué par la Vraie Fin.',
    lockedTitle: 'Contenu DLC Verrouillé',
    lockedDesc:
      'Pour débloquer le DLC, terminez la Vraie Fin (Fin Secrète — La Vérité de la Fondation) en purifiant le Sanctuaire et en ouvrant le Grand Portail par la vérité.',
    quickEndingsWarning:
      'Attention : les fins rapides (Toit au Pied-de-Biche, Pacte Cramoisi ou fuites incomplètes) ne débloquent PAS le DLC.',
    trueEndingLabel: 'Vraie Fin (Requise)',
    quickEndingsLabel: 'Fins rapides obtenues (ne comptent pas)',
    unlockedBanner: 'Vraie Fin atteinte — Le DLC est maintenant jouable.',
    playButton: 'Jouer au DLC',
    continueButton: 'Continuer le DLC',
    savedCheckpointLabel: 'Sauvegarde',
    replayButton: 'Rejouer',
    completedBadge: 'Terminé',
    bestTimeLabel: 'Meilleur Temps',
    difficultyLabel: 'Difficulté',
    objectiveLabel: 'Objectif',
    victoryBadge: 'DLC Terminé',
    backToDlcMenu: 'Retour au DLC',
    amuletUnlockedLabel: 'Amulette de Lucy obtenue · Nécessaire pour la prochaine aventure',
    farewellCaption: 'Adieux devant le Portail de Lake Street — {name} et Lucy',
    restoredCorridorCaption:
      'L’école est redevenue normale — {name} discute joyeusement avec ses amis dans le couloir avant le début des cours',
    narratorContinuation:
      'Ton aventure n’est pas terminée : tu as encore tant à découvrir et à résoudre, le voyage du cauchemar n’est pas encore fini.',
    selectableDifficultyHints: {
      medium: 'Exploration équilibrée sur les 20 étages.',
      hard: 'La Blonde des Toilettes anticipe vos déplacements pour vous tendre des embuscades.',
      nightmare:
        'Embuscades + pièges rapides + miroirs trompeurs + Pistolet Infini caché aux toilettes du 2e étage.',
    },
    redCurseDifficultyHints: {
      medium: 'Quête du Corps équilibrée à minuit avec retour à 00:00 et Journal Rouge.',
      hard: 'La Fille en Rouge chasse plus vite, entend vos pas de loin et garde les ailes clés.',
      nightmare:
        'Traque implacable + pièges sanglants + illusions obscures à chaque boucle de 00:00.',
    },
    redCurseEnding: {
      amnesiaBadge: 'Aube · Mémoire Effacée',
      amnesiaTitle: 'Vous êtes réveillé... sans aucun souvenir',
      amnesiaText:
        'Le jour se lève sur l’école. Vous avez achevé la Quête du Corps et brisé la malédiction, mais tous les souvenirs de cette nuit sanglante ont disparu de votre esprit. Dans vos mains repose votre Journal Rouge.',
      readDiaryButton: 'Lire le Journal Rouge pour se Souvenir',
      rememberedTitle: 'Mémoire Retrouvée — La Vérité Revient',
      rememberedText:
        'En lisant chaque page écrite pendant la boucle de minuit, vos souvenirs affluent soudain : le cercueil de la chapelle, chaque membre retrouvé et l’ombre de la Fille en Rouge.',
      diaryEmptyZeroDeaths:
        'Vous avez survécu sans jamais mourir ! Sur la dernière page est écrit : « 00:00 — J’ai réuni les 6 parties du corps et scellé le cercueil avant qu’elle ne m’attrape. »',
      diarySummaryBadge: 'Entrées du Journal Rouge ({count} morts)',
      loopLabel: 'Boucle Mortelle #{loop}',
      causeLabels: {
        stalker: 'Tué par la Fille en Rouge',
        sanity: 'Effondré sous la malédiction de minuit',
        trap: 'Piégé dans l’étau sanglant',
      },
      partsAtDeathLabel: 'Membres dans le cercueil',
      hintRemainingLabel: 'Dernier indice noté',
    },
    finalGameDifficultyHints: {
      medium: 'Épreuves chronométrées équilibrées à S. Julião et duel 2D juste.',
      hard: 'Chronos plus courts, pièges rapides et Concierge plus agressif en combat 2D.',
      nightmare: 'Compte à rebours extrême, pièges mortels et combat 2D sans pitié.',
    },
    finalGameEnding: {
      escapedBadge: 'Fin 1 · Fuite Sans Visage',
      escapedTitle: 'Tous ont fui... mais le tueur reste libre',
      escapedText:
        'Vous franchissez le portail de l’école S. Julião avec les otages sauvés. Mais dans l’école vide, la marionnette rit à nouveau dans le noir : le véritable tueur n’a jamais été démasqué ni arrêté.',
      arrestedBadge: 'Fin 2 · Justice à S. Julião',
      arrestedTitle: 'Le Concierge est démasqué et arrêté !',
      arrestedText:
        'Vous êtes resté derrière pendant que les {saved} otages fuyaient en sécurité. Dans le repaire, vous avez arraché le masque du tueur — révélant le Concierge de S. Julião — et l’avez vaincu en duel 2D avant son arrestation.',
      savedCounterLabel: 'Personnes sauvées',
      secretsCounterLabel: 'Zones secrètes',
      killerStatusEscaped: 'Tueur en liberté (identité inconnue)',
      killerStatusArrested: 'Concierge de S. Julião arrêté',
    },
    whiteLabyrinthDifficultyHints: {
      medium: 'Survie équilibrée dans les couloirs sombres face au Concierge Possédé.',
      hard: 'Le Concierge Possédé patrouille plus vite et repère la lampe et les pas de loin.',
      nightmare: 'Traque impitoyable à travers les 4 talismans et énigmes sans aucune marge.',
    },
    whiteLabyrinthEnding: {
      dawnBadge: 'Fin 1 · Aube Blanche (Avec Milita)',
      dawnTitle: 'Vous avez fui avec Milita avant le lever du jour',
      dawnText:
        'Les 4 Talismans Élémentaires alignés autour du Journal de Milita brisent la barrière du labyrinthe. Siko rend son journal à Milita et lui offre enfin son cadeau de White Day.',
      sealedBadge: 'Fin 2 · Chef-d’Œuvre Scellé',
      sealedTitle: 'Vous avez scellé le Labyrinthe de l’intérieur pour protéger Milita',
      sealedText:
        'Alors que les esprits tentaient de retenir Milita dans le Sanctuaire, Siko choisit de rester parmi les toiles maudites pour verrouiller le sceau de l’intérieur. Milita s’éveille saine et sauve à l’aube avec son journal complet.',
      talismansCounterLabel: 'Talismans Réunis',
      diaryPagesCounterLabel: 'Pages du Journal',
      secretsCounterLabel: 'Zones Secrètes',
      giftStatusLabel: 'Cadeau de White Day',
      giftDeliveredYes: 'Offert à Milita',
      giftDeliveredNo: 'Gardé avec vous',
    },
    chapters: {
      dlc_lake_street: {
        title: 'La Malédiction de la Blonde',
        subtitle: '1 An Plus Tard · Lake Street (20 Étages)',
        description:
          'Un an après votre fuite, explorez les 20 étages de l’école abandonnée de Lake Street. Résolvez les énigmes, percez le passé de Lucy, rassemblez les 3 reliques et brisez le Miroir Maudit au 20e étage.',
        objectiveHud: 'La Malédiction : 20e Étage → Miroir → Portail',
        introLines: [
          'Un an s’est écoulé depuis notre fuite. Me voici face aux 20 étages de l’école abandonnée de Lake Street.',
          'La Blonde des Toilettes aurait été invoquée ici, et plusieurs élèves ont disparu sans laisser de traces.',
          'Je dois réunir les 3 reliques du rituel et atteindre le 20e étage pour détruire son Miroir Maudit.',
        ],
        victoryTitle: 'La Malédiction de la Blonde Brisée',
        victoryEpilogue:
          'Au 20e étage, le Miroir Maudit vole en éclats et la malédiction est brisée. L’école retrouve son calme d’origine et, sous le soleil du matin avant le début des cours, {name} sourit en parlant avec ses amis dans le couloir.',
      },
      dlc_red_curse: {
        title: 'La Malédiction de Rouge',
        subtitle: 'Re/Member · Boucle de Minuit (Solo)',
        description:
          'Inspiré de Re/Member : seul à 00:00 face à la Fille en Rouge, retrouvez les 6 parties du corps dans l’école et déposez-les dans le Cercueil. Chaque mort consigne l’événement dans votre Journal Rouge et relance la nuit — puis à la fin vous perdez la mémoire et lisez le journal pour vous souvenir.',
        objectiveHud: 'Quête du Corps : Cercueil {count}/6',
        introLines: [
          'Minuit sonne. Je suis seul dans cette école baignée de rouge... et une voix murmure : « Cherche mon corps... »',
          'Je dois retrouver les 6 parties du corps et les placer dans le Cercueil de la Chapelle. Si la Fille en Rouge me tue, minuit recommence.',
          'Je vais tout noter dans ce Journal Rouge à chaque mort afin de ne jamais perdre la trace des indices.',
        ],
        victoryTitle: 'Quête du Corps Achevée',
        victoryEpilogue:
          'Les 6 parties du corps reposent dans le Cercueil. La malédiction s’efface à l’aube, mais {name} se réveille amnésique et lit son Journal Rouge pour tout se rappeler.',
      },
      dlc_final_game: {
        title: 'Jeu Final',
        subtitle: 'Saw · École S. Julião, Portugal (00:00)',
        description:
          'Inspiré de Saw : attiré à minuit à l’école S. Julião au Portugal par un message, vous êtes piégé par une marionnette sinistre. Affrontez les pièges mortels, trouvez les zones secrètes, résolvez les casse-têtes à temps pour sauver 10 élèves et 1 professeur — puis fuyez tous ou affrontez le tueur en duel 2D façon Street Fighter !',
        objectiveHud: 'Jeu Final : Otages Sauvés {count}/11',
        introLines: [
          '00:00 pile — École S. Julião, Portugal. Un message vous a attiré ici à minuit... et les grilles d’acier viennent de se refermer.',
          'Sur un écran cathodique, une marionnette macabre s’adresse à vous : « Bienvenue dans votre Jeu Final. »',
          'Je dois survivre aux lames, percer les passages secrets et sauver les 10 élèves et le professeur avant la fin du chrono !',
        ],
        victoryTitle: 'Le Jeu Final Est Terminé',
        victoryEpilogue:
          'À l’école S. Julião, le jeu mortel prend fin. {name} a survécu à minuit et scellé le sort de tous les otages et du coupable.',
      },
      dlc_white_labyrinth: {
        title: 'Labyrinthe de la Nuit Blanche',
        subtitle: 'White Day · Siko & Milita (00:00)',
        description:
          'Inspiré de White Day: A Labyrinth Named School : incarnez Siko, étudiant passionné par les arts. Venu à minuit rendre le journal oublié par Milita avec un cadeau de White Day, l’école se verrouille et bascule dans un cauchemar traqué par un Concierge Possédé.',
        objectiveHud: 'Nuit Blanche : Talismans {count}/4 · Journal',
        introLines: [
          'Je m’appelle Siko, je suis étudiant passionné par les arts. Je me suis glissé dans le lycée après minuit pour une seule personne : Milita.',
          'Elle a laissé son journal derrière elle avant le couvre-feu. Je voulais juste le lui rendre avec ce cadeau de White Day...',
          'Mais les grilles sont tombées, minuit s’est figé à 00:00 et un trousseau de clés résonne dans le noir. Tout bascule dans un cauchemar.',
        ],
        victoryTitle: 'Le Labyrinthe de la Nuit Blanche Cède',
        victoryEpilogue:
          'Les 4 Talismans Élémentaires ont purifié le Sanctuaire autour du Journal de Milita. {name} a survécu à minuit et scellé le destin de cette Nuit Blanche.',
      },
    },
  },
  en: {
    menuButton: 'DLC',
    lilyEscape: {
      title: "Lily's Escape",
      subtitle: 'Two years after the main events',
      description: "Two years after the main events, Lily is trapped in the Infinite Library when her classmates awaken the janitor's ghost. Collect the 16 forbidden books to escape.",
      narratorLabel: 'Narration',
      lilyName: 'Lily',
      introNarration: [
        'Two years have passed since the night the school gave us back almost whole. Lily tried to forget. She almost managed.',
        'But her classmates found the janitor\'s forbidden room and, as a joke, read aloud the name carved on the door. Something woke up.',
        'When the lights came back, Lily was alone. The shelves had no end, the corridors repeated themselves, and the air smelled of old paper and burnt wax.',
        'Sixteen forbidden books keep the Infinite Library sealed. Only when the last one is collected will the exit door exist again. And the janitor doesn\'t want her to leave.',
      ],
      lilyIntroLine: 'Sixteen books… Fine. I want to go home. I\'ll find every single one.',
      continueHint: 'Tap the screen, Enter or A to continue',
      skipButton: 'Skip',
      booksObjective: 'Forbidden books',
      homeNarration: [
        'The last book snapped shut. The shelves folded in on themselves and, for the first time in hours, a real door appeared.',
        'Lily didn\'t look back. She ran across the empty yard, down the dark street, toward the yellow light she had known since childhood.',
        'When the front door closed behind her, her legs gave way. She leaned against the wood, eyes shut, and let the air out slowly. She was home. She was safe.',
      ],
      lilyReliefLine: 'It\'s over… I\'m home. I\'m never going back to that library.',
      startButton: 'Begin',
      gameOverTitle: 'Game over',
      caughtText: "The janitor's ghost caught you. Try again or give up.",
      retryButton: 'Try again',
      giveUpButton: 'Give up',
      returnButton: 'Return to DLC',
    },
    menuLockedTag: 'Locked',
    menuUnlockedTag: 'Unlocked',
    screenTitle: 'DLC · Post-Curse Chronicles',
    screenSubtitle: 'Playable bonus chapter unlocked exclusively by the True Ending.',
    lockedTitle: 'DLC Content Locked',
    lockedDesc:
      'To unlock the DLC chapter, complete the True Ending (Secret Ending — Truth of the Foundation) by purifying the Sanctuary Altar and unlocking the Main Gate with the truth.',
    quickEndingsWarning:
      'Note: Quick endings (Rooftop Crowbar Escape, Crimson Door Pact, or unpurified exits) do NOT count toward unlocking DLC.',
    trueEndingLabel: 'True Ending (Required)',
    quickEndingsLabel: 'Quick / partial endings cleared (do not unlock)',
    unlockedBanner: 'True Ending verified — The DLC chapter is ready to play.',
    playButton: 'Play DLC',
    continueButton: 'Continue DLC',
    savedCheckpointLabel: 'Saved Progress',
    replayButton: 'Replay DLC',
    completedBadge: 'Completed',
    bestTimeLabel: 'Best Time',
    difficultyLabel: 'Difficulty',
    objectiveLabel: 'Objective',
    victoryBadge: 'DLC Cleared',
    backToDlcMenu: 'Back to DLC',
    amuletUnlockedLabel: 'Lucy’s Amulet obtained · Needed for your next adventure',
    farewellCaption: 'Farewell at Lake Street Gate — {name} & Lucy',
    restoredCorridorCaption:
      'The school is back to normal — {name} happily talks with friends in the sunlit hallway before classes start',
    narratorContinuation:
      'Your adventure is not over; you still have much more to uncover and resolve—the nightmare journey has not ended yet.',
    selectableDifficultyHints: {
      medium: 'Balanced 20-floor survival experience.',
      hard: 'The Blonde Ghost predicts routes and sets clever surprise ambushes.',
      nightmare:
        'Ambushes + fast-escape traps + behind-you trick mirrors + secret Infinite Pistol in Floor 2 Bathroom.',
    },
    redCurseDifficultyHints: {
      medium: 'Balanced midnight Body Search with 00:00 loop rewind and Red Diary notes.',
      hard: 'The Red Person hunts faster, hears footsteps farther away, and patrols key wings.',
      nightmare:
        'Relentless pursuit + sudden blood snares + dark illusions across every 00:00 loop.',
    },
    redCurseEnding: {
      amnesiaBadge: 'Dawn Breaks · Memories Erased',
      amnesiaTitle: 'You woke up... remembering nothing',
      amnesiaText:
        'Sunlight washes over the school. You survived the Body Search and shattered the curse—yet just as the Red Person’s rule dictates, every memory of that blood-soaked night has vanished from your mind. Clutched in your hands is a crimson-stained notebook: your own Red Diary.',
      readDiaryButton: 'Read the Red Diary to Remember',
      rememberedTitle: 'Memories Restored — You Remember Everything',
      rememberedText:
        'Turning each page you wrote across the endless midnight loop, every buried memory floods back: the Chapel Coffin, every recovered body part, and the terrifying gaze of the Red Person.',
      diaryEmptyZeroDeaths:
        'You survived without dying once! On the final page you wrote only: "00:00 — Found all 6 body parts and sealed the coffin before the Red Person ever claimed me."',
      diarySummaryBadge: 'Red Diary Entries ({count} deaths)',
      loopLabel: 'Death Loop #{loop}',
      causeLabels: {
        stalker: 'Slain by the Red Person',
        sanity: 'Shattered under the midnight curse',
        trap: 'Caught in a crimson snare',
      },
      partsAtDeathLabel: 'Parts in coffin',
      hintRemainingLabel: 'Last recorded clue',
    },
    finalGameDifficultyHints: {
      medium: 'Balanced timed trials inside Escola S. Julião and fair 2D final combat.',
      hard: 'Shorter puzzle countdowns, faster traps, and an aggressive Janitor in 2D combat.',
      nightmare: 'Razor-thin puzzle countdowns, lethal hazards, and a brutal 2D boss duel.',
    },
    finalGameEnding: {
      escapedBadge: 'Ending 1 · Faceless Escape',
      escapedTitle: 'Everyone escaped... yet the killer vanished',
      escapedText:
        'You burst through the steel gates of Escola S. Julião alongside the survivors. Police sirens wail outside, but inside the darkened halls the puppet laughs once more: the true mastermind was never unmasked or arrested.',
      arrestedBadge: 'Ending 2 · Justice at S. Julião',
      arrestedTitle: 'The School Janitor was unmasked & arrested!',
      arrestedText:
        'You stayed behind while all {saved} hostages sprinted to safety. Inside the hidden lair, you unmasked the killer—revealing him to be the School Janitor of Escola S. Julião—and defeated him in 2D combat before police placed him under arrest.',
      savedCounterLabel: 'Hostages saved',
      secretsCounterLabel: 'Secret rooms',
      killerStatusEscaped: 'Killer still at large (unmasked: No)',
      killerStatusArrested: 'School Janitor arrested by police',
    },
    whiteLabyrinthDifficultyHints: {
      medium: 'Balanced stealth & puzzle horror across dark corridors with the Possessed Janitor.',
      hard: 'Possessed Janitor patrols faster and detects flashlight beams and footsteps from afar.',
      nightmare: 'Relentless pursuit across all 4 elemental talismans with razor-thin escape margins.',
    },
    whiteLabyrinthEnding: {
      dawnBadge: 'Ending 1 · White Dawn (With Milita)',
      dawnTitle: 'You escaped alongside Milita before sunrise',
      dawnText:
        'With all 4 Elemental Talismans aligned around Milita’s Diary, the labyrinth barrier dissolves in white light. At first light, Siko returns the diary to Milita—and finally gives her the White Day gift.',
      sealedBadge: 'Ending 2 · Sealed Masterpiece',
      sealedTitle: 'You sealed the Labyrinth from inside to save Milita',
      sealedText:
        'As the school’s spirits tried to drag Milita back into the Sanctum, Siko stayed behind among the cursed paintings to lock the seal from the inside. Milita awakens safely at dawn clutching her complete diary, never forgetting the art-loving student.',
      talismansCounterLabel: 'Talismans Gathered',
      diaryPagesCounterLabel: 'Diary Pages',
      secretsCounterLabel: 'Secret Rooms',
      giftStatusLabel: 'White Day Gift',
      giftDeliveredYes: 'Delivered to Milita',
      giftDeliveredNo: 'Kept with you',
    },
    chapters: {
      dlc_lake_street: {
        title: 'The Curse of the Blonde Ghost',
        subtitle: '1 Year Later · Lake Street (20 Floors)',
        description:
          'One year after escaping Saint Silvestre, climb all 20 floors of Lake Street Abandoned School where students vanished after summoning the Blonde Ghost. Solve puzzles, uncover hidden rooms, learn Lucy’s tragic past, and shatter the Cursed Mirror on the 20th floor.',
        objectiveHud: 'The Blonde Curse: 20th Floor → Mirror → Gate',
        introLines: [
          'One full year has passed since I escaped our haunted school alive. Rumors drew me to the 20 floors of abandoned Lake Street School.',
          'Someone summoned the Blonde Ghost of the Bathroom here, and students have been disappearing ever since.',
          'I must gather the 3 ritual relics and reach the 20th floor to shatter the Cursed Mirror before she hunts me down.',
        ],
        victoryTitle: 'The Curse of the Blonde Ghost Broken',
        victoryEpilogue:
          'On the 20th floor, the Cursed Mirror shatters into dust and the Blonde Ghost vanishes for good. With the curse broken, Lake Street returns completely to normal—and in the bright morning hallway before classes begin, {name} smiles and chats happily with friends.',
      },
      dlc_red_curse: {
        title: 'The Red Curse',
        subtitle: 'Re/Member · Midnight Loop (Solo)',
        description:
          'Inspired by Re/Member: trapped alone at 00:00 by the Red Person, search the school for all 6 body parts and place them in the Chapel Coffin. Every death rewinds midnight and is written into your Red Diary—until you win, lose your memories at dawn, and read your diary to remember!',
        objectiveHud: 'Body Search: Coffin Parts {count}/6',
        introLines: [
          'Midnight tolls. I am completely alone inside a crimson-drenched school... as a child’s voice whispers: "Find my body..."',
          'I must locate all 6 hidden body parts and return them to the Chapel Coffin. If the Red Person kills me, the night rewinds to 00:00.',
          'I’ll keep this Red Diary close—each time I die, I will write down what happened so the next loop isn’t in vain.',
        ],
        victoryTitle: 'Body Search Completed',
        victoryEpilogue:
          'All 6 body parts lie reunited inside the Chapel Coffin. Dawn breaks and lifts the Red Curse, yet {name} awakens with zero memory of the night—and must read every page of the Red Diary to remember.',
      },
      dlc_final_game: {
        title: 'Final Game',
        subtitle: 'Saw · Escola S. Julião, Portugal (00:00)',
        description:
          'Inspired by Saw: lured to Escola S. Julião in Portugal at midnight by a mysterious text, you are locked inside by a sinister puppet. Survive spinning blades and tripwires, uncover secret rooms, beat timed puzzles to save 10 students and 1 teacher—then escape with everyone or stay behind to defeat the killer in a 2D Street Fighter-style showdown!',
        objectiveHud: 'Final Game: Saved {count}/11',
        introLines: [
          '00:00 sharp — Escola S. Julião, Portugal. An anonymous text dared you to explore the school at midnight... and steel shutters slammed shut behind you.',
          'On a flickering lobby monitor, a pale spiral-cheeked puppet greets you: "Welcome to your Final Game."',
          'I must overcome deadly traps, uncover secret rooms, and rescue all 10 students and their teacher before each trial timer runs out!',
        ],
        victoryTitle: 'The Final Game Is Over',
        victoryEpilogue:
          'Inside Escola S. Julião, midnight’s deadly trials end. {name} survived the traps and sealed the fate of both the hostages and the true mastermind.',
      },
      dlc_white_labyrinth: {
        title: 'Labyrinth of the White Night',
        subtitle: 'White Day · Siko & Milita (00:00)',
        description:
          'Built from scratch on White Day: A Labyrinth Named School: play as Siko, an art-loving student. Sneaking into school at midnight to return the diary Milita left behind with a White Day gift, the shutters slam shut and a Possessed Janitor turns the night into a living labyrinth nightmare.',
        objectiveHud: 'White Night: Talismans {count}/4 · Diary',
        introLines: [
          'My name is Siko—just a student deeply in love with the arts. I snuck back into school after midnight for one person: Milita.',
          'She left her diary behind in class before lock-up. I only wanted to return it alongside this White Day gift box...',
          'Suddenly steel shutters crashed down, every clock froze at 00:00, and heavy rusted keys clink down the dark hall. My life just became a nightmare.',
        ],
        victoryTitle: 'The White Labyrinth Shatters',
        victoryEpilogue:
          'All 4 Elemental Talismans purified the Inner Sanctum around Milita’s Diary. {name} survived midnight and sealed the fate of the White Night.',
      },
    },
  },
  it: {
    menuButton: 'DLC',
    lilyEscape: {
      title: 'La fuga di Lily',
      subtitle: 'Due anni dopo gli eventi principali',
      description: 'Due anni dopo gli eventi principali, Lily è intrappolata nella Biblioteca Infinita quando i suoi compagni risvegliano il fantasma del custode. Raccogli i 16 libri proibiti per fuggire.',
      narratorLabel: 'Narrazione',
      lilyName: 'Lily',
      introNarration: [
        'Sono passati due anni dalla notte in cui la scuola ci ha restituiti quasi interi. Lily ha provato a dimenticare. C’è quasi riuscita.',
        'Ma i suoi compagni hanno trovato la stanza proibita del custode e, per scherzo, hanno letto ad alta voce il nome inciso sulla porta. Qualcosa si è svegliato.',
        'Quando le luci sono tornate, Lily era sola. Gli scaffali non avevano fine, i corridoi si ripetevano e l’aria sapeva di carta vecchia e cera bruciata.',
        'Sedici libri proibiti tengono sigillata la Biblioteca Infinita. Solo quando l’ultimo sarà raccolto la porta d’uscita tornerà a esistere. E il custode non vuole che lei esca.',
      ],
      lilyIntroLine: 'Sedici libri… Va bene. Voglio tornare a casa. Li troverò tutti.',
      continueHint: 'Tocca lo schermo, Invio o A per continuare',
      skipButton: 'Salta',
      booksObjective: 'Libri proibiti',
      homeNarration: [
        'L’ultimo libro si è chiuso con uno schiocco secco. Gli scaffali si sono ripiegati su se stessi e, per la prima volta dopo ore, è apparsa una porta vera.',
        'Lily non si è voltata. Ha corso attraverso il cortile vuoto, lungo la strada buia, verso la luce gialla che conosceva fin da bambina.',
        'Quando la porta di casa si è chiusa alle sue spalle, le gambe hanno ceduto. Si è appoggiata al legno, a occhi chiusi, e ha lasciato uscire l’aria piano. Era a casa. Era al sicuro.',
      ],
      lilyReliefLine: 'È finita… Sono a casa. Non tornerò mai più in quella biblioteca.',
      startButton: 'Inizia',
      gameOverTitle: 'Fine partita',
      caughtText: 'Il fantasma del custode ti ha presa. Riprova o rinuncia.',
      retryButton: 'Riprova',
      giveUpButton: 'Rinuncia',
      returnButton: 'Torna al DLC',
    },
    menuLockedTag: 'Bloccato',
    menuUnlockedTag: 'Sbloccato',
    screenTitle: 'DLC · Cronache Post-Maledizione',
    screenSubtitle: 'Capitolo giocabile extra sbloccato solo dal Vero Finale.',
    lockedTitle: 'Contenuto DLC Bloccato',
    lockedDesc:
      'Per sbloccare il DLC devi completare il Vero Finale (Finale Segreto — La Verità della Fondazione), purificando il Santuario e aprendo il Cancello Principale con la verità.',
    quickEndingsWarning:
      'Nota: I finali rapidi (Terrazza con Piede di Porco, Patto Cremisi o fughe incomplete) NON sbloccano il DLC.',
    trueEndingLabel: 'Vero Finale (Richiesto)',
    quickEndingsLabel: 'Finali rapidi ottenuti (non contano)',
    unlockedBanner: 'Vero Finale completato — Il capitolo DLC è ora giocabile.',
    playButton: 'Gioca DLC',
    continueButton: 'Continua DLC',
    savedCheckpointLabel: 'Salvataggio',
    replayButton: 'Rigioca DLC',
    completedBadge: 'Completato',
    bestTimeLabel: 'Miglior Tempo',
    difficultyLabel: 'Difficoltà',
    objectiveLabel: 'Obiettivo',
    victoryBadge: 'DLC Completato',
    backToDlcMenu: 'Torna al DLC',
    amuletUnlockedLabel: 'Amuleto di Lucy ottenuto · Necessario per la prossima avventura',
    farewellCaption: 'Addio al Cancello di Lake Street — {name} e Lucy',
    restoredCorridorCaption:
      'La scuola è tornata normale — {name} parla felice con gli amici nel corridoio prima dell’inizio delle lezioni',
    narratorContinuation:
      'La tua avventura non è finita: hai ancora molto da scoprire e risolvere, il viaggio nell’incubo non è ancora finito.',
    selectableDifficultyHints: {
      medium: 'Esperienza bilanciata attraverso i 20 piani.',
      hard: 'La Bionda del Bagno anticipa i tuoi movimenti e prepara agguati a sorpresa.',
      nightmare:
        'Agguati + trappole rapide + specchi illusori + Pistola Infinita segreta nel bagno del 2° piano.',
    },
    redCurseDifficultyHints: {
      medium: 'Ricerca del Corpo bilanciata a mezzanotte con riavvio alle 00:00 e Diario Rosso.',
      hard: 'La Persona in Rosso dà la caccia più veloce, sente i passi da lontano e presidia le ali chiave.',
      nightmare:
        'Inseguimento implacabile + trappole cremisi + illusioni oscure in ogni ciclo delle 00:00.',
    },
    redCurseEnding: {
      amnesiaBadge: 'Alba · Memoria Cancellata',
      amnesiaTitle: 'Ti sei svegliato... senza ricordare nulla',
      amnesiaText:
        'Il sole sorge sulla scuola. Sei sopravvissuto alla Ricerca del Corpo e la maledizione è svanita, ma ogni ricordo della notte di sangue è stato cancellato dalla tua mente. Tra le mani stringi il tuo Diario Rosso.',
      readDiaryButton: 'Leggi il Diario Rosso per Ricordare',
      rememberedTitle: 'Memoria Ripristinata — Ricordi Tutto',
      rememberedText:
        'Sfogliando ogni pagina scritta durante il ciclo di mezzanotte, i ricordi riaffiorano all’improvviso: la bara nella cappella, ogni parte recuperata e gli occhi della Persona in Rosso.',
      diaryEmptyZeroDeaths:
        'Sei sopravvissuto senza mai morire! Nell’ultima pagina hai scritto solo: "00:00 — Ho trovato tutte le 6 parti del corpo e sigillato la bara prima che lei mi prendesse."',
      diarySummaryBadge: 'Voci del Diario Rosso ({count} morti)',
      loopLabel: 'Ciclo Mortale #{loop}',
      causeLabels: {
        stalker: 'Ucciso dalla Persona in Rosso',
        sanity: 'Crollato sotto la maledizione di mezzanotte',
        trap: 'Intrappolato nella morsa cremisi',
      },
      partsAtDeathLabel: 'Parti nella bara',
      hintRemainingLabel: 'Ultimo indizio annotato',
    },
    finalGameDifficultyHints: {
      medium: 'Prove a tempo bilanciate a S. Julião e combattimento 2D equilibrato.',
      hard: 'Timer ridotti nei puzzle, trappole più veloci e Bidello aggressivo nel duello 2D.',
      nightmare: 'Timer estremi nei puzzle, lame letali e uno scontro finale 2D spietato.',
    },
    finalGameEnding: {
      escapedBadge: 'Finale 1 · Fuga Senza Volto',
      escapedTitle: 'Tutti sono fuggiti... ma l’assassino è libero',
      escapedText:
        'Attraversi il cancello della Scuola S. Julião insieme ai sopravvissuti. La polizia arriva sul posto, ma nei corridoi vuoti il pupazzo ride ancora: il vero assassino non è mai stato smascherato né arrestato.',
      arrestedBadge: 'Finale 2 · Giustizia a S. Julião',
      arrestedTitle: 'Il Bidello è stato smascherato e arrestato!',
      arrestedText:
        'Sei rimasto indietro mentre tutti i {saved} ostaggi correvano al sicuro. Nel covo segreto hai tolto la maschera all’assassino — scoprendo che è il Bidello della Scuola S. Julião — e lo hai sconfitto nel duello 2D consegnandolo alla polizia.',
      savedCounterLabel: 'Persone salvate',
      secretsCounterLabel: 'Aree segrete',
      killerStatusEscaped: 'Assassino in fuga (identità ignota)',
      killerStatusArrested: 'Bidello di S. Julião arrestato',
    },
    whiteLabyrinthDifficultyHints: {
      medium: 'Fuga horror equilibrata tra corridoi oscuri contro il Bidello Posseduto.',
      hard: 'Il Bidello Posseduto pattuglia più veloce e individua torcia e passi da lontano.',
      nightmare: 'Caccia implacabile tra i 4 talismani elementali ed enigmi senza errori.',
    },
    whiteLabyrinthEnding: {
      dawnBadge: 'Finale 1 · Alba Bianca (Con Milita)',
      dawnTitle: 'Sei fuggito insieme a Milita prima dell’alba',
      dawnText:
        'Con i 4 Talismani Elementali allineati sul Diario di Milita, la barriera del labirinto svanisce in luce bianca. Alle prime luci del giorno Siko restituisce il diario a Milita e le consegna il regalo del White Day.',
      sealedBadge: 'Finale 2 · Opera Sigillata nella Notte Bianca',
      sealedTitle: 'Hai sigillato il Labirinto dall’interno per salvare Milita',
      sealedText:
        'Quando gli spiriti tentarono di trascinare Milita nel Santuario, Siko scelse di restare tra i dipinti maledetti per chiudere il sigillo dall’interno. Milita si risveglia salva all’alba con il suo diario completo, senza dimenticare il giovane artista.',
      talismansCounterLabel: 'Talismani Raccolti',
      diaryPagesCounterLabel: 'Pagine del Diario',
      secretsCounterLabel: 'Aree Segrete',
      giftStatusLabel: 'Regalo White Day',
      giftDeliveredYes: 'Consegnato a Milita',
      giftDeliveredNo: 'Conservato con te',
    },
    chapters: {
      dlc_lake_street: {
        title: 'La Maledizione della Bionda',
        subtitle: '1 Anno Dopo · Lake Street (20 Piani)',
        description:
          'Un anno dopo la fuga, esplora i 20 piani della scuola abbandonata di Lake Street. Risolvi enigmi e stanze segrete, scopri la verità su Lucy nel passato e spezza lo Specchio Maledetto al 20° piano.',
        objectiveHud: 'Maledizione della Bionda: 20° Piano → Specchio → Cancello',
        introLines: [
          'È passato un anno da quando sono fuggito vivo dalla nostra scuola. Ora indago sui 20 piani della scuola abbandonata di Lake Street.',
          'Hanno evocato la Bionda del Bagno tra questi corridoi e molti studenti sono scomparsi.',
          'Devo raccogliere le 3 reliquie rituali e salire fino al 20° piano per infrangere lo Specchio Maledetto.',
        ],
        victoryTitle: 'La Maledizione della Bionda Spezzata',
        victoryEpilogue:
          'Al 20° piano, lo Specchio Maledetto va in frantumi e la maledizione svanisce per sempre. La scuola torna finalmente alla normalità e, prima dell’inizio delle lezioni, {name} sorride parlando felice con gli amici nel corridoio soleggiato.',
      },
      dlc_red_curse: {
        title: 'La Maledizione di Rosso',
        subtitle: 'Re/Member · Ciclo di Mezzanotte (Solo)',
        description:
          'Ispirato a Re/Member: intrappolato da solo alle 00:00 dalla Persona in Rosso, trova tutte le 6 parti del corpo nella scuola e riponile nella Bara della Cappella. Ogni morte annota tutto nel Diario Rosso e riavvolge la notte — alla fine perdi la memoria e leggi il diario per ricordare.',
        objectiveHud: 'Ricerca del Corpo: Bara {count}/6',
        introLines: [
          'Scocca la mezzanotte. Sono solo in questa scuola immersa nel rosso... e una voce sussurra: "Cerca il mio corpo..."',
          'Devo trovare tutte le 6 parti del corpo e portarle nella Bara della Cappella. Se la Persona in Rosso mi uccide, tornerò alle 00:00.',
          'Annoterò tutto ciò che accade in questo Diario Rosso a ogni morte per non perdere gli indizi.',
        ],
        victoryTitle: 'Ricerca del Corpo Completata',
        victoryEpilogue:
          'Tutte le 6 parti riposano nella Bara della Cappella. All’alba la maledizione svanisce, ma {name} si risveglia senza memoria e legge il proprio Diario Rosso per ricordare tutto.',
      },
      dlc_final_game: {
        title: 'Gioco Finale',
        subtitle: 'Saw · Scuola S. Julião, Portogallo (00:00)',
        description:
          'Ispirato a Saw: attirato a mezzanotte nella Scuola S. Julião in Portogallo da un messaggio, resti intrappolato da un sinistro pupazzo. Supera pericoli mortali, scopri aree segrete, risolvi rompicapi a tempo per salvare 10 studenti e 1 professore — poi scegli se fuggire insieme o restare a battere l’assassino in un duello 2D stile Street Fighter!',
        objectiveHud: 'Gioco Finale: Ostaggi Salvati {count}/11',
        introLines: [
          '00:00 in punto — Scuola S. Julião, Portogallo. Un messaggio anonimo ti ha invitato a esplorare la scuola a mezzanotte... e le porte d’acciaio si sono bloccate.',
          'Su un vecchio schermo nell’atrio appare un pupazzo inquietante: "Benvenuto al tuo Gioco Finale."',
          'Devo superare trappole mortali, scovare passaggi segreti e salvare tutti i 10 studenti e il professore prima che scada il tempo!',
        ],
        victoryTitle: 'Il Gioco Finale È Concluso',
        victoryEpilogue:
          'Nella Scuola S. Julião i giochi mortali hanno fine. {name} ha superato la mezzanotte e deciso la sorte degli ostaggi e del colpevole.',
      },
      dlc_white_labyrinth: {
        title: 'Labirinto della Notte Bianca',
        subtitle: 'White Day · Siko & Milita (00:00)',
        description:
          'Ispirato a White Day: A Labyrinth Named School: vesti i panni di Siko, uno studente appassionato d’arte. Entrato a mezzanotte per restituire il diario lasciato indietro da Milita con un regalo del White Day, la scuola si chiude in un incubo pattugliato dal Bidello Posseduto.',
        objectiveHud: 'Notte Bianca: Talismani {count}/4 · Diario',
        introLines: [
          'Mi chiamo Siko, sono uno studente innamorato delle arti. Sono tornato a scuola dopo mezzanotte per una sola persona: Milita.',
          'Ha lasciato indietro il suo diario prima della chiusura. Volevo solo restituirglielo insieme a questo regalo di White Day...',
          'Ma le serrande d’acciaio sono crollate, l’orologio si è fermato alle 00:00 e un mazzo di chiavi risuona nel buio. Tutto è diventato un incubo.',
        ],
        victoryTitle: 'Il Labirinto della Notte Bianca Si Spezza',
        victoryEpilogue:
          'I 4 Talismani Elementali hanno purificato il Santuario attorno al Diario di Milita. {name} ha vinto la mezzanotte e deciso il destino della Notte Bianca.',
      },
    },
  },
  'zh-CN': {
    menuButton: 'DLC',
    lilyEscape: {
      title: '莉莉逃生',
      subtitle: '主要事件发生两年后',
      description: '主要事件发生两年后，莉莉的同学唤醒了管理员幽灵，莉莉被困在无限图书馆。收集 16 本禁书才能逃脱。',
      narratorLabel: '旁白',
      lilyName: '莉莉',
      introNarration: [
        '距离学校把我们几乎完整地放回来的那一夜，已经过去两年。莉莉试着忘记，也几乎做到了。',
        '可她的同学找到了管理员的禁室，闹着玩似地把门上刻着的名字念了出来。有什么东西醒了。',
        '灯光再亮起时，莉莉孤身一人。书架没有尽头，走廊不断重复，空气里弥漫着旧纸和烧焦蜡烛的气味。',
        '十六本禁书封住了无限图书馆。只有收齐最后一本，出口的门才会重新出现。而管理员，并不想让她离开。',
      ],
      lilyIntroLine: '十六本书……好吧。我想回家。我会把它们全部找到。',
      continueHint: '点击屏幕、按 Enter 或 A 继续',
      skipButton: '跳过',
      booksObjective: '禁书',
      homeNarration: [
        '最后一本书啪地合上。书架向内折叠消失，几个小时以来，第一次出现了一扇真正的门。',
        '莉莉没有回头。她穿过空荡的操场，跑过漆黑的街道，奔向那盏从小就熟悉的黄色灯光。',
        '家门在身后关上的那一刻，她的双腿一软。她靠在门板上，闭着眼，缓缓吐出一口气。她到家了。她安全了。',
      ],
      lilyReliefLine: '结束了……我回家了。我再也不会回到那座图书馆。',
      startButton: '开始',
      gameOverTitle: '游戏结束',
      caughtText: '管理员幽灵抓住了你。重新尝试或放弃。',
      retryButton: '重新尝试',
      giveUpButton: '放弃',
      returnButton: '返回 DLC',
    },
    menuLockedTag: '未解锁',
    menuUnlockedTag: '已解锁',
    screenTitle: 'DLC · 诅咒余波篇章',
    screenSubtitle: '仅在达成真结局后开放的独立可玩扩展章节。',
    lockedTitle: 'DLC 内容尚未解锁',
    lockedDesc:
      '必须完成「真结局」（隐藏真相结局 — 净化圣坛并携真相开启正门），才能解锁 DLC 章节。',
    quickEndingsWarning:
      '注意：速通结局（天台撬棍逃脱、猩红契约门、或未净化的逃离）均不计入 DLC 解锁条件。',
    trueEndingLabel: '真结局（必须完成）',
    quickEndingsLabel: '已达成的速通/常规结局（无法解锁 DLC）',
    unlockedBanner: '已验证完成真结局 — DLC 章节现已开放游玩。',
    playButton: '游玩 DLC',
    continueButton: '继续 DLC',
    savedCheckpointLabel: '已保存进度',
    replayButton: '再次游玩',
    completedBadge: '已通关',
    bestTimeLabel: '最佳时间',
    difficultyLabel: '难度',
    objectiveLabel: '章节目标',
    victoryBadge: 'DLC 通关',
    backToDlcMenu: '返回 DLC 菜单',
    amuletUnlockedLabel: '已获得露西的护身符 · 下一场冒险的关键遗物',
    farewellCaption: '湖街中学大门前的告别 — {name} 与露西',
    restoredCorridorCaption:
      '学校恢复了正常 — 上课前，{name} 在明亮的走廊里开心地与朋友们聊天',
    narratorContinuation:
      '你的冒险还没有结束，还有更多的秘密等待你去发现与解开——这场噩梦的旅程尚未终结。',
    selectableDifficultyHints: {
      medium: '在20层校园中体验平衡紧张的探索。',
      hard: '厕所的金发幽灵会预判路线并设下出其不意的伏击。',
      nightmare: '智取伏击 + 急促逃脱陷阱 + 背后幻影魔镜 + 2楼厕所随机隐藏无限手枪。',
    },
    redCurseDifficultyHints: {
      medium: '平衡的午夜寻尸体验：死亡后回到 00:00 并自动记录进红衣日记。',
      hard: '红衣人搜寻速度更快、听觉更敏锐，并会封锁关键教学楼翼区。',
      nightmare: '无休止追猎 + 血色陷阱 + 黑暗幻象，考验每一次 00:00 死亡轮回。',
    },
    redCurseEnding: {
      amnesiaBadge: '黎明降临 · 记忆消散',
      amnesiaTitle: '你醒来了……却什么都想不起来',
      amnesiaText:
        '清晨的阳光洒满校园。你熬过了寻尸诅咒并彻底终结了它——但正如红衣人的规则所示，关于那个血夜的所有记忆已从脑海中抹去。你手中紧握着一本沾染暗红痕迹的笔记本：你自己的《红衣日记》。',
      readDiaryButton: '阅读红衣日记以找回记忆',
      rememberedTitle: '记忆苏醒 — 一切重现眼前',
      rememberedText:
        '翻开你在无尽午夜轮回中亲手写下的每一页，深埋的回忆骤然涌现：礼拜堂的棺木、寻回的每一块残肢，以及红衣人冰冷的注视。',
      diaryEmptyZeroDeaths:
        '你一次未死便成功破除了诅咒！末页只留下一行字：“00:00 — 在红衣人追上我之前集齐了全部 6 块身体残片并封印了棺木。”',
      diarySummaryBadge: '红衣日记记录（死亡 {count} 次）',
      loopLabel: '死亡轮回 #{loop}',
      causeLabels: {
        stalker: '被红衣人杀害',
        sanity: '在午夜诅咒中精神崩溃',
        trap: '落入血色陷阱',
      },
      partsAtDeathLabel: '棺木中已安放部件',
      hintRemainingLabel: '最后记下的线索',
    },
    finalGameDifficultyHints: {
      medium: '在圣若昂学校体验平衡的限时解谜挑战与 2D 格斗首领战。',
      hard: '解谜倒计时更短、机关锯刃更快，校工在 2D 决战中更加凶狠。',
      nightmare: '极限倒计时、致命陷阱密布，并与校工展开最残酷的 2D 格斗决战。',
    },
    finalGameEnding: {
      escapedBadge: '结局 1 · 全员逃生',
      escapedTitle: '全员逃脱了……但凶手逍遥法外',
      escapedText:
        '你带着幸存者们在午夜结束前冲出了圣若昂学校大门。远处传来警笛声，但空荡荡的学校大厅里人偶再次冷笑——真正的幕后凶手从未被揭露或逮捕。',
      arrestedBadge: '结局 2 · 圣若昂的正义',
      arrestedTitle: '校工被揭穿身份并遭逮捕！',
      arrestedText:
        '你独自断后掩护 {saved} 名人质逃往街外。在隐秘巢穴里，你亲手摘下凶手的面具——揭露他正是圣若昂学校的校工——并在 2D 格斗决战中击败了他，将其戴上手铐交给警方。',
      savedCounterLabel: '成功营救人数',
      secretsCounterLabel: '发现秘密区域',
      killerStatusEscaped: '凶手仍在逃（身份未揭穿）',
      killerStatusArrested: '圣若昂学校校工已被警方逮捕',
    },
    whiteLabyrinthDifficultyHints: {
      medium: '在昏暗走廊中躲避被附身校工的平衡潜行与五行护符解谜体验。',
      hard: '被附身校工巡逻更快，并会从远处察觉手电筒光束与脚步声。',
      nightmare: '手电消耗与极限追捕全面升级，四枚五行护符容错极低。',
    },
    whiteLabyrinthEnding: {
      dawnBadge: '结局 1 · 白色黎明（与米莉塔同行）',
      dawnTitle: '你在日出前带着米莉塔一起逃出了校园',
      dawnText:
        '当四枚五行护符在米莉塔的日记周围全部点亮，迷宫结界化作纯白花瓣消散。黎明微光中，Siko 将日记归还给米莉塔，也终于送出了白色情人节礼物。',
      sealedBadge: '结局 2 · 封存于白夜的画作',
      sealedTitle: '你从内部封印了迷宫以保护米莉塔安全离开',
      sealedText:
        '当校园怨灵试图将米莉塔拖回圣坛时，Siko 选择留在被诅咒的画作之中从内部锁死封印。米莉塔怀抱完整的日记在黎明苏醒，永远铭记这位热爱艺术的少年。',
      talismansCounterLabel: '已收集护符',
      diaryPagesCounterLabel: '日记残页',
      secretsCounterLabel: '发现秘密区域',
      giftStatusLabel: '白色情人节礼物',
      giftDeliveredYes: '已亲手送给米莉塔',
      giftDeliveredNo: '依然带在身边',
    },
    chapters: {
      dlc_lake_street: {
        title: '金发幽灵的诅咒',
        subtitle: '一年之后 · 湖街中学（20层）',
        description:
          '逃离原先学院一年后，探索高达 20 层的废弃湖街中学。解开机关与密室，通过图书馆魔镜揭开露西的过去，最终登上第 20 层打破诅咒之镜！',
        objectiveHud: '金发幽灵的诅咒：第 20 层 → 诅咒魔镜 → 正门',
        introLines: [
          '逃离那所被诅咒的学校已过一年。传闻将我引向拥有 20 层的废弃湖街中学。',
          '听说有人在这里召唤了“厕所的金发幽灵”，许多学生接连失踪。',
          '我必须找齐 3 件驱魔圣物并登上第 20 层，彻底粉碎她的诅咒之镜。',
        ],
        victoryTitle: '金发幽灵的诅咒已破除',
        victoryEpilogue:
          '在第 20 层，诅咒之镜化为万千碎片，金发幽灵彻底消散。诅咒被打破后，湖街中学重新恢复了生机与正常——清晨上课铃响前，{name} 正面带笑容在走廊上和同学们愉快地交谈。',
      },
      dlc_red_curse: {
        title: '红衣之咒',
        subtitle: '寻找身体 · 午夜轮回（单人）',
        description:
          '致敬《寻找身体 Re/Member》：午夜 00:00 独自被红衣人困在校园中，找齐散落的 6 块身体部件放入礼拜堂棺木。每次死亡都会重回午夜并记入《红衣日记》——通关后主角将失去记忆，必须阅读日记才能重新记起一切！',
        objectiveHud: '寻找身体：棺木部件 {count}/6',
        introLines: [
          '零点钟声敲响。我独自站在被血光笼罩的校园里……背后传来稚嫩却冰冷的低语：“帮我找回身体……”',
          '我必须在校园各处找回 6 块身体部件并放入礼拜堂的棺木。一旦被红衣人杀死，时间便会倒流回 00:00。',
          '我要随身带着这本《红衣日记》，每次死去都将经历与线索记下来，绝不白白牺牲。',
        ],
        victoryTitle: '寻找身体仪式完成',
        victoryEpilogue:
          '全部 6 块身体部件终于在棺木中合而为一。黎明打破了红衣之咒，但 {name} 醒来后失去了所有记忆——唯有翻阅《红衣日记》方能记起经历的一切。',
      },
      dlc_final_game: {
        title: '终局游戏',
        subtitle: '电锯惊魂 · 葡萄牙圣若昂学校 (00:00)',
        description:
          '致敬《电锯惊魂》：午夜收到匿名短信邀请你探索葡萄牙圣若昂学校，却一脚踏入诡异人偶设下的死亡陷阱。穿越致命锯刃与激光机关、发现密室取得道具、在限定时间内破解谜题营救 10 名学生与 1 名老师——最后选择带着全员逃亡，或独自留下与真凶展开 2D 街霸式格斗决战！',
        objectiveHud: '终局游戏：已救人质 {count}/11',
        introLines: [
          '午夜 00:00整 —— 葡萄牙圣若昂学校。一条神秘短信引你半夜走进校门……身后铁闸轰然锁死。',
          '大厅电视闪烁着雪花，一个苍白的人偶缓缓露出冷笑：“欢迎来到你的终局游戏。”',
          '我必须在每场倒计时归零前突破危险机关、找到秘密道具，救出全部 10 名学生和老师！',
        ],
        victoryTitle: '终局游戏落幕',
        victoryEpilogue:
          '圣若昂学校的午夜死亡考验终于结束。{name} 在重重危机中生还，并亲手决定了所有人质与真凶的最终命运。',
      },
      dlc_white_labyrinth: {
        title: '白夜迷宫',
        subtitle: '白色情人节 · Siko 与 米莉塔 (00:00)',
        description:
          '以《白色情人节：名为校园的迷宫》为蓝本从零重构：扮演热爱艺术的学生 Siko。为了在午夜归还米莉塔遗落的日记并送上白色情人节礼物而潜入校园，却在米莉塔离开后陷入被铁闸封锁的异界噩梦与被附身校工的追捕！',
        objectiveHud: '白夜迷宫：护符 {count}/4 · 日记',
        introLines: [
          '我叫 Siko，只是一名热爱艺术的普通学生。午夜后我偷偷溜回学校，只为了一个人——米莉塔。',
          '放学锁门前她把日记落在了课桌里。我原本只想把日记和这份白色情人节礼物亲手交还给她……',
          '可铁闸轰然落下，时钟停在 00:00，远处走廊响起锈蚀钥匙串的碰撞声。生活瞬间坠入噩梦。',
        ],
        victoryTitle: '白夜迷宫彻底瓦解',
        victoryEpilogue:
          '四枚元素护符在米莉塔日记周围净化了秘境圣坛。{name} 熬过了午夜惊魂，亲手决定了白夜的归宿。',
      },
    },
  },
};
