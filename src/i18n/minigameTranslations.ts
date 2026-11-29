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
  cards: Record<MinigameId, MinigameCardCopy>;
  kart: {
    selectLevel: string;
    levels: [string, string, string, string];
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
  hubSubtitle: 'Seis desafios arcade independentes — todos com efeitos sonoros integrados.',
  playBtn: 'Jogar',
  backMenu: 'Menu Inicial',
  backHub: 'Minijogos',
  restart: 'Reiniciar',
  startGame: 'Começar',
  bestScore: 'Recorde',
  noRecord: 'Sem registo',
  soundActive: 'Áudio Web Ativo',
  cards: {
    kart3d: {
      title: 'Corrida Kart 3D',
      subtitle: 'Corrida em 3D com 3 voltas e 4 circuitos progressivos na escola.',
      badge: '3 Voltas · 4 Níveis',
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
  },
  kart: {
    selectLevel: 'Escolhe o Nível',
    levels: ['1 · Pátio Noturno', '2 · Bosque Sombrio', '3 · Circuito Carmesim', '4 · Abismo Final'],
    lap: 'Volta',
    position: 'Posição',
    speed: 'Vel.',
    time: 'Tempo',
    raceStart: 'Prepara-te!',
    go: 'VAI!',
    finishedTitle: 'Meta Alcançada!',
    victoryMsg: 'Venceste a corrida em 1.º lugar!',
    loseMsg: 'Terminaste a corrida. Tenta o 1.º lugar!',
    nextLevel: 'Nível Seguinte',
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
  hubSubtitle: 'Seis desafios arcade independentes — todos com efeitos sonoros integrados.',
  cards: {
    ...ptPT.cards,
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
  },
  kart: {
    ...ptPT.kart,
    selectLevel: 'Escolha o Nível',
    go: 'VAI!',
    victoryMsg: 'Você venceu a corrida em 1º lugar!',
    loseMsg: 'Você completou a corrida. Tente o 1º lugar!',
    nextLevel: 'Próximo Nível',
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
  hubSubtitle: 'Seis desafíos arcade independientes — todos con sonido integrado.',
  playBtn: 'Jugar',
  backMenu: 'Menú Principal',
  backHub: 'Minijuegos',
  restart: 'Reiniciar',
  startGame: 'Empezar',
  bestScore: 'Récord',
  noRecord: 'Sin récord',
  soundActive: 'Audio Activo',
  cards: {
    kart3d: {
      title: 'Carrera Kart 3D',
      subtitle: 'Carrera en 3D con 3 vueltas y 4 circuitos progresivos.',
      badge: '3 Vueltas · 4 Niveles',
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
  },
  kart: {
    selectLevel: 'Elige el Nivel',
    levels: ['1 · Patio Nocturno', '2 · Bosque Sombrío', '3 · Circuito Carmesí', '4 · Abismo Final'],
    lap: 'Vuelta',
    position: 'Posición',
    speed: 'Vel.',
    time: 'Tiempo',
    raceStart: '¡Prepárate!',
    go: '¡YA!',
    finishedTitle: '¡Meta Alcanzada!',
    victoryMsg: '¡Ganaste la carrera en 1.er lugar!',
    loseMsg: 'Completaste la carrera. ¡Ve por el 1.er lugar!',
    nextLevel: 'Siguiente Nivel',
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
  hubSubtitle: 'Six défis arcade complets — tous avec effets sonores synthétisés.',
  playBtn: 'Jouer',
  backMenu: 'Menu Principal',
  backHub: 'Mini-jeux',
  restart: 'Rejouer',
  startGame: 'Démarrer',
  bestScore: 'Record',
  noRecord: 'Aucun record',
  soundActive: 'Audio Actif',
  cards: {
    kart3d: {
      title: 'Course Kart 3D',
      subtitle: 'Course 3D avec 3 tours et 4 circuits progressifs.',
      badge: '3 Tours · 4 Niveaux',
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
  },
  kart: {
    selectLevel: 'Choisir le Niveau',
    levels: ['1 · Cour Nocturne', '2 · Bois Brumeux', '3 · Circuit Pourpre', '4 · Abîme Final'],
    lap: 'Tour',
    position: 'Rang',
    speed: 'Vit.',
    time: 'Temps',
    raceStart: 'Prêt ?',
    go: 'PARTEZ !',
    finishedTitle: 'Arrivée !',
    victoryMsg: 'Victoire à la 1re place !',
    loseMsg: 'Course terminée. Visez la 1re place !',
    nextLevel: 'Niveau Suivant',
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
  hubSubtitle: 'Six standalone arcade challenges — every game features synthesized Web Audio.',
  playBtn: 'Play',
  backMenu: 'Main Menu',
  backHub: 'Minigames',
  restart: 'Restart',
  startGame: 'Start',
  bestScore: 'Best',
  noRecord: 'No record',
  soundActive: 'Web Audio Active',
  cards: {
    kart3d: {
      title: '3D Kart Racing',
      subtitle: '3D racing across 4 haunted school tracks with 3 laps each.',
      badge: '3 Laps · 4 Levels',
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
  },
  kart: {
    selectLevel: 'Select Track',
    levels: ['1 · Night Courtyard', '2 · Misty Woods', '3 · Crimson Circuit', '4 · Final Abyss'],
    lap: 'Lap',
    position: 'Pos',
    speed: 'Speed',
    time: 'Time',
    raceStart: 'Get Ready!',
    go: 'GO!',
    finishedTitle: 'Finish Line!',
    victoryMsg: 'You won the race in 1st place!',
    loseMsg: 'Race complete. Aim for 1st place!',
    nextLevel: 'Next Level',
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
  hubSubtitle: 'Sei sfide arcade indipendenti — tutte con audio sintetizzato.',
  playBtn: 'Gioca',
  backMenu: 'Menu Principale',
  backHub: 'Minigiochi',
  restart: 'Ricomincia',
  startGame: 'Inizia',
  bestScore: 'Record',
  noRecord: 'Nessun record',
  soundActive: 'Audio Attivo',
  cards: {
    kart3d: {
      title: 'Corsa Kart 3D',
      subtitle: 'Gara 3D su 4 piste progressive da 3 giri ciascuna.',
      badge: '3 Giri · 4 Livelli',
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
  },
  kart: {
    selectLevel: 'Scegli Pista',
    levels: ['1 · Cortile Notturno', '2 · Bosco Nebbioso', '3 · Circuito Cremisi', '4 · Abisso Finale'],
    lap: 'Giro',
    position: 'Pos.',
    speed: 'Vel.',
    time: 'Tempo',
    raceStart: 'Pronti!',
    go: 'VIA!',
    finishedTitle: 'Traguardo!',
    victoryMsg: 'Hai vinto la gara al 1° posto!',
    loseMsg: 'Gara completata. Punta al 1° posto!',
    nextLevel: 'Livello Successivo',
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
  hubSubtitle: '六款独立街机小游戏——全部配备实时合成音效。',
  playBtn: '开始游玩',
  backMenu: '主菜单',
  backHub: '小游戏',
  restart: '重新开始',
  startGame: '开始',
  bestScore: '最高分',
  noRecord: '暂无记录',
  soundActive: '音效已开启',
  cards: {
    kart3d: {
      title: '3D 卡丁车竞速',
      subtitle: '包含 4 个关卡赛道，每场 3 圈的 3D 竞速比赛。',
      badge: '3 圈 · 4 关卡',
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
  },
  kart: {
    selectLevel: '选择关卡',
    levels: ['1 · 夜幕庭院', '2 · 迷雾森林', '3 · 绯红赛道', '4 · 终极深渊'],
    lap: '圈数',
    position: '名次',
    speed: '速度',
    time: '用时',
    raceStart: '准备就绪！',
    go: '出发！',
    finishedTitle: '冲过终点！',
    victoryMsg: '你以第一名冲过终点！',
    loseMsg: '完成比赛，再接再厉冲击第一名！',
    nextLevel: '下一关',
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
