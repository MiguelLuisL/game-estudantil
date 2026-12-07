export type Language = 'pt-PT' | 'pt-BR' | 'es' | 'fr' | 'en' | 'it' | 'zh-CN';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'nightmare';

export type ControlMode = 'keyboard' | 'touch' | 'gamepad';

export type ControlAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'interact'
  | 'sprint'
  | 'inventory'
  | 'pause'
  | 'shoot';

export interface InputBindings {
  keyboard: Record<ControlAction, string>;
  gamepad: Record<ControlAction, number>;
}

export type DeviceLayout = 'smartphone' | 'tablet' | 'pc';

export type Gender = 'male' | 'female';

export type MinigameId =
  | 'kart3d'
  | 'candy_hunt'
  | 'spooky_tetris'
  | 'endless_runner'
  | 'angry_haunt'
  | 'slender_library'
  | 'time_aparcer_1984'
  | 'crishdoom';

export type DlcChapterId =
  | 'dlc_lake_street'
  | 'dlc_red_curse'
  | 'dlc_final_game'
  | 'dlc_white_labyrinth';

export type ExtraChapterId =
  | 'extra_yumo_request'
  | 'extra_missing_1985'
  | 'extra_year_1984'
  | 'extra_the_move';

export type ScreenState =
  | 'LANGUAGE_SELECT'
  | 'TITLE'
  | 'MAIN_MENU'
  | 'DLC_MENU'
  | 'LILY_DLC_GAME'
  | 'EXTRA_MENU'
  | 'OPTIONS'
  | 'CHARACTER_SELECT'
  | 'MINIGAMES_MENU'
  | 'MINIGAME_PLAY'
  | 'PLAYING'
  | 'PAUSED'
  | 'ENDING'
  | 'GAME_OVER'
  | 'EXITED';

export type EndingId = 'good' | 'neutral' | 'bad' | 'secret' | 'sacrifice';

export type RoomId =
  | 'atrium'
  | 'classroom'
  | 'library'
  | 'lab'
  | 'infirmary'
  | 'director'
  | 'courtyard'
  | 'basement'
  | 'secret_storage'
  | 'secret_archive'
  | 'secret_alchemy'
  | 'secret_sanctuary'
  | 'secret_chapel'
  | 'secret_crypt'
  | 'secret_smartphone'
  // Piso 2
  | 'f2_corridor'
  | 'f2_art_room'
  | 'f2_music_archive'
  | 'secret_f2_atelier'
  // Piso 3 (Yumo sanctuary & tragedy)
  | 'f3_lounge'
  | 'f3_dormitory'
  | 'f3_archive_north'
  | 'f3_council_room'
  | 'f3_fountain_hall'
  | 'secret_f3_sword'
  | 'secret_f3_yumo'
  // Piso 4
  | 'f4_hallway'
  | 'f4_observatory'
  | 'f4_theater'
  | 'f4_library'
  | 'secret_f4_mirrors'
  | 'secret_f4_knight'
  | 'past_1984'
  // Piso 5 (Exit key location)
  | 'f5_gallery'
  | 'f5_archive_vault'
  | 'f5_clock_hall'
  | 'secret_f5_sacristy'
  // Piso 6 (Attic & Belfry)
  | 'f6_attic'
  | 'f6_belfry'
  | 'secret_f6_reliquary'
  // DLC 1: A Maldição da Loira (20 Pisos)
  | 'ls_entrance'
  | 'ls_corridor'
  | 'ls_classroom'
  | 'ls_f1_lab'
  | 'ls_infirmary'
  | 'ls_library'
  | 'ls_art_wing'
  | 'ls_bathroom'
  | 'ls_f2_hall'
  | 'ls_f2_bathroom'
  | 'ls_f3_hall'
  | 'ls_past_memory'
  | 'ls_f4_hall'
  | 'ls_womens_bathroom'
  | 'ls_f5_lab'
  | 'ls_f6_dorms'
  | 'ls_f7_clock'
  | 'ls_f8_flooded'
  | 'ls_f9_theater'
  | 'ls_f10_chapel'
  | 'ls_f11_portraits'
  | 'ls_f12_observatory'
  | 'ls_f13_ward'
  | 'ls_f14_mirrors'
  | 'ls_f15_council'
  | 'ls_f16_power'
  | 'ls_f17_belfry'
  | 'ls_f18_ritual_hall'
  | 'ls_f19_antechamber'
  | 'ls_f20_mirror_sanctum'
  | 'secret_ls_boiler'
  | 'secret_ls_bath_crypt'
  | 'secret_ls_archive'
  | 'secret_ls_chapel'
  | 'secret_ls_vault'
  // História Extra — Capítulo 1: O Pedido de Yumo (Piso 3 + Biblioteca Oculta 9 Pisos)
  | 'es_f3_lounge'
  | 'es_f3_dormitory'
  | 'es_f3_archive_north'
  | 'es_lib_1'
  | 'es_lib_2'
  | 'es_lib_3'
  | 'es_lib_4'
  | 'es_lib_5'
  | 'es_lib_6'
  | 'es_lib_7'
  | 'es_lib_8'
  | 'es_lib_9'
  | 'es_secret_scriptorium'
  | 'es_secret_vault'
  | 'es_secret_sanctum'
  | 'es_secret_tear_room'
  // História Extra — Capítulo 2: Desaparecido de 1985 (Memória P&B · 26 Out 1985)
  | 'es2_atrium'
  | 'es2_classroom'
  | 'es2_library'
  | 'es2_courtyard_annex'
  | 'es2_infirmary'
  | 'es2_boiler_annex'
  | 'es2_archive_west'
  | 'es2_janitor_quarters'
  | 'es2_director'
  | 'es2_secret_counselor'
  | 'es2_secret_attendance'
  | 'es2_secret_west_vault'
  | 'es2_secret_ritual_cellar'
  | 'es2_f2_corridor'
  | 'es2_f2_study'
  // História Extra — Capítulo 3: Ano de 1984 (1.º Desaparecido: Mateus · Outono 1984)
  | 'es4_atrium'
  | 'es4_classroom'
  | 'es4_archive'
  | 'es4_secret_vestry'
  | 'es4_director'
  | 'es4_secret_oratory'
  | 'es4_basement'
  | 'es4_f2_hall'
  | 'es4_art_storage'
  | 'es4_f3_hall'
  | 'es4_secret_sanctum'
  | 'es4_f4_gallery'
  // História Extra — Capítulo 4: A Mudança (Lake Street / Duelo RPG / Casa de Manhã)
  | 'es5_f2_hall'
  | 'es5_home_upstairs'
  | 'es5_home_downstairs'
  // DLC 2: A Maldição de Vermelho (Re/Member · Busca pelo Corpo)
  | 'rc_chapel'
  | 'rc_corridor'
  | 'rc_library'
  | 'rc_gym'
  | 'rc_science_lab'
  | 'rc_pool'
  | 'rc_infirmary'
  | 'rc_rooftop'
  | 'rc_secret_crypt'
  | 'rc_secret_archive'
  | 'rc_secret_boiler'
  // DLC 3: Jogo Final (Saw · Escola S. Julião, Portugal)
  | 'fg_foyer'
  | 'fg_west_corridor'
  | 'fg_trial_class'
  | 'fg_secret_archive'
  | 'fg_basement_traps'
  | 'fg_secret_workshop'
  | 'fg_east_corridor'
  | 'fg_gas_lab'
  | 'fg_gym_arena'
  | 'fg_secret_locker_room'
  | 'fg_teacher_chamber'
  | 'fg_janitor_lair'
  // DLC 4: Labirinto da Noite Branca (White Day · Siko & Milita)
  | 'wl_main_foyer'
  | 'wl_main_wing_1'
  | 'wl_art_classroom'
  | 'wl_sculpture_studio'
  | 'wl_secret_atelier'
  | 'wl_main_wing_2'
  | 'wl_infirmary'
  | 'wl_fountain_pool'
  | 'wl_secret_mirror_hall'
  | 'wl_auditorium'
  | 'wl_secret_boiler_vault'
  | 'wl_boiler_basement'
  | 'wl_inner_sanctum'
  // Expansão Escolar Multi-Zona (Cantina, Convívio, Cacifos & Alas DLC/Extra)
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
  // Novas Salas Secretas das Novas Alas (Todas as Campanhas)
  | 'secret_cafeteria_pantry'
  | 'secret_ls_cold_storage'
  | 'es_secret_lounge_nook'
  | 'es2_secret_pantry'
  | 'es4_secret_lounge_archive'
  | 'rc_secret_pantry'
  | 'fg_secret_kitchen_control'
  | 'wl_secret_locker_shrine'
  // Novas Áreas Escolares HD & Segredos (Escola Principal)
  | 'teachers_lounge'
  | 'computer_lab'
  | 'gymnasium'
  | 'locker_room'
  | 'school_bathrooms'
  | 'secret_teachers_vault'
  | 'secret_server_room'
  | 'secret_gym_storage'
  | 'secret_bathroom_duct';

export type ItemId =
  | 'bronze_seal'
  | 'silver_seal'
  | 'gold_seal'
  | 'crowbar'
  | 'quiet_boots'
  | 'amber_amulet'
  | 'tactical_flashlight'
  | 'blessed_rosary'
  | 'shadow_cloak'
  | 'crystal_charm'
  | 'yumo_ribbon'
  | 'foundation_relic'
  | 'diary_1'
  | 'diary_2'
  | 'diary_3'
  | 'bandage'
  | 'calming_pill'
  | 'medkit'
  | 'music_key'
  | 'lab_key'
  | 'floor2_key'
  | 'art_pigment'
  | 'tuning_fork'
  | 'council_sigil'
  | 'floor4_key'
  | 'stage_fuse'
  | 'floor5_key'
  | 'attic_key'
  | 'clock_gear_1'
  | 'clock_gear_2'
  | 'fountain_code_note'
  | 'knight_sword'
  | 'purification_clue'
  | 'exit_key'
  | 'cheat_smartphone'
  // DLC 1: Lake Street items
  | 'ls_nurse_key'
  | 'ls_wing_key'
  | 'ls_f2_key'
  | 'ls_consecrated_salt'
  | 'ls_silver_shard'
  | 'ls_black_candle'
  | 'ls_summoning_note'
  | 'ls_lucy_ribbon'
  | 'ls_lucy_amulet'
  | 'ls_f12_emblem'
  | 'ls_lab_diary'
  | 'ls_diary_1'
  | 'ls_diary_2'
  | 'ls_diary_3'
  | 'ls_diary_4'
  | 'ls_diary_5'
  | 'ls_diary_6'
  | 'ls_infinite_pistol'
  // História Extra — Capítulo 1 items
  | 'es_lib_key_1'
  | 'es_lib_key_2'
  | 'es_lib_key_3'
  | 'es_library_note'
  | 'es_curse_book'
  | 'es_golden_ball'
  | 'es_tear_stone'
  // História Extra — Capítulo 2 items (Sebastian 1985 & 1984 Diary Pages)
  | 'es2_diary_1'
  | 'es2_diary_2'
  | 'es2_diary_3'
  | 'es2_diary_4'
  | 'es2_diary_5'
  | 'es2_diary_6'
  | 'es2_valve_wheel'
  | 'es2_wing_key'
  | 'es2_director_key'
  | 'es2_f2_key'
  | 'es2_f3_key'
  // História Extra — Capítulo 3 items (Ano de 1984 · Mateus)
  | 'es4_dir_key'
  | 'es4_basement_key'
  | 'es4_f2_key'
  | 'es4_f3_key'
  | 'es4_knight_sword'
  | 'es4_gate_seal'
  | 'es4_diary_note'
  // História Extra — Capítulo 4 items (A Mudança)
  | 'es5_purifying_sword'
  | 'es5_keepsake'
  // DLC 2: A Maldição de Vermelho items
  | 'rc_diary'
  | 'rc_part_head'
  | 'rc_part_torso'
  | 'rc_part_left_arm'
  | 'rc_part_right_arm'
  | 'rc_part_left_leg'
  | 'rc_part_right_leg'
  | 'rc_pool_key'
  | 'rc_rooftop_key'
  | 'rc_old_note'
  // DLC 3: Jogo Final items (Escola S. Julião)
  | 'fg_phone_msg'
  | 'fg_wire_cutters'
  | 'fg_basement_key'
  | 'fg_master_valve'
  | 'fg_gym_key'
  | 'fg_antidote_kit'
  | 'fg_janitor_clue'
  // DLC 4: Labirinto da Noite Branca items (White Day · Siko & Milita)
  | 'wl_milita_diary'
  | 'wl_white_day_gift'
  | 'wl_art_key'
  | 'wl_palette_knife'
  | 'wl_courtyard_key'
  | 'wl_auditorium_key'
  | 'wl_boiler_key'
  | 'wl_talisman_wood'
  | 'wl_talisman_earth'
  | 'wl_talisman_water'
  | 'wl_talisman_fire'
  | 'wl_diary_page_1'
  | 'wl_diary_page_2'
  | 'wl_diary_page_3'
  | 'wl_diary_page_4'
  // Mochila & Novos Consumíveis Escolares
  | 'backpack_tier_1'
  | 'backpack_tier_2'
  | 'cafeteria_coffee'
  | 'vending_soda'
  | 'school_bento'
  | 'energy_snack';

export type CheatId =
  | 'infinite_hp'
  | 'super_speed'
  | 'invisibility'
  | 'infinite_sanity'
  | 'night_vision'
  | 'omni_flashlight'
  | 'freeze_stalker'
  | 'repel_stalker'
  | 'silent_steps'
  | 'noclip'
  | 'unlock_all_doors'
  | 'grant_all_seals'
  | 'grant_all_keys'
  | 'grant_secret_lore'
  | 'instant_purify'
  | 'stalker_radar'
  | 'panic_immunity'
  | 'auto_regen'
  | 'teleport_atrium'
  | 'god_aura';

export interface DialogueChoice {
  labelKey: string;
  actionId: string;
}

export type SpeakerType =
  | 'player'
  | 'stalker'
  | 'narrator'
  | 'yumo'
  | 'blonde_ghost'
  | 'lucy'
  | 'guardian_ghost'
  | 'first_victim'
  | 'sebastian'
  | 'janitor'
  | 'mateus_1984'
  | 'night_guard'
  | 'mother'
  | 'red_girl'
  | 'fg_puppet'
  | 'fg_teacher'
  | 'wl_milita'
  | 'wl_spirit';

export type DialogueEmotion =
  | 'neutral'
  | 'scared'
  | 'panicked'
  | 'determined'
  | 'hurt'
  | 'relieved'
  | 'menacing';

export interface DialogueLine {
  speaker: SpeakerType;
  customSpeaker?: string;
  text: string;
  emotion?: DialogueEmotion;
  choices?: DialogueChoice[];
}

export interface InventoryItem {
  id: ItemId;
  quantity: number;
}

export type PropType =
  | 'desk'
  | 'desk_overturned'
  | 'chair'
  | 'chalkboard'
  | 'bookshelf'
  | 'bookshelf_secret'
  | 'locker'
  | 'locker_hide'
  | 'locker_secret'
  | 'lab_table'
  | 'skeleton'
  | 'specimen_jar'
  | 'piano'
  | 'music_stand'
  | 'bed'
  | 'medicine_cabinet'
  | 'mirror'
  | 'director_desk'
  | 'portrait'
  | 'school_photo_wall'
  | 'portrait_secret'
  | 'grandfather_clock'
  | 'trophy_case'
  | 'bulletin_board'
  | 'reception_desk'
  | 'plant_dead'
  | 'grate_secret'
  | 'altar'
  | 'crimson_door'
  | 'rooftop_door'
  | 'main_gate'
  | 'candle_table'
  | 'carpet'
  | 'bloodstain'
  | 'window_moon'
  | 'crate'
  | 'rainbow_book'
  | 'smartphone_prop'
  | 'boiler'
  | 'pipe_rack'
  | 'statue_secret'
  | 'brick_secret'
  | 'dead_tree'
  | 'fountain'
  | 'pew'
  | 'mask_pedestal'
  | 'stairs_up'
  | 'stairs_down'
  | 'easel_painting'
  | 'easel_secret'
  | 'metronome'
  | 'bunk_bed'
  | 'map_table'
  | 'council_safe'
  | 'mirror_cracked_secret'
  | 'telescope'
  | 'star_chart'
  | 'fuse_box'
  | 'theater_seat'
  | 'stage_curtain'
  | 'grand_bell'
  | 'clock_vault'
  | 'yumo_corpse'
  | 'railing'
  | 'special_fountain'
  | 'sword_pedestal'
  | 'knight_guardian'
  | 'past_mirror'
  | 'purification_scroll'
  | 'grave_marker'
  | 'grave_fence'
  | 'mausoleum'
  | 'football_goal'
  | 'pool_ladder'
  | 'basketball_hoop'
  | 'street_car'
  | 'past_echo'
  | 'toilet_stall'
  | 'toilet_stall_secret'
  | 'bathroom_sink'
  | 'cursed_mirror'
  | 'summoning_circle'
  | 'lake_gate'
  | 'blood_code_wall'
  | 'elevator_shortcut'
  | 'water_fountain'
  | 'wall_clock'
  | 'fire_cabinet'
  | 'diary_page'
  | 'lab_diary_book'
  | 'ls_nightmare_mirror'
  | 'ls_random_toilet'
  | 'curse_book_pedestal'
  | 'ritual_lever'
  | 'golden_ball_spot'
  | 'tear_stone_pedestal'
  | 'typewriter_desk'
  | 'rotary_phone'
  | 'valve_panel'
  | 'janitor_cart'
  | 'escape_window'
  | 'moving_box'
  | 'family_car'
  | 'sunlit_window'
  | 'rc_coffin'
  | 'rc_body_part_spot'
  | 'rc_pool_water'
  | 'fg_puppet_tv'
  | 'fg_saw_blade'
  | 'fg_hostage_cage'
  | 'fg_laser_wire'
  | 'fg_gas_valve'
  | 'wl_talisman_shrine'
  | 'wl_labyrinth_door'
  // Novos Móveis & Objetos de Montagem Cutaway
  | 'sofa_crimson'
  | 'coffee_table'
  | 'tv_console'
  | 'refrigerator'
  | 'kitchen_counter'
  | 'folding_screen'
  | 'patterned_rug'
  | 'potted_plant'
  | 'wall_poster'
  | 'pouf_stool'
  | 'welcome_mat'
  | 'nightstand_lamp'
  | 'vending_machine'
  | 'cafeteria_table'
  | 'backpack_pickup'
  | 'window_blinds'
  // Mobiliário & Equipamento Escolar HD (Informática, Professores, Ginásio, Cantina, WC)
  | 'computer_desk'
  | 'server_rack'
  | 'server_rack_secret'
  | 'copier_machine'
  | 'coffee_station'
  | 'basketball_hoop'
  | 'gym_bleachers'
  | 'gym_bleachers_secret'
  | 'gym_scoreboard'
  | 'gym_mat'
  | 'serving_counter'
  | 'cash_register'
  | 'coded_locker'
  | 'shower_stall'
  | 'locker_bench'
  | 'wet_floor_sign'
  // Adereços de Terror Estudantil 2D & Atmosfera Escolar Assombrada
  | 'toppled_desk'
  | 'fallen_backpack'
  | 'scratched_blackboard'
  | 'scattered_papers'
  | 'blood_handprints_wall'
  | 'flickering_exit_sign'
  | 'talisman_ward_door';

export interface WorldProp {
  id: string;
  type: PropType;
  x: number;
  y: number;
  w: number;
  h: number;
  solid: boolean;
  interactId?: string;
  labelKey?: string;
  isHideSpot?: boolean;
  isSecretTrigger?: boolean;
  requiresRainbowSpawn?: boolean;
  hasJumpscare?: boolean;
}

export interface RoomDoor {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  targetRoom: RoomId;
  targetX: number;
  targetY: number;
  lockedBy?: ItemId;
  secretFlag?: string;
  labelKey: string;
  plaque?: string;
}

export interface RoomLight {
  x: number;
  y: number;
  radius: number;
  color: string;
  flicker?: boolean;
}

export type FloorZoneStyle =
  | 'marble'
  | 'wood'
  | 'tile'
  | 'stone'
  | 'checker'
  | 'carpet_dots'
  | 'asphalt'
  | 'gym_court'
  | 'football_pitch'
  | 'pool_water'
  | 'cemetery_grass'
  | 'basketball_court'
  | 'cemetery_path';

export interface FloorZone {
  x: number;
  y: number;
  w: number;
  h: number;
  style: FloorZoneStyle;
  trimEdge?: boolean;
}

export interface CutoutRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RoomDefinition {
  id: RoomId;
  floor?: number;
  width: number;
  height: number;
  floorStyle: FloorZoneStyle;
  floorZones?: FloorZone[];
  cutoutBlocks?: CutoutRect[];
  ambientDarkness: number;
  isSafeRoom?: boolean;
  props: WorldProp[];
  doors: RoomDoor[];
  lights: RoomLight[];
  spawnX: number;
  spawnY: number;
}

export interface PlayerProfile {
  name: string;
  gender: Gender;
}

export type DualScreenMode = 'auto' | 'single';

export type DualScreenDeviceProfile =
  | 'auto'
  | 'ayn_thor'
  | 'retroid_duo'
  | 'anbernic_rg_ds'
  | 'anbernic_rg_dds'
  | 'surface_duo'
  | 'custom_2screen';

export interface GameSettings {
  language: Language;
  difficulty: Difficulty;
  controlMode: ControlMode;
  controlModeAuto?: boolean;
  inputBindings?: InputBindings;
  dualScreenMode?: DualScreenMode;
  dualScreenDevice?: DualScreenDeviceProfile;
  muted: boolean;
  volume: number;
  voiceEnabled?: boolean;
}

export interface MinigameRecords {
  kartLevelsWon?: number[];
  kartBestTimeSec?: number;
  candyBestScore?: number;
  tetrisBestScore?: number;
  runnerBestDistance?: number;
  angryBestScore?: number;
  slenderBestBooks?: number;
  slenderBestTimeSec?: number;
  timeAparcerBestScore?: number;
  crishdoomBestScore?: number;
}

export type AchievementId =
  | 'story_f2_rescue'
  | 'story_seals_3'
  | 'story_knight_sword'
  | 'story_past_1984'
  | 'story_altar_purified'
  | 'story_all_endings'
  | 'secret_first'
  | 'secret_lower_wings'
  | 'secret_upper_wings'
  | 'secret_all_11'
  | 'secret_fountain_chamber'
  | 'secret_not_for_weak'
  | 'secret_easy_mystery'
  | 'secret_rainbow_book'
  | 'dlc_ls_clear'
  | 'dlc_ls_hard'
  | 'dlc_ls_nightmare'
  | 'dlc_ls_pistol'
  | 'dlc_ls_trap_escape'
  | 'dlc_ls_all_secrets'
  | 'dlc_rc_clear'
  | 'dlc_rc_diary_survivor'
  | 'dlc_rc_no_death'
  | 'dlc_rc_hard'
  | 'dlc_rc_nightmare'
  | 'dlc_rc_all_secrets'
  | 'dlc_fg_clear'
  | 'dlc_fg_true_justice'
  | 'dlc_fg_everyone_escapes'
  | 'dlc_fg_all_11_saved'
  | 'dlc_fg_all_secrets'
  | 'dlc_fg_nightmare'
  | 'dlc_wl_clear'
  | 'dlc_wl_diary_complete'
  | 'dlc_wl_all_secrets'
  | 'dlc_wl_white_gift'
  | 'dlc_wl_hard'
  | 'dlc_wl_nightmare';

export interface SavedProgress {
  unlockedEndings: EndingId[];
  bestTimeSeconds: number | null;
  gamesPlayed: number;
  minigameRecords?: MinigameRecords;
  unlockedAchievements?: AchievementId[];
  discoveredSecrets?: string[];
  storyMilestones?: string[];
  smartphoneUnlocked?: boolean;
  certificateEarnedAt?: string | null;
  certificatePlayerName?: string | null;
  completedDlcs?: DlcChapterId[];
  dlcBestTimes?: Partial<Record<DlcChapterId, number>>;
  completedExtras?: ExtraChapterId[];
  extraBestTimes?: Partial<Record<ExtraChapterId, number>>;
  lucyAmuletObtained?: boolean;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  sanity: number;
  maxSanity: number;
  roomId: RoomId;
  sealsCount: number;
  secretsFound: number;
  stalkerDistance: number;
  stalkerRoom: RoomId;
  isChased: boolean;
  isHiding: boolean;
  isIllusion?: boolean;
  nearbyPrompt: string | null;
  elapsedSeconds: number;
  gamepadConnected: boolean;
  hasSmartphone: boolean;
  activeCheatCount: number;
  hasInfinitePistol?: boolean;
  pistolCooldown?: number;
  stalkerStunTimer?: number;
  rcDeathsCount?: number;
  fgSavedCount?: number;
  backpackUsed?: number;
  backpackMax?: number;
  backpackTier?: number;
}

export type DlcFinalGameEndingMode = 'escaped_uncaught' | 'stayed_fought_arrested';

export interface FinalGameEndingSummary {
  mode: DlcFinalGameEndingMode;
  savedCount: number;
  secretsFound: number;
  killerNameRevealed: boolean;
}

export type DlcWhiteLabyrinthEndingMode = 'dawn_together' | 'masterpiece_sealed';

export interface WhiteDayEndingSummary {
  mode: DlcWhiteLabyrinthEndingMode;
  talismansCount: number;
  diaryPagesCount: number;
  secretsFound: number;
  giftDelivered: boolean;
}

export interface RedDiaryEntry {
  loop: number;
  roomId: RoomId;
  cause: string;
  placedCount: number;
  hint: string;
}

export interface RedCurseEndingSummary {
  deaths: number;
  diaryEntries: RedDiaryEntry[];
  placedPartsCount: number;
}

export type ManualSaveSlotId = 'slot_1' | 'slot_2' | 'slot_3';

export type SaveSlotKey = ManualSaveSlotId | 'main' | DlcChapterId | ExtraChapterId;

export interface GameSaveSlot {
  version: 1;
  slotKey: SaveSlotKey;
  dlcChapter: DlcChapterId | null;
  extraChapter?: ExtraChapterId | null;
  savedAt: string;
  difficulty: Difficulty;
  profile: PlayerProfile;
  roomId: RoomId;
  playerX: number;
  playerY: number;
  playerAngle: number;
  hp: number;
  sanity: number;
  isHiding?: boolean;
  amuletUsed: boolean;
  warnedLowSanity: boolean;
  rainbowBookSpawned: boolean;
  libraryExitCount?: number;
  elapsedSeconds: number;
  inventory: InventoryItem[];
  collectedIds: string[];
  triggeredJumpscares: string[];
  unlockedFlags: string[];
  secretsFound: string[];
  pastActProgress: number;
  lsPastProgress: number;
  activeCheats: CheatId[];
  stalkerRoom: RoomId;
  stalkerX: number;
  stalkerY: number;
  stalkerMode: 'patrol' | 'investigate' | 'chase' | 'search_locker';
  stalkerChasing: boolean;
  stalkerSuspicion: number;
  stalkerStunTimer: number;
  stalkerLastKnownRoom: RoomId | null;
  stalkerLastKnownX: number;
  stalkerLastKnownY: number;
  stalkerPatrolTimer: number;
  blondeAmbushCooldown: number;
  nightmareTraps: Array<{ id: string; roomId: RoomId; x: number; y: number; active: boolean }>;
  trapSpawnTimer: number;
  lsNightmareToiletPos: { x: number; y: number };
  lucyX: number;
  lucyY: number;
  dialogueQueue?: DialogueLine[];
  rcDeathCount?: number;
  rcDiaryEntries?: RedDiaryEntry[];
  rcPlacedParts?: ItemId[];
  backpackTier?: number;
  speedBoostTimer?: number;
}

export type SavedRunsMap = Partial<Record<SaveSlotKey, GameSaveSlot>>;

