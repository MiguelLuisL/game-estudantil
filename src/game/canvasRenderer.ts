import {
  Difficulty,
  Gender,
  RoomDefinition,
  WorldProp,
} from '../types/game';
import { getCameraZoom } from '../utils/deviceLayout';
import { TILE_SIZE } from './worldData';

export interface RenderState {
  room: RoomDefinition;
  playerX: number;
  playerY: number;
  playerAngle: number;
  playerMoving: boolean;
  playerGender: Gender;
  isHiding: boolean;
  hasTacticalFlashlight: boolean;
  stalkerActive: boolean;
  stalkerX: number;
  stalkerY: number;
  stalkerChasing: boolean;
  stalkerDistance: number;
  sanity: number;
  difficulty: Difficulty;
  timeSec: number;
  shakeX: number;
  shakeY: number;
  collectedInteractIds: Set<string>;
  unlockedFlags: Set<string>;
  nearbyInteractLabel: string | null;
  nearbyInteractPos: { x: number; y: number } | null;
  rainbowBookSpawned: boolean;
  cheatNightVision: boolean;
  cheatOmniFlashlight: boolean;
  cheatInvisible: boolean;
  cheatRadar: boolean;
  yumoPresent?: boolean;
  yumoPos?: { x: number; y: number };
  yumoFallen?: boolean;
  lucyPresent?: boolean;
  lucyPos?: { x: number; y: number };
  lucyGhostly?: boolean;
  blockerGhostPresent?: boolean;
  blockerGhostPos?: { x: number; y: number };
  firstVictimGhostPresent?: boolean;
  firstVictimGhostPos?: { x: number; y: number };
  illusionActive?: boolean;
  illusionStalkerX?: number;
  illusionStalkerY?: number;
  stalkerVariant?: 'faceless' | 'blonde_ghost' | 'red_girl' | 'wl_janitor';
  rcPlacedPartsCount?: number;
  isNightmareDlc?: boolean;
  stalkerStunnedTimer?: number;
  nightmareTraps?: Array<{ x: number; y: number; active: boolean }>;
  nightmareToiletPos?: { x: number; y: number } | null;
  pistolBeam?: { x1: number; y1: number; x2: number; y2: number; alpha: number } | null;
  isSebastian?: boolean;
  isMateus1984?: boolean;
  isSiko?: boolean;
  militaPresent?: boolean;
  militaPos?: { x: number; y: number };
  janitorPresent?: boolean;
  janitorPos?: { x: number; y: number };
  nightGuardPresent?: boolean;
  nightGuardPos?: { x: number; y: number };
  motherPresent?: boolean;
  motherPos?: { x: number; y: number };
}

let lightCanvas: HTMLCanvasElement | null = null;
let lightCtx: CanvasRenderingContext2D | null = null;

function getLightLayer(w: number, h: number): CanvasRenderingContext2D | null {
  const iw = Math.max(1, Math.round(w));
  const ih = Math.max(1, Math.round(h));
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCtx = lightCanvas.getContext('2d');
  }
  if (lightCanvas.width !== iw || lightCanvas.height !== ih) {
    lightCanvas.width = iw;
    lightCanvas.height = ih;
  }
  return lightCtx;
}

export function renderGameCanvas(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  state: RenderState
) {
  const { room, timeSec, difficulty, sanity } = state;
  const isNightmare = difficulty === 'nightmare';

  ctx.save();
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, viewW, viewH);

  // Responsive camera zoom for smartphone (portrait/landscape), tablet, and PC
  const zoom = getCameraZoom(viewW, viewH);
  const effW = viewW / zoom;
  const effH = viewH / zoom;

  const mapW = room.width * TILE_SIZE;
  const mapH = room.height * TILE_SIZE;

  let camX = state.playerX - effW / 2;
  let camY = state.playerY - effH / 2;

  if (mapW > effW) {
    camX = Math.max(0, Math.min(mapW - effW, camX));
  } else {
    camX = (mapW - effW) / 2;
  }
  if (mapH > effH) {
    camY = Math.max(0, Math.min(mapH - effH, camY));
  } else {
    camY = (mapH - effH) / 2;
  }

  camX += state.shakeX;
  camY += state.shakeY;

  ctx.scale(zoom, zoom);
  ctx.translate(-Math.round(camX), -Math.round(camY));

  // 1. Floor tiles
  drawFloor(ctx, room, state.unlockedFlags.has('ls_curse_broken'));

  // 2. Walls (top/bottom/left/right perimeter with modern Lake Street trim or gothic wainscoting)
  drawWalls(ctx, room);

  // 2b. Blonde Ghost curse corruption decals on modern Lake Street surfaces (vanish once curse is broken!)
  const isLakeSchool = room.id.startsWith('ls_') || room.id.startsWith('secret_ls_');
  const isMorningHome = room.id.startsWith('es5_home_');
  const lsCurseActive = isLakeSchool && !state.unlockedFlags.has('ls_curse_broken');
  if (lsCurseActive) {
    drawLakeStreetCurseDecals(ctx, room, timeSec, difficulty);
  }

  // 3. Doors
  for (const door of room.doors) {
    if (door.secretFlag && !state.unlockedFlags.has(door.secretFlag)) {
      continue;
    }
    const dx = door.x * TILE_SIZE;
    const dy = door.y * TILE_SIZE;
    const dw = door.w * TILE_SIZE;
    const dh = door.h * TILE_SIZE;
    const isLocked =
      (door.lockedBy && !state.unlockedFlags.has(door.id)) ||
      (door.id === 'ls_f4_to_f5' && !state.unlockedFlags.has('ls_f4_code_unlocked')) ||
      (door.id === 'ls_f5_to_f6' && !state.unlockedFlags.has('ls_f5_to_f6_open')) ||
      door.id === 'es_f3_to_f2_blocked' ||
      door.id === 'es_f3_to_f1_blocked' ||
      door.id === 'es_f3_to_f4_blocked' ||
      door.id === 'es5_f2_blocked' ||
      (door.id === 'es_lib3_to_4' && !state.unlockedFlags.has('es_lib3_code_unlocked')) ||
      (door.id === 'es_lib7_to_8' && !state.unlockedFlags.has('es_lib7_open')) ||
      (door.id === 'es2_boiler_to_archive' && !state.unlockedFlags.has('es2_boiler_solved')) ||
      (door.id === 'es2_boiler_to_janitor' && !state.unlockedFlags.has('es2_boiler_solved')) ||
      (door.id === 'es4_f4_to_atrium' && !state.unlockedFlags.has('es4_escape_opened')) ||
      (door.id === 'fg_foyer_to_lair' && !state.unlockedFlags.has('fg_lair_unlocked')) ||
      (door.id === 'wl_foyer_to_sanctum' && !state.unlockedFlags.has('wl_sanctum_unlocked'));

    if (isMorningHome) {
      ctx.fillStyle = '#9c6b43';
      ctx.fillRect(dx + 2, dy + 2, dw - 4, dh - 4);
      ctx.fillStyle = '#f5efe6';
      ctx.fillRect(dx + 5, dy + 5, dw - 10, dh - 10);
      ctx.strokeStyle = '#d4a373';
      ctx.lineWidth = 2;
      ctx.strokeRect(dx + 4, dy + 4, dw - 8, dh - 8);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(dx + dw - 10, dy + dh / 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (door.plaque) {
        const badgeW = Math.max(18, door.plaque.length * 7 + 8);
        const bx = dx + dw / 2 - badgeW / 2;
        const by = dy + dh / 2 - 7;
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(bx, by, badgeW, 14);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, badgeW, 14);
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(door.plaque, dx + dw / 2, dy + dh / 2 + 0.5);
      }
    } else if (isLakeSchool) {
      // Modern brushed-steel & slate-blue school door with wide vision glass
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(dx, dy, dw, dh);
      ctx.fillStyle = door.secretFlag ? '#334155' : '#2d425c';
      ctx.fillRect(dx + 3, dy + 3, dw - 6, dh - 6);
      ctx.strokeStyle = isLocked ? '#ef4444' : '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(dx + 3, dy + 3, dw - 6, dh - 6);

      // Wide modern glass pane (crimson warning tint if locked, cold cyan sheen otherwise)
      ctx.fillStyle = isLocked ? 'rgba(185, 28, 28, 0.42)' : 'rgba(125, 211, 252, 0.28)';
      if (dw >= dh) {
        ctx.fillRect(dx + dw * 0.26, dy + 6, dw * 0.48, dh - 14);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(dx + dw * 0.26, dy + 6, dw * 0.48, dh - 14);
      } else {
        ctx.fillRect(dx + 6, dy + dh * 0.2, dw - 12, dh * 0.5);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(dx + 6, dy + dh * 0.2, dw - 12, dh * 0.5);
      }

      // Brushed aluminum panic push bar
      ctx.fillStyle = '#e2e8f0';
      if (dw >= dh) {
        ctx.fillRect(dx + dw * 0.22, dy + dh * 0.58, dw * 0.56, 3);
      } else {
        ctx.fillRect(dx + dw * 0.56, dy + dh * 0.22, 3, dh * 0.56);
      }

      // Electronic keypad indicator for Floor 4 coded door
      if (door.id === 'ls_f4_to_f5') {
        ctx.fillStyle = state.unlockedFlags.has('ls_f4_code_unlocked') ? '#22c55e' : '#ef4444';
        ctx.beginPath();
        ctx.arc(dx + 9, dy + 9, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sleek modern acrylic school door plaque (e.g. 6, LAB, 101, WC♀)
      if (door.plaque) {
        const badgeW = Math.max(22, door.plaque.length * 7 + 8);
        const bx = dx + dw / 2 - badgeW / 2;
        const by = dy + dh / 2 - 7;
        ctx.fillStyle = door.id === 'ls_f5_to_f6' ? '#7f1d1d' : '#0f172a';
        ctx.fillRect(bx, by, badgeW, 14);
        ctx.strokeStyle = door.id === 'ls_f5_to_f6' ? '#fca5a5' : '#38bdf8';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, badgeW, 14);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(door.plaque, dx + dw / 2, dy + dh / 2 + 0.5);
      }
    } else {
      ctx.fillStyle = door.secretFlag ? '#3f2e1e' : '#2c1d15';
      ctx.fillRect(dx + 2, dy + 2, dw - 4, dh - 4);
      ctx.strokeStyle = isLocked ? '#991b1b' : '#b48a5a';
      ctx.lineWidth = 2;
      ctx.strokeRect(dx + 3, dy + 3, dw - 6, dh - 6);

      // Subtle doorway glow threshold
      ctx.fillStyle = isLocked
        ? 'rgba(153, 27, 27, 0.22)'
        : door.secretFlag
          ? 'rgba(245, 158, 11, 0.16)'
          : 'rgba(214, 195, 165, 0.12)';
      ctx.fillRect(dx + 6, dy + 6, dw - 12, dh - 12);

      if (door.plaque) {
        const badgeW = Math.max(20, door.plaque.length * 7 + 8);
        const bx = dx + dw / 2 - badgeW / 2;
        const by = dy + dh / 2 - 7;
        ctx.fillStyle = isLocked ? '#450a0a' : '#18141c';
        ctx.fillRect(bx, by, badgeW, 14);
        ctx.strokeStyle = isLocked ? '#f87171' : '#d4a373';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, badgeW, 14);
        ctx.fillStyle = '#fef3c7';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(door.plaque, dx + dw / 2, dy + dh / 2 + 0.5);
      }
    }
  }

  // 4. Non-solid floor props (carpets, bloodstains, nightmare wall mirrors)
  for (const prop of room.props) {
    if (!prop.solid) {
      drawProp(ctx, prop, state);
    }
  }

  // 4b. Nightmare DLC crimson mirror-shard snare traps on the floor
  if (state.nightmareTraps && state.nightmareTraps.length > 0) {
    for (const trap of state.nightmareTraps) {
      if (!trap.active) continue;
      drawNightmareTrap(ctx, trap.x, trap.y, timeSec);
    }
  }

  // 4c. Nightmare DLC randomized toilet inside Floor 2 Bathroom
  if (state.isNightmareDlc && room.id === 'ls_f2_bathroom' && state.nightmareToiletPos) {
    const collected = state.collectedInteractIds.has('ls_f2_random_toilet_pistol');
    drawRandomNightmareToilet(
      ctx,
      state.nightmareToiletPos.x * TILE_SIZE,
      state.nightmareToiletPos.y * TILE_SIZE,
      timeSec,
      collected
    );
  }

  // 5. Solid props sorted by bottom Y for classic 2.5D RPG depth
  const solidProps = room.props
    .filter((p) => p.solid)
    .sort((a, b) => (a.y + a.h) - (b.y + b.h));

  // Interleave player, Yumo/Lucy NPCs, & stalker by Y for true RPG depth sorting
  let playerDrawn = false;
  let stalkerDrawn = !state.stalkerActive;
  let yumoDrawn = !state.yumoPresent && !state.yumoFallen;
  let lucyDrawn = !state.lucyPresent;
  let blockerGhostDrawn = !state.blockerGhostPresent;
  let firstVictimGhostDrawn = !state.firstVictimGhostPresent;
  let janitorDrawn = !state.janitorPresent;
  let nightGuardDrawn = !state.nightGuardPresent;
  let motherDrawn = !state.motherPresent;
  let militaDrawn = !state.militaPresent;

  for (const prop of solidProps) {
    const propBottom = (prop.y + prop.h) * TILE_SIZE;

    if (!yumoDrawn && state.yumoPos && state.yumoPos.y <= propBottom) {
      if (state.yumoFallen) {
        drawYumoFallenSprite(ctx, state.yumoPos.x, state.yumoPos.y);
      } else if (state.yumoPresent) {
        drawYumoSprite(ctx, state.yumoPos.x, state.yumoPos.y, timeSec);
      }
      yumoDrawn = true;
    }

    if (!lucyDrawn && state.lucyPos && state.lucyPos.y <= propBottom) {
      if (state.lucyPresent) {
        drawLucySprite(ctx, state.lucyPos.x, state.lucyPos.y, timeSec, !!state.lucyGhostly);
      }
      lucyDrawn = true;
    }

    if (!blockerGhostDrawn && state.blockerGhostPos && state.blockerGhostPos.y <= propBottom) {
      if (state.blockerGhostPresent) {
        drawGuardianGhostSprite(ctx, state.blockerGhostPos.x, state.blockerGhostPos.y, timeSec);
      }
      blockerGhostDrawn = true;
    }

    if (!firstVictimGhostDrawn && state.firstVictimGhostPos && state.firstVictimGhostPos.y <= propBottom) {
      if (state.firstVictimGhostPresent) {
        drawFirstVictimGhostSprite(ctx, state.firstVictimGhostPos.x, state.firstVictimGhostPos.y, timeSec);
      }
      firstVictimGhostDrawn = true;
    }

    if (!janitorDrawn && state.janitorPos && state.janitorPos.y <= propBottom) {
      if (state.janitorPresent) {
        drawJanitorSprite(ctx, state.janitorPos.x, state.janitorPos.y, timeSec);
      }
      janitorDrawn = true;
    }

    if (!nightGuardDrawn && state.nightGuardPos && state.nightGuardPos.y <= propBottom) {
      if (state.nightGuardPresent) {
        drawNightGuardSprite(ctx, state.nightGuardPos.x, state.nightGuardPos.y, timeSec);
      }
      nightGuardDrawn = true;
    }

    if (!motherDrawn && state.motherPos && state.motherPos.y <= propBottom) {
      if (state.motherPresent) {
        drawMotherSprite(ctx, state.motherPos.x, state.motherPos.y, timeSec);
      }
      motherDrawn = true;
    }

    if (!militaDrawn && state.militaPos && state.militaPos.y <= propBottom) {
      if (state.militaPresent) {
        drawMilitaSprite(ctx, state.militaPos.x, state.militaPos.y, timeSec);
      }
      militaDrawn = true;
    }

    if (!playerDrawn && state.playerY <= propBottom) {
      if (!state.isHiding) {
        if (state.isSiko) {
          drawSikoSprite(ctx, state.playerX, state.playerY, state.playerAngle, state.playerMoving, timeSec, state.cheatInvisible);
        } else if (state.isSebastian) {
          drawSebastianSprite(ctx, state.playerX, state.playerY, state.playerAngle, state.playerMoving, timeSec, state.cheatInvisible);
        } else if (state.isMateus1984) {
          drawMateusSprite(ctx, state.playerX, state.playerY, state.playerAngle, state.playerMoving, timeSec, state.cheatInvisible);
        } else {
          drawStudentSprite(ctx, state.playerX, state.playerY, state.playerAngle, state.playerMoving, state.playerGender, timeSec, state.cheatInvisible);
        }
      }
      playerDrawn = true;
    }

    if (!stalkerDrawn && state.stalkerY <= propBottom) {
      if (state.stalkerActive) {
        if (state.stalkerVariant === 'red_girl') {
          drawRedGirlSprite(
            ctx,
            state.stalkerX,
            state.stalkerY,
            state.stalkerChasing,
            timeSec,
            isNightmare,
            false,
            state.stalkerStunnedTimer ?? 0
          );
        } else if (state.stalkerVariant === 'blonde_ghost') {
          drawBlondeGhostSprite(
            ctx,
            state.stalkerX,
            state.stalkerY,
            state.stalkerChasing,
            timeSec,
            isNightmare,
            false,
            state.stalkerStunnedTimer ?? 0
          );
        } else if (state.stalkerVariant === 'wl_janitor') {
          drawPossessedJanitorSprite(
            ctx,
            state.stalkerX,
            state.stalkerY,
            state.stalkerChasing,
            timeSec,
            isNightmare,
            false
          );
        } else {
          drawStalkerSprite(ctx, state.stalkerX, state.stalkerY, state.stalkerChasing, timeSec, isNightmare, false);
        }
      }
      stalkerDrawn = true;
    }

    drawProp(ctx, prop, state);
  }

  if (!yumoDrawn && state.yumoPos) {
    if (state.yumoFallen) {
      drawYumoFallenSprite(ctx, state.yumoPos.x, state.yumoPos.y);
    } else if (state.yumoPresent) {
      drawYumoSprite(ctx, state.yumoPos.x, state.yumoPos.y, timeSec);
    }
  }
  if (!lucyDrawn && state.lucyPresent && state.lucyPos) {
    drawLucySprite(ctx, state.lucyPos.x, state.lucyPos.y, timeSec, !!state.lucyGhostly);
  }
  if (!blockerGhostDrawn && state.blockerGhostPresent && state.blockerGhostPos) {
    drawGuardianGhostSprite(ctx, state.blockerGhostPos.x, state.blockerGhostPos.y, timeSec);
  }
  if (!firstVictimGhostDrawn && state.firstVictimGhostPresent && state.firstVictimGhostPos) {
    drawFirstVictimGhostSprite(ctx, state.firstVictimGhostPos.x, state.firstVictimGhostPos.y, timeSec);
  }
  if (!janitorDrawn && state.janitorPresent && state.janitorPos) {
    drawJanitorSprite(ctx, state.janitorPos.x, state.janitorPos.y, timeSec);
  }
  if (!nightGuardDrawn && state.nightGuardPresent && state.nightGuardPos) {
    drawNightGuardSprite(ctx, state.nightGuardPos.x, state.nightGuardPos.y, timeSec);
  }
  if (!motherDrawn && state.motherPresent && state.motherPos) {
    drawMotherSprite(ctx, state.motherPos.x, state.motherPos.y, timeSec);
  }
  if (!militaDrawn && state.militaPresent && state.militaPos) {
    drawMilitaSprite(ctx, state.militaPos.x, state.militaPos.y, timeSec);
  }
  if (!playerDrawn && !state.isHiding) {
    if (state.isSiko) {
      drawSikoSprite(ctx, state.playerX, state.playerY, state.playerAngle, state.playerMoving, timeSec, state.cheatInvisible);
    } else if (state.isSebastian) {
      drawSebastianSprite(ctx, state.playerX, state.playerY, state.playerAngle, state.playerMoving, timeSec, state.cheatInvisible);
    } else if (state.isMateus1984) {
      drawMateusSprite(ctx, state.playerX, state.playerY, state.playerAngle, state.playerMoving, timeSec, state.cheatInvisible);
    } else {
      drawStudentSprite(ctx, state.playerX, state.playerY, state.playerAngle, state.playerMoving, state.playerGender, timeSec, state.cheatInvisible);
    }
  }
  if (!stalkerDrawn && state.stalkerActive) {
    if (state.stalkerVariant === 'red_girl') {
      drawRedGirlSprite(
        ctx,
        state.stalkerX,
        state.stalkerY,
        state.stalkerChasing,
        timeSec,
        isNightmare,
        false,
        state.stalkerStunnedTimer ?? 0
      );
    } else if (state.stalkerVariant === 'blonde_ghost') {
      drawBlondeGhostSprite(
        ctx,
        state.stalkerX,
        state.stalkerY,
        state.stalkerChasing,
        timeSec,
        isNightmare,
        false,
        state.stalkerStunnedTimer ?? 0
      );
    } else if (state.stalkerVariant === 'wl_janitor') {
      drawPossessedJanitorSprite(
        ctx,
        state.stalkerX,
        state.stalkerY,
        state.stalkerChasing,
        timeSec,
        isNightmare,
        false
      );
    } else {
      drawStalkerSprite(ctx, state.stalkerX, state.stalkerY, state.stalkerChasing, timeSec, isNightmare, false);
    }
  }

  if (state.illusionActive && state.illusionStalkerX !== undefined && state.illusionStalkerY !== undefined) {
    if (state.stalkerVariant === 'red_girl') {
      drawRedGirlSprite(ctx, state.illusionStalkerX, state.illusionStalkerY, true, timeSec, true, true, 0);
    } else if (state.stalkerVariant === 'blonde_ghost') {
      drawBlondeGhostSprite(ctx, state.illusionStalkerX, state.illusionStalkerY, true, timeSec, true, true, 0);
    } else if (state.stalkerVariant === 'wl_janitor') {
      drawPossessedJanitorSprite(ctx, state.illusionStalkerX, state.illusionStalkerY, true, timeSec, true, true);
    } else {
      drawStalkerSprite(ctx, state.illusionStalkerX, state.illusionStalkerY, true, timeSec, true, true);
    }
  }

  // Silver-salt tracer beam from Infinite Pistol
  if (state.pistolBeam && state.pistolBeam.alpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.pistolBeam.alpha);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(state.pistolBeam.x1, state.pistolBeam.y1);
    ctx.lineTo(state.pistolBeam.x2, state.pistolBeam.y2);
    ctx.stroke();

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(state.pistolBeam.x1, state.pistolBeam.y1);
    ctx.lineTo(state.pistolBeam.x2, state.pistolBeam.y2);
    ctx.stroke();

    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(state.pistolBeam.x2, state.pistolBeam.y2, 10 * state.pistolBeam.alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Moonlight / Sunlit window beams on floor
  for (const prop of room.props) {
    if (prop.type === 'window_moon' || prop.type === 'sunlit_window') {
      const wx = prop.x * TILE_SIZE;
      const wy = (prop.y + 1) * TILE_SIZE;
      const grad = ctx.createLinearGradient(wx, wy, wx + 20, wy + TILE_SIZE * 2.8);
      if (prop.type === 'sunlit_window') {
        grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
        grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      } else {
        grad.addColorStop(0, 'rgba(147, 197, 253, 0.16)');
        grad.addColorStop(1, 'rgba(147, 197, 253, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(wx + 6, wy);
      ctx.lineTo(wx + prop.w * TILE_SIZE - 6, wy);
      ctx.lineTo(wx + prop.w * TILE_SIZE + 14, wy + TILE_SIZE * 2.8);
      ctx.lineTo(wx - 6, wy + TILE_SIZE * 2.8);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();

  // 6. Dynamic Darkness + Flashlight Cone + Lightning Storm Flashes (Screen Space)
  const lCtx = getLightLayer(viewW, viewH);
  const stormWave = Math.sin(timeSec * 0.41) * Math.sin(timeSec * 3.7) * Math.cos(timeSec * 11.3);
  const lightningFlash = !room.isSafeRoom && !isMorningHome && stormWave > 0.93 ? (stormWave - 0.93) * 10 : 0;

  if (isMorningHome) {
    // Bright cheerful morning sunlight — gentle warm glow, no flashlight cone or horror darkness!
    ctx.fillStyle = 'rgba(254, 249, 195, 0.07)';
    ctx.fillRect(0, 0, viewW, viewH);
  } else if (lCtx && !state.cheatNightVision) {
    const floorDarkBoost = (room.floor ?? 1) >= 4 ? 0.04 : 0;
    const lakeCurseDarkBoost = lsCurseActive ? (room.isSafeRoom ? 0.02 : 0.065) : 0;
    const lakeRestoredBrighten = isLakeSchool && !lsCurseActive ? -0.38 : 0;
    const difficultyDarkBoost =
      difficulty === 'nightmare' ? 0.14 : difficulty === 'hard' ? 0.09 : difficulty === 'easy' ? -0.10 : 0.04;
    const darknessAlpha = Math.max(
      isLakeSchool && !lsCurseActive ? 0.22 : 0.56,
      Math.min(
        0.97,
        room.ambientDarkness + difficultyDarkBoost + floorDarkBoost + lakeCurseDarkBoost + lakeRestoredBrighten - lightningFlash * 0.32
      )
    );

    lCtx.globalCompositeOperation = 'source-over';
    lCtx.clearRect(0, 0, viewW, viewH);
    lCtx.fillStyle = isNightmare
      ? `rgba(2, 2, 5, ${darknessAlpha})`
      : lsCurseActive
        ? `rgba(2, 6, 14, ${darknessAlpha})`
        : `rgba(3, 4, 9, ${darknessAlpha})`;
    lCtx.fillRect(0, 0, viewW, viewH);

    lCtx.globalCompositeOperation = 'destination-out';

    // Room practical lights (modern failing cold fluorescents on cursed Lake Street!)
    for (const light of room.lights) {
      const lx = (light.x * TILE_SIZE - camX) * zoom;
      const ly = (light.y * TILE_SIZE - camY) * zoom;
      let flickerMul = 1;
      if (light.flicker || (lsCurseActive && !room.isSafeRoom)) {
        const wave = Math.sin(timeSec * 9.3 + light.x) * Math.sin(timeSec * 23.7);
        const tubeBuzz = Math.sin(timeSec * 37.5 + light.y * 2.1);
        if (lsCurseActive && !room.isSafeRoom && tubeBuzz > 0.84 && wave > 0.35) {
          flickerMul = 0.22; // Sudden fluorescent blackout sputter
        } else if (light.flicker) {
          flickerMul = isNightmare
            ? wave > 0.65 ? 0.35 : 0.85 + wave * 0.1
            : wave > 0.85 ? 0.72 : 0.90 + wave * 0.08;
        }
      }
      const r = light.radius * flickerMul * (isNightmare ? 0.72 : 0.92) * zoom;
      const grad = lCtx.createRadialGradient(lx, ly, r * 0.08, lx, ly, r);
      grad.addColorStop(0, 'rgba(0,0,0,0.85)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.38)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lCtx.fillStyle = grad;
      lCtx.beginPath();
      lCtx.arc(lx, ly, r, 0, Math.PI * 2);
      lCtx.fill();
    }

    // Player close ambient aura & directional flashlight cone (tighter for more tension)
    const pScreenX = (state.playerX - camX) * zoom;
    const pScreenY = (state.playerY - camY) * zoom;

    const auraRadius = (state.cheatOmniFlashlight ? 360 : state.isHiding ? 38 : state.hasTacticalFlashlight ? 105 : isNightmare ? 50 : 72) * zoom;
    const auraGrad = lCtx.createRadialGradient(pScreenX, pScreenY, 6, pScreenX, pScreenY, auraRadius);
    auraGrad.addColorStop(0, 'rgba(0,0,0,0.94)');
    auraGrad.addColorStop(0.6, 'rgba(0,0,0,0.50)');
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    lCtx.fillStyle = auraGrad;
    lCtx.beginPath();
    lCtx.arc(pScreenX, pScreenY, auraRadius, 0, Math.PI * 2);
    lCtx.fill();

    if (!state.isHiding && !state.cheatOmniFlashlight) {
      // Flashlight flicker on low sanity or Nightmare
      let beamStrength = 0.96;
      if (isNightmare || sanity < 45) {
        const sputter = Math.sin(timeSec * 31) * Math.cos(timeSec * 17.3);
        if (sputter > 0.78) beamStrength = 0.28;
      }
      const sanitySway = sanity < 50 ? Math.sin(timeSec * 6.5) * 0.07 : 0;
      const aimAngle = state.playerAngle + sanitySway;

      const coneLen = (state.hasTacticalFlashlight
        ? 380
        : difficulty === 'easy'
          ? 330
          : isNightmare
            ? 240
            : 280) * zoom;
      const halfSpread = state.hasTacticalFlashlight ? 0.54 : isNightmare ? 0.32 : 0.41;

      const beamGrad = lCtx.createRadialGradient(pScreenX, pScreenY, 12, pScreenX, pScreenY, coneLen);
      beamGrad.addColorStop(0, `rgba(0,0,0,${beamStrength})`);
      beamGrad.addColorStop(0.55, `rgba(0,0,0,${beamStrength * 0.68})`);
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');

      lCtx.fillStyle = beamGrad;
      lCtx.beginPath();
      lCtx.moveTo(pScreenX, pScreenY);
      lCtx.arc(pScreenX, pScreenY, coneLen, aimAngle - halfSpread, aimAngle + halfSpread);
      lCtx.closePath();
      lCtx.fill();
    }

    ctx.drawImage(lightCanvas!, 0, 0);
  }

  // 7. Colored light tints & Stalker eyes glowing through the dark!
  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-Math.round(camX), -Math.round(camY));
  for (const light of room.lights) {
    const grad = ctx.createRadialGradient(
      light.x * TILE_SIZE,
      light.y * TILE_SIZE,
      4,
      light.x * TILE_SIZE,
      light.y * TILE_SIZE,
      light.radius * 0.75
    );
    grad.addColorStop(0, light.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(light.x * TILE_SIZE, light.y * TILE_SIZE, light.radius * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eerie faint glow of stalker's hollow eyes when nearby in the dark
  if (state.stalkerActive && state.stalkerDistance < (isNightmare ? 520 : 420)) {
    const alpha = Math.max(0.24, 1 - state.stalkerDistance / (isNightmare ? 520 : 420));
    ctx.fillStyle = isNightmare
      ? `rgba(239, 68, 68, ${Math.min(0.95, alpha * 0.85)})`
      : `rgba(220, 38, 38, ${alpha * 0.55})`;
    ctx.beginPath();
    ctx.arc(state.stalkerX - 5, state.stalkerY - 19, isNightmare ? 2.8 : 2.2, 0, Math.PI * 2);
    ctx.arc(state.stalkerX + 5, state.stalkerY - 19, isNightmare ? 2.8 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spectral glow & eyes when Guardian Ghost blocks Floor 2 on Easy mode
  if (state.blockerGhostPresent && state.blockerGhostPos) {
    const gx = state.blockerGhostPos.x;
    const gy = state.blockerGhostPos.y;
    const gPulse = 0.72 + 0.25 * Math.sin(timeSec * 5);
    const ghostGlow = ctx.createRadialGradient(gx, gy - 14, 4, gx, gy - 14, 62);
    ghostGlow.addColorStop(0, `rgba(103, 232, 249, ${0.42 * gPulse})`);
    ghostGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ghostGlow;
    ctx.beginPath();
    ctx.arc(gx, gy - 14, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(248, 113, 113, ${0.9 * gPulse})`;
    ctx.beginPath();
    ctx.arc(gx - 4, gy - 25, 2.5, 0, Math.PI * 2);
    ctx.arc(gx + 4, gy - 25, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spectral amber glow & eyes for the Ghost of the 1st Missing Student on Hidden Library Floor 2
  if (state.firstVictimGhostPresent && state.firstVictimGhostPos) {
    const vx = state.firstVictimGhostPos.x;
    const vy = state.firstVictimGhostPos.y;
    const vPulse = 0.72 + 0.25 * Math.sin(timeSec * 4.4);
    const vGlow = ctx.createRadialGradient(vx, vy - 12, 4, vx, vy - 12, 56);
    vGlow.addColorStop(0, `rgba(251, 191, 36, ${0.28 * vPulse})`);
    vGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = vGlow;
    ctx.beginPath();
    ctx.arc(vx, vy - 12, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(253, 224, 71, ${0.92 * vPulse})`;
    ctx.beginPath();
    ctx.arc(vx - 3.6, vy - 23, 2.2, 0, Math.PI * 2);
    ctx.arc(vx + 3.6, vy - 23, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nightmare 15s illusion phantom glowing purple-crimson eyes & distortion in front of player
  if (state.illusionActive && state.illusionStalkerX !== undefined && state.illusionStalkerY !== undefined) {
    const shimmer = 0.55 + 0.45 * Math.sin(timeSec * 14);
    ctx.fillStyle = `rgba(192, 132, 252, ${shimmer * 0.85})`;
    ctx.beginPath();
    ctx.arc(state.illusionStalkerX - 4.5, state.illusionStalkerY - 28, 2.7, 0, Math.PI * 2);
    ctx.arc(state.illusionStalkerX + 4.5, state.illusionStalkerY - 28, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheat 16: Stalker Radar directional ring around player
  if (state.cheatRadar && state.stalkerActive) {
    const ang = Math.atan2(state.stalkerY - state.playerY, state.stalkerX - state.playerX);
    const rx = state.playerX + Math.cos(ang) * 34;
    const ry = state.playerY + Math.sin(ang) * 34;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(ang);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // 8. Permanent somber edge shadow + Sanity & Danger Vignette + Drifting Ash/Dust + Film Grain
  if (!state.cheatNightVision && !isMorningHome) {
    const baseVig = ctx.createRadialGradient(
      viewW / 2,
      viewH / 2,
      viewH * 0.28,
      viewW / 2,
      viewH / 2,
      Math.max(viewW, viewH) * 0.72
    );
    baseVig.addColorStop(0, 'rgba(0,0,0,0)');
    baseVig.addColorStop(1, 'rgba(2, 2, 5, 0.62)');
    ctx.fillStyle = baseVig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Slowly drifting eerie ash / dust motes (plus creeping cold mist on cursed Lake Street!)
  if (lsCurseActive && !room.isSafeRoom) {
    // Creeping spectral bathroom fog ribbons across the modern halls
    for (let m = 0; m < 4; m++) {
      const fogX = ((timeSec * (16 + m * 6) + m * 210) % (viewW + 340)) - 170;
      const fogY = viewH * (0.2 + m * 0.22) + Math.sin(timeSec * 0.7 + m) * 24;
      const fogGrad = ctx.createRadialGradient(fogX, fogY, 12, fogX, fogY, 190);
      fogGrad.addColorStop(0, 'rgba(186, 230, 253, 0.09)');
      fogGrad.addColorStop(0.6, 'rgba(148, 163, 184, 0.045)');
      fogGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fogGrad;
      ctx.beginPath();
      ctx.ellipse(fogX, fogY, 210, 72, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (!isMorningHome) {
    ctx.fillStyle = lsCurseActive
      ? 'rgba(186, 230, 253, 0.07)'
      : room.id === 'courtyard'
        ? 'rgba(186, 230, 253, 0.07)'
        : 'rgba(228, 228, 231, 0.05)';
    for (let i = 0; i < 24; i++) {
      const mx = ((Math.sin(timeSec * 0.35 + i * 7.1) + 1) * 0.5) * viewW;
      const my = (((timeSec * 12 + i * 47) % (viewH + 20)) - 10);
      ctx.fillRect(mx, my, 2, 2);
    }
  }

  if (lightningFlash > 0.15) {
    ctx.fillStyle = `rgba(186, 230, 253, ${Math.min(0.22, lightningFlash * 0.25)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Peripheral phantom shadow eyes hallucination on low sanity, upper floors, or cursed Lake Street
  if (!room.isSafeRoom && !isMorningHome && (sanity < 62 || (room.floor ?? 1) >= 4 || lsCurseActive)) {
    const ghostTrigger = Math.sin(timeSec * (lsCurseActive ? 2.6 : 1.9)) * Math.cos(timeSec * 5.3);
    if (ghostTrigger > (lsCurseActive ? 0.80 : 0.88)) {
      const gx = ((Math.sin(Math.floor(timeSec) * 17.3) * 0.4 + 0.5) * viewW);
      const gy = ((Math.cos(Math.floor(timeSec) * 11.7) * 0.35 + 0.5) * viewH);
      // Blonde Ghost golden-crimson eyes flash briefly in the dark corners
      ctx.fillStyle = lsCurseActive ? 'rgba(250, 204, 21, 0.45)' : 'rgba(220, 38, 38, 0.38)';
      ctx.beginPath();
      ctx.arc(gx - 6, gy, lsCurseActive ? 2.6 : 2.2, 0, Math.PI * 2);
      ctx.arc(gx + 6, gy, lsCurseActive ? 2.6 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const dangerRatio = state.stalkerActive ? Math.max(0, 1 - state.stalkerDistance / 340) : 0;
  const lowSanityRatio = isMorningHome ? 0 : Math.max(0, (55 - sanity) / 55);
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * (4 + dangerRatio * 7));

  if (
    !isMorningHome &&
    (dangerRatio > 0.05 ||
      lowSanityRatio > 0.05 ||
      state.stalkerChasing ||
      state.illusionActive ||
      (lsCurseActive && !room.isSafeRoom))
  ) {
    const vig = ctx.createRadialGradient(
      viewW / 2,
      viewH / 2,
      viewH * 0.22,
      viewW / 2,
      viewH / 2,
      Math.max(viewW, viewH) * 0.72
    );
    const chaseBoost = state.stalkerChasing ? 0.18 : 0;
    const curseBaseline = lsCurseActive && !room.isSafeRoom ? 0.16 + 0.06 * Math.sin(timeSec * 2.5) : 0;
    const redAlpha = Math.min(
      0.82,
      Math.max(curseBaseline, dangerRatio * (0.32 + pulse * 0.30) + lowSanityRatio * 0.24 + chaseBoost)
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    if (state.illusionActive) {
      const purplePulse = 0.25 + 0.22 * Math.sin(timeSec * 8);
      vig.addColorStop(1, `rgba(107, 33, 168, ${Math.min(0.72, redAlpha * 0.6 + purplePulse)})`);
    } else if (lsCurseActive && dangerRatio < 0.15 && !state.stalkerChasing) {
      vig.addColorStop(1, `rgba(75, 10, 22, ${redAlpha})`);
    } else {
      vig.addColorStop(1, `rgba(110, 8, 15, ${redAlpha})`);
    }
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  // Occasional cold blood-red power-dip flash when Blonde Ghost haunts a Lake Street room
  if (lsCurseActive && !room.isSafeRoom && state.stalkerActive && state.stalkerDistance < 320) {
    const dreadWave = Math.sin(timeSec * 19.7) * Math.cos(timeSec * 7.1);
    if (dreadWave > 0.91) {
      ctx.fillStyle = 'rgba(153, 27, 27, 0.11)';
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  if (room.id === 'past_1984' || room.id === 'ls_past_memory') {
    ctx.fillStyle = room.id === 'ls_past_memory' ? 'rgba(96, 165, 250, 0.14)' : 'rgba(180, 130, 62, 0.17)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = room.id === 'ls_past_memory' ? 'rgba(186, 230, 253, 0.10)' : 'rgba(253, 224, 71, 0.08)';
    for (let i = 0; i < 18; i++) {
      const mx = ((Math.cos(timeSec * 0.45 + i * 5.3) + 1) * 0.5) * viewW;
      const my = viewH - (((timeSec * 18 + i * 53) % (viewH + 20)) - 10);
      ctx.beginPath();
      ctx.arc(mx, my, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (isNightmare || (room.floor ?? 1) >= 4) {
    // Subtle realistic dark grain speckles
    ctx.fillStyle = isNightmare ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.018)';
    const grainCount = isNightmare ? 75 : 40;
    for (let i = 0; i < grainCount; i++) {
      const gx = ((Math.sin(timeSec * 41 + i * 19.7) + 1) * 0.5) * viewW;
      const gy = ((Math.cos(timeSec * 37 + i * 11.3) + 1) * 0.5) * viewH;
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // 9. 1985 Monochrome Memory Pass (Black & White + Film Scratches + Sinister Crimson Eyes)
  if (room.id.startsWith('es2_')) {
    ctx.save();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();

    // Subtle 1985 stark monochrome film contrast & projector edge burn
    const memVig = ctx.createRadialGradient(
      viewW / 2,
      viewH / 2,
      viewH * 0.25,
      viewW / 2,
      viewH / 2,
      Math.max(viewW, viewH) * 0.72
    );
    memVig.addColorStop(0, 'rgba(255,255,255,0.03)');
    memVig.addColorStop(0.75, 'rgba(0,0,0,0.22)');
    memVig.addColorStop(1, 'rgba(0,0,0,0.68)');
    ctx.fillStyle = memVig;
    ctx.fillRect(0, 0, viewW, viewH);

    // 1985 analog film scratches & flicker grain
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.075)';
    ctx.lineWidth = 1;
    for (let s = 0; s < 3; s++) {
      const sx = ((Math.sin(Math.floor(timeSec * 12) * 19.3 + s * 41.7) + 1) * 0.5) * viewW;
      if (Math.sin(timeSec * 17 + s * 5) > 0.2) {
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + Math.sin(timeSec * 23 + s) * 2, viewH);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    for (let g = 0; g < 65; g++) {
      const gx = ((Math.sin(timeSec * 53 + g * 13.7) + 1) * 0.5) * viewW;
      const gy = ((Math.cos(timeSec * 47 + g * 7.9) + 1) * 0.5) * viewH;
      ctx.fillRect(gx, gy, 1.8, 1.8);
    }

    // Sinister dark shadow silhouette claws & eerie glowing RED EYES piercing the B&W 1985 memory!
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-Math.round(camX), -Math.round(camY));

    if (state.janitorPresent && state.janitorPos) {
      const jx = state.janitorPos.x;
      const jy = state.janitorPos.y - 25;
      const jPulse = 0.78 + 0.22 * Math.sin(timeSec * 8);
      const jGlow = ctx.createRadialGradient(jx, jy, 1, jx, jy, 30);
      jGlow.addColorStop(0, `rgba(239, 68, 68, ${0.42 * jPulse})`);
      jGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = jGlow;
      ctx.beginPath();
      ctx.arc(jx, jy, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(239, 68, 68, ${0.95 * jPulse})`;
      ctx.beginPath();
      ctx.arc(jx - 3.6, jy, 2.5, 0, Math.PI * 2);
      ctx.arc(jx + 3.6, jy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.stalkerActive && state.stalkerDistance < 440) {
      const sAlpha = Math.max(0.32, 1 - state.stalkerDistance / 440);
      ctx.fillStyle = `rgba(220, 38, 38, ${Math.min(0.92, sAlpha * 0.85)})`;
      ctx.beginPath();
      ctx.arc(state.stalkerX - 4.8, state.stalkerY - 26, 2.4, 0, Math.PI * 2);
      ctx.arc(state.stalkerX + 4.8, state.stalkerY - 26, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Occasional sinister watching red eyes & shadow streak in dark corners of 1985 corridors
    if (!room.isSafeRoom) {
      const watcherWave = Math.sin(timeSec * 2.1) * Math.cos(timeSec * 4.7);
      if (watcherWave > 0.72) {
        const wx = ((Math.sin(Math.floor(timeSec * 0.7) * 23.1) * 0.36 + 0.5) * viewW);
        const wy = ((Math.cos(Math.floor(timeSec * 0.7) * 15.9) * 0.32 + 0.5) * viewH);
        ctx.fillStyle = 'rgba(220, 38, 38, 0.52)';
        ctx.beginPath();
        ctx.arc(wx - 6, wy, 2.3, 0, Math.PI * 2);
        ctx.arc(wx + 6, wy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 10. Autumn 1984 Storm Noir Atmosphere Pass (Cool slate storm grade + autumn rain streaks + distant thunder)
  if (room.id.startsWith('es4_')) {
    const thunderPulse = Math.sin(timeSec * 0.65) * Math.sin(timeSec * 4.3);
    if (thunderPulse > 0.94 && !room.id.startsWith('es4_secret_')) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.fillRect(0, 0, viewW, viewH);
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fillRect(0, 0, viewW, viewH);

    // Rain streaks drifting outside atrium gate or near tall windows
    if (room.id === 'es4_atrium' || room.id === 'es4_f4_gallery' || room.id === 'es4_classroom') {
      const rainCount = room.id === 'es4_atrium' ? 42 : 18;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.lineWidth = 1;
      for (let r = 0; r < rainCount; r++) {
        const rx = (((Math.sin(r * 73.1) * 0.5 + 0.5) * viewW + timeSec * 110) % viewW);
        const ry = ((timeSec * 420 + r * 97) % (viewH + 30)) - 20;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 16);
        ctx.stroke();
      }
    }
  }

  // 11. Re/Member Crimson Blood-Moon Midnight Atmosphere Pass (rc_* rooms)
  if (room.id.startsWith('rc_')) {
    const crimsonPulse = 0.08 + 0.04 * Math.sin(timeSec * 1.9);
    ctx.fillStyle = `rgba(127, 29, 29, ${crimsonPulse})`;
    ctx.fillRect(0, 0, viewW, viewH);

    // Floating crimson ash motes
    for (let m = 0; m < 18; m++) {
      const mx = ((Math.sin(m * 47.3 + timeSec * 0.22) * 0.5 + 0.5) * viewW);
      const my = ((Math.cos(m * 31.7) * 0.5 + 0.5) * viewH - timeSec * (14 + (m % 5) * 4) + viewH * 4) % viewH;
      ctx.fillStyle = m % 3 === 0 ? 'rgba(248, 113, 113, 0.34)' : 'rgba(220, 38, 38, 0.24)';
      ctx.beginPath();
      ctx.arc(mx, my, 1.4 + (m % 2) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFloor(
  ctx: CanvasRenderingContext2D,
  room: RoomDefinition,
  lsCurseBroken = false
) {
  const { width, height, floorStyle } = room;
  const isLakeSchool = room.id.startsWith('ls_') || room.id.startsWith('secret_ls_');
  const isMorningHome = room.id.startsWith('es5_home_');
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;

      if (isMorningHome) {
        if (room.id === 'es5_home_downstairs' && x >= 11 && y >= 7) {
          // Sunlit concrete driveway apron outside where the car is parked
          ctx.fillStyle = (x + y) % 2 === 0 ? '#cbd5e1' : '#bfcad8';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
          if (x === 11) {
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(px, py, 3, TILE_SIZE);
          }
        } else if (floorStyle === 'wood') {
          // Warm golden-oak morning bedroom planks
          ctx.fillStyle = (x + y) % 2 === 0 ? '#c89f72' : '#be9467';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(255, 250, 230, 0.12)';
          ctx.fillRect(px, py + 3, TILE_SIZE, 2);
          ctx.fillStyle = 'rgba(120, 72, 34, 0.18)';
          ctx.fillRect(px, py + 15, TILE_SIZE, 1);
          ctx.fillRect(px, py + 31, TILE_SIZE, 1);
          ctx.fillRect(px + ((x * 17 + y * 9) % 36), py, 1, 16);
        } else {
          // Sunlit warm cream ceramic kitchen/living-room tiles
          ctx.fillStyle = (x + y) % 2 === 0 ? '#efe6d8' : '#e5dac8';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(180, 155, 125, 0.22)';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        }
        continue;
      }

      if (floorStyle === 'marble') {
        const checker = (x + y) % 2 === 0;
        if (isLakeSchool) {
          // Brand-new modern school glossy terrazzo / pale-slate tiles
          ctx.fillStyle = lsCurseBroken
            ? checker ? '#cbd5e1' : '#b8c4d4'
            : checker ? '#4b5668' : '#3f4a5c';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          // Glossy floor polish diagonal sheen
          ctx.fillStyle = 'rgba(226, 232, 240, 0.06)';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + TILE_SIZE * 0.55, py);
          ctx.lineTo(px, py + TILE_SIZE * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.12)';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        } else {
          ctx.fillStyle = checker ? '#1f2229' : '#181a20';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(255,255,255,0.035)';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      } else if (floorStyle === 'wood') {
        if (isLakeSchool) {
          // Modern pale Scandinavian ash/maple laminate planks
          ctx.fillStyle = lsCurseBroken
            ? (x + y) % 2 === 0 ? '#a88f70' : '#9c8364'
            : (x + y) % 2 === 0 ? '#695642' : '#5e4c3a';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(255, 250, 235, 0.05)';
          ctx.fillRect(px, py + 2, TILE_SIZE, 2);
          ctx.fillStyle = 'rgba(20, 15, 10, 0.18)';
          ctx.fillRect(px, py + 15, TILE_SIZE, 1);
          ctx.fillRect(px, py + 31, TILE_SIZE, 1);
          ctx.fillRect(px + ((x * 17 + y * 9) % 36), py, 1, 16);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#2b1e16' : '#241912';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(px, py + 15, TILE_SIZE, 1);
          ctx.fillRect(px, py + 31, TILE_SIZE, 1);
          ctx.fillRect(px + ((x * 17 + y * 9) % 36), py, 1, 16);
        }
      } else if (floorStyle === 'tile') {
        if (isLakeSchool) {
          // Crisp modern ceramic cool-glacier bathroom/lab tiles
          ctx.fillStyle = lsCurseBroken
            ? (x + y) % 2 === 0 ? '#dbeafe' : '#cbd5e1'
            : (x + y) % 2 === 0 ? '#4f6873' : '#435a64';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
          // Sub-tile modern 2x2 grid lines
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
          ctx.beginPath();
          ctx.moveTo(px + TILE_SIZE / 2, py);
          ctx.lineTo(px + TILE_SIZE / 2, py + TILE_SIZE);
          ctx.moveTo(px, py + TILE_SIZE / 2);
          ctx.lineTo(px + TILE_SIZE, py + TILE_SIZE / 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#232b2b' : '#1d2424';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(0,0,0,0.3)';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      } else {
        if (isLakeSchool) {
          ctx.fillStyle = lsCurseBroken
            ? (x + y) % 2 === 0 ? '#94a3b8' : '#8494a8'
            : (x + y) % 2 === 0 ? '#3b4554' : '#323b48';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.1)';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        } else {
          ctx.fillStyle = (x * 3 + y) % 3 === 0 ? '#1b1b1e' : '#161619';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(255,255,255,0.025)';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      }

      // Clean modern sky-blue institutional runner accent strip on Lake Street hallways
      if (isLakeSchool && (y === 2 || y === height - 3)) {
        ctx.fillStyle = lsCurseBroken ? 'rgba(37, 99, 235, 0.25)' : 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(px, py + TILE_SIZE - 5, TILE_SIZE, 3);
      }
    }
  }
}

function drawWalls(ctx: CanvasRenderingContext2D, room: RoomDefinition) {
  const { width, height } = room;
  const isLakeSchool = room.id.startsWith('ls_') || room.id.startsWith('secret_ls_');
  const isMorningHome = room.id.startsWith('es5_home_');
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        ctx.fillStyle = isMorningHome ? '#d6c7b4' : isLakeSchool ? '#1e293b' : '#111217';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        // Top/bottom wainscoting & modern institutional drywall vs warm sunlit home vs old gothic wood
        if (y === 0) {
          if (isMorningHome) {
            ctx.fillStyle = '#f5efe6';
            ctx.fillRect(px, py + 4, TILE_SIZE, TILE_SIZE - 18);
            ctx.fillStyle = '#d9b99b';
            ctx.fillRect(px, py + TILE_SIZE - 14, TILE_SIZE, 10);
            ctx.fillStyle = '#9c6b43';
            ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
          } else if (isLakeSchool) {
            // Modern bright-tinted architectural painted wall + brushed aluminum rail + slate lower panel
            ctx.fillStyle = '#364860';
            ctx.fillRect(px, py + 4, TILE_SIZE, TILE_SIZE - 22);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(px, py + TILE_SIZE - 18, TILE_SIZE, 2);
            ctx.fillStyle = '#273549';
            ctx.fillRect(px, py + TILE_SIZE - 16, TILE_SIZE, 12);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
          } else {
            ctx.fillStyle = '#252126';
            ctx.fillRect(px, py + TILE_SIZE - 14, TILE_SIZE, 14);
            ctx.fillStyle = '#3b2d24';
            ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
          }
        } else {
          ctx.strokeStyle = isMorningHome ? '#b8a58f' : isLakeSchool ? '#334155' : '#1d1f27';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      }
    }
  }
}

function drawLakeStreetCurseDecals(
  ctx: CanvasRenderingContext2D,
  room: RoomDefinition,
  timeSec: number,
  difficulty: Difficulty
) {
  if (room.isSafeRoom) return;
  let seed = 0;
  for (let i = 0; i < room.id.length; i++) {
    seed = (seed * 31 + room.id.charCodeAt(i)) >>> 0;
  }
  const rand = (n: number) => {
    const s = Math.sin(seed * 0.013 + n * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };

  const isBath = room.id.includes('bath');
  const isRooftop = room.id.includes('f20');
  const severity = difficulty === 'nightmare' ? 1.4 : difficulty === 'hard' ? 1.15 : 1;
  const floorSplatterCount = Math.round((isBath || isRooftop ? 8 : 5) * severity);

  // 1. Smeared blood splatters & bloody dragged footprints across the clean modern floor
  for (let i = 0; i < floorSplatterCount; i++) {
    const bx = (2 + Math.floor(rand(i * 3 + 1) * Math.max(2, room.width - 4))) * TILE_SIZE + rand(i * 5) * 24;
    const by = (2 + Math.floor(rand(i * 3 + 2) * Math.max(2, room.height - 4))) * TILE_SIZE + rand(i * 7) * 20;
    const r = 9 + rand(i * 11) * 14;

    ctx.fillStyle = isRooftop ? 'rgba(153, 27, 27, 0.58)' : 'rgba(127, 29, 29, 0.48)';
    ctx.beginPath();
    ctx.ellipse(bx, by, r, r * 0.65, rand(i * 13) * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    // Small droplets & bloody footprint trail
    ctx.fillStyle = 'rgba(185, 28, 28, 0.55)';
    for (let step = 0; step < 3; step++) {
      ctx.beginPath();
      ctx.ellipse(
        bx + 14 + step * 11,
        by + (step % 2 === 0 ? -3 : 3),
        3.5,
        2.1,
        0.15,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // 2. Glistening shattered mirror shards scattered across the modern floor
  const shardCount = isBath || isRooftop ? 10 : 5;
  for (let s = 0; s < shardCount; s++) {
    const sx = (2 + rand(s * 17 + 4) * Math.max(2, room.width - 4)) * TILE_SIZE;
    const sy = (2 + rand(s * 19 + 8) * Math.max(2, room.height - 4)) * TILE_SIZE;
    const glint = 0.35 + 0.35 * Math.sin(timeSec * 3.8 + s * 1.9);
    ctx.fillStyle = `rgba(224, 242, 254, ${glint})`;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 6, sy + 2);
    ctx.lineTo(sx + 2, sy + 7);
    ctx.closePath();
    ctx.fill();
  }

  // 3. Bloody handprints & claw slashes smeared along the top modern hallway wall
  const wallMarks = Math.max(2, Math.floor((room.width - 4) / 5));
  for (let w = 0; w < wallMarks; w++) {
    const wx = (2 + Math.floor(rand(w * 23 + 3) * Math.max(2, room.width - 4))) * TILE_SIZE + 14;
    const wy = 14 + rand(w * 29) * 14;
    // Jagged claw scratches
    ctx.strokeStyle = 'rgba(185, 28, 28, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(wx - 5, wy - 6);
    ctx.lineTo(wx - 2, wy + 8);
    ctx.moveTo(wx, wy - 7);
    ctx.lineTo(wx + 3, wy + 9);
    ctx.moveTo(wx + 5, wy - 5);
    ctx.lineTo(wx + 7, wy + 7);
    ctx.stroke();

    // Smeared crimson palm blotch
    ctx.fillStyle = 'rgba(127, 29, 29, 0.55)';
    ctx.beginPath();
    ctx.arc(wx + 12, wy + 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawProp(ctx: CanvasRenderingContext2D, prop: WorldProp, state: RenderState) {
  const x = prop.x * TILE_SIZE;
  const y = prop.y * TILE_SIZE;
  const w = prop.w * TILE_SIZE;
  const h = prop.h * TILE_SIZE;
  const isLakeSchool = state.room.id.startsWith('ls_') || state.room.id.startsWith('secret_ls_');
  const lsCurseActive = isLakeSchool && !state.unlockedFlags.has('ls_curse_broken');

  switch (prop.type) {
    case 'carpet': {
      ctx.fillStyle = isLakeSchool ? '#1e3a5f' : '#3b1219';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = isLakeSchool ? '#38bdf8' : '#7f1d1d';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
      break;
    }
    case 'bloodstain': {
      ctx.fillStyle = 'rgba(120, 12, 18, 0.72)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.45, y + h * 0.5, w * 0.34, h * 0.25, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + w * 0.75, y + h * 0.65, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'window_moon': {
      ctx.fillStyle = isLakeSchool ? '#0c4a6e' : '#172554';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = isLakeSchool ? 'rgba(125, 211, 252, 0.48)' : 'rgba(147, 197, 253, 0.45)';
      ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
      ctx.strokeStyle = isLakeSchool ? '#94a3b8' : '#27272a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + 6);
      ctx.lineTo(x + w / 2, y + h - 6);
      ctx.moveTo(x + 6, y + h / 2);
      ctx.lineTo(x + w - 6, y + h / 2);
      ctx.stroke();
      break;
    }
    case 'desk':
    case 'director_desk':
    case 'reception_desk': {
      const isFancy = prop.type !== 'desk';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(x + 4, y + 8, w - 6, h - 4);
      if (isLakeSchool) {
        // Modern light-birch laminate desk with steel trim
        ctx.fillStyle = isFancy ? '#475569' : '#64748b';
        ctx.fillRect(x + 3, y + 4, w - 6, h - 8);
        ctx.fillStyle = isFancy ? '#947e63' : '#b59c7c';
        ctx.fillRect(x + 5, y + 6, w - 10, h - 16);
      } else {
        ctx.fillStyle = isFancy ? '#422006' : '#57361d';
        ctx.fillRect(x + 3, y + 4, w - 6, h - 8);
        ctx.fillStyle = isFancy ? '#6b3811' : '#784b2a';
        ctx.fillRect(x + 5, y + 6, w - 10, h - 16);
      }
      // Papers / lamp on desk
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + 10, y + 10, 12, 9);
      if (isFancy) {
        ctx.fillStyle = isLakeSchool ? '#38bdf8' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(x + w - 16, y + 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'desk_overturned': {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(0.28);
      ctx.fillStyle = isLakeSchool ? '#8c7559' : '#4a2d17';
      ctx.fillRect(-w * 0.42, -h * 0.35, w * 0.84, h * 0.7);
      ctx.strokeStyle = isLakeSchool ? '#94a3b8' : '#1c1917';
      ctx.lineWidth = 2;
      ctx.strokeRect(-w * 0.42, -h * 0.35, w * 0.84, h * 0.7);
      ctx.restore();
      break;
    }
    case 'chair': {
      ctx.fillStyle = isLakeSchool ? '#475569' : '#5c3b22';
      ctx.fillRect(x + 12, y + 10, w - 24, h - 20);
      ctx.fillStyle = isLakeSchool ? '#1e293b' : '#3b2414';
      ctx.fillRect(x + 12, y + 8, w - 24, 6);
      break;
    }
    case 'chalkboard': {
      if (isLakeSchool) {
        // Modern glossy aluminum-framed Whiteboard (corrupted with frantic red marker slashes when cursed!)
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + 2, y + 4, w - 4, h - 8);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x + 5, y + 7, w - 10, h - 14);
        // Clean blue lesson notes
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 13);
        ctx.lineTo(x + w * 0.48, y + 13);
        ctx.stroke();
        // Blood-red cursed scrawl across whiteboard
        if (lsCurseActive) {
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 14, y + 20);
          ctx.lineTo(x + w - 18, y + 24);
          ctx.moveTo(x + w * 0.35, y + 12);
          ctx.lineTo(x + w * 0.45, y + h - 12);
          ctx.stroke();
        }
        // Aluminum marker tray + red/blue markers
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x + 6, y + h - 9, w - 12, 4);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(x + 16, y + h - 11, 8, 2);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + 28, y + h - 11, 8, 2);
      } else {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(x + 2, y + 4, w - 4, h - 8);
        ctx.fillStyle = '#143326';
        ctx.fillRect(x + 6, y + 8, w - 12, h - 16);
        // Faint chalk writing lines & warning scribble
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 14);
        ctx.lineTo(x + w * 0.52, y + 14);
        ctx.stroke();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 16, y + 22);
        ctx.lineTo(x + w - 22, y + 24);
        ctx.stroke();
        // Chalk ledge + chalk sticks + eraser
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 6, y + h - 9, w - 12, 4);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 16, y + h - 11, 8, 2);
        ctx.fillStyle = '#334155';
        ctx.fillRect(x + w - 28, y + h - 12, 12, 3);
      }
      break;
    }
    case 'bookshelf':
    case 'bookshelf_secret': {
      ctx.fillStyle = isLakeSchool ? '#334155' : '#3b2314';
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      const cols = Math.floor((w - 8) / 8);
      for (let i = 0; i < cols; i++) {
        ctx.fillStyle =
          prop.type === 'bookshelf_secret' && i === Math.floor(cols / 2)
            ? '#b91c1c'
            : i % 3 === 0
              ? isLakeSchool ? '#38bdf8' : '#475569'
              : i % 3 === 1
                ? '#7c2d12'
                : '#1e3a8a';
        ctx.fillRect(x + 5 + i * 8, y + 6, 6, h - 12);
      }
      break;
    }
    case 'locker':
    case 'locker_hide':
    case 'locker_secret': {
      const isHide = prop.type === 'locker_hide';
      if (isLakeSchool) {
        // Modern tall powder-coated steel-blue school lockers
        ctx.fillStyle = isHide ? '#3b5878' : '#2d445e';
        ctx.fillRect(x + 4, y + 2, w - 8, h - 4);
        ctx.strokeStyle = isHide ? '#93c5fd' : '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 5, y + 3, w - 10, h - 6);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 10, y + 10, w - 20, 3);
        ctx.fillRect(x + 10, y + 16, w - 20, 3);
        // Chrome latch + subtle blood streak on cursed lockers
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x + w - 13, y + h / 2 - 2, 3, 6);
        if (lsCurseActive && !isHide) {
          ctx.fillStyle = 'rgba(185, 28, 28, 0.5)';
          ctx.fillRect(x + 12, y + 24, 5, 10);
        }
      } else {
        ctx.fillStyle = isHide ? '#334155' : '#27303f';
        ctx.fillRect(x + 4, y + 2, w - 8, h - 4);
        ctx.strokeStyle = isHide ? '#64748b' : '#1e293b';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 5, y + 3, w - 10, h - 6);
        // Locker vents
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 10, y + 10, w - 20, 3);
        ctx.fillRect(x + 10, y + 16, w - 20, 3);
        if (isHide) {
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(x + w - 13, y + h / 2 - 2, 3, 6);
        }
      }
      break;
    }
    case 'lab_table': {
      ctx.fillStyle = '#111827';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 14);
      // Lab sink basin & brass faucet
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + w - 34, y + 10, 20, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + w - 25, y + 7, 3, 5);
      // Glassware rack & microscope
      ctx.fillStyle = 'rgba(52, 211, 153, 0.75)';
      ctx.fillRect(x + 16, y + 14, 9, 14);
      ctx.fillStyle = 'rgba(96, 165, 250, 0.7)';
      ctx.fillRect(x + 29, y + 17, 8, 11);
      ctx.fillStyle = 'rgba(248, 113, 113, 0.65)';
      ctx.fillRect(x + 41, y + 19, 7, 9);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + w / 2 - 4, y + 14, 10, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + w / 2 - 2, y + 11, 5, 4);
      break;
    }
    case 'specimen_jar': {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
      ctx.fillStyle = 'rgba(110, 231, 183, 0.55)';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'skeleton': {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x + 14, y + h - 12, w - 28, 8);
      ctx.fillStyle = '#e5e7eb';
      // Skull
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 16, 9, 0, Math.PI * 2);
      ctx.fill();
      // Ribcage & spine
      ctx.fillRect(x + w / 2 - 2, y + 25, 4, 32);
      ctx.fillRect(x + w / 2 - 10, y + 28, 20, 3);
      ctx.fillRect(x + w / 2 - 8, y + 35, 16, 3);
      ctx.fillRect(x + w / 2 - 6, y + 42, 12, 3);
      break;
    }
    case 'piano': {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
      // Piano keys
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x + 12, y + h - 22, w - 24, 12);
      ctx.fillStyle = '#09090b';
      for (let k = 16; k < w - 20; k += 10) {
        ctx.fillRect(x + k, y + h - 22, 4, 7);
      }
      break;
    }
    case 'music_stand': {
      ctx.fillStyle = '#52525b';
      ctx.fillRect(x + 14, y + 12, w - 28, 14);
      ctx.fillStyle = '#e4e4e7';
      ctx.fillRect(x + 16, y + 14, w - 32, 10);
      break;
    }
    case 'bed': {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(x + 6, y + 4, w - 12, h - 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 14, y + 14, w - 28, 18); // pillow
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(x + 10, y + h * 0.48, w - 20, h * 0.42); // blanket
      break;
    }
    case 'medicine_cabinet': {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + w / 2 - 2, y + 10, 4, 14);
      ctx.fillRect(x + w / 2 - 7, y + 15, 14, 4);
      break;
    }
    case 'mirror': {
      ctx.fillStyle = '#3f2e20';
      ctx.fillRect(x + 6, y + 4, w - 12, h - 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 10, y + 8, w - 20, h - 16);
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 10);
      ctx.lineTo(x + w / 2, y + h - 12);
      ctx.stroke();
      break;
    }
    case 'portrait':
    case 'portrait_secret': {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 6, y + 4, w - 12, h - 8);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(x + 12, y + 8, w - 24, h - 16);
      // Silhouette face inside portrait
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'grandfather_clock': {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(x + 8, y + 4, w - 16, h - 8);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 22, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1c1917';
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + 22);
      ctx.lineTo(x + w / 2, y + 14);
      ctx.moveTo(x + w / 2, y + 22);
      ctx.lineTo(x + w / 2 + 6, y + 24);
      ctx.stroke();
      break;
    }
    case 'trophy_case': {
      ctx.fillStyle = '#3f2e1e';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(x + 18, y + 14, 10, 14);
      ctx.fillRect(x + w / 2 - 5, y + 12, 10, 16);
      ctx.fillRect(x + w - 28, y + 14, 10, 14);
      break;
    }
    case 'bulletin_board': {
      if (isLakeSchool) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 12, y + 14, 12, 16);
        ctx.fillRect(x + 14, y + 36, 14, 16);
        ctx.fillStyle = lsCurseActive ? '#dc2626' : '#2563eb';
        ctx.fillRect(x + 16, y + 58, 10, 14);
      } else {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
        ctx.fillStyle = '#a16207';
        ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 12, y + 14, 12, 16);
        ctx.fillRect(x + 14, y + 36, 14, 16);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + 16, y + 58, 10, 14);
      }
      break;
    }
    case 'plant_dead': {
      ctx.fillStyle = '#572814';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 + 4, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3f4a27';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w / 2 - 11, y + 10);
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w / 2 + 12, y + 13);
      ctx.stroke();
      break;
    }
    case 'grate_secret': {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
      ctx.strokeStyle = '#52525b';
      ctx.lineWidth = 2;
      for (let gy = y + 14; gy < y + h - 10; gy += 10) {
        ctx.beginPath();
        ctx.moveTo(x + 10, gy);
        ctx.lineTo(x + w - 10, gy);
        ctx.stroke();
      }
      break;
    }
    case 'altar': {
      const purified = state.unlockedFlags.has('altar_purified');
      ctx.fillStyle = '#292524';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = purified ? '#fbbf24' : '#991b1b';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
      ctx.fillStyle = purified ? '#fde047' : '#dc2626';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'crimson_door': {
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(x + 4, y + 2, w - 8, h - 4);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 6, y + 4, w - 12, h - 8);
      break;
    }
    case 'rooftop_door': {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x + 4, y + 2, w - 8, h - 4);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 8, y + 10, w - 16, 6);
      break;
    }
    case 'main_gate': {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(x + 2, y + 4, w - 4, h - 6);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      for (let gx = x + 10; gx < x + w - 8; gx += 12) {
        ctx.beginPath();
        ctx.moveTo(gx, y + 4);
        ctx.lineTo(gx, y + h - 4);
        ctx.stroke();
      }
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x + w / 2 - 8, y + h / 2 - 5, 16, 10);
      break;
    }
    case 'candle_table': {
      ctx.fillStyle = '#422006';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(x + w / 2 - 3, y + h / 2 - 6, 6, 10);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 - 8, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'crate': {
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = '#3b2314';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 6);
      ctx.lineTo(x + w - 6, y + h - 6);
      ctx.stroke();
      break;
    }
    case 'rainbow_book': {
      ctx.fillStyle = '#3b2314';
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      const cols = Math.floor((w - 8) / 8);
      for (let i = 0; i < cols; i++) {
        if (i === Math.floor(cols / 2)) {
          if (state.rainbowBookSpawned) {
            const hue = (state.timeSec * 140) % 360;
            ctx.fillStyle = `hsl(${hue}, 90%, 60%)`;
            ctx.fillRect(x + 4 + i * 8, y + 4, 8, h - 8);
            ctx.fillStyle = `hsla(${(hue + 90) % 360}, 95%, 70%, 0.45)`;
            ctx.beginPath();
            ctx.arc(x + w / 2, y + h / 2, 18 + Math.sin(state.timeSec * 5) * 3, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Subtle empty dusty gap
            ctx.fillStyle = '#140c08';
            ctx.fillRect(x + 5 + i * 8, y + 6, 7, h - 12);
          }
        } else {
          ctx.fillStyle = i % 2 === 0 ? '#475569' : '#7c2d12';
          ctx.fillRect(x + 5 + i * 8, y + 6, 6, h - 12);
        }
      }
      break;
    }
    case 'smartphone_prop': {
      const picked = state.collectedInteractIds.has('pickup_smartphone');
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);
      if (!picked) {
        const hue = (state.timeSec * 90) % 360;
        ctx.fillStyle = '#09090b';
        ctx.fillRect(x + w / 2 - 10, y + h / 2 - 16, 20, 32);
        ctx.fillStyle = `hsl(${hue}, 85%, 62%)`;
        ctx.fillRect(x + w / 2 - 8, y + h / 2 - 12, 16, 24);
      }
      break;
    }
    case 'boiler': {
      ctx.fillStyle = '#1f1918';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = '#52525b';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      // Furnace red-orange ember slit
      const glow = 0.55 + 0.35 * Math.sin(state.timeSec * 6);
      ctx.fillStyle = `rgba(220, 38, 38, ${glow})`;
      ctx.fillRect(x + 16, y + h - 22, w - 32, 8);
      // Rivets & pressure gauge
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 20, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pipe_rack': {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x + 4, y + 10, w - 8, h - 20);
      ctx.fillStyle = '#52525b';
      ctx.fillRect(x + 4, y + 14, w - 8, 5);
      ctx.fillRect(x + 4, y + 24, w - 8, 5);
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.arc(x + w * 0.25, y + h / 2, 5, 0, Math.PI * 2);
      ctx.arc(x + w * 0.75, y + h / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'statue_secret': {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(x + 8, y + h - 24, w - 16, 20);
      ctx.fillStyle = '#52525b';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 24, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + w / 2 - 12, y + 34, 24, h - 54);
      // Ivy moss & faint crack
      ctx.fillStyle = '#14532d';
      ctx.fillRect(x + 12, y + h - 22, 14, 10);
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 4, y + 20);
      ctx.lineTo(x + w / 2 + 5, y + 48);
      ctx.stroke();
      break;
    }
    case 'brick_secret': {
      ctx.fillStyle = '#291d1a';
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      ctx.strokeStyle = '#57362b';
      ctx.lineWidth = 1.5;
      for (let by = y + 8; by < y + h - 6; by += 12) {
        ctx.beginPath();
        ctx.moveTo(x + 4, by);
        ctx.lineTo(x + w - 4, by);
        ctx.stroke();
      }
      // Subtle loose brick outline
      ctx.strokeStyle = '#b91c1c';
      ctx.strokeRect(x + 8, y + h / 2 - 6, w - 16, 12);
      break;
    }
    case 'dead_tree': {
      ctx.fillStyle = '#2e1d13';
      ctx.fillRect(x + w / 2 - 7, y + h / 2 - 6, 14, h / 2);
      ctx.strokeStyle = '#3f291c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + 12, y + 10);
      ctx.moveTo(x + w / 2, y + h / 2 - 4);
      ctx.lineTo(x + w - 12, y + 12);
      ctx.moveTo(x + w / 2, y + h / 2 - 10);
      ctx.lineTo(x + w / 2 - 6, y + 6);
      ctx.stroke();
      break;
    }
    case 'fountain': {
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#52525b';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Stagnant dark red-tinted water
      ctx.fillStyle = '#1e1b2e';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f3f46';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pew': {
      ctx.fillStyle = '#3b2314';
      ctx.fillRect(x + 4, y + 6, w - 8, h - 12);
      ctx.fillStyle = '#57361d';
      ctx.fillRect(x + 6, y + 8, w - 12, 8);
      break;
    }
    case 'mask_pedestal': {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);
      // Porcelain mask on dark velvet cushion
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(x + w / 2 - 3, y + h / 2 - 2, 2, 0, Math.PI * 2);
      ctx.arc(x + w / 2 + 3, y + h / 2 - 2, 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'stairs_up':
    case 'stairs_down': {
      const up = prop.type === 'stairs_up';
      ctx.fillStyle = '#18181b';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#3f3f46' : '#27272a';
        const stepY = up ? y + 6 + s * ((h - 12) / 5) : y + h - 12 - s * ((h - 12) / 5);
        ctx.fillRect(x + 8, stepY, w - 16, 6);
      }
      ctx.strokeStyle = up ? '#b45309' : '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      break;
    }
    case 'easel_painting':
    case 'easel_secret': {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(x + w / 2 - 3, y + h - 14, 6, 12);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 8, y + 8, w - 16, h - 22);
      ctx.fillStyle = prop.type === 'easel_secret' ? '#450a0a' : '#1e1b4b';
      ctx.fillRect(x + 12, y + 12, w - 24, h - 30);
      ctx.fillStyle = prop.type === 'easel_secret' ? '#ef4444' : '#e11d48';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 - 4, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'metronome': {
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + 8);
      ctx.lineTo(x + w - 14, y + h - 10);
      ctx.lineTo(x + 14, y + h - 10);
      ctx.closePath();
      ctx.fill();
      const sway = Math.sin(state.timeSec * 5) * 14;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h - 14);
      ctx.lineTo(x + w / 2 + sway, y + 16);
      ctx.stroke();
      break;
    }
    case 'bunk_bed': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 6, y + 4, w - 12, h - 8);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 10, y + 8, w - 20, h - 16);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + 14, y + 12, 22, h - 24);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 40, y + 10, w - 54, h - 20);
      break;
    }
    case 'map_table': {
      ctx.fillStyle = '#422006';
      ctx.fillRect(x + 4, y + 6, w - 8, h - 12);
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 18, y + 18, w - 36, h - 36);
      break;
    }
    case 'council_safe':
    case 'clock_vault': {
      const isVault = prop.type === 'clock_vault';
      ctx.fillStyle = isVault ? '#292524' : '#1e293b';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.strokeStyle = isVault ? '#d97706' : '#64748b';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
      ctx.fillStyle = isVault ? '#fbbf24' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'mirror_cracked_secret': {
      ctx.fillStyle = '#3f2e20';
      ctx.fillRect(x + 6, y + 4, w - 12, h - 8);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 10, y + 8, w - 20, h - 16);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 10);
      ctx.lineTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w - 12, y + h - 10);
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + 18, y + h - 10);
      ctx.stroke();
      break;
    }
    case 'telescope': {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x + w / 2 - 4, y + h / 2, 8, h / 2 - 6);
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2 - 4);
      ctx.rotate(-0.45);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-24, -6, 48, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(20, -5, 6, 10);
      ctx.restore();
      break;
    }
    case 'star_chart': {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(x + w * 0.25, y + h / 2, 3, 0, Math.PI * 2);
      ctx.arc(x + w * 0.5, y + h / 2 - 3, 4, 0, Math.PI * 2);
      ctx.arc(x + w * 0.75, y + h / 2 + 2, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'fuse_box': {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
      ctx.fillStyle = state.unlockedFlags.has('f4_power_on') ? '#22c55e' : '#ef4444';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'theater_seat': {
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(x + 4, y + 6, w - 8, h - 12);
      ctx.fillStyle = '#7f1d1d';
      for (let sx = x + 8; sx < x + w - 20; sx += 32) {
        ctx.fillRect(sx, y + 8, 24, h - 16);
      }
      break;
    }
    case 'stage_curtain': {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      ctx.fillStyle = '#450a0a';
      for (let cx = x + 8; cx < x + w - 12; cx += 18) {
        ctx.fillRect(cx, y + 4, 7, h - 8);
      }
      break;
    }
    case 'grand_bell': {
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x + 12, y + 6, w - 24, 10);
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 22, y + 18);
      ctx.lineTo(x + w / 2 + 22, y + 18);
      ctx.lineTo(x + w / 2 + 34, y + h - 14);
      ctx.lineTo(x + w / 2 - 34, y + h - 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 'railing': {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(x + 2, y + h / 2 - 4, w - 4, 8);
      for (let rx = x + 10; rx < x + w - 8; rx += 22) {
        ctx.fillRect(rx, y + 6, 4, h - 12);
      }
      break;
    }
    case 'yumo_corpse': {
      drawYumoFallenSprite(ctx, x + w / 2, y + h / 2);
      break;
    }
    case 'special_fountain': {
      const solved = state.unlockedFlags.has('f3_fountain_solved') || state.unlockedFlags.has('es4_f3_fountain_done');
      const cx = x + w / 2;
      const cy = y + h / 2;
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.44, h * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = solved ? '#38bdf8' : '#64748b';
      ctx.lineWidth = 3;
      ctx.stroke();

      if (solved) {
        // Drained basin revealing glowing cyan seal lines
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.34, h * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Moonlit turquoise enchanted water
        const ripple = 0.5 + 0.5 * Math.sin(state.timeSec * 3);
        ctx.fillStyle = `rgba(14, 116, 144, ${0.72 + ripple * 0.18})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.35, h * 0.33, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(cx, cy - 4, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(cx, cy - 4, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'sword_pedestal': {
      const taken = state.collectedInteractIds.has('fountain_sword') || state.room.id.startsWith('es4_');
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 12, y + 14, w - 24, h - 20);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 12, y + 14, w - 24, h - 20);
      if (!taken) {
        const hover = Math.sin(state.timeSec * 3.2) * 3;
        const cx = x + w / 2;
        const cy = y + h / 2 + hover;
        // Blade glow
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.beginPath();
        ctx.arc(cx, cy - 8, 22, 0, Math.PI * 2);
        ctx.fill();
        // Silver broadsword blade
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 30);
        ctx.lineTo(cx + 4, cy);
        ctx.lineTo(cx - 4, cy);
        ctx.closePath();
        ctx.fill();
        // Golden crossguard & grip
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(cx - 11, cy - 2, 22, 4);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - 2.5, cy + 2, 5, 10);
      }
      break;
    }
    case 'knight_guardian': {
      const unlocked = state.unlockedFlags.has('secret_knight_chamber');
      const kx = x + w / 2 - (unlocked ? TILE_SIZE * 2 : 0);
      const ky = y + h / 2 + 8;

      ctx.save();
      ctx.translate(kx, ky);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crimson cloak behind armor
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(-14, -18);
      ctx.lineTo(14, -18);
      ctx.lineTo(18, 12);
      ctx.lineTo(-18, 12);
      ctx.closePath();
      ctx.fill();

      // Steel armor torso & pauldrons
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-12, -18, 24, 24);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(-13, -14, 6, 0, Math.PI * 2);
      ctx.arc(13, -14, 6, 0, Math.PI * 2);
      ctx.fill();

      // Greaves
      ctx.fillStyle = '#475569';
      ctx.fillRect(-10, 6, 8, 10);
      ctx.fillRect(2, 6, 8, 10);

      // Visored knight helmet
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(0, -27, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-6, -28, 12, 3);
      // Faint spectral eye slit glow
      ctx.fillStyle = unlocked ? '#38bdf8' : '#ef4444';
      ctx.fillRect(-4, -27.5, 2.5, 2);
      ctx.fillRect(1.5, -27.5, 2.5, 2);

      // If sword was returned, draw gleaming sword held upright
      if (unlocked) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(14, -36, 4, 34);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(9, -6, 14, 3.5);
      }

      ctx.restore();
      break;
    }
    case 'past_mirror': {
      const pulse = 0.5 + 0.5 * Math.sin(state.timeSec * 3.5);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 10, y + 4, w - 20, h - 8);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 10, y + 4, w - 20, h - 8);
      // Swirling silver-blue temporal portal glass
      const grad = ctx.createRadialGradient(
        x + w / 2,
        y + h / 2,
        4,
        x + w / 2,
        y + h / 2,
        w * 0.45
      );
      grad.addColorStop(0, `rgba(224, 242, 254, ${0.85 - pulse * 0.2})`);
      grad.addColorStop(0.55, `rgba(56, 189, 248, ${0.5 + pulse * 0.25})`);
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 16, y + 10, w - 32, h - 20);
      break;
    }
    case 'purification_scroll': {
      const awakened = state.unlockedFlags.has('past_5acts_done') || state.room.id.startsWith('es4_');
      ctx.fillStyle = '#292524';
      ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
      ctx.strokeStyle = awakened ? '#fbbf24' : '#57534e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);
      // Scroll parchment
      ctx.fillStyle = awakened ? '#fef3c7' : '#78716c';
      ctx.fillRect(x + w / 2 - 14, y + h / 2 - 10, 28, 20);
      if (awakened) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2, 22 + Math.sin(state.timeSec * 4) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'past_echo': {
      const isLsEcho = prop.interactId?.startsWith('ls_past_');
      const actNum = isLsEcho
        ? prop.interactId?.replace('ls_past_', '') ?? '1'
        : prop.interactId?.replace('past_act_', '') ?? '1';
      const done = isLsEcho
        ? state.unlockedFlags.has(`ls_past_${actNum}_done`)
        : state.unlockedFlags.has(`past_act_${actNum}_done`);
      const cx = x + w / 2;
      const cy = y + h / 2;
      const floatY = Math.sin(state.timeSec * 2.8 + Number(actNum)) * 4;

      ctx.fillStyle = done
        ? 'rgba(148, 163, 184, 0.22)'
        : isLsEcho
          ? 'rgba(56, 189, 248, 0.36)'
          : 'rgba(251, 191, 36, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy + floatY, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = done ? '#94a3b8' : isLsEcho ? '#bae6fd' : '#fde68a';
      ctx.beginPath();
      ctx.arc(cx, cy + floatY, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'toilet_stall':
    case 'toilet_stall_secret': {
      const isCracked = prop.type === 'toilet_stall_secret';
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      ctx.strokeStyle = isCracked ? '#b91c1c' : '#475569';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      // Partition doors & toilet bowl
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 6, y + 10, 6, h - 20);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.62, y + h * 0.5, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.62, y + h * 0.5, 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (isCracked) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + 8);
        ctx.lineTo(x + 22, y + h - 8);
        ctx.stroke();
      }
      break;
    }
    case 'bathroom_sink': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 4, y + 8, w - 8, h - 12);
      ctx.fillStyle = '#e2e8f0';
      const basins = Math.max(1, Math.round(prop.w));
      const bw = (w - 16) / basins;
      for (let i = 0; i < basins; i++) {
        ctx.beginPath();
        ctx.ellipse(x + 8 + bw * i + bw / 2, y + h / 2 + 2, bw * 0.36, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath();
        ctx.arc(x + 8 + bw * i + bw / 2, y + h / 2 + 2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
      }
      break;
    }
    case 'cursed_mirror': {
      const broken = state.unlockedFlags.has('ls_curse_broken');
      ctx.fillStyle = '#3f2e20';
      ctx.fillRect(x + 4, y + 3, w - 8, h - 6);
      ctx.fillStyle = broken ? '#09090b' : '#94a3b8';
      ctx.fillRect(x + 8, y + 7, w - 16, h - 14);
      // Spectral amber-cyan shimmer in cursed mirror
      if (!broken) {
        const pulse = 0.25 + 0.25 * Math.sin(state.timeSec * 3.8);
        ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
        ctx.fillRect(x + 10, y + 9, w - 20, h - 18);
      }
      ctx.strokeStyle = broken ? '#fde68a' : '#dc2626';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 8);
      ctx.lineTo(x + w * 0.48, y + h / 2 + 4);
      ctx.lineTo(x + w - 14, y + h - 8);
      ctx.moveTo(x + w * 0.65, y + 8);
      ctx.lineTo(x + w * 0.48, y + h / 2 + 4);
      ctx.stroke();
      break;
    }
    case 'summoning_circle': {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const r = Math.min(w, h) * 0.42;
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      // Triangle ritual runes + 3 flickering candles
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        const px = cx + Math.cos(a) * r * 0.9;
        const py = cy + Math.sin(a) * r * 0.9;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(px, py, 3.5 + Math.sin(state.timeSec * 8 + i) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'lake_gate': {
      const cleared = state.unlockedFlags.has('ls_curse_broken');
      ctx.fillStyle = '#09090b';
      ctx.fillRect(x + 2, y + 4, w - 4, h - 6);
      ctx.strokeStyle = cleared ? '#34d399' : '#94a3b8';
      ctx.lineWidth = 3;
      for (let gx = x + 10; gx < x + w - 8; gx += 12) {
        ctx.beginPath();
        ctx.moveTo(gx, y + 4);
        ctx.lineTo(gx, y + h - 4);
        ctx.stroke();
      }
      ctx.fillStyle = cleared ? '#10b981' : '#b45309';
      ctx.fillRect(x + w / 2 - 8, y + h / 2 - 5, 16, 10);
      break;
    }
    case 'blood_code_wall': {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      // Cracked tiles grid
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      for (let gx = x + 20; gx < x + w - 8; gx += 22) {
        ctx.beginPath();
        ctx.moveTo(gx, y + 6);
        ctx.lineTo(gx, y + h - 6);
        ctx.stroke();
      }
      // Blood smears & "3 4 5" painted on wall
      ctx.fillStyle = 'rgba(153, 27, 27, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, y + h * 0.55, w * 0.38, h * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('3  4  5', x + w / 2, y + h / 2 + 1);
      // Blood drip marks
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + w * 0.31, y + h * 0.65, 3, 10);
      ctx.fillRect(x + w * 0.5, y + h * 0.68, 3, 12);
      ctx.fillRect(x + w * 0.69, y + h * 0.65, 3, 9);
      break;
    }
    case 'elevator_shortcut': {
      const open = state.unlockedFlags.has('ls_curse_broken');
      ctx.fillStyle = open ? '#064e3b' : '#18181b';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = open ? '#34d399' : '#7f1d1d';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = open ? '#34d399' : '#dc2626';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 14, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'water_fountain': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 6, y + 4, w - 12, h - 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 10, y + 7, w - 20, h - 16);
      // Chrome basin & spout
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 14, y + 11, w - 28, 10);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + w / 2 - 2, y + 8, 4, 5);
      break;
    }
    case 'wall_clock': {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      // Frozen at 03:45
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w / 2 + 6, y + h / 2);
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w / 2 - 8, y + h / 2);
      ctx.stroke();
      break;
    }
    case 'fire_cabinet': {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(x + 8, y + 4, w - 16, h - 8);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 8, y + 4, w - 16, h - 8);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
      ctx.fillRect(x + 13, y + 9, w - 26, h - 18);
      // Red cylinder inside
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + w / 2 - 4, y + 12, 8, h - 22);
      break;
    }
    case 'diary_page': {
      if (prop.interactId && state.collectedInteractIds.has(prop.interactId)) {
        break;
      }
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-10, -13, 20, 26);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-10, -13, 20, 26);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-6, -8, 12, 2);
      ctx.fillRect(-6, -3, 12, 2);
      ctx.fillRect(-6, 2, 9, 2);
      ctx.restore();
      break;
    }
    case 'lab_diary_book': {
      // Window-side lab shelf/counter always exists
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.fillRect(x + 14, y + 10, 12, 8);
      // The Diary ONLY appears after Lucy becomes partner and asks for it at Door 6
      if (
        state.unlockedFlags.has('ls_lab_diary_requested') &&
        !state.collectedInteractIds.has('ls_f1_lab_diary')
      ) {
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(x + w / 2 - 12, y + 10, 24, 18);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + w / 2 - 12, y + 10, 24, 18);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(x + w / 2 - 8, y + 13, 16, 3);
      }
      break;
    }
    case 'ls_nightmare_mirror': {
      // Only manifests in Nightmare DLC
      if (!state.isNightmareDlc) {
        return;
      }
      ctx.fillStyle = '#2e1065';
      ctx.fillRect(x + 4, y + 2, w - 8, h - 4);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 7, y + 5, w - 14, h - 10);
      const shimmer = 0.25 + 0.25 * Math.sin(state.timeSec * 4.2 + x);
      ctx.fillStyle = `rgba(192, 132, 252, ${shimmer})`;
      ctx.fillRect(x + 7, y + 5, w - 14, h - 10);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 4, y + 2, w - 8, h - 4);
      // Hairline cracks
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 6);
      ctx.lineTo(x + w * 0.55, y + h * 0.52);
      ctx.lineTo(x + w - 9, y + h - 7);
      ctx.stroke();
      break;
    }
    case 'curse_book_pedestal': {
      // Obsidian ritual altar with crimson inlay
      ctx.fillStyle = '#18111b';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = '#7e22ce';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = '#2e1065';
      ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
      if (!state.collectedInteractIds.has('es_lib9_curse_book')) {
        const hover = Math.sin(state.timeSec * 3.4) * 2.5;
        const pulse = 0.28 + 0.18 * Math.sin(state.timeSec * 4.5);
        ctx.fillStyle = `rgba(192, 38, 211, ${pulse})`;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2 + hover, 18, 0, Math.PI * 2);
        ctx.fill();
        // Cursed grimoire
        ctx.fillStyle = '#581c87';
        ctx.fillRect(x + w / 2 - 12, y + h / 2 - 10 + hover, 24, 20);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + w / 2 - 12, y + h / 2 - 10 + hover, 24, 20);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(x + w / 2 - 2, y + h / 2 - 6 + hover, 4, 12);
        ctx.fillRect(x + w / 2 - 6, y + h / 2 - 2 + hover, 12, 3);
      }
      break;
    }
    case 'ritual_lever': {
      const pulled = prop.interactId ? state.unlockedFlags.has(prop.interactId) : false;
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.strokeStyle = pulled ? '#10b981' : '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
      // Lever pivot & arm
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + w / 2 - 3, y + h / 2 - 3, 6, 6);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w / 2, pulled ? y + h - 8 : y + 8);
      ctx.stroke();
      ctx.fillStyle = pulled ? '#34d399' : '#f87171';
      ctx.beginPath();
      ctx.arc(x + w / 2, pulled ? y + h - 8 : y + 8, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'golden_ball_spot': {
      // Predictable dusty corner shelf/crate where the Golden Ball sits tucked without a loud beacon
      ctx.fillStyle = '#332215';
      ctx.fillRect(x + 4, y + 5, w - 8, h - 9);
      ctx.strokeStyle = '#1c120b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 4, y + 5, w - 8, h - 9);
      ctx.fillStyle = '#47301d';
      ctx.fillRect(x + 7, y + 8, w - 14, h - 15);
      if (!state.collectedInteractIds.has('es_golden_ball_pickup')) {
        // Subtle muted gold sphere resting in the corner of the crate
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath();
        ctx.arc(x + w * 0.62, y + h * 0.44, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(x + w * 0.58, y + h * 0.4, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'tear_stone_pedestal': {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
      if (!state.collectedInteractIds.has('es_tear_stone_pickup')) {
        const hover = Math.sin(state.timeSec * 3.2) * 2.5;
        const glow = 0.28 + 0.18 * Math.sin(state.timeSec * 4.1);
        const cx = x + w / 2;
        const cy = y + h / 2 + hover;
        ctx.fillStyle = `rgba(56, 189, 248, ${glow})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.fill();
        // Teardrop sapphire gem
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 11);
        ctx.quadraticCurveTo(cx + 9, cy + 2, cx, cy + 10);
        ctx.quadraticCurveTo(cx - 9, cy + 2, cx, cy - 11);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(cx - 2, cy + 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'typewriter_desk': {
      ctx.fillStyle = '#3f2e21';
      ctx.fillRect(x + 2, y + 6, w - 4, h - 10);
      ctx.strokeStyle = '#1c120b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 2, y + 6, w - 4, h - 10);
      // 1985 iron typewriter carriage & white paper sheet
      ctx.fillStyle = '#18181b';
      ctx.fillRect(x + w * 0.25, y + h * 0.28, w * 0.5, h * 0.44);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + w * 0.34, y + h * 0.14, w * 0.32, h * 0.22);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + w * 0.28, y + h * 0.56, w * 0.44, 3);
      break;
    }
    case 'rotary_phone': {
      ctx.fillStyle = '#2e2119';
      ctx.fillRect(x + 4, y + 5, w - 8, h - 8);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(x + 11, y + 14, w - 22, h - 22);
      // Handset & rotary dial ring
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x + 9, y + 10, w - 18, 6);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h * 0.58, 4.5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'valve_panel': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      // Pressure gauges
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(x + w * 0.32, y + h * 0.34, 6, 0, Math.PI * 2);
      ctx.arc(x + w * 0.68, y + h * 0.34, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.32, y + h * 0.34);
      ctx.lineTo(x + w * 0.36, y + h * 0.24);
      ctx.moveTo(x + w * 0.68, y + h * 0.34);
      ctx.lineTo(x + w * 0.74, y + h * 0.28);
      ctx.stroke();
      if (state.unlockedFlags.has('es2_boiler_solved')) {
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h * 0.7, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    case 'janitor_cart': {
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(x + 5, y + 6, w - 10, h - 12);
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 5, y + 6, w - 10, h - 12);
      // Metal bucket & mop handle
      ctx.fillStyle = '#71717a';
      ctx.fillRect(x + 10, y + 12, 16, 16);
      ctx.fillStyle = '#52525b';
      ctx.fillRect(x + w - 16, y + 8, 4, h - 16);
      break;
    }
    case 'escape_window': {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.38)';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
      ctx.beginPath();
      ctx.moveTo(x + 5, y + h / 2);
      ctx.lineTo(x + w - 5, y + h / 2);
      ctx.stroke();
      break;
    }
    case 'sunlit_window': {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
      ctx.fillStyle = 'rgba(254, 249, 195, 0.55)';
      ctx.fillRect(x + 10, y + 8, w - 28, h * 0.42);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + 6);
      ctx.lineTo(x + w / 2, y + h - 6);
      ctx.stroke();
      break;
    }
    case 'moving_box': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 6, y + 10, w - 10, h - 8);
      ctx.fillStyle = '#c2925e';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.strokeStyle = '#784e24';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = '#d9b68c';
      ctx.fillRect(x + 6, y + h * 0.45, w - 12, 4);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + 11, y + 11, 14, 7);
      break;
    }
    case 'family_car': {
      // Ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 8, w * 0.48, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tires
      ctx.fillStyle = '#18181b';
      ctx.fillRect(x + 14, y + h - 18, 22, 11);
      ctx.fillRect(x + w - 36, y + h - 18, 22, 11);
      ctx.fillRect(x + 14, y + 8, 22, 9);
      ctx.fillRect(x + w - 36, y + 8, 22, 9);
      // Sleek silver-blue sedan chassis
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 14, w - 12, h - 26, 12);
      ctx.fill();
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Roof & packed luggage box
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.roundRect(x + 28, y + 18, w - 62, h - 36, 7);
      ctx.fill();
      // Windshield & rear glass
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(x + w - 34, y + 20, 14, h - 40);
      ctx.fillRect(x + 20, y + 20, 10, h - 40);
      // Warm morning headlights & taillights
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + w - 10, y + 18, 5, 9);
      ctx.fillRect(x + w - 10, y + h - 29, 5, 9);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 5, y + 19, 4, 8);
      ctx.fillRect(x + 5, y + h - 29, 4, 8);
      // Suitcase tied on roof rack
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x + w * 0.42, y + h * 0.36, 22, 14);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + w * 0.42, y + h * 0.36, 22, 14);
      break;
    }
    case 'rc_coffin': {
      // Blood-stained wooden ritual coffin in the Chapel (6 crimson part seals on lid!)
      const placed = Math.min(6, Math.max(0, state.rcPlacedPartsCount ?? 0));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.fillRect(x + 6, y + 10, w - 10, h - 8);
      // Tapered coffin body
      ctx.fillStyle = '#291518';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.22, y + 6);
      ctx.lineTo(x + w * 0.78, y + 6);
      ctx.lineTo(x + w * 0.88, y + h * 0.32);
      ctx.lineTo(x + w * 0.72, y + h - 6);
      ctx.lineTo(x + w * 0.28, y + h - 6);
      ctx.lineTo(x + w * 0.12, y + h * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = placed >= 6 ? '#facc15' : '#991b1b';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Inner crimson satin & 6 glowing body-part nodes
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(x + w * 0.32, y + 16, w * 0.36, h - 32);
      for (let pIdx = 0; pIdx < 6; pIdx++) {
        const col = pIdx % 2;
        const row = Math.floor(pIdx / 2);
        const nx = x + w * (col === 0 ? 0.41 : 0.59);
        const ny = y + 24 + row * ((h - 46) / 2);
        const lit = pIdx < placed;
        ctx.fillStyle = lit ? '#ef4444' : '#1f1215';
        ctx.beginPath();
        ctx.arc(nx, ny, lit ? 5 : 4, 0, Math.PI * 2);
        ctx.fill();
        if (lit) {
          ctx.fillStyle = '#fecaca';
          ctx.beginPath();
          ctx.arc(nx, ny, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'rc_body_part_spot': {
      const collected = prop.interactId ? state.collectedInteractIds.has(prop.interactId) : false;
      ctx.fillStyle = '#1b1116';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = collected ? '#3f3f46' : '#dc2626';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      if (!collected) {
        const pulse = 0.28 + 0.22 * Math.sin(state.timeSec * 5.2);
        ctx.fillStyle = `rgba(220, 38, 38, ${pulse})`;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2, 17, 0, Math.PI * 2);
        ctx.fill();
        // Crimson bone/cloth bundle resting inside box
        ctx.fillStyle = '#fecdd3';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, 9, 6, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.arc(x + w / 2 + 2, y + h / 2 - 1, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'rc_pool_water': {
      // Blood-moon lit dark indoor swimming pool
      ctx.fillStyle = '#334155';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
      const shimmer = 0.14 + 0.06 * Math.sin(state.timeSec * 2.4);
      ctx.fillStyle = `rgba(185, 28, 28, ${shimmer})`;
      ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
      // Subtle water ripple lines
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.22)';
      ctx.lineWidth = 1.4;
      for (let r = 0; r < 4; r++) {
        const ry = y + 26 + r * ((h - 48) / 3) + Math.sin(state.timeSec * 2 + r) * 3;
        ctx.beginPath();
        ctx.moveTo(x + 22, ry);
        ctx.lineTo(x + w - 22, ry);
        ctx.stroke();
      }
      break;
    }
    case 'fg_puppet_tv': {
      // Dark CRT pedestal displaying Billy-style Saw Puppet
      ctx.fillStyle = '#18181b';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(x + 12, y + 11, w - 24, h - 22);
      const cx = x + w / 2;
      const cy = y + h / 2;
      ctx.fillStyle = '#f4f4f5';
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(cx - 6, cy + 2, 2.8, 0, Math.PI * 2);
      ctx.arc(cx + 6, cy + 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.fillRect(cx - 5, cy - 5, 3, 3);
      ctx.fillRect(cx + 2, cy - 5, 3, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx - 5, cy + 12, 10, 4);
      break;
    }
    case 'fg_saw_blade': {
      // Animated spinning steel saw blade along blood-stained rail track
      const cx = x + w / 2;
      const cy = y + h / 2 + Math.sin(state.timeSec * 3.1 + prop.x) * (h * 0.25);
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, y + 4);
      ctx.lineTo(cx, y + h - 4);
      ctx.stroke();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(state.timeSec * 9.5);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = i % 2 === 0 ? 18 : 12;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'fg_laser_wire': {
      const disarmed = prop.interactId ? state.unlockedFlags.has(prop.interactId) : false;
      ctx.fillStyle = '#27272a';
      ctx.fillRect(x + 2, y + 2, 6, 6);
      ctx.fillRect(x + w - 8, y + h - 8, 6, 6);
      if (!disarmed) {
        const flicker = 0.55 + 0.4 * Math.sin(state.timeSec * 14);
        ctx.strokeStyle = `rgba(239, 68, 68, ${flicker})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x + 5, y + 5);
        ctx.lineTo(x + w - 5, y + h - 5);
        ctx.moveTo(x + w - 5, y + 5);
        ctx.lineTo(x + 5, y + h - 5);
        ctx.stroke();
      }
      break;
    }
    case 'fg_hostage_cage': {
      const rescued = prop.interactId ? state.unlockedFlags.has(`${prop.interactId}_done`) : false;
      ctx.fillStyle = rescued ? '#0c1c17' : '#1b1115';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.strokeStyle = rescued ? '#10b981' : '#dc2626';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      // Cage bars if still trapped
      if (!rescued) {
        ctx.strokeStyle = '#71717a';
        ctx.lineWidth = 2;
        const bars = Math.max(3, Math.floor(w / 24));
        for (let b = 1; b < bars; b++) {
          const bx = x + 4 + ((w - 8) * b) / bars;
          ctx.beginPath();
          ctx.moveTo(bx, y + 4);
          ctx.lineTo(bx, y + h - 4);
          ctx.stroke();
        }
        // Hostage silhouette(s)
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(x + w * 0.35, y + h * 0.45, 7, 0, Math.PI * 2);
        ctx.arc(x + w * 0.65, y + h * 0.45, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SALVO', x + w / 2, y + h / 2 + 4);
      }
      break;
    }
    case 'fg_gas_valve': {
      const closed = state.unlockedFlags.has('fg_gas_valve_mounted');
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
      ctx.strokeStyle = closed ? '#10b981' : '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 14, y + h / 2);
      ctx.lineTo(x + w / 2 + 14, y + h / 2);
      ctx.moveTo(x + w / 2, y + h / 2 - 14);
      ctx.lineTo(x + w / 2, y + h / 2 + 14);
      ctx.stroke();
      break;
    }
    case 'wl_talisman_shrine': {
      const done = prop.interactId ? state.collectedInteractIds.has(prop.interactId) : false;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 4, y + 6, w - 8, h - 10);
      ctx.strokeStyle = done ? '#34d399' : '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x + 4, y + 6, w - 8, h - 10);
      const pulse = 0.5 + 0.45 * Math.sin(state.timeSec * 3.5);
      ctx.fillStyle = done ? 'rgba(52, 211, 153, 0.25)' : `rgba(56, 189, 248, ${pulse * 0.4})`;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = done ? '#a7f3d0' : '#e0f2fe';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'wl_labyrinth_door': {
      const unlocked = state.unlockedFlags.has('wl_sanctum_unlocked');
      ctx.fillStyle = unlocked ? '#0c4a6e' : '#1e293b';
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      ctx.strokeStyle = unlocked ? '#7dd3fc' : '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
      const sealFlags = ['wl_seal_wood', 'wl_seal_earth', 'wl_seal_water', 'wl_seal_fire'];
      const spacing = (w - 16) / 4;
      for (let i = 0; i < 4; i++) {
        const lit = state.unlockedFlags.has(sealFlags[i]);
        ctx.fillStyle = lit ? '#38bdf8' : '#334155';
        ctx.beginPath();
        ctx.arc(x + 12 + spacing * (i + 0.5), y + h / 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }

  // Subtle uncollected item glint (intentionally omits infirmary_hidden_code and unrequested lab diary!)
  const isLabDiaryActive =
    prop.interactId === 'ls_f1_lab_diary' &&
    state.unlockedFlags.has('ls_lab_diary_requested');
  if (
    prop.interactId &&
    !prop.isHideSpot &&
    !state.collectedInteractIds.has(prop.interactId) &&
    (prop.interactId.includes('seal') ||
      prop.interactId.includes('pill') ||
      prop.interactId.includes('bandage') ||
      prop.interactId.includes('medkit') ||
      prop.interactId.includes('crowbar') ||
      prop.interactId.includes('secret_') ||
      prop.interactId.includes('teacher_desk') ||
      prop.interactId.includes('floor2_key') ||
      prop.interactId.includes('easel_3') ||
      prop.interactId.includes('metronome') ||
      prop.interactId.includes('dorm_sigil') ||
      prop.interactId.includes('council_safe') ||
      prop.interactId.includes('obs_puzzle') ||
      prop.interactId.includes('theater_key') ||
      prop.interactId.includes('yumo_file') ||
      prop.interactId.includes('gear1') ||
      prop.interactId.includes('belfry_bell') ||
      prop.interactId.includes('clock_vault') ||
      prop.interactId === 'ls_cls_nurse_key' ||
      prop.interactId === 'ls_cls_note' ||
      prop.interactId === 'ls_inf_salt' ||
      prop.interactId === 'ls_inf_wing_key' ||
      prop.interactId === 'ls_art_f2_key' ||
      prop.interactId === 'ls_lib_shard' ||
      prop.interactId === 'ls_art_piano' ||
      prop.interactId === 'ls_past_mirror_enter' ||
      prop.interactId === 'ls_blood_wall_345' ||
      prop.interactId === 'ls_f7_clock_puzzle' ||
      prop.interactId === 'ls_f12_star_puzzle' ||
      prop.interactId === 'ls_f16_breaker_puzzle' ||
      prop.interactId.startsWith('ls_diary_') ||
      isLabDiaryActive ||
      prop.interactId.startsWith('ls_sec') ||
      prop.interactId === 'es_arch_mechanism' ||
      prop.interactId === 'es_lib2_key_pickup' ||
      prop.interactId === 'es_lib3_clue' ||
      prop.interactId === 'es_lib5_riddle' ||
      prop.interactId === 'es_lever_a' ||
      prop.interactId === 'es_lever_b' ||
      prop.interactId === 'es_lib8_quiz' ||
      prop.interactId === 'es_lib9_curse_book' ||
      prop.interactId === 'es_tear_stone_pickup' ||
      prop.interactId === 'es_tear_room_medkit' ||
      prop.interactId.startsWith('es_sec') ||
      prop.interactId.startsWith('es_trigger_secret_') ||
      prop.interactId.startsWith('es2_diary_') ||
      prop.interactId === 'es2_cls_board_puzzle' ||
      prop.interactId === 'es2_valve_wheel_pickup' ||
      prop.interactId === 'es2_boiler_panel' ||
      prop.interactId === 'es2_typewriter_puzzle' ||
      prop.interactId === 'es2_director_desk' ||
      prop.interactId === 'es2_f3_key_pickup' ||
      prop.interactId.startsWith('wl_') ||
      prop.interactId.startsWith('es2_sec') ||
      prop.interactId.startsWith('es2_trigger_secret_') ||
      prop.interactId.startsWith('es4_') ||
      prop.interactId === 'es5_lake_flyer' ||
      prop.interactId === 'es5_keepsake_box' ||
      prop.interactId === 'es5_car_depart' ||
      prop.interactId.startsWith('rc_pickup_') ||
      prop.interactId === 'rc_pool_key_spot' ||
      prop.interactId === 'rc_rooftop_key_spot' ||
      prop.interactId.startsWith('rc_sec') ||
      prop.interactId.startsWith('rc_trigger_secret_') ||
      prop.interactId === 'fountain_sword' ||
      (prop.interactId === 'purification_clue_interact' && state.unlockedFlags.has('past_5acts_done')))
  ) {
    const sparkle = 0.4 + 0.6 * Math.abs(Math.sin(state.timeSec * 3.5));
    ctx.fillStyle = `rgba(253, 224, 71, ${sparkle})`;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2 - 6, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStudentSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  gender: Gender,
  timeSec: number,
  invisible = false
) {
  const bob = moving ? Math.sin(timeSec * 14) * 2.5 : 0;
  const step = moving ? Math.sin(timeSec * 14) * 4.5 : 0;
  const facingBack = Math.sin(angle) < -0.5;

  ctx.save();
  if (invisible) {
    ctx.globalAlpha = 0.36;
  }
  ctx.translate(x, y);

  // Soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (gender === 'female') {
    // FEMALE STUDENT (Ib-style sailor blouse, wide crimson ribbon, pleated crimson skirt, knee-high white socks)
    // Back flowing long dark hair behind torso
    ctx.fillStyle = '#18141c';
    ctx.beginPath();
    ctx.moveTo(-12, -22 + bob);
    ctx.lineTo(12, -22 + bob);
    ctx.lineTo(13, 3 + bob);
    ctx.lineTo(-13, 3 + bob);
    ctx.closePath();
    ctx.fill();

    // Legs with bare knees, white knee-high socks & dark Mary-Jane shoes
    ctx.fillStyle = '#f1d2b6';
    ctx.fillRect(-5.5, 3 + step * 0.35, 4, 4);
    ctx.fillRect(1.5, 3 - step * 0.35, 4, 4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-5.5, 7 + step * 0.35, 4, 5);
    ctx.fillRect(1.5, 7 - step * 0.35, 4, 5);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-6, 11 + step * 0.35, 5, 3);
    ctx.fillRect(1, 11 - step * 0.35, 5, 3);

    // Flared pleated crimson-burgundy school skirt
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-7, -2 + bob);
    ctx.lineTo(7, -2 + bob);
    ctx.lineTo(12, 6 + bob);
    ctx.lineTo(-12, 6 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3, -1 + bob);
    ctx.lineTo(-5, 6 + bob);
    ctx.moveTo(3, -1 + bob);
    ctx.lineTo(5, 6 + bob);
    ctx.stroke();

    // Sailor blouse torso
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-8, -13 + bob, 16, 12);
    // White sailor collar
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-8, -13 + bob);
    ctx.lineTo(8, -13 + bob);
    ctx.lineTo(5, -6 + bob);
    ctx.lineTo(-5, -6 + bob);
    ctx.closePath();
    ctx.fill();

    // Wide crimson chest bow (Ib iconic red bow)
    if (!facingBack) {
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(0, -8 + bob);
      ctx.lineTo(-5, -11 + bob);
      ctx.lineTo(-5, -5 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -8 + bob);
      ctx.lineTo(5, -11 + bob);
      ctx.lineTo(5, -5 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-1.5, -9.5 + bob, 3, 3);
    }

    // Head
    ctx.fillStyle = '#f5d6bc';
    ctx.beginPath();
    ctx.arc(0, -21 + bob, 9.2, 0, Math.PI * 2);
    ctx.fill();

    // Hair top + long side bangs + red hair clip
    ctx.fillStyle = '#18141c';
    ctx.beginPath();
    ctx.arc(0, -22 + bob, 10.2, Math.PI, Math.PI * 2);
    ctx.fill();
    if (facingBack) {
      ctx.fillRect(-10.2, -22 + bob, 20.4, 24);
    } else {
      // Twin side locks framing face
      ctx.fillRect(-10.2, -22 + bob, 3.8, 22);
      ctx.fillRect(6.4, -22 + bob, 3.8, 22);
      ctx.fillRect(-7, -27 + bob, 14, 4);
    }
    // Red hair ribbon/clip on right side
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(5.5, -26 + bob, 4.5, 3);
  } else {
    // MALE STUDENT (Structured dark academy blazer, crisp shirt & long crimson necktie, full dark trousers)
    // Full dark trousers & sturdy shoes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6.5, 3 + step * 0.4, 5.5, 10);
    ctx.fillRect(1, 3 - step * 0.4, 5.5, 10);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-7, 11 + step * 0.4, 6, 3);
    ctx.fillRect(1, 11 - step * 0.4, 6, 3);

    // Broad tailored academy blazer
    ctx.fillStyle = '#27272a';
    ctx.fillRect(-10, -13 + bob, 20, 18);
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1;
    ctx.strokeRect(-10, -13 + bob, 20, 18);

    // Shirt collar V & crimson necktie
    if (!facingBack) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(-4.5, -13 + bob);
      ctx.lineTo(4.5, -13 + bob);
      ctx.lineTo(0, -4 + bob);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-1.5, -11 + bob, 3, 11);
    }

    // Head
    ctx.fillStyle = '#f1d2b6';
    ctx.beginPath();
    ctx.arc(0, -21 + bob, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // Short tousled male hair (spiky crown + sideburns, NO long back hair)
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, -23 + bob, 10.4, Math.PI, Math.PI * 2);
    ctx.fill();
    if (facingBack) {
      ctx.fillRect(-9.8, -24 + bob, 19.6, 11);
    } else {
      ctx.fillRect(-9.8, -26 + bob, 19.6, 5.5);
      // Angled tousled bangs
      ctx.beginPath();
      ctx.moveTo(-6, -22 + bob);
      ctx.lineTo(-2, -17 + bob);
      ctx.lineTo(2, -21 + bob);
      ctx.lineTo(6, -18 + bob);
      ctx.lineTo(8, -24 + bob);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Eyes facing slightly toward movement angle
  const lookX = Math.cos(angle) * 2.4;
  const lookY = Math.sin(angle) * 1.4;
  if (!facingBack) {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-4 + lookX, -20.5 + bob + lookY, 2.3, 3.2);
    ctx.fillRect(2 + lookX, -20.5 + bob + lookY, 2.3, 3.2);
    if (gender === 'female') {
      // Subtle eye shine highlight for female Ib-style portrait feel
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3.7 + lookX, -20.3 + bob + lookY, 1, 1);
      ctx.fillRect(2.3 + lookX, -20.3 + bob + lookY, 1, 1);
    }
  }

  // Flashlight in hand
  const fx = Math.cos(angle) * 12;
  const fy = Math.sin(angle) * 10 - 2 + bob;
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(fx, fy, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawStalkerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  isNightmare = false,
  isIllusion = false
) {
  const hover = Math.sin(timeSec * (chasing ? 9 : 4)) * (isNightmare ? 4.2 : 3);
  const jitterX = isIllusion ? Math.sin(timeSec * 37) * 2.5 : isNightmare && chasing ? Math.sin(timeSec * 29) * 1.1 : 0;
  ctx.save();
  ctx.translate(x + jitterX, y);
  if (isIllusion) {
    ctx.globalAlpha = 0.68 + 0.24 * Math.sin(timeSec * 15);
  }

  // Nightmare outer shadow tendrils aura
  if (isNightmare || isIllusion) {
    const auraR = 26 + Math.sin(timeSec * 8) * 4;
    const grad = ctx.createRadialGradient(0, -10 + hover, 4, 0, -10 + hover, auraR);
    grad.addColorStop(0, isIllusion ? 'rgba(147, 51, 234, 0.38)' : 'rgba(153, 27, 27, 0.42)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -10 + hover, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crimson / purple shadow pool
  ctx.fillStyle = isIllusion
    ? 'rgba(126, 34, 206, 0.45)'
    : chasing
      ? 'rgba(153, 27, 27, 0.5)'
      : 'rgba(15, 10, 15, 0.65)';
  ctx.beginPath();
  ctx.ellipse(0, 14, isNightmare ? 19 : 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tattered tall coat
  ctx.fillStyle = isIllusion ? '#160d22' : '#09090b';
  ctx.beginPath();
  ctx.moveTo(-13, 12 + hover * 0.4);
  ctx.lineTo(-10, -18 + hover);
  ctx.lineTo(10, -18 + hover);
  ctx.lineTo(13, 12 + hover * 0.4);
  ctx.lineTo(5, 8 + hover * 0.4);
  ctx.lineTo(0, 14 + hover * 0.4);
  ctx.lineTo(-6, 9 + hover * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = isIllusion ? '#9333ea' : isNightmare ? '#991b1b' : '#3f3f46';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // High collar & crimson scarf
  ctx.fillStyle = isIllusion ? '#6b21a8' : '#7f1d1d';
  ctx.fillRect(-5, -19 + hover, 10, 6);

  // Pale cracked faceless porcelain mask
  ctx.fillStyle = isIllusion ? '#e9d5ff' : '#e2e8f0';
  ctx.beginPath();
  ctx.ellipse(0, -28 + hover, 9.5, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hollow cracks & glowing sockets in Nightmare / Illusion
  ctx.fillStyle = isIllusion ? '#a855f7' : isNightmare ? '#ef4444' : '#09090b';
  ctx.beginPath();
  ctx.arc(-3.5, -28 + hover, 2.3, 0, Math.PI * 2);
  ctx.arc(3.5, -28 + hover, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isIllusion ? '#581c87' : '#475569';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4, -25 + hover);
  ctx.lineTo(-6, -19 + hover);
  ctx.moveTo(4, -36 + hover);
  ctx.lineTo(2, -30 + hover);
  ctx.stroke();

  ctx.restore();
}

function drawYumoSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number
) {
  const bob = Math.sin(timeSec * 3.2) * 1.2;
  ctx.save();
  ctx.translate(x, y);

  // Soft icy aura
  ctx.fillStyle = 'rgba(167, 243, 208, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing crystalline diamond-white back hair
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(-11, -20 + bob);
  ctx.lineTo(11, -20 + bob);
  ctx.lineTo(13, 2 + bob);
  ctx.lineTo(-13, 2 + bob);
  ctx.closePath();
  ctx.fill();

  // Petite legs & dark shoes (youngest student)
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-4.5, 5, 3.5, 6);
  ctx.fillRect(1, 5, 3.5, 6);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-5, 10, 4.5, 2.5);
  ctx.fillRect(0.5, 10, 4.5, 2.5);

  // Pleated dark navy skirt & sailor blouse
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-6, -1 + bob);
  ctx.lineTo(6, -1 + bob);
  ctx.lineTo(10, 6 + bob);
  ctx.lineTo(-10, 6 + bob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-7, -11 + bob, 14, 10);
  // Diamond-pale ribbon
  ctx.fillStyle = '#a7f3d0';
  ctx.fillRect(-3.5, -9 + bob, 7, 3);

  // Head
  ctx.fillStyle = '#f8e0cc';
  ctx.beginPath();
  ctx.arc(0, -19 + bob, 8.2, 0, Math.PI * 2);
  ctx.fill();

  // Diamond-white hair crown & prismatic shimmer facets
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(0, -20 + bob, 9.2, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-9.2, -20 + bob, 3.2, 18);
  ctx.fillRect(6, -20 + bob, 3.2, 18);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(-5, -24 + bob, 3, 3);
  ctx.fillRect(2, -23 + bob, 3, 2);

  // Luminous emerald green eyes!
  ctx.fillStyle = '#10b981';
  ctx.fillRect(-4.2, -19 + bob, 2.6, 3);
  ctx.fillRect(1.6, -19 + bob, 2.6, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-3.9, -18.8 + bob, 1, 1);
  ctx.fillRect(1.9, -18.8 + bob, 1, 1);

  ctx.restore();
}

function drawYumoFallenSprite(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);

  // Dark blood pool
  ctx.fillStyle = 'rgba(136, 19, 32, 0.85)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 22, 12, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Fallen sailor uniform & crystalline hair locks
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-12, -3, 18, 9);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(-13, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(-16, -2, 4, 4);

  // Diamond ribbon lying nearby
  ctx.fillStyle = '#a7f3d0';
  ctx.fillRect(8, 2, 6, 3);

  ctx.restore();
}

function drawNightmareTrap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number
) {
  const pulse = 0.55 + 0.45 * Math.sin(timeSec * 6.5 + x * 0.05);
  ctx.save();
  ctx.translate(x, y);

  // Dark mirror-shard puddle ring
  ctx.fillStyle = `rgba(127, 29, 29, ${0.45 * pulse})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(248, 113, 113, ${0.75 * pulse})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Jagged cursed glass teeth pointing inward
  ctx.fillStyle = '#cbd5e1';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3;
    const ox = Math.cos(a) * 14;
    const oy = Math.sin(a) * 9;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox * 0.45 - Math.sin(a) * 3, oy * 0.45 + Math.cos(a) * 2);
    ctx.lineTo(ox * 0.45 + Math.sin(a) * 3, oy * 0.45 - Math.cos(a) * 2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawRandomNightmareToilet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  collected: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(6, 8, TILE_SIZE - 12, TILE_SIZE - 10);

  // Porcelain cistern tank (back)
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(10, 4, TILE_SIZE - 20, 11);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 4, TILE_SIZE - 20, 11);

  // Porcelain bowl
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.ellipse(TILE_SIZE / 2, 26, 12, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.stroke();

  // Dark water / cracked interior
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(TILE_SIZE / 2, 26, 7.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle pistol shimmer when still uncollected
  if (!collected) {
    const gl = 0.5 + 0.5 * Math.sin(timeSec * 5.2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(TILE_SIZE / 2 - 4, 24, 9, 4);
    ctx.fillStyle = `rgba(56, 189, 248, ${gl})`;
    ctx.beginPath();
    ctx.arc(TILE_SIZE / 2 + 2, 25, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawBlondeGhostSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  isNightmare = false,
  isIllusion = false,
  stunnedTimer = 0
) {
  const stunned = stunnedTimer > 0 && !isIllusion;
  const hover = stunned ? 0 : Math.sin(timeSec * (chasing ? 9.5 : 4.2)) * (isNightmare ? 4.4 : 3.2);
  const jitterX = stunned
    ? Math.sin(timeSec * 45) * 0.7
    : isIllusion
      ? Math.sin(timeSec * 39) * 2.8
      : chasing
        ? Math.sin(timeSec * 25) * 1.1
        : 0;
  ctx.save();
  ctx.translate(x + jitterX, y);
  if (isIllusion) {
    ctx.globalAlpha = 0.65 + 0.25 * Math.sin(timeSec * 15);
  }

  // Eerie cold spectral mirror mist aura
  const auraR = 26 + Math.sin(timeSec * 7) * 4;
  const grad = ctx.createRadialGradient(0, -10 + hover, 4, 0, -10 + hover, auraR);
  grad.addColorStop(
    0,
    stunned
      ? 'rgba(56, 189, 248, 0.44)'
      : isIllusion
        ? 'rgba(147, 51, 234, 0.36)'
        : chasing
          ? 'rgba(220, 38, 38, 0.36)'
          : 'rgba(250, 204, 21, 0.22)'
  );
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -10 + hover, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Dark puddle under floating silhouette
  ctx.fillStyle = isIllusion ? 'rgba(126, 34, 206, 0.42)' : 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 16, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing long golden-blonde back hair
  ctx.fillStyle = isIllusion ? '#a855f7' : '#ca8a04';
  ctx.beginPath();
  ctx.moveTo(-12, -26 + hover);
  ctx.lineTo(12, -26 + hover);
  ctx.lineTo(15, 6 + hover * 0.6);
  ctx.lineTo(-15, 6 + hover * 0.6);
  ctx.closePath();
  ctx.fill();

  // Tattered blood-spotted white dress
  ctx.fillStyle = isIllusion ? '#e9d5ff' : stunned ? '#bae6fd' : '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(-9, -15 + hover);
  ctx.lineTo(9, -15 + hover);
  ctx.lineTo(13, 12 + hover * 0.4);
  ctx.lineTo(6, 9 + hover * 0.4);
  ctx.lineTo(0, 14 + hover * 0.4);
  ctx.lineTo(-6, 9 + hover * 0.4);
  ctx.lineTo(-13, 12 + hover * 0.4);
  ctx.closePath();
  ctx.fill();

  // Crimson dress stains
  ctx.fillStyle = isIllusion ? '#7e22ce' : '#991b1b';
  ctx.beginPath();
  ctx.arc(-4, 2 + hover * 0.5, 3.2, 0, Math.PI * 2);
  ctx.arc(5, -4 + hover * 0.7, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Pale spectral face
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.ellipse(0, -25 + hover, 8.8, 10.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Blonde hair strands hanging down over forehead & sides
  ctx.fillStyle = isIllusion ? '#c084fc' : '#facc15';
  ctx.beginPath();
  ctx.arc(0, -28 + hover, 9.6, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-9.5, -28 + hover, 3.5, 19);
  ctx.fillRect(6, -28 + hover, 3.5, 19);
  ctx.fillRect(-3.5, -29 + hover, 2.4, 11);

  // Glowing haunting eyes (or icy cyan paralyzed eyes)
  ctx.fillStyle = stunned ? '#38bdf8' : isIllusion ? '#c084fc' : chasing ? '#ef4444' : '#fde047';
  ctx.beginPath();
  ctx.arc(-3.2, -24 + hover, 2.1, 0, Math.PI * 2);
  ctx.arc(3.2, -24 + hover, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Silver-salt paralysis bindings & countdown
  if (stunned) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 17, 7, Math.sin(timeSec * 5) * 0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -16, 15, 6, -Math.sin(timeSec * 5) * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    const secs = Math.max(1, Math.ceil(stunnedTimer));
    ctx.fillStyle = 'rgba(8, 47, 73, 0.88)';
    ctx.fillRect(-16, -48, 32, 14);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(-16, -48, 32, 14);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${secs}s`, 0, -41);
  }

  ctx.restore();
}

function drawRedGirlSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  isNightmare = false,
  isIllusion = false,
  stunnedTimer = 0
) {
  const stunned = stunnedTimer > 0 && !isIllusion;
  const twitch = chasing ? Math.sin(timeSec * 29) * 1.4 : Math.sin(timeSec * 4) * 0.4;
  const stepBob = stunned ? 0 : Math.abs(Math.sin(timeSec * (chasing ? 12 : 4.5))) * (isNightmare ? 3.2 : 2.2);
  ctx.save();
  ctx.translate(x + twitch, y);
  if (isIllusion) {
    ctx.globalAlpha = 0.62 + 0.25 * Math.sin(timeSec * 16);
  }

  // Intense crimson blood-aura
  const auraR = (chasing ? 32 : 25) + Math.sin(timeSec * 8) * 4;
  const aura = ctx.createRadialGradient(0, -10 - stepBob, 3, 0, -10 - stepBob, auraR);
  aura.addColorStop(
    0,
    stunned
      ? 'rgba(56, 189, 248, 0.42)'
      : chasing
        ? 'rgba(220, 38, 38, 0.56)'
        : 'rgba(185, 28, 28, 0.34)'
  );
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -10 - stepBob, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Blood puddle under feet
  ctx.fillStyle = 'rgba(127, 29, 29, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark tangled back hair
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.moveTo(-11, -24 - stepBob);
  ctx.lineTo(11, -24 - stepBob);
  ctx.lineTo(13, 4 - stepBob * 0.5);
  ctx.lineTo(-13, 4 - stepBob * 0.5);
  ctx.closePath();
  ctx.fill();

  // Iconic blood-drenched bright crimson dress
  ctx.fillStyle = stunned ? '#bae6fd' : '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-8, -14 - stepBob);
  ctx.lineTo(8, -14 - stepBob);
  ctx.lineTo(13, 11 - stepBob * 0.4);
  ctx.lineTo(4, 9 - stepBob * 0.4);
  ctx.lineTo(0, 12 - stepBob * 0.4);
  ctx.lineTo(-4, 9 - stepBob * 0.4);
  ctx.lineTo(-13, 11 - stepBob * 0.4);
  ctx.closePath();
  ctx.fill();

  // Darker dried blood streaks on dress & reaching hands
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(-5, -10 - stepBob, 3, 17);
  ctx.fillRect(3, -7 - stepBob, 2.5, 14);
  // Outstretched blood-soaked hands
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.arc(-11, -6 - stepBob, 3, 0, Math.PI * 2);
  ctx.arc(11, -6 - stepBob, 3, 0, Math.PI * 2);
  ctx.fill();

  // Pale blood-splattered face
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.ellipse(0, -23 - stepBob, 8.2, 9.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Heavy dark bangs covering forehead & cheek
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(0, -26 - stepBob, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-9, -26 - stepBob, 3.2, 18);
  ctx.fillRect(5.8, -26 - stepBob, 3.2, 18);
  ctx.fillRect(-2.5, -27 - stepBob, 2.2, 10);

  // Piercing blood-red eyes
  ctx.fillStyle = stunned ? '#38bdf8' : '#ff1e1e';
  ctx.beginPath();
  ctx.arc(-3.1, -22 - stepBob, chasing ? 2.4 : 1.9, 0, Math.PI * 2);
  ctx.arc(3.1, -22 - stepBob, chasing ? 2.4 : 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLucySprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  ghostly: boolean
) {
  const floatBob = Math.sin(timeSec * 3.6) * (ghostly ? 2.8 : 1.3);
  ctx.save();
  ctx.translate(x, y);
  if (ghostly) {
    ctx.globalAlpha = 0.78 + 0.14 * Math.sin(timeSec * 4.5);
  }

  // Soft cyan/lavender companion glow
  const glowR = ghostly ? 20 : 14;
  const grad = ctx.createRadialGradient(0, -10 + floatBob, 2, 0, -10 + floatBob, glowR);
  grad.addColorStop(0, ghostly ? 'rgba(103, 232, 249, 0.34)' : 'rgba(196, 181, 253, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -10 + floatBob, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Floor shadow (fainter when ghostly)
  ctx.fillStyle = ghostly ? 'rgba(56, 189, 248, 0.25)' : 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 11, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chestnut hair back
  ctx.fillStyle = '#3b2422';
  ctx.beginPath();
  ctx.moveTo(-10, -21 + floatBob);
  ctx.lineTo(10, -21 + floatBob);
  ctx.lineTo(11, 1 + floatBob);
  ctx.lineTo(-11, 1 + floatBob);
  ctx.closePath();
  ctx.fill();

  if (!ghostly) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-4, 5, 3, 5);
    ctx.fillRect(1, 5, 3, 5);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-4.5, 9.5, 4, 2.5);
    ctx.fillRect(0.5, 9.5, 4, 2.5);
  }

  // Navy sailor uniform & pleated skirt (12-year-old petite student silhouette)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-6, -1 + floatBob);
  ctx.lineTo(6, -1 + floatBob);
  ctx.lineTo(9.5, 6 + floatBob);
  ctx.lineTo(-9.5, 6 + floatBob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-7, -11 + floatBob, 14, 10);

  // Pale lavender chest ribbon
  ctx.fillStyle = '#c4b5fd';
  ctx.fillRect(-3.5, -9 + floatBob, 7, 3);

  // Face
  ctx.fillStyle = ghostly ? '#e0f2fe' : '#f5d6bc';
  ctx.beginPath();
  ctx.arc(0, -19 + floatBob, 8, 0, Math.PI * 2);
  ctx.fill();

  // Front hair bangs
  ctx.fillStyle = '#4a2e2a';
  ctx.beginPath();
  ctx.arc(0, -20 + floatBob, 8.8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8.8, -20 + floatBob, 3, 15);
  ctx.fillRect(5.8, -20 + floatBob, 3, 15);

  // Gentle cyan-blue spectral eyes
  ctx.fillStyle = ghostly ? '#38bdf8' : '#312e81';
  ctx.fillRect(-3.8, -19 + floatBob, 2.3, 2.8);
  ctx.fillRect(1.5, -19 + floatBob, 2.3, 2.8);

  ctx.restore();
}

function drawGuardianGhostSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number
) {
  const hover = Math.sin(timeSec * 4.5) * 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.86 + 0.1 * Math.sin(timeSec * 6);

  // Spectral mist aura
  const auraR = 32 + Math.sin(timeSec * 5) * 4;
  const grad = ctx.createRadialGradient(0, -14 + hover, 4, 0, -14 + hover, auraR);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
  grad.addColorStop(0.55, 'rgba(14, 116, 144, 0.20)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -14 + hover, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Floating ghostly shroud with tattered bottom
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(-14, 12 + hover * 0.5);
  ctx.lineTo(-11, -20 + hover);
  ctx.quadraticCurveTo(0, -34 + hover, 11, -20 + hover);
  ctx.lineTo(14, 12 + hover * 0.5);
  ctx.lineTo(7, 6 + hover * 0.5);
  ctx.lineTo(0, 14 + hover * 0.5);
  ctx.lineTo(-7, 6 + hover * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Outstretched spectral arms blocking the passage
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -10 + hover);
  ctx.lineTo(-22, -4 + hover * 0.8);
  ctx.moveTo(10, -10 + hover);
  ctx.lineTo(22, -4 + hover * 0.8);
  ctx.stroke();

  // Hollow face & glowing red-cyan eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(0, -23 + hover, 7.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(-3.2, -24 + hover, 2.3, 0, Math.PI * 2);
  ctx.arc(3.2, -24 + hover, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(-3.2, -24 + hover, 1.1, 0, Math.PI * 2);
  ctx.arc(3.2, -24 + hover, 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFirstVictimGhostSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number
) {
  const hover = Math.sin(timeSec * 3.8) * 3.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.88 + 0.08 * Math.sin(timeSec * 5.2);

  // Subtle amber-slate spectral aura
  const auraR = 28 + Math.sin(timeSec * 4.5) * 3;
  const grad = ctx.createRadialGradient(0, -12 + hover, 3, 0, -12 + hover, auraR);
  grad.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
  grad.addColorStop(0.6, 'rgba(71, 85, 105, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, -12 + hover, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Translucent 1984 student uniform silhouette fading at bottom
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(-12, 12 + hover * 0.45);
  ctx.lineTo(-10, -14 + hover);
  ctx.lineTo(10, -14 + hover);
  ctx.lineTo(12, 12 + hover * 0.45);
  ctx.lineTo(5, 7 + hover * 0.45);
  ctx.lineTo(0, 14 + hover * 0.45);
  ctx.lineTo(-5, 7 + hover * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Pale collar
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(-4, -13 + hover);
  ctx.lineTo(0, -5 + hover);
  ctx.lineTo(4, -13 + hover);
  ctx.closePath();
  ctx.fill();

  // Ghostly head & hair
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.ellipse(0, -23 + hover, 7.8, 9.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, -25 + hover, 8.2, Math.PI, Math.PI * 2);
  ctx.fill();

  // Hollow golden-amber eyes
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.arc(-3, -23 + hover, 2.2, 0, Math.PI * 2);
  ctx.arc(3, -23 + hover, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(-3, -23 + hover, 1.1, 0, Math.PI * 2);
  ctx.arc(3, -23 + hover, 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSebastianSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  timeSec: number,
  invisible = false
) {
  const bob = moving ? Math.sin(timeSec * 14) * 2.5 : 0;
  const step = moving ? Math.sin(timeSec * 14) * 4.5 : 0;
  const facingBack = Math.sin(angle) < -0.5;

  ctx.save();
  if (invisible) {
    ctx.globalAlpha = 0.36;
  }
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 1985 Academy Trousers & Shoes
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-6.5, 3 + step * 0.4, 5.5, 10);
  ctx.fillRect(1, 3 - step * 0.4, 5.5, 10);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-7, 11 + step * 0.4, 6, 3);
  ctx.fillRect(1, 11 - step * 0.4, 6, 3);

  // Tailored 1985 school blazer
  ctx.fillStyle = '#334155';
  ctx.fillRect(-10, -13 + bob, 20, 18);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.strokeRect(-10, -13 + bob, 20, 18);

  if (!facingBack) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-4.5, -13 + bob);
    ctx.lineTo(4.5, -13 + bob);
    ctx.lineTo(0, -4 + bob);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.fillRect(-1.5, -11 + bob, 3, 11);
  }

  // Head
  ctx.fillStyle = '#f5d6bc';
  ctx.beginPath();
  ctx.arc(0, -21 + bob, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Tousled golden-blonde hair
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(0, -23 + bob, 10.6, Math.PI, Math.PI * 2);
  ctx.fill();
  if (facingBack) {
    ctx.fillRect(-9.8, -24 + bob, 19.6, 11);
  } else {
    ctx.fillRect(-9.8, -26 + bob, 19.6, 5.5);
    ctx.beginPath();
    ctx.moveTo(-6, -22 + bob);
    ctx.lineTo(-2, -16.5 + bob);
    ctx.lineTo(2, -20.5 + bob);
    ctx.lineTo(6, -17.5 + bob);
    ctx.lineTo(8.5, -24 + bob);
    ctx.closePath();
    ctx.fill();
  }

  // Vivid blue eyes
  const lookX = Math.cos(angle) * 2.4;
  const lookY = Math.sin(angle) * 1.4;
  if (!facingBack) {
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(-4 + lookX, -20.5 + bob + lookY, 2.4, 3.2);
    ctx.fillRect(2 + lookX, -20.5 + bob + lookY, 2.4, 3.2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3.6 + lookX, -20.3 + bob + lookY, 1, 1);
    ctx.fillRect(2.4 + lookX, -20.3 + bob + lookY, 1, 1);
  }

  // Vintage 1985 heavy flashlight
  const fx = Math.cos(angle) * 12;
  const fy = Math.sin(angle) * 10 - 2 + bob;
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(fx, fy, 3.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawJanitorSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number
) {
  const sway = Math.sin(timeSec * 3.1) * 1.4;
  ctx.save();
  ctx.translate(x + sway, y);

  // Dark menacing shadow pool
  ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 17, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Heavy janitor work boots & overalls
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-7, 6, 5.5, 9);
  ctx.fillRect(1.5, 6, 5.5, 9);

  // Tall broad janitor coat/overalls
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-11, -16, 22, 24);
  ctx.strokeStyle = '#3f3f46';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-11, -16, 22, 24);

  // Utility belt & hanging rusted ring of keys
  ctx.fillStyle = '#52525b';
  ctx.fillRect(-11, -1, 22, 3);
  ctx.fillStyle = '#d4d4d8';
  ctx.beginPath();
  ctx.arc(7, 4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Shadowed gaunt head & peaked janitor cap
  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.ellipse(0, -24, 9.2, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#09090b';
  ctx.fillRect(-11, -33, 22, 7);
  ctx.fillRect(-8, -37, 16, 5);

  ctx.restore();
}

function drawMateusSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  timeSec: number,
  invisible = false
) {
  const bob = moving ? Math.sin(timeSec * 14) * 2.5 : 0;
  const step = moving ? Math.sin(timeSec * 14) * 4.5 : 0;
  const facingBack = Math.sin(angle) < -0.5;

  ctx.save();
  if (invisible) {
    ctx.globalAlpha = 0.36;
  }
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 1984 Academy Charcoal Trousers & Boots
  ctx.fillStyle = '#18181b';
  ctx.fillRect(-6.5, 3 + step * 0.4, 5.5, 10);
  ctx.fillRect(1, 3 - step * 0.4, 5.5, 10);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-7, 11 + step * 0.4, 6, 3);
  ctx.fillRect(1, 11 - step * 0.4, 6, 3);

  // Classic 1984 Dark Burgundy/Charcoal Blazer
  ctx.fillStyle = '#272026';
  ctx.fillRect(-10, -13 + bob, 20, 18);
  ctx.strokeStyle = '#524650';
  ctx.lineWidth = 1;
  ctx.strokeRect(-10, -13 + bob, 20, 18);

  if (!facingBack) {
    ctx.fillStyle = '#f3eee8';
    ctx.beginPath();
    ctx.moveTo(-4.5, -13 + bob);
    ctx.lineTo(4.5, -13 + bob);
    ctx.lineTo(0, -4 + bob);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-1.5, -11 + bob, 3, 11);
  }

  // Head
  ctx.fillStyle = '#eecab0';
  ctx.beginPath();
  ctx.arc(0, -21 + bob, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Dark chestnut-black 1984 hair
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(0, -23 + bob, 10.6, Math.PI, Math.PI * 2);
  ctx.fill();
  if (facingBack) {
    ctx.fillRect(-9.8, -24 + bob, 19.6, 11);
  } else {
    ctx.fillRect(-9.8, -26 + bob, 19.6, 5.5);
    ctx.beginPath();
    ctx.moveTo(-7, -22 + bob);
    ctx.lineTo(-2, -17 + bob);
    ctx.lineTo(3, -20.5 + bob);
    ctx.lineTo(8, -24 + bob);
    ctx.closePath();
    ctx.fill();
  }

  const lookX = Math.cos(angle) * 2.4;
  const lookY = Math.sin(angle) * 1.4;
  if (!facingBack) {
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-4 + lookX, -20.5 + bob + lookY, 2.4, 3.2);
    ctx.fillRect(2 + lookX, -20.5 + bob + lookY, 2.4, 3.2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3.6 + lookX, -20.3 + bob + lookY, 1, 1);
    ctx.fillRect(2.4 + lookX, -20.3 + bob + lookY, 1, 1);
  }

  // Heavy 1984 brass-rimmed flashlight
  const fx = Math.cos(angle) * 12;
  const fy = Math.sin(angle) * 10 - 2 + bob;
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(fx, fy, 3.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawNightGuardSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number
) {
  const breathe = Math.sin(timeSec * 2.6) * 1.1;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Heavy boots & uniform trousers
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-7, 4, 6, 9);
  ctx.fillRect(1, 4, 6, 9);

  // Night watchman jacket with silver badge
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-11, -15 + breathe, 22, 20);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-11, -15 + breathe, 22, 20);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-8, -11 + breathe, 4, 4);

  // Intact human face (still alive before the ritual!)
  ctx.fillStyle = '#e7c3a8';
  ctx.beginPath();
  ctx.arc(0, -23 + breathe, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Warm honest eyes & short graying beard/mustache
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4, -24 + breathe, 2.2, 2.5);
  ctx.fillRect(1.8, -24 + breathe, 2.2, 2.5);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-4.5, -18.5 + breathe, 9, 2.2);

  // Watchman peaked cap
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-10.5, -32 + breathe, 21, 5.5);
  ctx.fillRect(-7.5, -36 + breathe, 15, 4.5);

  // Warm brass flashlight glow in hand
  ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
  ctx.beginPath();
  ctx.arc(13, -3 + breathe, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(13, -3 + breathe, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMotherSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number
) {
  const breathe = Math.sin(timeSec * 2.4) * 1.1;
  const wave = Math.sin(timeSec * 5.2) * 2.2;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm casual slacks & morning shoes
  ctx.fillStyle = '#334155';
  ctx.fillRect(-6, 4, 5, 9);
  ctx.fillRect(1, 4, 5, 9);

  // Warm coral/rose cardigan over cream blouse
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.roundRect(-10, -14 + breathe, 20, 19, 4);
  ctx.fill();
  ctx.fillStyle = '#fff1f2';
  ctx.fillRect(-3, -13 + breathe, 6, 17);

  // Waving hand toward protagonist & car
  ctx.fillStyle = '#f3ceb4';
  ctx.beginPath();
  ctx.arc(13, -12 + breathe + wave, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Head & warm chestnut hair
  ctx.fillStyle = '#f3ceb4';
  ctx.beginPath();
  ctx.arc(0, -22 + breathe, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5c3a21';
  ctx.beginPath();
  ctx.arc(0, -24 + breathe, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-10, -24 + breathe, 4, 12);
  ctx.fillRect(6, -24 + breathe, 4, 12);

  // Kind eyes & smile
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-3.8, -22 + breathe, 2, 2.4);
  ctx.fillRect(1.8, -22 + breathe, 2, 2.4);
  ctx.strokeStyle = '#9f1239';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -18.5 + breathe, 2.5, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.restore();
}

function drawSikoSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  timeSec: number,
  invisible = false
) {
  const bob = moving ? Math.sin(timeSec * 14) * 2.5 : 0;
  const step = moving ? Math.sin(timeSec * 14) * 4.5 : 0;
  const facingBack = Math.sin(angle) < -0.5;

  ctx.save();
  if (invisible) ctx.globalAlpha = 0.36;
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-6.5, 3 + step * 0.4, 5.5, 10);
  ctx.fillRect(1, 3 - step * 0.4, 5.5, 10);
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-7, 11 + step * 0.4, 6, 3);
  ctx.fillRect(1, 11 - step * 0.4, 6, 3);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-10, -13 + bob, 20, 18);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1;
  ctx.strokeRect(-10, -13 + bob, 20, 18);

  if (!facingBack) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-4, -13 + bob);
    ctx.lineTo(4, -13 + bob);
    ctx.lineTo(0, -5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-1.5, -11 + bob, 3, 10);
  }

  ctx.fillStyle = '#f3d2b8';
  ctx.beginPath();
  ctx.arc(0, -21 + bob, 9.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.arc(0, -23 + bob, 10.5, Math.PI, Math.PI * 2);
  ctx.fill();

  // Siko's artist beret
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(0, -29 + bob, 11.5, 4.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 1;
  ctx.stroke();

  if (!facingBack) {
    const lx = Math.cos(angle) * 2.2;
    const ly = Math.sin(angle) * 1.2;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4 + lx, -20.5 + bob + ly, 2.3, 3);
    ctx.fillRect(1.8 + lx, -20.5 + bob + ly, 2.3, 3);
  }

  ctx.restore();
}

function drawMilitaSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number
) {
  const bob = Math.sin(timeSec * 3.1) * 1.2;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3f2720';
  ctx.fillRect(-10, -20 + bob, 20, 22);

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-6, -1 + bob);
  ctx.lineTo(6, -1 + bob);
  ctx.lineTo(10, 6 + bob);
  ctx.lineTo(-10, 6 + bob);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-7, -11 + bob, 14, 10);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(-3.5, -9 + bob, 7, 3);

  ctx.fillStyle = '#f6d8c0';
  ctx.beginPath();
  ctx.arc(0, -20 + bob, 8.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2b1914';
  ctx.beginPath();
  ctx.arc(0, -22 + bob, 9.5, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-3.8, -20 + bob, 2, 2.4);
  ctx.fillRect(1.8, -20 + bob, 2, 2.4);

  ctx.restore();
}

function drawPossessedJanitorSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  isNightmare = false,
  isIllusion = false
) {
  const stride = Math.sin(timeSec * (chasing ? 12 : 5.5)) * 2.5;
  ctx.save();
  ctx.translate(x, y);
  if (isIllusion) ctx.globalAlpha = 0.65;

  // Spectral aura
  ctx.fillStyle = chasing ? 'rgba(220, 38, 38, 0.42)' : 'rgba(56, 189, 248, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Heavy boots & coveralls
  ctx.fillStyle = '#09090b';
  ctx.fillRect(-7, 5 + stride * 0.4, 5.5, 9);
  ctx.fillRect(1.5, 5 - stride * 0.4, 5.5, 9);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-11, -16, 22, 23);
  ctx.strokeStyle = chasing ? '#ef4444' : '#38bdf8';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-11, -16, 22, 23);

  // Jangling rusted keyring + flashlight cone
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(8, 3 + stride * 0.3, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(-11, -2, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Head & peaked cap with glowing red eyes
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(0, -24, 9.5, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#09090b';
  ctx.fillRect(-11, -33, 22, 7);
  ctx.fillRect(-8, -37, 16, 5);

  ctx.fillStyle = isNightmare || chasing ? '#ef4444' : '#f87171';
  ctx.beginPath();
  ctx.arc(-3.5, -24, 2.2, 0, Math.PI * 2);
  ctx.arc(3.5, -24, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
