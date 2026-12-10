import { Language, MinigameId } from '../types/game';

export interface MinigameCardCopy {
  title: string;
  subtitle: string;
  badge: string;
}

export interface MinigameBundle {
  menuMinigames: string;
  hubTitle: string;
  hubSubtitle: string;
  playBtn: string;
  backMenu: string;
  backHub: string;
  restart: string;
  startGame: string;
  bestScore: string;
  noRecord: string;
  soundActive: string;
  stageLabel: string;
  nextStageLabel: string;
  stageClearTitle: string;
  autoNextStageMsg: string;
  targetLabel: string;
  allStagesClearTitle: string;
  cards: Record<MinigameId, MinigameCardCopy>;
  kart: {
    selectLevel: string;
    levels: string[];
    lap: string;
    position: string;
    speed: string;
    time: string;
    raceStart: string;
    go: string;
    finishedTitle: string;
    victoryMsg: string;
    loseMsg: string;
    nextLevel: string;
    autoNextMsg: string;
    champTitle: string;
    champMsg: string;
    controlsHint: string;
    steerLeft: string;
    steerRight: string;
    gas: string;
    brake: string;
  };
  candy: {
    score: string;
    timeLeft: string;
    combo: string;
    collected: string;
    magnetActive: string;
    dash: string;
    controlsHint: string;
    timesUpTitle: string;
    timesUpDesc: string;
  };
  tetris: {
    score: string;
    lines: string;
    level: string;
    next: string;
    hold: string;
    gameOver: string;
    controlsHint: string;
    left: string;
    right: string;
    down: string;
    rotate: string;
    drop: string;
    holdBtn: string;
  };
  runner: {
    distance: string;
    speed: string;
    orbs: string;
    shield: string;
    speedUpAlert: string;
    crashedTitle: string;
    controlsHint: string;
    jump: string;
    duck: string;
  };
  angry: {
    stage: string;
    score: string;
    targets: string;
    birdsLeft: string;
    tapAbilityHint: string;
    stageClear: string;
    stageFail: string;
    nextStage: string;
    autoNextMsg: string;
    controlsHint: string;
  };
  slender: {
    books: string;
    stamina: string;
    dangerNear: string;
    dormantHint: string;
    awakenedHint: string;
    pickupPrompt: string;
    flashlight: string;
    sprint: string;
    grab: string;
    clickToLook: string;
    controlsHint: string;
    winTitle: string;
    winDesc: string;
    loseTitle: string;
    loseDesc: string;
  };
}

const ptPT: MinigameBundle = {
  menuMinigames: 'Minijogos',
  hubTitle: 'Sala de Minijogos',
  hubSubtitle: 'Oito desafios arcade independentes — todos com efeitos sonoros integrados.',
  playBtn: 'Jogar',
  backMenu: 'Menu Inicial',
  backHub: 'Minijogos',
  restart: 'Reiniciar',
  startGame: 'Começar',
  bestScore: 'Recorde',
  noRecord: 'Sem registo',
  soundActive: 'Áudio Web Ativo',
  stageLabel: 'Fase',
  nextStageLabel: 'Próxima Fase',
  stageClearTitle: 'Fase Concluída!',
  autoNextStageMsg: 'A avançar para a Fase {next} em {sec}s...',
  targetLabel: 'Meta',
  allStagesClearTitle: 'Todas as Fases Concluídas!',
  cards: {
    kart3d: {
      title: 'Corrida Kart 3D',
      subtitle: 'Corrida em 3D com 3 voltas e 10 circuitos de terror progressivos.',
      badge: '3 Voltas · 10 Pistas',
    },
    candy_hunt: {
      title: 'Caça aos Doces',
      subtitle: 'Apanha o máximo de doces amaldiçoados e dourados em 2 minutos.',
      badge: '2:00 Minutos',
    },
    spooky_tetris: {
      title: 'Tetris Assustador 2D',
      subtitle: 'Tetris clássico 2D onde todas as peças ganham forma de fantasmas.',
      badge: 'Peças Fantasma 2D',
    },
    endless_runner: {
      title: 'Corrida Infinita',
      subtitle: 'Corre pelos corredores e salta obstáculos enquanto a velocidade acelera.',
      badge: 'Velocidade Crescente',
    },
    angry_haunt: {
      title: 'Estilingue Sombrio',
      subtitle: 'Lança espíritos de estilingue para destruir torres e máscaras assombradas.',
      badge: 'Estilo Angry Birds',
    },
    slender_library: {
      title: 'Biblioteca Infinita 3D',
      subtitle: '1.ª Pessoa estilo Slender: encontra 12 livros. Ao 2.º livro o perseguidor acorda!',
      badge: '1.ª Pessoa 3D · 12 Livros',
    },
    time_aparcer_1984: {
      title: 'Time Aparcer 1984',
      subtitle: 'Atira, esquiva e vence vagas de invasores num combate espacial 3D. Faz 100 pontos para desbloquear a História.',
      badge: '3D · História aos 100',
    },
    crishdoom: {
      title: 'crishdoom',
      subtitle: 'Atravessa um mapa sombrio em 2D, enfrenta demónios e bruxas e derrota o espírito do zelador no castelo.',
      badge: '2D · Castelo do Zelador',
    },
  },
  kart: {
    selectLevel: 'Escolhe a Pista',
    levels: [
      '1 · Pátio da Meia-Noite',
      '2 · Cemitério da Neblina',
      '3 · Bosque dos Sussurros',
      '4 · Ala Hospitalar',
      '5 · Lago Sangrento',
      '6 · Catacumbas Malditas',
      '7 · Biblioteca Proibida',
      '8 · Caldeiras do Inferno',
      '9 · Catedral Carmesim',
      '10 · Abismo Final',
    ],
    lap: 'Volta',
    position: 'Posição',
    speed: 'Vel.',
    time: 'Tempo',
    raceStart: 'Prepara-te!',
    go: 'VAI!',
    finishedTitle: 'Meta Alcançada!',
    victoryMsg: 'Venceste a corrida em 1.º lugar!',
    loseMsg: 'Terminaste a corrida. Vence em 1.º para avançar!',
    nextLevel: 'Nível Seguinte',
    autoNextMsg: 'A avançar para a pista {next} em {sec}s...',
    champTitle: 'Campeão do Terror!',
    champMsg: 'Venceste todos os 10 circuitos amaldiçoados em 1.º lugar!',
    controlsHint: 'A/D ou Setas para virar · W/Cima acelera · S/Baixo trava · Espaço nitro',
    steerLeft: '◀ Esq.',
    steerRight: 'Dir. ▶',
    gas: 'ACELERAR',
    brake: 'TRAVAR',
  },
  candy: {
    score: 'Pontos',
    timeLeft: 'Tempo',
    combo: 'Combo',
    collected: 'Doces',
    magnetActive: 'Íman Ativo',
    dash: 'Impulso',
    controlsHint: 'WASD / Setas / Toque no ecrã para mover · Espaço impulso · Evita caveiras!',
    timesUpTitle: 'Tempo Esgotado!',
    timesUpDesc: 'Os dois minutos terminaram. Eis a tua colheita de doces:',
  },
  tetris: {
    score: 'Pontos',
    lines: 'Linhas',
    level: 'Nível',
    next: 'Seguinte',
    hold: 'Reserva',
    gameOver: 'Tabuleiro Cheio!',
    controlsHint: '◀/▶ Mover · ▲ Rodar · ▼ Descer · Espaço Queda Rápida · C Reserva',
    left: '◀',
    right: '▶',
    down: '▼',
    rotate: 'Rodar',
    drop: 'Cair',
    holdBtn: 'Reserva',
  },
  runner: {
    distance: 'Distância',
    speed: 'Velocidade',
    orbs: 'Almas',
    shield: 'Escudo',
    speedUpAlert: 'VELOCIDADE AUMENTOU!',
    crashedTitle: 'Colisão Fatal!',
    controlsHint: 'Espaço / ▲ Saltar (Duplo Salto) · ▼ Deslizar por baixo de crânios!',
    jump: 'SALTAR',
    duck: 'DESLIZAR',
  },
  angry: {
    stage: 'Fase',
    score: 'Pontos',
    targets: 'Máscaras',
    birdsLeft: 'Espíritos',
    tapAbilityHint: 'Toca / Espaço no ar para ativar poder especial!',
    stageClear: 'Fase Concluída!',
    stageFail: 'Ficaste sem espíritos!',
    nextStage: 'Próxima Fase',
    autoNextMsg: 'A avançar para a Fase {next} em {sec}s...',
    controlsHint: 'Puxa o estilingue para trás para apontar e larga para disparar',
  },
  slender: {
    books: 'Livros',
    stamina: 'Energia',
    dangerNear: 'ELE ESTÁ PERTO!',
    dormantHint: 'O perseguidor só se aproxima a partir do 2.º livro...',
    awakenedHint: 'O perseguidor despertou! Cada livro torna-o mais implacável!',
    pickupPrompt: '[E / Tocar] Apanhar Livro Proibido',
    flashlight: 'Lanterna',
    sprint: 'Correr',
    grab: 'Apanhar',
    clickToLook: 'Clica ou arrasta no ecrã para olhar em redor',
    controlsHint: 'WASD Mover · Rato/Arrastar Olhar · Shift Correr · E Apanhar Livro · F Lanterna',
    winTitle: 'Biblioteca Vencida!',
    winDesc: 'Recolheste os 12 livros proibidos e sobreviveste à perseguição infinita!',
    loseTitle: 'Apanhado nas Estantes',
    loseDesc: 'A criatura alcançou-te entre os corredores intermináveis.',
  },
};

const ptBR: MinigameBundle = {
  ...ptPT,
  hubSubtitle: 'Oito desafios arcade independentes — todos com efeitos sonoros integrados.',
  autoNextStageMsg: 'Avançando para a Fase {next} em {sec}s...',
  cards: {
    ...ptPT.cards,
    kart3d: {
      title: 'Corrida Kart 3D',
      subtitle: 'Corrida em 3D com 3 voltas e 10 circuitos de terror progressivos.',
      badge: '3 Voltas · 10 Pistas',
    },
    candy_hunt: {
      title: 'Caça aos Doces',
      subtitle: 'Colete o máximo de doces assombrados e dourados em 2 minutos.',
      badge: '2:00 Minutos',
    },
    endless_runner: {
      title: 'Corrida Infinita',
      subtitle: 'Corra pelos corredores e desvie dos obstáculos conforme a velocidade aumenta.',
      badge: 'Velocidade Crescente',
    },
    angry_haunt: {
      title: 'Estilingue Sombrio',
      subtitle: 'Lance espíritos no estilingue para derrubar torres e máscaras assombradas.',
      badge: 'Estilo Angry Birds',
    },
    slender_library: {
      title: 'Biblioteca Infinita 3D',
      subtitle: '1ª Pessoa estilo Slender: pegue 12 livros. Ao 2º livro o perseguidor desperta!',
      badge: '1ª Pessoa 3D · 12 Livros',
    },
    crishdoom: {
      title: 'crishdoom',
      subtitle: 'Atravesse um mapa sombrio em 2D, enfrente demônios e bruxas e derrote o espírito do zelador no castelo.',
      badge: '2D · Castelo do Zelador',
    },
  },
  kart: {
    ...ptPT.kart,
    selectLevel: 'Escolha a Pista',
    go: 'VAI!',
    victoryMsg: 'Você venceu a corrida em 1º lugar!',
    loseMsg: 'Você completou a corrida. Vença em 1º para avançar!',
    nextLevel: 'Próximo Nível',
    autoNextMsg: 'Avançando para a pista {next} em {sec}s...',
    champTitle: 'Campeão do Terror!',
    champMsg: 'Você venceu todos os 10 circuitos amaldiçoados em 1º lugar!',
    controlsHint: 'A/D ou Setas para virar · W/Cima acelera · S/Baixo freia · Espaço nitro',
    brake: 'FREAR',
  },
  candy: {
    ...ptPT.candy,
    magnetActive: 'Imã Ativo',
    controlsHint: 'WASD / Setas / Toque na tela para mover · Espaço impulso · Evite caveiras!',
    timesUpTitle: 'Tempo Esgotado!',
    timesUpDesc: 'Os dois minutos acabaram. Veja quantos doces você coletou:',
  },
  runner: {
    ...ptPT.runner,
    controlsHint: 'Espaço / ▲ Pular (Pulo Duplo) · ▼ Deslizar por baixo dos crânios!',
    jump: 'PULAR',
  },
  angry: {
    ...ptPT.angry,
    tapAbilityHint: 'Toque / Espaço no ar para ativar poder especial!',
    stageFail: 'Acabaram os espíritos!',
    autoNextMsg: 'Avançando para a Fase {next} em {sec}s...',
    controlsHint: 'Puxe o estilingue para trás para mirar e solte para lançar',
  },
  slender: {
    ...ptPT.slender,
    pickupPrompt: '[E / Tocar] Pegar Livro Proibido',
    grab: 'Pegar',
    clickToLook: 'Clique ou arraste na tela para olhar ao redor',
    winDesc: 'Você coletou os 12 livros proibidos e sobreviveu à perseguição infinita!',
    loseDesc: 'A criatura alcançou você entre as estantes sem fim.',
  },
};

const es: MinigameBundle = {
  menuMinigames: 'Minijuegos',
  hubTitle: 'Sala de Minijuegos',
  hubSubtitle: 'Ocho desafíos arcade independientes — todos con sonido integrado.',
  playBtn: 'Jugar',
  backMenu: 'Menú Principal',
  backHub: 'Minijuegos',
  restart: 'Reiniciar',
  startGame: 'Empezar',
  bestScore: 'Récord',
  noRecord: 'Sin récord',
  soundActive: 'Audio Activo',
  stageLabel: 'Fase',
  nextStageLabel: 'Siguiente Fase',
  stageClearTitle: '¡Fase Completada!',
  autoNextStageMsg: 'Avanzando a la Fase {next} en {sec}s...',
  targetLabel: 'Meta',
  allStagesClearTitle: '¡Todas las Fases Completadas!',
  cards: {
    kart3d: {
      title: 'Carrera Kart 3D',
      subtitle: 'Carrera en 3D con 3 vueltas y 10 circuitos de terror progresivos.',
      badge: '3 Vueltas · 10 Pistas',
    },
    candy_hunt: {
      title: 'Caza de Dulces',
      subtitle: 'Atrapa la mayor cantidad de dulces posibles en 2 minutos.',
      badge: '2:00 Minutos',
    },
    spooky_tetris: {
      title: 'Tetris Espeluznante 2D',
      subtitle: 'Tetris clásico en 2D con piezas en forma de fantasmas.',
      badge: 'Piezas Fantasma 2D',
    },
    endless_runner: {
      title: 'Carrera Infinita',
      subtitle: 'Corre y esquiva obstáculos mientras la velocidad aumenta sin parar.',
      badge: 'Velocidad Creciente',
    },
    angry_haunt: {
      title: 'Tirachinas Sombrío',
      subtitle: 'Lanza espíritus con el tirachinas para derribar torres y máscaras.',
      badge: 'Estilo Angry Birds',
    },
    slender_library: {
      title: 'Biblioteca Infinita 3D',
      subtitle: '1.ª Persona estilo Slender: recoge 12 libros. ¡Al 2.º libro te perseguirá!',
      badge: '1.ª Persona 3D · 12 Libros',
    },
    time_aparcer_1984: {
      title: 'Time Aparcer 1984',
      subtitle: 'Esquiva y dispara a oleadas de invasores en un combate espacial 3D. Consigue 100 puntos para desbloquear la historia.',
      badge: '3D · Historia a los 100',
    },
    crishdoom: {
      title: 'crishdoom',
      subtitle: 'Cruza un extenso mapa oscuro en 2D, lucha contra demonios y brujas y derrota al espíritu del conserje en el castillo.',
      badge: '2D · Castillo del Conserje',
    },
  },
  kart: {
    selectLevel: 'Elige la Pista',
    levels: [
      '1 · Patio de Medianoche',
      '2 · Cementerio de Niebla',
      '3 · Bosque de Susurros',
      '4 · Ala Hospitalaria',
      '5 · Lago Sangriento',
      '6 · Catacumbas Malditas',
      '7 · Biblioteca Prohibida',
      '8 · Calderas del Infierno',
      '9 · Catedral Carmesí',
      '10 · Abismo Final',
    ],
    lap: 'Vuelta',
    position: 'Posición',
    speed: 'Vel.',
    time: 'Tiempo',
    raceStart: '¡Prepárate!',
    go: '¡YA!',
    finishedTitle: '¡Meta Alcanzada!',
    victoryMsg: '¡Ganaste la carrera en 1.er lugar!',
    loseMsg: 'Completaste la carrera. ¡Gana en 1.º para avanzar!',
    nextLevel: 'Siguiente Nivel',
    autoNextMsg: 'Avanzando a la pista {next} en {sec}s...',
    champTitle: '¡Campeón del Terror!',
    champMsg: '¡Ganaste los 10 circuitos malditos en 1.er lugar!',
    controlsHint: 'A/D o Flechas girar · W/Arriba acelerar · S/Abajo frenar · Espacio nitro',
    steerLeft: '◀ Izq.',
    steerRight: 'Der. ▶',
    gas: 'ACELERAR',
    brake: 'FRENAR',
  },
  candy: {
    score: 'Puntos',
    timeLeft: 'Tiempo',
    combo: 'Combo',
    collected: 'Dulces',
    magnetActive: 'Imán Activo',
    dash: 'Impulso',
    controlsHint: 'WASD / Flechas / Tocar pantalla para moverte · Evita las calaveras!',
    timesUpTitle: '¡Se acabó el tiempo!',
    timesUpDesc: 'Han pasado los 2 minutos. Tu cosecha final:',
  },
  tetris: {
    score: 'Puntos',
    lines: 'Líneas',
    level: 'Nivel',
    next: 'Siguiente',
    hold: 'Guardar',
    gameOver: '¡Tablero Lleno!',
    controlsHint: '◀/▶ Mover · ▲ Rotar · ▼ Bajar · Espacio Caída Rápida · C Guardar',
    left: '◀',
    right: '▶',
    down: '▼',
    rotate: 'Rotar',
    drop: 'Soltar',
    holdBtn: 'Guardar',
  },
  runner: {
    distance: 'Distancia',
    speed: 'Velocidad',
    orbs: 'Almas',
    shield: 'Escudo',
    speedUpAlert: '¡VELOCIDAD AUMENTADA!',
    crashedTitle: '¡Choque Fatal!',
    controlsHint: 'Espacio / ▲ Saltar (Doble Salto) · ▼ Deslizarse bajo cráneos',
    jump: 'SALTAR',
    duck: 'DESLIZAR',
  },
  angry: {
    stage: 'Fase',
    score: 'Puntos',
    targets: 'Máscaras',
    birdsLeft: 'Espíritus',
    tapAbilityHint: '¡Toca / Espacio en el aire para activar el poder!',
    stageClear: '¡Fase Completada!',
    stageFail: '¡Sin espíritus!',
    nextStage: 'Siguiente Fase',
    autoNextMsg: 'Avanzando a la Fase {next} en {sec}s...',
    controlsHint: 'Arrastra el tirachinas hacia atrás para apuntar y suelta',
  },
  slender: {
    books: 'Libros',
    stamina: 'Energía',
    dangerNear: '¡ESTÁ CERCA!',
    dormantHint: 'El perseguidor solo se acercará cuando tengas 2 libros...',
    awakenedHint: '¡Ha despertado! Cada libro vuelve la caza más intensa.',
    pickupPrompt: '[E / Tocar] Recoger Libro Prohibido',
    flashlight: 'Linterna',
    sprint: 'Correr',
    grab: 'Recoger',
    clickToLook: 'Haz clic o arrastra para mirar alrededor',
    controlsHint: 'WASD Mover · Ratón/Arrastrar Mirar · Shift Correr · E Libro · F Linterna',
    winTitle: '¡Biblioteca Superada!',
    winDesc: '¡Reuniste los 12 libros prohibidos y sobreviviste a la biblioteca infinita!',
    loseTitle: 'Atrapado entre Estantes',
    loseDesc: 'La entidad te alcanzó en la oscuridad interminable.',
  },
};

const fr: MinigameBundle = {
  menuMinigames: 'Mini-jeux',
  hubTitle: 'Salle des Mini-jeux',
  hubSubtitle: 'Huit défis arcade complets — tous avec effets sonores synthétisés.',
  playBtn: 'Jouer',
  backMenu: 'Menu Principal',
  backHub: 'Mini-jeux',
  restart: 'Rejouer',
  startGame: 'Démarrer',
  bestScore: 'Record',
  noRecord: 'Aucun record',
  soundActive: 'Audio Actif',
  stageLabel: 'Niveau',
  nextStageLabel: 'Niveau Suivant',
  stageClearTitle: 'Niveau Réussi !',
  autoNextStageMsg: 'Passage au Niveau {next} dans {sec}s...',
  targetLabel: 'Objectif',
  allStagesClearTitle: 'Tous les Niveaux Réussis !',
  cards: {
    kart3d: {
      title: 'Course Kart 3D',
      subtitle: 'Course 3D avec 3 tours et 10 circuits d’horreur progressifs.',
      badge: '3 Tours · 10 Pistes',
    },
    candy_hunt: {
      title: 'Chasse aux Bonbons',
      subtitle: 'Récoltez un maximum de bonbons en 2 minutes.',
      badge: '2:00 Minutes',
    },
    spooky_tetris: {
      title: 'Tetris Effrayant 2D',
      subtitle: 'Tetris 2D classique où chaque bloc prend la forme d’un fantôme.',
      badge: 'Pièces Fantômes 2D',
    },
    endless_runner: {
      title: 'Course Infinie',
      subtitle: 'Courez et évitez les obstacles tandis que la vitesse accélère.',
      badge: 'Vitesse Croissante',
    },
    angry_haunt: {
      title: 'Fronde Occulte',
      subtitle: 'Propulsez des esprits pour détruire tours et masques hantés.',
      badge: 'Style Angry Birds',
    },
    slender_library: {
      title: 'Bibliothèque Infinie 3D',
      subtitle: '1re Personne façon Slender : trouvez 12 livres. Au 2e livre il se réveille !',
      badge: '1re Personne 3D · 12 Livres',
    },
    time_aparcer_1984: {
      title: 'Time Aparcer 1984',
      subtitle: 'Évite et tire sur des vagues d’envahisseurs dans un combat spatial en 3D. Atteins 100 points pour débloquer l’histoire.',
      badge: '3D · Histoire à 100',
    },
    crishdoom: {
      title: 'crishdoom',
      subtitle: 'Traversez une vaste carte sombre en 2D, affrontez démons et sorcières, puis battez l’esprit du gardien au château.',
      badge: '2D · Château du Gardien',
    },
  },
  kart: {
    selectLevel: 'Choisir la Piste',
    levels: [
      '1 · Cour de Minuit',
      '2 · Cimetière Brumeux',
      '3 · Bois des Murmures',
      '4 · Aile Hospitalière',
      '5 · Lac Sanglant',
      '6 · Catacombes Maudites',
      '7 · Bibliothèque Interdite',
      '8 · Chaudières Infernales',
      '9 · Cathédrale Pourpre',
      '10 · Abîme Final',
    ],
    lap: 'Tour',
    position: 'Rang',
    speed: 'Vit.',
    time: 'Temps',
    raceStart: 'Prêt ?',
    go: 'PARTEZ !',
    finishedTitle: 'Arrivée !',
    victoryMsg: 'Victoire à la 1re place !',
    loseMsg: 'Course terminée. Gagnez en 1re place pour avancer !',
    nextLevel: 'Niveau Suivant',
    autoNextMsg: 'Passage au circuit {next} dans {sec}s...',
    champTitle: 'Champion de la Terreur !',
    champMsg: 'Vous avez remporté les 10 circuits maudits à la 1re place !',
    controlsHint: 'A/D ou Flèches tourner · W/Haut gaz · S/Bas frein · Espace turbo',
    steerLeft: '◀ Gauche',
    steerRight: 'Droite ▶',
    gas: 'GAZ',
    brake: 'FREIN',
  },
  candy: {
    score: 'Score',
    timeLeft: 'Temps',
    combo: 'Combo',
    collected: 'Bonbons',
    magnetActive: 'Aimant Actif',
    dash: 'Élan',
    controlsHint: 'WASD / Flèches / Tactile pour bouger · Évitez les crânes !',
    timesUpTitle: 'Temps écoulé !',
    timesUpDesc: 'Les 2 minutes sont terminées. Votre récolte :',
  },
  tetris: {
    score: 'Score',
    lines: 'Lignes',
    level: 'Niveau',
    next: 'Suivant',
    hold: 'Réserve',
    gameOver: 'Grille Pleine !',
    controlsHint: '◀/▶ Bouger · ▲ Pivoter · ▼ Descendre · Espace Chute · C Réserve',
    left: '◀',
    right: '▶',
    down: '▼',
    rotate: 'Pivot',
    drop: 'Chute',
    holdBtn: 'Réserve',
  },
  runner: {
    distance: 'Distance',
    speed: 'Vitesse',
    orbs: 'Âmes',
    shield: 'Bouclier',
    speedUpAlert: 'VITESSE ACCÉLÉRÉE !',
    crashedTitle: 'Collision !',
    controlsHint: 'Espace / ▲ Sauter (Double saut) · ▼ Glisser sous les crânes',
    jump: 'SAUTER',
    duck: 'GLISSER',
  },
  angry: {
    stage: 'Niveau',
    score: 'Score',
    targets: 'Masques',
    birdsLeft: 'Esprits',
    tapAbilityHint: 'Touchez / Espace en vol pour activer le pouvoir !',
    stageClear: 'Niveau Réussi !',
    stageFail: 'Plus d’esprits !',
    nextStage: 'Niveau Suivant',
    autoNextMsg: 'Passage au Niveau {next} dans {sec}s...',
    controlsHint: 'Tirez la fronde vers l’arrière pour viser et relâchez',
  },
  slender: {
    books: 'Livres',
    stamina: 'Endurance',
    dangerNear: 'IL EST PROCHE !',
    dormantHint: 'Le traqueur n’approche qu’à partir du 2e livre...',
    awakenedHint: 'Il s’est réveillé ! Chaque livre intensifie la traque.',
    pickupPrompt: '[E / Toucher] Prendre le Livre Interdit',
    flashlight: 'Torche',
    sprint: 'Courir',
    grab: 'Prendre',
    clickToLook: 'Cliquez ou glissez pour regarder autour',
    controlsHint: 'WASD Bouger · Souris/Glisser Regarder · Shift Courir · E Livre · F Torche',
    winTitle: 'Bibliothèque Vaincue !',
    winDesc: 'Vous avez trouvé les 12 livres maudits et survécu au labyrinthe infini !',
    loseTitle: 'Pris entre les Rayons',
    loseDesc: 'La créature vous a rattrapé dans les allées sans fin.',
  },
};

const en: MinigameBundle = {
  menuMinigames: 'Minigames',
  hubTitle: 'Minigames Arcade',
  hubSubtitle: 'Eight standalone arcade challenges — every game features synthesized Web Audio.',
  playBtn: 'Play',
  backMenu: 'Main Menu',
  backHub: 'Minigames',
  restart: 'Restart',
  startGame: 'Start',
  bestScore: 'Best',
  noRecord: 'No record',
  soundActive: 'Web Audio Active',
  stageLabel: 'Stage',
  nextStageLabel: 'Next Stage',
  stageClearTitle: 'Stage Cleared!',
  autoNextStageMsg: 'Advancing to Stage {next} in {sec}s...',
  targetLabel: 'Goal',
  allStagesClearTitle: 'All Stages Cleared!',
  cards: {
    kart3d: {
      title: '3D Kart Racing',
      subtitle: '3D racing across 10 haunted horror tracks with 3 laps each.',
      badge: '3 Laps · 10 Tracks',
    },
    candy_hunt: {
      title: 'Candy Hunt',
      subtitle: 'Collect as many cursed and golden candies as possible in 2 minutes.',
      badge: '2:00 Minutes',
    },
    spooky_tetris: {
      title: 'Spooky 2D Tetris',
      subtitle: 'Classic 2D Tetris where every block takes the shape of a glowing ghost.',
      badge: 'Ghost Pieces 2D',
    },
    endless_runner: {
      title: 'Endless Runner',
      subtitle: 'Run endlessly and dodge obstacles as speed climbs the longer you live.',
      badge: 'Rising Speed',
    },
    angry_haunt: {
      title: 'Haunted Slingshot',
      subtitle: 'Fling spectral orbs from a slingshot to topple towers and haunted masks.',
      badge: 'Angry Birds Style',
    },
    slender_library: {
      title: 'Infinite Library 3D',
      subtitle: 'First-person Slender survival: gather 12 books. Stalker awakens at 2 books!',
      badge: 'First-Person 3D · 12 Books',
    },
    time_aparcer_1984: {
      title: 'Time Aparcer 1984',
      subtitle: 'Dodge and blast waves of invaders in a 3D space battle. Score 100 points to unlock the story.',
      badge: '3D · Story at 100',
    },
    crishdoom: {
      title: 'crishdoom',
      subtitle: 'Fight through an extended 2D dark-world map, face demons and witches, and defeat the keeper’s spirit in the castle.',
      badge: '2D · Keeper’s Castle',
    },
  },
  kart: {
    selectLevel: 'Select Track',
    levels: [
      '1 · Midnight Courtyard',
      '2 · Misty Cemetery',
      '3 · Whispering Woods',
      '4 · Abandoned Ward',
      '5 · Blood Lake',
      '6 · Cursed Catacombs',
      '7 · Forbidden Library',
      '8 · Hell Boilers',
      '9 · Crimson Cathedral',
      '10 · Final Abyss',
    ],
    lap: 'Lap',
    position: 'Pos',
    speed: 'Speed',
    time: 'Time',
    raceStart: 'Get Ready!',
    go: 'GO!',
    finishedTitle: 'Finish Line!',
    victoryMsg: 'You won the race in 1st place!',
    loseMsg: 'Race complete. Win 1st place to advance!',
    nextLevel: 'Next Level',
    autoNextMsg: 'Advancing to Track {next} in {sec}s...',
    champTitle: 'Horror Circuit Champion!',
    champMsg: 'You conquered all 10 cursed tracks in 1st place!',
    controlsHint: 'A/D or Arrows steer · W/Up gas · S/Down brake · Space boost',
    steerLeft: '◀ Left',
    steerRight: 'Right ▶',
    gas: 'GAS',
    brake: 'BRAKE',
  },
  candy: {
    score: 'Score',
    timeLeft: 'Time Left',
    combo: 'Combo',
    collected: 'Candies',
    magnetActive: 'Magnet On',
    dash: 'Dash',
    controlsHint: 'WASD / Arrows / Touch to move · Space dash · Avoid skulls!',
    timesUpTitle: 'Time Is Up!',
    timesUpDesc: 'Your 2-minute candy hunt is complete:',
  },
  tetris: {
    score: 'Score',
    lines: 'Lines',
    level: 'Level',
    next: 'Next',
    hold: 'Hold',
    gameOver: 'Board Full!',
    controlsHint: '◀/▶ Move · ▲ Rotate · ▼ Soft Drop · Space Hard Drop · C Hold',
    left: '◀',
    right: '▶',
    down: '▼',
    rotate: 'Rotate',
    drop: 'Drop',
    holdBtn: 'Hold',
  },
  runner: {
    distance: 'Distance',
    speed: 'Speed',
    orbs: 'Souls',
    shield: 'Shield',
    speedUpAlert: 'SPEED UP!',
    crashedTitle: 'Crashed!',
    controlsHint: 'Space / ▲ Jump (Double Jump) · ▼ Slide under floating skulls!',
    jump: 'JUMP',
    duck: 'SLIDE',
  },
  angry: {
    stage: 'Stage',
    score: 'Score',
    targets: 'Masks',
    birdsLeft: 'Spirits',
    tapAbilityHint: 'Tap / Space in mid-air to trigger special ability!',
    stageClear: 'Stage Cleared!',
    stageFail: 'Out of spirits!',
    nextStage: 'Next Stage',
    autoNextMsg: 'Advancing to Stage {next} in {sec}s...',
    controlsHint: 'Pull back on the slingshot to aim and release to launch',
  },
  slender: {
    books: 'Books',
    stamina: 'Stamina',
    dangerNear: 'IT IS CLOSE!',
    dormantHint: 'The stalker can only close in once you hold 2 books...',
    awakenedHint: 'It has awakened! Each book makes the hunt deadlier!',
    pickupPrompt: '[E / Tap] Take Forbidden Book',
    flashlight: 'Light',
    sprint: 'Sprint',
    grab: 'Grab',
    clickToLook: 'Click or drag to look around',
    controlsHint: 'WASD Move · Mouse/Drag Look · Shift Sprint · E Take Book · F Light',
    winTitle: 'Library Escaped!',
    winDesc: 'You collected all 12 cursed books and outran the endless shelves!',
    loseTitle: 'Claimed by the Shelves',
    loseDesc: 'The faceless stalker caught you inside the infinite aisles.',
  },
};

const it: MinigameBundle = {
  menuMinigames: 'Minigiochi',
  hubTitle: 'Sala Minigiochi',
  hubSubtitle: 'Otto sfide arcade indipendenti — tutte con audio sintetizzato.',
  playBtn: 'Gioca',
  backMenu: 'Menu Principale',
  backHub: 'Minigiochi',
  restart: 'Ricomincia',
  startGame: 'Inizia',
  bestScore: 'Record',
  noRecord: 'Nessun record',
  soundActive: 'Audio Attivo',
  stageLabel: 'Livello',
  nextStageLabel: 'Prossimo Livello',
  stageClearTitle: 'Livello Superato!',
  autoNextStageMsg: 'Passaggio al Livello {next} tra {sec}s...',
  targetLabel: 'Obiettivo',
  allStagesClearTitle: 'Tutti i Livelli Superati!',
  cards: {
    kart3d: {
      title: 'Corsa Kart 3D',
      subtitle: 'Gara 3D su 10 piste dell’orrore da 3 giri ciascuna.',
      badge: '3 Giri · 10 Piste',
    },
    candy_hunt: {
      title: 'Caccia ai Dolci',
      subtitle: 'Raccogli più dolci possibili entro il limite di 2 minuti.',
      badge: '2:00 Minuti',
    },
    spooky_tetris: {
      title: 'Tetris Spettrale 2D',
      subtitle: 'Classico Tetris 2D con blocchi a forma di fantasmi.',
      badge: 'Pezzi Fantasma 2D',
    },
    endless_runner: {
      title: 'Corsa Infinita',
      subtitle: 'Corri più a lungo possibile evitando ostacoli mentre la velocità aumenta.',
      badge: 'Velocità Crescente',
    },
    angry_haunt: {
      title: 'Fionda Oscura',
      subtitle: 'Lancia spiriti con la fionda per abbattere torri e maschere.',
      badge: 'Stile Angry Birds',
    },
    slender_library: {
      title: 'Biblioteca Infinita 3D',
      subtitle: '1ª Persona stile Slender: raccogli 12 libri. Dal 2º libro ti darà la caccia!',
      badge: '1ª Persona 3D · 12 Libri',
    },
    time_aparcer_1984: {
      title: 'Time Aparcer 1984',
      subtitle: 'Schiva e spara alle ondate di invasori in una battaglia spaziale 3D. Fai 100 punti per sbloccare la storia.',
      badge: '3D · Storia a 100',
    },
    crishdoom: {
      title: 'crishdoom',
      subtitle: 'Attraversa una vasta mappa oscura in 2D, affronta demoni e streghe e sconfiggi lo spirito del custode nel castello.',
      badge: '2D · Castello del Custode',
    },
  },
  kart: {
    selectLevel: 'Scegli Pista',
    levels: [
      '1 · Cortile di Mezzanotte',
      '2 · Cimitero Nebbioso',
      '3 · Bosco dei Sussurri',
      '4 · Ala Ospedaliera',
      '5 · Lago di Sangue',
      '6 · Catacombe Maledette',
      '7 · Biblioteca Proibita',
      '8 · Caldaie Infernali',
      '9 · Cattedrale Cremisi',
      '10 · Abisso Finale',
    ],
    lap: 'Giro',
    position: 'Pos.',
    speed: 'Vel.',
    time: 'Tempo',
    raceStart: 'Pronti!',
    go: 'VIA!',
    finishedTitle: 'Traguardo!',
    victoryMsg: 'Hai vinto la gara al 1° posto!',
    loseMsg: 'Gara completata. Vinci al 1° posto per avanzare!',
    nextLevel: 'Livello Successivo',
    autoNextMsg: 'Passaggio alla pista {next} tra {sec}s...',
    champTitle: 'Campione del Terrore!',
    champMsg: 'Hai vinto tutti i 10 circuiti maledetti al 1° posto!',
    controlsHint: 'A/D o Frecce sterza · W/Su accelera · S/Giù frena · Spazio turbo',
    steerLeft: '◀ Sin.',
    steerRight: 'Des. ▶',
    gas: 'GAS',
    brake: 'FRENO',
  },
  candy: {
    score: 'Punti',
    timeLeft: 'Tempo',
    combo: 'Combo',
    collected: 'Dolci',
    magnetActive: 'Magnete Attivo',
    dash: 'Scatto',
    controlsHint: 'WASD / Frecce / Touch per muoverti · Evita i teschi!',
    timesUpTitle: 'Tempo Scaduto!',
    timesUpDesc: 'I 2 minuti sono terminati. Il tuo bottino:',
  },
  tetris: {
    score: 'Punti',
    lines: 'Linee',
    level: 'Livello',
    next: 'Prossimo',
    hold: 'Riserva',
    gameOver: 'Griglia Piena!',
    controlsHint: '◀/▶ Muovi · ▲ Ruota · ▼ Scendi · Spazio Caduta · C Riserva',
    left: '◀',
    right: '▶',
    down: '▼',
    rotate: 'Ruota',
    drop: 'Giù',
    holdBtn: 'Riserva',
  },
  runner: {
    distance: 'Distanza',
    speed: 'Velocità',
    orbs: 'Anime',
    shield: 'Scudo',
    speedUpAlert: 'VELOCITÀ AUMENTATA!',
    crashedTitle: 'Scontro Fatale!',
    controlsHint: 'Spazio / ▲ Salta (Doppio Salto) · ▼ Scivola sotto i teschi',
    jump: 'SALTA',
    duck: 'SCIVOLA',
  },
  angry: {
    stage: 'Livello',
    score: 'Punti',
    targets: 'Maschere',
    birdsLeft: 'Spiriti',
    tapAbilityHint: 'Tocca / Spazio in volo per attivare il potere!',
    stageClear: 'Livello Superato!',
    stageFail: 'Spiriti esauriti!',
    nextStage: 'Prossimo Livello',
    autoNextMsg: 'Passaggio al Livello {next} tra {sec}s...',
    controlsHint: 'Tira indietro la fionda per mirare e rilascia per lanciare',
  },
  slender: {
    books: 'Libri',
    stamina: 'Energia',
    dangerNear: 'È VICINO!',
    dormantHint: 'L’inseguitore si avvicina solo quando hai 2 libri...',
    awakenedHint: 'Si è risvegliato! Ogni libro rende la caccia più dura!',
    pickupPrompt: '[E / Tocca] Prendi Libro Proibito',
    flashlight: 'Torcia',
    sprint: 'Corri',
    grab: 'Prendi',
    clickToLook: 'Clicca o trascina per guardarti intorno',
    controlsHint: 'WASD Muovi · Mouse/Trascina Guarda · Shift Corri · E Libro · F Torcia',
    winTitle: 'Biblioteca Superata!',
    winDesc: 'Hai raccolto tutti i 12 libri proibiti e sei sopravvissuto alla caccia!',
    loseTitle: 'Catturato tra gli Scaffali',
    loseDesc: 'La creatura ti ha raggiunto nei corridoi infiniti.',
  },
};

const zhCN: MinigameBundle = {
  menuMinigames: '小游戏',
  hubTitle: '小游戏大厅',
  hubSubtitle: '八款独立街机小游戏——全部配备实时合成音效。',
  playBtn: '开始游玩',
  backMenu: '主菜单',
  backHub: '小游戏',
  restart: '重新开始',
  startGame: '开始',
  bestScore: '最高分',
  noRecord: '暂无记录',
  soundActive: '音效已开启',
  stageLabel: '关卡',
  nextStageLabel: '下一关',
  stageClearTitle: '关卡通过！',
  autoNextStageMsg: '{sec}秒后进入第 {next} 关...',
  targetLabel: '目标',
  allStagesClearTitle: '全部关卡通关！',
  cards: {
    kart3d: {
      title: '3D 卡丁车竞速',
      subtitle: '包含 10 个恐怖主题赛道关卡、每场 3 圈的 3D 竞速比赛。',
      badge: '3 圈 · 10 关卡',
    },
    candy_hunt: {
      title: '糖果大搜捕',
      subtitle: '在 2 分钟内尽可能多地收集魔法糖果。',
      badge: '2:00 限时',
    },
    spooky_tetris: {
      title: '幽灵俄罗斯方块 2D',
      subtitle: '经典 2D 俄罗斯方块，所有方块均化作幽灵造型。',
      badge: '幽灵方块 2D',
    },
    endless_runner: {
      title: '无尽逃亡跑酷',
      subtitle: '不断奔跑躲避障碍，存活时间越长速度越快。',
      badge: '持续加速',
    },
    angry_haunt: {
      title: '幽灵弹弓大作战',
      subtitle: '用弹弓发射灵体击倒鬼屋高塔与幽灵面具（愤怒的小鸟玩法）。',
      badge: '愤怒的小鸟玩法',
    },
    slender_library: {
      title: '无限图书馆 3D',
      subtitle: '第一人称瘦长鬼影玩法：收集 12 本禁忌之书，拿到第 2 本起追击者苏醒！',
      badge: '第一人称 3D · 12 本书',
    },
    time_aparcer_1984: {
      title: 'Time Aparcer 1984',
      subtitle: '在 3D 太空战斗中躲避并击退一波波入侵者。获得 100 分即可解锁故事。',
      badge: '3D · 100 分解锁故事',
    },
    crishdoom: {
      title: 'crishdoom',
      subtitle: '穿越广阔的2D黑暗地图，对抗恶魔与女巫，并在城堡中击败看守者的灵魂。',
      badge: '2D · 看守者城堡',
    },
  },
  kart: {
    selectLevel: '选择赛道',
    levels: [
      '1 · 午夜校园',
      '2 · 迷雾墓园',
      '3 · 低语森林',
      '4 · 废弃病房',
      '5 · 血色湖畔',
      '6 · 诅咒地下墓穴',
      '7 · 禁忌图书馆',
      '8 · 地狱锅炉厂',
      '9 · 绯红大教堂',
      '10 · 终极深渊',
    ],
    lap: '圈数',
    position: '名次',
    speed: '速度',
    time: '用时',
    raceStart: '准备就绪！',
    go: '出发！',
    finishedTitle: '冲过终点！',
    victoryMsg: '你以第一名冲过终点！',
    loseMsg: '完成比赛，夺得第一名即可晋级下一关！',
    nextLevel: '下一关',
    autoNextMsg: '{sec}秒后进入第 {next} 关...',
    champTitle: '惊悚赛道总冠军！',
    champMsg: '你已以第一名征服全部 10 条恐怖赛道！',
    controlsHint: 'A/D 或方向键转向 · W/上 加速 · S/下 刹车 · 空格 氮气',
    steerLeft: '◀ 左转',
    steerRight: '右转 ▶',
    gas: '加速',
    brake: '刹车',
  },
  candy: {
    score: '分数',
    timeLeft: '剩余时间',
    combo: '连击',
    collected: '糖果数',
    magnetActive: '磁铁生效',
    dash: '冲刺',
    controlsHint: 'WASD / 方向键 / 触屏移动 · 空格冲刺 · 躲开骷髅！',
    timesUpTitle: '时间到！',
    timesUpDesc: '两分钟糖果搜捕结束，你的最终成绩：',
  },
  tetris: {
    score: '分数',
    lines: '消行',
    level: '等级',
    next: '下一个',
    hold: '暂存',
    gameOver: '游戏结束！',
    controlsHint: '◀/▶ 移动 · ▲ 旋转 · ▼ 软降 · 空格 硬降 · C 暂存',
    left: '◀',
    right: '▶',
    down: '▼',
    rotate: '旋转',
    drop: '速降',
    holdBtn: '暂存',
  },
  runner: {
    distance: '距离',
    speed: '速度',
    orbs: '灵魂',
    shield: '护盾',
    speedUpAlert: '速度提升！',
    crashedTitle: '撞上障碍！',
    controlsHint: '空格 / ▲ 跳跃（可二段跳） · ▼ 滑铲躲避低空骷髅',
    jump: '跳跃',
    duck: '滑铲',
  },
  angry: {
    stage: '关卡',
    score: '分数',
    targets: '面具',
    birdsLeft: '灵体',
    tapAbilityHint: '飞行中点击屏幕 / 按空格释放特殊技能！',
    stageClear: '关卡通过！',
    stageFail: '灵体用完了！',
    nextStage: '下一关',
    autoNextMsg: '{sec}秒后进入第 {next} 关...',
    controlsHint: '向后拉动弹弓瞄准，松手发射',
  },
  slender: {
    books: '藏书',
    stamina: '体力',
    dangerNear: '它就在附近！',
    dormantHint: '只有集齐 2 本书后，追击者才会靠近你……',
    awakenedHint: '它已经苏醒！每多拿一本书，危险便加剧一分！',
    pickupPrompt: '[E / 点击] 拿取禁忌之书',
    flashlight: '手电筒',
    sprint: '奔跑',
    grab: '拾取',
    clickToLook: '点击或拖拽画面环顾四周',
    controlsHint: 'WASD 移动 · 鼠标/拖拽 视角 · Shift 冲刺 · E 拾取书本 · F 手电筒',
    winTitle: '逃出无限图书馆！',
    winDesc: '你集齐了全部 12 本禁忌之书，成功逃离无尽书海！',
    loseTitle: '迷失在书架阴影中',
    loseDesc: '无面追击者在无尽走廊中抓住了你。',
  },
};

export const MINIGAME_TRANSLATIONS: Record<Language, MinigameBundle> = {
  'pt-PT': ptPT,
  'pt-BR': ptBR,
  es,
  fr,
  en,
  it,
  'zh-CN': zhCN,
};
