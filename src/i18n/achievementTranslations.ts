import { AchievementId, Language } from '../types/game';

export interface AchievementTextBundle {
  menuButton: string;
  pauseButton: string;
  modalTitle: string;
  modalSubtitle: string;
  tabAll: string;
  tabStory: string;
  tabSecrets: string;
  tabDlc: string;
  tabCertificate: string;
  storyCategoryLabel: string;
  secretCategoryLabel: string;
  dlcCategoryLabel: string;
  dlc2CategoryLabel: string;
  dlc3CategoryLabel: string;
  dlc4CategoryLabel: string;
  hardestLabel: string;
  mysteryBadgeLabel: string;
  mysteryLockedTitle: string;
  mysteryLockedDesc: string;
  unlockedLabel: string;
  lockedLabel: string;
  progressSummary: string;
  endingsLabel: string;
  passagesLabel: string;
  specialBookLabel: string;
  foundYes: string;
  foundNo: string;
  toastTitle: string;
  toast100Title: string;
  toast100Desc: string;
  close: string;
  viewCertificate: string;
  certLockedTitle: string;
  certLockedDesc: string;
  certRemainingStory: string;
  certRemainingSecrets: string;
  certTitle: string;
  certAcademy: string;
  certSubtitle: string;
  certAwardedTo: string;
  certStatement: string;
  certVerification: string;
  certIssuedOn: string;
  certBestTime: string;
  certSignatureTitle: string;
  certSignatureNames: string;
  certDownloadPng: string;
  certDownloadedToast: string;
  items: Record<AchievementId, { title: string; desc: string }>;
}

const ptPT: AchievementTextBundle = {
  menuButton: 'Conquistas & Certificado',
  pauseButton: 'Conquistas',
  modalTitle: 'Conquistas da Academia',
  modalSubtitle: 'Completa a história e todas as descobertas secretas (100%) para ganhar o Certificado de Melhor Jogador.',
  tabAll: 'Todas',
  tabStory: 'História',
  tabSecrets: 'Descobertas Secretas',
  tabDlc: 'DLC',
  tabCertificate: 'Certificado 100%',
  storyCategoryLabel: 'História Principal',
  secretCategoryLabel: 'Descoberta Secreta',
  dlcCategoryLabel: 'DLC · Lake Street',
  dlc2CategoryLabel: 'DLC II · A Maldição de Vermelho',
  dlc3CategoryLabel: 'DLC III · Jogo Final',
  dlc4CategoryLabel: 'DLC IV · Labirinto da Noite Branca',
  hardestLabel: 'Mais Difícil · 0,00001%',
  mysteryBadgeLabel: 'Dificuldade Fácil · ?',
  mysteryLockedTitle: '?',
  mysteryLockedDesc: 'Objetivo misterioso exclusivo da dificuldade Fácil (?).',
  unlockedLabel: 'Concluída',
  lockedLabel: 'Por descobrir',
  progressSummary: 'Progresso Total',
  endingsLabel: 'Finais',
  passagesLabel: 'Passagens',
  specialBookLabel: 'Livro Especial',
  foundYes: 'Descoberto',
  foundNo: 'Oculto',
  toastTitle: 'Conquista Desbloqueada',
  toast100Title: '100% Completo — Certificado Desbloqueado!',
  toast100Desc: 'Completaste toda a história e todas as descobertas secretas. Já podes ver e descarregar o teu Certificado de Melhor Jogador.',
  close: 'Fechar',
  viewCertificate: 'Ver Certificado 100%',
  certLockedTitle: 'Certificado Bloqueado',
  certLockedDesc: 'Para desbloquear o Certificado Oficial de Melhor Jogador tens de atingir 100%: concluir toda a história (incluindo os 5 finais) e encontrar todas as descobertas secretas, incluindo a mais difícil — o Livro Especial.',
  certRemainingStory: 'Conquistas de História',
  certRemainingSecrets: 'Descobertas Secretas',
  certTitle: 'CERTIFICADO DE MELHOR JOGADOR',
  certAcademy: 'Academia São Silvestre · Honra Máxima',
  certSubtitle: 'Distinção Oficial de 100% de Conclusão',
  certAwardedTo: 'Conferido com mérito absoluto a',
  certStatement: 'Por ter sobrevivido aos corredores da Academia São Silvestre, concluído todos os capítulos e os 5 finais da história, desvendado todas as passagens ocultas, o código da fonte e os 5 atos de 1984, e descoberto o raríssimo Livro Especial Arco-Íris.',
  certVerification: '100% História + Todas as Descobertas Secretas Verificadas',
  certIssuedOn: 'Emitido em',
  certBestTime: 'Melhor Tempo',
  certSignatureTitle: 'Selo da Academia',
  certSignatureNames: 'Yumo · O Cavaleiro Guardião',
  certDownloadPng: 'Descarregar Certificado (PNG)',
  certDownloadedToast: 'Certificado guardado como imagem PNG.',
  items: {
    story_f2_rescue: {
      title: 'Resgate no 2.º Piso',
      desc: 'Reúne o Pigmento e o Diapasão, resgata a Yumo e sobe ao 3.º Piso.',
    },
    story_seals_3: {
      title: 'Guardião dos Três Selos',
      desc: 'Obtém os Selos de Bronze, Prata e Ouro numa mesma jornada.',
    },
    story_knight_sword: {
      title: 'A Lâmina do Cavaleiro',
      desc: 'Recupera a Espada Antiga na Fonte Especial e entrega-a ao Cavaleiro do 4.º Piso.',
    },
    story_past_1984: {
      title: 'Cinco Atos de 1984',
      desc: 'Atravessa o espelho do passado, testemunha os 5 atos e revela o Pergaminho da Purificação.',
    },
    story_altar_purified: {
      title: 'Ritual da Verdade',
      desc: 'Reúne a Relíquia da Fundação e as 3 páginas do diário para purificar o Santuário.',
    },
    story_all_endings: {
      title: 'Mestre de Todos os Destinos',
      desc: 'Desbloqueia todos os 5 finais da história principal.',
    },
    secret_first: {
      title: 'Primeiro Mecanismo Oculto',
      desc: 'Descobre a tua primeira passagem secreta escondida nas paredes da escola.',
    },
    secret_lower_wings: {
      title: 'Segredos dos Pisos 1 a 3',
      desc: 'Descobre todas as 8 passagens secretas do Cave ao 3.º Piso.',
    },
    secret_upper_wings: {
      title: 'Segredos dos Pisos 4 a 6',
      desc: 'Descobre todas as 3 passagens secretas do 4.º ao 6.º Piso.',
    },
    secret_all_11: {
      title: 'Cartógrafo das Sombras',
      desc: 'Encontra todas as 11 passagens secretas da Academia São Silvestre.',
    },
    secret_fountain_chamber: {
      title: 'O Código Secreto 8 · 0 · 6',
      desc: 'Encontra o bilhete bem escondido na Enfermaria e abre o Altar da Fonte Especial.',
    },
    secret_not_for_weak: {
      title: 'Isto não é para fracos',
      desc: 'Tenta desbloquear o 2.º Piso no modo Fácil na história principal e encontra o fantasma guardião.',
    },
    secret_easy_mystery: {
      title: 'Segredo da Biblioteca (?)',
      desc: 'No modo Fácil, entra e sai da Biblioteca 3 vezes para fazer aparecer o Livro Especial e apanhar o Smartphone com os códigos para usar até ao Pesadelo da história principal.',
    },
    secret_rainbow_book: {
      title: 'O Livro Especial Arco-Íris',
      desc: 'A descoberta mais difícil do jogo: encontra o raríssimo Livro Arco-Íris (0,00001%) na Biblioteca Antiga e abre a Câmara Secreta.',
    },
    dlc_ls_clear: {
      title: 'A Maldição Quebrada',
      desc: 'Completa a DLC «A Maldição da Loira» em Lake Street, quebra o Espelho do 20.º Piso e liberta a alma da Lucy.',
    },
    dlc_ls_hard: {
      title: 'Sobrevivente da Emboscada',
      desc: 'Conclui «A Maldição da Loira» na dificuldade Difícil, escapando às emboscadas inteligentes da Loira do Banheiro.',
    },
    dlc_ls_nightmare: {
      title: 'Senhor do Pesadelo de Lake Street',
      desc: 'Vence «A Maldição da Loira» na dificuldade Pesadelo sobrevivendo a armadilhas, espelhos ilusórios e caçada implacável.',
    },
    dlc_ls_pistol: {
      title: 'Bala de Sal Consagrado',
      desc: 'Encontra a Pistola Infinita numa sanita aleatória do WC do 2.º Piso (Pesadelo) e paralisa a Loira do Banheiro por 30 segundos.',
    },
    dlc_ls_trap_escape: {
      title: 'Reflexos no Estilhaço',
      desc: 'Cai numa armadilha da Loira do Banheiro no modo Pesadelo e liberta-te rapidamente antes que ela te apanhe.',
    },
    dlc_ls_all_secrets: {
      title: 'Explorador de Lake Street',
      desc: 'Descobre todos os 5 sítios secretos escondidos pelos 20 pisos da escola de Lake Street.',
    },
    dlc_rc_clear: {
      title: 'O Fim da Procura do Corpo',
      desc: 'Completa a DLC II «A Maldição de Vermelho», reúne as 6 partes no Caixão da Capela e quebra o ciclo da meia-noite.',
    },
    dlc_rc_diary_survivor: {
      title: 'Memórias Escritas a Sangue',
      desc: 'Morre pelo menos uma vez na caçada da Pessoa de Vermelho, anota no Diário Vermelho e lê tudo ao amanhecer para recuperar a memória.',
    },
    dlc_rc_no_death: {
      title: 'Uma Só Meia-Noite',
      desc: 'Completa «A Maldição de Vermelho» sem morrer nenhuma vez, escapando à Pessoa de Vermelho à primeira tentativa.',
    },
    dlc_rc_hard: {
      title: 'Sobrevivente das 00:00',
      desc: 'Conclui «A Maldição de Vermelho» na dificuldade Difícil enfrentando a caçada implacável da Pessoa de Vermelho.',
    },
    dlc_rc_nightmare: {
      title: 'Soberano da Maldição de Vermelho',
      desc: 'Vence «A Maldição de Vermelho» na dificuldade Pesadelo e derrota o horror absoluto da escola maldita.',
    },
    dlc_rc_all_secrets: {
      title: 'Arquivista da Meia-Noite',
      desc: 'Descobre todas as 3 câmaras secretas ocultas na escola de «A Maldição de Vermelho».',
    },
    dlc_fg_clear: {
      title: 'Sobrevivente da S. Julião',
      desc: 'Completa a DLC III «Jogo Final» e escapa dos jogos mortais à meia-noite na Escola S. Julião.',
    },
    dlc_fg_true_justice: {
      title: 'Zelador Desmascarado',
      desc: 'Fica para trás, desmascara o Zelador da escola, vence-o no duelo 2D e entrega-o à polícia.',
    },
    dlc_fg_everyone_escapes: {
      title: 'Fuga Sem Rosto',
      desc: 'Escapa com todos os sobreviventes pelo portão principal, deixando o assassino à solta.',
    },
    dlc_fg_all_11_saved: {
      title: 'Nenhum Fica Para Trás (11/11)',
      desc: 'Salva todos os 10 alunos e o Prof. Henrique nos 5 desafios cronometrados antes de sair.',
    },
    dlc_fg_all_secrets: {
      title: 'Segredos da Escola S. Julião',
      desc: 'Descobre todas as 3 áreas secretas com o Alicate, a Válvula Mestre e o Kit Antídoto.',
    },
    dlc_fg_nightmare: {
      title: 'Mestre do Jogo Mortal',
      desc: 'Vence «Jogo Final» na dificuldade Pesadelo sob o tempo mínimo dos quebra-cabeças e combate brutal.',
    },
    dlc_wl_clear: {
      title: 'Amanhecer do White Day',
      desc: 'Completa a DLC IV «Labirinto da Noite Branca» na pele do Siko e sobrevive ao labirinto escolar com os 4 Talismãs.',
    },
    dlc_wl_diary_complete: {
      title: 'Todas as Memórias da Milita',
      desc: 'Recolhe as 4 páginas rasgadas do Diário da Milita escondidas pelo labirinto antes do ritual final.',
    },
    dlc_wl_all_secrets: {
      title: 'Pintor dos Corredores Ocultos',
      desc: 'Descobre todas as 3 áreas secretas do labirinto: Atelier Oculto, Galeria dos Espelhos e Cofre das Caldeiras.',
    },
    dlc_wl_white_gift: {
      title: 'Promessa do White Day',
      desc: 'Entrega o Presente do White Day e o Diário completo à Milita ao sair juntos para o amanhecer.',
    },
    dlc_wl_hard: {
      title: 'Sobrevivente do Zelador Possuído',
      desc: 'Conclui «Labirinto da Noite Branca» na dificuldade Difícil escapando ao Zelador Possuído mais rápido.',
    },
    dlc_wl_nightmare: {
      title: 'Mestre da Noite Branca',
      desc: 'Conclui «Labirinto da Noite Branca» na dificuldade Pesadelo sem cair diante da caçada implacável.',
    },
  },
};

const ptBR: AchievementTextBundle = {
  ...ptPT,
  menuButton: 'Conquistas & Certificado',
  modalSubtitle: 'Complete a história e todas as descobertas secretas (100%) para ganhar o Certificado de Melhor Jogador.',
  lockedLabel: 'Por descobrir',
  toast100Desc: 'Você completou toda a história e todas as descobertas secretas. Já pode ver e baixar o seu Certificado de Melhor Jogador.',
  certLockedDesc: 'Para desbloquear o Certificado Oficial de Melhor Jogador você precisa atingir 100%: concluir toda a história (incluindo os 5 finais) e encontrar todas as descobertas secretas, incluindo a mais difícil — o Livro Especial.',
  certDownloadPng: 'Baixar Certificado (PNG)',
  certDownloadedToast: 'Certificado salvo como imagem PNG.',
  items: {
    ...ptPT.items,
    secret_easy_mystery: {
      title: 'Segredo da Biblioteca (?)',
      desc: 'No modo Fácil, entre e saia da Biblioteca 3 vezes para fazer aparecer o Livro Especial e pegar o Smartphone com os códigos para usar até o Pesadelo da história principal.',
    },
    dlc_ls_pistol: {
      title: 'Bala de Sal Consagrado',
      desc: 'Encontre a Pistola Infinita em um vaso sanitário aleatório no banheiro do 2.º Andar (Pesadelo) e paralise a Loira do Banheiro por 30 segundos.',
    },
    dlc_ls_trap_escape: {
      title: 'Reflexos nos Estilhaços',
      desc: 'Caia em uma armadilha da Loira do Banheiro no modo Pesadelo e escape rápido antes que ela alcance você.',
    },
    dlc_rc_diary_survivor: {
      title: 'Memórias Escritas a Sangue',
      desc: 'Morra pelo menos uma vez na caçada da Pessoa de Vermelho, anote no Diário Vermelho e leia tudo ao amanhecer para recuperar a memória.',
    },
    dlc_rc_no_death: {
      title: 'Uma Só Meia-Noite',
      desc: 'Complete «A Maldição de Vermelho» sem morrer nenhuma vez, escapando da Pessoa de Vermelho na primeira tentativa.',
    },
    dlc_rc_hard: {
      title: 'Sobrevivente das 00:00',
      desc: 'Conclua «A Maldição de Vermelho» na dificuldade Difícil enfrentando a caçada implacável da Pessoa de Vermelho.',
    },
    dlc_rc_nightmare: {
      title: 'Soberano da Maldição de Vermelho',
      desc: 'Vença «A Maldição de Vermelho» na dificuldade Pesadelo e derrote o horror absoluto da escola amaldiçoada.',
    },
    dlc_rc_all_secrets: {
      title: 'Arquivista da Meia-Noite',
      desc: 'Descubra todas as 3 câmaras secretas ocultas na escola de «A Maldição de Vermelho».',
    },
    dlc_fg_clear: {
      title: 'Sobrevivente da S. Julião',
      desc: 'Complete a DLC III «Jogo Final» e escape dos jogos mortais à meia-noite na Escola S. Julião.',
    },
    dlc_fg_true_justice: {
      title: 'Zelador Desmascarado',
      desc: 'Fique para trás, desmascare o Zelador da escola, vença-o no duelo 2D e entregue-o à polícia.',
    },
    dlc_fg_everyone_escapes: {
      title: 'Fuga Sem Rosto',
      desc: 'Escape com todos os sobreviventes pelo portão principal, deixando o assassino à solta.',
    },
    dlc_fg_all_11_saved: {
      title: 'Ninguém Fica Para Trás (11/11)',
      desc: 'Salve todos os 10 alunos e o Prof. Henrique nos 5 desafios cronometrados antes de sair.',
    },
    dlc_fg_all_secrets: {
      title: 'Segredos da Escola S. Julião',
      desc: 'Descubra todas as 3 áreas secretas com o Alicate, a Válvula Mestre e o Kit Antídoto.',
    },
    dlc_fg_nightmare: {
      title: 'Mestre do Jogo Mortal',
      desc: 'Vença «Jogo Final» na dificuldade Pesadelo sob o tempo mínimo dos quebra-cabeças e combate brutal.',
    },
    dlc_wl_clear: {
      title: 'Amanhecer do White Day',
      desc: 'Complete a DLC IV «Labirinto da Noite Branca» como Siko e sobreviva ao labirinto escolar com os 4 Talismãs.',
    },
    dlc_wl_diary_complete: {
      title: 'Todas as Memórias da Milita',
      desc: 'Recolha as 4 páginas rasgadas do Diário da Milita escondidas pelo labirinto antes do ritual final.',
    },
    dlc_wl_all_secrets: {
      title: 'Pintor dos Corredores Ocultos',
      desc: 'Descubra todas as 3 áreas secretas do labirinto: Atelier Oculto, Galeria dos Espelhos e Cofre das Caldeiras.',
    },
    dlc_wl_white_gift: {
      title: 'Promessa do White Day',
      desc: 'Entregue o Presente do White Day e o Diário completo para Milita ao saírem juntos ao amanhecer.',
    },
    dlc_wl_hard: {
      title: 'Sobrevivente do Zelador Possuído',
      desc: 'Conclua «Labirinto da Noite Branca» na dificuldade Difícil escapando do Zelador Possuído mais veloz.',
    },
    dlc_wl_nightmare: {
      title: 'Mestre da Noite Branca',
      desc: 'Conclua «Labirinto da Noite Branca» na dificuldade Pesadelo sem sucumbir à caçada implacable.',
    },
  },
};

const es: AchievementTextBundle = {
  menuButton: 'Logros y Certificado',
  pauseButton: 'Logros',
  modalTitle: 'Logros de la Academia',
  modalSubtitle: 'Completa la historia y todos los descubrimientos secretos (100%) para ganar el Certificado de Mejor Jugador.',
  tabAll: 'Todos',
  tabStory: 'Historia',
  tabSecrets: 'Secretos',
  tabDlc: 'DLC',
  tabCertificate: 'Certificado 100%',
  storyCategoryLabel: 'Historia Principal',
  secretCategoryLabel: 'Descubrimiento Secreto',
  dlcCategoryLabel: 'DLC · Lake Street',
  dlc2CategoryLabel: 'DLC II · La Maldición de Rojo',
  dlc3CategoryLabel: 'DLC III · Juego Final',
  dlc4CategoryLabel: 'DLC IV · Laberinto de la Noche Blanca',
  hardestLabel: 'Más Difícil · 0,00001%',
  mysteryBadgeLabel: 'Dificultad Fácil · ?',
  mysteryLockedTitle: '?',
  mysteryLockedDesc: 'Objetivo misterioso exclusivo de la dificultad Fácil (?).',
  unlockedLabel: 'Completado',
  lockedLabel: 'Por descubrir',
  progressSummary: 'Progreso Total',
  endingsLabel: 'Finales',
  passagesLabel: 'Pasadizos',
  specialBookLabel: 'Libro Especial',
  foundYes: 'Descubierto',
  foundNo: 'Oculto',
  toastTitle: 'Logro Desbloqueado',
  toast100Title: '100% Completado — ¡Certificado Obtenido!',
  toast100Desc: 'Completaste toda la historia y todos los secretos. Ya puedes ver y descargar tu Certificado de Mejor Jugador.',
  close: 'Cerrar',
  viewCertificate: 'Ver Certificado 100%',
  certLockedTitle: 'Certificado Bloqueado',
  certLockedDesc: 'Alcanza el 100% completando toda la historia (incluidos los 5 finales) y todos los secretos, incluido el más difícil: el Libro Especial.',
  certRemainingStory: 'Logros de Historia',
  certRemainingSecrets: 'Descubrimientos Secretos',
  certTitle: 'CERTIFICADO DE MEJOR JUGADOR',
  certAcademy: 'Academia San Silvestre · Máximo Honor',
  certSubtitle: 'Distinción Oficial al 100% de Finalización',
  certAwardedTo: 'Otorgado con mérito absoluto a',
  certStatement: 'Por sobrevivir a la Academia San Silvestre, completar todos los capítulos y los 5 finales de la historia, revelar todos los pasadizos ocultos, el código de la fuente y los 5 actos de 1984, y hallar el rarísimo Libro Especial Arcoíris.',
  certVerification: '100% Historia + Todos los Secretos Verificados',
  certIssuedOn: 'Emitido el',
  certBestTime: 'Mejor Tiempo',
  certSignatureTitle: 'Sello de la Academia',
  certSignatureNames: 'Yumo · El Caballero Guardián',
  certDownloadPng: 'Descargar Certificado (PNG)',
  certDownloadedToast: 'Certificado guardado como imagen PNG.',
  items: {
    story_f2_rescue: {
      title: 'Rescate en el 2.º Piso',
      desc: 'Reúne el Pigmento y el Diapasón, rescata a Yumo y sube al 3.º Piso.',
    },
    story_seals_3: {
      title: 'Guardián de los Tres Sellos',
      desc: 'Consigue los Sellos de Bronce, Plata y Oro en una sola partida.',
    },
    story_knight_sword: {
      title: 'La Espada del Caballero',
      desc: 'Recupera la Espada Antigua en la Fuente Especial y entrégasela al Caballero del 4.º Piso.',
    },
    story_past_1984: {
      title: 'Cinco Actos de 1984',
      desc: 'Cruza el espejo del pasado, vive los 5 actos y revela el Pergamino de Purificación.',
    },
    story_altar_purified: {
      title: 'Ritual de la Verdad',
      desc: 'Reúne la Reliquia de la Fundación y las 3 páginas del diario para purificar el Santuario.',
    },
    story_all_endings: {
      title: 'Maestro de Todos los Destinos',
      desc: 'Desbloquea los 5 finales de la historia principal.',
    },
    secret_first: {
      title: 'Primer Mecanismo Oculto',
      desc: 'Descubre tu primer pasadizo secreto en los muros de la escuela.',
    },
    secret_lower_wings: {
      title: 'Secretos de los Pisos 1 a 3',
      desc: 'Descubre los 8 pasadizos secretos desde el Sótano hasta el 3.º Piso.',
    },
    secret_upper_wings: {
      title: 'Secretos de los Pisos 4 a 6',
      desc: 'Descubre los 3 pasadizos secretos de los Pisos 4 al 6.',
    },
    secret_all_11: {
      title: 'Cartógrafo de las Sombras',
      desc: 'Encuentra los 11 pasadizos secretos de la Academia San Silvestre.',
    },
    secret_fountain_chamber: {
      title: 'El Código Secreto 8 · 0 · 6',
      desc: 'Halla la nota escondida en la Enfermería y abre el Altar de la Fuente Especial.',
    },
    secret_not_for_weak: {
      title: 'Esto no es para débiles',
      desc: 'Intenta desbloquear el 2.º Piso en dificultad Fácil en la historia principal y encuentra al fantasma guardián.',
    },
    secret_easy_mystery: {
      title: 'Secreto de la Biblioteca (?)',
      desc: 'En modo Fácil, entra y sal de la Biblioteca 3 veces para hacer aparecer el Libro Especial y conseguir el Smartphone de códigos para usar hasta Pesadilla de la historia principal.',
    },
    secret_rainbow_book: {
      title: 'El Libro Especial Arcoíris',
      desc: 'El hallazgo más difícil del juego: encuentra el rarísimo Libro Arcoíris (0,00001%) en la Biblioteca Antigua.',
    },
    dlc_ls_clear: {
      title: 'Maldición de la Rubia Rota',
      desc: 'Completa la DLC «La Maldición de la Rubia» en Lake Street, rompe el Espejo del piso 20 y libera a Lucy.',
    },
    dlc_ls_hard: {
      title: 'Superviviente de la Emboscada',
      desc: 'Completa «La Maldición de la Rubia» en dificultad Difícil, evadiendo las emboscadas de la Rubia del Baño.',
    },
    dlc_ls_nightmare: {
      title: 'Señor de la Pesadilla de Lake Street',
      desc: 'Supera «La Maldición de la Rubia» en Pesadilla entre trampas, espejos engañosos y cacería implacable.',
    },
    dlc_ls_pistol: {
      title: 'Tiro de Sal Consagrada',
      desc: 'Halla la Pistola Infinita en un inodoro aleatorio del baño del 2.º piso (Pesadilla) y paraliza a la Rubia 30 segundos.',
    },
    dlc_ls_trap_escape: {
      title: 'Reflejos entre Cristales',
      desc: 'Cae en una trampa de la Rubia en modo Pesadilla y libérate rápido antes de que te atrape.',
    },
    dlc_ls_all_secrets: {
      title: 'Explorador de Lake Street',
      desc: 'Descubre los 5 sitios secretos ocultos por los 20 pisos de Lake Street.',
    },
    dlc_rc_clear: {
      title: 'Fin de la Búsqueda del Cuerpo',
      desc: 'Completa la DLC II «La Maldición de Rojo», reúne las 6 partes en el Ataúd de la Capilla y rompe el bucle de medianoche.',
    },
    dlc_rc_diary_survivor: {
      title: 'Memorias Escritas en Rojo',
      desc: 'Muere al menos una vez ante la Persona de Rojo, anótalo en el Diario Rojo y léelo todo al amanecer para recuperar la memoria.',
    },
    dlc_rc_no_death: {
      title: 'Una Sola Medianoche',
      desc: 'Completa «La Maldición de Rojo» sin morir ni una sola vez, burlando a la Persona de Rojo al primer intento.',
    },
    dlc_rc_hard: {
      title: 'Superviviente de las 00:00',
      desc: 'Completa «La Maldición de Rojo» en dificultad Difícil sobreviviendo a la cacería implacable de la Persona de Rojo.',
    },
    dlc_rc_nightmare: {
      title: 'Soberano de la Maldición de Rojo',
      desc: 'Supera «La Maldición de Rojo» en dificultad Pesadilla y vence el horror absoluto de la escuela maldita.',
    },
    dlc_rc_all_secrets: {
      title: 'Archivista de Medianoche',
      desc: 'Descubre las 3 cámaras secretas ocultas en la escuela de «La Maldición de Rojo».',
    },
    dlc_fg_clear: {
      title: 'Superviviente de S. Julião',
      desc: 'Completa la DLC III «Juego Final» y sobrevive a los juegos mortales de medianoche en la Escuela S. Julião.',
    },
    dlc_fg_true_justice: {
      title: 'Conserje Desenmascarado',
      desc: 'Quédate atrás, desenmascara al Conserje de la escuela, véncelo en combate 2D y haz que sea arrestado.',
    },
    dlc_fg_everyone_escapes: {
      title: 'Huida Sin Rostro',
      desc: 'Escapa con todos los supervivientes por la puerta principal dejando al asesino libre.',
    },
    dlc_fg_all_11_saved: {
      title: 'Nadie Queda Atrás (11/11)',
      desc: 'Salva a los 10 alumnos y al Prof. Henrique en las 5 pruebas cronometradas antes de huir.',
    },
    dlc_fg_all_secrets: {
      title: 'Secretos de S. Julião',
      desc: 'Descubre las 3 zonas secretas con las Tenazas, la Válvula Maestra y el Kit Antídoto.',
    },
    dlc_fg_nightmare: {
      title: 'Maestro del Juego Mortal',
      desc: 'Supera «Juego Final» en Pesadilla con tiempo límite mínimo y duelo 2D implacable.',
    },
    dlc_wl_clear: {
      title: 'Alba del White Day',
      desc: 'Completa la DLC IV «Laberinto de la Noche Blanca» como Siko reuniendo los 4 Talismanes.',
    },
    dlc_wl_diary_complete: {
      title: 'Todos los Recuerdos de Milita',
      desc: 'Recoge las 4 páginas arrancadas del Diario de Milita ocultas por el laberinto.',
    },
    dlc_wl_all_secrets: {
      title: 'Pintor de Pasillos Ocultos',
      desc: 'Descubre las 3 zonas secretas del laberinto: Atelier Oculto, Galería de Espejos y Cámara de Calderas.',
    },
    dlc_wl_white_gift: {
      title: 'Promesa de White Day',
      desc: 'Entrega el Regalo de White Day y el Diario completo a Milita escapando juntos al amanecer.',
    },
    dlc_wl_hard: {
      title: 'Superviviente del Conserje Poseído',
      desc: 'Completa «Laberinto de la Noche Blanca» en Difícil evadiendo al Conserje Poseído.',
    },
    dlc_wl_nightmare: {
      title: 'Maestro de la Noche Blanca',
      desc: 'Supera «Laberinto de la Noche Blanca» en Pesadilla frente a la cacería implacable.',
    },
  },
};

const fr: AchievementTextBundle = {
  menuButton: 'Succès & Certificat',
  pauseButton: 'Succès',
  modalTitle: 'Succès de l’Académie',
  modalSubtitle: 'Terminez l’histoire et toutes les découvertes secrètes (100%) pour obtenir le Certificat de Meilleur Joueur.',
  tabAll: 'Tous',
  tabStory: 'Histoire',
  tabSecrets: 'Secrets',
  tabDlc: 'DLC',
  tabCertificate: 'Certificat 100%',
  storyCategoryLabel: 'Histoire Principale',
  secretCategoryLabel: 'Découverte Secrète',
  dlcCategoryLabel: 'DLC · Lake Street',
  dlc2CategoryLabel: 'DLC II · La Malédiction de Rouge',
  dlc3CategoryLabel: 'DLC III · Jeu Final',
  dlc4CategoryLabel: 'DLC IV · Labyrinthe de la Nuit Blanche',
  hardestLabel: 'Plus Difficile · 0,00001%',
  mysteryBadgeLabel: 'Difficulté Facile · ?',
  mysteryLockedTitle: '?',
  mysteryLockedDesc: 'Objectif mystérieux exclusif à la difficulté Facile (?).',
  unlockedLabel: 'Débloqué',
  lockedLabel: 'À découvrir',
  progressSummary: 'Progression Totale',
  endingsLabel: 'Fins',
  passagesLabel: 'Passages',
  specialBookLabel: 'Livre Spécial',
  foundYes: 'Découvert',
  foundNo: 'Caché',
  toastTitle: 'Succès Débloqué',
  toast100Title: '100% Terminé — Certificat Obtenu !',
  toast100Desc: 'Vous avez terminé toute l’histoire et tous les secrets. Votre Certificat de Meilleur Joueur est prêt.',
  close: 'Fermer',
  viewCertificate: 'Voir le Certificat 100%',
  certLockedTitle: 'Certificat Verrouillé',
  certLockedDesc: 'Atteignez 100% en terminant toute l’histoire (les 5 fins incluses) et tous les secrets, y compris le plus difficile : le Livre Spécial.',
  certRemainingStory: 'Succès d’Histoire',
  certRemainingSecrets: 'Découvertes Secrètes',
  certTitle: 'CERTIFICAT DE MEILLEUR JOUEUR',
  certAcademy: 'Académie Saint-Sylvestre · Honneur Suprême',
  certSubtitle: 'Distinction Officielle 100% Complétion',
  certAwardedTo: 'Décerné avec mérite absolu à',
  certStatement: 'Pour avoir survécu à l’Académie Saint-Sylvestre, achevé tous les chapitres et les 5 fins, dévoilé tous les passages secrets, le code de la fontaine et les 5 actes de 1984, et découvert le rarissime Livre Spécial Arc-en-Ciel.',
  certVerification: '100% Histoire + Toutes les Découvertes Secrètes Vérifiées',
  certIssuedOn: 'Délivré le',
  certBestTime: 'Meilleur Temps',
  certSignatureTitle: 'Sceau de l’Académie',
  certSignatureNames: 'Yumo · Le Chevalier Gardien',
  certDownloadPng: 'Télécharger le Certificat (PNG)',
  certDownloadedToast: 'Certificat enregistré en image PNG.',
  items: {
    story_f2_rescue: {
      title: 'Sauvetage au 2e Étage',
      desc: 'Réunissez le Pigment et le Diapason, sauvez Yumo et montez au 3e étage.',
    },
    story_seals_3: {
      title: 'Gardien des Trois Sceaux',
      desc: 'Rassemblez les Sceaux de Bronze, d’Argent et d’Or en une partie.',
    },
    story_knight_sword: {
      title: 'La Lame du Chevalier',
      desc: 'Récupérez l’Épée Antique à la Fontaine Spéciale et remettez-la au Chevalier du 4e étage.',
    },
    story_past_1984: {
      title: 'Cinq Actes de 1984',
      desc: 'Traversez le miroir du passé, revivez les 5 actes et révélez le Parchemin de Purification.',
    },
    story_altar_purified: {
      title: 'Rituel de Vérité',
      desc: 'Rassemblez la Relique de Fondation et les 3 pages de journal pour purifier le Sanctuaire.',
    },
    story_all_endings: {
      title: 'Maître de Tous les Destins',
      desc: 'Débloquez les 5 fins de l’histoire principale.',
    },
    secret_first: {
      title: 'Premier Mécanisme Caché',
      desc: 'Découvrez votre premier passage secret dans les murs de l’école.',
    },
    secret_lower_wings: {
      title: 'Secrets des Étages 1 à 3',
      desc: 'Découvrez les 8 passages secrets du Sous-sol au 3e étage.',
    },
    secret_upper_wings: {
      title: 'Secrets des Étages 4 à 6',
      desc: 'Découvrez les 3 passages secrets des 4e au 6e étages.',
    },
    secret_all_11: {
      title: 'Cartographe des Ombres',
      desc: 'Trouvez tous les 11 passages secrets de l’Académie.',
    },
    secret_fountain_chamber: {
      title: 'Le Code Secret 8 · 0 · 6',
      desc: 'Trouvez la note cachée à l’Infirmerie et ouvrez l’Autel de la Fontaine Spéciale.',
    },
    secret_not_for_weak: {
      title: 'Ce n’est pas pour les faibles',
      desc: 'Tentez de débloquer le 2e Étage en mode Facile dans l’histoire principale et affrontez le fantôme gardien.',
    },
    secret_easy_mystery: {
      title: 'Secret de la Bibliothèque (?)',
      desc: 'En mode Facile, entrez et sortez 3 fois de la Bibliothèque pour faire apparaître le Livre Spécial et obtenir le Smartphone de codes jusqu’en Cauchemar de l’histoire principale.',
    },
    secret_rainbow_book: {
      title: 'Le Livre Spécial Arc-en-Ciel',
      desc: 'La découverte la plus difficile : trouvez le rarissime Livre Arc-en-Ciel (0,00001%) dans la Bibliothèque Ancienne.',
    },
    dlc_ls_clear: {
      title: 'Malédiction Brisée',
      desc: 'Terminez le DLC « La Malédiction de la Blonde » à Lake Street, brisez le Miroir du 20e étage et libérez Lucy.',
    },
    dlc_ls_hard: {
      title: 'Survivant de l’Embuscade',
      desc: 'Terminez « La Malédiction de la Blonde » en mode Difficile face aux embuscades de la Blonde des Toilettes.',
    },
    dlc_ls_nightmare: {
      title: 'Maître du Cauchemar de Lake Street',
      desc: 'Terminez « La Malédiction de la Blonde » en mode Cauchemar malgré les pièges et miroirs trompeurs.',
    },
    dlc_ls_pistol: {
      title: 'Tir de Sel Consacré',
      desc: 'Trouvez le Pistolet Infini dans des toilettes aléatoires du 2e étage (Cauchemar) et paralysez la Blonde pendant 30 s.',
    },
    dlc_ls_trap_escape: {
      title: 'Réflexes de Survie',
      desc: 'Tombez dans un piège de la Blonde en mode Cauchemar et libérez-vous vite avant qu’elle ne vous attrape.',
    },
    dlc_ls_all_secrets: {
      title: 'Explorateur de Lake Street',
      desc: 'Découvrez les 5 passages secrets cachés dans les 20 étages de Lake Street.',
    },
    dlc_rc_clear: {
      title: 'Fin de la Quête du Corps',
      desc: 'Terminez le DLC II « La Malédiction de Rouge », placez les 6 parties dans le Cercueil de la Chapelle et brisez la boucle de minuit.',
    },
    dlc_rc_diary_survivor: {
      title: 'Souvenirs Écrits en Rouge',
      desc: 'Mourez au moins une fois face à la Personne en Rouge, notez-le dans le Journal Rouge et relisez tout à l’aube pour retrouver la mémoire.',
    },
    dlc_rc_no_death: {
      title: 'Une Seule Minuit',
      desc: 'Terminez « La Malédiction de Rouge » sans mourir une seule fois dès la première nuit.',
    },
    dlc_rc_hard: {
      title: 'Survivant de 00:00',
      desc: 'Terminez « La Malédiction de Rouge » en mode Difficile face à la traque implacable de la Personne en Rouge.',
    },
    dlc_rc_nightmare: {
      title: 'Maître de la Malédiction de Rouge',
      desc: 'Terminez « La Malédiction de Rouge » en mode Cauchemar et triomphez de la terreur absolue de l’école maudite.',
    },
    dlc_rc_all_secrets: {
      title: 'Archiviste de Minuit',
      desc: 'Découvrez les 3 salles secrètes cachées dans l’école de « La Malédiction de Rouge ».',
    },
    dlc_fg_clear: {
      title: 'Survivant de S. Julião',
      desc: 'Terminez le DLC III « Jeu Final » et survivez aux épreuves mortelles de minuit à l’école S. Julião.',
    },
    dlc_fg_true_justice: {
      title: 'Concierge Démasqué',
      desc: 'Restez derrière, démasquez le Concierge, battez-le en duel 2D et livrez-le à la police.',
    },
    dlc_fg_everyone_escapes: {
      title: 'Fuite Sans Visage',
      desc: 'Fuyez avec tous les otages par le portail principal tout en laissant le tueur en liberté.',
    },
    dlc_fg_all_11_saved: {
      title: 'Personne N’est Oublié (11/11)',
      desc: 'Sauvez les 10 élèves et le Prof. Henrique dans les 5 épreuves chronométrées.',
    },
    dlc_fg_all_secrets: {
      title: 'Secrets de S. Julião',
      desc: 'Découvrez les 3 zones secrètes contenant la Pince, la Valve Maîtresse et le Kit Antidote.',
    },
    dlc_fg_nightmare: {
      title: 'Maître du Jeu Mortel',
      desc: 'Terminez « Jeu Final » en mode Cauchemar avec un chrono serré et un combat impitoyable.',
    },
    dlc_wl_clear: {
      title: 'Aube du White Day',
      desc: 'Terminez le DLC IV « Labyrinthe de la Nuit Blanche » dans la peau de Siko avec les 4 Talismans.',
    },
    dlc_wl_diary_complete: {
      title: 'Tous les Souvenirs de Milita',
      desc: 'Rassemblez les 4 pages déchirées du Journal de Milita cachées dans le labyrinthe.',
    },
    dlc_wl_all_secrets: {
      title: 'Peintre des Couloirs Cachés',
      desc: 'Découvrez les 3 zones secrètes : Atelier Secret, Galerie des Miroirs et Coffre des Chaudières.',
    },
    dlc_wl_white_gift: {
      title: 'Promesse du White Day',
      desc: 'Offrez le Cadeau de White Day et le Journal complet à Milita en sortant ensemble à l’aube.',
    },
    dlc_wl_hard: {
      title: 'Survivant du Concierge Possédé',
      desc: 'Terminez « Labyrinthe de la Nuit Blanche » en Difficile en échappant au Concierge Possédé.',
    },
    dlc_wl_nightmare: {
      title: 'Maître de la Nuit Blanche',
      desc: 'Terminez « Labyrinthe de la Nuit Blanche » en Cauchemar face à la traque impitoyable.',
    },
  },
};

const en: AchievementTextBundle = {
  menuButton: 'Achievements & Certificate',
  pauseButton: 'Achievements',
  modalTitle: 'Academy Achievements',
  modalSubtitle: 'Complete the full story and every secret discovery (100%) to earn the Best Player Certificate.',
  tabAll: 'All',
  tabStory: 'Story',
  tabSecrets: 'Secret Discoveries',
  tabDlc: 'DLC',
  tabCertificate: '100% Certificate',
  storyCategoryLabel: 'Main Story',
  secretCategoryLabel: 'Secret Discovery',
  dlcCategoryLabel: 'DLC · Lake Street',
  dlc2CategoryLabel: 'DLC II · The Red Curse',
  dlc3CategoryLabel: 'DLC III · Final Game',
  dlc4CategoryLabel: 'DLC IV · White Night Labyrinth',
  hardestLabel: 'Hardest · 0.00001%',
  mysteryBadgeLabel: 'Easy Difficulty · ?',
  mysteryLockedTitle: '?',
  mysteryLockedDesc: 'Mysterious objective exclusive to Easy difficulty (?).',
  unlockedLabel: 'Unlocked',
  lockedLabel: 'Locked',
  progressSummary: 'Total Completion',
  endingsLabel: 'Endings',
  passagesLabel: 'Passages',
  specialBookLabel: 'Special Book',
  foundYes: 'Discovered',
  foundNo: 'Hidden',
  toastTitle: 'Achievement Unlocked',
  toast100Title: '100% Complete — Certificate Earned!',
  toast100Desc: 'You completed the entire story and every secret discovery. Your Best Player Certificate is ready to view and download.',
  close: 'Close',
  viewCertificate: 'View 100% Certificate',
  certLockedTitle: 'Certificate Locked',
  certLockedDesc: 'Reach 100% by finishing all story milestones (including all 5 endings) and all secret discoveries, including the hardest one — the Special Book.',
  certRemainingStory: 'Story Achievements',
  certRemainingSecrets: 'Secret Discoveries',
  certTitle: 'BEST PLAYER CERTIFICATE',
  certAcademy: 'Saint Sylvester Academy · Highest Honor',
  certSubtitle: 'Official 100% Completion Distinction',
  certAwardedTo: 'Proudly awarded with supreme distinction to',
  certStatement: 'For surviving the haunted halls of Saint Sylvester Academy, completing all story chapters and all 5 endings, uncovering every hidden passage, the fountain code and the 5 acts of 1984, and finding the ultra-rare Rainbow Special Book.',
  certVerification: '100% Story + All Secret Discoveries Verified',
  certIssuedOn: 'Issued On',
  certBestTime: 'Best Clear Time',
  certSignatureTitle: 'Academy Seal',
  certSignatureNames: 'Yumo · The Guardian Knight',
  certDownloadPng: 'Download Certificate (PNG)',
  certDownloadedToast: 'Certificate saved as PNG image.',
  items: {
    story_f2_rescue: {
      title: '2nd Floor Rescue',
      desc: 'Gather the Crimson Pigment and Tuning Fork, rescue Yumo, and reach Floor 3.',
    },
    story_seals_3: {
      title: 'Keeper of Three Seals',
      desc: 'Collect the Bronze, Silver, and Gold Seals in a single run.',
    },
    story_knight_sword: {
      title: 'The Knight’s Blade',
      desc: 'Recover the Ancient Sword from the Special Fountain and deliver it to the 4th Floor Knight.',
    },
    story_past_1984: {
      title: 'Five Acts of 1984',
      desc: 'Step through the mirror into 1984, witness all 5 acts, and reveal the Purification Scroll.',
    },
    story_altar_purified: {
      title: 'Ritual of Truth',
      desc: 'Combine the Foundation Relic and all 3 diary pages to purify the Sanctuary Altar.',
    },
    story_all_endings: {
      title: 'Master of Every Fate',
      desc: 'Unlock all 5 story endings.',
    },
    secret_first: {
      title: 'First Hidden Mechanism',
      desc: 'Uncover your first secret passage hidden within the school walls.',
    },
    secret_lower_wings: {
      title: 'Secrets of Floors 1–3',
      desc: 'Discover all 8 secret passages from the Basement through Floor 3.',
    },
    secret_upper_wings: {
      title: 'Secrets of Floors 4–6',
      desc: 'Discover all 3 secret passages across Floors 4 through 6.',
    },
    secret_all_11: {
      title: 'Cartographer of Shadows',
      desc: 'Find all 11 secret passages across Saint Sylvester Academy.',
    },
    secret_fountain_chamber: {
      title: 'The Hidden Code 8 · 0 · 6',
      desc: 'Find the hidden note inside the Infirmary and unlock the Special Fountain Altar.',
    },
    secret_not_for_weak: {
      title: 'This Is Not for the Weak',
      desc: 'Attempt to unlock Floor 2 on Easy difficulty in the main story and meet the blocking guardian ghost.',
    },
    secret_easy_mystery: {
      title: 'Library Mystery (?)',
      desc: 'On Easy mode, enter and leave the Library 3 times to make the Special Book appear and automatically get the Cheat Smartphone for difficulties up to Main Story Nightmare.',
    },
    secret_rainbow_book: {
      title: 'The Special Rainbow Book',
      desc: 'The hardest secret in the game: discover the ultra-rare Rainbow Book (0.00001%) in the Old Library.',
    },
    dlc_ls_clear: {
      title: 'Curse of the Blonde Broken',
      desc: 'Complete “The Curse of the Blonde Ghost” DLC at Lake Street, shatter the 20th floor Mirror, and free Lucy.',
    },
    dlc_ls_hard: {
      title: 'Ambush Survivor',
      desc: 'Clear “The Curse of the Blonde Ghost” on Hard difficulty, outsmarting her surprise ambushes.',
    },
    dlc_ls_nightmare: {
      title: 'Lake Street Nightmare Master',
      desc: 'Clear “The Curse of the Blonde Ghost” on Nightmare difficulty amidst traps, trick mirrors, and relentless pursuit.',
    },
    dlc_ls_pistol: {
      title: 'Silver-Salt Shot',
      desc: 'Find the Infinite Pistol in a randomized toilet on Floor 2 Bathroom (Nightmare) and stun the Blonde Ghost for 30s.',
    },
    dlc_ls_trap_escape: {
      title: 'Glass-Shard Reflexes',
      desc: 'Step into a Nightmare snare trap and break free swiftly before the Blonde Ghost reaches you.',
    },
    dlc_ls_all_secrets: {
      title: 'Lake Street Explorer',
      desc: 'Uncover all 5 secret rooms hidden across Lake Street’s 20 floors.',
    },
    dlc_rc_clear: {
      title: 'End of the Body Search',
      desc: 'Complete DLC II “The Red Curse”, return all 6 body parts to the Chapel Coffin, and break the midnight loop.',
    },
    dlc_rc_diary_survivor: {
      title: 'Memories Written in Crimson',
      desc: 'Die at least once to the Red Person, record clues in the Red Diary, and read it at dawn to restore your lost memories.',
    },
    dlc_rc_no_death: {
      title: 'A Single Midnight',
      desc: 'Clear “The Red Curse” without a single death, outlasting the Red Person on your very first loop.',
    },
    dlc_rc_hard: {
      title: 'Midnight Survivor',
      desc: 'Clear “The Red Curse” on Hard difficulty against the relentless hunt of the Red Person.',
    },
    dlc_rc_nightmare: {
      title: 'Sovereign of the Red Curse',
      desc: 'Clear “The Red Curse” on Nightmare difficulty and conquer the ultimate terror of the cursed school.',
    },
    dlc_rc_all_secrets: {
      title: 'Midnight Archivist',
      desc: 'Discover all 3 secret chambers hidden inside the school of “The Red Curse”.',
    },
    dlc_fg_clear: {
      title: 'S. Julião Survivor',
      desc: 'Complete DLC III “Final Game” and survive the midnight death traps inside Escola S. Julião.',
    },
    dlc_fg_true_justice: {
      title: 'Janitor Unmasked',
      desc: 'Stay behind, unmask the School Janitor, defeat him in the 2D duel, and get him arrested.',
    },
    dlc_fg_everyone_escapes: {
      title: 'Faceless Escape',
      desc: 'Flee through the front gate with all hostages alive, leaving the killer unpunished.',
    },
    dlc_fg_all_11_saved: {
      title: 'No One Left Behind (11/11)',
      desc: 'Rescue all 10 students and Prof. Henrique across all 5 timed trials before escaping.',
    },
    dlc_fg_all_secrets: {
      title: 'Secrets of S. Julião',
      desc: 'Uncover all 3 secret rooms holding the Wire Cutters, Master Valve, and Antidote Kit.',
    },
    dlc_fg_nightmare: {
      title: 'Master of the Final Game',
      desc: 'Clear “Final Game” on Nightmare difficulty against razor-thin timers and a ruthless boss duel.',
    },
    dlc_wl_clear: {
      title: 'Dawn of White Day',
      desc: 'Complete DLC IV “Labyrinth of the White Night” as Siko and break the labyrinth with all 4 Talismans.',
    },
    dlc_wl_diary_complete: {
      title: 'All of Milita’s Memories',
      desc: 'Collect all 4 torn pages of Milita’s Diary hidden across the school labyrinth.',
    },
    dlc_wl_all_secrets: {
      title: 'Painter of Hidden Halls',
      desc: 'Discover all 3 secret rooms: Hidden Atelier, Mirror Gallery, and Boiler Vault.',
    },
    dlc_wl_white_gift: {
      title: 'White Day Promise',
      desc: 'Deliver both the White Day Gift and Milita’s restored Diary while escaping together at dawn.',
    },
    dlc_wl_hard: {
      title: 'Possessed Janitor Survivor',
      desc: 'Clear “Labyrinth of the White Night” on Hard difficulty while evading the faster Possessed Janitor.',
    },
    dlc_wl_nightmare: {
      title: 'Master of the White Night',
      desc: 'Clear “Labyrinth of the White Night” on Nightmare difficulty against relentless midnight pursuit.',
    },
  },
};

const it: AchievementTextBundle = {
  menuButton: 'Obiettivi e Certificato',
  pauseButton: 'Obiettivi',
  modalTitle: 'Obiettivi dell’Accademia',
  modalSubtitle: 'Completa la storia e tutte le scoperte segrete (100%) per ottenere il Certificato di Miglior Giocatore.',
  tabAll: 'Tutti',
  tabStory: 'Storia',
  tabSecrets: 'Scoperte Segrete',
  tabDlc: 'DLC',
  tabCertificate: 'Certificato 100%',
  storyCategoryLabel: 'Storia Principale',
  secretCategoryLabel: 'Scoperta Segreta',
  dlcCategoryLabel: 'DLC · Lake Street',
  dlc2CategoryLabel: 'DLC II · La Maledizione del Rosso',
  dlc3CategoryLabel: 'DLC III · Gioco Finale',
  dlc4CategoryLabel: 'DLC IV · Labirinto della Notte Bianca',
  hardestLabel: 'Più Difficile · 0,00001%',
  mysteryBadgeLabel: 'Difficoltà Facile · ?',
  mysteryLockedTitle: '?',
  mysteryLockedDesc: 'Obiettivo misterioso esclusivo della difficoltà Facile (?).',
  unlockedLabel: 'Completato',
  lockedLabel: 'Da scoprire',
  progressSummary: 'Progresso Totale',
  endingsLabel: 'Finali',
  passagesLabel: 'Passaggi',
  specialBookLabel: 'Libro Speciale',
  foundYes: 'Scoperto',
  foundNo: 'Nascosto',
  toastTitle: 'Obiettivo Sbloccato',
  toast100Title: '100% Completato — Certificato Ottenuto!',
  toast100Desc: 'Hai completato tutta la storia e tutte le scoperte segrete. Il tuo Certificato di Miglior Giocatore è pronto.',
  close: 'Chiudi',
  viewCertificate: 'Vedi Certificato 100%',
  certLockedTitle: 'Certificato Bloccato',
  certLockedDesc: 'Raggiungi il 100% completando tutta la storia (tutti i 5 finali inclusi) e tutte le scoperte segrete, inclusa la più difficile: il Libro Speciale.',
  certRemainingStory: 'Obiettivi Storia',
  certRemainingSecrets: 'Scoperte Segrete',
  certTitle: 'CERTIFICATO DI MIGLIOR GIOCATORE',
  certAcademy: 'Accademia San Silvestro · Massimo Onore',
  certSubtitle: 'Riconoscimento Ufficiale 100% Completamento',
  certAwardedTo: 'Conferito con merito assoluto a',
  certStatement: 'Per essere sopravvissuto all’Accademia San Silvestro, aver completato ogni capitolo e tutti i 5 finali, scoperto ogni passaggio segreto, il codice della fontana e i 5 atti del 1984, e trovato il rarissimo Libro Speciale Arcobaleno.',
  certVerification: '100% Storia + Tutte le Scoperte Segrete Verificate',
  certIssuedOn: 'Rilasciato il',
  certBestTime: 'Miglior Tempo',
  certSignatureTitle: 'Sigillo dell’Accademia',
  certSignatureNames: 'Yumo · Il Cavaliere Guardiano',
  certDownloadPng: 'Scarica Certificato (PNG)',
  certDownloadedToast: 'Certificato salvato come immagine PNG.',
  items: {
    story_f2_rescue: {
      title: 'Salvataggio al 2° Piano',
      desc: 'Raccogli il Pigmento e il Diapason, salva Yumo e sali al 3° Piano.',
    },
    story_seals_3: {
      title: 'Custode dei Tre Sigilli',
      desc: 'Ottieni i Sigilli di Bronzo, Argento e Oro in un’unica partita.',
    },
    story_knight_sword: {
      title: 'La Spada del Cavaliere',
      desc: 'Recupera la Spada Antica dalla Fontana Speciale e consegnala al Cavaliere del 4° Piano.',
    },
    story_past_1984: {
      title: 'Cinque Atti del 1984',
      desc: 'Attraversa lo specchio del passato, rivivi i 5 atti e svela la Pergamena della Purificazione.',
    },
    story_altar_purified: {
      title: 'Rituale della Verità',
      desc: 'Unisci la Reliquia della Fondazione e le 3 pagine del diario per purificare il Santuario.',
    },
    story_all_endings: {
      title: 'Maestro di Ogni Destino',
      desc: 'Sblocca tutti i 5 finali della storia principale.',
    },
    secret_first: {
      title: 'Primo Meccanismo Segreto',
      desc: 'Scopri il tuo primo passaggio segreto nascosto nelle pareti della scuola.',
    },
    secret_lower_wings: {
      title: 'Segreti dei Piani 1–3',
      desc: 'Scopri tutti gli 8 passaggi segreti dai Sotterranei al 3° Piano.',
    },
    secret_upper_wings: {
      title: 'Segreti dei Piani 4–6',
      desc: 'Scopri tutti i 3 passaggi segreti dal 4° al 6° Piano.',
    },
    secret_all_11: {
      title: 'Cartografo delle Ombre',
      desc: 'Trova tutti gli 11 passaggi segreti dell’Accademia.',
    },
    secret_fountain_chamber: {
      title: 'Il Codice Segreto 8 · 0 · 6',
      desc: 'Trova il biglietto nascosto in Infermeria e apri l’Altare della Fontana Speciale.',
    },
    secret_not_for_weak: {
      title: 'Questo non è per i deboli',
      desc: 'Prova a sbloccare il 2° Piano in difficoltà Facile nella storia principale e incontra il fantasma guardiano.',
    },
    secret_easy_mystery: {
      title: 'Segreto della Biblioteca (?)',
      desc: 'In modalità Facile, entra ed esci dalla Biblioteca 3 volte per far apparire il Libro Speciale e ottenere automaticamente lo Smartphone dei codici fino a Incubo della storia principale.',
    },
    secret_rainbow_book: {
      title: 'Il Libro Speciale Arcobaleno',
      desc: 'La scoperta più difficile del gioco: trova il rarissimo Libro Arcobaleno (0,00001%) nella Biblioteca Antica.',
    },
    dlc_ls_clear: {
      title: 'Maledizione Spezzata',
      desc: 'Completa il DLC «La Maledizione della Bionda» a Lake Street, rompi lo Specchio al 20° piano e libera Lucy.',
    },
    dlc_ls_hard: {
      title: 'Sopravvissuto all’Agguato',
      desc: 'Completa «La Maledizione della Bionda» in modalità Difficile, eludendo gli agguati della Bionda.',
    },
    dlc_ls_nightmare: {
      title: 'Signore dell’Incubo di Lake Street',
      desc: 'Completa «La Maledizione della Bionda» in modalità Incubo tra trappole e specchi ingannevoli.',
    },
    dlc_ls_pistol: {
      title: 'Colpo di Sale Consacrato',
      desc: 'Trova la Pistola Infinita in un WC casuale al 2° piano (Incubo) e paralizza la Bionda per 30 secondi.',
    },
    dlc_ls_trap_escape: {
      title: 'Riflessi sui Frammenti',
      desc: 'Cadi in una trappola in modalità Incubo e liberati rapidamente prima che la Bionda ti prenda.',
    },
    dlc_ls_all_secrets: {
      title: 'Esploratore di Lake Street',
      desc: 'Scopri tutti i 5 luoghi segreti nascosti nei 20 piani di Lake Street.',
    },
    dlc_rc_clear: {
      title: 'Fine della Ricerca del Corpo',
      desc: 'Completa il DLC II «La Maledizione del Rosso», riunisci le 6 parti nella Bara della Cappella e spezza il ciclo di mezzanotte.',
    },
    dlc_rc_diary_survivor: {
      title: 'Memorie Scritte in Rosso',
      desc: 'Muori almeno una volta contro la Persona in Rosso, annotalo nel Diario Rosso e rileggi tutto all’alba per ritrovare i ricordi.',
    },
    dlc_rc_no_death: {
      title: 'Una Sola Mezzanotte',
      desc: 'Completa «La Maledizione del Rosso» senza mai morire, sfuggendo alla Persona in Rosso al primo ciclo.',
    },
    dlc_rc_hard: {
      title: 'Sopravvissuto delle 00:00',
      desc: 'Completa «La Maledizione del Rosso» in modalità Difficile resistendo alla caccia spietata della Persona in Rosso.',
    },
    dlc_rc_nightmare: {
      title: 'Signore della Maledizione del Rosso',
      desc: 'Completa «La Maledizione del Rosso» in modalità Incubo e vinci il terrore assoluto della scuola maledetta.',
    },
    dlc_rc_all_secrets: {
      title: 'Archivista di Mezzanotte',
      desc: 'Scopri tutte e 3 le camere segrete nascoste nella scuola di «La Maledizione del Rosso».',
    },
    dlc_fg_clear: {
      title: 'Sopravvissuto di S. Julião',
      desc: 'Completa il DLC III «Gioco Finale» e supera le prove mortali di mezzanotte a S. Julião.',
    },
    dlc_fg_true_justice: {
      title: 'Bidello Smascherato',
      desc: 'Resta indietro, smaschera il Bidello, battilo nel duello 2D e consegnalo alla polizia.',
    },
    dlc_fg_everyone_escapes: {
      title: 'Fuga Senza Volto',
      desc: 'Fuggi dal cancello con tutti gli ostaggi lasciando però l’assassino impunito.',
    },
    dlc_fg_all_11_saved: {
      title: 'Nessuno Resti Indietro (11/11)',
      desc: 'Salva tutti i 10 studenti e il Prof. Henrique nelle 5 prove a tempo prima di uscire.',
    },
    dlc_fg_all_secrets: {
      title: 'Segreti di S. Julião',
      desc: 'Scopri tutte e 3 le aree segrete con Tronchesi, Valvola Maestra e Kit Antidoto.',
    },
    dlc_fg_nightmare: {
      title: 'Maestro del Gioco Mortale',
      desc: 'Supera «Gioco Finale» in modalità Incubo tra timer ridotti e duello finale brutale.',
    },
    dlc_wl_clear: {
      title: 'Alba del White Day',
      desc: 'Completa il DLC IV «Labirinto della Notte Bianca» nei panni di Siko con i 4 Talismani.',
    },
    dlc_wl_diary_complete: {
      title: 'Tutti i Ricordi di Milita',
      desc: 'Raccogli tutte e 4 le pagine strappate del Diario di Milita nascoste nel labirinto.',
    },
    dlc_wl_all_secrets: {
      title: 'Pittore dei Corridoi Segreti',
      desc: 'Scopri tutte e 3 le aree segrete: Atelier Nascosto, Galleria degli Specchi e Camera delle Caldaie.',
    },
    dlc_wl_white_gift: {
      title: 'Promessa del White Day',
      desc: 'Consegna il Regalo del White Day e il Diario completo a Milita fuggendo insieme all’alba.',
    },
    dlc_wl_hard: {
      title: 'Sopravvissuto al Bidello Posseduto',
      desc: 'Completa «Labirinto della Notte Bianca» in Difficile sfuggendo al Bidello Posseduto.',
    },
    dlc_wl_nightmare: {
      title: 'Signore della Notte Bianca',
      desc: 'Supera «Labirinto della Notte Bianca» in Incubo affrontando la caccia implacabile.',
    },
  },
};

const zhCN: AchievementTextBundle = {
  menuButton: '成就与证书',
  pauseButton: '成就',
  modalTitle: '学院成就系统',
  modalSubtitle: '完成全部剧情与所有秘密探索（达成100%）即可获得最佳玩家证书。',
  tabAll: '全部',
  tabStory: '主线剧情',
  tabSecrets: '秘密探索',
  tabDlc: 'DLC',
  tabCertificate: '100% 证书',
  storyCategoryLabel: '主线剧情',
  secretCategoryLabel: '秘密探索',
  dlcCategoryLabel: 'DLC · 湖街中学',
  dlc2CategoryLabel: 'DLC II · 红色诅咒',
  dlc3CategoryLabel: 'DLC III · 终局游戏',
  dlc4CategoryLabel: 'DLC IV · 白夜迷宫',
  hardestLabel: '最高难度 · 0.00001%',
  mysteryBadgeLabel: '简单难度 · ?',
  mysteryLockedTitle: '?',
  mysteryLockedDesc: '简单难度专属神秘目标（?）。',
  unlockedLabel: '已达成',
  lockedLabel: '未解锁',
  progressSummary: '总完成度',
  endingsLabel: '结局',
  passagesLabel: '密道',
  specialBookLabel: '特别之书',
  foundYes: '已发现',
  foundNo: '未发现',
  toastTitle: '成就已解锁',
  toast100Title: '100% 达成 — 最佳玩家证书已解锁！',
  toast100Desc: '你已完成全部剧情与所有秘密探索，现在可以查看并下载最佳玩家证书。',
  close: '关闭',
  viewCertificate: '查看 100% 证书',
  certLockedTitle: '证书尚未解锁',
  certLockedDesc: '达成 100% 完成度（包含全部 5 个结局以及包括最难的特别之书在内的所有秘密探索）即可解锁最佳玩家证书。',
  certRemainingStory: '剧情成就',
  certRemainingSecrets: '秘密探索',
  certTitle: '最佳玩家荣誉证书',
  certAcademy: '圣西尔维斯特学院 · 最高荣誉',
  certSubtitle: '100% 全收集官方认证',
  certAwardedTo: '谨此授予至高荣誉予',
  certStatement: '表彰其成功逃离圣西尔维斯特学院，完成全部主线篇章与5个结局，揭开所有隐藏密道、喷泉密码与1984年五幕往事，并寻获极其稀有的彩虹特别之书。',
  certVerification: '100% 主线剧情 + 全部秘密探索已验证',
  certIssuedOn: '颁发日期',
  certBestTime: '最佳通关时间',
  certSignatureTitle: '学院印章',
  certSignatureNames: 'Yumo · 守护骑士',
  certDownloadPng: '下载证书 (PNG)',
  certDownloadedToast: '证书已保存为 PNG 图片。',
  items: {
    story_f2_rescue: {
      title: '二楼救援',
      desc: '集齐颜料与音叉，救出 Yumo 并前往三楼。',
    },
    story_seals_3: {
      title: '三枚封印守护者',
      desc: '在单局内集齐青铜、白银与黄金封印。',
    },
    story_knight_sword: {
      title: '骑士之刃',
      desc: '在三楼特殊喷泉寻回古剑，并交还给四楼图书馆的骑士。',
    },
    story_past_1984: {
      title: '1984 五幕往事',
      desc: '穿过往昔之镜见证五幕真相，并觉醒净化线索卷轴。',
    },
    story_altar_purified: {
      title: '真理净化仪式',
      desc: '集齐建校圣物与三页日记，净化秘密圣坛。',
    },
    story_all_endings: {
      title: '命运全通者',
      desc: '解锁全部 5 个主线结局。',
    },
    secret_first: {
      title: '初探暗门',
      desc: '发现校园墙壁中的第一条秘密通道。',
    },
    secret_lower_wings: {
      title: '一至三楼秘境',
      desc: '发现地下室至三楼的全部 8 条秘密通道。',
    },
    secret_upper_wings: {
      title: '四至六楼秘境',
      desc: '发现四至六楼的全部 3 条秘密通道。',
    },
    secret_all_11: {
      title: '暗影制图师',
      desc: '找出圣西尔维斯特学院的全部 11 条秘密通道。',
    },
    secret_fountain_chamber: {
      title: '秘密密码 8 · 0 · 6',
      desc: '在医务室隐蔽角落找到纸条，并开启特殊喷泉密室。',
    },
    secret_not_for_weak: {
      title: '这不是给弱者玩的',
      desc: '在主线剧情的简单难度下尝试解锁二楼，触发阻拦去路的守护幽灵。',
    },
    secret_easy_mystery: {
      title: '图书馆的秘密（?）',
      desc: '在简单难度下进出图书馆 3 次，召唤出彩虹特别之书并自动获得作弊智能手机，之后直到主线噩梦难度都能使用。',
    },
    secret_rainbow_book: {
      title: '彩虹特别之书',
      desc: '全作最难隐藏发现：在古老图书馆寻获万分之一（0.00001%）概率的彩虹特别之书。',
    },
    dlc_ls_clear: {
      title: '破除金发诅咒',
      desc: '通关 DLC「金发幽灵的诅咒」，粉碎 20 楼的诅咒之镜并超度露西的灵魂。',
    },
    dlc_ls_hard: {
      title: '伏击逃生者',
      desc: '在困难难度通关「金发幽灵的诅咒」，识破并躲开金发幽灵的智取伏击。',
    },
    dlc_ls_nightmare: {
      title: '湖街噩梦主宰',
      desc: '在噩梦难度克服地面陷阱、幻象魔镜与极限猎杀，通关「金发幽灵的诅咒」。',
    },
    dlc_ls_pistol: {
      title: '圣盐银弹',
      desc: '在噩梦难度的二楼厕所随机位置找到无限手枪，并击中麻痹金发幽灵 30 秒。',
    },
    dlc_ls_trap_escape: {
      title: '碎镜脱身',
      desc: '在噩梦难度踩中金发幽灵的陷阱并在被抓前迅速挣脱。',
    },
    dlc_ls_all_secrets: {
      title: '湖街探秘者',
      desc: '找出隐藏在湖街中学 20 层中的全部 5 处秘密房间。',
    },
    dlc_rc_clear: {
      title: '寻尸终结',
      desc: '通关 DLC II「红色诅咒」，将 6 块遗体全部放回礼拜堂棺木并打破午夜轮回。',
    },
    dlc_rc_diary_survivor: {
      title: '血色日记的记忆',
      desc: '在红衣人的追杀中至少死亡一次并记入红色日记，黎明失忆后通过重读日记找回一切记忆。',
    },
    dlc_rc_no_death: {
      title: '唯一午夜',
      desc: '在「红色诅咒」中零死亡通关，在第一次午夜轮回中摆脱红衣人。',
    },
    dlc_rc_hard: {
      title: '午夜幸存者',
      desc: '在困难难度通关「红色诅咒」，在红衣人的不懈追猎下集齐遗体。',
    },
    dlc_rc_nightmare: {
      title: '红色诅咒主宰',
      desc: '在噩梦难度通关「红色诅咒」，征服被诅咒校园的终极恐惧。',
    },
    dlc_rc_all_secrets: {
      title: '午夜档案馆长',
      desc: '找出隐藏在「红色诅咒」校园中的全部 3 间秘密密室。',
    },
    dlc_fg_clear: {
      title: '圣若昂幸存者',
      desc: '通关 DLC III「终局游戏」，在午夜的葡萄牙圣若昂学校逃出死亡考验。',
    },
    dlc_fg_true_justice: {
      title: '揭穿校工真面目',
      desc: '留下来独自面对凶手，揭开校工身份并在 2D 格斗决战中击败他将其绳之以法。',
    },
    dlc_fg_everyone_escapes: {
      title: '全员脱险的逃亡',
      desc: '带着所有人质一起从正门逃离，但真凶依然逍遥法外。',
    },
    dlc_fg_all_11_saved: {
      title: '一个都不落下 (11/11)',
      desc: '在 5 场限时考验中救出全部 10 名学生与恩里克老师。',
    },
    dlc_fg_all_secrets: {
      title: '圣若昂秘境探寻',
      desc: '发现 3 处隐藏密室并取得钢丝钳、主阀门与解毒剂工具包。',
    },
    dlc_fg_nightmare: {
      title: '死亡游戏大师',
      desc: '在噩梦难度下攻克最短倒计时谜题与残酷 2D 决战，通关「终局游戏」。',
    },
    dlc_wl_clear: {
      title: '白色情人节的黎明',
      desc: '扮演 Siko 集齐 4 枚五行护符并通关 DLC IV「白夜迷宫」。',
    },
    dlc_wl_diary_complete: {
      title: '米莉塔的完整记忆',
      desc: '集齐散落在校园迷宫各处的全部 4 张米莉塔日记残页。',
    },
    dlc_wl_all_secrets: {
      title: '隐秘回廊画师',
      desc: '发现全部 3 处隐藏秘室：隐秘画室、镜面画廊与锅炉密室。',
    },
    dlc_wl_white_gift: {
      title: '白色情人节之约',
      desc: '在携手迎向黎明的同时，将白色情人节礼物与完整日记交给米莉塔。',
    },
    dlc_wl_hard: {
      title: '被附身校工的逃生者',
      desc: '在困难难度下躲避高速巡逻的被附身校工并通关「白夜迷宫」。',
    },
    dlc_wl_nightmare: {
      title: '白夜迷宫主宰',
      desc: '在噩梦难度下挺过午夜极限追猎，通关「白夜迷宫」。',
    },
  },
};

export const ACHIEVEMENT_TRANSLATIONS: Record<Language, AchievementTextBundle> = {
  'pt-PT': ptPT,
  'pt-BR': ptBR,
  es,
  fr,
  en,
  it,
  'zh-CN': zhCN,
};
