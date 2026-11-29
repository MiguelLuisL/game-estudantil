import { Difficulty, DlcChapterId, Language } from '../types/game';

export interface DlcChapterMeta {
  id: DlcChapterId;
  recommendedDifficulty: Difficulty;
  accentColor: 'amber' | 'red' | 'emerald';
}

export const DLC_CHAPTERS: DlcChapterMeta[] = [
  { id: 'dlc_lake_street', recommendedDifficulty: 'medium', accentColor: 'amber' },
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

export interface DlcTranslationDict {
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
  chapters: Record<DlcChapterId, DlcChapterCopy>;
}

export const DLC_TRANSLATIONS: Record<Language, DlcTranslationDict> = {
  'pt-PT': {
    menuButton: 'DLC',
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
    },
  },
  'pt-BR': {
    menuButton: 'DLC',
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
    },
  },
  es: {
    menuButton: 'DLC',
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
    },
  },
  fr: {
    menuButton: 'DLC',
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
    },
  },
  en: {
    menuButton: 'DLC',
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
    },
  },
  it: {
    menuButton: 'DLC',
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
    },
  },
  'zh-CN': {
    menuButton: 'DLC',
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
    },
  },
};
