import { Language } from '../types/game';

export type ExpansionRoomId =
  | 'cafeteria'
  | 'student_lounge'
  | 'locker_hall'
  | 'ls_cafeteria'
  | 'ls_student_lounge'
  | 'rc_cafeteria'
  | 'rc_lounge'
  | 'fg_cafeteria'
  | 'wl_student_lounge'
  | 'wl_locker_wing'
  | 'es_rest_alcove'
  | 'es2_cafeteria'
  | 'es4_lounge'
  | 'secret_cafeteria_pantry'
  | 'secret_ls_cold_storage'
  | 'es_secret_lounge_nook'
  | 'es2_secret_pantry'
  | 'es4_secret_lounge_archive'
  | 'rc_secret_pantry'
  | 'fg_secret_kitchen_control'
  | 'wl_secret_locker_shrine';

export type ExpansionItemId =
  | 'backpack_tier_1'
  | 'backpack_tier_2'
  | 'cafeteria_coffee'
  | 'vending_soda'
  | 'school_bento'
  | 'energy_snack';

export interface ExpansionUiCopy {
  backpackLabel: string;
  backpackFull: string;
  backpackUpgraded: string;
  keyringSection: string;
  backpackSection: string;
  capacitySpaces: string;
  backpackTierLabel: string;
  discardOne: string;
}

export const EXPANSION_ROOMS_TEXT: Record<Language, Record<ExpansionRoomId, string>> = {
  'pt-PT': {
    cafeteria: '1.º Andar — Cantina e Refeitório',
    student_lounge: '1.º Andar — Sala de Descanso Estudantil',
    locker_hall: '1.º Andar — Ala dos Cacifos',
    ls_cafeteria: 'Lake Street — Piso 1 · Cantina',
    ls_student_lounge: 'Lake Street — Piso 2 · Sala de Convívio',
    rc_cafeteria: 'Cantina Carmesim',
    rc_lounge: 'Sala de Descanso das 00:00',
    fg_cafeteria: 'Cantina da Armadilha',
    wl_student_lounge: 'Ala 2 · Sala de Repouso Branca',
    wl_locker_wing: 'Ala 1 · Galeria dos Cacifos',
    es_rest_alcove: '3.º Andar — Sala de Convívio de Yumo',
    es2_cafeteria: '1985 · Cantina da Escola',
    es4_lounge: '1984 · Sala de Descanso dos Professores',
    secret_cafeteria_pantry: 'Área Secreta — Despensa Oculta da Cantina',
    secret_ls_cold_storage: 'Área Secreta — Câmara Frigorífica de Lake Street',
    es_secret_lounge_nook: 'Área Secreta — Refúgio Secreto da Yumo',
    es2_secret_pantry: 'Área Secreta 1985 — Despensa Lacrada do Zelador',
    es4_secret_lounge_archive: 'Área Secreta 1984 — Cofre dos Docentes',
    rc_secret_pantry: 'Área Secreta — Despensa Carmesim',
    fg_secret_kitchen_control: 'Área Secreta — Sala de Controlo da Cozinha',
    wl_secret_locker_shrine: 'Área Secreta — Santuário Oculto dos Cacifos',
  },
  'pt-BR': {
    cafeteria: '1.º Andar — Cantina e Refeitório',
    student_lounge: '1.º Andar — Sala de Descanso Estudantil',
    locker_hall: '1.º Andar — Ala dos Armários',
    ls_cafeteria: 'Lake Street — Piso 1 · Refeitório',
    ls_student_lounge: 'Lake Street — Piso 2 · Sala de Convívio',
    rc_cafeteria: 'Cantina Carmesim',
    rc_lounge: 'Sala de Descanso das 00:00',
    fg_cafeteria: 'Refeitório da Armadilha',
    wl_student_lounge: 'Ala 2 · Sala de Descanso Branca',
    wl_locker_wing: 'Ala 1 · Corredor dos Armários',
    es_rest_alcove: '3.º Andar — Sala de Descanso de Yumo',
    es2_cafeteria: '1985 · Cantina da Escola',
    es4_lounge: '1984 · Sala de Descanso dos Professores',
    secret_cafeteria_pantry: 'Área Secreta — Despensa Oculta da Cantina',
    secret_ls_cold_storage: 'Área Secreta — Câmara Fria de Lake Street',
    es_secret_lounge_nook: 'Área Secreta — Esconderijo de Yumo',
    es2_secret_pantry: 'Área Secreta 1985 — Despensa Selada do Zelador',
    es4_secret_lounge_archive: 'Área Secreta 1984 — Arquivo Secreto Docente',
    rc_secret_pantry: 'Área Secreta — Despensa Carmesim',
    fg_secret_kitchen_control: 'Área Secreta — Controle Oculto da Cozinha',
    wl_secret_locker_shrine: 'Área Secreta — Altar Oculto dos Armários',
  },
  es: {
    cafeteria: 'Planta 1 — Cafetería y Comedor',
    student_lounge: 'Planta 1 — Sala de Descanso Estudiantil',
    locker_hall: 'Planta 1 — Ala de Taquillas',
    ls_cafeteria: 'Lake Street — Piso 1 · Cafetería',
    ls_student_lounge: 'Lake Street — Piso 2 · Sala de Convivencia',
    rc_cafeteria: 'Cafetería Carmesí',
    rc_lounge: 'Sala de Descanso 00:00',
    fg_cafeteria: 'Cafetería de la Trampa',
    wl_student_lounge: 'Ala 2 · Sala de Descanso Blanca',
    wl_locker_wing: 'Ala 1 · Galería de Taquillas',
    es_rest_alcove: 'Planta 3 — Sala de Estar de Yumo',
    es2_cafeteria: '1985 · Cafetería Escolar',
    es4_lounge: '1984 · Sala de Profesores',
    secret_cafeteria_pantry: 'Zona Secreta — Despensa Oculta',
    secret_ls_cold_storage: 'Zona Secreta — Cámara Fría de Lake Street',
    es_secret_lounge_nook: 'Zona Secreta — Rincón Oculto de Yumo',
    es2_secret_pantry: 'Zona Secreta 1985 — Despensa del Conserje',
    es4_secret_lounge_archive: 'Zona Secreta 1984 — Archivo Oculto Docente',
    rc_secret_pantry: 'Zona Secreta — Despensa Carmesí',
    fg_secret_kitchen_control: 'Zona Secreta — Control de Cocina',
    wl_secret_locker_shrine: 'Zona Secreta — Altar Tras las Taquillas',
  },
  fr: {
    cafeteria: '1er Étage — Cantine & Réfectoire',
    student_lounge: '1er Étage — Salle de Détente Étudiante',
    locker_hall: '1er Étage — Aile des Casiers',
    ls_cafeteria: 'Lake Street — 1er Étage · Cantine',
    ls_student_lounge: 'Lake Street — 2e Étage · Salon Étudiant',
    rc_cafeteria: 'Cantine Cramoisie',
    rc_lounge: 'Salon de Minuit 00:00',
    fg_cafeteria: 'Cantine du Piège',
    wl_student_lounge: 'Aile 2 · Salon Blanc',
    wl_locker_wing: 'Aile 1 · Galerie des Casiers',
    es_rest_alcove: '3e Étage — Salon de Yumo',
    es2_cafeteria: '1985 · Cantine Scolaire',
    es4_lounge: '1984 · Salle des Professeurs',
    secret_cafeteria_pantry: 'Zone Secrète — Garde-Manger Caché',
    secret_ls_cold_storage: 'Zone Secrète — Chambre Froide Lake Street',
    es_secret_lounge_nook: 'Zone Secrète — Alcôve Secrète de Yumo',
    es2_secret_pantry: 'Zone Secrète 1985 — Réserve du Concierge',
    es4_secret_lounge_archive: 'Zone Secrète 1984 — Coffre des Professeurs',
    rc_secret_pantry: 'Zone Secrète — Réserve Cramoisie',
    fg_secret_kitchen_control: 'Zone Secrète — Contrôle de la Cuisine',
    wl_secret_locker_shrine: 'Zone Secrète — Sanctuaire des Casiers',
  },
  en: {
    cafeteria: '1st Floor — School Cafeteria & Kitchen',
    student_lounge: '1st Floor — Student Break Lounge',
    locker_hall: '1st Floor — Locker Hall Wing',
    ls_cafeteria: 'Lake Street — Floor 1 · Cafeteria',
    ls_student_lounge: 'Lake Street — Floor 2 · Student Lounge',
    rc_cafeteria: 'Crimson Cafeteria',
    rc_lounge: 'Midnight Break Lounge',
    fg_cafeteria: 'Trap Wing Cafeteria',
    wl_student_lounge: 'Wing 2 · White Day Break Lounge',
    wl_locker_wing: 'Wing 1 · Student Locker Hall',
    es_rest_alcove: '3rd Floor — Yumo Break Lounge',
    es2_cafeteria: '1985 · School Cafeteria',
    es4_lounge: '1984 · Faculty Break Lounge',
    secret_cafeteria_pantry: 'Secret Room — Hidden Cafeteria Pantry',
    secret_ls_cold_storage: 'Secret Room — Lake Street Cold Storage',
    es_secret_lounge_nook: "Secret Room — Yumo's Hidden Alcove",
    es2_secret_pantry: "Secret Room 1985 — Janitor's Sealed Pantry",
    es4_secret_lounge_archive: 'Secret Room 1984 — Faculty Hidden Vault',
    rc_secret_pantry: 'Secret Room — Crimson Pantry',
    fg_secret_kitchen_control: 'Secret Room — Kitchen Relay Control',
    wl_secret_locker_shrine: 'Secret Room — Hidden Locker Shrine',
  },
  it: {
    cafeteria: '1° Piano — Mensa e Cucina',
    student_lounge: '1° Piano — Sala Relax Studenti',
    locker_hall: '1° Piano — Ala degli Armadietti',
    ls_cafeteria: 'Lake Street — Piano 1 · Mensa',
    ls_student_lounge: 'Lake Street — Piano 2 · Sala Comune',
    rc_cafeteria: 'Mensa Cremisi',
    rc_lounge: 'Sala Relax di Mezzanotte',
    fg_cafeteria: 'Mensa della Trappola',
    wl_student_lounge: 'Ala 2 · Sala Riposo Bianca',
    wl_locker_wing: 'Ala 1 · Galleria Armadietti',
    es_rest_alcove: '3° Piano — Salotto di Yumo',
    es2_cafeteria: '1985 · Mensa Scolastica',
    es4_lounge: '1984 · Sala Insegnanti',
    secret_cafeteria_pantry: 'Area Segreta — Dispensa Nascosta della Mensa',
    secret_ls_cold_storage: 'Area Segreta — Cella Frigo di Lake Street',
    es_secret_lounge_nook: 'Area Segreta — Rifugio di Yumo',
    es2_secret_pantry: 'Area Segreta 1985 — Dispensa del Custode',
    es4_secret_lounge_archive: 'Area Segreta 1984 — Archivio Segreto Docenti',
    rc_secret_pantry: 'Area Segreta — Dispensa Cremisi',
    fg_secret_kitchen_control: 'Area Segreta — Controllo Cucina',
    wl_secret_locker_shrine: 'Area Segreta — Altare degli Armadietti',
  },
  'zh-CN': {
    cafeteria: '一楼 — 校园食堂与厨房',
    student_lounge: '一楼 — 学生休息室',
    locker_hall: '一楼 — 储物柜长廊',
    ls_cafeteria: '湖街学校 — 一楼 · 食堂',
    ls_student_lounge: '湖街学校 — 二楼 · 学生活动室',
    rc_cafeteria: '绯红食堂',
    rc_lounge: '午夜休息室',
    fg_cafeteria: '陷阱区食堂',
    wl_student_lounge: '主楼二翼 · 白色情人节休息室',
    wl_locker_wing: '主楼一翼 · 储物柜翼廊',
    es_rest_alcove: '三楼 — 由默休息角',
    es2_cafeteria: '1985年 · 学校食堂',
    es4_lounge: '1984年 · 教职工休息室',
    secret_cafeteria_pantry: '秘密区域 — 食堂暗门储藏室',
    secret_ls_cold_storage: '秘密区域 — 湖街食堂冷藏库',
    es_secret_lounge_nook: '秘密区域 — 由默的隐秘隔间',
    es2_secret_pantry: '1985年秘密区域 — 门卫封锁储藏室',
    es4_secret_lounge_archive: '1984年秘密区域 — 教职工密室档案',
    rc_secret_pantry: '秘密区域 — 绯红储藏室',
    fg_secret_kitchen_control: '秘密区域 — 厨房中继控制室',
    wl_secret_locker_shrine: '秘密区域 — 储物柜后方密龛',
  },
};

export const EXPANSION_ITEMS_TEXT: Record<Language, Record<ExpansionItemId, { name: string; desc: string }>> = {
  'pt-PT': {
    backpack_tier_1: {
      name: 'Mochila Escolar Reforçada',
      desc: 'Mochila resistente encontrada na ala escolar — organiza rapidamente os teus mantimentos.',
    },
    backpack_tier_2: {
      name: 'Mochila de Expedição Escolar',
      desc: 'Mochila tática escolar de exploração noturna sem limites de carga.',
    },
    cafeteria_coffee: {
      name: 'Café Quente da Cantina',
      desc: 'Restaura +32 de Sanidade e concede um impulso de velocidade durante 14 segundos.',
    },
    vending_soda: {
      name: 'Refrigerante da Máquina',
      desc: 'Restaura +22 de Vitalidade e +18 de Sanidade.',
    },
    school_bento: {
      name: 'Marmita Escolar Preparada',
      desc: 'Refeição completa da cantina: restaura +50 de Vitalidade e +25 de Sanidade.',
    },
    energy_snack: {
      name: 'Barra Energética',
      desc: 'Restaura +25 de Vitalidade e +15 de Sanidade rapidamente.',
    },
  },
  'pt-BR': {
    backpack_tier_1: {
      name: 'Mochila Escolar Reforçada',
      desc: 'Mochila resistente encontrada na ala escolar para guardar mantimentos sem limite.',
    },
    backpack_tier_2: {
      name: 'Mochila de Expedição Escolar',
      desc: 'Mochila reforçada de exploração escolar sem restrição de peso.',
    },
    cafeteria_coffee: {
      name: 'Café Quente da Cantina',
      desc: 'Restaura +32 de Sanidade e concede impulso de velocidade por 14 segundos.',
    },
    vending_soda: {
      name: 'Refrigerante da Máquina',
      desc: 'Restaura +22 de Vitalidade e +18 de Sanidade.',
    },
    school_bento: {
      name: 'Marmita Escolar',
      desc: 'Refeição da cantina: restaura +50 de Vitalidade e +25 de Sanidade.',
    },
    energy_snack: {
      name: 'Barra Energética',
      desc: 'Restaura +25 de Vitalidade e +15 de Sanidade rapidamente.',
    },
  },
  es: {
    backpack_tier_1: {
      name: 'Mochila Escolar Reforzada',
      desc: 'Mochila resistente hallada en el ala escolar para organizar tus suministros.',
    },
    backpack_tier_2: {
      name: 'Mochila de Expedición',
      desc: 'Mochila táctica escolar lista para cualquier exploración nocturna.',
    },
    cafeteria_coffee: {
      name: 'Café de Cafetería',
      desc: 'Restaura +32 de Cordura y otorga impulso de velocidad durante 14 segundos.',
    },
    vending_soda: {
      name: 'Refresco de Máquina',
      desc: 'Restaura +22 de Salud y +18 de Cordura.',
    },
    school_bento: {
      name: 'Almuerzo Escolar',
      desc: 'Comida completa: restaura +50 de Salud y +25 de Cordura.',
    },
    energy_snack: {
      name: 'Barrita Energética',
      desc: 'Restaura +25 de Salud y +15 de Cordura rápidamente.',
    },
  },
  fr: {
    backpack_tier_1: {
      name: 'Sac à Dos Renforcé',
      desc: 'Sac scolaire robuste trouvé dans l’aile ouest pour transporter vos vivres.',
    },
    backpack_tier_2: {
      name: 'Sac d’Expédition Scolaire',
      desc: 'Sac d’exploration scolaire renforcé, sans contrainte d’encombrement.',
    },
    cafeteria_coffee: {
      name: 'Café Chaud de la Cantine',
      desc: 'Restaure +32 de Santé Mentale et accélère la course pendant 14 secondes.',
    },
    vending_soda: {
      name: 'Soda du Distributeur',
      desc: 'Restaure +22 de Vie et +18 de Santé Mentale.',
    },
    school_bento: {
      name: 'Panier-Repas Scolaire',
      desc: 'Repas complet : restaure +50 de Vie et +25 de Santé Mentale.',
    },
    energy_snack: {
      name: 'Barre Énergétique',
      desc: 'Restaure +25 de Vie et +15 de Santé Mentale rapidement.',
    },
  },
  en: {
    backpack_tier_1: {
      name: 'Reinforced School Backpack',
      desc: 'Sturdy school pack found in the wing — carry every supply without clutter.',
    },
    backpack_tier_2: {
      name: 'Expedition Duffel Pack',
      desc: 'Heavy-duty exploration pack ready for unrestricted night survival.',
    },
    cafeteria_coffee: {
      name: 'Cafeteria Hot Coffee',
      desc: 'Restores +32 Sanity and grants a 14-second sprint speed boost.',
    },
    vending_soda: {
      name: 'Vending Machine Soda',
      desc: 'Restores +22 Health and +18 Sanity.',
    },
    school_bento: {
      name: 'Packed School Lunchbox',
      desc: 'Hearty meal: restores +50 Health and +25 Sanity.',
    },
    energy_snack: {
      name: 'Energy Snack Bar',
      desc: 'Quickly restores +25 Health and +15 Sanity.',
    },
  },
  it: {
    backpack_tier_1: {
      name: 'Zaino Scolastico Rinforzato',
      desc: 'Zaino robusto trovato nell’ala scolastica per tenere tutte le provviste.',
    },
    backpack_tier_2: {
      name: 'Zaino da Spedizione',
      desc: 'Zaino tattico da esplorazione notturna senza limiti di carico.',
    },
    cafeteria_coffee: {
      name: 'Caffè Caldo della Mensa',
      desc: 'Ripristina +32 Sanità e aumenta la velocità per 14 secondi.',
    },
    vending_soda: {
      name: 'Bibita del Distributore',
      desc: 'Ripristina +22 Salute e +18 Sanità.',
    },
    school_bento: {
      name: 'Pranzo al Sacco Scolastico',
      desc: 'Pasto completo: ripristina +50 Salute e +25 Sanità.',
    },
    energy_snack: {
      name: 'Barretta Energetica',
      desc: 'Ripristina rapidamente +25 Salute e +15 Sanità.',
    },
  },
  'zh-CN': {
    backpack_tier_1: {
      name: '加固校园背包',
      desc: '在校园翼区找到的结实背包，可无限制携带随身物资。',
    },
    backpack_tier_2: {
      name: '探索大容量背包',
      desc: '为夜间探索准备的重型校园背包，补给携带无拘无束。',
    },
    cafeteria_coffee: {
      name: '食堂热咖啡',
      desc: '恢复 +32 理智值，并获得 14 秒移动加速效果。',
    },
    vending_soda: {
      name: '自动贩卖机汽水',
      desc: '恢复 +22 生命值与 +18 理智值。',
    },
    school_bento: {
      name: '校园便当盒',
      desc: '食堂餐食：恢复 +50 生命值与 +25 理智值。',
    },
    energy_snack: {
      name: '能量零食棒',
      desc: '快速恢复 +25 生命值与 +15 理智值。',
    },
  },
};

export const EXPANSION_UI_TEXT: Record<Language, ExpansionUiCopy> = {
  'pt-PT': {
    backpackLabel: 'Mochila',
    backpackFull: '',
    backpackUpgraded: 'Mochila Escolar Reforçada equipada!',
    keyringSection: 'Chaves & Pistas',
    backpackSection: 'Mochila & Mantimentos',
    capacitySpaces: 'itens',
    backpackTierLabel: 'Nível',
    discardOne: 'Largar 1',
  },
  'pt-BR': {
    backpackLabel: 'Mochila',
    backpackFull: '',
    backpackUpgraded: 'Mochila Escolar Reforçada equipada!',
    keyringSection: 'Chaves & Pistas',
    backpackSection: 'Mochila & Mantimentos',
    capacitySpaces: 'itens',
    backpackTierLabel: 'Nível',
    discardOne: 'Descartar 1',
  },
  es: {
    backpackLabel: 'Mochila',
    backpackFull: '',
    backpackUpgraded: '¡Mochila Escolar Reforzada equipada!',
    keyringSection: 'Llaves y Pistas',
    backpackSection: 'Mochila y Suministros',
    capacitySpaces: 'objetos',
    backpackTierLabel: 'Nivel',
    discardOne: 'Soltar 1',
  },
  fr: {
    backpackLabel: 'Sac',
    backpackFull: '',
    backpackUpgraded: 'Sac à Dos Scolaire équipé !',
    keyringSection: 'Clés & Indices',
    backpackSection: 'Sac & Vivres',
    capacitySpaces: 'objets',
    backpackTierLabel: 'Niveau',
    discardOne: 'Jeter 1',
  },
  en: {
    backpackLabel: 'Backpack',
    backpackFull: '',
    backpackUpgraded: 'Reinforced School Backpack equipped!',
    keyringSection: 'Keys & Clues',
    backpackSection: 'Backpack & Supplies',
    capacitySpaces: 'items',
    backpackTierLabel: 'Tier',
    discardOne: 'Drop 1',
  },
  it: {
    backpackLabel: 'Zaino',
    backpackFull: '',
    backpackUpgraded: 'Zaino Scolastico equipaggiato!',
    keyringSection: 'Chiavi & Indizi',
    backpackSection: 'Zaino & Provviste',
    capacitySpaces: 'oggetti',
    backpackTierLabel: 'Livello',
    discardOne: 'Lascia 1',
  },
  'zh-CN': {
    backpackLabel: '背包',
    backpackFull: '',
    backpackUpgraded: '已装备加固校园背包！',
    keyringSection: '钥匙与线索',
    backpackSection: '背包与补给',
    capacitySpaces: '件物品',
    backpackTierLabel: '等级',
    discardOne: '丢弃 1',
  },
};

export const EXPANSION_STORY_TEXT: Record<Language, Record<string, string>> = {
  'pt-PT': {
    inspect_sofa: 'Um sofá de veludo vermelho gasto. Descansar um segundo aqui acalma ligeiramente os nervos (+6 Sanidade).',
    inspect_tv: 'O ecrã da televisão cintila com estática cinzenta e silhuetas da escola.',
    inspect_fridge: 'O frigorífico da cantina ainda zumbe baixinho no escuro, conservando bebidas e marmitas.',
    inspect_kitchen: 'Balcão em tijoleira limpa com micro-ondas, lavatório e pratos alinhados após o último turno.',
    inspect_vending: 'A máquina automática ilumina o corredor com uma luz azul fria. Ainda há latas lá dentro!',
    inspect_posters: 'Pósteres de festivais escolares e bandas estudantis colados na parede antes da tragédia.',
    inspect_blinds: 'A luz fria da lua atravessa as persianas entreabertas.',
    backpack_found_1: 'Encontraste a Mochila Escolar Reforçada! Podes guardar quantos mantimentos precisares!',
    backpack_found_2: 'Encontraste a Mochila de Expedição! Agora tens equipamento escolar de sobra para a noite toda!',
    prop_empty: 'Já revistaste este móvel — não resta mais nada utilizável.',
    consumed_coffee: '{name} bebeu o Café Quente! Sentes a mente mais desperta e corres mais depressa!',
    wing_secret_open: 'Um painel oculto da parede desliza com um estalo metálico! Descobriste uma área secreta nesta ala!',
    wing_secret_note_main: 'Registo rasgado de 1984: "O zelador que morreu nesta escola em 1984 trancava aqui as chaves de reserva e rações antes da meia-noite. A sua sombra ainda patrulha estes corredores."',
    wing_secret_note_ls: 'Bilhete congelado junto às prateleiras: "Mesmo em Lake Street, o eco frio da escola antiga nunca desapareceu."',
    wing_secret_note_es: 'Nota de Yumo: "Deixei calmantes e comida atrás deste painel para quem tentar sobreviver à 3.ª ala."',
    wing_secret_note_es2: 'Recibo de 1985: "Desde a morte do zelador em 1984, ninguém mais voltou a abrir esta despensa lacrada."',
    wing_secret_note_es4: 'Caderno de 1984: "Reunião secreta dos docentes — o zelador descobriu o pacto antes de cair na cave. Temos de o silenciar."',
    wing_secret_note_rc: 'Paredes marcadas a vermelho: "Mesmo que o ciclo recomece às 00:00, esta despensa guarda memória do que se perdeu."',
    wing_secret_note_fg: 'Esquema técnico: "Disjuntores auxiliares das armadilhas desviados pela parede da cantina."',
    wing_secret_note_wl: 'Diário de um aluno: "Quem acender uma vela atrás dos cacifos escapa ao olhar do guarda noturno."',
  },
  'pt-BR': {
    inspect_sofa: 'Um sofá vermelho gasto. Sentar por um instante aqui acalma os nervos (+6 Sanidade).',
    inspect_tv: 'A TV antiga chia com estática cinzenta e vultos distantes da escola.',
    inspect_fridge: 'A geladeira da cantina ainda funciona no escuro, guardando bebidas e marmitas.',
    inspect_kitchen: 'Balcão de cozinha escolar com micro-ondas, pia e louça organizada.',
    inspect_vending: 'A máquina de refrigerantes brilha no escuro. Ainda restam latinhas lá dentro!',
    inspect_posters: 'Pôsteres de festivais escolares e avisos estudantis colados na parede.',
    inspect_blinds: 'A luz fria da noite atravessa as persianas entreabertas.',
    backpack_found_1: 'Você encontrou a Mochila Escolar Reforçada! Leve quantos suprimentos quiser!',
    backpack_found_2: 'Você encontrou a Mochila de Expedição! Agora nada impede de carregar todos os itens!',
    prop_empty: 'Você já vasculhou este móvel — não há mais nada aqui.',
    consumed_coffee: '{name} tomou o Café Quente! Mente alerta e velocidade aumentada!',
    wing_secret_open: 'Um painel oculto na parede desliza com um clique! Você descobriu uma área secreta nesta ala!',
    wing_secret_note_main: 'Anotação de 1984: "O zelador que morreu aqui em 1984 guardava chaves reservas e comida nesta despensa oculta. O espírito dele ainda ronda a escola."',
    wing_secret_note_ls: 'Bilhete gelado na prateleira: "Até em Lake Street, a presença fria da velha escola continua por perto."',
    wing_secret_note_es: 'Bilhete da Yumo: "Escondi remédios e comida atrás desta parede caso você precisasse."',
    wing_secret_note_es2: 'Registro de 1985: "Desde a morte do zelador em 1984, esta despensa foi selada às pressas."',
    wing_secret_note_es4: 'Ata secreta de 1984: "O zelador descobriu o ritual dos professores. Não pode sair vivo hoje."',
    wing_secret_note_rc: 'Rabisco vermelho: "Mesmo quando a meia-noite reinicia o ciclo, esta despensa guarda esperança."',
    wing_secret_note_fg: 'Diagrama da armadilha: "Cabos de energia secundários passam ocultos atrás do refeitório."',
    wing_secret_note_wl: 'Recado escondido: "Por trás dos armários existe um pequeno altar esquecido pelos alunos."',
  },
  es: {
    inspect_sofa: 'Un sofá rojo gastado. Descansar un momento calma los nervios (+6 Cordura).',
    inspect_tv: 'El televisor parpadea con estática grisácea y sombras del colegio.',
    inspect_fridge: 'La nevera de la cafetería aún zumba en la oscuridad, guardando bebidas y almuerzos.',
    inspect_kitchen: 'Encimera con microondas, fregadero y platos ordenados.',
    inspect_vending: 'La máquina expendedora ilumina el pasillo. ¡Aún quedan latas dentro!',
    inspect_posters: 'Pósteres de clubes escolares pegados en la pared.',
    inspect_blinds: 'La luz fría atraviesa las persianas semiabiertas.',
    backpack_found_1: '¡Encontraste la Mochila Reforzada! Puedes llevar todos los suministros sin límites.',
    backpack_found_2: '¡Encontraste la Mochila de Expedición! Equipamiento completo para toda la noche.',
    prop_empty: 'Ya registraste este mueble — no queda nada útil.',
    consumed_coffee: '¡{name} bebió Café Caliente! ¡Tu mente se despeja y corres más rápido!',
    wing_secret_open: '¡Un panel secreto de la pared se desliza! ¡Descubriste una zona oculta en esta ala!',
    wing_secret_note_main: 'Nota de 1984: "El conserje fallecido en 1984 ocultaba aquí víveres y llaves antes de morir. Su fantasma sigue vigilando los pasillos."',
    wing_secret_note_ls: 'Nota helada: "Incluso en Lake Street persiste la sombra helada de la vieja escuela."',
    wing_secret_note_es: 'Nota de Yumo: "Guardé medicinas y comida detrás de este panel secreto para ayudarte."',
    wing_secret_note_es2: 'Registro de 1985: "Desde que murió el conserje en 1984, nadie volvió a abrir esta despensa."',
    wing_secret_note_es4: 'Acta de 1984: "El conserje descubrió nuestro pacto en el sótano. Hay que sellarlo esta noche."',
    wing_secret_note_rc: 'Inscripción roja: "Aunque el reloj vuelva a las 00:00, esta despensa permanece intacta."',
    wing_secret_note_fg: 'Plano eléctrico: "Los relés auxiliares pasan detrás de la cafetería."',
    wing_secret_note_wl: 'Nota de alumno: "Detrás de las taquillas hay un pequeño altar olvidado."',
  },
  fr: {
    inspect_sofa: 'Un canapé rouge usé. Reprendre son souffle ici apaise les nerfs (+6 Santé Mentale).',
    inspect_tv: 'L’écran grésille d’une neige grise où passent des ombres de l’école.',
    inspect_fridge: 'Le réfrigérateur de la cantine bourdonne doucement et garde des boissons au frais.',
    inspect_kitchen: 'Comptoir avec micro-ondes, évier et vaisselle rangée.',
    inspect_vending: 'Le distributeur automatique éclaire le mur d’une lueur bleue. Il reste des canettes !',
    inspect_posters: 'Des affiches de clubs scolaires sont collées au mur.',
    inspect_blinds: 'La lumière froide filtre à travers les stores vénitiens.',
    backpack_found_1: 'Vous avez trouvé le Sac à Dos Renforcé ! Emportez tous les vivres sans limite !',
    backpack_found_2: 'Vous avez trouvé le Sac d’Expédition ! Aucun objet ne sera laissé derrière !',
    prop_empty: 'Vous avez déjà fouillé ce meuble — il n’y a plus rien d’utile.',
    consumed_coffee: '{name} a bu le Café Chaud ! Esprit vif et vitesse accrue !',
    wing_secret_open: 'Un panneau dissimulé coulisse dans le mur ! Vous avez découvert une salle secrète !',
    wing_secret_note_main: 'Registre de 1984 : « Le concierge mort en 1984 cachait ici ses réserves avant de périr. Son spectre hante encore ces couloirs. »',
    wing_secret_note_ls: 'Note givrée : « Même à Lake Street, le froid de l’ancienne école ne s’est jamais dissipé. »',
    wing_secret_note_es: 'Mot de Yumo : « J’ai caché des soins et des vivres derrière ce mur pour toi. »',
    wing_secret_note_es2: 'Registre de 1985 : « Depuis la mort du concierge en 1984, cette réserve fut condamnée. »',
    wing_secret_note_es4: 'Note de 1984 : « Le concierge a découvert notre pacte. Il ne doit pas sortir vivant. »',
    wing_secret_note_rc: 'Graffiti rouge : « Même quand 00:00 recommence, cette pièce garde la trace du passé. »',
    wing_secret_note_fg: 'Schéma technique : « Les relais de secours passent derrière le mur de la cantine. »',
    wing_secret_note_wl: 'Note d’élève : « Un petit sanctuaire oublié se cache derrière la rangée de casiers. »',
  },
  en: {
    inspect_sofa: 'A worn crimson sofa. Catching your breath here steadies your nerves (+6 Sanity).',
    inspect_tv: 'The old CRT television crackles with gray static and faint hallway silhouettes.',
    inspect_fridge: 'The cafeteria refrigerator hums quietly in the dark, keeping drinks and meals cold.',
    inspect_kitchen: 'Clean kitchenette counter with a microwave, steel sink, and stacked dishes.',
    inspect_vending: 'The vending machine glows softly against the dark tile. A few cans remain inside!',
    inspect_posters: 'Faded school club and band posters taped to the wall before midnight.',
    inspect_blinds: 'Pale moonlight filters through half-drawn venetian blinds.',
    backpack_found_1: 'Found the Reinforced School Backpack! Carry all the supplies you need!',
    backpack_found_2: 'Found the Expedition Duffel Pack! Nothing will slow your night exploration!',
    prop_empty: 'You already searched here — nothing useful remains.',
    consumed_coffee: '{name} drank the Hot Coffee! Mind sharp and sprint speed boosted!',
    wing_secret_open: 'A concealed wall panel slides aside! You uncovered a secret room in this wing!',
    wing_secret_note_main: 'Torn 1984 logbook: "The janitor who died here in 1984 hid spare keys and rations behind this pantry wall. His restless ghost still patrols the school."',
    wing_secret_note_ls: 'Frosted shelf note: "Even at Lake Street, the cold echo of the 1984 tragedy never left."',
    wing_secret_note_es: 'Yumo’s note: "I tucked away medicine and hot food behind this panel in case you got cornered."',
    wing_secret_note_es2: '1985 Ledger: "Ever since the janitor died in 1984, nobody dared unseal this back pantry."',
    wing_secret_note_es4: '1984 Faculty Memo: "The janitor found out about the basement pact. Seal every exit tonight."',
    wing_secret_note_rc: 'Crimson scrawl: "Even if the midnight loop resets at 00:00, this pantry remembers."',
    wing_secret_note_fg: 'Wiring blueprint: "Auxiliary trap relays routed behind the cafeteria partition."',
    wing_secret_note_wl: 'Student note: "Behind the metal lockers lies a quiet shrine untouched by the night watch."',
  },
  it: {
    inspect_sofa: 'Un divano rosso logoro. Riposare un attimo calma i nervi (+6 Sanità).',
    inspect_tv: 'La vecchia TV sfarfalla con neve statica e ombre della scuola.',
    inspect_fridge: 'Il frigorifero della mensa ronza piano nel buio conservando bevande e pasti.',
    inspect_kitchen: 'Bancone con microonde, lavello e piatti impilati.',
    inspect_vending: 'Il distributore automatico illumina la parete. Ci sono ancora lattine dentro!',
    inspect_posters: 'Poster di club scolastici e concerti appesi alla parete.',
    inspect_blinds: 'La luce fredda filtra dalle veneziane socchiuse.',
    backpack_found_1: 'Hai trovato lo Zaino Rinforzato! Porta con te tutte le provviste che vuoi!',
    backpack_found_2: 'Hai trovato lo Zaino da Spedizione! Niente limiterà più le tue scorte!',
    prop_empty: 'Hai già cercato qui — non c’è più nulla di utile.',
    consumed_coffee: '{name} ha bevuto il Caffè Caldo! Mente lucida e velocità aumentata!',
    wing_secret_open: 'Un pannello segreto scivola di lato! Hai scoperto una stanza nascosta in questa ala!',
    wing_secret_note_main: 'Registro del 1984: "Il custode morto nel 1984 nascondeva qui chiavi e scorte. Il suo spirito veglia ancora sui corridoi."',
    wing_secret_note_ls: 'Biglietto ghiacciato: "Perfino a Lake Street aleggia il freddo della vecchia scuola."',
    wing_secret_note_es: 'Biglietto di Yumo: "Ho nascosto cure e cibo dietro questo pannello segreto per aiutarti."',
    wing_secret_note_es2: 'Registro del 1985: "Dalla morte del custode nel 1984 nessuno ha più aperto questa dispensa."',
    wing_secret_note_es4: 'Nota docenti 1984: "Il custode ha scoperto il patto nei sotterranei. Va fermato stanotte."',
    wing_secret_note_rc: 'Scritta cremisi: "Anche quando la mezzanotte riavvia il ciclo, questa dispensa resiste."',
    wing_secret_note_fg: 'Schema elettrico: "I relè secondari passano dietro la parete della mensa."',
    wing_secret_note_wl: 'Appunto di uno studente: "Dietro gli armadietti c’è un piccolo altare dimenticato."',
  },
  'zh-CN': {
    inspect_sofa: '一张略显陈旧的红色沙发。在这里喘口气让精神略微平静下来（+6 理智）。',
    inspect_tv: '老式显像管电视闪烁着灰色雪花与学校走廊的模糊轮廓。',
    inspect_fridge: '食堂冰箱在黑暗中低声嗡鸣，里面还冰着饮料和便当。',
    inspect_kitchen: '整洁的厨房台面，放着微波炉、水槽和叠好的餐盘。',
    inspect_vending: '自动贩卖机散发着冷蓝色微光，里面还有未取出的饮料！',
    inspect_posters: '墙上贴着学生社团和校园音乐会的旧海报。',
    inspect_blinds: '清冷的月光透过半掩的百叶窗洒进屋内。',
    backpack_found_1: '找到了加固校园背包！现在可以无限制携带所有补给物资！',
    backpack_found_2: '找到了探索大容量背包！你的随身装备彻底充足！',
    prop_empty: '这里已经仔细搜查过了——没有剩余的物品。',
    consumed_coffee: '{name} 喝下了热咖啡！精神一振，奔跑速度提升了！',
    wing_secret_open: '墙上的隐藏机关悄然滑开！你发现了这一翼区的秘密房间！',
    wing_secret_note_main: '1984年残破日志：“1984年死在学校里的门卫曾把备用钥匙和口粮藏在食堂密室里。他的亡魂至今仍在走廊游荡。”',
    wing_secret_note_ls: '结霜便条：“哪怕到了湖街学校，1984年留下的寒意也从未消散。”',
    wing_secret_note_es: '由默的留言：“我在这面墙后放了急救品和便当，撑下去。”',
    wing_secret_note_es2: '1985年记录：“自1984年门卫遇害后，这间储藏室就被彻底封锁了。”',
    wing_secret_note_es4: '1984年教工密函：“门卫发现了地下室的契约，今晚绝不能让他离开。”',
    wing_secret_note_rc: '血色涂鸦：“即使午夜零点再次轮回，这间储藏室仍保存着记忆。”',
    wing_secret_note_fg: '电路图：“机关备用继电器就藏在食堂隔墙后面。”',
    wing_secret_note_wl: '学生字条：“金属储物柜后面藏着一处守夜人察觉不到的祈愿密龛。”',
  },
};
