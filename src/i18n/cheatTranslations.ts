import { CheatId, Language } from '../types/game';

export interface CheatBundle {
  secretSmartphoneRoom: string;
  cheatSmartphoneItem: { name: string; desc: string };
  rainbowBookHint: string;
  rainbowBookFound: string;
  easyRainbowShortcutNotice: string;
  easyAutoSmartphoneFound: string;
  smartphoneFound: string;
  smartphoneTitle: string;
  smartphoneSubtitle: string;
  openSmartphone: string;
  activateAll: string;
  deactivateAll: string;
  triggerNow: string;
  activeLabel: string;
  deviceAutoLabel: string;
  cheats: Record<CheatId, { name: string; desc: string }>;
}

const ptPTCheats: CheatBundle = {
  secretSmartphoneRoom: 'Sala Secreta: Câmara Arco-Íris',
  cheatSmartphoneItem: {
    name: 'Smartphone Anómalo',
    desc: 'Dispositivo lendário com 20 vantagens de trapaça para dominar a escola.',
  },
  rainbowBookHint:
    'Há um espaço vazio na estante com pó cintilante... parece esperar um livro raríssimo (0,00001%).',
  rainbowBookFound:
    'Um Livro Arco-Íris brilha na estante! Ao puxá-lo, abre-se uma passagem secreta nunca antes vista!',
  easyRainbowShortcutNotice:
    'Um brilho estranho ecoou na Biblioteca Antiga... um Livro Especial apareceu!',
  easyAutoSmartphoneFound:
    'O Livro Especial Arco-Íris brilhou na estante e entregou-te automaticamente o Smartphone com os 20 códigos! Agora podes usá-lo também nas dificuldades Média, Difícil e Pesadelo da história principal.',
  smartphoneFound:
    'Encontraste o Smartphone Secreto! Agora tens acesso a 20 vantagens de trapaça no topo do ecrã!',
  smartphoneTitle: 'Smartphone de Trapaças',
  smartphoneSubtitle: '20 Vantagens Secretas Desbloqueadas',
  openSmartphone: 'Smartphone',
  activateAll: 'Ativar Todas',
  deactivateAll: 'Desativar Todas',
  triggerNow: 'Executar',
  activeLabel: 'ATIVO',
  deviceAutoLabel: 'Layout adaptado ao dispositivo',
  cheats: {
    infinite_hp: { name: '1. Vida Infinita', desc: 'A tua vitalidade nunca desce abaixo de 100%.' },
    super_speed: { name: '2. Corrida Rápida', desc: 'Velocidade extrema ao caminhar e correr.' },
    invisibility: { name: '3. Invisibilidade', desc: 'O Vigilante nunca te vê nem te ataca.' },
    infinite_sanity: { name: '4. Sanidade Inabalável', desc: 'Sanidade fixa a 100% mesmo junto ao perseguidor.' },
    night_vision: { name: '5. Visão Noturna Total', desc: 'Remove toda a escuridão e neblina do modo Pesadelo.' },
    omni_flashlight: { name: '6. Lanterna Solar 360°', desc: 'Iluminação total em redor do personagem.' },
    freeze_stalker: { name: '7. Congelar Perseguidor', desc: 'Imobiliza o Vigilante Sem Rosto no lugar.' },
    repel_stalker: { name: '8. Repelir Perseguidor', desc: 'Expulsa o perseguidor da tua sala atual.' },
    silent_steps: { name: '9. Passos Fantasma', desc: 'Silêncio absoluto ao correr sem alertar o perseguidor.' },
    noclip: { name: '10. Atravessar Paredes', desc: 'Passa livremente por mobília e paredes interiores.' },
    unlock_all_doors: { name: '11. Abrir Todas as Portas', desc: 'Destranca portas e revela todas as passagens secretas.' },
    grant_all_seals: { name: '12. Obter os 3 Selos', desc: 'Adiciona Bronze, Prata e Ouro imediatamente à mochila.' },
    grant_all_keys: { name: '13. Chaves & Pé-de-Cabra', desc: 'Recebe todas as chaves da escola e o pé-de-cabra.' },
    grant_secret_lore: { name: '14. Relíquia & Diário', desc: 'Recebe a Relíquia da Fundação e as 3 páginas do diário.' },
    instant_purify: { name: '15. Purificar Altar', desc: 'Purifica o Santuário Secreto instantaneamente à distância.' },
    stalker_radar: { name: '16. Radar do Perseguidor', desc: 'Mostra seta direcional, sala e distância exata do Vigilante.' },
    panic_immunity: { name: '17. Imunidade ao Pânico', desc: 'Sem tremor de câmara nem choques de sanidade.' },
    auto_regen: { name: '18. Regeneração Contínua', desc: 'Recupera vida e sanidade continuamente a cada segundo.' },
    teleport_atrium: { name: '19. Teleporte ao Átrio', desc: 'Regressa imediatamente ao Átrio Principal em segurança.' },
    god_aura: { name: '20. Modo Supremo', desc: 'Ativa todas as vantagens dos artefactos secretos em simultâneo.' },
  },
};

const ptBRCheats: CheatBundle = {
  ...ptPTCheats,
  secretSmartphoneRoom: 'Sala Secreta: Câmara Arco-Íris',
  cheatSmartphoneItem: {
    name: 'Smartphone Anômalo',
    desc: 'Dispositivo lendário com 20 vantagens de trapaça para dominar a escola.',
  },
  rainbowBookHint:
    'Há um espaço vazio na estante com poeira brilhante... parece esperar um livro raríssimo (0,00001%).',
  rainbowBookFound:
    'Um Livro Arco-Íris brilha na estante! Ao puxá-lo, abre-se uma passagem secreta nunca vista antes!',
  easyRainbowShortcutNotice:
    'Um brilho estranho ecoou na Biblioteca Antiga... um Livro Especial apareceu!',
  easyAutoSmartphoneFound:
    'O Livro Especial Arco-Íris brilhou na estante e entregou automaticamente o Smartphone com os 20 códigos! Agora você pode usá-lo também nas dificuldades Média, Difícil e Pesadelo da história principal.',
  smartphoneFound:
    'Você encontrou o Smartphone Secreto! Agora tem acesso a 20 vantagens de trapaça na tela!',
  smartphoneTitle: 'Smartphone de Trapaças',
  smartphoneSubtitle: '20 Vantagens Secretas Desbloqueadas',
  deviceAutoLabel: 'Layout adaptado ao dispositivo',
  cheats: {
    ...ptPTCheats.cheats,
    omni_flashlight: { name: '6. Lanterna Solar 360°', desc: 'Iluminação total ao redor do personagem.' },
    repel_stalker: { name: '8. Repelir Perseguidor', desc: 'Expulsa o perseguidor da sua sala atual.' },
    panic_immunity: { name: '17. Imunidade ao Pânico', desc: 'Sem tremor de câmera nem choques de sanidade.' },
    god_aura: { name: '20. Modo Supremo', desc: 'Ativa todas as vantagens dos artefatos secretos simultaneamente.' },
  },
};

const esCheats: CheatBundle = {
  secretSmartphoneRoom: 'Sala Secreta: Cámara Arcoíris',
  cheatSmartphoneItem: {
    name: 'Smartphone Anómalo',
    desc: 'Dispositivo legendario con 20 ventajas de trampa para dominar la escuela.',
  },
  rainbowBookHint:
    'Hay un hueco vacío en la estantería con polvo prismático... parece esperar un libro rarísimo (0,00001%).',
  rainbowBookFound:
    '¡Un Libro Arcoíris resplandece en la estantería! ¡Al tirar de él se abre un pasaje secreto oculto!',
  easyRainbowShortcutNotice:
    'Un destello extraño resonó en la Biblioteca Antigua... ¡un Libro Especial ha aparecido!',
  easyAutoSmartphoneFound:
    '¡El Libro Especial Arcoíris brilló y te entregó automáticamente el Smartphone con los 20 códigos! Ahora puedes usarlo también en Media, Difícil y Pesadilla de la historia principal.',
  smartphoneFound:
    '¡Encontraste el Smartphone Secreto! ¡Ahora tienes 20 ventajas de trampa disponibles!',
  smartphoneTitle: 'Smartphone de Trampas',
  smartphoneSubtitle: '20 Ventajas Secretas Desbloqueadas',
  openSmartphone: 'Smartphone',
  activateAll: 'Activar Todas',
  deactivateAll: 'Desactivar Todas',
  triggerNow: 'Ejecutar',
  activeLabel: 'ACTIVO',
  deviceAutoLabel: 'Diseño adaptado al dispositivo',
  cheats: {
    infinite_hp: { name: '1. Vida Infinita', desc: 'Tu vitalidad nunca baja del 100%.' },
    super_speed: { name: '2. Carrera Rápida', desc: 'Velocidad extrema al caminar y correr.' },
    invisibility: { name: '3. Invisibilidad', desc: 'El Vigilante nunca te ve ni te ataca.' },
    infinite_sanity: { name: '4. Cordura Inquebrantable', desc: 'Cordura fija al 100% incluso junto al perseguidor.' },
    night_vision: { name: '5. Visión Nocturna Total', desc: 'Elimina toda la oscuridad y niebla de Pesadilla.' },
    omni_flashlight: { name: '6. Linterna Solar 360°', desc: 'Iluminación total alrededor del personaje.' },
    freeze_stalker: { name: '7. Congelar Perseguidor', desc: 'Inmoviliza al Vigilante Sin Rostro en su lugar.' },
    repel_stalker: { name: '8. Repeler Perseguidor', desc: 'Expulsa al perseguidor de tu sala actual.' },
    silent_steps: { name: '9. Pasos Fantasma', desc: 'Silencio absoluto al correr sin alertar al enemigo.' },
    noclip: { name: '10. Atravesar Paredes', desc: 'Camina libremente a través de muebles y muros internos.' },
    unlock_all_doors: { name: '11. Abrir Todas las Puertas', desc: 'Desbloquea puertas y revela todos los pasajes secretos.' },
    grant_all_seals: { name: '12. Obtener los 3 Sellos', desc: 'Añade Bronce, Plata y Oro al instante en tu mochila.' },
    grant_all_keys: { name: '13. Llaves y Palanca', desc: 'Recibe todas las llaves de la escuela y la palanca.' },
    grant_secret_lore: { name: '14. Reliquia y Diario', desc: 'Recibe la Reliquia de la Fundación y las 3 páginas.' },
    instant_purify: { name: '15. Purificar Altar', desc: 'Purifica el Santuario Secreto al instante a distancia.' },
    stalker_radar: { name: '16. Radar del Perseguidor', desc: 'Muestra flecha direccional, sala y distancia exacta.' },
    panic_immunity: { name: '17. Inmunidad al Pánico', desc: 'Sin temblor de cámara ni choques de cordura.' },
    auto_regen: { name: '18. Regeneración Continua', desc: 'Recupera vida y cordura cada segundo.' },
    teleport_atrium: { name: '19. Teletransporte al Atrio', desc: 'Vuelve al Atrio Principal al instante.' },
    god_aura: { name: '20. Modo Supremo', desc: 'Activa todas las ventajas de los artefactos secretos a la vez.' },
  },
};

const frCheats: CheatBundle = {
  secretSmartphoneRoom: 'Salle Secrète : Chambre Arc-en-Ciel',
  cheatSmartphoneItem: {
    name: 'Smartphone Anomal',
    desc: 'Appareil légendaire offrant 20 avantages de triche dans l’école.',
  },
  rainbowBookHint:
    'Un emplacement vide sur l’étagère scintille d’une poussière prismatique... il attend un livre rarissime (0,00001%).',
  rainbowBookFound:
    'Un Livre Arc-en-Ciel brille sur l’étagère ! En le tirant, un passage secret inédit s’ouvre !',
  easyRainbowShortcutNotice:
    'Une lueur étrange a résonné dans la Bibliothèque Ancienne... un Livre Spécial vient d’apparaître !',
  easyAutoSmartphoneFound:
    'Le Livre Spécial Arc-en-Ciel a brillé et vous a remis automatiquement le Smartphone avec les 20 codes ! Vous pouvez désormais l’utiliser aussi en modes Moyen, Difficile et Cauchemar de l’histoire principale.',
  smartphoneFound:
    'Vous avez trouvé le Smartphone Secret ! Vous disposez maintenant de 20 avantages de triche !',
  smartphoneTitle: 'Smartphone de Triche',
  smartphoneSubtitle: '20 Avantages Secrets Débloqués',
  openSmartphone: 'Smartphone',
  activateAll: 'Tout Activer',
  deactivateAll: 'Tout Désactiver',
  triggerNow: 'Exécuter',
  activeLabel: 'ACTIF',
  deviceAutoLabel: 'Interface adaptée à l’appareil',
  cheats: {
    infinite_hp: { name: '1. Vie Infinie', desc: 'Votre vitalité ne descend jamais sous 100%.' },
    super_speed: { name: '2. Course Rapide', desc: 'Vitesse extrême en marchant et en courant.' },
    invisibility: { name: '3. Invisibilité', desc: 'Le Veilleur ne vous voit ni ne vous attaque.' },
    infinite_sanity: { name: '4. Santé Mentale Inébranlable', desc: 'Santé mentale bloquée à 100%.' },
    night_vision: { name: '5. Vision Nocturne Totale', desc: 'Supprime toute l’obscurité du mode Cauchemar.' },
    omni_flashlight: { name: '6. Lampe Solaire 360°', desc: 'Éclairage complet autour du personnage.' },
    freeze_stalker: { name: '7. Geler le Poursuivant', desc: 'Immobilise totalement le Veilleur Sans Visage.' },
    repel_stalker: { name: '8. Repousser le Poursuivant', desc: 'Chasse le poursuivant de la salle actuelle.' },
    silent_steps: { name: '9. Pas Fantômes', desc: 'Silence absolu même en sprintant.' },
    noclip: { name: '10. Traverser les Murs', desc: 'Traversez librement meubles et murs intérieurs.' },
    unlock_all_doors: { name: '11. Ouvrir Toutes les Portes', desc: 'Déverrouille portes et passages secrets.' },
    grant_all_seals: { name: '12. Obtenir les 3 Sceaux', desc: 'Ajoute Bronze, Argent et Or dans le sac.' },
    grant_all_keys: { name: '13. Clés & Pied-de-biche', desc: 'Donne toutes les clés et le pied-de-biche.' },
    grant_secret_lore: { name: '14. Relique & Journal', desc: 'Donne la Relique de la Fondation et les 3 pages.' },
    instant_purify: { name: '15. Purifier l’Autel', desc: 'Purifie le Sanctuaire Secret à distance.' },
    stalker_radar: { name: '16. Radar du Poursuivant', desc: 'Affiche la direction, la salle et la distance.' },
    panic_immunity: { name: '17. Immunité à la Panique', desc: 'Aucun tremblement ni choc mental.' },
    auto_regen: { name: '18. Régénération Continue', desc: 'Régénère vie et santé mentale en continu.' },
    teleport_atrium: { name: '19. Téléportation au Hall', desc: 'Retourne immédiatement dans le Hall Principal.' },
    god_aura: { name: '20. Mode Suprême', desc: 'Active tous les avantages des artefacts secrets.' },
  },
};

const enCheats: CheatBundle = {
  secretSmartphoneRoom: 'Secret Room: Rainbow Chamber',
  cheatSmartphoneItem: {
    name: 'Anomalous Smartphone',
    desc: 'Mythic device granting 20 cheat advantages to conquer the school.',
  },
  rainbowBookHint:
    'An empty slot on the bookshelf glimmers with faint prismatic dust... as if awaiting an impossibly rare book (0.00001%).',
  rainbowBookFound:
    'A shimmering Rainbow Book appeared on the shelf! Pulling it reveals a hidden passage!',
  easyRainbowShortcutNotice:
    'A strange glimmer echoed from the Old Library... a Special Book has appeared!',
  easyAutoSmartphoneFound:
    'The Special Rainbow Book gleamed and automatically granted you the Smartphone with all 20 cheat codes! You can now use it in Medium, Hard, and Main Story Nightmare too.',
  smartphoneFound:
    'You found the Secret Smartphone! 20 cheat advantages are now unlocked!',
  smartphoneTitle: 'Cheat Smartphone',
  smartphoneSubtitle: '20 Secret Advantages Unlocked',
  openSmartphone: 'Smartphone',
  activateAll: 'Enable All',
  deactivateAll: 'Disable All',
  triggerNow: 'Trigger',
  activeLabel: 'ON',
  deviceAutoLabel: 'Adapted to device screen',
  cheats: {
    infinite_hp: { name: '1. Infinite Health', desc: 'Vitality never drops below 100%.' },
    super_speed: { name: '2. Super Speed', desc: 'Extreme walking and sprinting speed.' },
    invisibility: { name: '3. Invisibility', desc: 'The Watchman cannot see or attack you.' },
    infinite_sanity: { name: '4. Unbreakable Sanity', desc: 'Sanity stays locked at 100% near the stalker.' },
    night_vision: { name: '5. Full Night Vision', desc: 'Clears all room darkness and Nightmare fog.' },
    omni_flashlight: { name: '6. 360° Solar Beam', desc: 'Bright full-circle illumination around you.' },
    freeze_stalker: { name: '7. Freeze Stalker', desc: 'Freezes the Faceless Watchman in place.' },
    repel_stalker: { name: '8. Repel Stalker', desc: 'Banishes the stalker out of your current room.' },
    silent_steps: { name: '9. Ghost Steps', desc: 'Zero footstep noise even while sprinting.' },
    noclip: { name: '10. Walk Through Walls', desc: 'Pass freely through furniture and interior walls.' },
    unlock_all_doors: { name: '11. Unlock All Doors', desc: 'Opens all locked doors and secret passages.' },
    grant_all_seals: { name: '12. Grant All 3 Seals', desc: 'Adds Bronze, Silver, and Gold Seals immediately.' },
    grant_all_keys: { name: '13. Grant Keys & Crowbar', desc: 'Adds all school keys and the Iron Crowbar.' },
    grant_secret_lore: { name: '14. Relic & Diary Pages', desc: 'Grants the Foundation Relic and all 3 diary pages.' },
    instant_purify: { name: '15. Instant Purify Altar', desc: 'Remotely purifies the Foundation Sanctuary.' },
    stalker_radar: { name: '16. Stalker Radar', desc: 'Shows directional arrow, room, and exact distance.' },
    panic_immunity: { name: '17. Panic Immunity', desc: 'Disables camera shake and sanity shocks.' },
    auto_regen: { name: '18. Auto Regeneration', desc: 'Continuously regenerates HP and Sanity every second.' },
    teleport_atrium: { name: '19. Teleport to Atrium', desc: 'Warps immediately back to the Main Atrium.' },
    god_aura: { name: '20. Supreme God Aura', desc: 'Activates all secret artifact buffs simultaneously.' },
  },
};

const itCheats: CheatBundle = {
  secretSmartphoneRoom: 'Stanza Segreta: Camera Arcobaleno',
  cheatSmartphoneItem: {
    name: 'Smartphone Anomalo',
    desc: 'Dispositivo leggendario con 20 trucchi per dominare la scuola.',
  },
  rainbowBookHint:
    'C’è uno spazio vuoto sullo scaffale con polvere prismatica... sembra attendere un libro rarissimo (0,00001%).',
  rainbowBookFound:
    'Un Libro Arcobaleno brilla sullo scaffale! Tirandolo si apre un passaggio segreto!',
  easyRainbowShortcutNotice:
    'Un bagliore misterioso è risuonato nella Biblioteca Antica... è apparso un Libro Speciale!',
  easyAutoSmartphoneFound:
    'Il Libro Speciale Arcobaleno ha brillato e ti ha consegnato automaticamente lo Smartphone con i 20 codici! Ora puoi usarlo anche alle difficoltà Media, Difficile e Incubo della storia principale.',
  smartphoneFound:
    'Hai trovato lo Smartphone Segreto! Ora hai accesso a 20 vantaggi esclusivi!',
  smartphoneTitle: 'Smartphone dei Trucchi',
  smartphoneSubtitle: '20 Vantaggi Segreti Sbloccati',
  openSmartphone: 'Smartphone',
  activateAll: 'Attiva Tutti',
  deactivateAll: 'Disattiva Tutti',
  triggerNow: 'Esegui',
  activeLabel: 'ATTIVO',
  deviceAutoLabel: 'Layout adattato al dispositivo',
  cheats: {
    infinite_hp: { name: '1. Vita Infinita', desc: 'La vitalità non scende mai sotto il 100%.' },
    super_speed: { name: '2. Corsa Rapida', desc: 'Velocità estrema nel camminare e correre.' },
    invisibility: { name: '3. Invisibilità', desc: 'Il Guardiano non può vederti né attaccarti.' },
    infinite_sanity: { name: '4. Sanità Incrollabile', desc: 'Sanità bloccata al 100%.' },
    night_vision: { name: '5. Visione Notturna Totale', desc: 'Rimuove tutto il buio della modalità Incubo.' },
    omni_flashlight: { name: '6. Torcia Solare 360°', desc: 'Illuminazione totale intorno al personaggio.' },
    freeze_stalker: { name: '7. Congela Inseguitore', desc: 'Immobilizza sul posto il Guardiano Senza Volto.' },
    repel_stalker: { name: '8. Respingi Inseguitore', desc: 'Allontana l’inseguitore dalla stanza attuale.' },
    silent_steps: { name: '9. Passi Fantasma', desc: 'Silenzio assoluto anche durante lo scatto.' },
    noclip: { name: '10. Attraversa i Muri', desc: 'Attraversa liberamente mobili e pareti interne.' },
    unlock_all_doors: { name: '11. Apri Tutte le Porte', desc: 'Sblocca tutte le porte e i passaggi segreti.' },
    grant_all_seals: { name: '12. Ottieni i 3 Sigilli', desc: 'Aggiunge subito Bronzo, Argento e Oro.' },
    grant_all_keys: { name: '13. Chiavi & Piede di Porco', desc: 'Concede tutte le chiavi e il piede di porco.' },
    grant_secret_lore: { name: '14. Reliquia & Diario', desc: 'Concede la Reliquia e le 3 pagine del diario.' },
    instant_purify: { name: '15. Purifica Altare', desc: 'Purifica subito il Santuario Segreto a distanza.' },
    stalker_radar: { name: '16. Radar Inseguitore', desc: 'Mostra direzione, stanza e distanza esatta.' },
    panic_immunity: { name: '17. Immunità al Panico', desc: 'Nessun tremolio o shock di sanità.' },
    auto_regen: { name: '18. Rigenerazione Continua', desc: 'Ripristina vita e sanità ogni secondo.' },
    teleport_atrium: { name: '19. Teletrasporto all’Atrio', desc: 'Torna subito nell’Atrio Principale.' },
    god_aura: { name: '20. Modalità Suprema', desc: 'Attiva tutti i bonus degli artefatti segreti.' },
  },
};

const zhCNCheats: CheatBundle = {
  secretSmartphoneRoom: '秘密房间：彩虹密室',
  cheatSmartphoneItem: {
    name: '异常智能手机',
    desc: '蕴含 20 项作弊强化的传说级智能手机。',
  },
  rainbowBookHint:
    '书架上有一个空位闪烁着微弱的虹光尘埃……仿佛在等待一本极其稀有的书（0.00001%）。',
  rainbowBookFound:
    '书架上出现了一本闪耀的彩虹之书！拉动它后，一道从未见过的秘密入口打开了！',
  easyRainbowShortcutNotice:
    '古老图书馆里回荡起一阵异样微光……特别之书出现了！',
  easyAutoSmartphoneFound:
    '彩虹特别之书闪烁光芒，自动为你解锁并获得了装有 20 项作弊码的智能手机！现在你也可以在中等、困难以及主线噩梦难度中使用它。',
  smartphoneFound:
    '你找到了秘密智能手机！现已解锁全部 20 项作弊强化功能！',
  smartphoneTitle: '作弊智能手机',
  smartphoneSubtitle: '已解锁 20 项秘密特权',
  openSmartphone: '智能手机',
  activateAll: '全部开启',
  deactivateAll: '全部关闭',
  triggerNow: '立即执行',
  activeLabel: '开启',
  deviceAutoLabel: '已适配当前设备屏幕',
  cheats: {
    infinite_hp: { name: '1. 无限生命', desc: '生命值永远保持 100%，不会受伤死亡。' },
    super_speed: { name: '2. 极速奔跑', desc: '大幅提升行走与冲刺移动速度。' },
    invisibility: { name: '3. 完全隐身', desc: '无面守望者完全看不见也无法攻击你。' },
    infinite_sanity: { name: '4. 无限理智', desc: '即使贴近追踪者，理智也永远保持 100%。' },
    night_vision: { name: '5. 全图夜视', desc: '消除所有房间的黑暗与噩梦迷雾。' },
    omni_flashlight: { name: '6. 360°太阳光环', desc: '角色四周全向超亮照明。' },
    freeze_stalker: { name: '7. 冻结追踪者', desc: '将无面守望者彻底定在原地。' },
    repel_stalker: { name: '8. 驱逐追踪者', desc: '将追踪者立刻驱逐出当前房间。' },
    silent_steps: { name: '9. 幽灵无声步', desc: '奔跑时完全静音，不会惊动敌人。' },
    noclip: { name: '10. 穿墙模式', desc: '无视家具与内部墙体自由穿行。' },
    unlock_all_doors: { name: '11. 解锁全部门锁', desc: '立即打开所有上锁房间与 4 条密道。' },
    grant_all_seals: { name: '12. 获得全部 3 枚封印', desc: '立即获得青铜、白银与黄金封印。' },
    grant_all_keys: { name: '13. 获得全部钥匙与撬棍', desc: '立即获得学校所有钥匙与铁撬棍。' },
    grant_secret_lore: { name: '14. 获得圣物与全部日记', desc: '立即获得创校圣物与 3 页日记残页。' },
    instant_purify: { name: '15. 远程净化祭坛', desc: '立即净化创校圣殿，解锁隐藏结局条件。' },
    stalker_radar: { name: '16. 追踪者雷达', desc: '实时显示守望者的方位箭头、房间与距离。' },
    panic_immunity: { name: '17. 恐慌免疫', desc: '免疫镜头震动、顿帧与理智冲击伤害。' },
    auto_regen: { name: '18. 持续自动恢复', desc: '每秒持续恢复生命值与理智值。' },
    teleport_atrium: { name: '19. 瞬间传送回中庭', desc: '立即安全传送回主中庭大厅。' },
    god_aura: { name: '20. 至尊神圣光环', desc: '同时激活所有秘密神器的被动增益。' },
  },
};

export const CHEAT_TRANSLATIONS: Record<Language, CheatBundle> = {
  'pt-PT': ptPTCheats,
  'pt-BR': ptBRCheats,
  es: esCheats,
  fr: frCheats,
  en: enCheats,
  it: itCheats,
  'zh-CN': zhCNCheats,
};
