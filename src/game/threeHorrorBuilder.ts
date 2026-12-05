import * as THREE from 'three';
import { Gender, ItemId, RoomDefinition, RoomDoor, WorldProp } from '../types/game';
import {
  createDoorPlaqueTexture,
  createFrostedGlassTexture,
  createSchoolPropTexture,
  createSoftDustTexture,
} from './threeHorrorTextures';

export interface ActorRig3D {
  group: THREE.Group;
  limbL?: THREE.Group;
  limbR?: THREE.Group;
  armL?: THREE.Group;
  armR?: THREE.Group;
  head?: THREE.Group;
  lantern?: THREE.PointLight;
  lanternGroup?: THREE.Group;
}

export interface FlashlightRig3D {
  root: THREE.Group;
  beamCone: THREE.Mesh;
  lensMat: THREE.MeshStandardMaterial;
}

export interface DoorVisualMeta {
  door: RoomDoor;
  centerX: number;
  centerY: number;
  centerZ: number;
  width: number;
  depth: number;
  kind: 'normal' | 'locked' | 'stairs' | 'secret' | 'exit';
}

function seededRand(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const EXACT_INTERACT_TO_ITEM: Record<string, ItemId> = {
  atrium_reception: 'bandage',
  atrium_pill: 'calming_pill',
  classroom_teacher_desk: 'music_key',
  classroom_pill: 'calming_pill',
  library_bronze_seal: 'bronze_seal',
  library_pill: 'calming_pill',
  infirmary_medkit: 'medkit',
  infirmary_bandage: 'bandage',
  infirmary_crowbar: 'crowbar',
  infirmary_hidden_code: 'fountain_code_note',
  lab_silver_seal: 'silver_seal',
  lab_pill: 'calming_pill',
  director_gold_seal: 'gold_seal',
  director_bandage: 'bandage',
  director_floor2_key: 'floor2_key',
  secret_1_boots: 'quiet_boots',
  secret_1_diary: 'diary_1',
  secret_1_bandage: 'bandage',
  secret_2_amulet: 'amber_amulet',
  secret_2_diary: 'diary_2',
  secret_3_flashlight: 'tactical_flashlight',
  secret_3_medkit: 'medkit',
  courtyard_pill: 'calming_pill',
  courtyard_bandage: 'bandage',
  basement_medkit: 'medkit',
  basement_pill: 'calming_pill',
  secret_4_relic: 'foundation_relic',
  secret_4_diary: 'diary_3',
  secret_5_rosary: 'blessed_rosary',
  secret_5_medkit: 'medkit',
  secret_6_cloak: 'shadow_cloak',
  secret_6_pill: 'calming_pill',
  secret_6_bandage: 'bandage',
  f2_corridor_pill: 'calming_pill',
  f2_art_bandage: 'bandage',
  f2_art_pill: 'calming_pill',
  secret_7_charm: 'crystal_charm',
  secret_7_medkit: 'medkit',
  f2_mus_medkit: 'medkit',
  f2_mus_pill: 'calming_pill',
  f3_lounge_bandage: 'bandage',
  f3_lounge_pill: 'calming_pill',
  f3_dorm_sigil: 'council_sigil',
  f3_dorm_bandage: 'bandage',
  f3_dorm_pill: 'calming_pill',
  f3_arch_medkit: 'medkit',
  secret_8_medkit: 'medkit',
  secret_8_pill: 'calming_pill',
  f3_coun_pill: 'calming_pill',
  f4_hall_bandage: 'bandage',
  secret_9_medkit: 'medkit',
  secret_9_pill: 'calming_pill',
  f4_obs_pill: 'calming_pill',
  f4_lib_pill: 'calming_pill',
  f5_gal_pill: 'calming_pill',
  secret_10_medkit: 'medkit',
  secret_10_bandage: 'bandage',
  f5_arch_gear1: 'clock_gear_1',
  f5_arch_bandage: 'bandage',
  f5_clk_pill: 'calming_pill',
  f6_attic_medkit: 'medkit',
  secret_11_ribbon: 'yumo_ribbon',
  secret_11_medkit: 'medkit',
  f6_bel_pill: 'calming_pill',
  fountain_sword: 'knight_sword',
  pickup_smartphone: 'cheat_smartphone',
  ls_entrance_pill: 'calming_pill',
  ls_corridor_bandage: 'bandage',
  ls_cls_nurse_key: 'ls_nurse_key',
  ls_cls_note: 'ls_summoning_note',
  ls_inf_salt: 'ls_consecrated_salt',
  ls_inf_wing_key: 'ls_wing_key',
  ls_inf_medkit: 'medkit',
  ls_lib_shard: 'ls_silver_shard',
  ls_art_f2_key: 'ls_f2_key',
  ls_art_bandage: 'bandage',
  ls_f2_pill: 'calming_pill',
  ls_f3_bandage: 'bandage',
  ls_f1_lab_bandage: 'bandage',
  ls_f4_pill: 'calming_pill',
  ls_secret_boots: 'quiet_boots',
  ls_secret_medkit: 'medkit',
  ls_sec2_amulet: 'amber_amulet',
  ls_sec2_bandage: 'bandage',
  ls_f5_medkit: 'medkit',
  ls_f6_pill: 'calming_pill',
  ls_sec3_medkit: 'medkit',
  ls_f8_bandage: 'bandage',
  ls_sec4_rosary: 'blessed_rosary',
  ls_sec4_medkit: 'medkit',
  ls_f11_pill: 'calming_pill',
  ls_f13_medkit: 'medkit',
  ls_f14_bandage: 'bandage',
  ls_sec5_cloak: 'shadow_cloak',
  ls_sec5_medkit: 'medkit',
  ls_f17_pill: 'calming_pill',
  ls_f18_medkit: 'medkit',
  ls_f19_pill: 'calming_pill',
  es_lib6_bandage: 'bandage',
  es_sec3_pill: 'calming_pill',
  es_tear_room_medkit: 'medkit',
  es_sec1_flashlight: 'tactical_flashlight',
  es_sec2_boots: 'quiet_boots',
  es_sec3_amulet: 'amber_amulet',
  es_golden_ball_pickup: 'es_golden_ball',
  es_lib2_key_pickup: 'es_lib_key_1',
  es_lib3_clue: 'es_library_note',
  es2_sec2_bandage: 'bandage',
  es2_sec3_pill: 'calming_pill',
  es2_study_medkit: 'medkit',
  es2_sec1_boots: 'quiet_boots',
  es2_valve_wheel_pickup: 'es2_valve_wheel',
  es2_sec3_amulet: 'amber_amulet',
  es2_sec2_rosary: 'blessed_rosary',
  es2_director_desk: 'es2_f2_key',
  es2_f3_key_pickup: 'es2_f3_key',
  es4_basement_bandage: 'bandage',
  es4_art_pill: 'calming_pill',
  es4_sec1_boots: 'quiet_boots',
  es4_sec2_amulet: 'amber_amulet',
  es4_sec3_rosary: 'blessed_rosary',
  es4_sec3_medkit: 'medkit',
  rc_pool_key_spot: 'rc_pool_key',
  rc_rooftop_key_spot: 'rc_rooftop_key',
  rc_lab_pill: 'calming_pill',
  rc_sec1_bandage: 'bandage',
  rc_sec3_medkit: 'medkit',
  rc_sec1_amulet: 'amber_amulet',
  rc_sec2_boots: 'quiet_boots',
  rc_sec3_cloak: 'shadow_cloak',
  fg_lab_bandage: 'bandage',
  fg_trial1_pill: 'calming_pill',
  fg_teacher_medkit: 'medkit',
  fg_sec1_wire_cutters: 'fg_wire_cutters',
  fg_sec2_master_valve: 'fg_master_valve',
  fg_sec3_antidote: 'fg_antidote_kit',
  wl_wing2_bandage: 'bandage',
  wl_sec2_pill: 'calming_pill',
  wl_sec3_medkit: 'medkit',
  wl_sec1_palette_knife: 'wl_palette_knife',
  wl_sec2_boots: 'quiet_boots',
  wl_auditorium_boiler_key: 'wl_boiler_key',
};

export function resolveInteractItemId(interactId?: string): ItemId | null {
  if (!interactId) return null;
  if (EXACT_INTERACT_TO_ITEM[interactId]) return EXACT_INTERACT_TO_ITEM[interactId];
  if (interactId.startsWith('wing_sec_med_') || interactId.endsWith('_medkit')) return 'medkit';
  if (interactId.endsWith('_pill')) return 'calming_pill';
  if (interactId.endsWith('_bandage')) return 'bandage';
  if (interactId.startsWith('exp_coffee_')) return 'cafeteria_coffee';
  if (interactId.startsWith('exp_soda_')) return 'vending_soda';
  if (interactId.startsWith('exp_bento_')) return 'school_bento';
  if (interactId.startsWith('exp_snack_')) return 'energy_snack';
  if (interactId.includes('diary')) return 'diary_1';
  if (interactId.includes('backpack')) return 'backpack_tier_1';
  return null;
}

export function buildFirstPersonFlashlightRig(beamTex: THREE.CanvasTexture): FlashlightRig3D {
  const root = new THREE.Group();

  // White Day student blazer sleeve + crisp white shirt cuff peeking at wrist
  const blazerMat = new THREE.MeshStandardMaterial({
    color: 0x182232,
    roughness: 0.84,
    metalness: 0.06,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.72,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc8a48c,
    roughness: 0.68,
    metalness: 0.02,
  });
  const metalBlack = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    roughness: 0.36,
    metalness: 0.82,
  });
  const gripRubber = new THREE.MeshStandardMaterial({
    color: 0x0b0d10,
    roughness: 0.92,
    metalness: 0.08,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: 0xffdf9a,
    emissiveIntensity: 2.2,
    roughness: 0.12,
    metalness: 0.1,
  });

  // Forearm blazer sleeve entering from bottom-right corner
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.065, 0.32, 12), blazerMat);
  sleeve.rotation.set(Math.PI * 0.42, 0, -0.28);
  sleeve.position.set(0.086, -0.106, 0.25);
  root.add(sleeve);

  // White shirt cuff ring
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.051, 0.055, 12), cuffMat);
  cuff.rotation.set(Math.PI * 0.42, 0, -0.28);
  cuff.position.set(0.044, -0.056, 0.125);
  root.add(cuff);

  // Hand palm gripping barrel
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.078, 0.095), skinMat);
  palm.position.set(0.015, -0.022, 0.06);
  palm.rotation.set(0.15, -0.12, 0.1);
  root.add(palm);

  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.01, 0.068, 8), skinMat);
    finger.rotation.z = Math.PI / 2;
    finger.position.set(-0.012, -0.01 - i * 0.015, 0.025 + i * 0.021);
    root.add(finger);
  }
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.011, 0.062, 8), skinMat);
  thumb.rotation.set(0.55, 0, -0.45);
  thumb.position.set(-0.025, 0.032, 0.052);
  root.add(thumb);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.027, 0.24, 14), gripRubber);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0, 0.02);
  root.add(barrel);

  const tailCap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 14), metalBlack);
  tailCap.rotation.x = Math.PI / 2;
  tailCap.position.set(0, 0, 0.14);
  root.add(tailCap);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.038, 16), metalBlack);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0, -0.11);
  root.add(collar);

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.038, 0.045, 16), metalBlack);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, 0, -0.15);
  root.add(bezel);

  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.033, 16), lensMat);
  lens.rotation.y = Math.PI;
  lens.position.set(0, 0, -0.174);
  root.add(lens);

  const beamGeo = new THREE.CylinderGeometry(0.04, 1.35, 5.2, 18, 1, true);
  beamGeo.translate(0, -2.6, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: 0xffe4b0,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamCone = new THREE.Mesh(beamGeo, beamMat);
  beamCone.position.set(0, 0, -0.18);
  root.add(beamCone);

  return { root, beamCone, lensMat };
}

export function buildLockerPeekRig(): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x181f28,
    roughness: 0.45,
    metalness: 0.68,
  });
  const topPanel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.04), metalMat);
  topPanel.position.set(0, 0.34, -0.45);
  const botPanel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.04), metalMat);
  botPanel.position.set(0, -0.35, -0.45);
  g.add(topPanel, botPanel);

  for (let i = -4; i <= 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.32, 0.03), metalMat);
    slat.position.set(i * 0.11, 0, -0.45);
    g.add(slat);
  }
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.2, 0.6), metalMat);
  sideL.position.set(-0.52, 0, -0.2);
  const sideR = sideL.clone();
  sideR.position.x = 0.52;
  g.add(sideL, sideR);

  g.visible = false;
  return g;
}

export function buildDustMotePoints(count = 160): THREE.Points {
  const pos = new Float32Array(count * 3);
  const rand = seededRand(4049);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rand() - 0.5) * 9;
    pos[i * 3 + 1] = 0.25 + rand() * 2.2;
    pos[i * 3 + 2] = (rand() - 0.5) * 9;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.048,
    map: createSoftDustTexture(),
    color: 0xf4ebd2,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geo, mat);
}

export function buildRealisticActor3D(opts: {
  role: 'player' | 'janitor_ghost' | 'blonde_ghost' | 'red_girl' | 'wl_janitor' | 'npc';
  gender?: Gender;
  colorShirt?: number;
  colorHair?: number;
  isFemaleNpc?: boolean;
}): ActorRig3D {
  const g = new THREE.Group();
  const isStalker = opts.role !== 'player' && opts.role !== 'npc';

  const shadowMat = new THREE.MeshBasicMaterial({
    color: isStalker ? 0x260808 : 0x050507,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  g.add(shadow);

  // Realistic 1984 / White Day Night Janitor Stalker
  if (opts.role === 'janitor_ghost' || opts.role === 'wl_janitor') {
    const isWl = opts.role === 'wl_janitor';
    const jacketMat = new THREE.MeshStandardMaterial({
      color: isWl ? 0x24342b : 0x1d2722, // Dark Korean school custodian olive-slate uniform
      roughness: 0.86,
      metalness: 0.08,
    });
    const trousersMat = new THREE.MeshStandardMaterial({
      color: 0x181c20,
      roughness: 0.88,
    });
    const shirtUnderMat = new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.85,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x9a8f85, // Realistic weathered gaunt pale flesh
      roughness: 0.74,
      metalness: 0.03,
    });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x171210, roughness: 0.58 });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a438,
      metalness: 0.86,
      roughness: 0.28,
    });
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.22,
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x141a18, roughness: 0.76 });
    const woodClubMat = new THREE.MeshStandardMaterial({ color: 0x54341e, roughness: 0.72 });

    const buildLeg = (xOff: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(xOff, 0.88, 0);
      const trouser = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.074, 0.72, 12), trousersMat);
      trouser.position.y = -0.36;
      trouser.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.14, 0.25), leatherMat);
      boot.position.set(0, -0.8, 0.04);
      boot.castShadow = true;
      legPivot.add(trouser, boot);
      g.add(legPivot);
      return legPivot;
    };
    const limbL = buildLeg(-0.115);
    const limbR = buildLeg(0.115);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.175, 0.22, 12), trousersMat);
    pelvis.position.y = 0.92;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.194, 0.194, 0.065, 12), leatherMat);
    belt.position.y = 0.98;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.04), brassMat);
    buckle.position.set(0, 0.98, 0.188);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.185, 0.56, 12), jacketMat);
    torso.position.y = 1.28;
    torso.rotation.x = 0.07; // Subtle forward stalker lean
    torso.castShadow = true;

    // Open V-neck showing collared undershirt + pocket flap + whistle lanyard
    const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.04), shirtUnderMat);
    shirtV.position.set(0, 1.44, 0.185);
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.23), jacketMat);
    shoulders.position.set(0, 1.5, 0.02);
    shoulders.castShadow = true;

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.135, 0.09, 10), jacketMat);
    collar.position.set(0, 1.58, 0.03);

    // Custodian breast pocket & brass nameplate
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.04, 0.02), brassMat);
    badge.position.set(-0.115, 1.38, 0.205);

    // Silver White Day janitor whistle hanging from cord
    const lanyard = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.28, 6), leatherMat);
    lanyard.position.set(0.03, 1.44, 0.2);
    const whistle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.045, 8), silverMat);
    whistle.rotation.z = Math.PI / 2;
    whistle.position.set(0.03, 1.3, 0.21);

    // Dangling brass master keys jingling at hip belt
    const keyring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.009, 6, 12), brassMat);
    keyring.position.set(0.19, 0.92, 0.08);
    const key1 = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.075, 0.008), brassMat);
    key1.position.set(0.19, 0.85, 0.08);
    const key2 = key1.clone();
    key2.rotation.z = 0.25;
    key2.position.x = 0.205;

    g.add(
      pelvis,
      belt,
      buckle,
      torso,
      shirtV,
      shoulders,
      collar,
      badge,
      lanyard,
      whistle,
      keyring,
      key1,
      key2
    );

    // Left arm carrying heavy wooden custodian mop/club (White Day icon!)
    const armL = new THREE.Group();
    armL.position.set(-0.28, 1.5, 0.02);
    const upperL = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.34, 8), jacketMat);
    upperL.position.y = -0.17;
    const foreL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.32, 8), skinMat);
    foreL.position.set(0, -0.44, 0.08);
    foreL.rotation.x = -0.35;
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.15, 8), woodClubMat);
    club.rotation.x = 0.85;
    club.position.set(-0.02, -0.52, 0.34);
    armL.add(upperL, foreL, club);
    g.add(armL);

    // Right arm holding iron storm lantern / tactical flashlight
    const armR = new THREE.Group();
    armR.position.set(0.28, 1.5, 0.02);
    const upperR = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.34, 8), jacketMat);
    upperR.position.y = -0.17;
    upperR.rotation.x = -0.65;
    const foreR = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.32, 8), skinMat);
    foreR.position.set(0, -0.3, 0.24);
    foreR.rotation.x = -1.1;
    armR.add(upperR, foreR);

    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(0.02, -0.34, 0.42);
    const cageTop = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.07, 8), leatherMat);
    cageTop.position.y = 0.08;
    const lanternCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.046, 0.13, 8),
      new THREE.MeshStandardMaterial({
        color: 0xff7b3a,
        emissive: 0xb91c1c,
        emissiveIntensity: 2.0,
        roughness: 0.2,
      })
    );
    const cageBot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.04, 8), leatherMat);
    cageBot.position.y = -0.075;
    const lantern = new THREE.PointLight(0xef4444, 3.0, 7.2, 1.7);
    lanternGroup.add(cageTop, lanternCore, cageBot, lantern);
    armR.add(lanternGroup);
    g.add(armR);

    // Realistic gaunt male face, brows, realistic pale eyes + crimson iris glint, cap
    const head = new THREE.Group();
    head.position.set(0, 1.73, 0.06);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.136, 16, 14), skinMat);
    cranium.scale.set(0.88, 1.12, 0.96);
    cranium.castShadow = true;
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.105, 0.14), skinMat);
    jaw.position.set(0, -0.092, 0.02);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.062, 0.044), skinMat);
    nose.position.set(0, -0.01, 0.126);
    const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.04), skinMat);
    browRidge.position.set(0, 0.042, 0.114);
    const mustache = new THREE.Mesh(
      new THREE.BoxGeometry(0.105, 0.026, 0.036),
      new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.92 })
    );
    mustache.position.set(0, -0.056, 0.12);

    const scleraMat = new THREE.MeshStandardMaterial({ color: 0xdad5cd, roughness: 0.4 });
    const irisMat = new THREE.MeshStandardMaterial({
      color: 0x3b0a0a,
      emissive: 0x991b1b,
      emissiveIntensity: 0.95,
    });
    for (const side of [-1, 1]) {
      const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), scleraMat);
      eyeSocket.scale.set(1.1, 0.72, 0.65);
      eyeSocket.position.set(side * 0.043, 0.018, 0.112);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), irisMat);
      pupil.position.set(side * 0.043, 0.018, 0.124);
      head.add(eyeSocket, pupil);
    }

    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.142, 0.09, 14), capMat);
    capCrown.position.set(0, 0.11, -0.01);
    const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.14), capMat);
    capVisor.position.set(0, 0.068, 0.1);
    capVisor.rotation.x = 0.22;
    const capBadge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.032, 0.02), brassMat);
    capBadge.position.set(0, 0.115, 0.132);

    head.add(cranium, jaw, nose, browRidge, mustache, capCrown, capVisor, capBadge);
    g.add(head);

    return { group: g, limbL, limbR, armL, armR, head, lantern, lanternGroup };
  }

  // White Day Korean School Uniform NPCs (or spectral Blonde Ghost / Red Girl)
  const isBlonde = opts.role === 'blonde_ghost';
  const isRed = opts.role === 'red_girl';
  const isSpectral = isBlonde || isRed;
  const isFemale = opts.isFemaleNpc ?? !isStalker;

  const skinMat = new THREE.MeshStandardMaterial({
    color: isSpectral ? 0xbec5be : 0xdcb9a2,
    roughness: 0.66,
  });
  const whiteShirtMat = new THREE.MeshStandardMaterial({
    color: isSpectral ? 0xdad7ce : 0xf1f5f9,
    roughness: 0.72,
  });
  const blazerMat = new THREE.MeshStandardMaterial({
    color: opts.colorShirt ?? (isRed ? 0x6b1116 : isBlonde ? 0x262e3d : 0x1e293b),
    roughness: 0.8,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: isBlonde ? 0x1d4ed8 : 0x991b1b,
    roughness: 0.68,
  });
  const skirtOrSlacksMat = new THREE.MeshStandardMaterial({
    color: isRed ? 0x450a0a : 0x151b26,
    roughness: 0.84,
  });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.85 });
  const crestMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.8, roughness: 0.3 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: opts.colorHair ?? (isBlonde ? 0xd9b84e : isRed ? 0x120e10 : 0x1f1916),
    roughness: 0.78,
  });

  const makeLeg = (xOff: number) => {
    const p = new THREE.Group();
    p.position.set(xOff, 0.78, 0);
    if (isFemale && !isRed) {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.36, 10), skinMat);
      thigh.position.y = -0.18;
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.044, 0.34, 10), sockMat);
      sock.position.y = -0.52;
      p.add(thigh, sock);
    } else {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.054, 0.68, 10), skirtOrSlacksMat);
      l.position.y = -0.34;
      l.castShadow = true;
      p.add(l);
    }
    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.092, 0.09, 0.185),
      new THREE.MeshStandardMaterial({ color: 0x141214, roughness: 0.45 })
    );
    shoe.position.set(0, -0.73, 0.03);
    p.add(shoe);
    g.add(p);
    return p;
  };
  const limbL = makeLeg(-0.085);
  const limbR = makeLeg(0.085);

  if (isFemale) {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.225, 0.32, 16),
      skirtOrSlacksMat
    );
    skirt.position.y = 0.74;
    skirt.castShadow = true;
    g.add(skirt);
  }

  // White Day School Blazer torso + white collar + tie/ribbon + gold chest emblem
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.135, 0.48, 12), blazerMat);
  torso.position.y = 1.07;
  torso.castShadow = true;
  const shirtChest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.25, 0.04), whiteShirtMat);
  shirtChest.position.set(0, 1.18, 0.138);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.21, 0.048), tieMat);
  tie.position.set(0, 1.15, 0.152);
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.048, 0.02), crestMat);
  crest.position.set(-0.085, 1.19, 0.148);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.07, 10), whiteShirtMat);
  collar.position.set(0, 1.33, 0.01);
  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.1, 0.175), blazerMat);
  shoulders.position.y = 1.27;

  const buildArm = (xPos: number) => {
    const arm = new THREE.Group();
    arm.position.set(xPos, 1.25, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.4, 8), blazerMat);
    sleeve.position.y = -0.2;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.037, 0.04, 8), whiteShirtMat);
    cuff.position.y = -0.4;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), skinMat);
    hand.position.y = -0.44;
    arm.add(sleeve, cuff, hand);
    return arm;
  };
  const armL = buildArm(-0.21);
  const armR = buildArm(0.21);

  const head = new THREE.Group();
  head.position.set(0, 1.47, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 14), skinMat);
  skull.scale.set(0.86, 1.06, 0.92);
  skull.castShadow = true;
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.122, 14, 12), hairMat);
  hairCap.position.set(0, 0.028, -0.014);

  // Layered student bangs + side locks
  const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.06, 0.06), hairMat);
  bangs.position.set(0, 0.07, 0.082);
  head.add(bangs);

  if (isFemale || isBlonde || isRed) {
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.085), hairMat);
    hairBack.position.set(0, -0.1, -0.088);
    head.add(hairBack);
  }

  // Eyes (normal dark pupils for students; glowing red / hollow dark for ghosts)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 8, 8),
      new THREE.MeshBasicMaterial({
        color: isRed ? 0xef4444 : isBlonde ? 0x0f172a : 0x1e293b,
      })
    );
    eye.position.set(side * 0.036, 0.008, 0.102);
    head.add(eye);
  }

  head.add(skull, hairCap);
  g.add(torso, shirtChest, tie, crest, collar, shoulders, armL, armR, head);

  return { group: g, limbL, limbR, armL, armR, head };
}

export function buildCollectibleItem3D(itemId: ItemId): {
  group: THREE.Group;
  glint: THREE.Mesh;
} {
  const g = new THREE.Group();
  const id = String(itemId);

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    emissive: 0x713f12,
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.24,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x334155,
    emissiveIntensity: 0.35,
    metalness: 0.9,
    roughness: 0.2,
  });

  if (id.includes('key')) {
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 14), brassMat);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(-0.07, 0.025, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 8), brassMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(0.03, 0.025, 0);
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.01, 0.03), brassMat);
    tooth.position.set(0.085, 0.025, 0.018);
    const tag = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.012, 0.045),
      new THREE.MeshStandardMaterial({ color: 0xd6cdb7, roughness: 0.85 })
    );
    tag.position.set(-0.08, 0.016, 0.05);
    tag.rotation.y = 0.4;
    g.add(bow, shaft, tooth, tag);
  } else if (id === 'medkit' || id === 'fg_antidote_kit') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.11, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.42, metalness: 0.1 })
    );
    box.position.y = 0.055;
    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.35,
    });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.01, 0.03), crossMat);
    c1.position.y = 0.113;
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.09), crossMat);
    c2.position.y = 0.113;
    g.add(box, c1, c2);
  } else if (id === 'calming_pill') {
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.11, 10),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, transparent: true, opacity: 0.88 })
    );
    bottle.position.set(-0.03, 0.055, 0);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.026, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    cap.position.set(-0.03, 0.12, 0);
    const blister = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.012, 0.055),
      silverMat
    );
    blister.position.set(0.06, 0.008, 0.02);
    blister.rotation.y = 0.35;
    g.add(bottle, cap, blister);
  } else if (id === 'bandage' || id === 'shadow_cloak' || id === 'yumo_ribbon' || id === 'ls_lucy_ribbon') {
    const isRibbon = id.includes('ribbon');
    const isCloak = id === 'shadow_cloak';
    const mat = new THREE.MeshStandardMaterial({
      color: isRibbon ? 0xdc2626 : isCloak ? 0x1e1b2e : 0xe5e0d5,
      roughness: 0.88,
    });
    const roll = new THREE.Mesh(
      isCloak ? new THREE.BoxGeometry(0.24, 0.07, 0.2) : new THREE.CylinderGeometry(0.048, 0.048, 0.12, 12),
      mat
    );
    if (!isCloak) roll.rotation.z = Math.PI / 2;
    roll.position.y = 0.045;
    g.add(roll);
  } else if (
    id.includes('seal') ||
    id.includes('amulet') ||
    id.includes('charm') ||
    id.includes('relic') ||
    id.includes('sigil') ||
    id.includes('talisman') ||
    id === 'es_tear_stone'
  ) {
    const medMat =
      id === 'bronze_seal'
        ? new THREE.MeshStandardMaterial({ color: 0xc27836, emissive: 0x7c2d12, emissiveIntensity: 0.5, metalness: 0.85, roughness: 0.28 })
        : id === 'silver_seal'
          ? silverMat
          : id === 'amber_amulet' || id === 'es_tear_stone' || id === 'crystal_charm'
            ? new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.85, roughness: 0.15 })
            : brassMat;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.024, 8), medMat);
    disc.position.y = 0.02;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), medMat);
    core.position.y = 0.045;
    g.add(disc, core);
  } else if (id === 'crowbar' || id === 'knight_sword' || id === 'es5_purifying_sword' || id === 'wl_palette_knife' || id === 'fg_wire_cutters') {
    const isSword = id.includes('sword');
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(isSword ? 0.06 : 0.035, 0.02, isSword ? 0.52 : 0.36),
      id === 'crowbar'
        ? new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.6, roughness: 0.4 })
        : silverMat
    );
    blade.position.y = 0.02;
    blade.rotation.y = 0.45;
    g.add(blade);
    if (isSword) {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.03), brassMat);
      guard.position.set(-0.08, 0.022, -0.14);
      guard.rotation.y = 0.45;
      g.add(guard);
    }
  } else if (id === 'tactical_flashlight' || id === 'cheat_smartphone') {
    const isPhone = id === 'cheat_smartphone';
    const body = new THREE.Mesh(
      isPhone ? new THREE.BoxGeometry(0.1, 0.018, 0.17) : new THREE.CylinderGeometry(0.028, 0.025, 0.22, 10),
      new THREE.MeshStandardMaterial({
        color: isPhone ? 0x0f172a : 0x1e293b,
        emissive: isPhone ? 0x38bdf8 : 0x000000,
        emissiveIntensity: isPhone ? 0.95 : 0,
        metalness: 0.75,
        roughness: 0.3,
      })
    );
    if (!isPhone) body.rotation.z = Math.PI / 2;
    body.position.y = 0.03;
    g.add(body);
  } else if (id === 'quiet_boots') {
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.7 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.19), bootMat);
    b1.position.set(-0.06, 0.06, 0);
    const b2 = b1.clone();
    b2.position.set(0.06, 0.06, 0.03);
    g.add(b1, b2);
  } else if (id === 'cafeteria_coffee' || id === 'vending_soda' || id === 'school_bento' || id === 'energy_snack') {
    const isBento = id === 'school_bento';
    const col = id === 'cafeteria_coffee' ? 0x78350f : id === 'vending_soda' ? 0x0284c7 : isBento ? 0x991b1b : 0xf59e0b;
    const mesh = new THREE.Mesh(
      isBento ? new THREE.BoxGeometry(0.2, 0.06, 0.14) : new THREE.CylinderGeometry(0.035, 0.035, 0.11, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: isBento ? 0.1 : 0.45 })
    );
    mesh.position.y = isBento ? 0.03 : 0.055;
    g.add(mesh);
  } else {
    // Diaries, notes, clues, scrolls, rosary, gear, golden ball
    const isBall = id === 'es_golden_ball';
    const mesh = new THREE.Mesh(
      isBall ? new THREE.SphereGeometry(0.08, 12, 12) : new THREE.BoxGeometry(0.18, 0.032, 0.24),
      isBall
        ? brassMat
        : new THREE.MeshStandardMaterial({
            color: id.includes('note') || id.includes('clue') ? 0xe7dec8 : 0x5c2b20,
            roughness: 0.85,
          })
    );
    mesh.position.y = isBall ? 0.08 : 0.018;
    mesh.rotation.y = 0.28;
    g.add(mesh);
  }

  // Subtle floating glint indicator above uncollected physical item
  const glint = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.042, 0),
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.82,
    })
  );
  glint.position.y = 0.22;
  g.add(glint);

  return { group: g, glint };
}

export function buildWhiteDayDoor3D(opts: {
  door: RoomDoor;
  room: RoomDefinition;
  roomTitle: string;
  lockedText: string;
  stairsTag: string;
  secretTag: string;
  openTag: string;
  isLocked: boolean;
  isMorningHome: boolean;
  renderer: THREE.WebGLRenderer;
  frostedTex: THREE.CanvasTexture;
  disposables: Array<{ dispose: () => void }>;
}): { group: THREE.Group; meta: DoorVisualMeta } | null {
  const { door, room, roomTitle, lockedText, stairsTag, secretTag, openTag, isLocked, isMorningHome, frostedTex, disposables } = opts;

  const isSecretDoor = Boolean(door.secretFlag);
  const cx = door.x + door.w / 2;
  const cz = door.y + door.h / 2;

  const isStairs =
    door.targetRoom.startsWith('f2_') ||
    door.targetRoom.startsWith('f3_') ||
    door.targetRoom.startsWith('f4_') ||
    door.targetRoom.startsWith('f5_') ||
    door.targetRoom.startsWith('f6_') ||
    door.targetRoom === 'basement' ||
    door.targetRoom === 'atrium' && room.id !== 'classroom' && room.id !== 'library' && room.id !== 'director' && room.id !== 'infirmary';

  // Determine wall attachment & facing yaw (door front faces +Z in local space)
  let wallSide: 'N' | 'S' | 'W' | 'E' | 'INT_NS' | 'INT_EW' = 'N';
  let yaw = 0;
  let px = cx;
  let pz = cz;
  let spanWidth = Math.max(0.95, door.w * 0.94);

  if (door.y <= 1.25) {
    wallSide = 'N';
    yaw = 0; // faces +Z (South into room)
    pz = 1.06;
    spanWidth = Math.max(1.02, door.w * 0.94);
  } else if (door.y + door.h >= room.height - 1.25) {
    wallSide = 'S';
    yaw = Math.PI; // faces -Z (North into room)
    pz = room.height - 1.06;
    spanWidth = Math.max(1.02, door.w * 0.94);
  } else if (door.x <= 1.25) {
    wallSide = 'W';
    yaw = Math.PI / 2; // faces +X (East into room)
    px = 1.06;
    spanWidth = Math.max(1.02, door.h * 0.94);
  } else if (door.x + door.w >= room.width - 1.25) {
    wallSide = 'E';
    yaw = -Math.PI / 2; // faces -X (West into room)
    px = room.width - 1.06;
    spanWidth = Math.max(1.02, door.h * 0.94);
  } else if (door.w >= door.h) {
    wallSide = 'INT_NS';
    yaw = 0;
    spanWidth = Math.max(1.02, door.w * 0.94);
  } else {
    wallSide = 'INT_EW';
    yaw = Math.PI / 2;
    spanWidth = Math.max(1.02, door.h * 0.94);
  }

  const g = new THREE.Group();
  g.position.set(px, 0, pz);
  g.rotation.y = yaw;

  const frameWoodMat = new THREE.MeshStandardMaterial({
    color: isMorningHome ? 0x6b462b : isSecretDoor ? 0x26142e : 0x2c1e15,
    roughness: 0.72,
    metalness: 0.12,
  });
  const leafWoodMat = new THREE.MeshStandardMaterial({
    color: isMorningHome ? 0x8b5d3b : isSecretDoor ? 0x351b40 : isStairs ? 0x273530 : 0x452d1d,
    roughness: 0.68,
    metalness: 0.14,
  });
  const metalTrackMat = new THREE.MeshStandardMaterial({
    color: 0x525c66,
    metalness: 0.78,
    roughness: 0.34,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a342,
    metalness: 0.86,
    roughness: 0.25,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    map: frostedTex,
    color: isLocked ? 0xd4a3a3 : 0xcde3dc,
    emissive: isLocked ? 0x450a0a : isMorningHome ? 0xfff3d6 : 0x1e3831,
    emissiveIntensity: isMorningHome ? 0.55 : 0.42,
    roughness: 0.26,
    metalness: 0.08,
    transparent: true,
    opacity: 0.92,
  });
  disposables.push(frameWoodMat, leafWoodMat, metalTrackMat, brassMat, glassMat);

  const doorH = 2.24;
  const frameThick = 0.085;
  const jambDepth = wallSide.startsWith('INT') ? 0.2 : 0.14;

  // Outer architectural door jambs + header + threshold strip
  const jambGeoL = new THREE.BoxGeometry(frameThick, doorH, jambDepth);
  const jambL = new THREE.Mesh(jambGeoL, frameWoodMat);
  jambL.position.set(-spanWidth / 2, doorH / 2, 0);
  const jambR = jambL.clone();
  jambR.position.x = spanWidth / 2;

  const headerGeo = new THREE.BoxGeometry(spanWidth + frameThick, 0.11, jambDepth + 0.02);
  const header = new THREE.Mesh(headerGeo, frameWoodMat);
  header.position.set(0, doorH, 0);

  const thresholdGeo = new THREE.BoxGeometry(spanWidth + 0.04, 0.025, jambDepth + 0.12);
  const threshold = new THREE.Mesh(thresholdGeo, metalTrackMat);
  threshold.position.set(0, 0.012, 0.04);

  // Upper frosted glass transom above door header (authentic Yeondu High School hall signature)
  const transomH = 0.34;
  const transomFrameGeo = new THREE.BoxGeometry(spanWidth + frameThick, transomH, jambDepth);
  const transomGlassGeo = new THREE.BoxGeometry(spanWidth - frameThick * 0.6, transomH - 0.07, 0.03);
  const transomFrame = new THREE.Mesh(transomFrameGeo, frameWoodMat);
  transomFrame.position.set(0, doorH + transomH / 2 + 0.04, 0);
  const transomGlass = new THREE.Mesh(transomGlassGeo, glassMat);
  transomGlass.position.set(0, doorH + transomH / 2 + 0.04, 0.035);

  disposables.push(jambGeoL, headerGeo, thresholdGeo, transomFrameGeo, transomGlassGeo);
  g.add(jambL, jambR, header, threshold, transomFrame, transomGlass);

  if (isStairs) {
    // Visible stairwell steps & yellow safety nosing + green illuminated EXIT sign
    const stepMat = new THREE.MeshStandardMaterial({ color: 0x353b3c, roughness: 0.88 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5 });
    disposables.push(stepMat, yellowMat);
    for (let s = 0; s < 4; s++) {
      const stGeo = new THREE.BoxGeometry(spanWidth * 0.86, 0.12, 0.16);
      const st = new THREE.Mesh(stGeo, stepMat);
      st.position.set(0, 0.08 + s * 0.14, 0.06 - s * 0.05);
      const trimGeo = new THREE.BoxGeometry(spanWidth * 0.86, 0.02, 0.03);
      const trim = new THREE.Mesh(trimGeo, yellowMat);
      trim.position.set(0, 0.14 + s * 0.14, 0.13 - s * 0.05);
      disposables.push(stGeo, trimGeo);
      g.add(st, trim);
    }
    // Fire door upper slab behind steps + glowing green EXIT box
    const metalLeafGeo = new THREE.BoxGeometry(spanWidth * 0.9, 1.56, 0.06);
    const metalLeaf = new THREE.Mesh(metalLeafGeo, leafWoodMat);
    metalLeaf.position.set(0, 1.38, -0.02);
    const exitTex = createSchoolPropTexture('exit_sign', 'EXIT');
    const exitMat = new THREE.MeshStandardMaterial({
      map: exitTex,
      emissive: 0x22c55e,
      emissiveMap: exitTex,
      emissiveIntensity: 1.35,
      roughness: 0.35,
    });
    const exitGeo = new THREE.BoxGeometry(0.46, 0.2, 0.08);
    const exitSign = new THREE.Mesh(exitGeo, exitMat);
    exitSign.position.set(0, doorH + transomH + 0.18, 0.06);
    disposables.push(metalLeafGeo, exitTex, exitMat, exitGeo);
    g.add(metalLeaf, exitSign);
  } else {
    // Classic White Day Double or Sliding Classroom Door with Frosted Upper Glass Panes
    const leafW = spanWidth > 1.45 ? (spanWidth - 0.14) / 2 : spanWidth - 0.1;
    const leafPositions = spanWidth > 1.45 ? [-leafW / 2 - 0.015, leafW / 2 + 0.015] : [0];

    // Top sliding aluminum rail (distinct signature of Korean sliding classroom doors)
    const railGeo = new THREE.BoxGeometry(spanWidth + 0.08, 0.055, 0.06);
    const rail = new THREE.Mesh(railGeo, metalTrackMat);
    rail.position.set(0, doorH - 0.05, 0.05);
    disposables.push(railGeo);
    g.add(rail);

    for (let i = 0; i < leafPositions.length; i++) {
      const lx = leafPositions[i];
      // Lower solid wooden panel + kickplate
      const lowH = 1.06;
      const lowGeo = new THREE.BoxGeometry(leafW, lowH, 0.06);
      const low = new THREE.Mesh(lowGeo, leafWoodMat);
      low.position.set(lx, lowH / 2 + 0.02, 0);
      low.castShadow = low.receiveShadow = true;

      const kickGeo = new THREE.BoxGeometry(leafW - 0.02, 0.18, 0.068);
      const kick = new THREE.Mesh(kickGeo, metalTrackMat);
      kick.position.set(lx, 0.11, 0);

      // Upper frosted glass window inside wooden sash rails
      const winH = 0.96;
      const sideRailW = 0.08;
      const sideLGeo = new THREE.BoxGeometry(sideRailW, winH, 0.06);
      const sideL = new THREE.Mesh(sideLGeo, leafWoodMat);
      sideL.position.set(lx - leafW / 2 + sideRailW / 2, 1.56, 0);
      const sideR = sideL.clone();
      sideR.position.x = lx + leafW / 2 - sideRailW / 2;

      const topRailGeo = new THREE.BoxGeometry(leafW, 0.1, 0.06);
      const topRail = new THREE.Mesh(topRailGeo, leafWoodMat);
      topRail.position.set(lx, 2.08, 0);

      const paneW = Math.max(0.2, leafW - sideRailW * 2);
      const paneGeo = new THREE.BoxGeometry(paneW, winH - 0.06, 0.025);
      const pane = new THREE.Mesh(paneGeo, glassMat);
      pane.position.set(lx, 1.56, 0.005);

      // Vertical wooden mullion inside frosted glass + brass pull/lever handle
      const mullGeo = new THREE.BoxGeometry(0.032, winH - 0.06, 0.036);
      const mull = new THREE.Mesh(mullGeo, leafWoodMat);
      mull.position.set(lx, 1.56, 0.008);

      const handleX = leafPositions.length > 1 ? (i === 0 ? lx + leafW * 0.36 : lx - leafW * 0.36) : lx + leafW * 0.36;
      const handleGeo = new THREE.BoxGeometry(0.04, 0.16, 0.06);
      const handle = new THREE.Mesh(handleGeo, brassMat);
      handle.position.set(handleX, 1.02, 0.055);

      disposables.push(lowGeo, kickGeo, sideLGeo, topRailGeo, paneGeo, mullGeo, handleGeo);
      g.add(low, kick, sideL, sideR, topRail, pane, mull, handle);
    }
  }

  // Padlock & chain hardware on locked doors
  if (isLocked) {
    const lockPlateGeo = new THREE.BoxGeometry(0.24, 0.06, 0.075);
    const lockPlate = new THREE.Mesh(lockPlateGeo, metalTrackMat);
    lockPlate.position.set(0, 1.02, 0.06);
    const padlockGeo = new THREE.BoxGeometry(0.11, 0.14, 0.055);
    const padlock = new THREE.Mesh(padlockGeo, brassMat);
    padlock.position.set(0, 0.92, 0.085);
    const shackleGeo = new THREE.TorusGeometry(0.04, 0.012, 8, 12, Math.PI);
    const shackle = new THREE.Mesh(shackleGeo, metalTrackMat);
    shackle.position.set(0, 0.99, 0.085);
    disposables.push(lockPlateGeo, padlockGeo, shackleGeo);
    g.add(lockPlate, padlock, shackle);
  }

  // 3D Wooden/Brass Door Nameplate Plaque mounted at clear eye level (or above header)
  const kind: DoorVisualMeta['kind'] = isSecretDoor
    ? 'secret'
    : isLocked
      ? 'locked'
      : isStairs
        ? 'stairs'
        : 'normal';
  const subtitle = isSecretDoor
    ? secretTag
    : isLocked
      ? lockedText
      : isStairs
        ? stairsTag
        : openTag;
  const plaqueTex = createDoorPlaqueTexture(roomTitle, subtitle, kind);
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.42,
    metalness: 0.18,
    emissive: isLocked ? 0x450a0a : isSecretDoor ? 0x3b0764 : 0x1c140c,
    emissiveIntensity: 0.42,
  });
  const plaqueW = Math.min(0.86, Math.max(0.56, spanWidth * 0.62));
  const plaqueH = plaqueW * 0.32;
  const plaqueGeo = new THREE.BoxGeometry(plaqueW, plaqueH, 0.032);
  const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
  plaque.position.set(0, 1.82, 0.07);
  disposables.push(plaqueTex, plaqueMat, plaqueGeo);
  g.add(plaque);

  // If interior doorway, also add plaque facing the opposite side so readable from both sides!
  if (wallSide.startsWith('INT')) {
    const plaqueBack = plaque.clone();
    plaqueBack.rotation.y = Math.PI;
    plaqueBack.position.set(0, 1.82, -0.07);
    g.add(plaqueBack);
  }

  // Status indicator lamp above transom
  const lampColor = isLocked ? 0xef4444 : isSecretDoor ? 0xc084fc : isStairs ? 0x22c55e : 0xf59e0b;
  const lampMat = new THREE.MeshStandardMaterial({
    color: lampColor,
    emissive: lampColor,
    emissiveIntensity: 1.45,
  });
  const lampGeo = new THREE.BoxGeometry(0.24, 0.055, 0.1);
  const lamp = new THREE.Mesh(lampGeo, lampMat);
  lamp.position.set(0, doorH + transomH + 0.05, 0.07);
  disposables.push(lampMat, lampGeo);
  g.add(lamp);

  return {
    group: g,
    meta: {
      door,
      centerX: px,
      centerY: 1.25,
      centerZ: pz,
      width: spanWidth,
      depth: jambDepth,
      kind,
    },
  };
}

function getCollectibleMountHeight(prop: WorldProp): { y: number; offsetZ: number } {
  switch (prop.type) {
    case 'desk':
    case 'director_desk':
    case 'reception_desk':
    case 'cafeteria_table':
    case 'lab_table':
    case 'typewriter_desk':
    case 'desk_overturned':
    case 'candle_table':
    case 'coffee_table':
    case 'kitchen_counter':
      return { y: 0.72, offsetZ: 0 };
    case 'bed':
    case 'bunk_bed':
      return { y: 0.66, offsetZ: 0 };
    case 'chair':
    case 'pouf_stool':
    case 'pew':
      return { y: 0.48, offsetZ: 0 };
    case 'altar':
    case 'mask_pedestal':
    case 'sword_pedestal':
    case 'tear_stone_pedestal':
    case 'curse_book_pedestal':
    case 'wl_talisman_shrine':
      return { y: 0.94, offsetZ: 0 };
    case 'fountain':
    case 'special_fountain':
      return { y: 0.48, offsetZ: 0.25 };
    case 'locker':
    case 'medicine_cabinet':
      return { y: 0.94, offsetZ: Math.max(0.22, prop.h * 0.42) };
    case 'bookshelf':
    case 'bookshelf_secret':
    case 'rainbow_book':
      return { y: 1.08, offsetZ: Math.max(0.18, prop.h * 0.36) };
    case 'sofa_crimson':
      return { y: 0.44, offsetZ: 0.08 };
    case 'crate':
    case 'moving_box':
      return { y: 0.81, offsetZ: 0 };
    case 'plant_dead':
    case 'potted_plant':
      return { y: 0.38, offsetZ: 0.16 };
    default:
      return { y: prop.solid ? 0.8 : 0.04, offsetZ: 0 };
  }
}

export function buildRealisticProp3D(
  prop: WorldProp,
  room: RoomDefinition,
  unlockedFlags: Set<string>,
  collectedIds: Set<string>,
  itemGlintsOut?: THREE.Mesh[]
): THREE.Group | null {
  const g = new THREE.Group();
  const cx = prop.x + prop.w / 2;
  const cz = prop.y + prop.h / 2;
  g.position.set(cx, 0, cz);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x523420, roughness: 0.76 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x2b1b10, roughness: 0.84 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x4d5863, metalness: 0.76, roughness: 0.36 });
  const rustSteelMat = new THREE.MeshStandardMaterial({ color: 0x3b3531, metalness: 0.62, roughness: 0.58 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x6b171b, roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc2932e, metalness: 0.84, roughness: 0.28 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xcfc7b4, roughness: 0.92 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xd9e0de, roughness: 0.28, metalness: 0.06 });

  const pw = Math.max(0.32, prop.w * 0.9);
  const pd = Math.max(0.32, prop.h * 0.9);

  // Place visible physical 3D collectible on top of furniture when not yet collected!
  const attachCollectibleIfAvailable = (targetGroup: THREE.Group) => {
    if (!prop.interactId || collectedIds.has(prop.interactId)) return;
    const itemId = resolveInteractItemId(prop.interactId);
    if (!itemId) return;
    const { y, offsetZ } = getCollectibleMountHeight(prop);
    const { group: itemMesh, glint } = buildCollectibleItem3D(itemId);
    itemMesh.position.set(0, y, offsetZ);
    targetGroup.add(itemMesh);
    if (itemGlintsOut) {
      itemGlintsOut.push(glint);
    }
  };

  if (prop.type === 'carpet' || prop.type === 'patterned_rug' || prop.type === 'welcome_mat') {
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(prop.w, prop.h),
      new THREE.MeshStandardMaterial({
        color: prop.type === 'carpet' ? 0x4d1519 : 0x38342e,
        roughness: 0.96,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.015;
    rug.receiveShadow = true;
    g.add(rug);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'bloodstain') {
    const r = Math.min(pw, pd) * 0.46;
    const poolMat = new THREE.MeshStandardMaterial({
      color: 0x52090c,
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mainPool = new THREE.Mesh(new THREE.CircleGeometry(r, 16), poolMat);
    mainPool.rotation.x = -Math.PI / 2;
    mainPool.position.y = 0.022;
    const dropA = new THREE.Mesh(new THREE.CircleGeometry(r * 0.35, 10), poolMat);
    dropA.rotation.x = -Math.PI / 2;
    dropA.position.set(r * 0.75, 0.023, r * 0.35);
    const dropB = new THREE.Mesh(new THREE.CircleGeometry(r * 0.24, 10), poolMat);
    dropB.rotation.x = -Math.PI / 2;
    dropB.position.set(-r * 0.65, 0.023, -r * 0.42);
    g.add(mainPool, dropA, dropB);
    return g;
  }

  if (prop.type === 'knight_guardian') {
    if (unlockedFlags.has('secret_knight_chamber')) {
      g.position.x -= 2;
    }
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3f434a, roughness: 0.9 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.92), stoneMat);
    plinth.position.y = 0.17;
    plinth.castShadow = plinth.receiveShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.84), stoneMat);
    trim.position.y = 0.37;
    const greavesL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.5, 10), steelMat);
    greavesL.position.set(-0.11, 0.65, 0);
    const greavesR = greavesL.clone();
    greavesR.position.x = 0.11;
    const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.26), crimsonMat);
    tabard.position.y = 0.82;
    const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.46, 10), steelMat);
    cuirass.position.y = 1.12;
    cuirass.castShadow = true;
    const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), steelMat);
    pauldronL.position.set(-0.26, 1.28, 0);
    const pauldronR = pauldronL.clone();
    pauldronR.position.x = 0.26;
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.26, 10), steelMat);
    helm.position.y = 1.48;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.16), steelMat);
    visor.position.set(0, 1.47, 0.08);
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.26), crimsonMat);
    plume.position.set(0, 1.66, -0.04);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.38), crimsonMat);
    shield.position.set(-0.34, 0.98, 0.06);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 0.09), steelMat);
    sword.position.set(0.32, 0.88, 0.12);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.08), brassMat);
    guard.position.set(0.32, 1.22, 0.12);
    g.add(plinth, trim, greavesL, greavesR, tabard, cuirass, pauldronL, pauldronR, helm, visor, plume, shield, sword, guard);
    return g;
  }

  if (prop.type === 'bed' || prop.type === 'bunk_bed') {
    const mattressMat = new THREE.MeshStandardMaterial({ color: 0x9fa399, roughness: 0.92 });
    const blanketMat = new THREE.MeshStandardMaterial({ color: 0x3b4942, roughness: 0.94 });
    for (const [lx, lz] of [[-pw * 0.42, -pd * 0.42], [pw * 0.42, -pd * 0.42], [-pw * 0.42, pd * 0.42], [pw * 0.42, pd * 0.42]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), rustSteelMat);
      leg.position.set(lx, 0.26, lz);
      g.add(leg);
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.92, 0.08, pd * 0.92), rustSteelMat);
    frame.position.y = 0.46;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.86, 0.16, pd * 0.86), mattressMat);
    mattress.position.y = 0.56;
    mattress.castShadow = mattress.receiveShadow = true;
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.88, 0.18, pd * 0.54), blanketMat);
    blanket.position.set(0, 0.57, pd * 0.14);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.54, 0.08, 0.26), paperMat);
    pillow.position.set(0, 0.66, -pd * 0.28);
    const headRail = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.92, 0.42, 0.05), rustSteelMat);
    headRail.position.set(0, 0.72, -pd * 0.44);
    const sideRailL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, pd * 0.65), rustSteelMat);
    sideRailL.position.set(-pw * 0.45, 0.68, 0);
    g.add(frame, mattress, blanket, pillow, headRail, sideRailL);
    if (prop.type === 'bunk_bed') {
      const topBunk = mattress.clone();
      topBunk.position.y = 1.32;
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.5, 8), rustSteelMat);
      postL.position.set(-pw * 0.42, 0.75, -pd * 0.42);
      const postR = postL.clone();
      postR.position.x = pw * 0.42;
      g.add(topBunk, postL, postR);
    }
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (
    prop.type === 'desk' ||
    prop.type === 'desk_overturned' ||
    prop.type === 'director_desk' ||
    prop.type === 'reception_desk' ||
    prop.type === 'cafeteria_table' ||
    prop.type === 'lab_table' ||
    prop.type === 'typewriter_desk' ||
    prop.type === 'coffee_table' ||
    prop.type === 'kitchen_counter'
  ) {
    const deskGroup = new THREE.Group();
    const legH = prop.type === 'coffee_table' ? 0.44 : 0.68;
    const topMat = prop.type === 'lab_table' || prop.type === 'kitchen_counter' ? steelMat : woodMat;
    const top = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.06, pd), topMat);
    top.position.y = legH;
    top.castShadow = top.receiveShadow = true;
    deskGroup.add(top);

    for (const [lx, lz] of [[-pw * 0.42, -pd * 0.4], [pw * 0.42, -pd * 0.4], [-pw * 0.42, pd * 0.4], [pw * 0.42, pd * 0.4]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, legH, 8), rustSteelMat);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      deskGroup.add(leg);
    }

    if (prop.type === 'director_desk' || prop.type === 'reception_desk' || prop.type === 'kitchen_counter') {
      const drawers = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.9, legH * 0.82, pd * 0.82), darkWoodMat);
      drawers.position.y = legH * 0.42;
      deskGroup.add(drawers);
      if (prop.type === 'director_desk') {
        const lampShade = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.09, 10),
          new THREE.MeshStandardMaterial({ color: 0x166534, emissive: 0x14532d, emissiveIntensity: 0.4 })
        );
        lampShade.position.set(pw * 0.34, legH + 0.24, -pd * 0.2);
        const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.2, 8), brassMat);
        lampPole.position.set(pw * 0.34, legH + 0.12, -pd * 0.2);
        deskGroup.add(lampShade, lampPole);
      }
    } else {
      const underShelf = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.82, 0.12, pd * 0.72), darkWoodMat);
      underShelf.position.y = legH - 0.1;
      deskGroup.add(underShelf);
    }

    if (prop.type === 'desk_overturned') {
      deskGroup.rotation.z = 1.25;
      deskGroup.rotation.y = 0.25;
      deskGroup.position.y = pw * 0.4;
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.01, 0.3), paperMat);
      sheet.position.set(0.32, 0.012, 0.18);
      sheet.rotation.y = 0.5;
      g.add(sheet);
    } else if (prop.type === 'lab_table') {
      const beaker = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.065, 0.18, 10),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.1 })
      );
      beaker.position.set(-pw * 0.24, legH + 0.12, 0.08);
      const flask = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.16, 10),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, transparent: true, opacity: 0.65, roughness: 0.1 })
      );
      flask.position.set(pw * 0.22, legH + 0.11, -0.06);
      deskGroup.add(beaker, flask);
    } else if (prop.type === 'typewriter_desk') {
      const tw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.26), rustSteelMat);
      tw.position.set(0, legH + 0.1, 0);
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.02), paperMat);
      page.position.set(0, legH + 0.2, -0.04);
      deskGroup.add(tw, page);
    } else {
      // Classroom notebook & pencil stack on school desks
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.026, 0.3),
        new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 })
      );
      book.position.set(-pw * 0.18, legH + 0.04, 0.04);
      book.rotation.y = 0.14;
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.26), paperMat);
      sheet.position.set(pw * 0.18, legH + 0.036, -0.04);
      sheet.rotation.y = -0.2;
      deskGroup.add(book, sheet);
    }
    g.add(deskGroup);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'chair' || prop.type === 'theater_seat' || prop.type === 'pew' || prop.type === 'pouf_stool') {
    const seatMat = prop.type === 'theater_seat' ? crimsonMat : woodMat;
    for (const [lx, lz] of [[-pw * 0.36, -pd * 0.36], [pw * 0.36, -pd * 0.36], [-pw * 0.36, pd * 0.36], [pw * 0.36, pd * 0.36]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.42, 6), rustSteelMat);
      leg.position.set(lx, 0.21, lz);
      g.add(leg);
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.85, 0.06, pd * 0.85), seatMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    g.add(seat);
    if (prop.type !== 'pouf_stool') {
      const back = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.85, 0.42, 0.06), seatMat);
      back.position.set(0, 0.68, -pd * 0.38);
      g.add(back);
    }
    attachCollectibleIfAvailable(g);
    return g;
  }

  // Distinct School Steel Lockers (clearly narrow, slanted dust cap, ventilation louvers, number badge — NEVER looks like doors!)
  if (prop.type === 'locker' || prop.type === 'locker_hide' || prop.type === 'locker_secret') {
    const isHide = prop.type === 'locker_hide';
    const isSecret = prop.type === 'locker_secret';
    const lw = Math.min(0.68, pw * 0.84);
    const ld = Math.min(0.62, pd * 0.82);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(lw, 1.82, ld),
      new THREE.MeshStandardMaterial({
        color: isHide ? 0x354659 : isSecret ? 0x332b3b : 0x26303a,
        metalness: 0.7,
        roughness: 0.42,
      })
    );
    body.position.y = 0.91;
    body.castShadow = body.receiveShadow = true;

    // Slanted steel locker dust hood on top
    const hood = new THREE.Mesh(
      new THREE.CylinderGeometry(lw * 0.56, lw * 0.72, 0.16, 4),
      steelMat
    );
    hood.rotation.y = Math.PI / 4;
    hood.position.y = 1.9;
    g.add(body, hood);

    // Front locker door (slightly ajar for hiding/secret)
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-lw * 0.44, 0.91, ld * 0.5 + 0.015);
    if (isHide) doorPivot.rotation.y = -0.32;
    if (isSecret) doorPivot.rotation.y = 0.16;

    const lockerDoor = new THREE.Mesh(
      new THREE.BoxGeometry(lw * 0.88, 1.7, 0.03),
      new THREE.MeshStandardMaterial({
        color: isHide ? 0x3c5066 : 0x2b3642,
        metalness: 0.68,
        roughness: 0.44,
      })
    );
    lockerDoor.position.x = lw * 0.44;
    doorPivot.add(lockerDoor);

    // Stamped horizontal louver vents top & bottom (signature locker silhouette)
    const louverMat = new THREE.MeshBasicMaterial({ color: 0x090c10 });
    for (let i = 0; i < 4; i++) {
      const lTop = new THREE.Mesh(new THREE.BoxGeometry(lw * 0.52, 0.022, 0.015), louverMat);
      lTop.position.set(lw * 0.44, 0.68 - i * 0.05, 0.02);
      const lBot = lTop.clone();
      lBot.position.y = -0.58 - i * 0.05;
      doorPivot.add(lTop, lBot);
    }

    // Numbered metallic locker tag (01..12)
    const numStr = String((Math.abs(Math.floor(prop.x * 3 + prop.y * 7)) % 12) + 1).padStart(2, '0');
    const plateTex = createSchoolPropTexture('locker_plate', numStr);
    const numPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.09),
      new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35 })
    );
    numPlate.position.set(lw * 0.44, 0.32, 0.022);
    doorPivot.add(numPlate);

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.15, 0.035),
      isHide ? brassMat : steelMat
    );
    handle.position.set(lw * 0.78, 0.02, 0.025);
    doorPivot.add(handle);

    if (isSecret) {
      // Torn crimson ritual talisman strip & floor scratch tell on secret locker
      const talisman = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.24, 0.01),
        new THREE.MeshStandardMaterial({
          color: 0xdc2626,
          emissive: 0x7f1d1d,
          emissiveIntensity: 0.65,
        })
      );
      talisman.position.set(lw * 0.44, 0.1, 0.024);
      talisman.rotation.z = 0.2;
      doorPivot.add(talisman);
    }

    g.add(doorPivot);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'medicine_cabinet') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.88, 1.55, pd * 0.85), porcelainMat);
    cab.position.y = 0.775;
    cab.castShadow = true;
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(pw * 0.72, 0.75, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.48, roughness: 0.12 })
    );
    glass.position.set(0, 1.12, pd * 0.43);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.02), crimsonMat);
    crossH.position.set(0, 1.12, pd * 0.45);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 0.02), crimsonMat);
    crossV.position.set(0, 1.12, pd * 0.45);
    g.add(cab, glass, crossH, crossV);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'candle_table' || prop.type === 'nightstand_lamp') {
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.9, 0.06, pd * 0.9), darkWoodMat);
    tableTop.position.y = 0.68;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.68, 10), darkWoodMat);
    ped.position.y = 0.34;
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.05, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: 0xe7dec8, roughness: 0.7 })
    );
    candle.position.set(-pw * 0.2, 0.78, -pd * 0.15);
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    flame.position.set(-pw * 0.2, 0.88, -pd * 0.15);
    g.add(tableTop, ped, candle, flame);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'janitor_cart') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.85, 0.08, pd * 0.85), rustSteelMat);
    base.position.y = 0.14;
    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 })
    );
    bucket.position.set(-pw * 0.16, 0.35, 0);
    const handleFrame = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.8, 0.72, 0.05), rustSteelMat);
    handleFrame.position.set(0, 0.52, -pd * 0.38);
    const mopStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 8), woodMat);
    mopStick.position.set(pw * 0.18, 0.72, 0.05);
    mopStick.rotation.z = -0.18;
    g.add(base, bucket, handleFrame, mopStick);
    return g;
  }

  if (prop.type === 'bookshelf' || prop.type === 'bookshelf_secret' || prop.type === 'trophy_case' || prop.type === 'rainbow_book') {
    const isSecret = prop.type === 'bookshelf_secret' || prop.type === 'rainbow_book';
    const frame = new THREE.Mesh(new THREE.BoxGeometry(pw, 1.95, pd), darkWoodMat);
    frame.position.y = 0.975;
    frame.castShadow = frame.receiveShadow = true;
    if (prop.type === 'bookshelf_secret') {
      // Shifted slightly crooked so observant players notice secret mechanism
      frame.rotation.y = 0.06;
    }
    g.add(frame);
    const bookColors =
      prop.type === 'rainbow_book'
        ? [0xdc2626, 0xf97316, 0xeab308, 0x22c55e, 0x3b82f6, 0xa855f7]
        : [0x5b1f1f, 0x1f3a34, 0x3b2f1c, 0x262e42, 0x4a253a];
    for (let s = 0; s < 4; s++) {
      const sy = 0.32 + s * 0.42;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.92, 0.04, pd * 0.92), woodMat);
      plank.position.set(0, sy, 0.02);
      g.add(plank);
      for (let b = 0; b < 5; b++) {
        const bh = 0.24 + ((s + b) % 3) * 0.03;
        const protrude = prop.type === 'rainbow_book' && s === 2 ? pd * 0.24 : pd * 0.12;
        const item = new THREE.Mesh(
          new THREE.BoxGeometry(pw * 0.12, bh, pd * 0.55),
          prop.type === 'trophy_case'
            ? brassMat
            : new THREE.MeshStandardMaterial({
                color: bookColors[(s + b) % bookColors.length],
                roughness: 0.76,
                emissive: prop.type === 'rainbow_book' && s === 2 ? bookColors[b % bookColors.length] : 0x000000,
                emissiveIntensity: prop.type === 'rainbow_book' && s === 2 ? 0.35 : 0,
              })
        );
        item.position.set(-pw * 0.32 + b * (pw * 0.15), sy + bh / 2 + 0.02, protrude);
        g.add(item);
      }
    }
    if (isSecret) {
      const dustMark = new THREE.Mesh(
        new THREE.PlaneGeometry(pw * 0.8, 0.28),
        new THREE.MeshBasicMaterial({ color: 0x111827, transparent: true, opacity: 0.5 })
      );
      dustMark.rotation.x = -Math.PI / 2;
      dustMark.position.set(0, 0.02, pd * 0.65);
      g.add(dustMark);
    }
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'grandfather_clock' || prop.type === 'wall_clock' || prop.type === 'clock_vault') {
    const faceTex = createSchoolPropTexture('clock_face');
    if (prop.type === 'wall_clock') {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 20), brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 2.05;
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.22, 20), new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.5 }));
      face.position.set(0, 2.05, 0.035);
      g.add(rim, face);
      return g;
    }
    const body = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.78, 2.15, pd * 0.75), darkWoodMat);
    body.position.y = 1.075;
    body.castShadow = true;
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(Math.min(pw, pd) * 0.28, 18),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.45 })
    );
    face.position.set(0, 1.78, pd * 0.39);
    const pendulum = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), brassMat);
    pendulum.rotation.x = Math.PI / 2;
    pendulum.position.set(0, 1.05, pd * 0.39);
    g.add(body, face, pendulum);
    return g;
  }

  if (prop.type === 'piano' || prop.type === 'music_stand') {
    if (prop.type === 'music_stand') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 1.05, 8), rustSteelMat);
      pole.position.y = 0.525;
      const tray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.03), darkWoodMat);
      tray.rotation.x = -0.5;
      tray.position.y = 1.08;
      g.add(pole, tray);
      attachCollectibleIfAvailable(g);
      return g;
    }
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(pw, 1.15, pd * 0.75), darkWoodMat);
    cabinet.position.y = 0.575;
    cabinet.castShadow = true;
    const keys = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.88, 0.06, pd * 0.35), porcelainMat);
    keys.position.set(0, 0.74, pd * 0.32);
    g.add(cabinet, keys);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (
    prop.type === 'altar' ||
    prop.type === 'wl_talisman_shrine' ||
    prop.type === 'mask_pedestal' ||
    prop.type === 'sword_pedestal' ||
    prop.type === 'tear_stone_pedestal' ||
    prop.type === 'curse_book_pedestal' ||
    prop.type === 'smartphone_prop'
  ) {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b3d42, roughness: 0.86 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.82, 0.88, pd * 0.82), stoneMat);
    plinth.position.y = 0.44;
    plinth.castShadow = true;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.86, 0.08, pd * 0.86), crimsonMat);
    cloth.position.y = 0.9;
    g.add(plinth, cloth);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'toilet_stall' || prop.type === 'toilet_stall_secret' || prop.type === 'ls_random_toilet' || prop.type === 'bathroom_sink') {
    if (prop.type === 'bathroom_sink') {
      const basin = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.88, 0.24, pd * 0.8), porcelainMat);
      basin.position.y = 0.82;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.72, 10), porcelainMat);
      ped.position.y = 0.36;
      const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), steelMat);
      faucet.position.set(0, 1.0, -pd * 0.25);
      g.add(basin, ped, faucet);
      return g;
    }
    const wall = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.92, 1.95, 0.06), steelMat);
    wall.position.set(0, 1.02, -pd * 0.42);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.4, 12), porcelainMat);
    bowl.position.set(0, 0.2, 0.04);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.18), porcelainMat);
    tank.position.set(0, 0.62, -0.22);
    g.add(wall, bowl, tank);
    return g;
  }

  if (prop.type === 'fire_cabinet' || prop.type === 'fuse_box' || prop.type === 'valve_panel' || prop.type === 'fg_gas_valve') {
    const isFire = prop.type === 'fire_cabinet';
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(pw * 0.78, 0.72, 0.22),
      isFire ? crimsonMat : rustSteelMat
    );
    box.position.y = 1.26;
    box.castShadow = true;
    g.add(box);
    if (isFire) {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.48, 10),
        new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.4, roughness: 0.35 })
      );
      tank.position.set(0, 1.24, 0.08);
      g.add(tank);
    } else {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.024, 8, 14), crimsonMat);
      wheel.position.set(0, 1.28, 0.14);
      g.add(wheel);
    }
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'crimson_door' || prop.type === 'rooftop_door' || prop.type === 'main_gate' || prop.type === 'lake_gate' || prop.type === 'wl_labyrinth_door') {
    const isMainGate = prop.type === 'main_gate' || prop.type === 'lake_gate';
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(pw, 2.25, Math.max(0.16, pd * 0.35)),
      new THREE.MeshStandardMaterial({
        color: isMainGate ? 0x1f2730 : 0x261215,
        roughness: 0.6,
        metalness: isMainGate ? 0.55 : 0.2,
      })
    );
    slab.position.y = 1.125;
    slab.castShadow = true;
    const sigil = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.52, Math.max(0.2, pd * 0.4)),
      new THREE.MeshStandardMaterial({
        color: isMainGate ? 0xd97706 : 0xb91c1c,
        emissive: isMainGate ? 0x78350f : 0x7f1d1d,
        emissiveIntensity: 0.85,
      })
    );
    sigil.position.y = 1.2;
    g.add(slab, sigil);
    return g;
  }

  if (prop.type === 'tv_console' || prop.type === 'fg_puppet_tv') {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.48, pd), darkWoodMat);
    stand.position.y = 0.24;
    const tv = new THREE.Mesh(
      new THREE.BoxGeometry(pw * 0.72, 0.5, pd * 0.65),
      new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.5 })
    );
    tv.position.y = 0.73;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(pw * 0.58, 0.36),
      new THREE.MeshStandardMaterial({
        color: prop.type === 'fg_puppet_tv' ? 0x7f1d1d : 0x3b4852,
        emissive: prop.type === 'fg_puppet_tv' ? 0xdc2626 : 0x64748b,
        emissiveIntensity: 0.55,
      })
    );
    screen.position.set(0, 0.74, pd * 0.33);
    g.add(stand, tv, screen);
    return g;
  }

  if (prop.type === 'vending_machine' || prop.type === 'refrigerator') {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(pw, 1.85, pd),
      new THREE.MeshStandardMaterial({
        color: prop.type === 'vending_machine' ? 0x1a2d42 : 0x75808a,
        roughness: 0.42,
        metalness: 0.5,
      })
    );
    body.position.y = 0.925;
    body.castShadow = body.receiveShadow = true;
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(pw * 0.65, 1.0),
      new THREE.MeshStandardMaterial({
        color: 0x8cc3d4,
        emissive: prop.type === 'vending_machine' ? 0x1f5f73 : 0x000000,
        emissiveIntensity: 0.45,
      })
    );
    glass.position.set(-pw * 0.06, 1.04, pd * 0.51);
    g.add(body, glass);
    return g;
  }

  if (
    prop.type === 'chalkboard' ||
    prop.type === 'bulletin_board' ||
    prop.type === 'wall_poster' ||
    prop.type === 'mirror' ||
    prop.type === 'cursed_mirror' ||
    prop.type === 'past_mirror' ||
    prop.type === 'ls_nightmare_mirror' ||
    prop.type === 'mirror_cracked_secret' ||
    prop.type === 'portrait' ||
    prop.type === 'portrait_secret' ||
    prop.type === 'blood_code_wall'
  ) {
    const isMirror = prop.type.includes('mirror');
    const isPortrait = prop.type === 'portrait' || prop.type === 'portrait_secret';
    const isChalk = prop.type === 'chalkboard';
    const frame = new THREE.Mesh(new THREE.BoxGeometry(pw, isChalk ? 1.05 : 0.92, 0.08), darkWoodMat);
    frame.position.y = 1.42;
    if (prop.type === 'portrait_secret' || prop.type === 'mirror_cracked_secret') {
      frame.rotation.z = 0.07; // Visibly crooked secret trigger!
    }
    let innerMat: THREE.MeshStandardMaterial;
    if (isChalk) {
      innerMat = new THREE.MeshStandardMaterial({ map: createSchoolPropTexture('chalkboard'), roughness: 0.88 });
    } else if (prop.type === 'bulletin_board' || prop.type === 'wall_poster') {
      innerMat = new THREE.MeshStandardMaterial({ map: createSchoolPropTexture('bulletin'), roughness: 0.85 });
    } else if (isPortrait) {
      innerMat = new THREE.MeshStandardMaterial({
        map: createSchoolPropTexture(prop.type === 'portrait_secret' ? 'portrait_secret' : 'portrait'),
        roughness: 0.68,
      });
    } else if (isMirror) {
      innerMat = new THREE.MeshStandardMaterial({
        color: 0x8ea0ad,
        metalness: 0.94,
        roughness: 0.12,
        emissive: prop.type === 'past_mirror' || prop.type === 'cursed_mirror' ? 0x1e3a8a : 0x000000,
        emissiveIntensity: 0.35,
      });
    } else {
      innerMat = crimsonMat;
    }
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(pw * 0.9, isChalk ? 0.9 : 0.78), innerMat);
    inner.position.set(0, 1.42, 0.045);
    if (prop.type === 'portrait_secret' || prop.type === 'mirror_cracked_secret') {
      inner.rotation.z = 0.07;
    }
    g.add(frame, inner);

    if (isChalk) {
      // Wooden chalk ledge + chalk sticks + duster
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.94, 0.05, 0.14), woodMat);
      ledge.position.set(0, 0.92, 0.09);
      const eraser = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.07), darkWoodMat);
      eraser.position.set(-pw * 0.22, 0.96, 0.1);
      g.add(ledge, eraser);
    }
    return g;
  }

  if (prop.type === 'window_moon' || prop.type === 'window_blinds' || prop.type === 'sunlit_window' || prop.type === 'escape_window') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(pw, 1.25, 0.1), darkWoodMat);
    frame.position.y = 1.48;
    const isSun = prop.type === 'sunlit_window';
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(pw * 0.84, 1.08),
      new THREE.MeshStandardMaterial({
        color: isSun ? 0xfef3c7 : 0x60a5fa,
        emissive: isSun ? 0xfde68a : 0x1e3a8a,
        emissiveIntensity: isSun ? 0.95 : 0.65,
        roughness: 0.18,
      })
    );
    glass.position.set(0, 1.48, 0.056);
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.12, 0.04), darkWoodMat);
    mullV.position.set(0, 1.48, 0.06);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.88, 0.05, 0.04), darkWoodMat);
    mullH.position.set(0, 1.48, 0.06);
    g.add(frame, glass, mullV, mullH);
    return g;
  }

  if (prop.type === 'statue_secret' || prop.type === 'brick_secret' || prop.type === 'grate_secret') {
    const stone = new THREE.MeshStandardMaterial({ color: 0x4b4f56, roughness: 0.85 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.85, prop.type === 'grate_secret' ? 0.08 : 1.15, pd * 0.85), stone);
    base.position.y = prop.type === 'grate_secret' ? 0.04 : 0.575;
    g.add(base);
    // Faint glowing crimson/amber clue fissure so secret triggers are discoverable in 3D
    const crack = new THREE.Mesh(
      new THREE.BoxGeometry(pw * 0.55, 0.06, pd * 0.55),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.85,
      })
    );
    crack.position.y = prop.type === 'grate_secret' ? 0.09 : 1.18;
    g.add(crack);
    return g;
  }

  if (prop.type === 'boiler' || prop.type === 'pipe_rack') {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.min(pw, pd) * 0.4, Math.min(pw, pd) * 0.42, 1.8, 14),
      rustSteelMat
    );
    tank.position.y = 0.9;
    tank.castShadow = true;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 8), steelMat);
    pipe.position.set(0.18, 1.15, 0);
    g.add(tank, pipe);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'potted_plant' || prop.type === 'plant_dead' || prop.type === 'dead_tree') {
    const isTree = prop.type === 'dead_tree';
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(isTree ? 0.34 : 0.2, isTree ? 0.4 : 0.14, isTree ? 0.25 : 0.36, 10),
      new THREE.MeshStandardMaterial({ color: 0x5c301e, roughness: 0.88 })
    );
    pot.position.y = 0.18;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.11, isTree ? 1.8 : 0.48, 8),
      darkWoodMat
    );
    trunk.position.y = isTree ? 1.05 : 0.46;
    const leaves = new THREE.Mesh(
      new THREE.DodecahedronGeometry(isTree ? 0.45 : 0.26, 0),
      new THREE.MeshStandardMaterial({
        color: prop.type === 'potted_plant' ? 0x224a2b : 0x3b3426,
        roughness: 0.88,
      })
    );
    leaves.position.y = isTree ? 1.85 : 0.68;
    g.add(pot, trunk, leaves);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'fountain' || prop.type === 'special_fountain' || prop.type === 'water_fountain') {
    const stone = new THREE.MeshStandardMaterial({ color: 0x454a4e, roughness: 0.86 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(pw * 0.46, pw * 0.5, 0.44, 16), stone);
    basin.position.y = 0.22;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(pw * 0.38, pw * 0.38, 0.46, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f3b47, roughness: 0.12, metalness: 0.25 })
    );
    water.position.y = 0.22;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.05, 10), stone);
    pillar.position.y = 0.56;
    g.add(basin, water, pillar);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'sofa_crimson') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.42, pd), crimsonMat);
    base.position.y = 0.21;
    const back = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.74, 0.2), crimsonMat);
    back.position.set(0, 0.38, -pd * 0.38);
    g.add(base, back);
    attachCollectibleIfAvailable(g);
    return g;
  }

  if (prop.type === 'skeleton') {
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.65 });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.65, 8), rustSteelMat);
    stand.position.y = 0.825;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.42, 8), boneMat);
    rib.position.y = 1.1;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), boneMat);
    skull.position.y = 1.48;
    g.add(stand, rib, skull);
    return g;
  }

  if (prop.type === 'specimen_jar') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 12), rustSteelMat);
    base.position.y = 0.04;
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.56, 12),
      new THREE.MeshStandardMaterial({
        color: 0x3b7a57,
        emissive: 0x16422b,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.72,
        roughness: 0.12,
      })
    );
    glass.position.y = 0.36;
    g.add(base, glass);
    return g;
  }

  if (prop.type === 'easel_painting' || prop.type === 'easel_secret') {
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), woodMat);
    legL.position.set(-0.22, 0.72, 0.06);
    legL.rotation.z = -0.14;
    const legR = legL.clone();
    legR.position.x = 0.22;
    legR.rotation.z = 0.14;
    const canvas = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.82, 0.04),
      new THREE.MeshStandardMaterial({
        map: createSchoolPropTexture(prop.type === 'easel_secret' ? 'portrait_secret' : 'portrait'),
        roughness: 0.75,
      })
    );
    canvas.position.set(0, 1.15, 0.06);
    canvas.rotation.x = -0.12;
    g.add(legL, legR, canvas);
    return g;
  }

  // Fallback sculpted crate/cabinet with metal banding + collectible support
  const hMesh = prop.solid ? 0.78 : 0.26;
  const crateMat = new THREE.MeshStandardMaterial({
    color: prop.interactId ? 0x5c3b24 : 0x2e3438,
    roughness: 0.8,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(pw, hMesh, pd), crateMat);
  body.position.y = hMesh / 2;
  body.castShadow = prop.solid;
  body.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.BoxGeometry(pw * 1.03, 0.06, pd * 1.03), rustSteelMat);
  rim.position.y = hMesh - 0.03;
  g.add(body, rim);
  attachCollectibleIfAvailable(g);
  return g;
}

export function addCorridorHorrorArchitecture(opts: {
  room: RoomDefinition;
  roomGroup: THREE.Group;
  isMorningHome: boolean;
  isSoftwareGl: boolean;
  wallCeilingY: number;
  ceilingMat: THREE.Material;
  pipeMat: THREE.Material;
  paperMat: THREE.Material;
  clothMat: THREE.Material;
  flickerLights: Array<{ light: THREE.PointLight; base: number; seed: number }>;
  disposables: Array<{ dispose: () => void }>;
}) {
  const { room, roomGroup, isMorningHome, wallCeilingY, ceilingMat, pipeMat, paperMat, clothMat, flickerLights, disposables } = opts;

  // Enclosed ceiling plane
  const ceilGeo = new THREE.PlaneGeometry(room.width, room.height);
  ceilGeo.rotateX(Math.PI / 2);
  disposables.push(ceilGeo);
  const ceiling = new THREE.Mesh(ceilGeo, ceilingMat);
  ceiling.position.set(room.width / 2, wallCeilingY, room.height / 2);
  roomGroup.add(ceiling);

  // Structural overhead ceiling beams
  const beamGeo = new THREE.BoxGeometry(room.width - 1.6, 0.16, 0.22);
  disposables.push(beamGeo);
  for (let z = 2.5; z < room.height - 1.5; z += 3.5) {
    const beam = new THREE.Mesh(beamGeo, pipeMat);
    beam.position.set(room.width / 2, wallCeilingY - 0.08, z);
    roomGroup.add(beam);
  }

  // Exposed horizontal pipes along walls
  const northPipeGeo = new THREE.CylinderGeometry(0.045, 0.045, Math.max(2, room.width - 2), 8);
  northPipeGeo.rotateZ(Math.PI / 2);
  const westPipeGeo = new THREE.CylinderGeometry(0.04, 0.04, Math.max(2, room.height - 2), 8);
  westPipeGeo.rotateX(Math.PI / 2);
  disposables.push(northPipeGeo, westPipeGeo);

  const pipeN1 = new THREE.Mesh(northPipeGeo, pipeMat);
  pipeN1.position.set(room.width / 2, wallCeilingY - 0.34, 1.06);
  const pipeN2 = new THREE.Mesh(northPipeGeo, pipeMat);
  pipeN2.position.set(room.width / 2, wallCeilingY - 0.48, 1.06);
  const pipeW1 = new THREE.Mesh(westPipeGeo, pipeMat);
  pipeW1.position.set(1.06, wallCeilingY - 0.38, room.height / 2);
  roomGroup.add(pipeN1, pipeN2, pipeW1);

  if (isMorningHome) return;

  // White Day School Wall Details: PA Intercom speaker, wall analog clock, and non-blocking wall shoe-cubbies/benches
  const speakerBoxMat = new THREE.MeshStandardMaterial({ color: 0x3b3831, roughness: 0.72 });
  const clockTex = createSchoolPropTexture('clock_face');
  const clockMat = new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.48 });
  const trimWoodMat = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.82 });
  const paGeo = new THREE.BoxGeometry(0.32, 0.24, 0.1);
  const clockGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16);
  clockGeo.rotateX(Math.PI / 2);
  disposables.push(speakerBoxMat, clockTex, clockMat, trimWoodMat, paGeo, clockGeo);

  // Place PA intercom speaker & clock high on North wall clear of doors
  const paX = Math.max(2.5, Math.min(room.width - 2.5, room.width * 0.28));
  const paBox = new THREE.Mesh(paGeo, speakerBoxMat);
  paBox.position.set(paX, 2.38, 1.05);
  const wallClock = new THREE.Mesh(clockGeo, clockMat);
  wallClock.position.set(Math.max(3, room.width * 0.72), 2.36, 1.04);
  roomGroup.add(paBox, wallClock);

  // Wall-hugging shallow school radiators & wooden shoe cubbies on safe open perimeter spans
  const radiatorMat = new THREE.MeshStandardMaterial({ color: 0x49514e, metalness: 0.65, roughness: 0.45 });
  const radGeo = new THREE.BoxGeometry(0.85, 0.62, 0.14);
  const cubbyGeo = new THREE.BoxGeometry(1.1, 0.92, 0.22);
  disposables.push(radiatorMat, radGeo, cubbyGeo);

  const isWallSpotClear = (wx: number, wz: number) => {
    for (const d of room.doors) {
      if (Math.hypot(wx - (d.x + d.w / 2), wz - (d.y + d.h / 2)) < 2.2) return false;
    }
    for (const p of room.props) {
      if (Math.hypot(wx - (p.x + p.w / 2), wz - (p.y + p.h / 2)) < 1.8) return false;
    }
    return true;
  };

  for (let wx = 3.5; wx < room.width - 3.5; wx += 4.5) {
    if (isWallSpotClear(wx, 1.1)) {
      const rad = new THREE.Mesh(radGeo, radiatorMat);
      rad.position.set(wx, 0.36, 1.09);
      roomGroup.add(rad);
    }
    if (isWallSpotClear(wx + 1.2, room.height - 1.1)) {
      const cubby = new THREE.Mesh(cubbyGeo, trimWoodMat);
      cubby.position.set(wx + 1.2, 0.46, room.height - 1.12);
      roomGroup.add(cubby);
    }
  }

  // Ceiling fluorescent tube fixtures + stopped ceiling fan in classrooms/lounges
  const rand = seededRand(room.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 17, 1984));
  const fixGeo = new THREE.BoxGeometry(0.95, 0.08, 0.2);
  const tubeGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8);
  tubeGeo.rotateZ(Math.PI / 2);
  const offTubeMat = new THREE.MeshStandardMaterial({ color: 0x2f3834, roughness: 0.4 });
  const litTubeMat = new THREE.MeshStandardMaterial({
    color: 0xbfe3d8,
    emissive: 0x7cb0a0,
    emissiveIntensity: 1.4,
  });
  disposables.push(fixGeo, tubeGeo, offTubeMat, litTubeMat);

  let lightIdx = 0;
  for (let z = 3; z < room.height - 2 && lightIdx < 3; z += 5.5) {
    const x = room.width / 2 + ((lightIdx % 2 === 0 ? -1 : 1) * Math.min(2.2, room.width * 0.14));
    const housing = new THREE.Mesh(fixGeo, pipeMat);
    housing.position.set(x, wallCeilingY - 0.04, z);
    const isWorking = rand() > 0.32;
    const tube = new THREE.Mesh(tubeGeo, isWorking ? litTubeMat : offTubeMat);
    tube.position.set(x, wallCeilingY - 0.1, z);
    roomGroup.add(housing, tube);

    if (isWorking) {
      const pt = new THREE.PointLight(0xa7cfc2, 1.45, 7.5, 1.8);
      pt.position.set(x, wallCeilingY - 0.22, z);
      roomGroup.add(pt);
      if (rand() < 0.72) {
        flickerLights.push({ light: pt, base: pt.intensity, seed: lightIdx * 4.7 + 1.3 });
      }
    }
    lightIdx++;
  }

  // Stopped overhead school ceiling fan at room center
  const fanRodGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8);
  const fanHubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12);
  const fanBladeGeo = new THREE.BoxGeometry(0.65, 0.015, 0.11);
  disposables.push(fanRodGeo, fanHubGeo, fanBladeGeo);
  const fanRod = new THREE.Mesh(fanRodGeo, pipeMat);
  fanRod.position.set(room.width / 2, wallCeilingY - 0.14, room.height / 2);
  const fanHub = new THREE.Mesh(fanHubGeo, pipeMat);
  fanHub.position.set(room.width / 2, wallCeilingY - 0.28, room.height / 2);
  roomGroup.add(fanRod, fanHub);
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(fanBladeGeo, trimWoodMat);
    const ang = (b * Math.PI) / 2 + 0.35;
    blade.position.set(
      room.width / 2 + Math.cos(ang) * 0.38,
      wallCeilingY - 0.28,
      room.height / 2 + Math.sin(ang) * 0.38
    );
    blade.rotation.y = -ang;
    roomGroup.add(blade);
  }

  // Instanced scattered crumpled school flyers & cloth sheets
  const paperCount = Math.min(26, Math.max(8, Math.floor((room.width * room.height) / 6)));
  const sheetGeo = new THREE.PlaneGeometry(0.24, 0.31);
  sheetGeo.rotateX(-Math.PI / 2);
  disposables.push(sheetGeo);
  const paperInst = new THREE.InstancedMesh(sheetGeo, paperMat, paperCount);
  paperInst.receiveShadow = true;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3(1, 1, 1);

  for (let i = 0; i < paperCount; i++) {
    const px = 1.4 + rand() * Math.max(1, room.width - 2.8);
    const pz = 1.4 + rand() * Math.max(1, room.height - 2.8);
    pos.set(px, 0.014 + (i % 3) * 0.001, pz);
    e.set(0, rand() * Math.PI * 2, 0);
    q.setFromEuler(e);
    scl.set(0.75 + rand() * 0.55, 1, 0.75 + rand() * 0.55);
    m4.compose(pos, q, scl);
    paperInst.setMatrixAt(i, m4);
  }
  paperInst.computeBoundingSphere();
  roomGroup.add(paperInst);

  const clothCount = Math.min(6, Math.max(2, Math.floor(room.width / 3)));
  const clothGeo = new THREE.BoxGeometry(0.55, 0.035, 0.42);
  disposables.push(clothGeo);
  const clothInst = new THREE.InstancedMesh(clothGeo, clothMat, clothCount);
  clothInst.receiveShadow = true;
  for (let i = 0; i < clothCount; i++) {
    pos.set(1.8 + rand() * Math.max(1, room.width - 3.6), 0.018, 1.8 + rand() * Math.max(1, room.height - 3.6));
    e.set(0, rand() * Math.PI * 2, 0);
    q.setFromEuler(e);
    scl.set(0.8 + rand() * 0.5, 0.7 + rand() * 0.8, 0.8 + rand() * 0.5);
    m4.compose(pos, q, scl);
    clothInst.setMatrixAt(i, m4);
  }
  clothInst.computeBoundingSphere();
  roomGroup.add(clothInst);
}
