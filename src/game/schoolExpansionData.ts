import { FloorZoneStyle, RoomDefinition, RoomDoor, RoomId, WorldProp } from '../types/game';

interface WingSecretConfig {
  secretRoom: RoomId;
  secretFlag: string;
  interactId: string;
  plaque?: string;
}

function createCutawayLounge(
  id: RoomId,
  floor: number,
  targetRoom: RoomId,
  targetX: number,
  targetY: number,
  labelKey: string,
  plaque: string,
  prefix: string,
  options: {
    backpackTier: 1 | 2;
    isSafeRoom?: boolean;
    ambientDarkness?: number;
    secretConfig?: WingSecretConfig;
  }
): RoomDefinition {
  const isTier2 = options.backpackTier === 2;
  const exitDoor: RoomDoor = {
    id: `${prefix}_exit`,
    x: 16,
    y: 5,
    w: 2,
    h: 1,
    targetRoom,
    targetX,
    targetY,
    labelKey,
    plaque,
  };

  const doors: RoomDoor[] = [exitDoor];
  const extraSecretProps: WorldProp[] = [];
  if (options.secretConfig) {
    doors.push({
      id: `${prefix}_to_secret`,
      x: 19,
      y: 5,
      w: 1,
      h: 1,
      targetRoom: options.secretConfig.secretRoom,
      targetX: 5,
      targetY: 7,
      secretFlag: options.secretConfig.secretFlag,
      labelKey: options.secretConfig.secretRoom,
      plaque: options.secretConfig.plaque ?? 'SEC',
    });
    extraSecretProps.push({
      id: `${prefix}_secret_trigger`,
      type: 'portrait_secret',
      x: 19,
      y: 5,
      w: 1,
      h: 1,
      solid: true,
      isSecretTrigger: true,
      interactId: options.secretConfig.interactId,
    });
  }

  return {
    id,
    floor,
    width: 22,
    height: 16,
    floorStyle: 'wood',
    ambientDarkness: options.ambientDarkness ?? 0.84,
    isSafeRoom: options.isSafeRoom,
    spawnX: 16,
    spawnY: 6,
    cutoutBlocks: [
      { x: 1, y: 1, w: 7, h: 4 },
      { x: 15, y: 1, w: 6, h: 4 },
    ],
    floorZones: [
      { x: 1, y: 5, w: 5, h: 10, style: 'checker' },
      { x: 8, y: 1, w: 7, h: 5, style: 'carpet_dots' },
      { x: 6, y: 5, w: 15, h: 10, style: 'wood' },
    ],
    lights: [
      { x: 11, y: 3, radius: 170, color: 'rgba(251, 191, 36, 0.25)' },
      { x: 14, y: 10, radius: 185, color: 'rgba(248, 180, 110, 0.22)', flicker: true },
      { x: 3, y: 8, radius: 150, color: 'rgba(186, 230, 253, 0.20)' },
    ],
    doors,
    props: [
      // Recessed upper alcove (dotted carpet + blinds + bed + lamp + folding screen)
      { id: `${prefix}_blinds`, type: 'window_blinds', x: 10, y: 0, w: 3, h: 1, solid: true, interactId: `exp_blinds_${prefix}` },
      { id: `${prefix}_lamp`, type: 'nightstand_lamp', x: 8, y: 1, w: 1, h: 1, solid: true },
      { id: `${prefix}_bed`, type: 'bed', x: 9, y: 1, w: 2, h: 2, solid: true },
      { id: `${prefix}_mirror`, type: 'mirror', x: 12, y: 1, w: 1, h: 1, solid: true, interactId: 'inspect_mirror' },
      { id: `${prefix}_dresser`, type: 'desk', x: 13, y: 1, w: 1, h: 2, solid: true },
      { id: `${prefix}_screen`, type: 'folding_screen', x: 8, y: 5, w: 3, h: 1, solid: true },
      { id: `${prefix}_pouf_alcove`, type: 'pouf_stool', x: 13, y: 5, w: 1, h: 1, solid: true },
      {
        id: `${prefix}_backpack`,
        type: 'backpack_pickup',
        x: 14,
        y: 3,
        w: 1,
        h: 1,
        solid: false,
        interactId: isTier2 ? `exp_backpack_2_${prefix}` : `exp_backpack_1_${prefix}`,
      },
      // Left checker kitchenette zone
      { id: `${prefix}_fridge`, type: 'refrigerator', x: 2, y: 5, w: 1, h: 2, solid: true, interactId: `exp_bento_${prefix}` },
      { id: `${prefix}_counter`, type: 'kitchen_counter', x: 3, y: 5, w: 2, h: 1, solid: true, interactId: `exp_coffee_${prefix}` },
      { id: `${prefix}_vending`, type: 'vending_machine', x: 1, y: 9, w: 1, h: 2, solid: true, interactId: `exp_soda_${prefix}` },
      { id: `${prefix}_plant_kit`, type: 'potted_plant', x: 6, y: 5, w: 1, h: 1, solid: true },
      { id: `${prefix}_mat`, type: 'welcome_mat', x: 6, y: 14, w: 2, h: 1, solid: false },
      // Right wood living lounge (entry door mat, posters, patterned rug, crimson sofa, coffee table, CRT TV)
      { id: `${prefix}_entry_mat`, type: 'welcome_mat', x: 16, y: 6, w: 2, h: 1, solid: false },
      { id: `${prefix}_rug`, type: 'patterned_rug', x: 12, y: 9, w: 5, h: 4, solid: false },
      { id: `${prefix}_sofa`, type: 'sofa_crimson', x: 12, y: 8, w: 4, h: 1, solid: true, interactId: `exp_sofa_${prefix}` },
      { id: `${prefix}_coffee_tbl`, type: 'coffee_table', x: 13, y: 10, w: 2, h: 1, solid: true },
      { id: `${prefix}_tv`, type: 'tv_console', x: 13, y: 12, w: 2, h: 1, solid: true, interactId: `exp_tv_${prefix}` },
      { id: `${prefix}_pouf_sofa`, type: 'pouf_stool', x: 11, y: 11, w: 1, h: 1, solid: true },
      { id: `${prefix}_plant_r`, type: 'potted_plant', x: 19, y: 13, w: 1, h: 1, solid: true },
      { id: `${prefix}_poster_1`, type: 'wall_poster', x: 18, y: 4, w: 1, h: 1, solid: false, interactId: `exp_poster_${prefix}` },
      { id: `${prefix}_poster_2`, type: 'wall_poster', x: 19, y: 4, w: 1, h: 1, solid: false, interactId: `exp_poster_${prefix}` },
      { id: `${prefix}_locker`, type: 'locker_hide', x: 19, y: 8, w: 1, h: 2, solid: true, isHideSpot: true, interactId: 'hide_locker' },
      ...extraSecretProps,
    ],
  };
}

function createCutawayCafeteria(
  id: RoomId,
  floor: number,
  doors: RoomDoor[],
  prefix: string,
  options: {
    backpackTier?: 1 | 2;
    ambientDarkness?: number;
    secretConfig?: WingSecretConfig;
  } = {}
): RoomDefinition {
  const tier = options.backpackTier ?? 1;
  const bottomStart = doors[0].y >= 13;
  const fullDoors = [...doors];
  const extraSecretProps: WorldProp[] = [];

  if (options.secretConfig) {
    fullDoors.push({
      id: `${prefix}_to_secret`,
      x: 17,
      y: 1,
      w: 1,
      h: 1,
      targetRoom: options.secretConfig.secretRoom,
      targetX: 6,
      targetY: 7,
      secretFlag: options.secretConfig.secretFlag,
      labelKey: options.secretConfig.secretRoom,
      plaque: options.secretConfig.plaque ?? 'SEC',
    });
    extraSecretProps.push({
      id: `${prefix}_secret_trigger`,
      type: 'bookshelf_secret',
      x: 17,
      y: 1,
      w: 1,
      h: 1,
      solid: true,
      isSecretTrigger: true,
      interactId: options.secretConfig.interactId,
    });
  }

  return {
    id,
    floor,
    width: 24,
    height: 16,
    floorStyle: 'wood',
    ambientDarkness: options.ambientDarkness ?? 0.85,
    spawnX: doors[0].x + 1,
    spawnY: bottomStart ? 13 : 3,
    cutoutBlocks: [{ x: 19, y: 1, w: 4, h: 3 }],
    floorZones: [
      { x: 1, y: 1, w: 7, h: 14, style: 'checker' },
      { x: 8, y: 1, w: 15, h: 14, style: 'wood' },
      { x: 10, y: 1, w: 4, h: 3, style: 'tile' },
    ],
    lights: [
      { x: 5, y: 6, radius: 170, color: 'rgba(186, 230, 253, 0.22)' },
      { x: 14, y: 8, radius: 205, color: 'rgba(253, 224, 71, 0.22)', flicker: true },
    ],
    doors: fullDoors,
    props: [
      { id: `${prefix}_fridge_1`, type: 'refrigerator', x: 2, y: 1, w: 1, h: 2, solid: true, interactId: `exp_bento_${prefix}` },
      { id: `${prefix}_fridge_2`, type: 'refrigerator', x: 3, y: 1, w: 1, h: 2, solid: true, interactId: `exp_fridge_${prefix}` },
      { id: `${prefix}_counter_top`, type: 'kitchen_counter', x: 5, y: 1, w: 3, h: 1, solid: true, interactId: `exp_coffee_${prefix}` },
      { id: `${prefix}_counter_bar`, type: 'kitchen_counter', x: 6, y: 5, w: 1, h: 4, solid: true, interactId: `exp_coffee_b_${prefix}` },
      { id: `${prefix}_vending_1`, type: 'vending_machine', x: 1, y: 10, w: 1, h: 2, solid: true, interactId: `exp_soda_${prefix}` },
      { id: `${prefix}_snack_crate`, type: 'crate', x: 2, y: 13, w: 2, h: 1, solid: true, interactId: `exp_snack_${prefix}` },
      { id: `${prefix}_mat`, type: 'welcome_mat', x: 11, y: bottomStart ? 13 : 2, w: 2, h: 1, solid: false },
      { id: `${prefix}_table_1`, type: 'cafeteria_table', x: 10, y: 5, w: 3, h: 2, solid: true },
      { id: `${prefix}_table_2`, type: 'cafeteria_table', x: 16, y: 5, w: 3, h: 2, solid: true },
      { id: `${prefix}_table_3`, type: 'cafeteria_table', x: 10, y: 10, w: 3, h: 2, solid: true },
      { id: `${prefix}_table_4`, type: 'cafeteria_table', x: 16, y: 10, w: 3, h: 2, solid: true },
      { id: `${prefix}_rug`, type: 'patterned_rug', x: 19, y: 11, w: 3, h: 3, solid: false },
      { id: `${prefix}_sofa`, type: 'sofa_crimson', x: 19, y: 10, w: 3, h: 1, solid: true, interactId: `exp_sofa_${prefix}` },
      { id: `${prefix}_plant_1`, type: 'potted_plant', x: 9, y: 1, w: 1, h: 1, solid: true },
      { id: `${prefix}_plant_2`, type: 'potted_plant', x: 21, y: 13, w: 1, h: 1, solid: true },
      { id: `${prefix}_poster`, type: 'wall_poster', x: 15, y: 1, w: 1, h: 1, solid: false, interactId: `exp_poster_${prefix}` },
      {
        id: `${prefix}_backpack`,
        type: 'backpack_pickup',
        x: 15,
        y: 2,
        w: 1,
        h: 1,
        solid: false,
        interactId: tier === 2 ? `exp_backpack_2_${prefix}` : `exp_backpack_1_${prefix}`,
      },
      { id: `${prefix}_locker_hide`, type: 'locker_hide', x: 20, y: 4, w: 1, h: 2, solid: true, isHideSpot: true, interactId: 'hide_locker' },
      ...extraSecretProps,
    ],
  };
}

function createLockerHall(
  id: RoomId,
  floor: number,
  doors: RoomDoor[],
  prefix: string,
  backpackTier: 1 | 2 = 1,
  secretConfig?: WingSecretConfig
): RoomDefinition {
  const fullDoors = [...doors];
  const extraSecretProps: WorldProp[] = [];

  if (secretConfig) {
    fullDoors.push({
      id: `${prefix}_to_secret`,
      x: 17,
      y: 1,
      w: 1,
      h: 1,
      targetRoom: secretConfig.secretRoom,
      targetX: 6,
      targetY: 7,
      secretFlag: secretConfig.secretFlag,
      labelKey: secretConfig.secretRoom,
      plaque: secretConfig.plaque ?? 'SEC',
    });
    extraSecretProps.push({
      id: `${prefix}_secret_trigger`,
      type: 'locker_secret',
      x: 17,
      y: 1,
      w: 1,
      h: 1,
      solid: true,
      isSecretTrigger: true,
      interactId: secretConfig.interactId,
    });
  }

  return {
    id,
    floor,
    width: 24,
    height: 15,
    floorStyle: 'tile',
    ambientDarkness: 0.87,
    spawnX: doors[0].x <= 2 ? 3 : doors[0].x + 1,
    spawnY: doors[0].y <= 2 ? 3 : doors[0].y,
    cutoutBlocks: [
      { x: 1, y: 1, w: 4, h: 2 },
      { x: 19, y: 11, w: 4, h: 3 },
    ],
    floorZones: [
      { x: 1, y: 1, w: 22, h: 13, style: 'tile' },
      { x: 3, y: 5, w: 17, h: 4, style: 'carpet_dots' },
      { x: 16, y: 1, w: 7, h: 5, style: 'wood' },
    ],
    lights: [
      { x: 8, y: 7, radius: 165, color: 'rgba(147, 197, 253, 0.20)', flicker: true },
      { x: 18, y: 4, radius: 165, color: 'rgba(251, 191, 36, 0.22)' },
    ],
    doors: fullDoors,
    props: [
      { id: `${prefix}_lock_1`, type: 'locker', x: 6, y: 1, w: 3, h: 1, solid: true },
      { id: `${prefix}_lock_hide_1`, type: 'locker_hide', x: 9, y: 1, w: 1, h: 1, solid: true, isHideSpot: true, interactId: 'hide_locker' },
      { id: `${prefix}_fountain`, type: 'water_fountain', x: 14, y: 1, w: 1, h: 1, solid: true },
      { id: `${prefix}_fire`, type: 'fire_cabinet', x: 15, y: 1, w: 1, h: 1, solid: true },
      { id: `${prefix}_sofa`, type: 'sofa_crimson', x: 18, y: 2, w: 3, h: 1, solid: true, interactId: `exp_sofa_${prefix}` },
      { id: `${prefix}_coffee`, type: 'coffee_table', x: 19, y: 4, w: 2, h: 1, solid: true },
      { id: `${prefix}_vending`, type: 'vending_machine', x: 21, y: 7, w: 1, h: 2, solid: true, interactId: `exp_soda_${prefix}` },
      { id: `${prefix}_mid_lock_1`, type: 'locker', x: 5, y: 6, w: 4, h: 1, solid: true },
      { id: `${prefix}_mid_lock_2`, type: 'locker', x: 11, y: 6, w: 4, h: 1, solid: true },
      { id: `${prefix}_mid_lock_3`, type: 'locker', x: 5, y: 9, w: 4, h: 1, solid: true },
      { id: `${prefix}_mid_lock_4`, type: 'locker', x: 11, y: 9, w: 4, h: 1, solid: true },
      { id: `${prefix}_lock_hide_2`, type: 'locker_hide', x: 16, y: 12, w: 1, h: 1, solid: true, isHideSpot: true, interactId: 'hide_locker' },
      { id: `${prefix}_crate`, type: 'crate', x: 7, y: 12, w: 2, h: 1, solid: true, interactId: `exp_snack_${prefix}` },
      {
        id: `${prefix}_backpack`,
        type: 'backpack_pickup',
        x: 17,
        y: 3,
        w: 1,
        h: 1,
        solid: false,
        interactId: backpackTier === 2 ? `exp_backpack_2_${prefix}` : `exp_backpack_1_${prefix}`,
      },
      { id: `${prefix}_plant_1`, type: 'potted_plant', x: 5, y: 3, w: 1, h: 1, solid: true },
      { id: `${prefix}_plant_2`, type: 'potted_plant', x: 2, y: 12, w: 1, h: 1, solid: true },
      { id: `${prefix}_poster`, type: 'wall_poster', x: 3, y: 3, w: 1, h: 1, solid: false, interactId: `exp_poster_${prefix}` },
      ...extraSecretProps,
    ],
  };
}

function createWingSecretRoom(
  id: RoomId,
  floor: number,
  returnRoom: RoomId,
  returnX: number,
  returnY: number,
  returnLabelKey: string,
  prefix: string,
  noteInteractId: string,
  style: {
    floorStyle: FloorZoneStyle;
    zoneStyle: FloorZoneStyle;
    lightColor: string;
    extraLootInteractId: string;
    isSafeRoom?: boolean;
  }
): RoomDefinition {
  return {
    id,
    floor,
    width: 12,
    height: 10,
    floorStyle: style.floorStyle,
    ambientDarkness: 0.78,
    isSafeRoom: style.isSafeRoom ?? true,
    spawnX: 6,
    spawnY: 7,
    floorZones: [
      { x: 1, y: 1, w: 10, h: 8, style: style.floorStyle },
      { x: 3, y: 2, w: 6, h: 5, style: style.zoneStyle },
    ],
    lights: [
      { x: 6, y: 4, radius: 185, color: style.lightColor, flicker: true },
      { x: 2, y: 2, radius: 110, color: 'rgba(253, 186, 116, 0.24)' },
    ],
    doors: [
      {
        id: `${prefix}_back`,
        x: 5,
        y: 8,
        w: 2,
        h: 1,
        targetRoom: returnRoom,
        targetX: returnX,
        targetY: returnY,
        labelKey: returnLabelKey,
        plaque: 'SAIR',
      },
    ],
    props: [
      { id: `${prefix}_carpet`, type: 'patterned_rug', x: 4, y: 3, w: 4, h: 4, solid: false },
      { id: `${prefix}_note`, type: 'candle_table', x: 5, y: 3, w: 2, h: 1, solid: true, interactId: noteInteractId },
      { id: `${prefix}_med`, type: 'medicine_cabinet', x: 2, y: 1, w: 2, h: 1, solid: true, interactId: `wing_sec_med_${prefix}` },
      { id: `${prefix}_food`, type: 'refrigerator', x: 9, y: 1, w: 1, h: 2, solid: true, interactId: style.extraLootInteractId },
      { id: `${prefix}_crate`, type: 'crate', x: 2, y: 6, w: 2, h: 1, solid: true, interactId: `exp_snack_${prefix}` },
      { id: `${prefix}_plant`, type: 'potted_plant', x: 9, y: 6, w: 1, h: 1, solid: true },
      { id: `${prefix}_lamp`, type: 'nightstand_lamp', x: 1, y: 1, w: 1, h: 1, solid: true },
      { id: `${prefix}_locker`, type: 'locker_hide', x: 10, y: 4, w: 1, h: 1, solid: true, isHideSpot: true, interactId: 'hide_locker' },
    ],
  };
}

export const EXPANSION_ROOMS: Record<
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
  | 'wl_secret_locker_shrine',
  RoomDefinition
> = {
  cafeteria: createCutawayCafeteria(
    'cafeteria',
    1,
    [
      { id: 'caf_to_atrium', x: 11, y: 1, w: 2, h: 1, targetRoom: 'atrium', targetX: 5, targetY: 13, labelKey: 'atrium', plaque: 'ÁTRIO' },
      { id: 'caf_to_locker', x: 22, y: 7, w: 1, h: 2, targetRoom: 'locker_hall', targetX: 3, targetY: 7, labelKey: 'locker_hall', plaque: 'CAC' },
    ],
    'main_caf',
    {
      backpackTier: 1,
      ambientDarkness: 0.84,
      secretConfig: {
        secretRoom: 'secret_cafeteria_pantry',
        secretFlag: 'secret_wing_cafeteria',
        interactId: 'wing_secret_trigger_main',
      },
    }
  ),

  secret_cafeteria_pantry: createWingSecretRoom(
    'secret_cafeteria_pantry',
    1,
    'cafeteria',
    17,
    3,
    'cafeteria',
    'sec_main_caf',
    'wing_secret_note_main',
    {
      floorStyle: 'checker',
      zoneStyle: 'wood',
      lightColor: 'rgba(251, 191, 36, 0.28)',
      extraLootInteractId: 'exp_bento_sec_main',
    }
  ),

  locker_hall: createLockerHall(
    'locker_hall',
    1,
    [
      { id: 'lock_to_atrium', x: 11, y: 1, w: 2, h: 1, targetRoom: 'atrium', targetX: 16, targetY: 13, labelKey: 'atrium', plaque: 'ÁTRIO' },
      { id: 'lock_to_caf', x: 1, y: 7, w: 1, h: 2, targetRoom: 'cafeteria', targetX: 20, targetY: 7, labelKey: 'cafeteria', plaque: 'CANT' },
    ],
    'main_lock',
    1
  ),

  student_lounge: createCutawayLounge(
    'student_lounge',
    2,
    'f2_corridor',
    19,
    7,
    'f2_corridor',
    '2F',
    'main_lng',
    { backpackTier: 2, ambientDarkness: 0.82 }
  ),

  ls_cafeteria: createCutawayCafeteria(
    'ls_cafeteria',
    1,
    [{ id: 'ls_caf_to_corr', x: 11, y: 1, w: 2, h: 1, targetRoom: 'ls_corridor', targetX: 13, targetY: 13, labelKey: 'ls_corridor', plaque: '1F' }],
    'ls_caf',
    {
      backpackTier: 1,
      ambientDarkness: 0.86,
      secretConfig: {
        secretRoom: 'secret_ls_cold_storage',
        secretFlag: 'ls_sec_wing_cold',
        interactId: 'wing_secret_trigger_ls',
      },
    }
  ),

  secret_ls_cold_storage: createWingSecretRoom(
    'secret_ls_cold_storage',
    1,
    'ls_cafeteria',
    17,
    3,
    'ls_cafeteria',
    'sec_ls_cold',
    'wing_secret_note_ls',
    {
      floorStyle: 'tile',
      zoneStyle: 'checker',
      lightColor: 'rgba(147, 197, 253, 0.28)',
      extraLootInteractId: 'exp_coffee_sec_ls',
    }
  ),

  ls_student_lounge: createCutawayLounge(
    'ls_student_lounge',
    2,
    'ls_f2_hall',
    5,
    11,
    'ls_f2_hall',
    '2F',
    'ls_lng',
    { backpackTier: 2, ambientDarkness: 0.85 }
  ),

  rc_cafeteria: createCutawayCafeteria(
    'rc_cafeteria',
    1,
    [{ id: 'rc_caf_to_corr', x: 11, y: 14, w: 2, h: 1, targetRoom: 'rc_corridor', targetX: 17, targetY: 3, labelKey: 'rc_corridor', plaque: 'COR' }],
    'rc_caf',
    {
      backpackTier: 1,
      ambientDarkness: 0.88,
      secretConfig: {
        secretRoom: 'rc_secret_pantry',
        secretFlag: 'rc_secret_wing_pantry',
        interactId: 'wing_secret_trigger_rc',
      },
    }
  ),

  rc_secret_pantry: createWingSecretRoom(
    'rc_secret_pantry',
    1,
    'rc_cafeteria',
    17,
    3,
    'rc_cafeteria',
    'sec_rc_pan',
    'wing_secret_note_rc',
    {
      floorStyle: 'checker',
      zoneStyle: 'carpet_dots',
      lightColor: 'rgba(248, 113, 113, 0.28)',
      extraLootInteractId: 'exp_soda_sec_rc',
    }
  ),

  rc_lounge: createCutawayLounge(
    'rc_lounge',
    1,
    'rc_corridor',
    18,
    10,
    'rc_corridor',
    'COR',
    'rc_lng',
    { backpackTier: 2, ambientDarkness: 0.88 }
  ),

  fg_cafeteria: createCutawayCafeteria(
    'fg_cafeteria',
    1,
    [{ id: 'fg_caf_to_west', x: 11, y: 1, w: 2, h: 1, targetRoom: 'fg_west_corridor', targetX: 14, targetY: 10, labelKey: 'fg_west_corridor', plaque: 'OES' }],
    'fg_caf',
    {
      backpackTier: 1,
      ambientDarkness: 0.87,
      secretConfig: {
        secretRoom: 'fg_secret_kitchen_control',
        secretFlag: 'fg_secret_wing_control',
        interactId: 'wing_secret_trigger_fg',
      },
    }
  ),

  fg_secret_kitchen_control: createWingSecretRoom(
    'fg_secret_kitchen_control',
    1,
    'fg_cafeteria',
    17,
    3,
    'fg_cafeteria',
    'sec_fg_ctrl',
    'wing_secret_note_fg',
    {
      floorStyle: 'tile',
      zoneStyle: 'checker',
      lightColor: 'rgba(250, 204, 21, 0.25)',
      extraLootInteractId: 'exp_coffee_sec_fg',
    }
  ),

  wl_locker_wing: createLockerHall(
    'wl_locker_wing',
    1,
    [{ id: 'wl_lock_to_wing1', x: 11, y: 1, w: 2, h: 1, targetRoom: 'wl_main_wing_1', targetX: 11, targetY: 10, labelKey: 'wl_main_wing_1', plaque: 'ALA 1' }],
    'wl_lock',
    1,
    {
      secretRoom: 'wl_secret_locker_shrine',
      secretFlag: 'wl_secret_wing_shrine',
      interactId: 'wing_secret_trigger_wl',
    }
  ),

  wl_secret_locker_shrine: createWingSecretRoom(
    'wl_secret_locker_shrine',
    1,
    'wl_locker_wing',
    17,
    2,
    'wl_locker_wing',
    'sec_wl_shrine',
    'wing_secret_note_wl',
    {
      floorStyle: 'marble',
      zoneStyle: 'carpet_dots',
      lightColor: 'rgba(186, 230, 253, 0.28)',
      extraLootInteractId: 'exp_bento_sec_wl',
    }
  ),

  wl_student_lounge: createCutawayLounge(
    'wl_student_lounge',
    2,
    'wl_main_wing_2',
    5,
    10,
    'wl_main_wing_2',
    'ALA 2',
    'wl_lng',
    { backpackTier: 2, ambientDarkness: 0.85 }
  ),

  es_rest_alcove: createCutawayLounge(
    'es_rest_alcove',
    3,
    'es_f3_lounge',
    11,
    12,
    'es_f3_lounge',
    'P3',
    'es_lng',
    {
      backpackTier: 1,
      isSafeRoom: true,
      ambientDarkness: 0.74,
      secretConfig: {
        secretRoom: 'es_secret_lounge_nook',
        secretFlag: 'es_secret_wing_nook',
        interactId: 'wing_secret_trigger_es',
      },
    }
  ),

  es_secret_lounge_nook: createWingSecretRoom(
    'es_secret_lounge_nook',
    3,
    'es_rest_alcove',
    19,
    7,
    'es_rest_alcove',
    'sec_es_nook',
    'wing_secret_note_es',
    {
      floorStyle: 'wood',
      zoneStyle: 'carpet_dots',
      lightColor: 'rgba(216, 180, 254, 0.28)',
      extraLootInteractId: 'exp_bento_sec_es',
    }
  ),

  es2_cafeteria: createCutawayCafeteria(
    'es2_cafeteria',
    1,
    [{ id: 'es2_caf_to_atr', x: 11, y: 1, w: 2, h: 1, targetRoom: 'es2_atrium', targetX: 14, targetY: 12, labelKey: 'es2_atrium', plaque: '1985' }],
    'es2_caf',
    {
      backpackTier: 1,
      ambientDarkness: 0.86,
      secretConfig: {
        secretRoom: 'es2_secret_pantry',
        secretFlag: 'es2_secret_wing_pantry',
        interactId: 'wing_secret_trigger_es2',
      },
    }
  ),

  es2_secret_pantry: createWingSecretRoom(
    'es2_secret_pantry',
    1,
    'es2_cafeteria',
    17,
    3,
    'es2_cafeteria',
    'sec_es2_pan',
    'wing_secret_note_es2',
    {
      floorStyle: 'checker',
      zoneStyle: 'wood',
      lightColor: 'rgba(253, 186, 116, 0.26)',
      extraLootInteractId: 'exp_coffee_sec_es2',
    }
  ),

  es4_lounge: createCutawayLounge(
    'es4_lounge',
    1,
    'es4_atrium',
    17,
    12,
    'es4_atrium',
    '1984',
    'es4_lng',
    {
      backpackTier: 1,
      ambientDarkness: 0.85,
      secretConfig: {
        secretRoom: 'es4_secret_lounge_archive',
        secretFlag: 'es4_secret_wing_archive',
        interactId: 'wing_secret_trigger_es4',
      },
    }
  ),

  es4_secret_lounge_archive: createWingSecretRoom(
    'es4_secret_lounge_archive',
    1,
    'es4_lounge',
    19,
    7,
    'es4_lounge',
    'sec_es4_arch',
    'wing_secret_note_es4',
    {
      floorStyle: 'wood',
      zoneStyle: 'marble',
      lightColor: 'rgba(251, 146, 60, 0.25)',
      extraLootInteractId: 'exp_coffee_sec_es4',
    }
  ),
};

function appendDoorsAndProps(
  room: RoomDefinition,
  extraDoors: RoomDoor[],
  extraProps: WorldProp[],
  floorZones?: RoomDefinition['floorZones']
): RoomDefinition {
  const existingDoorIds = new Set(room.doors.map((d) => d.id));
  const existingPropIds = new Set(room.props.map((p) => p.id));
  return {
    ...room,
    floorZones: floorZones ?? room.floorZones,
    doors: [...room.doors, ...extraDoors.filter((d) => !existingDoorIds.has(d.id))],
    props: [...room.props, ...extraProps.filter((p) => !existingPropIds.has(p.id))],
  };
}

export function applySchoolExpansion(
  baseRooms: Record<Exclude<RoomId, keyof typeof EXPANSION_ROOMS>, RoomDefinition>
): Record<RoomId, RoomDefinition> {
  const rooms: Record<RoomId, RoomDefinition> = {
    ...(baseRooms as Record<RoomId, RoomDefinition>),
    ...EXPANSION_ROOMS,
  };

  // Main School: Atrium <-> Cafeteria & Locker Hall, Floor 2 <-> Student Lounge
  rooms.atrium = appendDoorsAndProps(
    rooms.atrium,
    [
      { id: 'atrium_to_cafeteria', x: 4, y: 14, w: 2, h: 1, targetRoom: 'cafeteria', targetX: 11, targetY: 3, labelKey: 'cafeteria', plaque: 'CANT' },
      { id: 'atrium_to_locker_hall', x: 15, y: 14, w: 2, h: 1, targetRoom: 'locker_hall', targetX: 11, targetY: 3, labelKey: 'locker_hall', plaque: 'CAC' },
    ],
    [
      { id: 'atr_welcome_mat', type: 'welcome_mat', x: 10, y: 13, w: 2, h: 1, solid: false },
      { id: 'atr_potted_1', type: 'potted_plant', x: 2, y: 2, w: 1, h: 1, solid: true },
      { id: 'atr_vending', type: 'vending_machine', x: 19, y: 12, w: 1, h: 1, solid: true, interactId: 'exp_soda_atrium' },
    ],
    [
      { x: 1, y: 1, w: 20, h: 14, style: 'marble' },
      { x: 9, y: 4, w: 4, h: 9, style: 'wood' },
    ]
  );

  rooms.f2_corridor = appendDoorsAndProps(
    rooms.f2_corridor,
    [
      { id: 'f2_to_student_lounge', x: 19, y: 8, w: 2, h: 1, targetRoom: 'student_lounge', targetX: 16, targetY: 6, labelKey: 'student_lounge', plaque: 'CONV' },
    ],
    [
      { id: 'f2_potted_1', type: 'potted_plant', x: 3, y: 8, w: 1, h: 1, solid: true },
      { id: 'f2_poster_1', type: 'wall_poster', x: 11, y: 0, w: 1, h: 1, solid: false, interactId: 'exp_poster_f2' },
    ],
    [
      { x: 1, y: 1, w: 28, h: 8, style: 'wood' },
      { x: 3, y: 4, w: 24, h: 2, style: 'carpet_dots' },
    ]
  );

  rooms.f3_lounge = appendDoorsAndProps(
    rooms.f3_lounge,
    [],
    [
      { id: 'f3_sofa', type: 'sofa_crimson', x: 16, y: 3, w: 3, h: 1, solid: true, interactId: 'exp_sofa_f3' },
      { id: 'f3_potted', type: 'potted_plant', x: 19, y: 12, w: 1, h: 1, solid: true },
    ],
    [
      { x: 1, y: 1, w: 20, h: 14, style: 'marble' },
      { x: 4, y: 5, w: 14, h: 6, style: 'wood' },
    ]
  );

  // DLC 1: Lake Street
  rooms.ls_corridor = appendDoorsAndProps(
    rooms.ls_corridor,
    [
      { id: 'ls_corr_to_caf', x: 13, y: 14, w: 2, h: 1, targetRoom: 'ls_cafeteria', targetX: 11, targetY: 3, labelKey: 'ls_cafeteria', plaque: 'CANT' },
    ],
    [
      { id: 'ls_corr_vending', type: 'vending_machine', x: 19, y: 2, w: 1, h: 1, solid: true, interactId: 'exp_soda_ls_corr' },
    ]
  );

  rooms.ls_f2_hall = appendDoorsAndProps(
    rooms.ls_f2_hall,
    [
      { id: 'ls_f2_to_lounge', x: 4, y: 12, w: 2, h: 1, targetRoom: 'ls_student_lounge', targetX: 16, targetY: 6, labelKey: 'ls_student_lounge', plaque: 'CONV' },
    ],
    [
      { id: 'ls2_potted', type: 'potted_plant', x: 2, y: 11, w: 1, h: 1, solid: true },
    ]
  );

  // DLC 2: Red Curse
  rooms.rc_corridor = appendDoorsAndProps(
    rooms.rc_corridor,
    [
      { id: 'rc_corr_to_caf', x: 17, y: 1, w: 2, h: 1, targetRoom: 'rc_cafeteria', targetX: 11, targetY: 13, labelKey: 'rc_cafeteria', plaque: 'CANT' },
      { id: 'rc_corr_to_lounge', x: 18, y: 12, w: 2, h: 1, targetRoom: 'rc_lounge', targetX: 16, targetY: 6, labelKey: 'rc_lounge', plaque: 'CONV' },
    ],
    [
      { id: 'rc_corr_vending', type: 'vending_machine', x: 12, y: 1, w: 1, h: 1, solid: true, interactId: 'exp_soda_rc_corr' },
    ]
  );

  // DLC 3: Final Game
  rooms.fg_west_corridor = appendDoorsAndProps(
    rooms.fg_west_corridor,
    [
      { id: 'fg_west_to_caf', x: 14, y: 12, w: 2, h: 1, targetRoom: 'fg_cafeteria', targetX: 11, targetY: 3, labelKey: 'fg_cafeteria', plaque: 'CANT' },
    ],
    [
      { id: 'fg_west_vending', type: 'vending_machine', x: 3, y: 2, w: 1, h: 1, solid: true, interactId: 'exp_soda_fg_corr' },
    ]
  );

  // DLC 4: White Labyrinth
  rooms.wl_main_wing_1 = appendDoorsAndProps(
    rooms.wl_main_wing_1,
    [
      { id: 'wl_wing1_to_lockers', x: 10, y: 12, w: 2, h: 1, targetRoom: 'wl_locker_wing', targetX: 11, targetY: 3, labelKey: 'wl_locker_wing', plaque: 'CAC' },
    ],
    [
      { id: 'wl_w1_potted', type: 'potted_plant', x: 15, y: 11, w: 1, h: 1, solid: true },
    ]
  );

  rooms.wl_main_wing_2 = appendDoorsAndProps(
    rooms.wl_main_wing_2,
    [
      { id: 'wl_wing2_to_lounge', x: 4, y: 12, w: 2, h: 1, targetRoom: 'wl_student_lounge', targetX: 16, targetY: 6, labelKey: 'wl_student_lounge', plaque: 'CONV' },
    ],
    [
      { id: 'wl_w2_sofa', type: 'sofa_crimson', x: 15, y: 2, w: 3, h: 1, solid: true, interactId: 'exp_sofa_wl_w2' },
    ]
  );

  // Extra Stories 1, 2, 3
  rooms.es_f3_lounge = appendDoorsAndProps(
    rooms.es_f3_lounge,
    [
      { id: 'es_lounge_to_alcove', x: 10, y: 14, w: 2, h: 1, targetRoom: 'es_rest_alcove', targetX: 16, targetY: 6, labelKey: 'es_rest_alcove', plaque: 'CONV' },
    ],
    [
      { id: 'es_lounge_rug', type: 'patterned_rug', x: 15, y: 2, w: 3, h: 2, solid: false },
    ]
  );

  rooms.es2_atrium = appendDoorsAndProps(
    rooms.es2_atrium,
    [
      { id: 'es2_atrium_to_caf', x: 14, y: 14, w: 2, h: 1, targetRoom: 'es2_cafeteria', targetX: 11, targetY: 3, labelKey: 'es2_cafeteria', plaque: 'CANT' },
    ],
    [
      { id: 'es2_atr_mat', type: 'welcome_mat', x: 10, y: 13, w: 2, h: 1, solid: false },
    ],
    [
      { x: 1, y: 1, w: 20, h: 14, style: 'marble' },
      { x: 8, y: 6, w: 6, h: 7, style: 'carpet_dots' },
    ]
  );

  rooms.es4_atrium = appendDoorsAndProps(
    rooms.es4_atrium,
    [
      { id: 'es4_atrium_to_lounge', x: 17, y: 14, w: 2, h: 1, targetRoom: 'es4_lounge', targetX: 16, targetY: 6, labelKey: 'es4_lounge', plaque: 'CONV' },
    ],
    [
      { id: 'es4_atr_mat', type: 'welcome_mat', x: 10, y: 13, w: 2, h: 1, solid: false },
    ],
    [
      { x: 1, y: 1, w: 20, h: 14, style: 'marble' },
      { x: 8, y: 6, w: 6, h: 7, style: 'wood' },
    ]
  );

  // Extra Story 4 (Home Epilogue): Multi-zone cutaway texture!
  if (rooms.es5_home_downstairs) {
    rooms.es5_home_downstairs = appendDoorsAndProps(
      rooms.es5_home_downstairs,
      [],
      [
        { id: 'es5h_rug', type: 'patterned_rug', x: 2, y: 3, w: 6, h: 4, solid: false },
        { id: 'es5h_fridge', type: 'refrigerator', x: 15, y: 1, w: 1, h: 2, solid: true },
        { id: 'es5h_counter', type: 'kitchen_counter', x: 12, y: 1, w: 3, h: 1, solid: true },
        { id: 'es5h_plant', type: 'potted_plant', x: 1, y: 11, w: 1, h: 1, solid: true },
      ],
      [
        { x: 1, y: 1, w: 10, h: 12, style: 'wood' },
        { x: 11, y: 1, w: 6, h: 12, style: 'checker' },
      ]
    );
  }

  return rooms;
}
