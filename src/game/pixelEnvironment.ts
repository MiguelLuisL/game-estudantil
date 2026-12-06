import { FloorZoneStyle, RoomDefinition, RoomDoor, WorldProp } from '../types/game';
import { drawYumoFallenSprite } from './pixelSprites';
import {
  beveledBox,
  drawWallBulkheadLight,
  drawWallGraffitiText,
  floorDropShadow,
  INK,
  outlinedBox,
  pxRect,
  softDropShadow,
  tileHash,
} from './pixelUtils';
import { RenderState } from './renderTypes';
import { TILE_SIZE } from './worldData';

const WOOD_INK = '#080606';

export function isTileInCutout(room: RoomDefinition, tx: number, ty: number): boolean {
  if (!room.cutoutBlocks || room.cutoutBlocks.length === 0) return false;
  for (const c of room.cutoutBlocks) {
    if (tx >= c.x && tx < c.x + c.w && ty >= c.y && ty < c.y + c.h) {
      return true;
    }
  }
  return false;
}

function isWalkableInteriorTile(room: RoomDefinition, tx: number, ty: number): boolean {
  if (tx <= 0 || ty <= 0 || tx >= room.width - 1 || ty >= room.height - 1) return false;
  return !isTileInCutout(room, tx, ty);
}

function getEffectiveFloorStyle(room: RoomDefinition, tx: number, ty: number): FloorZoneStyle {
  if (room.floorZones && room.floorZones.length > 0) {
    for (let i = room.floorZones.length - 1; i >= 0; i--) {
      const z = room.floorZones[i];
      if (tx >= z.x && tx < z.x + z.w && ty >= z.y && ty < z.y + z.h) {
        return z.style;
      }
    }
  }
  return room.floorStyle;
}

function drawFloorDrainGrate(ctx: CanvasRenderingContext2D, px: number, py: number) {
  ctx.save();
  ctx.fillStyle = '#09090c';
  ctx.beginPath();
  ctx.roundRect(px + 8, py + 8, TILE_SIZE - 16, TILE_SIZE - 16, 4);
  ctx.fill();

  const grateGrad = ctx.createLinearGradient(0, py + 10, 0, py + TILE_SIZE - 10);
  grateGrad.addColorStop(0, '#464852');
  grateGrad.addColorStop(1, '#282a30');
  ctx.fillStyle = grateGrad;
  ctx.beginPath();
  ctx.roundRect(px + 10, py + 10, TILE_SIZE - 20, TILE_SIZE - 20, 3);
  ctx.fill();

  ctx.fillStyle = '#0a0b0f';
  for (let gy = py + 13; gy < py + TILE_SIZE - 13; gy += 5) {
    ctx.beginPath();
    ctx.roundRect(px + 13, gy, TILE_SIZE - 26, 2.5, 1.2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + 12, py + 10.6);
  ctx.lineTo(px + TILE_SIZE - 12, py + 10.6);
  ctx.stroke();
  ctx.restore();
}

export function drawRealisticFloor(
  ctx: CanvasRenderingContext2D,
  room: RoomDefinition,
  lsCurseBroken = false
) {
  const { width, height } = room;
  const isLakeSchool = room.id.startsWith('ls_') || room.id.startsWith('secret_ls_');
  const isMorningHome = room.id.startsWith('es5_home_');
  const isCourtyard = room.id === 'courtyard' || room.id === 'es4_atrium';
  const isIndustrialRoom =
    room.id.includes('basement') ||
    room.id.includes('boiler') ||
    room.id.includes('saw') ||
    room.id.includes('janitor') ||
    room.id.includes('pool');

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      if (isTileInCutout(room, x, y)) continue;

      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      const h = tileHash(x, y, 7);
      const h2 = tileHash(x, y, 31);
      const checker = (x + y) % 2 === 0;
      const floorStyle = getEffectiveFloorStyle(room, x, y);

      if (isMorningHome) {
        if (floorStyle === 'checker') {
          ctx.fillStyle = checker ? '#d8dde6' : '#2c313b';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(30,41,59,0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        } else if (floorStyle === 'carpet_dots') {
          ctx.fillStyle = '#435250';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          if (h > 0.4) {
            ctx.fillStyle = 'rgba(32, 42, 40, 0.45)';
            ctx.beginPath();
            ctx.arc(px + 12, py + 14, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
          if (h2 > 0.45) {
            ctx.fillStyle = 'rgba(98, 118, 114, 0.35)';
            ctx.beginPath();
            ctx.arc(px + 30, py + 31, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (room.id === 'es5_home_downstairs' && x >= 11 && y >= 7) {
          ctx.fillStyle = checker ? '#c6d1de' : '#bac6d5';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(100,116,139,0.25)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
          if (x === 11) {
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(px, py, 3, TILE_SIZE);
          }
        } else if (floorStyle === 'wood') {
          const wGrad = ctx.createLinearGradient(0, py, 0, py + TILE_SIZE);
          wGrad.addColorStop(0, checker ? '#cca478' : '#c09668');
          wGrad.addColorStop(1, checker ? '#bf9466' : '#b3885a');
          ctx.fillStyle = wGrad;
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          for (let ry = 0; ry < TILE_SIZE; ry += 12) {
            ctx.fillStyle = 'rgba(92, 54, 24, 0.24)';
            ctx.fillRect(px, py + ry, TILE_SIZE, 1);
            ctx.fillStyle = 'rgba(255, 248, 225, 0.1)';
            ctx.fillRect(px, py + ry + 1.5, TILE_SIZE, 1.5);
            const seamX = ((x * 19 + ry * 7) % (TILE_SIZE - 8)) + 4;
            ctx.fillStyle = 'rgba(92, 54, 24, 0.22)';
            ctx.fillRect(px + seamX, py + ry, 1, 12);
          }
        } else {
          ctx.fillStyle = checker ? '#efe6d8' : '#e4d8c4';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(168, 143, 114, 0.24)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        }
        continue;
      }

      if (floorStyle === 'checker') {
        const lightC = isLakeSchool && lsCurseBroken ? '#ced6e0' : '#807d75';
        const darkC = isLakeSchool && lsCurseBroken ? '#282d38' : '#18181d';
        const sub = TILE_SIZE / 2;
        for (let sy = 0; sy < 2; sy++) {
          for (let sx = 0; sx < 2; sx++) {
            const isLight = (sx + sy) % 2 === 0;
            const cGrad = ctx.createLinearGradient(0, py + sy * sub, 0, py + (sy + 1) * sub);
            cGrad.addColorStop(0, isLight ? lightC : darkC);
            cGrad.addColorStop(1, isLight ? (isLakeSchool && lsCurseBroken ? '#bec7d3' : '#706d66') : '#121216');
            ctx.fillStyle = cGrad;
            ctx.fillRect(px + sx * sub, py + sy * sub, sub, sub);
            if (isLight) {
              ctx.fillStyle = 'rgba(255,255,255,0.09)';
              ctx.fillRect(px + sx * sub + 1, py + sy * sub + 1, sub - 2, 1.5);
            }
          }
        }
        ctx.strokeStyle = 'rgba(6, 5, 5, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      } else if (floorStyle === 'carpet_dots') {
        const baseGrad = ctx.createLinearGradient(px, py, px + TILE_SIZE, py + TILE_SIZE);
        baseGrad.addColorStop(0, isLakeSchool && lsCurseBroken ? '#566665' : '#283130');
        baseGrad.addColorStop(1, isLakeSchool && lsCurseBroken ? '#4a5857' : '#212827');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        for (let dy = 6; dy < TILE_SIZE; dy += 10) {
          for (let dx = 6; dx < TILE_SIZE; dx += 10) {
            const dHash = tileHash(x * 6 + dx, y * 6 + dy, 41);
            if (dHash > 0.48) {
              ctx.fillStyle = 'rgba(10, 14, 14, 0.36)';
              ctx.beginPath();
              ctx.arc(px + dx, py + dy, 1.4, 0, Math.PI * 2);
              ctx.fill();
            } else if (dHash < 0.18) {
              ctx.fillStyle = 'rgba(165, 180, 175, 0.14)';
              ctx.beginPath();
              ctx.arc(px + dx, py + dy, 1.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      } else if (floorStyle === 'wood') {
        // Warm distressed horror school timber floorboards with satin highlights
        const c1 = isLakeSchool ? (lsCurseBroken ? '#92795e' : '#3e342b') : '#38271b';
        const c2 = isLakeSchool ? (lsCurseBroken ? '#846d53' : '#342b23') : '#2f2016';
        ctx.fillStyle = checker ? c1 : c2;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        for (let row = 0; row < 4; row++) {
          const ry = py + row * 12;
          const boardGrad = ctx.createLinearGradient(0, ry, 0, ry + 12);
          boardGrad.addColorStop(
            0,
            isLakeSchool && lsCurseBroken ? 'rgba(255, 245, 225, 0.11)' : 'rgba(210, 165, 118, 0.1)'
          );
          boardGrad.addColorStop(0.45, 'rgba(0,0,0,0)');
          boardGrad.addColorStop(1, 'rgba(8, 5, 3, 0.28)');
          ctx.fillStyle = boardGrad;
          ctx.fillRect(px, ry, TILE_SIZE, 12);

          ctx.fillStyle = 'rgba(7, 5, 4, 0.62)';
          ctx.fillRect(px, ry, TILE_SIZE, 1);
          const seam = ((x * 23 + y * 13 + row * 17) % (TILE_SIZE - 12)) + 6;
          ctx.fillStyle = 'rgba(7, 5, 4, 0.56)';
          ctx.fillRect(px + seam, ry, 1.4, 12);

          // Soft wood grain wave
          if (tileHash(x + row, y, row + 3) > 0.52) {
            ctx.strokeStyle = 'rgba(14, 9, 6, 0.25)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            const gx = px + ((seam + 8) % 28);
            ctx.moveTo(gx, ry + 6);
            ctx.quadraticCurveTo(gx + 6, ry + 4.5, gx + 12, ry + 6.5);
            ctx.stroke();
          }
        }
      } else if (floorStyle === 'gym_court') {
        // Varnished maple sports parquet planks for Gymnasium court
        const g1 = checker ? '#754825' : '#6c4221';
        const g2 = checker ? '#693f20' : '#613a1d';
        const gGrad = ctx.createLinearGradient(px, py, px + TILE_SIZE, py + TILE_SIZE);
        gGrad.addColorStop(0, g1);
        gGrad.addColorStop(1, g2);
        ctx.fillStyle = gGrad;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        for (let row = 0; row < 4; row++) {
          const ry = py + row * 12;
          ctx.fillStyle = 'rgba(255, 232, 185, 0.08)';
          ctx.fillRect(px, ry + 1, TILE_SIZE, 2);
          ctx.fillStyle = 'rgba(28, 15, 6, 0.34)';
          ctx.fillRect(px, ry, TILE_SIZE, 1);
          const seam = ((x * 29 + y * 11 + row * 13) % (TILE_SIZE - 10)) + 5;
          ctx.fillRect(px + seam, ry, 1, 12);
        }
      } else if (floorStyle === 'marble') {
        if (isLakeSchool) {
          const topC = lsCurseBroken ? (checker ? '#bfc9d6' : '#aeb9c7') : checker ? '#343c47' : '#2a313b';
          const botC = lsCurseBroken ? (checker ? '#aeb9c7' : '#9eaab9') : checker ? '#2b323c' : '#232932';
          const mGrad = ctx.createLinearGradient(px, py, px + TILE_SIZE, py + TILE_SIZE);
          mGrad.addColorStop(0, topC);
          mGrad.addColorStop(1, botC);
          ctx.fillStyle = mGrad;
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(8, 10, 14, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(px + 0.6, py + 0.6, TILE_SIZE - 1.2, TILE_SIZE - 1.2);
          if (h2 > 0.72) {
            ctx.strokeStyle = 'rgba(220, 230, 245, 0.08)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(px + 10, py + 16);
            ctx.quadraticCurveTo(px + 22, py + 24, px + 34, py + 19);
            ctx.stroke();
          }
        } else {
          const mGrad = ctx.createLinearGradient(px, py, px + TILE_SIZE, py + TILE_SIZE);
          mGrad.addColorStop(0, checker ? '#312b27' : '#26211e');
          mGrad.addColorStop(1, checker ? '#27221f' : '#1e1a17');
          ctx.fillStyle = mGrad;
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = 'rgba(6, 5, 4, 0.62)';
          ctx.lineWidth = 1.3;
          ctx.strokeRect(px + 0.6, py + 0.6, TILE_SIZE - 1.2, TILE_SIZE - 1.2);
          if (h > 0.62) {
            ctx.strokeStyle = 'rgba(200, 185, 165, 0.07)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(px + 8, py + 14);
            ctx.quadraticCurveTo(px + 20, py + 22, px + 34, py + 16);
            ctx.stroke();
          }
        }
      } else if (floorStyle === 'tile') {
        if (isCourtyard) {
          // Moody Witch's House MV–inspired mossy grass & stone path courtyard floor
          const yardGrad = ctx.createRadialGradient(
            px + TILE_SIZE * 0.5,
            py + TILE_SIZE * 0.5,
            4,
            px + TILE_SIZE * 0.5,
            py + TILE_SIZE * 0.5,
            TILE_SIZE * 0.85
          );
          yardGrad.addColorStop(0, checker ? '#262f26' : '#202821');
          yardGrad.addColorStop(1, '#181e19');
          ctx.fillStyle = yardGrad;
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

          // Soft weathered stone pavers & creeping moss tufts
          ctx.strokeStyle = 'rgba(7, 8, 7, 0.45)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(px + 3, py + 3, TILE_SIZE - 6, TILE_SIZE * 0.44, 4);
          ctx.roundRect(px + 5, py + TILE_SIZE * 0.52, TILE_SIZE - 10, TILE_SIZE * 0.42, 4);
          ctx.stroke();

          if (h > 0.48) {
            ctx.fillStyle = 'rgba(46, 102, 54, 0.34)';
            ctx.beginPath();
            ctx.ellipse(px + 12 + h * 16, py + 18 + h2 * 12, 7, 4.5, h * Math.PI, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Smooth satin-glazed school ceramic tiles with soft chamfer sheen
          const cTop = isLakeSchool
            ? lsCurseBroken
              ? checker
                ? '#c9d4e0'
                : '#b8c5d3'
              : checker
                ? '#3c4952'
                : '#333f47'
            : checker
              ? '#4d4a46'
              : '#423f3b';
          const cBot = isLakeSchool
            ? lsCurseBroken
              ? checker
                ? '#bac6d4'
                : '#aab7c7'
              : checker
                ? '#333f47'
                : '#2b353c'
            : checker
              ? '#423f3b'
              : '#393632';
          const tGrad = ctx.createLinearGradient(px, py, px + TILE_SIZE, py + TILE_SIZE);
          tGrad.addColorStop(0, cTop);
          tGrad.addColorStop(1, cBot);
          ctx.fillStyle = tGrad;
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

          // Smooth sub-tile grout seams (24px scale) & soft bevel highlight
          ctx.strokeStyle = 'rgba(11, 10, 14, 0.5)';
          ctx.lineWidth = 1.3;
          ctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
          ctx.strokeStyle = 'rgba(14, 13, 18, 0.36)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px + TILE_SIZE / 2, py);
          ctx.lineTo(px + TILE_SIZE / 2, py + TILE_SIZE);
          ctx.moveTo(px, py + TILE_SIZE / 2);
          ctx.lineTo(px + TILE_SIZE, py + TILE_SIZE / 2);
          ctx.stroke();

          ctx.fillStyle = 'rgba(255, 252, 245, 0.08)';
          ctx.fillRect(px + 2, py + 2, TILE_SIZE / 2 - 4, 1.5);
          ctx.fillRect(px + TILE_SIZE / 2 + 2, py + TILE_SIZE / 2 + 2, TILE_SIZE / 2 - 4, 1.5);

          if (h2 > 0.84 && !room.isSafeRoom) {
            ctx.fillStyle = 'rgba(15, 12, 12, 0.22)';
            ctx.beginPath();
            ctx.ellipse(px + 15, py + 17, 5, 2.5, 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        // Smooth riveted industrial chamber floor plates
        const pTop = isLakeSchool
          ? lsCurseBroken
            ? checker
              ? '#929cab'
              : '#818c9b'
            : checker
              ? '#343a46'
              : '#2b303a'
          : checker
            ? '#363230'
            : '#2e2b2a';
        const pBot = isLakeSchool
          ? lsCurseBroken
            ? checker
              ? '#818c9b'
              : '#727c8b'
            : checker
              ? '#292f39'
              : '#22262f'
          : checker
            ? '#2b2827'
            : '#242120';
        const sGrad = ctx.createLinearGradient(px, py, px, py + TILE_SIZE);
        sGrad.addColorStop(0, pTop);
        sGrad.addColorStop(1, pBot);
        ctx.fillStyle = sGrad;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        ctx.strokeStyle = 'rgba(7, 6, 8, 0.58)';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(px + 0.6, py + 0.6, TILE_SIZE - 1.2, TILE_SIZE - 1.2);
        ctx.strokeStyle = 'rgba(8, 7, 9, 0.36)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + TILE_SIZE / 2, py);
        ctx.lineTo(px + TILE_SIZE / 2, py + TILE_SIZE);
        ctx.moveTo(px, py + TILE_SIZE / 2);
        ctx.lineTo(px + TILE_SIZE, py + TILE_SIZE / 2);
        ctx.stroke();

        // Smooth circular corner rivets
        ctx.fillStyle = 'rgba(10, 9, 10, 0.55)';
        for (const [rx, ry] of [
          [5, 5],
          [TILE_SIZE / 2 - 4, 5],
          [TILE_SIZE / 2 + 4, 5],
          [TILE_SIZE - 5, 5],
          [5, TILE_SIZE / 2 + 4],
          [TILE_SIZE - 5, TILE_SIZE / 2 + 4],
        ]) {
          ctx.beginPath();
          ctx.arc(px + rx, py + ry, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        if (h > 0.8 && !room.isSafeRoom) {
          ctx.fillStyle = 'rgba(72, 18, 14, 0.3)';
          ctx.beginPath();
          ctx.ellipse(px + 20, py + 20, 7, 3.5, 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Recessed metal floor drainage grates in basement/boiler/industrial corridors
      if (
        isIndustrialRoom &&
        y === 1 &&
        x % 7 === 2 &&
        !room.props.some((p) => p.solid && x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h)
      ) {
        drawFloorDrainGrate(ctx, px, py);
      }

      // Smooth floor transition trim strip wherever adjacent floor zones differ
      if (room.floorZones && room.floorZones.length > 0) {
        if (isWalkableInteriorTile(room, x - 1, y) && getEffectiveFloorStyle(room, x - 1, y) !== floorStyle) {
          ctx.fillStyle = '#1a1410';
          ctx.fillRect(px, py, 3, TILE_SIZE);
          ctx.fillStyle = 'rgba(214, 188, 145, 0.22)';
          ctx.fillRect(px + 3, py, 1, TILE_SIZE);
        }
        if (isWalkableInteriorTile(room, x, y - 1) && getEffectiveFloorStyle(room, x, y - 1) !== floorStyle) {
          ctx.fillStyle = '#1a1410';
          ctx.fillRect(px, py, TILE_SIZE, 3);
          ctx.fillStyle = 'rgba(214, 188, 145, 0.22)';
          ctx.fillRect(px, py + 3, TILE_SIZE, 1);
        }
      }

      // Scattered haunted-school storytelling micro-details (curled loose papers, organic dark stains)
      if (!isMorningHome && x > 2 && x < width - 3 && y > 2 && y < height - 3) {
        const isStudyArea =
          room.id.includes('class') ||
          room.id.includes('lib') ||
          room.id.includes('archive') ||
          room.id.includes('director') ||
          room.id.includes('counsel');
        if (isStudyArea && tileHash(x, y, 73) > 0.945) {
          ctx.save();
          ctx.translate(px + 18, py + 27);
          ctx.rotate((h - 0.5) * 0.45);
          ctx.fillStyle = 'rgba(10, 8, 6, 0.4)';
          ctx.fillRect(-4.5, -5.5, 10, 12);
          ctx.fillStyle = '#d4cdbe';
          ctx.fillRect(-5, -6, 10, 12);
          ctx.fillStyle = '#6b655c';
          ctx.fillRect(-3, -3.5, 6, 0.9);
          ctx.fillRect(-3, -1, 5, 0.9);
          ctx.fillStyle = '#7f1d1d';
          ctx.fillRect(-3, 1.5, 4, 0.9);
          ctx.restore();
        } else if (!room.isSafeRoom && tileHash(x, y, 91) > 0.965) {
          ctx.fillStyle = 'rgba(78, 22, 16, 0.42)';
          ctx.beginPath();
          ctx.ellipse(px + 22, py + 26, 6.5, 3.8, h * 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(78, 22, 16, 0.3)';
          ctx.beginPath();
          ctx.arc(px + 28, py + 29, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Soft ambient occlusion cast by perimeter walls & cutouts onto adjacent floor tiles
      if (y === 1 || isTileInCutout(room, x, y - 1)) {
        const aoGrad = ctx.createLinearGradient(0, py, 0, py + 18);
        aoGrad.addColorStop(0, isMorningHome ? 'rgba(60, 40, 20, 0.16)' : 'rgba(4, 3, 3, 0.64)');
        aoGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aoGrad;
        ctx.fillRect(px, py, TILE_SIZE, 18);
      }
      if (y === height - 2 || isTileInCutout(room, x, y + 1)) {
        const aoB = ctx.createLinearGradient(0, py + TILE_SIZE, 0, py + TILE_SIZE - 12);
        aoB.addColorStop(0, isMorningHome ? 'rgba(60, 40, 20, 0.10)' : 'rgba(4, 3, 3, 0.42)');
        aoB.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aoB;
        ctx.fillRect(px, py + TILE_SIZE - 12, TILE_SIZE, 12);
      }
      if (x === 1 || isTileInCutout(room, x - 1, y)) {
        const aoL = ctx.createLinearGradient(px, 0, px + 10, 0);
        aoL.addColorStop(0, isMorningHome ? 'rgba(60, 40, 20, 0.12)' : 'rgba(4, 3, 3, 0.45)');
        aoL.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aoL;
        ctx.fillRect(px, py, 10, TILE_SIZE);
      }
      if (x === width - 2 || isTileInCutout(room, x + 1, y)) {
        const aoR = ctx.createLinearGradient(px + TILE_SIZE, 0, px + TILE_SIZE - 10, 0);
        aoR.addColorStop(0, isMorningHome ? 'rgba(60, 40, 20, 0.12)' : 'rgba(4, 3, 3, 0.45)');
        aoR.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = aoR;
        ctx.fillRect(px + TILE_SIZE - 10, py, 10, TILE_SIZE);
      }
    }
  }

  // Painted HD Basketball Court Markings over gym_court floor
  if (room.floorStyle === 'gym_court') {
    const cx = (width * TILE_SIZE) / 2;
    const cy = ((height + 2) * TILE_SIZE) / 2;
    const cLeft = 2.6 * TILE_SIZE;
    const cRight = (width - 2.6) * TILE_SIZE;
    const cTop = 4.2 * TILE_SIZE;
    const cBot = (height - 2.6) * TILE_SIZE;
    const cW = cRight - cLeft;
    const cH = cBot - cTop;

    ctx.save();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.62)';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(cLeft, cTop, cW, cH);

    // Center court line & circle
    ctx.beginPath();
    ctx.moveTo(cx, cTop);
    ctx.lineTo(cx, cBot);
    ctx.stroke();

    ctx.fillStyle = 'rgba(185, 28, 28, 0.24)';
    ctx.beginPath();
    ctx.arc(cx, cy, TILE_SIZE * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Left & Right free-throw keys + 3-point arcs
    const keyH = TILE_SIZE * 3.1;
    const keyW = TILE_SIZE * 3.2;
    ctx.fillStyle = 'rgba(153, 27, 27, 0.28)';
    ctx.fillRect(cLeft, cy - keyH / 2, keyW, keyH);
    ctx.strokeRect(cLeft, cy - keyH / 2, keyW, keyH);
    ctx.beginPath();
    ctx.arc(cLeft + keyW, cy, keyH / 2, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cLeft + TILE_SIZE * 0.6, cy, TILE_SIZE * 4.4, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();

    ctx.fillRect(cRight - keyW, cy - keyH / 2, keyW, keyH);
    ctx.strokeRect(cRight - keyW, cy - keyH / 2, keyW, keyH);
    ctx.beginPath();
    ctx.arc(cRight - keyW, cy, keyH / 2, Math.PI / 2, -Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cRight - TILE_SIZE * 0.6, cy, TILE_SIZE * 4.4, Math.PI * 0.58, Math.PI * 1.42);
    ctx.stroke();
    ctx.restore();
  }
}

function isTopWallTileOccupied(room: RoomDefinition, tileX: number, wallY = 0): boolean {
  const floorRow = wallY + 1;
  for (const d of room.doors) {
    if (d.y === floorRow && tileX >= d.x && tileX < d.x + d.w) return true;
  }
  for (const p of room.props) {
    if (p.y <= floorRow + 0.1 && p.y + p.h > floorRow - 0.5 && tileX >= Math.floor(p.x) && tileX < Math.ceil(p.x + p.w)) {
      return true;
    }
  }
  return false;
}

export function drawRealisticWalls(
  ctx: CanvasRenderingContext2D,
  room: RoomDefinition,
  timeSec = 0,
  lsCurseActive = false
) {
  const { width, height } = room;
  const isLakeSchool = room.id.startsWith('ls_') || room.id.startsWith('secret_ls_');
  const isMorningHome = room.id.startsWith('es5_home_');
  const isCursedWing =
    lsCurseActive ||
    room.id.startsWith('rc_') ||
    room.id.startsWith('fg_') ||
    room.id === 'basement' ||
    room.id.includes('boiler') ||
    (room.floor ?? 1) >= 3;
  const isSchoolInterior = !isMorningHome;
  const isSchoolCorridor =
    room.id.includes('corridor') ||
    room.id.includes('hall') ||
    room.id.includes('atrium') ||
    room.id.includes('foyer') ||
    room.id.includes('class');

  const drawUpperWallTile = (x: number, y: number, px: number, py: number, h: number) => {
    if (isMorningHome) {
      const mWall = ctx.createLinearGradient(0, py + 4, 0, py + TILE_SIZE - 16);
      mWall.addColorStop(0, '#f8f3eb');
      mWall.addColorStop(1, '#ede2d2');
      ctx.fillStyle = '#b8a58f';
      ctx.fillRect(px, py, TILE_SIZE, 4);
      ctx.fillStyle = mWall;
      ctx.fillRect(px, py + 4, TILE_SIZE, TILE_SIZE - 20);
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(px, py + TILE_SIZE - 16, TILE_SIZE, 2);
      ctx.fillStyle = '#e6ccb2';
      ctx.fillRect(px, py + TILE_SIZE - 14, TILE_SIZE, 10);
      ctx.fillStyle = '#8d5b37';
      ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
      return;
    }

    // Smooth cutaway top rim cap
    ctx.fillStyle = '#040303';
    ctx.fillRect(px, py, TILE_SIZE, 2);
    ctx.fillStyle = isLakeSchool ? '#2f3540' : '#332822';
    ctx.fillRect(px, py + 2, TILE_SIZE, 3);
    ctx.fillStyle = '#0c0908';
    ctx.fillRect(px, py + 5, TILE_SIZE, 1);

    // Smooth continuous plaster gradient
    const plasterTop = isLakeSchool
      ? lsCurseActive ? '#4a5059' : '#7d8895'
      : isSchoolInterior ? isCursedWing ? '#575654' : '#777570' : '#635a4b';
    const plasterMid = isLakeSchool
      ? lsCurseActive ? '#3b4048' : '#6c7683'
      : isSchoolInterior ? isCursedWing ? '#484744' : '#625f5b' : '#51493c';
    const plasterLow = isLakeSchool
      ? lsCurseActive ? '#2d3138' : '#5c6571'
      : isSchoolInterior ? isCursedWing ? '#373633' : '#4b4946' : '#3f382e';
    const plasterGrad = ctx.createLinearGradient(0, py + 6, 0, py + 33);
    plasterGrad.addColorStop(0, plasterTop);
    plasterGrad.addColorStop(0.5, plasterMid);
    plasterGrad.addColorStop(1, plasterLow);
    ctx.fillStyle = plasterGrad;
    ctx.fillRect(px, py + 6, TILE_SIZE, 27);

    // Soft plaster water stains & hairline wall cracks
    if (h > 0.35) {
      const sx = Math.floor(h * 30) + 6;
      const stainGrad = ctx.createLinearGradient(0, py + 7, 0, py + 31);
      stainGrad.addColorStop(0, 'rgba(18, 14, 10, 0.22)');
      stainGrad.addColorStop(1, 'rgba(18, 14, 10, 0)');
      ctx.fillStyle = stainGrad;
      ctx.beginPath();
      ctx.ellipse(px + sx, py + 17, 4.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (h < 0.24) {
      ctx.strokeStyle = 'rgba(12, 10, 8, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + 18, py + 7);
      ctx.lineTo(px + 20.5, py + 14);
      ctx.lineTo(px + 17.5, py + 21);
      ctx.stroke();
    }
    // Tiny chipped-plaster pixels keep long school corridors from reading as flat gradients.
    if (h > 0.82) {
      const chipHash = tileHash(x, y, 31);
      pxRect(ctx, px + 6 + Math.floor(chipHash * 23), py + 11 + Math.floor(h * 15), 2, 2, 'rgba(20, 18, 17, 0.3)');
      pxRect(ctx, px + 8 + Math.floor(chipHash * 21), py + 13 + Math.floor(h * 13), 1, 1, 'rgba(219, 213, 200, 0.38)');
    }

    // Painted school wainscot rail + paneled baseboard trim
    ctx.fillStyle = isLakeSchool ? '#3d4551' : isSchoolInterior ? '#46413d' : '#453021';
    ctx.fillRect(px, py + 33, TILE_SIZE, 2);
    const wainscotGrad = ctx.createLinearGradient(0, py + 35, 0, py + 44);
    wainscotGrad.addColorStop(0, isLakeSchool ? '#222831' : isSchoolInterior ? '#292725' : '#291b12');
    wainscotGrad.addColorStop(1, isLakeSchool ? '#181c23' : isSchoolInterior ? '#1c1a19' : '#1c120c');
    ctx.fillStyle = wainscotGrad;
    ctx.fillRect(px, py + 35, TILE_SIZE, 9);
    for (let gx = 4; gx < TILE_SIZE - 4; gx += 22) {
      ctx.fillStyle = isLakeSchool ? '#161a21' : isSchoolInterior ? '#171615' : '#1a100a';
      ctx.beginPath();
      ctx.roundRect(px + gx, py + 36, 18, 7, 1.5);
      ctx.fill();
      ctx.fillStyle = isLakeSchool ? '#242a34' : isSchoolInterior ? '#34312e' : '#2b1d14';
      ctx.beginPath();
      ctx.roundRect(px + gx + 1, py + 37, 16, 5, 1);
      ctx.fill();
    }
    ctx.fillStyle = isLakeSchool ? '#2e343d' : '#332217';
    ctx.fillRect(px, py + 44, TILE_SIZE, 3);
    ctx.fillStyle = WOOD_INK;
    ctx.fillRect(px, py + 47, TILE_SIZE, 1);

    if (y === 0 && x > 1 && x < width - 2 && !isTopWallTileOccupied(room, x, 0)) {
      const hasLightNear = room.lights.some((l) => l.y <= 5.8 && Math.round(l.x) === x);
      const periodicSconce = !hasLightNear && room.lights.length > 0 && x % 7 === 4;
      if (hasLightNear || periodicSconce) {
        const flicker = Math.sin(timeSec * 9 + x * 2) * 0.08;
        if (isSchoolCorridor) {
          // Cracked fluorescent wall fixture: colder, institutional light instead of fantasy candles.
          pxRect(ctx, px + 11, py + 16, 26, 12, '#17191a');
          pxRect(ctx, px + 13, py + 17, 22, 2, '#81796b');
          pxRect(ctx, px + 15, py + 20, 18, 4, '#d1d3c6');
          pxRect(ctx, px + 16, py + 21, 16, 2, `rgba(226, 238, 215, ${0.66 + flicker})`);
          pxRect(ctx, px + 12, py + 25, 24, 2, '#37332d');
          pxRect(ctx, px + 13, py + 18, 2, 1, '#c5b989');
          pxRect(ctx, px + 33, py + 18, 2, 1, '#c5b989');
          if (isCursedWing && Math.sin(timeSec * 11 + x) > 0.82) {
            pxRect(ctx, px + 15, py + 20, 18, 4, '#686058');
          }
        } else {
          // Small candle sconce for the more chapel-like secret rooms.
          pxRect(ctx, px + 16, py + 16, 16, 3, '#493923');
          pxRect(ctx, px + 20, py + 11, 3, 5, '#e2dbcb');
          pxRect(ctx, px + 25, py + 9, 2, 7, '#fbbf24');
          pxRect(ctx, px + 26, py + 11, 1, 3, '#fef3c7');
        }
      } else if (
        isSchoolCorridor &&
        x > 2 &&
        x < width - 3 &&
        x % 4 === 2 &&
        !isTopWallTileOccupied(room, x + 1, 0)
      ) {
        // Dark frosted school corridor upper windows
        outlinedBox(ctx, px + 4, py + 8, 40, 22, '#28211d', WOOD_INK, '#4f4137');
        const glassGrad = ctx.createLinearGradient(px + 7, py + 11, px + 41, py + 27);
        glassGrad.addColorStop(0, '#141a24');
        glassGrad.addColorStop(1, '#0b0e14');
        ctx.fillStyle = glassGrad;
        ctx.beginPath();
        ctx.roundRect(px + 7, py + 11, 34, 16, 1.5);
        ctx.fill();
        ctx.fillStyle = '#2a2420';
        ctx.fillRect(px + 23, py + 11, 2, 16);
        // Subtle diagonal moonlight reflection on glass panes
        ctx.strokeStyle = 'rgba(148, 175, 210, 0.16)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 10, py + 24);
        ctx.lineTo(px + 19, py + 13);
        ctx.moveTo(px + 28, py + 24);
        ctx.lineTo(px + 37, py + 13);
        ctx.stroke();
      } else if (
        x > 2 &&
        x < width - 3 &&
        (x % 5 === 2 || x % 6 === 3) &&
        !isTopWallTileOccupied(room, x + 1, 0) &&
        h > 0.36
      ) {
        // Framed school painting
        outlinedBox(ctx, px + 8, py + 9, 32, 20, '#3a2518', WOOD_INK, '#5c3d28');
        const artGrad = ctx.createLinearGradient(0, py + 12, 0, py + 26);
        artGrad.addColorStop(0, '#352e27');
        artGrad.addColorStop(0.55, '#251e19');
        artGrad.addColorStop(1, '#181411');
        ctx.fillStyle = artGrad;
        ctx.fillRect(px + 11, py + 12, 26, 14);
        ctx.fillStyle = '#53493f';
        ctx.beginPath();
        ctx.arc(px + 24, py + 18, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (isSchoolCorridor && x % 9 === 5) {
        // Small classroom / floor plaque to make the school layout easier to read.
        outlinedBox(ctx, px + 14, py + 10, 20, 12, '#57534e', WOOD_INK, '#827c71');
        ctx.fillStyle = '#252522';
        ctx.fillRect(px + 16, py + 12, 16, 8);
        ctx.save();
        ctx.fillStyle = '#d9d0bd';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(room.id.includes('class') ? `A${room.floor ?? 1}` : `F${room.floor ?? 1}`, px + 24, py + 16);
        ctx.restore();
        ctx.fillStyle = '#a88f5e';
        ctx.fillRect(px + 10, py + 23, 4, 3);
        ctx.fillRect(px + 11, py + 21, 2, 2);
      } else if (isCursedWing && x === 2 && !isTopWallTileOccupied(room, x + 1, 0)) {
        // Vertical pipe + electrical valve box
        const pipeGrad = ctx.createLinearGradient(px + 14, 0, px + 17, 0);
        pipeGrad.addColorStop(0, '#94a3b8');
        pipeGrad.addColorStop(1, '#3f3f46');
        ctx.fillStyle = pipeGrad;
        ctx.fillRect(px + 14, py + 10, 3.2, 34);
        outlinedBox(ctx, px + 10, py + 12, 12, 10, '#6e6432', WOOD_INK, '#a89a4d');
      } else if (isCursedWing && x % 4 === 1 && h < 0.28) {
        // Smooth dripping blood smear on wall
        ctx.strokeStyle = 'rgba(92, 14, 14, 0.78)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px + 12, py + 14);
        ctx.quadraticCurveTo(px + 23, py + 16, px + 34, py + 13.5);
        ctx.stroke();
        for (const [dxOff, len] of [
          [15, 8],
          [23, 10],
          [31, 7],
        ]) {
          ctx.beginPath();
          ctx.moveTo(px + dxOff, py + 15);
          ctx.lineTo(px + dxOff, py + 15 + len);
          ctx.stroke();
        }
      }
    } else if (
      y === 0 &&
      (x === 1 || x === width - 2) &&
      (isCursedWing || room.floorStyle === 'stone') &&
      !isTopWallTileOccupied(room, x, 0)
    ) {
      // Curved organic corner cobwebs
      ctx.save();
      ctx.strokeStyle = 'rgba(210, 205, 195, 0.22)';
      ctx.lineWidth = 0.85;
      const sx = x === 1 ? px + 2 : px + TILE_SIZE - 2;
      const dir = x === 1 ? 1 : -1;
      for (const r of [6, 10, 14]) {
        ctx.beginPath();
        ctx.moveTo(sx, py + 6 + r);
        ctx.quadraticCurveTo(sx + dir * r * 0.55, py + 6 + r * 0.55, sx + dir * r, py + 6);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(sx, py + 6);
      ctx.lineTo(sx + dir * 13, py + 15);
      ctx.moveTo(sx, py + 6);
      ctx.lineTo(sx + dir * 8, py + 19);
      ctx.stroke();
      ctx.restore();
    }
  };

  const lipOuter = isMorningHome ? '#a16f48' : isLakeSchool ? '#333a46' : isSchoolInterior ? '#4b4742' : '#3a322d';
  const lipInner = isMorningHome ? '#8d5b37' : isLakeSchool ? '#232831' : isSchoolInterior ? '#2b2927' : '#26201c';

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const isPerimeter = x === 0 || x === width - 1 || y === 0 || y === height - 1;
      const inCutout = !isPerimeter && isTileInCutout(room, x, y);
      if (!isPerimeter && !inCutout) continue;

      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      const h = tileHash(x, y, 19);

      if (y === 0) {
        if (isWalkableInteriorTile(room, x, 1)) {
          drawUpperWallTile(x, y, px, py, h);
        } else {
          ctx.fillStyle = isMorningHome ? '#bfa992' : '#050404';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }
        continue;
      }

      if (inCutout) {
        if (isWalkableInteriorTile(room, x, y + 1)) {
          drawUpperWallTile(x, y, px, py, h);
          continue;
        }
        ctx.fillStyle = isMorningHome ? '#bfa992' : '#050404';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (isWalkableInteriorTile(room, x + 1, y)) {
          ctx.fillStyle = lipOuter;
          ctx.fillRect(px + TILE_SIZE - 8, py, 8, TILE_SIZE);
          ctx.fillStyle = lipInner;
          ctx.fillRect(px + TILE_SIZE - 5, py, 3, TILE_SIZE);
          ctx.fillStyle = WOOD_INK;
          ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
        }
        if (isWalkableInteriorTile(room, x - 1, y)) {
          ctx.fillStyle = lipOuter;
          ctx.fillRect(px, py, 8, TILE_SIZE);
          ctx.fillStyle = lipInner;
          ctx.fillRect(px + 2, py, 3, TILE_SIZE);
          ctx.fillStyle = WOOD_INK;
          ctx.fillRect(px, py, 2, TILE_SIZE);
        }
        if (isWalkableInteriorTile(room, x, y - 1)) {
          ctx.fillStyle = lipOuter;
          ctx.fillRect(px, py, TILE_SIZE, 8);
          ctx.fillStyle = lipInner;
          ctx.fillRect(px, py + 2, TILE_SIZE, 3);
          ctx.fillStyle = WOOD_INK;
          ctx.fillRect(px, py, TILE_SIZE, 2);
        }
        continue;
      }

      // Perimeter cutaway wall borders
      ctx.fillStyle = isMorningHome ? '#bfa992' : '#050404';
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      if (x === 0 && (isWalkableInteriorTile(room, 1, y) || (y === 0 && isWalkableInteriorTile(room, 1, 1)))) {
        ctx.fillStyle = lipOuter;
        ctx.fillRect(px + TILE_SIZE - 8, py, 8, TILE_SIZE);
        ctx.fillStyle = lipInner;
        ctx.fillRect(px + TILE_SIZE - 5, py, 3, TILE_SIZE);
        ctx.fillStyle = WOOD_INK;
        ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
      } else if (x === width - 1 && isWalkableInteriorTile(room, width - 2, y)) {
        ctx.fillStyle = lipOuter;
        ctx.fillRect(px, py, 8, TILE_SIZE);
        ctx.fillStyle = lipInner;
        ctx.fillRect(px + 2, py, 3, TILE_SIZE);
        ctx.fillStyle = WOOD_INK;
        ctx.fillRect(px, py, 2, TILE_SIZE);
      }
      if (y === height - 1 && isWalkableInteriorTile(room, x, height - 2)) {
        ctx.fillStyle = lipOuter;
        ctx.fillRect(px, py, TILE_SIZE, 8);
        ctx.fillStyle = lipInner;
        ctx.fillRect(px, py + 2, TILE_SIZE, 3);
        ctx.fillStyle = WOOD_INK;
        ctx.fillRect(px, py, TILE_SIZE, 2);
        ctx.fillRect(px, py + 6, TILE_SIZE, 2);
      }
    }
  }

  // Span-wide horror wall graffiti decals
  if (!isMorningHome && !room.isSafeRoom && width >= 8) {
    for (let gx = 2; gx <= width - 5; gx++) {
      if (
        isWalkableInteriorTile(room, gx, 1) &&
        isWalkableInteriorTile(room, gx + 1, 1) &&
        !isTopWallTileOccupied(room, gx, 0) &&
        !isTopWallTileOccupied(room, gx + 1, 0)
      ) {
        const showHeavenGraffiti =
          room.id === 'basement' ||
          room.id === 'fg_basement_traps' ||
          room.id === 'rc_chapel' ||
          room.id === 'classroom' ||
          room.id === 'es2_boiler_annex' ||
          room.id === 'es4_basement' ||
          room.id === 'ls_f1_lab' ||
          room.id === 'wl_boiler_basement';
        if (showHeavenGraffiti) {
          drawWallGraffitiText(
            ctx,
            (gx + 1) * TILE_SIZE,
            8,
            ['Welcome', '2 Heaven'],
            'rgba(18, 12, 12, 0.88)',
            0.6
          );
          break;
        } else if (isCursedWing && tileHash(width, height, 55) > 0.45) {
          drawWallGraffitiText(
            ctx,
            (gx + 1) * TILE_SIZE,
            10,
            ['NO EXIT'],
            'rgba(105, 16, 16, 0.82)',
            0.5
          );
          break;
        }
      }
    }
  }
}

export function drawRealisticDoor(
  ctx: CanvasRenderingContext2D,
  door: RoomDoor,
  room: RoomDefinition,
  state: RenderState
) {
  const dx = door.x * TILE_SIZE;
  const dy = door.y * TILE_SIZE;
  const dw = door.w * TILE_SIZE;
  const dh = door.h * TILE_SIZE;
  const isLakeSchool = room.id.startsWith('ls_') || room.id.startsWith('secret_ls_');
  const isMorningHome = room.id.startsWith('es5_home_');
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
    outlinedBox(ctx, dx + 1, dy + 1, dw - 2, dh - 2, '#9c6b43', WOOD_INK, '#c08a5b');
    outlinedBox(ctx, dx + 5, dy + 5, dw - 10, dh - 10, '#f5efe6', '#78350f', '#ffffff');
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(dx + dw - 9, dy + dh / 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (door.y === 1 || (door.y > 1 && isTileInCutout(room, door.x, door.y - 1))) {
    // Tall 2.5D School Painted Doorway + Bulkhead Wall Lamp above transom
    const frameTop = dy - 34;
    const frameH = dh + 28;
    const frameCol = isLakeSchool ? '#3e4858' : '#4d3424';
    const leafTop = isLakeSchool ? '#313b4a' : '#442919';
    const leafBot = isLakeSchool ? '#1f2631' : '#2b180e';

    // Rounded door casing
    outlinedBox(ctx, dx + 2, frameTop, dw - 4, frameH, frameCol, WOOD_INK, isLakeSchool ? '#64748b' : '#714d35');

    // Painted door leaf gradient
    const leafGrad = ctx.createLinearGradient(0, frameTop + 6, 0, frameTop + frameH - 4);
    leafGrad.addColorStop(0, leafTop);
    leafGrad.addColorStop(1, leafBot);
    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    ctx.roundRect(dx + 8, frameTop + 6, dw - 16, frameH - 10, 2);
    ctx.fill();
    ctx.strokeStyle = WOOD_INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Recessed door panels
    const panelFill = isLakeSchool ? '#202630' : '#25150c';
    ctx.fillStyle = panelFill;
    ctx.beginPath();
    ctx.roundRect(dx + 12, frameTop + 10, dw - 24, Math.max(8, (frameH - 22) * 0.4), 1.5);
    ctx.roundRect(
      dx + 12,
      frameTop + 13 + (frameH - 22) * 0.45,
      dw - 24,
      Math.max(8, (frameH - 22) * 0.36),
      1.5
    );
    ctx.fill();

    // Sculpted brass/steel lever doorknob
    ctx.fillStyle = isLocked ? '#ef4444' : '#e2c170';
    ctx.beginPath();
    ctx.roundRect(dx + dw - 16, frameTop + frameH * 0.55, 6, 2.8, 1.4);
    ctx.fill();

    // Threshold sill
    ctx.fillStyle = isLocked ? '#7f1d1d' : '#261a12';
    ctx.fillRect(dx + 8, dy + dh - 7, dw - 16, 4);

    // Warm industrial bulkhead emergency lamp mounted centered above doorway
    drawWallBulkheadLight(ctx, dx + dw / 2, frameTop - 6, Boolean(isLocked), state.timeSec, isMorningHome);

    if (isLakeSchool && door.id === 'ls_f4_to_f5') {
      const ok = state.unlockedFlags.has('ls_f4_code_unlocked');
      ctx.fillStyle = ok ? '#22c55e' : '#ef4444';
      ctx.beginPath();
      ctx.arc(dx + 7, frameTop + 18, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (door.y >= room.height - 2) {
    ctx.fillStyle = '#050404';
    ctx.fillRect(dx + 2, dy + dh - 14, dw - 4, 24);
    ctx.fillStyle = isLakeSchool ? '#2e3642' : '#302117';
    ctx.fillRect(dx + 2, dy + dh - 14, 5, 22);
    ctx.fillRect(dx + dw - 7, dy + dh - 14, 5, 22);
    ctx.fillStyle = isLocked ? '#7f1d1d' : '#221710';
    ctx.fillRect(dx + 7, dy + dh - 10, dw - 14, 4);
  } else if (isLakeSchool) {
    outlinedBox(ctx, dx, dy, dw, dh, '#1e242c', WOOD_INK, '#3b4452');
    outlinedBox(
      ctx,
      dx + 4,
      dy + 4,
      dw - 8,
      dh - 8,
      door.secretFlag ? '#2d3440' : '#242b36',
      isLocked ? '#991b1b' : '#4b5563'
    );
    const gw = dw >= dh ? dw * 0.44 : dw - 14;
    const gh = dw >= dh ? dh - 16 : dh * 0.44;
    const gx = dx + dw / 2 - gw / 2;
    const gy = dy + 7;
    ctx.fillStyle = isLocked ? 'rgba(153, 27, 27, 0.45)' : 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 2);
    ctx.fill();
  } else {
    outlinedBox(
      ctx,
      dx + 2,
      dy + 2,
      dw - 4,
      dh - 4,
      door.secretFlag ? '#38281c' : '#2b1c14',
      WOOD_INK,
      isLocked ? '#991b1b' : '#573c2a'
    );
    if (dh >= 32) {
      ctx.fillStyle = 'rgba(130, 148, 165, 0.2)';
      ctx.beginPath();
      ctx.roundRect(dx + 7, dy + 6, dw - 14, Math.max(8, dh * 0.28), 2);
      ctx.fill();
      ctx.fillStyle = '#1e130c';
      ctx.beginPath();
      ctx.roundRect(dx + 7, dy + dh * 0.42, dw - 14, Math.max(8, dh - dh * 0.56), 2);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(dx + dw - 9, dy + dh * 0.54, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#070505';
      ctx.fillRect(dx + 7, dy + 7, dw - 14, dh - 14);
    }
    ctx.fillStyle = isLocked ? 'rgba(185, 28, 28, 0.45)' : 'rgba(168, 132, 92, 0.28)';
    ctx.fillRect(dx + 7, dy + dh - 6, dw - 14, 3);
  }

  if (door.plaque) {
    const labelY = door.y === 1 ? dy - 16 : dy + dh / 2;
    const badgeW = Math.max(22, door.plaque.length * 6.8 + 10);
    const bx = dx + dw / 2 - badgeW / 2;
    const by = labelY - 7;
    ctx.save();
    ctx.fillStyle = isMorningHome ? '#fef3c7' : isLocked ? '#450a0a' : '#1b1410';
    ctx.beginPath();
    ctx.roundRect(bx, by, badgeW, 13, 3);
    ctx.fill();
    ctx.strokeStyle = isMorningHome ? '#d97706' : isLocked ? '#dc2626' : '#785a40';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = isMorningHome ? '#78350f' : '#e2d7c5';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(door.plaque, dx + dw / 2, labelY + 0.5);
    ctx.restore();
  }
}

export function drawRealisticProp(
  ctx: CanvasRenderingContext2D,
  prop: WorldProp,
  state: RenderState
) {
  const x = prop.x * TILE_SIZE;
  const y = prop.y * TILE_SIZE;
  const w = prop.w * TILE_SIZE;
  const h = prop.h * TILE_SIZE;
  const isLakeSchool = state.room.id.startsWith('ls_') || state.room.id.startsWith('secret_ls_');
  const lsCurseActive = isLakeSchool && !state.unlockedFlags.has('ls_curse_broken');

  switch (prop.type) {
    case 'carpet': {
      pxRect(ctx, x, y, w, h, WOOD_INK);
      const baseBg = isLakeSchool ? '#1f2836' : '#3a0b0e';
      const chevA = isLakeSchool ? '#2f3d52' : '#571216';
      const chevB = isLakeSchool ? '#425573' : '#73191e';
      pxRect(ctx, x + 2, y + 2, w - 4, h - 4, baseBg);
      pxRect(ctx, x + 4, y + 4, w - 8, h - 8, chevA);
      for (let cy = y + 6; cy < y + h - 8; cy += 14) {
        for (let cx = x + 6; cx < x + w - 14; cx += 24) {
          pxRect(ctx, cx, cy + 4, 8, 4, chevB);
          pxRect(ctx, cx + 6, cy + 1, 8, 4, chevB);
          pxRect(ctx, cx + 12, cy + 4, 8, 4, chevB);
          pxRect(ctx, cx + 16, cy + 7, 6, 3, baseBg);
        }
      }
      pxRect(ctx, x + 3, y + 3, w - 6, 2, isLakeSchool ? '#64748b' : '#8a2b2b');
      pxRect(ctx, x + 3, y + h - 5, w - 6, 2, isLakeSchool ? '#64748b' : '#8a2b2b');
      break;
    }
    case 'bloodstain': {
      ctx.fillStyle = 'rgba(92, 12, 14, 0.84)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.45, y + h * 0.5, w * 0.34, h * 0.24, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(145, 22, 24, 0.58)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.42, y + h * 0.48, w * 0.2, h * 0.14, 0.2, 0, Math.PI * 2);
      ctx.fill();
      pxRect(ctx, x + w * 0.72, y + h * 0.62, 6, 4, 'rgba(110, 20, 20, 0.75)');
      break;
    }
    case 'window_moon': {
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, isLakeSchool ? '#182433' : '#141a26', WOOD_INK, '#475569');
      const moonShift = 0.32 + 0.08 * Math.sin(state.timeSec * 1.4 + prop.x);
      pxRect(ctx, x + 8, y + 8, w - 16, h - 16, `rgba(147, 175, 205, ${moonShift})`);
      pxRect(ctx, x + w / 2 - 2, y + 6, 4, h - 12, '#241c17');
      pxRect(ctx, x + 6, y + h / 2 - 2, w - 12, 4, '#241c17');
      pxRect(ctx, x + 11, y + 11, 6, 2, 'rgba(255,255,255,0.45)');
      const moteX = x + 12 + ((state.timeSec * 7 + prop.x * 11) % Math.max(8, w - 24));
      const moteY = y + 12 + Math.sin(state.timeSec * 2 + prop.y) * 4;
      pxRect(ctx, moteX, moteY, 2, 2, 'rgba(224, 242, 254, 0.6)');
      break;
    }
    case 'desk':
    case 'director_desk':
    case 'reception_desk': {
      const isFancy = prop.type !== 'desk';
      softDropShadow(ctx, x + 3, y + 4, w - 6, h - 5);
      pxRect(ctx, x + 6, y + h - 9, 3, 7, '#1b1d22');
      pxRect(ctx, x + w - 9, y + h - 9, 3, 7, '#1b1d22');
      const topFill = isLakeSchool ? (isFancy ? '#756654' : '#8d7a64') : isFancy ? '#593319' : '#6e4528';
      const frontFill = isLakeSchool ? '#343b45' : '#2e1a0e';
      beveledBox(ctx, x + 3, y + 4, w - 6, h - 8, topFill, frontFill, WOOD_INK, '#a38768', 0.36);
      pxRect(ctx, x + 7, y + h - 13, w - 14, 5, '#140c08');
      pxRect(ctx, x + 8, y + 7, 14, 10, WOOD_INK);
      pxRect(ctx, x + 9, y + 8, 6, 8, '#ded7c8');
      pxRect(ctx, x + 15, y + 8, 6, 8, '#d4ccb9');
      pxRect(ctx, x + 10, y + 10, 4, 1, '#524b42');
      pxRect(ctx, x + 10, y + 12, 4, 1, '#524b42');
      pxRect(ctx, x + 16, y + 11, 4, 1, '#524b42');
      pxRect(ctx, x + 24, y + 10, 7, 2, '#b91c1c');
      if (isFancy) {
        pxRect(ctx, x + w / 2 - 12, y + 7, 24, 12, '#143326');
        pxRect(ctx, x + w - 22, y + 7, 10, 10, WOOD_INK);
        pxRect(ctx, x + w - 21, y + 8, 8, 5, '#15803d');
        pxRect(ctx, x + w - 19, y + 13, 4, 3, '#d97706');
      }
      break;
    }
    case 'desk_overturned': {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(0.28);
      pxRect(ctx, -w * 0.44, -h * 0.37, w * 0.88, h * 0.74, WOOD_INK);
      pxRect(ctx, -w * 0.41, -h * 0.34, w * 0.82, h * 0.68, isLakeSchool ? '#6e5e4b' : '#452917');
      pxRect(ctx, -w * 0.34, -h * 0.24, 8, 4, '#24272e');
      pxRect(ctx, w * 0.22, h * 0.16, 8, 4, '#24272e');
      ctx.restore();
      break;
    }
    case 'chair': {
      softDropShadow(ctx, x + 10, y + 8, w - 20, h - 14, 0.38);
      pxRect(ctx, x + 14, y + h - 12, 2, 6, '#1f232b');
      pxRect(ctx, x + w - 16, y + h - 12, 2, 6, '#1f232b');
      beveledBox(
        ctx,
        x + 12,
        y + 13,
        w - 24,
        h - 22,
        isLakeSchool ? '#525c6b' : '#634025',
        isLakeSchool ? '#2f3640' : '#3a2314',
        WOOD_INK,
        '#7d5436',
        0.3
      );
      outlinedBox(ctx, x + 12, y + 6, w - 24, 9, isLakeSchool ? '#2f3640' : '#3a2314', WOOD_INK);
      pxRect(ctx, x + 15, y + 9, w - 30, 2, '#120d0a');
      break;
    }
    case 'chalkboard': {
      if (isLakeSchool) {
        outlinedBox(ctx, x + 2, y + 4, w - 4, h - 8, '#64748b', WOOD_INK, '#94a3b8');
        pxRect(ctx, x + 5, y + 7, w - 10, h - 15, '#cbd5e1');
        pxRect(ctx, x + 5, y + h - 9, w - 10, 3, '#475569');
        pxRect(ctx, x + 12, y + 12, w * 0.38, 2, 'rgba(37, 99, 235, 0.55)');
        pxRect(ctx, x + 12, y + 18, w * 0.26, 2, 'rgba(30, 41, 59, 0.4)');
        pxRect(ctx, x + w * 0.65, y + h - 10, 8, 2, '#dc2626');
        if (lsCurseActive) {
          ctx.strokeStyle = '#991b1b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 14, y + 22);
          ctx.lineTo(x + w - 18, y + 26);
          ctx.stroke();
        }
      } else {
        outlinedBox(ctx, x + 2, y + 4, w - 4, h - 8, '#4a2610', WOOD_INK, '#693718');
        pxRect(ctx, x + 6, y + 8, w - 12, h - 17, '#152b21');
        pxRect(ctx, x + 6, y + h - 9, w - 12, 3, '#5c3318');
        pxRect(ctx, x + 14, y + h - 10, 6, 2, '#e2ddd2');
        pxRect(ctx, x + 24, y + h - 10, 10, 3, '#29221d');
        pxRect(ctx, x + 12, y + 13, w * 0.35, 2, 'rgba(225, 220, 208, 0.42)');
        pxRect(ctx, x + 12, y + 18, w * 0.24, 2, 'rgba(225, 220, 208, 0.32)');
        pxRect(ctx, x + w * 0.68, y + 12, 12, 10, 'rgba(225, 220, 208, 0.28)');
        pxRect(ctx, x + w * 0.42, y + 22, w * 0.36, 2, '#991b1b');
      }
      break;
    }
    case 'bookshelf':
    case 'bookshelf_secret': {
      // Rich 2.5D tall wooden bookshelf packed with colorful spines (matching reference #3!)
      softDropShadow(ctx, x + 2, y + 4, w - 4, h - 4);
      beveledBox(
        ctx,
        x + 2,
        y + 1,
        w - 4,
        h - 3,
        isLakeSchool ? '#3b4554' : '#57331d',
        isLakeSchool ? '#272f3b' : '#3d2212',
        WOOD_INK,
        '#78492d',
        0.16
      );
      pxRect(ctx, x + 5, y + 6, w - 10, h - 13, '#0b0908');
      const shelf1Y = y + Math.floor(h * 0.36);
      const shelf2Y = y + Math.floor(h * 0.66);
      pxRect(ctx, x + 4, shelf1Y, w - 8, 3, '#633a22');
      pxRect(ctx, x + 4, shelf2Y, w - 8, 3, '#633a22');
      const cols = Math.floor((w - 10) / 7);
      const bookColors = ['#b91c1c', '#2563eb', '#eab308', '#15803d', '#64748b', '#9a3412', '#e2e8f0'];
      for (let i = 0; i < cols; i++) {
        const isSecret = prop.type === 'bookshelf_secret' && i === Math.floor(cols / 2);
        const col = isSecret ? '#ef4444' : bookColors[(i + Math.floor(prop.x)) % bookColors.length];
        const col2 = bookColors[(i * 3 + 2) % bookColors.length];
        const hOff = (i * 3) % 4;
        pxRect(ctx, x + 6 + i * 7, y + 7 + hOff, 5, Math.max(4, shelf1Y - y - 7 - hOff), col);
        pxRect(ctx, x + 6 + ((i + 1) % cols) * 7, shelf1Y + 4 + (hOff % 3), 5, Math.max(4, shelf2Y - shelf1Y - 4 - (hOff % 3)), col2);
        if (i % 3 !== 2) {
          pxRect(ctx, x + 6 + ((i + 2) % cols) * 7, shelf2Y + 4, 5, Math.max(4, y + h - 9 - shelf2Y - 4), col);
        }
      }
      if (w >= 40) {
        pxRect(ctx, x + w / 2 - 5, y - 4, 10, 8, WOOD_INK);
        pxRect(ctx, x + w / 2 - 4, y - 3, 8, 6, '#94a3b8');
        pxRect(ctx, x + w / 2 - 1, y - 1, 2, 2, '#0f172a');
      }
      break;
    }
    case 'locker':
    case 'locker_hide':
    case 'locker_secret': {
      const isHide = prop.type === 'locker_hide';
      const isSecret = prop.type === 'locker_secret';
      softDropShadow(ctx, x + 3, y + 4, w - 6, h - 4);
      const bodyGrad = ctx.createLinearGradient(x + 4, y + 2, x + 4, y + h - 2);
      bodyGrad.addColorStop(0, isHide ? '#54647a' : '#3a4556');
      bodyGrad.addColorStop(1, isHide ? '#2e3847' : '#202732');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 2, w - 8, h - 4, 3);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Top highlight lip
      ctx.fillStyle = isHide ? 'rgba(186, 230, 253, 0.2)' : 'rgba(226, 232, 240, 0.12)';
      ctx.fillRect(x + 6, y + 3, w - 12, 2);

      const cols = Math.max(1, Math.round(prop.w));
      const bayW = (w - 8) / cols;
      for (let b = 0; b < cols; b++) {
        const bx = x + 4 + b * bayW;
        if (b > 0) {
          ctx.fillStyle = WOOD_INK;
          ctx.fillRect(bx - 1, y + 4, 2, h - 8);
        }
        // Louver vents
        ctx.fillStyle = '#090c12';
        for (let v = 0; v < 3; v++) {
          ctx.beginPath();
          ctx.roundRect(bx + 5, y + 7 + v * 4, Math.max(8, bayW - 10), 2, 1);
          ctx.fill();
        }
        // Nameplate
        ctx.fillStyle = '#a89b82';
        ctx.beginPath();
        ctx.roundRect(bx + bayW / 2 - 4, y + 21, 8, 4, 1);
        ctx.fill();
        // Door handle recess
        ctx.fillStyle = isHide ? '#f59e0b' : isSecret ? '#f87171' : '#94a3b8';
        ctx.beginPath();
        ctx.roundRect(bx + bayW - 9, y + h / 2 - 4, 3.5, 8, 1.2);
        ctx.fill();
      }
      if (isHide) {
        ctx.fillStyle = '#06080c';
        ctx.fillRect(x + w - 9, y + 5, 3, h - 10);
      }
      break;
    }
    case 'lab_table': {
      floorDropShadow(ctx, x + 4, y + 4, w - 8, h - 6);
      beveledBox(ctx, x + 4, y + 4, w - 8, h - 8, '#262e38', '#181d24', WOOD_INK, '#434d5c', 0.28);
      pxRect(ctx, x + w - 34, y + 9, 20, 14, '#090b0f');
      pxRect(ctx, x + w - 26, y + 6, 4, 5, '#cbd5e1');
      pxRect(ctx, x + 10, y + 10, 28, 4, '#473020');
      pxRect(ctx, x + 13, y + 14, 5, 11, '#10b981');
      pxRect(ctx, x + 21, y + 15, 5, 10, '#60a5fa');
      pxRect(ctx, x + 29, y + 14, 5, 11, '#b91c1c');
      const bubOff = Math.round((state.timeSec * 8) % 7);
      pxRect(ctx, x + 15, y + 23 - bubOff, 2, 2, '#a7f3d0');
      pxRect(ctx, x + 31, y + 22 - ((bubOff + 3) % 7), 2, 2, '#fca5a5');
      pxRect(ctx, x + w / 2 - 4, y + 11, 8, 15, '#94a3b8');
      pxRect(ctx, x + w / 2 - 7, y + 23, 14, 3, '#334155');
      break;
    }
    case 'specimen_jar': {
      outlinedBox(ctx, x + 8, y + 8, w - 16, h - 16, '#1e242b', WOOD_INK, '#475569');
      pxRect(ctx, x + w / 2 - 9, y + 9, 18, 4, '#64748b');
      pxRect(ctx, x + w / 2 - 8, y + 13, 16, h - 24, 'rgba(74, 140, 110, 0.52)');
      pxRect(ctx, x + w / 2 - 6, y + 15, 3, h - 28, 'rgba(220, 245, 235, 0.25)');
      pxRect(ctx, x + w / 2 - 3, y + h / 2 - 3, 6, 8, '#991b1b');
      const jBub = (state.timeSec * 10 + prop.x * 5) % Math.max(8, h - 28);
      pxRect(ctx, x + w / 2 + 2, y + h - 14 - jBub, 2, 2, 'rgba(167, 243, 208, 0.85)');
      break;
    }
    case 'skeleton': {
      pxRect(ctx, x + 14, y + h - 10, w - 28, 6, '#334155');
      pxRect(ctx, x + w / 2 - 1, y + 6, 2, h - 14, '#64748b');
      pxRect(ctx, x + w / 2 - 7, y + 8, 14, 13, WOOD_INK);
      pxRect(ctx, x + w / 2 - 5, y + 10, 10, 9, '#d6cfc2');
      pxRect(ctx, x + w / 2 - 4, y + 13, 3, 3, INK);
      pxRect(ctx, x + w / 2 + 1, y + 13, 3, 3, INK);
      pxRect(ctx, x + w / 2 - 2, y + 21, 4, 24, '#bfb8ab');
      pxRect(ctx, x + w / 2 - 9, y + 24, 18, 3, '#d6cfc2');
      pxRect(ctx, x + w / 2 - 8, y + 29, 16, 3, '#d6cfc2');
      pxRect(ctx, x + w / 2 - 6, y + 34, 12, 3, '#bfb8ab');
      pxRect(ctx, x + w / 2 - 7, y + 39, 14, 4, '#d6cfc2');
      break;
    }
    case 'piano': {
      floorDropShadow(ctx, x + 4, y + 4, w - 8, h - 6);
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#141112', WOOD_INK, '#3d3330');
      pxRect(ctx, x + w / 2 - 14, y + 9, 28, 12, '#e6dfd3');
      pxRect(ctx, x + w / 2 - 11, y + 12, 9, 2, '#52525b');
      pxRect(ctx, x + w / 2 + 2, y + 12, 9, 2, '#52525b');
      pxRect(ctx, x + 10, y + h - 22, w - 20, 12, '#e5dfd3');
      for (let k = 14; k < w - 18; k += 8) {
        if ((k / 8) % 7 !== 3) {
          pxRect(ctx, x + k, y + h - 22, 4, 7, '#09090b');
        }
      }
      pxRect(ctx, x + w / 2 - 7, y + h - 6, 3, 3, '#d97706');
      pxRect(ctx, x + w / 2 + 4, y + h - 6, 3, 3, '#d97706');
      break;
    }
    case 'music_stand': {
      pxRect(ctx, x + w / 2 - 2, y + 22, 4, h - 26, '#27272a');
      outlinedBox(ctx, x + 12, y + 10, w - 24, 15, '#383430', WOOD_INK);
      pxRect(ctx, x + 15, y + 13, w - 30, 10, '#dfd8ca');
      pxRect(ctx, x + 17, y + 16, w - 34, 2, '#52525b');
      break;
    }
    case 'bed': {
      floorDropShadow(ctx, x + 6, y + 6, w - 12, h - 8);
      outlinedBox(ctx, x + 6, y + 4, w - 12, h - 8, '#4a4d52', WOOD_INK, '#787d85');
      pxRect(ctx, x + 10, y + 10, w - 20, h - 20, '#c7c1b5');
      pxRect(ctx, x + 13, y + 13, w - 26, 15, '#e5dfd3');
      pxRect(ctx, x + 15, y + 24, w - 30, 2, '#a39c90');
      pxRect(ctx, x + 10, y + h * 0.44, w - 20, h * 0.46, '#631d1d');
      pxRect(ctx, x + 10, y + h * 0.44, w - 20, 4, '#ded8cc');
      break;
    }
    case 'medicine_cabinet': {
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#b8b5ad', WOOD_INK, '#dedad2');
      pxRect(ctx, x + 9, y + 9, w - 18, h - 18, '#2b333b');
      pxRect(ctx, x + 12, y + 14, 7, 10, '#e5dfd3');
      pxRect(ctx, x + 22, y + 15, 6, 9, '#b45309');
      pxRect(ctx, x + w / 2 - 2, y + 11, 4, 14, '#991b1b');
      pxRect(ctx, x + w / 2 - 7, y + 16, 14, 4, '#991b1b');
      break;
    }
    case 'mirror': {
      outlinedBox(ctx, x + 6, y + 4, w - 12, h - 8, '#362519', WOOD_INK, '#5c412d');
      pxRect(ctx, x + 10, y + 8, w - 20, h - 16, '#7a838c');
      pxRect(ctx, x + 12, y + 10, 6, h - 24, 'rgba(220,230,240,0.3)');
      break;
    }
    case 'portrait':
    case 'portrait_secret': {
      outlinedBox(ctx, x + 6, y + 4, w - 12, h - 8, '#542d14', WOOD_INK, '#854d27');
      pxRect(ctx, x + 11, y + 8, w - 22, h - 16, '#171312');
      pxRect(ctx, x + w / 2 - 6, y + h / 2 - 7, 12, 14, '#5c1818');
      pxRect(ctx, x + w / 2 - 3, y + h / 2 - 9, 6, 7, '#a89f91');
      break;
    }
    case 'school_photo_wall': {
      // Wall-mounted strip on the room's perimeter row; actors cannot walk onto this tile.
      // Three faded class photos show the same missing pupil in every decade.
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 4, '#2a211d', WOOD_INK, '#70543b');
      const margin = 9;
      const gap = 6;
      const photoInsetY = h <= TILE_SIZE ? 4 : 10;
      const photoY = y + photoInsetY;
      const photoH = h - photoInsetY * 2;
      const photoW = (w - margin * 2 - gap * 2) / 3;
      const backgrounds = ['#77766f', '#59636a', '#6e6663'];
      const uniforms = ['#3b4544', '#5b4340', '#34424a', '#574d3b', '#424042'];
      for (let frame = 0; frame < 3; frame++) {
        const fx = x + margin + frame * (photoW + gap);
        outlinedBox(ctx, fx, photoY, photoW, photoH, '#3c3027', WOOD_INK, '#96734b');
        pxRect(ctx, fx + 4, photoY + 4, photoW - 8, photoH - 8, backgrounds[frame]);
        pxRect(ctx, fx + 5, photoY + 7, photoW - 10, 3, 'rgba(231, 221, 199, 0.16)');
        const students = photoW < 45 ? 3 : 4;
        const step = (photoW - 22) / (students - 1);
        for (let student = 0; student < students; student++) {
          const sx = fx + 9 + student * step;
          const headY = photoY + Math.max(7, Math.round(photoH * 0.18)) + ((student + frame) % 2) * 2;
          const figureH = Math.max(8, Math.round(photoH * 0.43));
          const missingStudent = frame === 2 && student === 2;
          pxRect(ctx, sx, headY, 5, 6, missingStudent ? '#151316' : '#b4a58b');
          pxRect(ctx, sx - 1, headY + 7, 7, figureH, missingStudent ? '#171316' : uniforms[(student + frame) % uniforms.length]);
          pxRect(ctx, sx - 3, headY + 7, 2, 9, missingStudent ? '#171316' : '#72634f');
          pxRect(ctx, sx + 7, headY + 7, 2, 9, missingStudent ? '#171316' : '#72634f');
          if (missingStudent && Math.sin(state.timeSec * 2.2) > 0.15) {
            pxRect(ctx, sx + 1, headY + 2, 1, 1, '#b91c1c');
            pxRect(ctx, sx + 4, headY + 2, 1, 1, '#b91c1c');
          }
        }
        if (frame === 2) {
          // Scratches cross the glass, not the image, so the vandalism catches light.
          ctx.strokeStyle = 'rgba(18, 12, 13, 0.86)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fx + photoW * 0.28, photoY + 10);
          ctx.lineTo(fx + photoW * 0.53, photoY + photoH * 0.52);
          ctx.lineTo(fx + photoW * 0.39, photoY + photoH - 8);
          ctx.moveTo(fx + photoW * 0.69, photoY + 14);
          ctx.lineTo(fx + photoW * 0.57, photoY + photoH * 0.42);
          ctx.stroke();
        }
        pxRect(ctx, fx + photoW / 2 - 8, photoY + photoH - 7, 16, 2, '#a8875c');
      }
      break;
    }
    case 'grandfather_clock': {
      floorDropShadow(ctx, x + 8, y + 4, w - 16, h - 6);
      outlinedBox(ctx, x + 8, y + 4, w - 16, h - 8, '#381e0d', WOOD_INK, '#5c3318');
      const cxClock = x + w / 2;
      pxRect(ctx, cxClock - 8, y + 12, 16, 16, '#d9c598');
      const minAng = state.timeSec * 0.35;
      pxRect(ctx, cxClock - 1, y + 14, 2, 7, WOOD_INK);
      pxRect(
        ctx,
        Math.round(cxClock + Math.cos(minAng) * 3),
        Math.round(y + 20 + Math.sin(minAng) * 3),
        3,
        2,
        '#991b1b'
      );
      pxRect(ctx, cxClock - 6, y + 32, 12, Math.max(8, h - 42), '#17110d');
      const pendSwing = Math.round(Math.sin(state.timeSec * 2.6) * 4);
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cxClock, y + 33);
      ctx.lineTo(cxClock + pendSwing, y + h - 16);
      ctx.stroke();
      pxRect(ctx, cxClock + pendSwing - 3, y + h - 18, 6, 6, '#facc15');
      break;
    }
    case 'trophy_case': {
      floorDropShadow(ctx, x + 4, y + 4, w - 8, h - 6);
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#38271a', WOOD_INK, '#5e442f');
      pxRect(ctx, x + 8, y + 8, w - 16, h - 16, 'rgba(130, 145, 160, 0.24)');
      pxRect(ctx, x + 8, y + h / 2, w - 16, 2, '#5c3d26');
      pxRect(ctx, x + 18, y + 12, 10, 12, '#b47818');
      pxRect(ctx, x + w / 2 - 5, y + 10, 10, 14, '#eab308');
      pxRect(ctx, x + w - 28, y + 12, 10, 12, '#b47818');
      pxRect(ctx, x + w / 2 - 12, y + h / 2 + 5, 24, 9, '#94a3b8');
      const glint = Math.max(0, Math.sin(state.timeSec * 2.5));
      if (glint > 0.72) {
        pxRect(ctx, x + w / 2 - 3, y + 11, 4, 4, `rgba(254, 249, 195, ${(glint - 0.7) * 3})`);
      }
      break;
    }
    case 'bulletin_board': {
      outlinedBox(
        ctx,
        x + 4,
        y + 4,
        w - 8,
        h - 8,
        isLakeSchool ? '#3b434f' : '#572d14',
        WOOD_INK
      );
      pxRect(ctx, x + 8, y + 8, w - 16, h - 16, isLakeSchool ? '#9ca6b3' : '#785028');
      pxRect(ctx, x + 12, y + 12, 14, 16, '#ded7c8');
      pxRect(ctx, x + 18, y + 11, 3, 3, '#dc2626');
      pxRect(ctx, x + 14, y + 34, 16, 18, '#fef3c7');
      pxRect(ctx, x + 20, y + 33, 3, 3, '#dc2626');
      pxRect(ctx, x + 15, y + 58, 12, 14, isLakeSchool && !lsCurseActive ? '#2563eb' : '#991b1b');
      break;
    }
    case 'plant_dead': {
      pxRect(ctx, x + w / 2 - 7, y + h / 2 - 2, 14, 12, '#5c2d17');
      ctx.strokeStyle = '#384023';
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
      outlinedBox(ctx, x + 8, y + 8, w - 16, h - 16, '#141312', WOOD_INK, '#383430');
      for (let gy = y + 14; gy < y + h - 10; gy += 8) {
        pxRect(ctx, x + 11, gy, w - 22, 2, '#47433e');
      }
      break;
    }
    case 'altar': {
      const purified = state.unlockedFlags.has('altar_purified');
      floorDropShadow(ctx, x + 4, y + 4, w - 8, h - 6);
      outlinedBox(ctx, x + 4, y + 6, w - 8, h - 10, '#292320', WOOD_INK, purified ? '#d97706' : '#5e1818');
      pxRect(ctx, x + 10, y + 8, w - 20, h - 14, purified ? '#78350f' : '#5e1313');
      pxRect(ctx, x + 12, y + 8, w - 24, h - 18, purified ? '#d97706' : '#7f1d1d');
      pxRect(ctx, x + w / 2 - 2, y + 10, 4, h - 20, '#eab308');
      pxRect(ctx, x + 14, y + 10, 4, 8, '#ebe3d3');
      pxRect(ctx, x + 15, y + 7, 2, 3, '#f59e0b');
      pxRect(ctx, x + w - 18, y + 10, 4, 8, '#ebe3d3');
      pxRect(ctx, x + w - 17, y + 7, 2, 3, '#f59e0b');
      pxRect(ctx, x + w / 2 - 4, y + h / 2 - 5, 8, 10, purified ? '#fef08a' : '#d97706');
      break;
    }
    case 'crimson_door': {
      outlinedBox(ctx, x + 4, y + 2, w - 8, h - 4, '#182233', WOOD_INK, '#334155');
      pxRect(ctx, x + 7, y + 5, w - 14, h - 8, '#1e293b');
      pxRect(ctx, x + 8, y + h * 0.52, 4, 4, '#eab308');
      const sigX = x + w / 2;
      const sigY = y + h * 0.34;
      pxRect(ctx, sigX - 1, sigY - 9, 2, 3, '#dc2626');
      pxRect(ctx, sigX - 4, sigY - 6, 8, 2, '#dc2626');
      pxRect(ctx, sigX - 6, sigY - 4, 12, 2, '#ef4444');
      pxRect(ctx, sigX - 1, sigY - 2, 2, 10, '#dc2626');
      pxRect(ctx, sigX - 5, sigY + 2, 10, 2, '#dc2626');
      const dripPulse = Math.round(Math.sin(state.timeSec * 2.5) * 1.5);
      pxRect(ctx, x + 5, y + h * 0.56, 3, h * 0.38, '#b91c1c');
      pxRect(ctx, x + w - 8, y + h * 0.5, 3, h * 0.44, '#b91c1c');
      pxRect(ctx, x + 2, y + h - 7, w - 4, 5 + Math.max(0, dripPulse), '#991b1b');
      pxRect(ctx, x + 7, y + h - 4, w - 14, 3, '#ef4444');
      break;
    }
    case 'rooftop_door': {
      outlinedBox(ctx, x + 4, y + 2, w - 8, h - 4, '#272930', WOOD_INK, '#52525b');
      pxRect(ctx, x + 9, y + 8, w - 18, 8, '#475569');
      pxRect(ctx, x + 8, y + h * 0.45, w - 16, 4, '#991b1b');
      break;
    }
    case 'main_gate': {
      outlinedBox(ctx, x + 2, y + 2, 10, h - 4, '#474c54', WOOD_INK, '#6c737d');
      outlinedBox(ctx, x + w - 12, y + 2, 10, h - 4, '#474c54', WOOD_INK, '#6c737d');
      pxRect(ctx, x + 12, y + 10, w - 24, 3, '#1e2026');
      pxRect(ctx, x + 12, y + h - 12, w - 24, 3, '#1e2026');
      for (let gx = x + 16; gx < x + w - 14; gx += 10) {
        pxRect(ctx, gx, y + 4, 3, h - 6, '#343842');
        pxRect(ctx, gx, y + 2, 3, 3, '#94a3b8');
      }
      pxRect(ctx, x + w / 2 - 8, y + h / 2 - 5, 16, 10, '#8a4b14');
      pxRect(ctx, x + w / 2 - 3, y + h / 2 - 2, 6, 4, '#d97706');
      break;
    }
    case 'candle_table': {
      floorDropShadow(ctx, x + 6, y + 6, w - 12, h - 10);
      outlinedBox(ctx, x + 6, y + 6, w - 12, h - 12, '#3b200e', WOOD_INK, '#5e3418');
      pxRect(ctx, x + w / 2 - 3, y + h / 2 - 6, 6, 10, '#ebe3d3');
      const flameBob = Math.round(Math.sin(state.timeSec * 12 + prop.x) * 1.2);
      const flameGlow = ctx.createRadialGradient(x + w / 2, y + h / 2 - 9, 1, x + w / 2, y + h / 2 - 9, 14);
      flameGlow.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
      flameGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = flameGlow;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 - 9, 14, 0, Math.PI * 2);
      ctx.fill();
      pxRect(ctx, x + w / 2 - 2 + flameBob * 0.4, y + h / 2 - 11, 4, 5, '#f59e0b');
      pxRect(ctx, x + w / 2 - 1, y + h / 2 - 10, 2, 3, '#fef08a');
      break;
    }
    case 'crate': {
      // Olive industrial filing cabinet / storage crate (matching reference #2 olive storage aesthetic)
      softDropShadow(ctx, x + 4, y + 4, w - 8, h - 6);
      const isStorageArea =
        state.room.id.includes('basement') ||
        state.room.id.includes('boiler') ||
        state.room.id.includes('archive') ||
        state.room.id.includes('saw') ||
        state.room.id.includes('janitor');
      if (isStorageArea && h >= TILE_SIZE * 0.9) {
        beveledBox(ctx, x + 5, y + 3, w - 10, h - 6, '#576128', '#3e471a', WOOD_INK, '#778538', 0.45);
        pxRect(ctx, x + 9, y + h * 0.56, w - 18, 2, '#1d210b');
        pxRect(ctx, x + w / 2 - 4, y + h * 0.62, 8, 2, '#cbd5e1');
        pxRect(ctx, x + w / 2 - 4, y + h * 0.78, 8, 2, '#cbd5e1');
      } else {
        beveledBox(ctx, x + 4, y + 4, w - 8, h - 8, '#5c3c22', '#3d2716', WOOD_INK, '#7d5432', 0.32);
        ctx.strokeStyle = '#2e1d10';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 7, y + 7);
        ctx.lineTo(x + w - 7, y + h - 7);
        ctx.stroke();
      }
      break;
    }
    case 'rainbow_book': {
      floorDropShadow(ctx, x + 2, y + 2, w - 4, h - 4);
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 4, '#332014', WOOD_INK, '#523421');
      const cols = Math.floor((w - 8) / 8);
      for (let i = 0; i < cols; i++) {
        if (i === Math.floor(cols / 2)) {
          if (state.rainbowBookSpawned) {
            const hue = (state.timeSec * 140) % 360;
            pxRect(ctx, x + 4 + i * 8, y + 4, 8, h - 8, `hsl(${hue}, 85%, 55%)`);
          } else {
            pxRect(ctx, x + 5 + i * 8, y + 6, 7, h - 12, '#140c08');
          }
        } else {
          pxRect(ctx, x + 5 + i * 8, y + 6, 6, h - 12, i % 2 === 0 ? '#475569' : '#6e2c14');
        }
      }
      break;
    }
    case 'smartphone_prop': {
      const picked = state.collectedInteractIds.has('pickup_smartphone');
      outlinedBox(ctx, x + 12, y + 12, w - 24, h - 24, '#27272a', WOOD_INK, '#a855f7');
      if (!picked) {
        const hue = (state.timeSec * 90) % 360;
        pxRect(ctx, x + w / 2 - 10, y + h / 2 - 16, 20, 32, '#09090b');
        pxRect(ctx, x + w / 2 - 8, y + h / 2 - 12, 16, 24, `hsl(${hue}, 85%, 62%)`);
      }
      break;
    }
    case 'boiler': {
      floorDropShadow(ctx, x + 4, y + 4, w - 8, h - 6);
      beveledBox(ctx, x + 4, y + 4, w - 8, h - 8, '#38402e', '#1f241c', WOOD_INK, '#5a664b', 0.4);
      const glow = 0.55 + 0.35 * Math.sin(state.timeSec * 6);
      pxRect(ctx, x + 16, y + h - 22, w - 32, 8, `rgba(220, 38, 38, ${glow})`);
      pxRect(ctx, x + w / 2 - 5, y + 14, 10, 10, '#d9c598');
      break;
    }
    case 'pipe_rack': {
      outlinedBox(ctx, x + 4, y + 10, w - 8, h - 20, '#27272a', WOOD_INK, '#52525b');
      pxRect(ctx, x + 4, y + 14, w - 8, 5, '#64748b');
      pxRect(ctx, x + 4, y + 24, w - 8, 5, '#64748b');
      pxRect(ctx, x + w * 0.25 - 4, y + h / 2 - 4, 8, 8, '#991b1b');
      pxRect(ctx, x + w * 0.75 - 4, y + h / 2 - 4, 8, 8, '#991b1b');
      break;
    }
    case 'statue_secret': {
      floorDropShadow(ctx, x + 8, y + 8, w - 16, h - 10);
      outlinedBox(ctx, x + 8, y + h - 24, w - 16, 20, '#3a3a40', WOOD_INK);
      outlinedBox(ctx, x + w / 2 - 13, y + 12, 26, h - 34, '#525259', WOOD_INK);
      pxRect(ctx, x + 12, y + h - 22, 14, 10, '#14532d');
      break;
    }
    case 'brick_secret': {
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 4, '#291d1a', WOOD_INK, '#57362b');
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 8, y + h / 2 - 6, w - 16, 12);
      break;
    }
    case 'dead_tree': {
      softDropShadow(ctx, x + 6, y + h * 0.65, w - 12, h * 0.28);
      ctx.save();
      ctx.strokeStyle = '#3b2416';
      ctx.lineCap = 'round';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h - 4);
      ctx.quadraticCurveTo(x + w / 2 - 2, y + h * 0.62, x + w / 2 + 1, y + h * 0.42);
      ctx.stroke();

      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h * 0.52);
      ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.34, x + 10, y + 10);
      ctx.moveTo(x + w / 2, y + h * 0.46);
      ctx.quadraticCurveTo(x + w * 0.72, y + h * 0.3, x + w - 10, y + 12);
      ctx.moveTo(x + w / 2, y + h * 0.44);
      ctx.quadraticCurveTo(x + w / 2 - 4, y + 20, x + w / 2 + 4, y + 8);
      ctx.stroke();

      // Subtle bark highlight
      ctx.strokeStyle = '#5c3b26';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 2, y + h - 8);
      ctx.lineTo(x + w / 2 - 1, y + h * 0.48);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'fountain': {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const rOuter = Math.min(w, h) * 0.45;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.arc(cx, cy + 4, rOuter, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#383d45';
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#68707d';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#172330';
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter * 0.78, 0, Math.PI * 2);
      ctx.fill();
      const rip = 0.25 + 0.15 * Math.sin(state.timeSec * 2.5);
      ctx.strokeStyle = `rgba(148, 197, 230, ${rip})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      outlinedBox(ctx, cx - 7, cy - 10, 14, 18, '#4f5561', WOOD_INK, '#7b8291');
      break;
    }
    case 'pew': {
      // Classic wooden school hallway bench / chapel pew (matching reference #1 bench!)
      softDropShadow(ctx, x + 4, y + 6, w - 8, h - 8);
      beveledBox(ctx, x + 4, y + 6, w - 8, h - 12, '#5e3920', '#382112', WOOD_INK, '#7d4d2c', 0.34);
      pxRect(ctx, x + 6, y + 7, w - 12, 5, '#6e4326');
      pxRect(ctx, x + 7, y + 14, w - 14, h - 22, '#2e1a0e');
      pxRect(ctx, x + 4, y + 6, 5, h - 12, '#59341d');
      pxRect(ctx, x + w - 9, y + 6, 5, h - 12, '#59341d');
      break;
    }
    case 'mask_pedestal': {
      outlinedBox(ctx, x + 12, y + 12, w - 24, h - 24, '#272424', WOOD_INK, '#7f1d1d');
      pxRect(ctx, x + w / 2 - 7, y + h / 2 - 10, 14, 20, '#d8d2c7');
      pxRect(ctx, x + w / 2 - 4, y + h / 2 - 4, 3, 3, WOOD_INK);
      pxRect(ctx, x + w / 2 + 1, y + h / 2 - 4, 3, 3, WOOD_INK);
      break;
    }
    case 'stairs_up':
    case 'stairs_down': {
      const up = prop.type === 'stairs_up';
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#171412', WOOD_INK, up ? '#8a5318' : '#4a4f59');
      const treadCount = 6;
      for (let s = 0; s < treadCount; s++) {
        const stepH = (h - 12) / treadCount;
        const stepY = up ? y + 6 + s * stepH : y + h - 6 - (s + 1) * stepH;
        const shade = up ? (s % 2 === 0 ? '#4d4137' : '#362c24') : s % 2 === 0 ? '#32363e' : '#1f2228';
        pxRect(ctx, x + 8, stepY, w - 16, Math.max(3, stepH - 1), shade);
        pxRect(ctx, x + 8, stepY, w - 16, 1, up ? '#8a5c2d' : '#58606e');
      }
      pxRect(ctx, x + 5, y + 4, 4, h - 8, '#5c3418');
      pxRect(ctx, x + w - 9, y + 4, 4, h - 8, '#5c3418');
      pxRect(ctx, x + 5, up ? y + 4 : y + h - 8, 5, 4, '#d97706');
      pxRect(ctx, x + w - 10, up ? y + 4 : y + h - 8, 5, 4, '#d97706');
      break;
    }
    case 'easel_painting':
    case 'easel_secret': {
      pxRect(ctx, x + w / 2 - 3, y + h - 14, 6, 12, '#451a03');
      outlinedBox(ctx, x + 8, y + 8, w - 16, h - 22, '#693414', WOOD_INK);
      pxRect(ctx, x + 12, y + 12, w - 24, h - 30, prop.type === 'easel_secret' ? '#450a0a' : '#241c24');
      pxRect(ctx, x + w / 2 - 6, y + h / 2 - 10, 12, 12, prop.type === 'easel_secret' ? '#dc2626' : '#9f1239');
      break;
    }
    case 'metronome': {
      pxRect(ctx, x + w / 2 - 8, y + 12, 16, h - 22, '#451a03');
      const sway = Math.sin(state.timeSec * 5) * 12;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h - 14);
      ctx.lineTo(x + w / 2 + sway, y + 16);
      ctx.stroke();
      break;
    }
    case 'bunk_bed': {
      floorDropShadow(ctx, x + 6, y + 4, w - 12, h - 8);
      outlinedBox(ctx, x + 6, y + 4, w - 12, h - 8, '#333840', WOOD_INK);
      pxRect(ctx, x + 14, y + 12, 22, h - 24, '#c7c1b5');
      pxRect(ctx, x + 40, y + 10, w - 54, h - 20, '#222833');
      break;
    }
    case 'map_table': {
      floorDropShadow(ctx, x + 4, y + 6, w - 8, h - 10);
      outlinedBox(ctx, x + 4, y + 6, w - 8, h - 12, '#3d220e', WOOD_INK);
      pxRect(ctx, x + 12, y + 12, w - 24, h - 24, '#cfc6b4');
      break;
    }
    case 'council_safe':
    case 'clock_vault': {
      const isVault = prop.type === 'clock_vault';
      outlinedBox(ctx, x + 6, y + 6, w - 12, h - 12, isVault ? '#292422' : '#1e242b', WOOD_INK);
      pxRect(ctx, x + w / 2 - 9, y + h / 2 - 9, 18, 18, isVault ? '#d97706' : '#7a838f');
      pxRect(ctx, x + w / 2 - 3, y + h / 2 - 3, 6, 6, WOOD_INK);
      break;
    }
    case 'mirror_cracked_secret': {
      outlinedBox(ctx, x + 6, y + 4, w - 12, h - 8, '#362519', WOOD_INK);
      pxRect(ctx, x + 10, y + 8, w - 20, h - 16, '#5c646e');
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 10);
      ctx.lineTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w - 12, y + h - 10);
      ctx.stroke();
      break;
    }
    case 'telescope': {
      pxRect(ctx, x + w / 2 - 4, y + h / 2, 8, h / 2 - 6, '#27272a');
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2 - 4);
      ctx.rotate(-0.45);
      pxRect(ctx, -24, -6, 48, 12, '#9a5818');
      pxRect(ctx, 20, -5, 6, 10, '#38bdf8');
      ctx.restore();
      break;
    }
    case 'star_chart': {
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#111824', WOOD_INK, '#475569');
      pxRect(ctx, x + w * 0.25, y + h / 2, 4, 4, '#fde047');
      pxRect(ctx, x + w * 0.5, y + h / 2 - 4, 5, 5, '#fde047');
      pxRect(ctx, x + w * 0.75, y + h / 2 + 2, 4, 4, '#fde047');
      break;
    }
    case 'fuse_box': {
      outlinedBox(ctx, x + 8, y + 8, w - 16, h - 16, '#36363c', WOOD_INK, '#ca8a04');
      pxRect(
        ctx,
        x + w / 2 - 4,
        y + h / 2 - 4,
        8,
        8,
        state.unlockedFlags.has('f4_power_on') ? '#22c55e' : '#dc2626'
      );
      break;
    }
    case 'theater_seat': {
      outlinedBox(ctx, x + 4, y + 6, w - 8, h - 12, '#400c0c', WOOD_INK);
      for (let sx = x + 8; sx < x + w - 20; sx += 32) {
        pxRect(ctx, sx, y + 8, 24, h - 16, '#691414');
      }
      break;
    }
    case 'stage_curtain': {
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 4, '#691414', WOOD_INK);
      for (let cx = x + 8; cx < x + w - 12; cx += 18) {
        pxRect(ctx, cx, y + 4, 7, h - 8, '#3b0a0a');
      }
      break;
    }
    case 'grand_bell': {
      pxRect(ctx, x + 12, y + 6, w - 24, 10, '#27272a');
      ctx.fillStyle = '#783c10';
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 22, y + 18);
      ctx.lineTo(x + w / 2 + 22, y + 18);
      ctx.lineTo(x + w / 2 + 34, y + h - 14);
      ctx.lineTo(x + w / 2 - 34, y + h - 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 'railing': {
      pxRect(ctx, x + 2, y + h / 2 - 4, w - 4, 8, '#3b332d');
      for (let rx = x + 10; rx < x + w - 8; rx += 22) {
        pxRect(ctx, rx, y + 6, 4, h - 12, '#29221e');
      }
      break;
    }
    case 'yumo_corpse': {
      drawYumoFallenSprite(ctx, x + w / 2, y + h / 2);
      break;
    }
    case 'special_fountain': {
      const solved =
        state.unlockedFlags.has('f3_fountain_solved') ||
        state.unlockedFlags.has('es4_f3_fountain_done');
      const cx = x + w / 2;
      const cy = y + h / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, w * 0.45, h * 0.43, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#383d45';
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.44, h * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = solved ? '#38bdf8' : '#68707d';
      ctx.lineWidth = 3;
      ctx.stroke();

      if (solved) {
        ctx.fillStyle = '#0f1722';
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.34, h * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
        pxRect(ctx, cx - 6, cy - 8, 12, 12, '#334155');
      } else {
        const ripple = 0.5 + 0.5 * Math.sin(state.timeSec * 3);
        ctx.fillStyle = `rgba(22, 92, 108, ${0.72 + ripple * 0.18})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * 0.35, h * 0.33, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, w * (0.2 + ripple * 0.08), h * (0.18 + ripple * 0.06), 0, 0, Math.PI * 2);
        ctx.stroke();
        outlinedBox(ctx, cx - 8, cy - 11, 16, 18, '#b8b4ab', WOOD_INK, '#dedad2');
      }
      break;
    }
    case 'sword_pedestal': {
      const taken =
        state.collectedInteractIds.has('fountain_sword') || state.room.id.startsWith('es4_');
      outlinedBox(ctx, x + 12, y + 14, w - 24, h - 20, '#242220', WOOD_INK);
      if (!taken) {
        const hover = Math.sin(state.timeSec * 3.2) * 3;
        const cx = x + w / 2;
        const cy = y + h / 2 + hover;
        pxRect(ctx, cx - 3, cy - 30, 6, 30, '#e2e8f0');
        pxRect(ctx, cx - 11, cy - 2, 22, 4, '#d97706');
        pxRect(ctx, cx - 3, cy + 2, 6, 10, '#693010');
      }
      break;
    }
    case 'knight_guardian': {
      const unlocked = state.unlockedFlags.has('secret_knight_chamber');
      const kx = Math.round(x + w / 2 - (unlocked ? TILE_SIZE * 2 : 0));
      const ky = Math.round(y + h / 2 + 12);
      ctx.save();
      ctx.translate(kx, ky);

      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      pxRect(ctx, -18, 8, 36, 11, WOOD_INK);
      pxRect(ctx, -16, 9, 32, 9, '#3f444d');
      pxRect(ctx, -15, 9, 30, 2, '#6c7482');
      pxRect(ctx, -10, 12, 20, 4, '#78350f');
      pxRect(ctx, -8, 13, 16, 2, '#d97706');

      pxRect(ctx, -10, -2, 8, 12, WOOD_INK);
      pxRect(ctx, -9, -1, 6, 10, '#64748b');
      pxRect(ctx, -8, 1, 2, 7, '#cbd5e1');
      pxRect(ctx, 2, -2, 8, 12, WOOD_INK);
      pxRect(ctx, 3, -1, 6, 10, '#64748b');
      pxRect(ctx, 4, 1, 2, 7, '#cbd5e1');

      pxRect(ctx, -8, -14, 16, 15, WOOD_INK);
      pxRect(ctx, -7, -13, 14, 13, '#7f1d1d');
      pxRect(ctx, -2, -12, 4, 11, '#b45309');
      pxRect(ctx, -11, -15, 22, 3, '#451a03');
      pxRect(ctx, -2, -15, 4, 3, '#eab308');

      pxRect(ctx, -12, -26, 24, 13, WOOD_INK);
      pxRect(ctx, -10, -25, 20, 11, '#6c7585');
      pxRect(ctx, -5, -24, 10, 8, '#94a3b8');
      pxRect(ctx, -1, -24, 2, 8, '#e2e8f0');

      pxRect(ctx, -16, -26, 7, 9, WOOD_INK);
      pxRect(ctx, -15, -25, 5, 7, '#94a3b8');
      pxRect(ctx, -14, -24, 3, 2, '#cbd5e1');
      pxRect(ctx, 9, -26, 7, 9, WOOD_INK);
      pxRect(ctx, 10, -25, 5, 7, '#94a3b8');
      pxRect(ctx, 11, -24, 3, 2, '#cbd5e1');

      pxRect(ctx, -19, -21, 13, 18, WOOD_INK);
      pxRect(ctx, -18, -20, 11, 15, '#94a3b8');
      pxRect(ctx, -16, -18, 7, 11, '#7f1d1d');
      pxRect(ctx, -13, -17, 1, 9, '#facc15');
      pxRect(ctx, -15, -13, 5, 1, '#facc15');
      pxRect(ctx, -16, -5, 7, 3, WOOD_INK);
      pxRect(ctx, -15, -6, 5, 3, '#94a3b8');

      pxRect(ctx, 11, -18, 6, 8, WOOD_INK);
      pxRect(ctx, 12, -17, 4, 6, '#94a3b8');
      pxRect(ctx, 13, -34, 4, 5, '#d97706');
      pxRect(ctx, 14, -29, 2, 7, '#78350f');
      pxRect(ctx, 8, -22, 14, 3, WOOD_INK);
      pxRect(ctx, 9, -21, 12, 2, '#eab308');
      pxRect(ctx, 12, -19, 6, 30, WOOD_INK);
      pxRect(ctx, 13, -19, 4, 29, '#cbd5e1');
      pxRect(ctx, 14, -18, 2, 26, '#f8fafc');

      pxRect(ctx, -6, -29, 12, 4, WOOD_INK);
      pxRect(ctx, -5, -28, 10, 3, '#64748b');

      pxRect(ctx, -4, -49, 9, 4, '#7f1d1d');
      pxRect(ctx, -7, -46, 8, 4, '#b91c1c');
      pxRect(ctx, -9, -43, 5, 4, '#991b1b');
      pxRect(ctx, -3, -47, 5, 2, '#f59e0b');

      pxRect(ctx, -8, -42, 16, 4, WOOD_INK);
      pxRect(ctx, -9, -38, 18, 7, WOOD_INK);
      pxRect(ctx, -7, -31, 14, 4, WOOD_INK);
      pxRect(ctx, -6, -41, 12, 3, '#94a3b8');
      pxRect(ctx, -7, -38, 14, 7, '#7c8594');
      pxRect(ctx, -4, -40, 4, 4, '#e2e8f0');
      pxRect(ctx, -5, -31, 10, 3, '#64748b');

      pxRect(ctx, -6, -36, 12, 1, '#090b10');
      pxRect(ctx, -4, -35, 8, 1, '#090b10');
      pxRect(ctx, -1, -36, 2, 6, '#334155');
      pxRect(ctx, -4, -32, 2, 2, '#090b10');
      pxRect(ctx, 2, -32, 2, 2, '#090b10');
      if (unlocked) {
        pxRect(ctx, -4, -35, 2, 1, '#38bdf8');
        pxRect(ctx, 2, -35, 2, 1, '#38bdf8');
      }

      ctx.restore();
      break;
    }
    case 'past_mirror': {
      const pulse = 0.5 + 0.5 * Math.sin(state.timeSec * 3.5);
      outlinedBox(ctx, x + 10, y + 4, w - 20, h - 8, '#3d332a', WOOD_INK, '#d97706');
      const grad = ctx.createRadialGradient(
        x + w / 2,
        y + h / 2,
        4,
        x + w / 2,
        y + h / 2,
        w * 0.45
      );
      grad.addColorStop(0, `rgba(224, 242, 254, ${0.8 - pulse * 0.2})`);
      grad.addColorStop(0.55, `rgba(56, 189, 248, ${0.42 + pulse * 0.2})`);
      grad.addColorStop(1, '#1e242e');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 16, y + 10, w - 32, h - 20);
      break;
    }
    case 'purification_scroll': {
      const awakened =
        state.unlockedFlags.has('past_5acts_done') || state.room.id.startsWith('es4_');
      outlinedBox(ctx, x + 12, y + 12, w - 24, h - 24, '#292524', WOOD_INK);
      pxRect(ctx, x + w / 2 - 14, y + h / 2 - 10, 28, 20, awakened ? '#e8dcc0' : '#78716c');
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
      const cy = y + h / 2 + Math.sin(state.timeSec * 2.8 + Number(actNum)) * 4;
      ctx.fillStyle = done
        ? 'rgba(148, 163, 184, 0.22)'
        : isLsEcho
          ? 'rgba(56, 189, 248, 0.36)'
          : 'rgba(251, 191, 36, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();
      pxRect(ctx, cx - 5, cy - 5, 10, 10, done ? '#94a3b8' : isLsEcho ? '#bae6fd' : '#fde68a');
      break;
    }
    case 'toilet_stall':
    case 'toilet_stall_secret': {
      const isCracked = prop.type === 'toilet_stall_secret';
      softDropShadow(ctx, x + 3, y + 4, w - 6, h - 5);
      const stallGrad = ctx.createLinearGradient(x + 3, y + 3, x + 3, y + h - 3);
      stallGrad.addColorStop(0, '#2a303a');
      stallGrad.addColorStop(1, '#1a1e26');
      ctx.fillStyle = stallGrad;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 4);
      ctx.fill();
      ctx.strokeStyle = isCracked ? '#991b1b' : '#4a5361';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner dark stall floor + porcelain bowl & cistern
      ctx.fillStyle = '#12151b';
      ctx.beginPath();
      ctx.roundRect(x + 7, y + 7, w - 14, h - 14, 3);
      ctx.fill();

      // Hinged stall door panel
      ctx.fillStyle = '#38414f';
      ctx.beginPath();
      ctx.roundRect(x + 5, y + 9, 7, h - 16, 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(x + 9.5, y + h / 2, 1.6, 0, Math.PI * 2);
      ctx.fill();

      const tx = Math.round(x + w * 0.44);
      const ty = Math.round(y + h * 0.18);
      ctx.fillStyle = '#ded8cc';
      ctx.beginPath();
      ctx.roundRect(tx, ty, 20, 8, 2);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Oval toilet seat + dark interior rim
      ctx.fillStyle = '#ebe6dc';
      ctx.beginPath();
      ctx.ellipse(tx + 10, ty + 18, 8.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e252e';
      ctx.beginPath();
      ctx.ellipse(tx + 10, ty + 19, 5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bathroom_sink': {
      softDropShadow(ctx, x + 4, y + 8, w - 8, h - 9);
      const vanityGrad = ctx.createLinearGradient(x + 4, y + 6, x + 4, y + h - 4);
      vanityGrad.addColorStop(0, '#474f5c');
      vanityGrad.addColorStop(1, '#2a303a');
      ctx.fillStyle = vanityGrad;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 6, w - 8, h - 10, 4);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const basins = Math.max(1, Math.round(prop.w));
      const bw = (w - 14) / basins;
      for (let i = 0; i < basins; i++) {
        const bx = x + 7 + bw * i + bw / 2;
        const by = y + h / 2 + 2;
        ctx.fillStyle = '#ebe6dc';
        ctx.beginPath();
        ctx.ellipse(bx, by, Math.max(7, bw * 0.36), 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(bx, by + 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
        // Chrome faucet
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.roundRect(bx - 2, by - 10, 4, 6, 1.5);
        ctx.fill();
      }
      break;
    }
    case 'cursed_mirror': {
      const broken = state.unlockedFlags.has('ls_curse_broken');
      outlinedBox(ctx, x + 4, y + 3, w - 8, h - 6, '#362519', WOOD_INK);
      pxRect(ctx, x + 8, y + 7, w - 16, h - 14, broken ? '#09090b' : '#737c85');
      if (!broken) {
        const pulse = 0.22 + 0.2 * Math.sin(state.timeSec * 3.8);
        pxRect(ctx, x + 10, y + 9, w - 20, h - 18, `rgba(218, 175, 45, ${pulse})`);
      }
      ctx.strokeStyle = broken ? '#fde68a' : '#991b1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 8);
      ctx.lineTo(x + w * 0.48, y + h / 2 + 4);
      ctx.lineTo(x + w - 14, y + h - 8);
      ctx.stroke();
      break;
    }
    case 'summoning_circle': {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const r = Math.min(w, h) * 0.42;
      ctx.strokeStyle = 'rgba(185, 28, 28, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        pxRect(ctx, cx + Math.cos(a) * r - 3, cy + Math.sin(a) * r - 3, 6, 6, '#f59e0b');
      }
      break;
    }
    case 'lake_gate': {
      const cleared = state.unlockedFlags.has('ls_curse_broken');
      outlinedBox(ctx, x + 2, y + 2, 10, h - 4, '#474c54', WOOD_INK, '#6c737d');
      outlinedBox(ctx, x + w - 12, y + 2, 10, h - 4, '#474c54', WOOD_INK, '#6c737d');
      pxRect(ctx, x + 12, y + 10, w - 24, 3, '#1e2026');
      pxRect(ctx, x + 12, y + h - 12, w - 24, 3, '#1e2026');
      for (let gx = x + 16; gx < x + w - 14; gx += 10) {
        pxRect(ctx, gx, y + 4, 3, h - 6, cleared ? '#34d399' : '#64748b');
        pxRect(ctx, gx, y + 2, 3, 3, cleared ? '#a7f3d0' : '#94a3b8');
      }
      pxRect(ctx, x + w / 2 - 8, y + h / 2 - 5, 16, 10, cleared ? '#10b981' : '#8a4b14');
      break;
    }
    case 'blood_code_wall': {
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 4, '#242930', WOOD_INK);
      pxRect(ctx, x + 6, y + 6, w - 12, h - 12, '#343b45');
      ctx.fillStyle = 'rgba(130, 20, 20, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, y + h * 0.55, w * 0.38, h * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('3  4  5', x + w / 2, y + h / 2 + 1);
      break;
    }
    case 'elevator_shortcut': {
      const open = state.unlockedFlags.has('ls_curse_broken');
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, open ? '#064e3b' : '#1b1d22', WOOD_INK);
      pxRect(ctx, x + 8, y + 12, w / 2 - 9, h - 18, '#2b3038');
      pxRect(ctx, x + w / 2 + 1, y + 12, w / 2 - 9, h - 18, '#2b3038');
      pxRect(ctx, x + w / 2 - 4, y + 6, 8, 5, open ? '#34d399' : '#dc2626');
      break;
    }
    case 'water_fountain': {
      softDropShadow(ctx, x + 6, y + 6, w - 12, h - 6);
      const wfGrad = ctx.createLinearGradient(x + 6, y + 4, x + 6, y + h - 4);
      wfGrad.addColorStop(0, '#788496');
      wfGrad.addColorStop(1, '#475161');
      ctx.fillStyle = wfGrad;
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 4, w - 12, h - 8, 5);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#1e242d';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + 17, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.roundRect(x + w / 2 - 2, y + 9, 4, 6, 1.5);
      ctx.fill();
      const dropY = (state.timeSec * 14 + prop.x * 3) % 8;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 14 + dropY, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'wall_clock': {
      const cxC = x + w / 2;
      const cyC = y + h / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(cxC, cyC + 2, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6e3b12';
      ctx.beginPath();
      ctx.arc(cxC, cyC, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#f2ead8';
      ctx.beginPath();
      ctx.arc(cxC, cyC, 10.5, 0, Math.PI * 2);
      ctx.fill();
      for (let t = 0; t < 4; t++) {
        const ang = (t * Math.PI) / 2;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(cxC + Math.cos(ang) * 8 - 0.8, cyC + Math.sin(ang) * 8 - 0.8, 1.6, 1.6);
      }
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cxC, cyC);
      ctx.lineTo(cxC, cyC - 6.5);
      ctx.moveTo(cxC, cyC);
      ctx.lineTo(cxC + 4.5, cyC + 1.5);
      ctx.stroke();
      const secAngle = state.timeSec * 1.05;
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cxC, cyC);
      ctx.lineTo(cxC + Math.cos(secAngle) * 8, cyC + Math.sin(secAngle) * 8);
      ctx.stroke();
      break;
    }
    case 'fire_cabinet': {
      ctx.fillStyle = '#851818';
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 4, w - 16, h - 8, 3);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#330a0a';
      ctx.beginPath();
      ctx.roundRect(x + 12, y + 8, w - 24, h - 16, 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(x + w / 2 - 4.5, y + 12, 9, 14, 3);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x + w / 2 - 2.5, y + 10, 5, 2.5);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.fillRect(x + 13, y + 9, w - 26, h - 18);
      break;
    }
    case 'diary_page': {
      if (prop.interactId && state.collectedInteractIds.has(prop.interactId)) break;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(-0.18);
      outlinedBox(ctx, -10, -13, 20, 26, '#e6dcc5', WOOD_INK);
      pxRect(ctx, -6, -8, 12, 2, '#693414');
      pxRect(ctx, -6, -3, 12, 2, '#693414');
      pxRect(ctx, -6, 2, 9, 2, '#693414');
      ctx.restore();
      break;
    }
    case 'lab_diary_book': {
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#1e242c', WOOD_INK);
      if (
        state.unlockedFlags.has('ls_lab_diary_requested') &&
        !state.collectedInteractIds.has('ls_f1_lab_diary')
      ) {
        outlinedBox(ctx, x + w / 2 - 12, y + 10, 24, 18, '#6e2812', WOOD_INK, '#d97706');
        pxRect(ctx, x + w / 2 - 8, y + 13, 16, 3, '#e6dcc5');
      }
      break;
    }
    case 'ls_nightmare_mirror': {
      if (!state.isNightmareDlc) return;
      outlinedBox(ctx, x + 4, y + 2, w - 8, h - 4, '#2e1065', WOOD_INK);
      pxRect(ctx, x + 7, y + 5, w - 14, h - 10, '#64748b');
      const shimmer = 0.25 + 0.25 * Math.sin(state.timeSec * 4.2 + x);
      pxRect(ctx, x + 7, y + 5, w - 14, h - 10, `rgba(192, 132, 252, ${shimmer})`);
      break;
    }
    case 'ls_random_toilet': {
      outlinedBox(ctx, x + 10, y + 4, w - 20, 10, '#cfc9bd', WOOD_INK, '#e8e3d9');
      pxRect(ctx, x + 12, y + 6, 4, 2, '#94a3b8');
      outlinedBox(ctx, x + 12, y + 14, w - 24, h - 18, '#dcd7cd', WOOD_INK, '#ebe7de');
      pxRect(ctx, x + 16, y + 18, w - 32, h - 26, '#242930');
      break;
    }
    case 'curse_book_pedestal': {
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#18111b', WOOD_INK);
      if (!state.collectedInteractIds.has('es_lib9_curse_book')) {
        const hover = Math.sin(state.timeSec * 3.4) * 2.5;
        outlinedBox(ctx, x + w / 2 - 12, y + h / 2 - 10 + hover, 24, 20, '#581c87', WOOD_INK);
        pxRect(ctx, x + w / 2 - 2, y + h / 2 - 6 + hover, 4, 12, '#fde68a');
      }
      break;
    }
    case 'ritual_lever': {
      const pulled = prop.interactId ? state.unlockedFlags.has(prop.interactId) : false;
      outlinedBox(ctx, x + 6, y + 6, w - 12, h - 12, '#1f242c', WOOD_INK);
      pxRect(ctx, x + w / 2 - 4, pulled ? y + h - 12 : y + 6, 8, 8, pulled ? '#34d399' : '#dc2626');
      break;
    }
    case 'golden_ball_spot': {
      outlinedBox(ctx, x + 4, y + 5, w - 8, h - 9, '#332215', WOOD_INK);
      if (!state.collectedInteractIds.has('es_golden_ball_pickup')) {
        pxRect(ctx, x + w * 0.56, y + h * 0.36, 10, 10, WOOD_INK);
        pxRect(ctx, x + w * 0.58, y + h * 0.38, 6, 6, '#eab308');
      }
      break;
    }
    case 'tear_stone_pedestal': {
      outlinedBox(ctx, x + 6, y + 6, w - 12, h - 12, '#1e242c', WOOD_INK);
      if (!state.collectedInteractIds.has('es_tear_stone_pickup')) {
        const hover = Math.sin(state.timeSec * 3.2) * 2.5;
        pxRect(ctx, x + w / 2 - 6, y + h / 2 - 8 + hover, 12, 16, '#38bdf8');
      }
      break;
    }
    case 'typewriter_desk': {
      floorDropShadow(ctx, x + 2, y + 6, w - 4, h - 8);
      outlinedBox(ctx, x + 2, y + 6, w - 4, h - 10, '#3f2e21', WOOD_INK);
      pxRect(ctx, x + w * 0.25, y + h * 0.28, w * 0.5, h * 0.44, '#18181b');
      pxRect(ctx, x + w * 0.34, y + h * 0.14, w * 0.32, h * 0.22, '#ded7c8');
      break;
    }
    case 'rotary_phone': {
      outlinedBox(ctx, x + 4, y + 5, w - 8, h - 8, '#2e2119', WOOD_INK);
      pxRect(ctx, x + 11, y + 14, w - 22, h - 22, '#09090b');
      break;
    }
    case 'valve_panel': {
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#333a44', WOOD_INK);
      pxRect(ctx, x + w * 0.28, y + h * 0.26, 10, 10, '#ded7c8');
      pxRect(ctx, x + w * 0.62, y + h * 0.26, 10, 10, '#ded7c8');
      if (state.unlockedFlags.has('es2_boiler_solved')) {
        pxRect(ctx, x + w / 2 - 8, y + h * 0.62, 16, 10, '#dc2626');
      }
      break;
    }
    case 'janitor_cart': {
      floorDropShadow(ctx, x + 5, y + 6, w - 10, h - 10);
      outlinedBox(ctx, x + 5, y + 6, w - 10, h - 12, '#3b3c42', WOOD_INK);
      pxRect(ctx, x + 10, y + 12, 16, 16, '#7a828c');
      break;
    }
    case 'escape_window': {
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 4, '#1e242c', WOOD_INK);
      pxRect(ctx, x + 6, y + 6, w - 12, h - 12, 'rgba(180, 195, 210, 0.35)');
      break;
    }
    case 'sunlit_window': {
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#f8fafc', WOOD_INK);
      pxRect(ctx, x + 8, y + 8, w - 16, h - 16, '#7dd3fc');
      pxRect(ctx, x + 10, y + 8, w - 28, h * 0.42, 'rgba(254, 249, 195, 0.55)');
      break;
    }
    case 'moving_box': {
      floorDropShadow(ctx, x + 6, y + 8, w - 12, h - 10, 0.24);
      outlinedBox(ctx, x + 6, y + 6, w - 12, h - 12, '#c2925e', WOOD_INK);
      pxRect(ctx, x + 11, y + 11, 14, 7, '#e2e8f0');
      break;
    }
    case 'family_car': {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 8, w * 0.48, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      pxRect(ctx, x + 14, y + h - 18, 22, 11, '#18181b');
      pxRect(ctx, x + w - 36, y + h - 18, 22, 11, '#18181b');
      pxRect(ctx, x + 14, y + 8, 22, 9, '#18181b');
      pxRect(ctx, x + w - 36, y + 8, 22, 9, '#18181b');
      outlinedBox(ctx, x + 6, y + 14, w - 12, h - 26, '#3b82f6', '#1e3a8a', '#93c5fd');
      pxRect(ctx, x + 28, y + 18, w - 62, h - 36, '#60a5fa');
      pxRect(ctx, x + w - 34, y + 20, 14, h - 40, '#bae6fd');
      pxRect(ctx, x + 20, y + 20, 10, h - 40, '#bae6fd');
      break;
    }
    case 'rc_coffin': {
      const placed = Math.min(6, Math.max(0, state.rcPlacedPartsCount ?? 0));
      floorDropShadow(ctx, x + 6, y + 8, w - 12, h - 8);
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
      pxRect(ctx, x + w * 0.32, y + 16, w * 0.36, h - 32, '#450a0a');
      for (let pIdx = 0; pIdx < 6; pIdx++) {
        const col = pIdx % 2;
        const row = Math.floor(pIdx / 2);
        const nx = x + w * (col === 0 ? 0.41 : 0.59);
        const ny = y + 24 + row * ((h - 46) / 2);
        const lit = pIdx < placed;
        pxRect(ctx, nx - 4, ny - 4, 8, 8, lit ? '#ef4444' : '#1f1215');
      }
      break;
    }
    case 'rc_body_part_spot': {
      const collected = prop.interactId
        ? state.collectedInteractIds.has(prop.interactId)
        : false;
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#1b1116', WOOD_INK);
      if (!collected) {
        pxRect(ctx, x + w / 2 - 7, y + h / 2 - 5, 14, 10, '#fecdd3');
      }
      break;
    }
    case 'rc_pool_water': {
      pxRect(ctx, x, y, w, h, '#2c333d');
      pxRect(ctx, x + 8, y + 8, w - 16, h - 16, '#1a1724');
      const shimmer = 0.14 + 0.06 * Math.sin(state.timeSec * 2.4);
      pxRect(ctx, x + 10, y + 10, w - 20, h - 20, `rgba(185, 28, 28, ${shimmer})`);
      break;
    }
    case 'fg_puppet_tv': {
      outlinedBox(ctx, x + 6, y + 6, w - 12, h - 12, '#18181b', WOOD_INK);
      pxRect(ctx, x + 12, y + 11, w - 24, h - 22, '#09090b');
      const cx = x + w / 2;
      const cy = y + h / 2;
      pxRect(ctx, cx - 10, cy - 10, 20, 20, '#d8d2c7');
      pxRect(ctx, cx - 7, cy, 4, 4, '#dc2626');
      pxRect(ctx, cx + 3, cy, 4, 4, '#dc2626');
      pxRect(ctx, cx - 5, cy - 5, 3, 3, INK);
      pxRect(ctx, cx + 2, cy - 5, 3, 3, INK);
      break;
    }
    case 'fg_saw_blade': {
      const cx = x + w / 2;
      const cy = y + h / 2 + Math.sin(state.timeSec * 3.1 + prop.x) * (h * 0.25);
      pxRect(ctx, cx - 2, y + 4, 4, h - 8, '#3f3f46');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(state.timeSec * 9.5);
      ctx.fillStyle = '#a8b0ba';
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = i % 2 === 0 ? 18 : 12;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      pxRect(ctx, -4, -4, 8, 8, '#991b1b');
      ctx.restore();
      break;
    }
    case 'fg_laser_wire': {
      const disarmed = prop.interactId ? state.unlockedFlags.has(prop.interactId) : false;
      pxRect(ctx, x + 2, y + 2, 6, 6, '#27272a');
      pxRect(ctx, x + w - 8, y + h - 8, 6, 6, '#27272a');
      if (!disarmed) {
        const flicker = 0.55 + 0.4 * Math.sin(state.timeSec * 14);
        ctx.strokeStyle = `rgba(220, 38, 38, ${flicker})`;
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
      const rescued = prop.interactId
        ? state.unlockedFlags.has(`${prop.interactId}_done`)
        : false;
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, rescued ? '#0c1c17' : '#1b1115', WOOD_INK);
      if (!rescued) {
        const bars = Math.max(3, Math.floor(w / 24));
        for (let b = 1; b < bars; b++) {
          pxRect(ctx, x + 4 + ((w - 8) * b) / bars, y + 4, 2, h - 8, '#71717a');
        }
        pxRect(ctx, x + w * 0.35 - 5, y + h * 0.45 - 5, 10, 10, '#e2c896');
        pxRect(ctx, x + w * 0.65 - 5, y + h * 0.45 - 5, 10, 10, '#e2c896');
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
      outlinedBox(ctx, x + 6, y + 6, w - 12, h - 12, '#1f242c', WOOD_INK);
      pxRect(ctx, x + w / 2 - 12, y + h / 2 - 2, 24, 4, closed ? '#10b981' : '#dc2626');
      pxRect(ctx, x + w / 2 - 2, y + h / 2 - 12, 4, 24, closed ? '#10b981' : '#dc2626');
      break;
    }
    case 'wl_talisman_shrine': {
      const done = prop.interactId ? state.collectedInteractIds.has(prop.interactId) : false;
      outlinedBox(ctx, x + 4, y + 6, w - 8, h - 10, '#141b24', WOOD_INK);
      pxRect(ctx, x + w / 2 - 6, y + h / 2 - 6, 12, 12, done ? '#a7f3d0' : '#bae6fd');
      break;
    }
    case 'wl_labyrinth_door': {
      const unlocked = state.unlockedFlags.has('wl_sanctum_unlocked');
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 4, unlocked ? '#0c4a6e' : '#1e242c', WOOD_INK);
      const sealFlags = ['wl_seal_wood', 'wl_seal_earth', 'wl_seal_water', 'wl_seal_fire'];
      const spacing = (w - 16) / 4;
      for (let i = 0; i < 4; i++) {
        const lit = state.unlockedFlags.has(sealFlags[i]);
        pxRect(ctx, x + 8 + spacing * (i + 0.5), y + h / 2 - 4, 8, 8, lit ? '#38bdf8' : '#334155');
      }
      break;
    }
    case 'sofa_crimson': {
      const isHome = state.room.id.startsWith('es5_home_');
      const frame = isHome ? '#493a30' : '#591616';
      const cushion = isHome ? '#705a48' : '#7d2020';
      const seam = isHome ? '#302720' : '#2b0909';
      const highlight = isHome ? '#927b63' : '#a33333';
      const arm = isHome ? '#5e4939' : '#661a1a';
      const armHighlight = isHome ? '#82684f' : '#8c2828';
      floorDropShadow(ctx, x + 3, y + 5, w - 6, h - 6);
      outlinedBox(ctx, x + 2, y + 3, w - 4, h - 6, frame, WOOD_INK, isHome ? '#705943' : '#872424');
      pxRect(ctx, x + 4, y + 5, w - 8, Math.max(8, h * 0.28), isHome ? '#3b3028' : '#451010');
      const cushions = Math.max(2, Math.round(prop.w));
      const cw = (w - 16) / cushions;
      for (let c = 0; c < cushions; c++) {
        outlinedBox(ctx, x + 8 + c * cw, y + h * 0.34, Math.max(8, cw - 2), h * 0.54, cushion, seam, highlight);
      }
      outlinedBox(ctx, x + 2, y + 6, 7, h - 11, arm, WOOD_INK, armHighlight);
      outlinedBox(ctx, x + w - 9, y + 6, 7, h - 11, arm, WOOD_INK, armHighlight);
      break;
    }
    case 'coffee_table': {
      floorDropShadow(ctx, x + 5, y + 7, w - 10, h - 9);
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#29221d', WOOD_INK, '#473c34');
      pxRect(ctx, x + 8, y + 8, w - 16, h - 16, '#1f2d36');
      pxRect(ctx, x + 12, y + 11, Math.min(18, w * 0.28), 10, '#a8a29e');
      pxRect(ctx, x + w - 26, y + h - 20, 12, 8, '#7c2d12');
      pxRect(ctx, x + 10, y + 10, Math.max(8, w * 0.35), 2, 'rgba(186, 230, 253, 0.35)');
      pxRect(ctx, x + 14, y + 14, Math.max(6, w * 0.24), 2, 'rgba(186, 230, 253, 0.22)');
      break;
    }
    case 'tv_console': {
      floorDropShadow(ctx, x + 6, y + 6, w - 12, h - 6);
      outlinedBox(ctx, x + 4, y + 14, w - 8, h - 16, '#5c3419', WOOD_INK, '#854d27');
      pxRect(ctx, x + 8, y + h - 14, w - 16, 8, '#170f0a');
      for (let bx = x + 10; bx < x + w - 14; bx += 5) {
        pxRect(ctx, bx, y + h - 13, 3, 6, bx % 2 === 0 ? '#dc2626' : '#3b82f6');
      }
      pxRect(ctx, x + w / 2 - 11, y + 17, 22, 4, '#1e293b');
      pxRect(ctx, x + w / 2 + 6, y + 18, 3, 2, '#38bdf8');
      const tw = Math.min(w - 6, 44);
      const tx = Math.round(x + (w - tw) / 2);
      outlinedBox(ctx, tx, y - 2, tw, 24, '#181a20', WOOD_INK, '#3f4552');
      const tvFlicker = 0.7 + 0.25 * Math.sin(state.timeSec * 17);
      pxRect(ctx, tx + 3, y + 1, tw - 6, 17, `rgba(71, 85, 105, ${tvFlicker})`);
      pxRect(ctx, tx + 5, y + 6 + Math.round(Math.sin(state.timeSec * 12) * 4), tw - 10, 2, 'rgba(226, 232, 240, 0.48)');
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx + tw * 0.65, y + 9);
      ctx.lineTo(tx + tw * 0.45, y + 4);
      ctx.moveTo(tx + tw * 0.65, y + 9);
      ctx.lineTo(tx + tw * 0.85, y + 5);
      ctx.moveTo(tx + tw * 0.65, y + 9);
      ctx.lineTo(tx + tw * 0.78, y + 15);
      ctx.stroke();
      pxRect(ctx, tx + tw - 5, y + 15, 2, 2, Math.sin(state.timeSec * 5) > 0 ? '#ef4444' : '#7f1d1d');
      break;
    }
    case 'refrigerator': {
      floorDropShadow(ctx, x + 4, y + 5, w - 8, h - 5);
      outlinedBox(ctx, x + 5, y + 2, w - 10, h - 5, '#7e8691', WOOD_INK, '#b0b8c4');
      pxRect(ctx, x + 7, y + Math.round(h * 0.36), w - 14, 2, '#1e242b');
      pxRect(ctx, x + 9, y + 8, 2, 10, '#cbd5e1');
      pxRect(ctx, x + 9, y + Math.round(h * 0.44), 2, Math.max(10, h * 0.32), '#cbd5e1');
      pxRect(ctx, x + w - 16, y + 10, 4, 4, '#ef4444');
      pxRect(ctx, x + w - 15, y + Math.round(h * 0.5), 5, 6, '#fef3c7');
      break;
    }
    case 'kitchen_counter': {
      const isHome = state.room.id.startsWith('es5_home_');
      const cabinet = isHome ? '#594636' : '#2b5261';
      const top = isHome ? '#b9b0a2' : '#3c7185';
      const steel = isHome ? '#69747a' : '#64748b';
      const steelEdge = isHome ? '#c0c6c7' : '#94a3b8';
      const inset = isHome ? '#27343a' : '#1e293b';
      floorDropShadow(ctx, x + 2, y + 4, w - 4, h - 4);
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 6, cabinet, WOOD_INK, isHome ? '#82684b' : '#497d91');
      pxRect(ctx, x + 4, y + 4, w - 8, Math.max(8, h * 0.42), top);
      if (w >= TILE_SIZE * 1.6) {
        outlinedBox(ctx, x + 8, y + 6, 22, 14, isHome ? '#aab3b5' : '#1b1e24', WOOD_INK, isHome ? '#dce2e0' : '#475569');
        pxRect(ctx, x + 11, y + 9, 12, 8, inset);
        pxRect(ctx, x + 25, y + 9, 3, 8, Math.sin(state.timeSec * 3.5) > 0 ? '#38bdf8' : '#0284c7');
        outlinedBox(ctx, x + w - 32, y + 6, 22, 14, steel, WOOD_INK, steelEdge);
        pxRect(ctx, x + w - 27, y + 9, 12, 8, inset);
      } else {
        outlinedBox(ctx, x + 8, y + 6, w - 16, Math.max(10, h - 18), steel, WOOD_INK, steelEdge);
        pxRect(ctx, x + 12, y + 10, w - 24, Math.max(6, h - 26), inset);
      }
      pxRect(ctx, x + 4, y + h - 10, w - 8, 5, isHome ? '#3d3026' : '#1d3640');
      break;
    }
    case 'folding_screen': {
      floorDropShadow(ctx, x + 3, y + 6, w - 6, h - 6);
      const panels = Math.max(3, Math.round(prop.w * 2));
      const pw = (w - 6) / panels;
      for (let i = 0; i < panels; i++) {
        const pxP = x + 3 + i * pw;
        const yOff = i % 2 === 0 ? 2 : 5;
        outlinedBox(ctx, pxP, y + yOff, Math.max(6, pw - 1), h - 8, '#4e4c2e', WOOD_INK, '#6e6b43');
        pxRect(ctx, pxP + 2, y + yOff + 4, Math.max(2, pw - 5), h - 18, '#3b3a22');
      }
      break;
    }
    case 'patterned_rug': {
      const isHome = state.room.id.startsWith('es5_home_');
      pxRect(ctx, x + 4, y + 2, w - 8, h - 4, isHome ? '#a18460' : '#6e6456');
      pxRect(ctx, x + 7, y + 5, w - 14, h - 10, isHome ? '#604a36' : '#36322d');
      pxRect(ctx, x + 11, y + 9, w - 22, h - 18, isHome ? '#957a56' : '#595146');
      pxRect(ctx, x + 14, y + 12, w - 28, h - 24, isHome ? '#6c563d' : '#292522');
      for (let fy = y + 5; fy < y + h - 4; fy += 6) {
        pxRect(ctx, x + 1, fy, 3, 2, isHome ? '#d0b68f' : '#b8ae9c');
        pxRect(ctx, x + w - 4, fy, 3, 2, isHome ? '#d0b68f' : '#b8ae9c');
      }
      break;
    }
    case 'potted_plant': {
      // Smooth botanical potted hallway/library plant
      softDropShadow(ctx, x + 8, y + h * 0.56, w - 16, h * 0.34);
      const cxP = x + w / 2;
      const cyP = y + h * 0.62;
      const leafSway = Math.sin(state.timeSec * 2.1 + prop.x) * 1.4;

      ctx.save();
      // Tapered terracotta pot
      const potGrad = ctx.createLinearGradient(cxP - 10, cyP - 2, cxP + 10, cyP + 13);
      potGrad.addColorStop(0, '#9e472d');
      potGrad.addColorStop(1, '#5e2514');
      ctx.fillStyle = potGrad;
      ctx.beginPath();
      ctx.moveTo(cxP - 9.5, cyP - 1);
      ctx.lineTo(cxP + 9.5, cyP - 1);
      ctx.lineTo(cxP + 7.2, cyP + 13);
      ctx.lineTo(cxP - 7.2, cyP + 13);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#ad5236';
      ctx.beginPath();
      ctx.roundRect(cxP - 11, cyP - 4, 22, 4.2, 1.5);
      ctx.fill();
      ctx.stroke();

      // Curved painted botanical leaves
      const drawLeaf = (ox: number, oy: number, rx: number, ry: number, rot: number, fill: string, vein: string) => {
        ctx.save();
        ctx.translate(cxP + ox + leafSway, cyP + oy);
        ctx.rotate(rot);
        ctx.fillStyle = fill;
        ctx.strokeStyle = WOOD_INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = vein;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.5, 0);
        ctx.lineTo(rx * 0.55, 0);
        ctx.stroke();
        ctx.restore();
      };

      drawLeaf(-8, -8, 6.5, 3.2, -0.55, '#1d5b32', '#349956');
      drawLeaf(8, -8, 6.5, 3.2, 0.55, '#22693a', '#3ea862');
      drawLeaf(-4, -14, 6.2, 3.4, -1.05, '#277843', '#4ade80');
      drawLeaf(4, -14, 6.2, 3.4, 1.05, '#2e8a4e', '#4ade80');
      drawLeaf(0, -16, 4.2, 6.5, 0, '#339957', '#86efac');
      ctx.restore();
      break;
    }
    case 'wall_poster': {
      outlinedBox(ctx, x + 8, y + 4, w - 16, h - 8, '#17151c', WOOD_INK, '#403b4a');
      const altPoster = Math.floor(prop.x + prop.y) % 2 === 0;
      pxRect(ctx, x + 11, y + 7, w - 22, h - 14, altPoster ? '#451218' : '#182438');
      pxRect(ctx, x + 13, y + 10, w - 26, 4, altPoster ? '#fca5a5' : '#7dd3fc');
      pxRect(ctx, x + w / 2 - 4, y + h / 2 - 2, 8, 9, '#e2e8f0');
      break;
    }
    case 'pouf_stool': {
      const cxS = x + w / 2;
      const cyS = y + h / 2 + 2;
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(cxS, cyS + 5, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#752024';
      ctx.beginPath();
      ctx.ellipse(cxS, cyS, 12, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      pxRect(ctx, cxS - 2, cyS - 2, 4, 3, '#4a1215');
      break;
    }
    case 'welcome_mat': {
      outlinedBox(ctx, x + 5, y + 10, w - 10, h - 20, '#362d42', WOOD_INK, '#524463');
      pxRect(ctx, x + 9, y + 14, w - 18, h - 28, '#241e2e');
      pxRect(ctx, x + 13, y + h / 2 - 2, w - 26, 4, '#9486a8');
      break;
    }
    case 'nightstand_lamp': {
      floorDropShadow(ctx, x + 7, y + 7, w - 14, h - 9);
      outlinedBox(ctx, x + 7, y + 14, w - 14, h - 18, '#4a2b16', WOOD_INK, '#6e4223');
      pxRect(ctx, x + w / 2 - 2, y + 13, 4, 6, '#b45309');
      outlinedBox(ctx, x + w / 2 - 8, y + 3, 16, 11, '#ebd9b5', WOOD_INK, '#fef3c7');
      const warm = 0.24 + 0.1 * Math.sin(state.timeSec * 3.8 + prop.x);
      const lampHalo = ctx.createRadialGradient(x + w / 2, y + 10, 2, x + w / 2, y + 10, 18);
      lampHalo.addColorStop(0, `rgba(251, 191, 36, ${warm})`);
      lampHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lampHalo;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 10, 18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'vending_machine': {
      floorDropShadow(ctx, x + 3, y + 4, w - 6, h - 4);
      outlinedBox(ctx, x + 4, y + 2, w - 8, h - 4, '#243042', WOOD_INK, '#495f80');
      const neonAlpha = 0.78 + 0.2 * Math.sin(state.timeSec * 5.2 + prop.x);
      pxRect(ctx, x + 8, y + 6, w - 22, h - 18, `rgba(186, 230, 253, ${neonAlpha})`);
      pxRect(ctx, x + 10, y + 9, 4, 5, '#ef4444');
      pxRect(ctx, x + 16, y + 9, 4, 5, '#22c55e');
      pxRect(ctx, x + 10, y + 17, 4, 5, '#f59e0b');
      pxRect(ctx, x + 16, y + 17, 4, 5, '#3b82f6');
      pxRect(ctx, x + w - 12, y + 11, 5, 10, '#1e293b');
      pxRect(ctx, x + w - 11, y + 12, 3, 2, Math.sin(state.timeSec * 4) > 0 ? '#22c55e' : '#ef4444');
      pxRect(ctx, x + 8, y + h - 10, w - 16, 5, '#0f172a');
      break;
    }
    case 'cafeteria_table': {
      floorDropShadow(ctx, x + 3, y + 5, w - 6, h - 6);
      outlinedBox(ctx, x + 8, y + 2, w - 16, 7, '#4f463d', WOOD_INK);
      outlinedBox(ctx, x + 8, y + h - 9, w - 16, 7, '#4f463d', WOOD_INK);
      outlinedBox(ctx, x + 3, y + 10, w - 6, h - 20, '#6e6459', WOOD_INK, '#968b7e');
      if (w >= TILE_SIZE * 1.8) {
        pxRect(ctx, x + 14, y + 14, 14, 9, '#334155');
        pxRect(ctx, x + 16, y + 16, 5, 5, '#e2e8f0');
        pxRect(ctx, x + w - 30, y + h - 23, 14, 9, '#475569');
        pxRect(ctx, x + w - 22, y + h - 21, 4, 4, '#dc2626');
        const steamOff = (state.timeSec * 12 + prop.x) % 8;
        pxRect(
          ctx,
          x + 18 + Math.round(Math.sin(state.timeSec * 3) * 1.5),
          y + 14 - steamOff,
          2,
          3,
          'rgba(226, 232, 240, 0.45)'
        );
      }
      break;
    }
    case 'backpack_pickup': {
      if (prop.interactId && state.collectedInteractIds.has(prop.interactId)) break;
      const cxB = x + w / 2;
      const cyB = y + h / 2 + 2;
      floorDropShadow(ctx, cxB - 12, cyB - 10, 24, 22);
      outlinedBox(ctx, cxB - 11, cyB - 11, 22, 22, '#223854', WOOD_INK, '#3b5f8c');
      outlinedBox(ctx, cxB - 8, cyB - 2, 16, 11, '#1a2b40', WOOD_INK, '#2c4769');
      pxRect(ctx, cxB - 6, cyB - 6, 3, 10, '#78350f');
      pxRect(ctx, cxB + 3, cyB - 6, 3, 10, '#78350f');
      pxRect(ctx, cxB - 6, cyB + 1, 3, 3, '#eab308');
      pxRect(ctx, cxB + 3, cyB + 1, 3, 3, '#eab308');
      break;
    }
    case 'window_blinds': {
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#262b34', WOOD_INK, '#525b6b');
      pxRect(ctx, x + 8, y + 8, w - 16, h - 16, '#4c7399');
      const slatSway = Math.round(Math.sin(state.timeSec * 2 + prop.x) * 1);
      for (let by = y + 9; by < y + h - 9; by += 5) {
        pxRect(ctx, x + 8, by + (by % 10 === 0 ? slatSway : 0), w - 16, 2, '#94a3b8');
      }
      pxRect(ctx, x + w / 2 - 1, y + 8, 2, h - 16, '#64748b');
      break;
    }
    case 'computer_desk': {
      softDropShadow(ctx, x + 3, y + 6, w - 6, h - 7);
      const deskGrad = ctx.createLinearGradient(x + 3, y + 4, x + 3, y + h - 4);
      deskGrad.addColorStop(0, '#5a6372');
      deskGrad.addColorStop(1, '#313742');
      ctx.fillStyle = deskGrad;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 5, w - 6, h - 9, 4);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const stations = Math.max(1, Math.floor(prop.w));
      const sw = (w - 8) / stations;
      for (let s = 0; s < stations; s++) {
        const sx = x + 4 + s * sw + sw / 2;
        // PC Tower
        ctx.fillStyle = '#181c24';
        ctx.beginPath();
        ctx.roundRect(sx + sw * 0.22, y + 7, 9, 18, 2);
        ctx.fill();
        ctx.fillStyle = Math.sin(state.timeSec * 6 + s) > 0 ? '#22d3ee' : '#0e7490';
        ctx.fillRect(sx + sw * 0.22 + 3, y + 10, 3, 2);

        // Monitor housing & glowing cyan CRT screen
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(sx - 12, y + 2, 22, 16, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const glow = 0.72 + 0.18 * Math.sin(state.timeSec * 4.5 + s + prop.x);
        ctx.fillStyle = `rgba(34, 211, 238, ${glow})`;
        ctx.beginPath();
        ctx.roundRect(sx - 9.5, y + 4.5, 17, 11, 1.5);
        ctx.fill();
        ctx.fillStyle = 'rgba(224, 242, 254, 0.7)';
        ctx.fillRect(sx - 7, y + 7, 10, 1.5);
        ctx.fillRect(sx - 7, y + 10, 7, 1.5);

        // Keyboard
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.roundRect(sx - 10, y + 23, 18, 7, 1.5);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillRect(sx - 8, y + 25, 14, 3);
      }
      break;
    }
    case 'server_rack':
    case 'server_rack_secret': {
      const isSec = prop.type === 'server_rack_secret';
      softDropShadow(ctx, x + 4, y + 4, w - 8, h - 5);
      const srvGrad = ctx.createLinearGradient(x + 4, y + 2, x + w - 4, y + h - 4);
      srvGrad.addColorStop(0, '#1e2430');
      srvGrad.addColorStop(1, '#0f131a');
      ctx.fillStyle = srvGrad;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 2, w - 8, h - 5, 4);
      ctx.fill();
      ctx.strokeStyle = isSec ? '#dc2626' : '#334155';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Blade servers + animated status LEDs
      for (let by = y + 8; by < y + h - 14; by += 11) {
        ctx.fillStyle = '#090d14';
        ctx.beginPath();
        ctx.roundRect(x + 8, by, w - 16, 8, 1.5);
        ctx.fill();
        const blink = Math.sin(state.timeSec * 7 + by * 0.4 + prop.x) > 0;
        ctx.fillStyle = isSec ? (blink ? '#f87171' : '#7f1d1d') : blink ? '#34d399' : '#065f46';
        ctx.fillRect(x + 11, by + 3, 4, 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + w - 16, by + 3, 3, 2);
      }
      break;
    }
    case 'copier_machine': {
      softDropShadow(ctx, x + 4, y + 6, w - 8, h - 6);
      const copGrad = ctx.createLinearGradient(x + 4, y + 4, x + 4, y + h - 4);
      copGrad.addColorStop(0, '#d6d9e0');
      copGrad.addColorStop(1, '#949ca8');
      ctx.fillStyle = copGrad;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 5, w - 8, h - 9, 4);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Top document feeder + scanner lid
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 7, w - 26, h * 0.42, 2);
      ctx.fill();
      // Control panel + green ready light
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(x + w - 18, y + 8, 11, 10, 2);
      ctx.fill();
      ctx.fillStyle = Math.sin(state.timeSec * 3.5) > 0 ? '#4ade80' : '#16a34a';
      ctx.fillRect(x + w - 15, y + 11, 4, 3);
      // Output paper sheet
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x + 10, y + h - 12, 14, 5);
      break;
    }
    case 'coffee_station': {
      softDropShadow(ctx, x + 3, y + 5, w - 6, h - 6);
      ctx.fillStyle = '#523420';
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 4, w - 6, h - 8, 4);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Stainless coffee brewer
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 6, 20, h - 14, 3);
      ctx.fill();
      // Glass carafe with dark roast
      ctx.fillStyle = '#2b1307';
      ctx.beginPath();
      ctx.arc(x + 18, y + h - 14, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.fillRect(x + 14, y + h - 18, 3, 6);
      // Red thermal light & mugs
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 23, y + 9, 3, 3);
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.arc(x + w - 18, y + h / 2, 4.5, 0, Math.PI * 2);
      ctx.arc(x + w - 9, y + h / 2 + 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'basketball_hoop': {
      const isLeft = prop.x < 10;
      const bx = isLeft ? x + w * 0.65 : x + w * 0.35;
      const cyH = y + h / 2;
      // Support pole
      ctx.fillStyle = '#334155';
      ctx.fillRect(isLeft ? x + 4 : x + w - 12, cyH - 5, 10, 10);
      // Tempered glass backboard
      ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx - 4, y + 6, 8, h - 12, 2);
      ctx.fill();
      ctx.stroke();
      // Orange steel rim & net
      const rimX = isLeft ? bx + 11 : bx - 11;
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(rimX, cyH, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rimX, cyH, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'gym_bleachers':
    case 'gym_bleachers_secret': {
      const isSecB = prop.type === 'gym_bleachers_secret';
      softDropShadow(ctx, x + 3, y + 4, w - 6, h - 5);
      ctx.fillStyle = '#291c12';
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, w - 4, h - 5, 4);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      const tiers = 4;
      const tierH = (h - 10) / tiers;
      for (let t = 0; t < tiers; t++) {
        const ty = y + 4 + t * tierH;
        const plankGrad = ctx.createLinearGradient(0, ty, 0, ty + tierH - 2);
        plankGrad.addColorStop(0, t % 2 === 0 ? '#9c6230' : '#855125');
        plankGrad.addColorStop(1, '#5e3818');
        ctx.fillStyle = plankGrad;
        ctx.beginPath();
        ctx.roundRect(x + 6, ty, w - 12, Math.max(6, tierH - 3), 2);
        ctx.fill();
      }
      if (isSecB) {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.roundRect(x + w * 0.42, y + h - 14, 14, 4, 1.5);
        ctx.fill();
      }
      break;
    }
    case 'gym_scoreboard': {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 5, w - 12, h - 10, 4);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.roundRect(x + 12, y + 9, w - 24, h - 18, 2);
      ctx.fill();
      const pulseScore = 0.8 + 0.2 * Math.sin(state.timeSec * 4.2);
      ctx.fillStyle = `rgba(251, 191, 36, ${pulseScore})`;
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('72 : 68', x + w / 2, y + h / 2 + 1);
      break;
    }
    case 'gym_mat': {
      softDropShadow(ctx, x + 4, y + 6, w - 8, h - 8, 0.28);
      const matGrad = ctx.createLinearGradient(x + 4, y + 4, x + w - 4, y + h - 4);
      matGrad.addColorStop(0, '#254a78');
      matGrad.addColorStop(1, '#193252');
      ctx.fillStyle = matGrad;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 6);
      ctx.fill();
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + 6);
      ctx.lineTo(x + w / 2, y + h - 6);
      ctx.stroke();
      break;
    }
    case 'serving_counter': {
      softDropShadow(ctx, x + 3, y + 4, w - 6, h - 5);
      const steelGrad = ctx.createLinearGradient(x + 3, y + 3, x + w - 3, y + 3);
      steelGrad.addColorStop(0, '#94a3b8');
      steelGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = steelGrad;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 4);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Heated gastronorm meal trays along vertical counter
      const panColors = ['#d97706', '#dc2626', '#fef3c7', '#16a34a'];
      const pans = Math.max(2, Math.round(prop.h));
      const panH = (h - 14) / pans;
      for (let i = 0; i < pans; i++) {
        const pyP = y + 7 + i * panH;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(x + 7, pyP, w - 14, Math.max(12, panH - 5), 2.5);
        ctx.fill();
        ctx.fillStyle = panColors[i % panColors.length];
        ctx.beginPath();
        ctx.roundRect(x + 10, pyP + 3, w - 20, Math.max(6, panH - 11), 2);
        ctx.fill();
      }
      // Glass sneeze-guard glint
      ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      ctx.beginPath();
      ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 3);
      ctx.fill();
      break;
    }
    case 'cash_register': {
      softDropShadow(ctx, x + 5, y + 6, w - 10, h - 8);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 8, w - 12, h - 14, 3);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(x + 10, y + 10, w - 20, 10, 2);
      ctx.fill();
      ctx.fillStyle = '#34d399';
      ctx.fillRect(x + 14, y + 13, 12, 4);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(x + 10, y + 23, w - 20, 9, 1.5);
      ctx.fill();
      break;
    }
    case 'coded_locker': {
      const opened = prop.interactId ? state.unlockedFlags.has(`${prop.interactId}_done`) : false;
      softDropShadow(ctx, x + 3, y + 4, w - 6, h - 4);
      const clGrad = ctx.createLinearGradient(x + 4, y + 2, x + 4, y + h - 2);
      clGrad.addColorStop(0, opened ? '#1f4a45' : '#2a4152');
      clGrad.addColorStop(1, opened ? '#142e2b' : '#182733');
      ctx.fillStyle = clGrad;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 2, w - 8, h - 4, 3.5);
      ctx.fill();
      ctx.strokeStyle = opened ? '#10b981' : '#f59e0b';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Vents + Digital Keypad unit
      ctx.fillStyle = '#0b1017';
      ctx.fillRect(x + 9, y + 7, w - 18, 2);
      ctx.fillRect(x + 9, y + 11, w - 18, 2);
      ctx.fillStyle = '#090d12';
      ctx.beginPath();
      ctx.roundRect(x + w / 2 - 8, y + h / 2 - 8, 16, 18, 2.5);
      ctx.fill();
      ctx.fillStyle = opened ? '#34d399' : Math.sin(state.timeSec * 5) > 0 ? '#f59e0b' : '#b45309';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + w / 2 - 5, y + h / 2 + 2, 10, 5);
      break;
    }
    case 'shower_stall': {
      softDropShadow(ctx, x + 3, y + 4, w - 6, h - 5);
      ctx.fillStyle = '#293542';
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 4);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#1b242e';
      ctx.beginPath();
      ctx.roundRect(x + 7, y + 7, w - 14, h - 14, 3);
      ctx.fill();
      // Frosted divider edge + brass drain + chrome showerhead
      ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
      ctx.fillRect(x + 5, y + 6, 5, h - 12);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 + 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + 14, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'locker_bench': {
      softDropShadow(ctx, x + 4, y + 8, w - 8, h - 12, 0.34);
      const bGrad = ctx.createLinearGradient(0, y + 10, 0, y + h - 10);
      bGrad.addColorStop(0, '#9a6232');
      bGrad.addColorStop(1, '#613b1b');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 10, w - 8, h - 20, 3);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#291a0d';
      ctx.fillRect(x + 6, y + h / 2 - 1, w - 12, 2);
      break;
    }
    case 'wet_floor_sign': {
      const cxW = x + w / 2;
      const cyW = y + h / 2 + 2;
      softDropShadow(ctx, cxW - 10, cyW - 4, 20, 14, 0.32);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(cxW - 6, cyW - 12);
      ctx.lineTo(cxW + 6, cyW - 12);
      ctx.lineTo(cxW + 10, cyW + 10);
      ctx.lineTo(cxW - 10, cyW + 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(cxW, cyW - 3, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cxW - 1.5, cyW + 1, 3, 5);
      break;
    }
    case 'toppled_desk': {
      // Overturned school desk tilted on floor with papers and metal legs askew
      softDropShadow(ctx, x + 4, y + 6, w - 8, h - 8, 0.4);
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(-0.28);
      // Desk top wood
      const dGrad = ctx.createLinearGradient(-w / 2 + 4, -h / 2 + 4, w / 2 - 4, h / 2 - 4);
      dGrad.addColorStop(0, '#925c34');
      dGrad.addColorStop(1, '#5a3418');
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 5, -h / 2 + 6, w - 10, h - 14, 3);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Scratches on wood top
      ctx.strokeStyle = 'rgba(254, 215, 170, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.lineTo(8, -2);
      ctx.moveTo(-6, 2);
      ctx.lineTo(12, 5);
      ctx.stroke();
      // Protruding metal tubular legs
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 7, -h / 2 + 8);
      ctx.lineTo(-w / 2 - 4, -h / 2 + 16);
      ctx.moveTo(w / 2 - 8, -h / 2 + 8);
      ctx.lineTo(w / 2 + 4, -h / 2 + 15);
      ctx.moveTo(w / 2 - 8, h / 2 - 10);
      ctx.lineTo(w / 2 + 3, h / 2 - 2);
      ctx.stroke();
      // Wire under-basket
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-w / 2 + 10, -h / 2 + 12, w - 20, 6);
      ctx.restore();
      // Spilled loose exam page near desk
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(x + 3, y + h - 12, 11, 9, 1);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 5, y + h - 10, 7, 1);
      ctx.fillRect(x + 5, y + h - 7, 5, 1);
      break;
    }
    case 'fallen_backpack': {
      // Slumped student backpack with straps and loose stationery
      softDropShadow(ctx, x + 4, y + 6, w - 8, h - 8, 0.38);
      const bpGrad = ctx.createLinearGradient(x + 6, y + 4, x + 6, y + h - 4);
      bpGrad.addColorStop(0, '#1e293b');
      bpGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = bpGrad;
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 5, w - 12, h - 10, 5);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Front zipper pocket + reflective badge
      ctx.fillStyle = '#1e3a5f';
      ctx.beginPath();
      ctx.roundRect(x + 9, y + 9, w - 18, h - 16, 3);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + w / 2 - 4, y + 8, 8, 1.6);
      // Loose shoulder straps
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 7);
      ctx.quadraticCurveTo(x + 2, y + h / 2, x + 4, y + h - 3);
      ctx.moveTo(x + w - 8, y + 7);
      ctx.quadraticCurveTo(x + w - 2, y + h / 2, x + w - 4, y + h - 3);
      ctx.stroke();
      // Spilled notebook
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(x + w - 8, y + h - 8, 10, 7);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + w - 8, y + h - 8, 2.5, 7);
      break;
    }
    case 'scratched_blackboard': {
      softDropShadow(ctx, x + 2, y + 3, w - 4, h - 4, 0.32);
      // Wooden frame
      ctx.fillStyle = '#5c3d28';
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 2);
      ctx.fill();
      ctx.strokeStyle = WOOD_INK;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Slate green board
      const bGrad = ctx.createLinearGradient(0, y + 4, 0, y + h - 4);
      bGrad.addColorStop(0, '#1c2826');
      bGrad.addColorStop(1, '#131e1c');
      ctx.fillStyle = bGrad;
      ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
      // Violent fingernail gouges and broken chalk scrawl
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 8);
      ctx.lineTo(x + 18, y + h - 8);
      ctx.moveTo(x + 13, y + 8);
      ctx.lineTo(x + 21, y + h - 8);
      ctx.moveTo(x + 16, y + 9);
      ctx.lineTo(x + 24, y + h - 7);
      ctx.stroke();
      // Broken red chalk scrawl
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.7)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + w - 28, y + 10);
      ctx.lineTo(x + w - 18, y + 16);
      ctx.lineTo(x + w - 24, y + 20);
      ctx.lineTo(x + w - 12, y + 22);
      ctx.stroke();
      // Chalk tray with broken pieces
      ctx.fillStyle = '#422a1b';
      ctx.fillRect(x + 4, y + h - 3, w - 8, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 14, y + h - 4, 3, 1.5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 22, y + h - 4, 2.5, 1.5);
      break;
    }
    case 'scattered_papers': {
      // Messy strewn sheets of exam/memo papers on floor
      const seed = Math.abs(Math.sin(x * 17.3 + y * 31.7));
      softDropShadow(ctx, x + 3, y + 4, w - 6, h - 8, 0.25);
      ctx.save();
      // Sheet 1
      ctx.translate(x + 8, y + 6);
      ctx.rotate(0.18 + seed * 0.2);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-6, -5, 12, 10);
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-6, -5, 12, 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
      ctx.fillRect(-4, -3, 8, 0.9);
      ctx.fillRect(-4, -1, 7, 0.9);
      ctx.fillRect(-4, 1, 6, 0.9);
      // Red stamp
      ctx.fillStyle = 'rgba(220, 38, 38, 0.65)';
      ctx.fillRect(2, -4, 3, 3);
      ctx.restore();

      ctx.save();
      // Sheet 2
      ctx.translate(x + w - 9, y + h - 8);
      ctx.rotate(-0.25 - seed * 0.15);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(-6, -5, 13, 10);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-6, -5, 13, 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(-4, -3, 9, 0.9);
      ctx.fillRect(-4, -0.8, 8, 0.9);
      // Dark boot smudge
      ctx.fillStyle = 'rgba(30, 20, 15, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4, 2, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'blood_handprints_wall': {
      // Violent bloody hand smears dragged down the wall plaster
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      // Palm 1
      ctx.ellipse(x + 10, y + 6, 4, 5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      // Drag fingers
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x + 7, y + 8);
      ctx.lineTo(x + 6, y + h - 4);
      ctx.moveTo(x + 10, y + 9);
      ctx.lineTo(x + 10, y + h - 2);
      ctx.moveTo(x + 13, y + 8);
      ctx.lineTo(x + 14, y + h - 6);
      ctx.stroke();

      if (w >= 36) {
        // Palm 2 smeared lower
        ctx.fillStyle = '#581c1c';
        ctx.beginPath();
        ctx.ellipse(x + 22, y + 10, 4.5, 4.8, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 19, y + 12);
        ctx.lineTo(x + 18, y + h - 3);
        ctx.moveTo(x + 23, y + 13);
        ctx.lineTo(x + 22, y + h - 1);
        ctx.stroke();
      }
      break;
    }
    case 'flickering_exit_sign': {
      // Green emergency exit sign with subtle electrical flicker
      const fPulse = 0.72 + 0.28 * Math.sin(state.timeSec * 16.5);
      softDropShadow(ctx, x + 3, y + 3, w - 6, h - 6, 0.4);
      // Metallic casing
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 3);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Luminous green face
      const gFace = ctx.createLinearGradient(0, y + 5, 0, y + h - 5);
      gFace.addColorStop(0, `rgba(34, 197, 94, ${fPulse})`);
      gFace.addColorStop(1, `rgba(21, 128, 61, ${fPulse})`);
      ctx.fillStyle = gFace;
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 5, w - 12, h - 10, 2);
      ctx.fill();
      // Running figure & arrow icon
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(x + w / 2 - 4, y + h / 2 - 4, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + w / 2 - 5, y + h / 2 - 2, 3, 6);
      ctx.fillRect(x + w / 2 - 2, y + h / 2 + 1, 4, 2);
      // Arrow
      ctx.beginPath();
      ctx.moveTo(x + w / 2 + 4, y + h / 2 - 4);
      ctx.lineTo(x + w / 2 + 8, y + h / 2);
      ctx.lineTo(x + w / 2 + 4, y + h / 2 + 4);
      ctx.fill();
      break;
    }
    case 'talisman_ward_door': {
      // Taoist paper talisman fluttering on door frame or wall
      const flutter = Math.sin(state.timeSec * 4.5 + x) * 1.5;
      softDropShadow(ctx, x + w / 2 - 5, y + 2, 10, h - 4, 0.35);
      ctx.save();
      ctx.translate(x + w / 2, y + 2);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.lineTo(5 + flutter * 0.4, h - 8);
      ctx.lineTo(2 + flutter, h - 4);
      ctx.lineTo(-2 + flutter * 0.5, h - 7);
      ctx.lineTo(-5, h - 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Red talismanic glyphs
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(0, h - 9);
      ctx.moveTo(-2.5, 6);
      ctx.lineTo(2.5, 6);
      ctx.moveTo(-3, 11);
      ctx.lineTo(3, 11);
      ctx.stroke();
      ctx.restore();
      break;
    }
  }

  // Subtle uncollected item glint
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
      prop.interactId.includes('coffee') ||
      prop.interactId.includes('soda') ||
      prop.interactId.includes('bento') ||
      prop.interactId.includes('snack') ||
      prop.interactId.includes('backpack') ||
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
      prop.interactId.startsWith('coded_locker_') ||
      prop.interactId.startsWith('secret_trigger_') ||
      prop.interactId.endsWith('_clue') ||
      prop.interactId.endsWith('_pickup') ||
      prop.interactId === 'fountain_sword' ||
      (prop.interactId === 'purification_clue_interact' &&
        state.unlockedFlags.has('past_5acts_done')))
  ) {
    const sparkle = 0.45 + 0.55 * Math.abs(Math.sin(state.timeSec * 3.5));
    pxRect(ctx, x + w / 2 - 2, y + h / 2 - 8, 5, 5, `rgba(253, 224, 71, ${sparkle})`);
  }
}
