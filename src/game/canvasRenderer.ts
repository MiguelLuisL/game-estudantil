import { Difficulty, RoomDefinition } from '../types/game';
import { getCameraZoom } from '../utils/deviceLayout';
import {
  drawRealisticDoor,
  drawRealisticFloor,
  drawRealisticProp,
  drawRealisticWalls,
  isTileInCutout,
} from './pixelEnvironment';
import {
  drawBlondeGhostSprite,
  drawCollapsedStudentSprite,
  drawFirstVictimGhostSprite,
  drawGuardianGhostSprite,
  drawJanitorSprite,
  drawLucySprite,
  drawMateusSprite,
  drawMilitaSprite,
  drawMotherSprite,
  drawNightGuardSprite,
  drawPossessedJanitorSprite,
  drawRedGirlSprite,
  drawSebastianSprite,
  drawSikoSprite,
  drawStalkerSprite,
  drawStudentSprite,
  drawYumoFallenSprite,
  drawYumoSprite,
} from './pixelSprites';
import { drawBloomEyes, INK, outlinedBox, pxRect } from './pixelUtils';
import type { RenderState } from './renderTypes';
import { TILE_SIZE } from './worldData';

export type { RenderState };

let lightCanvas: HTMLCanvasElement | null = null;
let lightCtx: CanvasRenderingContext2D | null = null;

function getLightLayer(w: number, h: number, dpr: number): CanvasRenderingContext2D | null {
  const iw = Math.max(1, Math.round(w * dpr));
  const ih = Math.max(1, Math.round(h * dpr));
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCtx = lightCanvas.getContext('2d');
  }
  if (lightCanvas.width !== iw || lightCanvas.height !== ih) {
    lightCanvas.width = iw;
    lightCanvas.height = ih;
  }
  if (lightCtx) {
    lightCtx.imageSmoothingEnabled = true;
    lightCtx.imageSmoothingQuality = 'high';
  }
  return lightCtx;
}

function renderActivePlayerSprite(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  timeSec: number
) {
  if (state.isHiding) return;
  if (state.playerCollapsed) {
    drawCollapsedStudentSprite(ctx, state.playerX, state.playerY, state.playerGender, timeSec, {
      isSebastian: state.isSebastian,
      isMateus1984: state.isMateus1984,
      isSiko: state.isSiko,
    });
    return;
  }
  if (state.isSiko) {
    drawSikoSprite(
      ctx,
      state.playerX,
      state.playerY,
      state.playerAngle,
      state.playerMoving,
      timeSec,
      state.cheatInvisible
    );
  } else if (state.isSebastian) {
    drawSebastianSprite(
      ctx,
      state.playerX,
      state.playerY,
      state.playerAngle,
      state.playerMoving,
      timeSec,
      state.cheatInvisible
    );
  } else if (state.isMateus1984) {
    drawMateusSprite(
      ctx,
      state.playerX,
      state.playerY,
      state.playerAngle,
      state.playerMoving,
      timeSec,
      state.cheatInvisible
    );
  } else {
    drawStudentSprite(
      ctx,
      state.playerX,
      state.playerY,
      state.playerAngle,
      state.playerMoving,
      state.playerGender,
      timeSec,
      state.cheatInvisible
    );
  }
}

function renderActiveStalkerSprite(
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  isNightmare: boolean,
  isIllusion: boolean
) {
  if (state.stalkerVariant === 'red_girl') {
    drawRedGirlSprite(
      ctx,
      x,
      y,
      chasing,
      timeSec,
      isNightmare,
      isIllusion,
      isIllusion ? 0 : state.stalkerStunnedTimer ?? 0
    );
  } else if (state.stalkerVariant === 'blonde_ghost') {
    drawBlondeGhostSprite(
      ctx,
      x,
      y,
      chasing,
      timeSec,
      isNightmare,
      isIllusion,
      isIllusion ? 0 : state.stalkerStunnedTimer ?? 0
    );
  } else if (state.stalkerVariant === 'wl_janitor') {
    drawPossessedJanitorSprite(ctx, x, y, chasing, timeSec, isNightmare, isIllusion);
  } else {
    drawStalkerSprite(ctx, x, y, chasing, timeSec, isNightmare, isIllusion);
  }
}

export function renderGameCanvas(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  state: RenderState
) {
  const { room, timeSec, difficulty, sanity } = state;
  const isNightmare = difficulty === 'nightmare';

  const dpr = Math.max(1, Math.min(2, ctx.getTransform().a || 1));

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#040406';
  ctx.fillRect(0, 0, viewW, viewH);

  // Closer 2.5D horror camera zoom + smooth lerped camera position
  const zoom = getCameraZoom(viewW, viewH);
  const effW = viewW / zoom;
  const effH = viewH / zoom;

  const mapW = room.width * TILE_SIZE;
  const mapH = room.height * TILE_SIZE;

  let camX: number;
  let camY: number;
  if (state.camX !== undefined && state.camY !== undefined) {
    camX = state.camX;
    camY = state.camY;
  } else {
    camX = state.playerX - effW / 2;
    camY = state.playerY - effH / 2;
    camX = mapW > effW ? Math.max(0, Math.min(mapW - effW, camX)) : (mapW - effW) / 2;
    camY = mapH > effH ? Math.max(0, Math.min(mapH - effH, camY)) : (mapH - effH) / 2;
  }

  camX += state.shakeX;
  camY += state.shakeY;

  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  const isLakeSchool = room.id.startsWith('ls_') || room.id.startsWith('secret_ls_');
  const isMorningHome = room.id.startsWith('es5_home_');
  const lsCurseActive = isLakeSchool && !state.unlockedFlags.has('ls_curse_broken');

  // 1. Sub-grid school tiles / wood planks / riveted metal / stone floors
  drawRealisticFloor(ctx, room, state.unlockedFlags.has('ls_curse_broken'));

  // 2. 2.5D double-beveled perimeter walls, frosted corridor windows, wall graffiti, & emergency sconces
  drawRealisticWalls(ctx, room, timeSec, lsCurseActive);

  // 2b. Lake Street curse corruption decals
  if (lsCurseActive) {
    drawLakeStreetCurseDecals(ctx, room, timeSec, difficulty);
  }

  // 3. Detailed 2.5D School Doors & emergency bulkhead lamps
  for (const door of room.doors) {
    if (door.secretFlag && !state.unlockedFlags.has(door.secretFlag)) {
      continue;
    }
    drawRealisticDoor(ctx, door, room, state);
  }

  // 4. Non-solid floor props
  for (const prop of room.props) {
    if (!prop.solid) {
      drawRealisticProp(ctx, prop, state);
    }
  }

  // 4b. Nightmare DLC crimson mirror-shard snare traps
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

  // 5. Solid props & actors Y-sorted for 2.5D depth
  const solidProps = room.props
    .filter((p) => p.solid)
    .sort((a, b) => a.y + a.h - (b.y + b.h));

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

    if (
      !firstVictimGhostDrawn &&
      state.firstVictimGhostPos &&
      state.firstVictimGhostPos.y <= propBottom
    ) {
      if (state.firstVictimGhostPresent) {
        drawFirstVictimGhostSprite(
          ctx,
          state.firstVictimGhostPos.x,
          state.firstVictimGhostPos.y,
          timeSec
        );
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
      renderActivePlayerSprite(ctx, state, timeSec);
      playerDrawn = true;
    }

    if (!stalkerDrawn && state.stalkerY <= propBottom) {
      if (state.stalkerActive) {
        renderActiveStalkerSprite(
          ctx,
          state,
          state.stalkerX,
          state.stalkerY,
          state.stalkerChasing,
          timeSec,
          isNightmare,
          false
        );
      }
      stalkerDrawn = true;
    }

    drawRealisticProp(ctx, prop, state);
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
    drawFirstVictimGhostSprite(
      ctx,
      state.firstVictimGhostPos.x,
      state.firstVictimGhostPos.y,
      timeSec
    );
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
  if (!playerDrawn) {
    renderActivePlayerSprite(ctx, state, timeSec);
  }
  if (!stalkerDrawn && state.stalkerActive) {
    renderActiveStalkerSprite(
      ctx,
      state,
      state.stalkerX,
      state.stalkerY,
      state.stalkerChasing,
      timeSec,
      isNightmare,
      false
    );
  }

  if (
    state.illusionActive &&
    state.illusionStalkerX !== undefined &&
    state.illusionStalkerY !== undefined
  ) {
    renderActiveStalkerSprite(
      ctx,
      state,
      state.illusionStalkerX,
      state.illusionStalkerY,
      true,
      timeSec,
      true,
      true
    );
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

  // Volumetric Moonlight / Sunlit / Venetian-Blinds window beams on floor
  for (const prop of room.props) {
    if (prop.type === 'window_moon' || prop.type === 'sunlit_window' || prop.type === 'window_blinds') {
      const wx = prop.x * TILE_SIZE;
      const wy = (prop.y + 1) * TILE_SIZE;
      const grad = ctx.createLinearGradient(wx, wy, wx + 20, wy + TILE_SIZE * 2.8);
      if (prop.type === 'sunlit_window') {
        grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
        grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      } else {
        grad.addColorStop(0, prop.type === 'window_blinds' ? 'rgba(148, 197, 245, 0.17)' : 'rgba(125, 211, 252, 0.19)');
        grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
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

  // 6. Deep Indie-Horror Darkness Mask + Circular Waking Light Pool + Bulkhead Door Glow + Dynamic Flashlight Cone
  const lCtx = getLightLayer(viewW, viewH, dpr);
  const stormWave =
    Math.sin(timeSec * 0.41) * Math.sin(timeSec * 3.7) * Math.cos(timeSec * 11.3);
  const lightningFlash =
    !room.isSafeRoom && !isMorningHome && stormWave > 0.93 ? (stormWave - 0.93) * 10 : 0;

  let coneAimAngle = state.playerAngle;
  let coneLenWorld = 0;
  let coneHalfSpread = 0.41;
  let coneBeamStrength = 0;

  if (isMorningHome) {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.06)';
    ctx.fillRect(0, 0, viewW, viewH);
  } else if (lCtx && !state.cheatNightVision) {
    const floorDarkBoost = (room.floor ?? 1) >= 4 ? 0.04 : 0;
    const lakeCurseDarkBoost = lsCurseActive ? (room.isSafeRoom ? 0.02 : 0.075) : 0;
    const lakeRestoredBrighten = isLakeSchool && !lsCurseActive ? -0.38 : 0;
    const difficultyDarkBoost =
      difficulty === 'nightmare'
        ? 0.14
        : difficulty === 'hard'
          ? 0.09
          : difficulty === 'easy'
            ? -0.1
            : 0.05;
    const collapsedDarkBoost = state.playerCollapsed ? 0.08 : 0;
    const darknessAlpha = Math.max(
      isLakeSchool && !lsCurseActive ? 0.22 : 0.62,
      Math.min(
        0.96,
        room.ambientDarkness +
          difficultyDarkBoost +
          floorDarkBoost +
          lakeCurseDarkBoost +
          lakeRestoredBrighten +
          collapsedDarkBoost -
          lightningFlash * 0.32
      )
    );

    lCtx.setTransform(1, 0, 0, 1, 0, 0);
    lCtx.globalCompositeOperation = 'source-over';
    lCtx.clearRect(0, 0, lightCanvas!.width, lightCanvas!.height);
    lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lCtx.fillStyle = isNightmare
      ? `rgba(4, 3, 4, ${darknessAlpha})`
      : lsCurseActive
        ? `rgba(5, 7, 11, ${darknessAlpha})`
        : `rgba(5, 4, 5, ${darknessAlpha})`;
    lCtx.fillRect(0, 0, viewW, viewH);

    lCtx.globalCompositeOperation = 'destination-out';

    // Room ambient light sources
    for (const light of room.lights) {
      const lx = (light.x * TILE_SIZE - camX) * zoom;
      const ly = (light.y * TILE_SIZE - camY) * zoom;
      let flickerMul = 1;
      if (light.flicker || (lsCurseActive && !room.isSafeRoom)) {
        const wave = Math.sin(timeSec * 9.3 + light.x) * Math.sin(timeSec * 23.7);
        const tubeBuzz = Math.sin(timeSec * 37.5 + light.y * 2.1);
        if (lsCurseActive && !room.isSafeRoom && tubeBuzz > 0.84 && wave > 0.35) {
          flickerMul = 0.22;
        } else if (light.flicker) {
          flickerMul = isNightmare
            ? wave > 0.65
              ? 0.35
              : 0.85 + wave * 0.1
            : wave > 0.85
              ? 0.72
              : 0.9 + wave * 0.08;
        }
      }
      const r = light.radius * flickerMul * (isNightmare ? 0.72 : 0.94) * zoom;
      const grad = lCtx.createRadialGradient(lx, ly, r * 0.08, lx, ly, r);
      grad.addColorStop(0, 'rgba(0,0,0,0.9)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.44)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lCtx.fillStyle = grad;
      lCtx.beginPath();
      lCtx.arc(lx, ly, r, 0, Math.PI * 2);
      lCtx.fill();
    }

    // Warm bulkhead light cutouts over top-wall recessed doors (reference image 2 signature)
    for (const door of room.doors) {
      if (door.secretFlag && !state.unlockedFlags.has(door.secretFlag)) continue;
      if (door.y > 1) continue;
      const dx = ((door.x + door.w * 0.5) * TILE_SIZE - camX) * zoom;
      const dy = (door.y * TILE_SIZE + 8 - camY) * zoom;
      const doorFlicker = lsCurseActive && Math.sin(timeSec * 19 + door.x) > 0.86 ? 0.52 : 1;
      const dr = (isNightmare ? 56 : 74) * doorFlicker * zoom;
      const dGrad = lCtx.createRadialGradient(dx, dy, 4 * zoom, dx, dy, dr);
      dGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
      dGrad.addColorStop(0.45, 'rgba(0,0,0,0.42)');
      dGrad.addColorStop(1, 'rgba(0,0,0,0)');
      lCtx.fillStyle = dGrad;
      lCtx.beginPath();
      lCtx.arc(dx, dy, dr, 0, Math.PI * 2);
      lCtx.fill();
    }

    // Practical props cutouts (lamps, vending machines, computers, servers, scoreboard, cafeteria serving line)
    for (const prop of room.props) {
      let rad = 0;
      if (prop.type === 'nightstand_lamp') rad = 115;
      else if (prop.type === 'vending_machine' || prop.type === 'serving_counter') rad = 110;
      else if (prop.type === 'computer_desk') rad = 92;
      else if (prop.type === 'server_rack' || prop.type === 'server_rack_secret') rad = 82;
      else if (prop.type === 'gym_scoreboard') rad = 135;
      else if (prop.type === 'copier_machine' || prop.type === 'coded_locker') rad = 64;
      else if (prop.type === 'flickering_exit_sign') rad = 82;
      else if (prop.type === 'talisman_ward_door') rad = 64;

      if (rad > 0) {
        const px = ((prop.x + prop.w * 0.5) * TILE_SIZE - camX) * zoom;
        const py = ((prop.y + prop.h * 0.5) * TILE_SIZE - camY) * zoom;
        const rScaled = rad * zoom;
        const pGrad = lCtx.createRadialGradient(px, py, 6, px, py, rScaled);
        pGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
        pGrad.addColorStop(0.55, 'rgba(0,0,0,0.4)');
        pGrad.addColorStop(1, 'rgba(0,0,0,0)');
        lCtx.fillStyle = pGrad;
        lCtx.beginPath();
        lCtx.arc(px, py, rScaled, 0, Math.PI * 2);
        lCtx.fill();
      }
    }

    // Subtle candlelight pools along upper wall sconces
    if (!room.id.includes('courtyard') && !room.id.includes('exterior')) {
      for (let sx = 2; sx < room.width - 2; sx++) {
        if (sx % 7 !== 4) continue;
        if (isTileInCutout(room, sx, 1)) continue;
        const blocked =
          room.doors.some((d) => d.y <= 1 && sx >= d.x && sx < d.x + d.w) ||
          room.props.some((p) => p.y <= 1 && sx >= Math.floor(p.x) && sx < Math.ceil(p.x + p.w));
        if (blocked) continue;
        const swx = ((sx + 0.5) * TILE_SIZE - camX) * zoom;
        const swy = (TILE_SIZE * 0.85 - camY) * zoom;
        const sconceFlic = 0.92 + 0.08 * Math.sin(timeSec * 8.4 + sx * 1.9);
        const sr = (isNightmare ? 42 : 58) * sconceFlic * zoom;
        const sGrad = lCtx.createRadialGradient(swx, swy, 2, swx, swy, sr);
        sGrad.addColorStop(0, lsCurseActive ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.48)');
        sGrad.addColorStop(1, 'rgba(0,0,0,0)');
        lCtx.fillStyle = sGrad;
        lCtx.beginPath();
        lCtx.arc(swx, swy, sr, 0, Math.PI * 2);
        lCtx.fill();
      }
    }

    const pScreenX = (state.playerX - camX) * zoom;
    const pScreenY = (state.playerY - camY) * zoom;

    const auraRadius =
      (state.cheatOmniFlashlight
        ? 360
        : state.isHiding
          ? 42
          : state.playerCollapsed
            ? 106
            : state.hasTacticalFlashlight
              ? 110
              : isNightmare
                ? 54
                : 78) * zoom;
    const auraGrad = lCtx.createRadialGradient(pScreenX, pScreenY, 8, pScreenX, pScreenY, auraRadius);
    auraGrad.addColorStop(0, 'rgba(0,0,0,0.96)');
    auraGrad.addColorStop(0.58, 'rgba(0,0,0,0.56)');
    auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
    lCtx.fillStyle = auraGrad;
    lCtx.beginPath();
    lCtx.arc(pScreenX, pScreenY, auraRadius, 0, Math.PI * 2);
    lCtx.fill();

    if (!state.isHiding && !state.cheatOmniFlashlight && !state.playerCollapsed) {
      let beamStrength = 0.96;
      if (isNightmare || sanity < 45) {
        const sputter = Math.sin(timeSec * 31) * Math.cos(timeSec * 17.3);
        if (sputter > 0.78) beamStrength = 0.28;
      }
      const sanitySway = sanity < 50 ? Math.sin(timeSec * 6.5) * 0.07 : 0;
      coneAimAngle = state.playerAngle + sanitySway;

      coneLenWorld =
        state.hasTacticalFlashlight
          ? 380
          : difficulty === 'easy'
            ? 330
            : isNightmare
              ? 240
              : 280;
      const coneLen = coneLenWorld * zoom;
      coneHalfSpread = state.hasTacticalFlashlight ? 0.54 : isNightmare ? 0.32 : 0.41;
      coneBeamStrength = beamStrength;

      const beamGrad = lCtx.createRadialGradient(pScreenX, pScreenY, 12, pScreenX, pScreenY, coneLen);
      beamGrad.addColorStop(0, `rgba(0,0,0,${beamStrength})`);
      beamGrad.addColorStop(0.55, `rgba(0,0,0,${beamStrength * 0.7})`);
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');

      lCtx.fillStyle = beamGrad;
      lCtx.beginPath();
      lCtx.moveTo(pScreenX, pScreenY);
      lCtx.arc(pScreenX, pScreenY, coneLen, coneAimAngle - coneHalfSpread, coneAimAngle + coneHalfSpread);
      lCtx.closePath();
      lCtx.fill();
    }

    ctx.drawImage(lightCanvas!, 0, 0, viewW, viewH);
  }

  // 7. World-space Warm Lighting Washes (flashlight cone tint, emergency door lamps, sconces, ghostly eyes)
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  // Subtle warm tungsten light wash inside dynamic flashlight beam
  if (coneBeamStrength > 0.2 && coneLenWorld > 0 && !isMorningHome) {
    const fWash = ctx.createRadialGradient(
      state.playerX,
      state.playerY,
      10,
      state.playerX,
      state.playerY,
      coneLenWorld * 0.88
    );
    fWash.addColorStop(0, `rgba(254, 243, 199, ${0.12 * coneBeamStrength})`);
    fWash.addColorStop(0.6, `rgba(253, 230, 138, ${0.05 * coneBeamStrength})`);
    fWash.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fWash;
    ctx.beginPath();
    ctx.moveTo(state.playerX, state.playerY);
    ctx.arc(
      state.playerX,
      state.playerY,
      coneLenWorld * 0.88,
      coneAimAngle - coneHalfSpread,
      coneAimAngle + coneHalfSpread
    );
    ctx.closePath();
    ctx.fill();
  }

  ctx.globalAlpha = 0.74;
  for (const light of room.lights) {
    const grad = ctx.createRadialGradient(
      light.x * TILE_SIZE,
      light.y * TILE_SIZE,
      4,
      light.x * TILE_SIZE,
      light.y * TILE_SIZE,
      light.radius * 0.72
    );
    grad.addColorStop(0, light.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(light.x * TILE_SIZE, light.y * TILE_SIZE, light.radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm emergency bulkhead light halo over top-wall doors
  if (!isMorningHome) {
    for (const door of room.doors) {
      if (door.secretFlag && !state.unlockedFlags.has(door.secretFlag)) continue;
      if (door.y > 1) continue;
      const dx = (door.x + door.w * 0.5) * TILE_SIZE;
      const dy = door.y * TILE_SIZE + 8;
      const doorFlicker = lsCurseActive && Math.sin(timeSec * 19 + door.x) > 0.86 ? 0.45 : 1;
      const dWash = ctx.createRadialGradient(dx, dy, 2, dx, dy, 60);
      dWash.addColorStop(0, `rgba(253, 224, 71, ${0.26 * doorFlicker})`);
      dWash.addColorStop(0.55, `rgba(245, 158, 11, ${0.1 * doorFlicker})`);
      dWash.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = dWash;
      ctx.beginPath();
      ctx.arc(dx, dy, 60, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Nightstand lamps, vending machines, monitors, servers, scoreboard & cafeteria warm glow
  for (const prop of room.props) {
    let gRad = 0;
    let glowColor = '';
    if (prop.type === 'nightstand_lamp') {
      gRad = 86;
      glowColor = 'rgba(251, 191, 36, 0.25)';
    } else if (prop.type === 'vending_machine') {
      gRad = 78;
      glowColor = 'rgba(125, 211, 252, 0.22)';
    } else if (prop.type === 'computer_desk') {
      gRad = 70;
      glowColor = 'rgba(34, 211, 238, 0.20)';
    } else if (prop.type === 'server_rack' || prop.type === 'server_rack_secret') {
      gRad = 62;
      glowColor = prop.type === 'server_rack_secret' ? 'rgba(248, 113, 113, 0.18)' : 'rgba(52, 211, 153, 0.18)';
    } else if (prop.type === 'gym_scoreboard' || prop.type === 'serving_counter') {
      gRad = 96;
      glowColor = 'rgba(251, 191, 36, 0.22)';
    } else if (prop.type === 'coded_locker') {
      gRad = 48;
      glowColor =
        prop.interactId && state.unlockedFlags.has(`${prop.interactId}_done`)
          ? 'rgba(52, 211, 153, 0.18)'
          : 'rgba(245, 158, 11, 0.18)';
    } else if (prop.type === 'flickering_exit_sign') {
      const flic = Math.sin(timeSec * 21 + prop.x * 5) > 0.84 ? 0.28 : 1;
      gRad = 74 * flic;
      glowColor = `rgba(34, 197, 94, ${0.26 * flic})`;
    } else if (prop.type === 'talisman_ward_door') {
      const tPulse = 0.85 + 0.15 * Math.sin(timeSec * 3.8 + prop.x);
      gRad = 64 * tPulse;
      glowColor = `rgba(239, 68, 68, ${0.22 * tPulse})`;
    }
    if (gRad > 0) {
      const gx = (prop.x + prop.w * 0.5) * TILE_SIZE;
      const gy = (prop.y + prop.h * 0.5) * TILE_SIZE;
      const gWash = ctx.createRadialGradient(gx, gy, 3, gx, gy, gRad);
      gWash.addColorStop(0, glowColor);
      gWash.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gWash;
      ctx.beginPath();
      ctx.arc(gx, gy, gRad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Candlelight wash on upper wall sconces
  if (!isMorningHome && !room.id.includes('courtyard') && !room.id.includes('exterior')) {
    ctx.globalAlpha = lsCurseActive ? 0.24 : 0.44;
    for (let sx = 2; sx < room.width - 2; sx++) {
      if (sx % 7 !== 4) continue;
      if (isTileInCutout(room, sx, 1)) continue;
      const blocked =
        room.doors.some((d) => d.y <= 1 && sx >= d.x && sx < d.x + d.w) ||
        room.props.some((p) => p.y <= 1 && sx >= Math.floor(p.x) && sx < Math.ceil(p.x + p.w));
      if (blocked) continue;
      const cxS = (sx + 0.5) * TILE_SIZE;
      const cyS = TILE_SIZE * 0.65;
      const radS = 54;
      const sWash = ctx.createRadialGradient(cxS, cyS, 2, cxS, cyS, radS);
      sWash.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
      sWash.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sWash;
      ctx.beginPath();
      ctx.arc(cxS, cyS, radS, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Spectral aura around Ghost Stalker when near
  if (
    state.stalkerActive &&
    (!state.stalkerVariant || state.stalkerVariant === 'faceless') &&
    state.stalkerDistance < 280
  ) {
    const auraAlpha = Math.max(0.14, 0.32 * (1 - state.stalkerDistance / 280));
    const gAura = ctx.createRadialGradient(
      state.stalkerX,
      state.stalkerY - 14,
      4,
      state.stalkerX,
      state.stalkerY - 14,
      36
    );
    gAura.addColorStop(
      0,
      state.stalkerChasing
        ? `rgba(220, 38, 38, ${auraAlpha})`
        : `rgba(186, 230, 253, ${auraAlpha})`
    );
    gAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gAura;
    ctx.beginPath();
    ctx.arc(state.stalkerX, state.stalkerY - 14, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pinpoint spectral eye glint when chasing closely
  if (state.stalkerActive && state.stalkerChasing && state.stalkerDistance < 250) {
    const alpha = Math.max(0.22, 1 - state.stalkerDistance / 250);
    const isBlonde = state.stalkerVariant === 'blonde_ghost';
    const eyeY =
      !state.stalkerVariant || state.stalkerVariant === 'faceless'
        ? state.stalkerY - 27
        : state.stalkerY - 25;
    const core = isBlonde ? '#fde68a' : '#dc2626';
    const glow = isBlonde
      ? `rgba(251, 191, 36, ${Math.min(0.48, alpha * 0.48)})`
      : `rgba(220, 38, 38, ${Math.min(0.55, alpha * 0.55)})`;
    drawBloomEyes(
      ctx,
      state.stalkerX - 3,
      eyeY,
      state.stalkerX + 3,
      eyeY,
      core,
      glow,
      1.1,
      5
    );
  }

  if (
    state.illusionActive &&
    state.illusionStalkerX !== undefined &&
    state.illusionStalkerY !== undefined
  ) {
    const shimmer = 0.35 + 0.3 * Math.sin(timeSec * 14);
    drawBloomEyes(
      ctx,
      state.illusionStalkerX - 4,
      state.illusionStalkerY - 22,
      state.illusionStalkerX + 4,
      state.illusionStalkerY - 22,
      '#fca5a5',
      `rgba(185, 28, 28, ${shimmer})`,
      1.3,
      6
    );
  }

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

  // 7b. Fleeting peripheral phantom apparition (2D horror psychological manifestations)
  const apparitionCycle = (timeSec * 0.055) % 1.0;
  if (apparitionCycle > 0.88 && !room.isSafeRoom && !isMorningHome) {
    const appProg = (apparitionCycle - 0.88) / 0.12; // 0..1
    const appAlpha = Math.sin(appProg * Math.PI) * (state.sanity < 50 ? 0.42 : 0.26);
    if (appAlpha > 0.02) {
      const seedDoor = room.doors[0];
      const appBaseX = seedDoor ? seedDoor.x * TILE_SIZE + 24 : room.width * TILE_SIZE * 0.5;
      const appBaseY = seedDoor ? seedDoor.y * TILE_SIZE + 32 : 96;
      const appX = appBaseX + Math.sin(timeSec * 3) * 16 + (appProg - 0.5) * 54;
      const appY = appBaseY + Math.cos(timeSec * 2) * 4;

      ctx.save();
      ctx.globalAlpha = appAlpha;
      ctx.fillStyle = '#050408';
      ctx.beginPath();
      ctx.ellipse(appX, appY - 24, 7, 24, 0.08 * Math.sin(timeSec * 4), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(appX, appY - 48, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.beginPath();
      ctx.arc(appX + 1.2, appY - 49, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();

  // 8. Atmospheric Vignette, Mist, Lightning & Danger Pulse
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
    baseVig.addColorStop(1, 'rgba(4, 3, 4, 0.66)');
    ctx.fillStyle = baseVig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (lsCurseActive && !room.isSafeRoom) {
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
    ctx.fillStyle =
      lsCurseActive || room.id === 'courtyard'
        ? 'rgba(186, 230, 253, 0.09)'
        : 'rgba(228, 228, 231, 0.06)';
    for (let i = 0; i < 24; i++) {
      const mx = ((Math.sin(timeSec * 0.35 + i * 7.1) + 1) * 0.5) * viewW;
      const my = ((timeSec * 12 + i * 47) % (viewH + 20)) - 10;
      ctx.beginPath();
      ctx.arc(mx, my, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (lightningFlash > 0.15) {
    ctx.fillStyle = `rgba(186, 230, 253, ${Math.min(0.22, lightningFlash * 0.25)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (!room.isSafeRoom && !isMorningHome && (sanity < 62 || (room.floor ?? 1) >= 4 || lsCurseActive)) {
    const ghostTrigger =
      Math.sin(timeSec * (lsCurseActive ? 2.6 : 1.9)) * Math.cos(timeSec * 5.3);
    if (ghostTrigger > (lsCurseActive ? 0.8 : 0.88)) {
      const gx = (Math.sin(Math.floor(timeSec) * 17.3) * 0.4 + 0.5) * viewW;
      const gy = (Math.cos(Math.floor(timeSec) * 11.7) * 0.35 + 0.5) * viewH;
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
    const curseBaseline =
      lsCurseActive && !room.isSafeRoom ? 0.16 + 0.06 * Math.sin(timeSec * 2.5) : 0;
    const redAlpha = Math.min(
      0.82,
      Math.max(
        curseBaseline,
        dangerRatio * (0.32 + pulse * 0.3) + lowSanityRatio * 0.24 + chaseBoost
      )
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

  if (lsCurseActive && !room.isSafeRoom && state.stalkerActive && state.stalkerDistance < 320) {
    const dreadWave = Math.sin(timeSec * 19.7) * Math.cos(timeSec * 7.1);
    if (dreadWave > 0.91) {
      ctx.fillStyle = 'rgba(153, 27, 27, 0.11)';
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  if (room.id === 'past_1984' || room.id === 'ls_past_memory') {
    ctx.fillStyle =
      room.id === 'ls_past_memory' ? 'rgba(96, 165, 250, 0.14)' : 'rgba(180, 130, 62, 0.17)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle =
      room.id === 'ls_past_memory' ? 'rgba(186, 230, 253, 0.12)' : 'rgba(253, 224, 71, 0.1)';
    for (let i = 0; i < 18; i++) {
      const mx = ((Math.cos(timeSec * 0.45 + i * 5.3) + 1) * 0.5) * viewW;
      const my = viewH - (((timeSec * 18 + i * 53) % (viewH + 20)) - 10);
      ctx.beginPath();
      ctx.arc(mx, my, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (isNightmare || (room.floor ?? 1) >= 4) {
    ctx.fillStyle = isNightmare ? 'rgba(255, 255, 255, 0.025)' : 'rgba(255, 255, 255, 0.015)';
    const grainCount = isNightmare ? 60 : 32;
    for (let i = 0; i < grainCount; i++) {
      const gx = ((Math.sin(timeSec * 41 + i * 19.7) + 1) * 0.5) * viewW;
      const gy = ((Math.cos(timeSec * 37 + i * 11.3) + 1) * 0.5) * viewH;
      ctx.beginPath();
      ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 9. 1985 Monochrome Memory Pass
  if (room.id.startsWith('es2_')) {
    ctx.save();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();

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

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    if (state.janitorPresent && state.janitorPos) {
      const jx = state.janitorPos.x;
      const jy = state.janitorPos.y - 23;
      const jPulse = 0.78 + 0.22 * Math.sin(timeSec * 8);
      drawBloomEyes(ctx, jx - 3.6, jy, jx + 3.6, jy, '#dc2626', `rgba(220,38,38,${jPulse})`, 1.5, 8);
    }

    if (state.stalkerActive && state.stalkerDistance < 440) {
      const sAlpha = Math.max(0.32, 1 - state.stalkerDistance / 440);
      drawBloomEyes(
        ctx,
        state.stalkerX - 4,
        state.stalkerY - 22,
        state.stalkerX + 4,
        state.stalkerY - 22,
        '#dc2626',
        `rgba(220,38,38,${sAlpha})`,
        1.5,
        8
      );
    }

    ctx.restore();
  }

  // 10. Autumn 1984 Storm Noir Atmosphere Pass
  if (room.id.startsWith('es4_')) {
    const thunderPulse = Math.sin(timeSec * 0.65) * Math.sin(timeSec * 4.3);
    if (thunderPulse > 0.94 && !room.id.startsWith('es4_secret_')) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.fillRect(0, 0, viewW, viewH);
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fillRect(0, 0, viewW, viewH);

    if (room.id === 'es4_atrium' || room.id === 'es4_f4_gallery' || room.id === 'es4_classroom') {
      const rainCount = room.id === 'es4_atrium' ? 42 : 18;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.lineWidth = 1;
      for (let r = 0; r < rainCount; r++) {
        const rx = ((Math.sin(r * 73.1) * 0.5 + 0.5) * viewW + timeSec * 110) % viewW;
        const ry = ((timeSec * 420 + r * 97) % (viewH + 30)) - 20;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 4, ry + 16);
        ctx.stroke();
      }
    }
  }

  // 11. Re/Member Crimson Blood-Moon Midnight Atmosphere Pass
  if (room.id.startsWith('rc_')) {
    const crimsonPulse = 0.08 + 0.04 * Math.sin(timeSec * 1.9);
    ctx.fillStyle = `rgba(127, 29, 29, ${crimsonPulse})`;
    ctx.fillRect(0, 0, viewW, viewH);

    for (let m = 0; m < 18; m++) {
      const mx = (Math.sin(m * 47.3 + timeSec * 0.22) * 0.5 + 0.5) * viewW;
      const my =
        ((Math.cos(m * 31.7) * 0.5 + 0.5) * viewH - timeSec * (14 + (m % 5) * 4) + viewH * 4) %
        viewH;
      ctx.fillStyle = m % 3 === 0 ? 'rgba(248, 113, 113, 0.36)' : 'rgba(220, 38, 38, 0.26)';
      ctx.beginPath();
      ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
      ctx.fill();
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

  for (let i = 0; i < floorSplatterCount; i++) {
    const tx = 2 + Math.floor(rand(i * 3 + 1) * Math.max(2, room.width - 4));
    const ty = 2 + Math.floor(rand(i * 3 + 2) * Math.max(2, room.height - 4));
    if (isTileInCutout(room, tx, ty)) continue;
    const bx = tx * TILE_SIZE + rand(i * 5) * 24;
    const by = ty * TILE_SIZE + rand(i * 7) * 20;
    const r = 9 + rand(i * 11) * 14;

    ctx.fillStyle = isRooftop ? 'rgba(153, 27, 27, 0.56)' : 'rgba(127, 29, 29, 0.46)';
    ctx.beginPath();
    ctx.ellipse(bx, by, r, r * 0.65, rand(i * 13) * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(185, 28, 28, 0.5)';
    for (let step = 0; step < 3; step++) {
      ctx.beginPath();
      ctx.ellipse(
        bx + 15 + step * 11,
        by + (step % 2 === 0 ? -2.5 : 3),
        3.2,
        2.1,
        step * 0.4,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  const shardCount = isBath || isRooftop ? 10 : 5;
  for (let s = 0; s < shardCount; s++) {
    const sxTile = 2 + rand(s * 17 + 4) * Math.max(2, room.width - 4);
    const syTile = 2 + rand(s * 19 + 8) * Math.max(2, room.height - 4);
    if (isTileInCutout(room, Math.floor(sxTile), Math.floor(syTile))) continue;
    const sx = sxTile * TILE_SIZE;
    const sy = syTile * TILE_SIZE;
    const glint = 0.3 + 0.28 * Math.sin(timeSec * 3.8 + s * 1.9);
    ctx.fillStyle = `rgba(203, 213, 225, ${glint})`;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 6, sy + 1.5);
    ctx.lineTo(sx + 2, sy + 5);
    ctx.closePath();
    ctx.fill();
  }

  const wallMarks = Math.max(2, Math.floor((room.width - 4) / 5));
  for (let w = 0; w < wallMarks; w++) {
    const tileX = 2 + Math.floor(rand(w * 23 + 3) * Math.max(2, room.width - 4));
    if (isTileInCutout(room, tileX, 1)) continue;
    const blocked =
      room.doors.some((d) => d.y <= 1 && tileX >= d.x && tileX < d.x + d.w) ||
      room.props.some((p) => p.y <= 1 && tileX >= Math.floor(p.x) && tileX < Math.ceil(p.x + p.w));
    if (blocked) continue;
    const wx = tileX * TILE_SIZE + 12;
    const wy = 12 + Math.floor(rand(w * 29) * 8);
    ctx.strokeStyle = 'rgba(98, 16, 16, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 11, wy + 1.5, wx + 22, wy);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    for (const [ox, len] of [
      [3, 8],
      [10, 11],
      [18, 7],
    ]) {
      ctx.beginPath();
      ctx.moveTo(wx + ox, wy + 1);
      ctx.lineTo(wx + ox, wy + 1 + len);
      ctx.stroke();
    }
  }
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

  ctx.fillStyle = `rgba(127, 29, 29, ${0.45 * pulse})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 19, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(248, 113, 113, ${0.75 * pulse})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 11, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3;
    const sx = Math.cos(a) * 10;
    const sy = Math.sin(a) * 6;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 3);
    ctx.lineTo(sx + 2.5, sy + 2);
    ctx.lineTo(sx - 2.5, sy + 1.5);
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
  ctx.translate(Math.round(x), Math.round(y));

  pxRect(ctx, 6, 8, TILE_SIZE - 12, TILE_SIZE - 10, 'rgba(0,0,0,0.45)');
  outlinedBox(ctx, 10, 4, TILE_SIZE - 20, 11, '#a8a298', INK, '#cbc6bc');
  outlinedBox(ctx, TILE_SIZE / 2 - 12, 14, 24, 24, '#bab4aa', INK, '#dbd6cc');
  pxRect(ctx, TILE_SIZE / 2 - 7, 19, 14, 14, '#1b1a18');

  if (!collected) {
    const gl = 0.5 + 0.5 * Math.sin(timeSec * 5.2);
    pxRect(ctx, TILE_SIZE / 2 - 4, 24, 9, 4, '#78716c');
    pxRect(ctx, TILE_SIZE / 2 + 1, 24, 4, 4, `rgba(217, 119, 6, ${gl})`);
  }

  ctx.restore();
}
