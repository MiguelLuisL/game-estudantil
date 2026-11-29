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
  hardestLabel: string;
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
  hardestLabel: 'Mais Difícil · 0,00001%',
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
    dlc_ls_pistol: {
      title: 'Bala de Sal Consagrado',
      desc: 'Encontre a Pistola Infinita em um vaso sanitário aleatório no banheiro do 2.º Andar (Pesadelo) e paralise a Loira do Banheiro por 30 segundos.',
    },
    dlc_ls_trap_escape: {
      title: 'Reflexos nos Estilhaços',
      desc: 'Caia em uma armadilha da Loira do Banheiro no modo Pesadelo e escape rápido antes que ela alcance você.',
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
  hardestLabel: 'Más Difícil · 0,00001%',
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
  hardestLabel: 'Plus Difficile · 0,00001%',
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
  hardestLabel: 'Hardest · 0.00001%',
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
  hardestLabel: 'Più Difficile · 0,00001%',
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
  hardestLabel: '最高难度 · 0.00001%',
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
