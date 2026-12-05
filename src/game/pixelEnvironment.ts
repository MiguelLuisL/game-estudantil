import { FloorZoneStyle, RoomDefinition, RoomDoor, WorldProp } from '../types/game';
import { drawYumoFallenSprite } from './pixelSprites';
import {
  floorDropShadow,
  INK,
  outlinedBox,
  pxRect,
  tileHash,
} from './pixelUtils';
import { RenderState } from './renderTypes';
import { TILE_SIZE } from './worldData';

const WOOD_INK = '#090605';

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

export function drawRealisticFloor(
  ctx: CanvasRenderingContext2D,
  room: RoomDefinition,
  lsCurseBroken = false
) {
  const { width, height } = room;
  const isLakeSchool = room.id.startsWith('ls_') || room.id.startsWith('secret_ls_');
  const isMorningHome = room.id.startsWith('es5_home_');
  const isCourtyard = room.id === 'courtyard' || room.id === 'es4_atrium';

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
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, checker ? '#d8dde6' : '#2c313b');
          pxRect(ctx, px, py, TILE_SIZE, 1, 'rgba(30,41,59,0.28)');
          pxRect(ctx, px, py, 1, TILE_SIZE, 'rgba(30,41,59,0.28)');
        } else if (floorStyle === 'carpet_dots') {
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, '#435250');
          if (h > 0.4) pxRect(ctx, px + 10, py + 12, 3, 3, '#2f3b39');
          if (h2 > 0.45) pxRect(ctx, px + 28, py + 30, 3, 3, '#576865');
        } else if (room.id === 'es5_home_downstairs' && x >= 11 && y >= 7) {
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, checker ? '#c6d1de' : '#bac6d5');
          pxRect(ctx, px, py, TILE_SIZE, 1, 'rgba(100,116,139,0.28)');
          pxRect(ctx, px, py, 1, TILE_SIZE, 'rgba(100,116,139,0.28)');
          if (x === 11) pxRect(ctx, px, py, 3, TILE_SIZE, '#94a3b8');
        } else if (floorStyle === 'wood') {
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, checker ? '#c89f72' : '#bc9264');
          for (let ry = 0; ry < TILE_SIZE; ry += 12) {
            pxRect(ctx, px, py + ry, TILE_SIZE, 1, 'rgba(92, 54, 24, 0.28)');
            pxRect(ctx, px, py + ry + 2, TILE_SIZE, 2, 'rgba(255, 248, 225, 0.10)');
            const seamX = ((x * 19 + ry * 7) % (TILE_SIZE - 8)) + 4;
            pxRect(ctx, px + seamX, py + ry, 1, 12, 'rgba(92, 54, 24, 0.25)');
          }
        } else {
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, checker ? '#efe6d8' : '#e4d8c4');
          pxRect(ctx, px, py, TILE_SIZE, 1, 'rgba(168, 143, 114, 0.3)');
          pxRect(ctx, px, py, 1, TILE_SIZE, 'rgba(168, 143, 114, 0.3)');
        }
        continue;
      }

      if (floorStyle === 'checker') {
        // Classic pixel horror black-and-ivory kitchen / cafeteria tile (2x2 sub-tiles per 48px!)
        const lightC = isLakeSchool && lsCurseBroken ? '#ced6e0' : '#858279';
        const darkC = isLakeSchool && lsCurseBroken ? '#282d38' : '#18181c';
        const sub = TILE_SIZE / 2;
        for (let sy = 0; sy < 2; sy++) {
          for (let sx = 0; sx < 2; sx++) {
            const isLight = (sx + sy) % 2 === 0;
            pxRect(ctx, px + sx * sub, py + sy * sub, sub, sub, isLight ? lightC : darkC);
            if (isLight) {
              pxRect(ctx, px + sx * sub + 1, py + sy * sub + 1, sub - 2, 2, 'rgba(255,255,255,0.1)');
            }
          }
        }
        pxRect(ctx, px, py, TILE_SIZE, 1, 'rgba(6, 5, 5, 0.55)');
        pxRect(ctx, px, py, 1, TILE_SIZE, 'rgba(6, 5, 5, 0.55)');
      } else if (floorStyle === 'carpet_dots') {
        // Textured dark olive-slate woven bedroom / lounge alcove carpet from the reference image
        const base = isLakeSchool && lsCurseBroken ? '#526160' : '#262e2d';
        pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, base);
        for (let dy = 4; dy < TILE_SIZE; dy += 8) {
          for (let dx = 4; dx < TILE_SIZE; dx += 8) {
            const dHash = tileHash(x * 6 + dx, y * 6 + dy, 41);
            if (dHash > 0.48) {
              pxRect(ctx, px + dx, py + dy, 2, 2, 'rgba(12, 16, 16, 0.45)');
            } else if (dHash < 0.18) {
              pxRect(ctx, px + dx, py + dy, 2, 2, 'rgba(155, 170, 165, 0.16)');
            }
          }
        }
      } else if (floorStyle === 'wood') {
        // Rich haunted mahogany/walnut floorboards matching screenshot
        const c1 = isLakeSchool
          ? lsCurseBroken
            ? '#8f775c'
            : '#3d332a'
          : '#2f2016';
        const c2 = isLakeSchool
          ? lsCurseBroken
            ? '#826b51'
            : '#332a22'
          : '#271a11';
        pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, checker ? c1 : c2);

        for (let row = 0; row < 4; row++) {
          const ry = py + row * 12;
          // Dark plank groove
          pxRect(ctx, px, ry, TILE_SIZE, 1, 'rgba(7, 5, 4, 0.72)');
          // Subtle warm top bevel highlight
          pxRect(
            ctx,
            px,
            ry + 1,
            TILE_SIZE,
            2,
            isLakeSchool && lsCurseBroken
              ? 'rgba(255, 245, 225, 0.14)'
              : 'rgba(178, 134, 92, 0.13)'
          );
          // Alternating plank tint variation
          if ((row + x) % 2 === 0) {
            pxRect(ctx, px, ry + 3, TILE_SIZE, 8, 'rgba(12, 8, 5, 0.16)');
          }
          // Staggered vertical plank butt seam
          const seam = ((x * 23 + y * 13 + row * 17) % (TILE_SIZE - 12)) + 6;
          pxRect(ctx, px + seam, ry, 2, 12, 'rgba(7, 5, 4, 0.68)');
          // Wood grain streak / knot
          if (tileHash(x + row, y, row + 3) > 0.58) {
            pxRect(
              ctx,
              px + ((seam + 10) % 32),
              ry + 5,
              9,
              2,
              'rgba(10, 6, 4, 0.34)'
            );
          }
        }
      } else if (floorStyle === 'marble') {
        if (isLakeSchool) {
          const base = lsCurseBroken
            ? checker
              ? '#b8c3d0'
              : '#a6b2c0'
            : checker
              ? '#2e353f'
              : '#252b34';
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, base);
          pxRect(ctx, px, py, TILE_SIZE, 2, 'rgba(8, 10, 14, 0.55)');
          pxRect(ctx, px, py, 2, TILE_SIZE, 'rgba(8, 10, 14, 0.55)');
          pxRect(ctx, px + 2, py + 2, TILE_SIZE - 4, 2, 'rgba(220, 225, 235, 0.06)');
          if (h2 > 0.78) {
            pxRect(ctx, px + 14, py + 20, 12, 2, 'rgba(6, 7, 10, 0.35)');
          }
        } else {
          // Aged desaturated stone/marble foyer tiles (muted warm gray-umber)
          const base = checker ? '#25211e' : '#1d1a17';
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, base);
          pxRect(ctx, px, py, TILE_SIZE, 2, 'rgba(6, 5, 4, 0.68)');
          pxRect(ctx, px, py, 2, TILE_SIZE, 'rgba(6, 5, 4, 0.68)');
          pxRect(ctx, px + 2, py + 2, TILE_SIZE - 4, 2, 'rgba(180, 165, 145, 0.05)');
          if (h > 0.66) {
            pxRect(ctx, px + 10, py + 14, 14, 3, 'rgba(150, 138, 120, 0.05)');
          }
          if (h2 > 0.84) {
            pxRect(ctx, px + 16, py + 24, 10, 2, 'rgba(5, 4, 4, 0.5)');
            pxRect(ctx, px + 24, py + 26, 5, 2, 'rgba(5, 4, 4, 0.5)');
          }
        }
      } else if (floorStyle === 'tile') {
        if (isCourtyard) {
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, checker ? '#1e211f' : '#181a18');
          pxRect(ctx, px, py + TILE_SIZE / 2, TILE_SIZE, 2, 'rgba(5, 5, 4, 0.7)');
          pxRect(ctx, px + (y % 2 === 0 ? 18 : 30), py, 2, TILE_SIZE / 2, 'rgba(5, 5, 4, 0.7)');
          pxRect(
            ctx,
            px + (y % 2 === 0 ? 32 : 14),
            py + TILE_SIZE / 2,
            2,
            TILE_SIZE / 2,
            'rgba(5, 5, 4, 0.7)'
          );
          if (h > 0.65) {
            pxRect(ctx, px + 6, py + 20, 6, 4, 'rgba(34, 84, 44, 0.35)');
          }
        } else {
          const c = isLakeSchool
            ? lsCurseBroken
              ? checker
                ? '#c7d2de'
                : '#b6c3d1'
              : checker
                ? '#313d44'
                : '#273137'
            : checker
              ? '#242220'
              : '#1c1b19';
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, c);
          pxRect(ctx, px, py, TILE_SIZE, 2, 'rgba(5, 5, 5, 0.6)');
          pxRect(ctx, px, py, 2, TILE_SIZE, 'rgba(5, 5, 5, 0.6)');
          pxRect(ctx, px + TILE_SIZE / 2, py, 1, TILE_SIZE, 'rgba(5, 5, 5, 0.4)');
          pxRect(ctx, px, py + TILE_SIZE / 2, TILE_SIZE, 1, 'rgba(5, 5, 5, 0.4)');
          pxRect(ctx, px + 2, py + 2, 10, 2, 'rgba(220, 215, 205, 0.06)');
        }
      } else {
        const c = isLakeSchool
          ? lsCurseBroken
            ? checker
              ? '#8e98a6'
              : '#7d8896'
            : checker
              ? '#2a2f38'
              : '#22262e'
          : (x * 3 + y) % 3 === 0
            ? '#1d1a18'
            : '#171412';
        pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, c);
        pxRect(ctx, px, py, TILE_SIZE, 1, 'rgba(5, 4, 4, 0.58)');
        pxRect(ctx, px, py, 1, TILE_SIZE, 'rgba(5, 4, 4, 0.58)');
        if (h > 0.78) {
          pxRect(ctx, px + 14, py + 18, 12, 4, 'rgba(0, 0, 0, 0.22)');
        }
      }

      // Crisp wood/metal floor transition strip wherever adjacent floor zones differ!
      if (room.floorZones && room.floorZones.length > 0) {
        if (isWalkableInteriorTile(room, x - 1, y) && getEffectiveFloorStyle(room, x - 1, y) !== floorStyle) {
          pxRect(ctx, px, py, 3, TILE_SIZE, '#1a1410');
          pxRect(ctx, px + 3, py, 1, TILE_SIZE, 'rgba(214, 188, 145, 0.18)');
        }
        if (isWalkableInteriorTile(room, x, y - 1) && getEffectiveFloorStyle(room, x, y - 1) !== floorStyle) {
          pxRect(ctx, px, py, TILE_SIZE, 3, '#1a1410');
          pxRect(ctx, px, py + 3, TILE_SIZE, 1, 'rgba(214, 188, 145, 0.18)');
        }
      }

      // Scattered haunted-school storytelling micro-details (fallen papers in study rooms, cracks in stone)
      if (!isMorningHome && x > 2 && x < width - 3 && y > 2 && y < height - 3) {
        const isStudyArea =
          room.id.includes('class') ||
          room.id.includes('lib') ||
          room.id.includes('archive') ||
          room.id.includes('director') ||
          room.id.includes('counsel');
        if (isStudyArea && tileHash(x, y, 73) > 0.945) {
          pxRect(ctx, px + 14, py + 22, 10, 12, 'rgba(10, 8, 6, 0.45)');
          pxRect(ctx, px + 13, py + 21, 10, 12, '#cfc8b8');
          pxRect(ctx, px + 15, py + 24, 6, 1, '#6b655c');
          pxRect(ctx, px + 15, py + 27, 5, 1, '#6b655c');
          pxRect(ctx, px + 15, py + 30, 4, 1, '#7f1d1d');
        }
      }

      // Soft ambient occlusion cast by all 4 perimeter walls or cutout boundaries onto adjacent floor tiles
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
}

function isTopWallTileOccupied(room: RoomDefinition, tileX: number): boolean {
  for (const d of room.doors) {
    if (d.y <= 1 && tileX >= d.x && tileX < d.x + d.w) return true;
  }
  for (const p of room.props) {
    if (p.y <= 1 && tileX >= Math.floor(p.x) && tileX < Math.ceil(p.x + p.w)) return true;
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
    (room.floor ?? 1) >= 3;

  const drawUpperWallTile = (x: number, y: number, px: number, py: number, h: number) => {
    if (isMorningHome) {
      pxRect(ctx, px, py, TILE_SIZE, 4, '#b8a58f');
      pxRect(ctx, px, py + 4, TILE_SIZE, TILE_SIZE - 20, '#f5efe6');
      pxRect(ctx, px, py + TILE_SIZE - 16, TILE_SIZE, 2, '#d4a373');
      pxRect(ctx, px, py + TILE_SIZE - 14, TILE_SIZE, 10, '#e6ccb2');
      pxRect(ctx, px, py + TILE_SIZE - 4, TILE_SIZE, 4, '#8d5b37');
      return;
    }

    pxRect(ctx, px, py, TILE_SIZE, 4, '#050404');
    pxRect(ctx, px, py + 4, TILE_SIZE, 2, isLakeSchool ? '#262b33' : '#2a1d14');

    const plasterTop = isLakeSchool ? (lsCurseActive ? '#454a52' : '#7c8794') : '#5b5344';
    const plasterMid = isLakeSchool ? (lsCurseActive ? '#393e46' : '#6e7885') : '#4a4337';
    const plasterLow = isLakeSchool ? (lsCurseActive ? '#2d3138' : '#606975') : '#3b352b';

    pxRect(ctx, px, py + 6, TILE_SIZE, 9, plasterTop);
    pxRect(ctx, px, py + 15, TILE_SIZE, 10, plasterMid);
    pxRect(ctx, px, py + 25, TILE_SIZE, 7, plasterLow);

    if (h > 0.35) {
      const sx = Math.floor(h * 34) + 4;
      pxRect(ctx, px + sx, py + 7, 3, 24, 'rgba(18, 14, 10, 0.22)');
      pxRect(ctx, px + sx + 4, py + 11, 2, 18, 'rgba(18, 14, 10, 0.14)');
    }
    if (h < 0.22) {
      pxRect(ctx, px + 18, py + 8, 2, 12, 'rgba(12, 10, 8, 0.28)');
    }

    pxRect(ctx, px, py + 32, TILE_SIZE, 2, isLakeSchool ? '#3b424d' : '#402c1f');
    pxRect(ctx, px, py + 34, TILE_SIZE, 10, isLakeSchool ? '#1f242c' : '#261911');
    for (let gx = 4; gx < TILE_SIZE - 4; gx += 22) {
      pxRect(ctx, px + gx, py + 35, 18, 8, isLakeSchool ? '#161a21' : '#1b110b');
      pxRect(ctx, px + gx + 1, py + 36, 16, 6, isLakeSchool ? '#232933' : '#291b13');
    }
    pxRect(ctx, px, py + 44, TILE_SIZE, 3, isLakeSchool ? '#2e343d' : '#332217');
    pxRect(ctx, px, py + 47, TILE_SIZE, 1, WOOD_INK);

    if (y === 0 && x > 1 && x < width - 2 && !isTopWallTileOccupied(room, x)) {
      const hasLightNear = room.lights.some((l) => l.y <= 5.8 && Math.round(l.x) === x);
      const periodicSconce = !hasLightNear && room.lights.length > 0 && x % 7 === 4;
      if (hasLightNear || periodicSconce) {
        const flicker = Math.sin(timeSec * 9 + x * 2) > 0.2 ? 1 : 0;
        pxRect(ctx, px + 21, py + 18, 6, 6, '#1c120b');
        pxRect(ctx, px + 17, py + 16, 14, 2, '#8a662c');
        pxRect(ctx, px + 22, py + 19, 4, 4, '#a17835');
        pxRect(ctx, px + 17, py + 11, 3, 5, '#dfd8c8');
        pxRect(ctx, px + 28, py + 11, 3, 5, '#dfd8c8');
        pxRect(ctx, px + 18, py + 8 - flicker, 2, 3, '#fbbf24');
        pxRect(ctx, px + 28, py + 8 - flicker, 2, 3, '#fbbf24');
      } else if (
        x > 2 &&
        x < width - 3 &&
        (x % 5 === 2 || x % 6 === 3) &&
        !isTopWallTileOccupied(room, x + 1) &&
        h > 0.36
      ) {
        outlinedBox(ctx, px + 8, py + 9, 32, 20, '#362317', WOOD_INK, '#543825');
        pxRect(ctx, px + 11, py + 12, 26, 14, '#1b1714');
        pxRect(ctx, px + 12, py + 13, 24, 6, '#332c26');
        pxRect(ctx, px + 14, py + 19, 20, 6, '#261e1a');
        pxRect(ctx, px + 21, py + 15, 6, 7, '#4f463d');
      } else if (
        (room.id.includes('corridor') || room.id.includes('hall') || room.id.includes('atrium') || room.id.includes('foyer')) &&
        x % 9 === 5
      ) {
        outlinedBox(ctx, px + 15, py + 10, 18, 12, '#3d3832', WOOD_INK, '#635c52');
        pxRect(ctx, px + 18, py + 13, 12, 2, '#14110f');
        pxRect(ctx, px + 18, py + 17, 12, 2, '#14110f');
        pxRect(ctx, px + 8, py + 19, 5, 7, '#d1cab8');
      } else if (isCursedWing && x % 4 === 1 && h < 0.28) {
        pxRect(ctx, px + 12, py + 14, 22, 2, 'rgba(95, 14, 14, 0.78)');
        pxRect(ctx, px + 14, py + 16, 2, 8, 'rgba(82, 10, 10, 0.78)');
        pxRect(ctx, px + 22, py + 16, 2, 10, 'rgba(82, 10, 10, 0.78)');
        pxRect(ctx, px + 30, py + 16, 2, 7, 'rgba(82, 10, 10, 0.78)');
      }
    } else if (y === 0 && (x === 1 || x === width - 2) && (isCursedWing || room.floorStyle === 'stone') && !isTopWallTileOccupied(room, x)) {
      const cwX = x === 1 ? px + 2 : px + TILE_SIZE - 14;
      pxRect(ctx, cwX, py + 6, 12, 1, 'rgba(200, 195, 185, 0.22)');
      pxRect(ctx, cwX + (x === 1 ? 0 : 3), py + 7, 9, 2, 'rgba(200, 195, 185, 0.16)');
      pxRect(ctx, cwX + (x === 1 ? 0 : 6), py + 9, 6, 2, 'rgba(200, 195, 185, 0.12)');
    }
  };

  const lipColor = isMorningHome ? '#8d5b37' : isLakeSchool ? '#282e38' : '#2e2017';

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
          pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, isMorningHome ? '#bfa992' : '#050404');
        }
        continue;
      }

      if (inCutout) {
        if (isWalkableInteriorTile(room, x, y + 1)) {
          drawUpperWallTile(x, y, px, py, h);
          continue;
        }
        pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, isMorningHome ? '#bfa992' : '#050404');
        if (isWalkableInteriorTile(room, x + 1, y)) {
          pxRect(ctx, px + TILE_SIZE - 6, py, 6, TILE_SIZE, lipColor);
          pxRect(ctx, px + TILE_SIZE - 2, py, 2, TILE_SIZE, WOOD_INK);
        }
        if (isWalkableInteriorTile(room, x - 1, y)) {
          pxRect(ctx, px, py, 6, TILE_SIZE, lipColor);
          pxRect(ctx, px, py, 2, TILE_SIZE, WOOD_INK);
        }
        if (isWalkableInteriorTile(room, x, y - 1)) {
          pxRect(ctx, px, py, TILE_SIZE, 7, lipColor);
          pxRect(ctx, px, py, TILE_SIZE, 2, WOOD_INK);
        }
        continue;
      }

      // Perimeter side/bottom void + crisp walnut molding lip wherever touching walkable floor
      pxRect(ctx, px, py, TILE_SIZE, TILE_SIZE, isMorningHome ? '#bfa992' : '#050404');
      if (x === 0 && (isWalkableInteriorTile(room, 1, y) || (y === 0 && isWalkableInteriorTile(room, 1, 1)))) {
        pxRect(ctx, px + TILE_SIZE - 6, py, 6, TILE_SIZE, lipColor);
        pxRect(ctx, px + TILE_SIZE - 2, py, 2, TILE_SIZE, WOOD_INK);
      } else if (x === width - 1 && isWalkableInteriorTile(room, width - 2, y)) {
        pxRect(ctx, px, py, 6, TILE_SIZE, lipColor);
        pxRect(ctx, px, py, 2, TILE_SIZE, WOOD_INK);
      }
      if (y === height - 1 && isWalkableInteriorTile(room, x, height - 2)) {
        pxRect(ctx, px, py, TILE_SIZE, 7, isMorningHome ? '#8d5b37' : isLakeSchool ? '#282e38' : '#302117');
        pxRect(ctx, px, py, TILE_SIZE, 2, WOOD_INK);
        pxRect(ctx, px, py + 5, TILE_SIZE, 2, WOOD_INK);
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
    pxRect(ctx, dx + dw - 11, dy + dh / 2 - 2, 4, 4, '#f59e0b');
  } else if (door.y === 1 || (door.y > 1 && isTileInCutout(room, door.x, door.y - 1))) {
    // Tall 2.5D Recessed Hallway Doorway rising up onto the wall face (matching screenshot's left & right doorways!)
    const frameTop = dy - 38;
    const frameH = dh + 32;
    const frameCol = isLakeSchool ? '#303845' : '#3a281c';
    const frameInner = isLakeSchool ? '#1e242e' : '#24170f';

    // Outer wooden/steel jamb
    pxRect(ctx, dx + 2, frameTop, dw - 4, frameH, WOOD_INK);
    pxRect(ctx, dx + 4, frameTop + 2, dw - 8, frameH - 4, frameCol);
    pxRect(ctx, dx + 7, frameTop + 5, dw - 14, frameH - 7, frameInner);

    // Deep pitch-black doorway opening + subtle receding plank step at threshold
    pxRect(ctx, dx + 10, frameTop + 8, dw - 20, frameH - 10, '#050404');
    pxRect(ctx, dx + 10, dy + dh - 12, dw - 20, 6, '#140e0a');
    pxRect(ctx, dx + 10, dy + dh - 6, dw - 20, 3, isLocked ? '#7f1d1d' : '#291c14');

    if (isLakeSchool && door.id === 'ls_f4_to_f5') {
      const ok = state.unlockedFlags.has('ls_f4_code_unlocked');
      pxRect(ctx, dx + 5, frameTop + 16, 4, 4, ok ? '#22c55e' : '#ef4444');
    }
  } else if (door.y >= room.height - 2) {
    // Bottom hallway recessed doorway breaking cleanly through the cutaway molding (like bottom-right of screenshot!)
    pxRect(ctx, dx + 2, dy + dh - 14, dw - 4, 24, '#050404');
    pxRect(ctx, dx + 2, dy + dh - 14, 5, 22, isLakeSchool ? '#2e3642' : '#302117');
    pxRect(ctx, dx + dw - 7, dy + dh - 14, 5, 22, isLakeSchool ? '#2e3642' : '#302117');
    pxRect(ctx, dx + 7, dy + dh - 10, dw - 14, 4, isLocked ? '#7f1d1d' : '#221710');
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
    pxRect(ctx, gx, gy, gw, gh, isLocked ? 'rgba(153, 27, 27, 0.45)' : 'rgba(148, 163, 184, 0.25)');
  } else {
    // Side or interior paneled classroom/office wooden doorway with transom glass + brass handle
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
      pxRect(ctx, dx + 7, dy + 6, dw - 14, Math.max(8, Math.floor(dh * 0.28)), 'rgba(130, 148, 165, 0.2)');
      pxRect(ctx, dx + 7, dy + Math.floor(dh * 0.42), dw - 14, Math.max(8, dh - Math.floor(dh * 0.56)), '#1e130c');
      pxRect(ctx, dx + dw - 10, dy + Math.floor(dh * 0.52), 3, 4, '#d97706');
    } else {
      pxRect(ctx, dx + 7, dy + 7, dw - 14, dh - 14, '#070505');
    }
    pxRect(
      ctx,
      dx + 7,
      dy + dh - 6,
      dw - 14,
      3,
      isLocked ? 'rgba(185, 28, 28, 0.45)' : 'rgba(168, 132, 92, 0.28)'
    );
  }

  if (door.plaque) {
    const labelY = door.y === 1 ? dy - 16 : dy + dh / 2;
    const badgeW = Math.max(20, door.plaque.length * 7 + 8);
    const bx = Math.round(dx + dw / 2 - badgeW / 2);
    const by = Math.round(labelY - 7);
    pxRect(ctx, bx - 1, by - 1, badgeW + 2, 15, WOOD_INK);
    pxRect(
      ctx,
      bx,
      by,
      badgeW,
      13,
      isMorningHome ? '#fef3c7' : isLocked ? '#450a0a' : '#1b1410'
    );
    ctx.strokeStyle = isMorningHome ? '#d97706' : isLocked ? '#dc2626' : '#6e5239';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, badgeW, 13);
    ctx.fillStyle = isMorningHome ? '#78350f' : '#d6cbb9';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(door.plaque, dx + dw / 2, labelY);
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
      // Authentic haunted hallway chevron / geometric woven carpet matching indie horror reference
      pxRect(ctx, x, y, w, h, WOOD_INK);
      const baseBg = isLakeSchool ? '#1f2836' : '#3a0b0e';
      const chevA = isLakeSchool ? '#2f3d52' : '#571216';
      const chevB = isLakeSchool ? '#425573' : '#73191e';
      pxRect(ctx, x + 2, y + 2, w - 4, h - 4, baseBg);
      pxRect(ctx, x + 4, y + 4, w - 8, h - 8, chevA);
      // Repeating herringbone / chevron bands
      for (let cy = y + 6; cy < y + h - 8; cy += 14) {
        for (let cx = x + 6; cx < x + w - 14; cx += 24) {
          pxRect(ctx, cx, cy + 4, 8, 4, chevB);
          pxRect(ctx, cx + 6, cy + 1, 8, 4, chevB);
          pxRect(ctx, cx + 12, cy + 4, 8, 4, chevB);
          pxRect(ctx, cx + 16, cy + 7, 6, 3, baseBg);
        }
      }
      // Woven border trim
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
      // Drifting moonlit dust motes across window glass
      const moteX = x + 12 + ((state.timeSec * 7 + prop.x * 11) % Math.max(8, w - 24));
      const moteY = y + 12 + Math.sin(state.timeSec * 2 + prop.y) * 4;
      pxRect(ctx, moteX, moteY, 2, 2, 'rgba(224, 242, 254, 0.6)');
      break;
    }
    case 'desk':
    case 'director_desk':
    case 'reception_desk': {
      const isFancy = prop.type !== 'desk';
      floorDropShadow(ctx, x + 3, y + 4, w - 6, h - 6);
      // Steel / dark walnut tubular legs
      pxRect(ctx, x + 6, y + h - 9, 3, 7, '#1b1d22');
      pxRect(ctx, x + w - 9, y + h - 9, 3, 7, '#1b1d22');
      const topFill = isLakeSchool ? (isFancy ? '#756654' : '#8d7a64') : isFancy ? '#4f2d16' : '#633e24';
      const frontFill = isLakeSchool ? '#343b45' : '#2b180d';
      outlinedBox(ctx, x + 3, y + 4, w - 6, h - 9, frontFill, WOOD_INK);
      // Under-desk book cubby or paneled executive apron
      pxRect(ctx, x + 7, y + h - 13, w - 14, 6, '#140c08');
      outlinedBox(ctx, x + 3, y + 4, w - 6, Math.max(12, h - 16), topFill, WOOD_INK, '#967b5f');
      // Open student notebook + ink lines + red pencil
      pxRect(ctx, x + 8, y + 7, 14, 10, WOOD_INK);
      pxRect(ctx, x + 9, y + 8, 6, 8, '#ded7c8');
      pxRect(ctx, x + 15, y + 8, 6, 8, '#d4ccb9');
      pxRect(ctx, x + 10, y + 10, 4, 1, '#524b42');
      pxRect(ctx, x + 10, y + 12, 4, 1, '#524b42');
      pxRect(ctx, x + 16, y + 11, 4, 1, '#524b42');
      pxRect(ctx, x + 24, y + 10, 7, 2, '#b91c1c'); // pencil
      if (isFancy) {
        // Executive blotter pad + green banker's lamp & brass accent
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
      pxRect(ctx, -w * 0.41, -h * 0.34, w * 0.82, h * 0.68, isLakeSchool ? '#6e5e4b' : '#402615');
      pxRect(ctx, -w * 0.34, -h * 0.24, 8, 4, '#24272e');
      pxRect(ctx, w * 0.22, h * 0.16, 8, 4, '#24272e');
      ctx.restore();
      break;
    }
    case 'chair': {
      floorDropShadow(ctx, x + 10, y + 8, w - 20, h - 14, 0.36);
      pxRect(ctx, x + 14, y + h - 12, 2, 6, '#1f232b');
      pxRect(ctx, x + w - 16, y + h - 12, 2, 6, '#1f232b');
      outlinedBox(ctx, x + 12, y + 13, w - 24, h - 22, isLakeSchool ? '#47505c' : '#543620', WOOD_INK, '#754e32');
      outlinedBox(ctx, x + 12, y + 6, w - 24, 9, isLakeSchool ? '#2f3640' : '#3a2314', WOOD_INK);
      pxRect(ctx, x + 15, y + 9, w - 30, 2, '#120d0a'); // backrest slat cutout
      break;
    }
    case 'chalkboard': {
      if (isLakeSchool) {
        outlinedBox(ctx, x + 2, y + 4, w - 4, h - 8, '#64748b', WOOD_INK, '#94a3b8');
        pxRect(ctx, x + 5, y + 7, w - 10, h - 15, '#cbd5e1');
        pxRect(ctx, x + 5, y + h - 9, w - 10, 3, '#475569'); // marker tray
        pxRect(ctx, x + 12, y + 12, w * 0.38, 2, 'rgba(37, 99, 235, 0.55)');
        pxRect(ctx, x + 12, y + 18, w * 0.26, 2, 'rgba(30, 41, 59, 0.4)');
        pxRect(ctx, x + w * 0.65, y + h - 10, 8, 2, '#dc2626'); // red marker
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
        // Chalk ledge with chalk sticks & felt eraser
        pxRect(ctx, x + 6, y + h - 9, w - 12, 3, '#5c3318');
        pxRect(ctx, x + 14, y + h - 10, 6, 2, '#e2ddd2');
        pxRect(ctx, x + 24, y + h - 10, 10, 3, '#29221d');
        // Chalk lesson lines & geometric diagram
        pxRect(ctx, x + 12, y + 13, w * 0.35, 2, 'rgba(225, 220, 208, 0.42)');
        pxRect(ctx, x + 12, y + 18, w * 0.24, 2, 'rgba(225, 220, 208, 0.32)');
        pxRect(ctx, x + w * 0.68, y + 12, 12, 10, 'rgba(225, 220, 208, 0.28)');
        pxRect(ctx, x + w * 0.42, y + 22, w * 0.36, 2, '#991b1b'); // eerie blood smear
      }
      break;
    }
    case 'bookshelf':
    case 'bookshelf_secret': {
      floorDropShadow(ctx, x + 2, y + 4, w - 4, h - 4);
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 4, isLakeSchool ? '#2f3845' : '#4a2b18', WOOD_INK, '#6b4228');
      pxRect(ctx, x + 5, y + 6, w - 10, h - 12, '#0d0b0a');
      const shelf1Y = y + Math.floor(h * 0.37);
      const shelf2Y = y + Math.floor(h * 0.68);
      pxRect(ctx, x + 4, shelf1Y, w - 8, 3, '#5c361f');
      pxRect(ctx, x + 4, shelf2Y, w - 8, 3, '#5c361f');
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
          pxRect(ctx, x + 6 + ((i + 2) % cols) * 7, shelf2Y + 4, 5, Math.max(4, y + h - 8 - shelf2Y - 4), col);
        }
      }
      // Top school archive ornament (film reel / globe / trophy bookend)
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
      floorDropShadow(ctx, x + 4, y + 4, w - 8, h - 4);
      const fill = isHide ? '#374252' : '#262d38';
      outlinedBox(ctx, x + 4, y + 2, w - 8, h - 4, fill, WOOD_INK, isHide ? '#6e7f96' : '#3e4756');
      // Door vertical divider if wide
      if (w >= 64) {
        pxRect(ctx, x + w / 2 - 1, y + 4, 2, h - 8, WOOD_INK);
      }
      // Upper & lower louvered air vents + brass nameplate
      pxRect(ctx, x + 9, y + 7, w - 18, 2, '#0b0e14');
      pxRect(ctx, x + 9, y + 11, w - 18, 2, '#0b0e14');
      pxRect(ctx, x + 9, y + h - 13, w - 18, 2, '#0b0e14');
      pxRect(ctx, x + w / 2 - 4, y + 16, 8, 4, '#94866b');
      if (isHide) {
        // Slightly ajar shadow crack hinting you can hide inside!
        pxRect(ctx, x + w - 10, y + 5, 4, h - 10, '#07090d');
      }
      pxRect(ctx, x + w - 13, y + h / 2 - 3, 4, 8, isHide ? '#d97706' : '#94a3b8');
      break;
    }
    case 'lab_table': {
      floorDropShadow(ctx, x + 4, y + 4, w - 8, h - 6);
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#1e242c', WOOD_INK, '#3b424d');
      // Porcelain lab sink basin + chrome faucet
      pxRect(ctx, x + w - 34, y + 9, 20, 14, '#090b0f');
      pxRect(ctx, x + w - 26, y + 6, 4, 5, '#cbd5e1');
      // Test tube rack & bubbling Erlenmeyer flasks
      pxRect(ctx, x + 10, y + 10, 28, 4, '#473020');
      pxRect(ctx, x + 13, y + 14, 5, 11, '#10b981');
      pxRect(ctx, x + 21, y + 15, 5, 10, '#60a5fa');
      pxRect(ctx, x + 29, y + 14, 5, 11, '#b91c1c');
      const bubOff = Math.round(((state.timeSec * 8) % 7));
      pxRect(ctx, x + 15, y + 23 - bubOff, 2, 2, '#a7f3d0');
      pxRect(ctx, x + 31, y + 22 - ((bubOff + 3) % 7), 2, 2, '#fca5a5');
      // Microscope silhouette & open lab notes
      pxRect(ctx, x + w / 2 - 4, y + 11, 8, 15, '#94a3b8');
      pxRect(ctx, x + w / 2 - 7, y + 23, 14, 3, '#334155');
      break;
    }
    case 'specimen_jar': {
      outlinedBox(ctx, x + 8, y + 8, w - 16, h - 16, '#1e242b', WOOD_INK, '#475569');
      pxRect(ctx, x + w / 2 - 9, y + 9, 18, 4, '#64748b'); // brass/steel cap
      pxRect(ctx, x + w / 2 - 8, y + 13, 16, h - 24, 'rgba(74, 140, 110, 0.52)');
      pxRect(ctx, x + w / 2 - 6, y + 15, 3, h - 28, 'rgba(220, 245, 235, 0.25)'); // glass shine
      pxRect(ctx, x + w / 2 - 3, y + h / 2 - 3, 6, 8, '#991b1b');
      // Animated rising chemical bubbles inside jar
      const jBub = ((state.timeSec * 10 + prop.x * 5) % Math.max(8, h - 28));
      pxRect(ctx, x + w / 2 + 2, y + h - 14 - jBub, 2, 2, 'rgba(167, 243, 208, 0.85)');
      break;
    }
    case 'skeleton': {
      pxRect(ctx, x + 14, y + h - 10, w - 28, 6, '#334155'); // wheeled stand
      pxRect(ctx, x + w / 2 - 1, y + 6, 2, h - 14, '#64748b');
      pxRect(ctx, x + w / 2 - 7, y + 8, 14, 13, WOOD_INK);
      pxRect(ctx, x + w / 2 - 5, y + 10, 10, 9, '#d6cfc2');
      pxRect(ctx, x + w / 2 - 4, y + 13, 3, 3, INK);
      pxRect(ctx, x + w / 2 + 1, y + 13, 3, 3, INK);
      pxRect(ctx, x + w / 2 - 2, y + 21, 4, 24, '#bfb8ab');
      pxRect(ctx, x + w / 2 - 9, y + 24, 18, 3, '#d6cfc2');
      pxRect(ctx, x + w / 2 - 8, y + 29, 16, 3, '#d6cfc2');
      pxRect(ctx, x + w / 2 - 6, y + 34, 12, 3, '#bfb8ab');
      pxRect(ctx, x + w / 2 - 7, y + 39, 14, 4, '#d6cfc2'); // pelvis
      break;
    }
    case 'piano': {
      floorDropShadow(ctx, x + 4, y + 4, w - 8, h - 6);
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#141112', WOOD_INK, '#3d3330');
      // Music rack with open sheet music
      pxRect(ctx, x + w / 2 - 14, y + 9, 28, 12, '#e6dfd3');
      pxRect(ctx, x + w / 2 - 11, y + 12, 9, 2, '#52525b');
      pxRect(ctx, x + w / 2 + 2, y + 12, 9, 2, '#52525b');
      // Full piano keys
      pxRect(ctx, x + 10, y + h - 22, w - 20, 12, '#e5dfd3');
      for (let k = 14; k < w - 18; k += 8) {
        if ((k / 8) % 7 !== 3) {
          pxRect(ctx, x + k, y + h - 22, 4, 7, '#09090b');
        }
      }
      // Brass foot pedals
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
      // Creased hospital pillow
      pxRect(ctx, x + 13, y + 13, w - 26, 15, '#e5dfd3');
      pxRect(ctx, x + 15, y + 24, w - 30, 2, '#a39c90');
      // Folded blanket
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
    case 'grandfather_clock': {
      floorDropShadow(ctx, x + 8, y + 4, w - 16, h - 6);
      outlinedBox(ctx, x + 8, y + 4, w - 16, h - 8, '#381e0d', WOOD_INK, '#5c3318');
      const cxClock = x + w / 2;
      pxRect(ctx, cxClock - 8, y + 12, 16, 16, '#d9c598');
      // Rotating hands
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
      // Lower glass case + live swinging brass pendulum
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
      pxRect(ctx, x + w / 2 - 12, y + h / 2 + 5, 24, 9, '#94a3b8'); // championship plaque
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
      pxRect(ctx, x + 18, y + 11, 3, 3, '#dc2626'); // red pushpin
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
      // Draped embroidered altar cloth
      pxRect(ctx, x + 10, y + 8, w - 20, h - 14, purified ? '#78350f' : '#5e1313');
      pxRect(ctx, x + 12, y + 8, w - 24, h - 18, purified ? '#d97706' : '#7f1d1d');
      pxRect(ctx, x + w / 2 - 2, y + 10, 4, h - 20, '#eab308');
      // Twin altar candlesticks
      pxRect(ctx, x + 14, y + 10, 4, 8, '#ebe3d3');
      pxRect(ctx, x + 15, y + 7, 2, 3, '#f59e0b');
      pxRect(ctx, x + w - 18, y + 10, 4, 8, '#ebe3d3');
      pxRect(ctx, x + w - 17, y + 7, 2, 3, '#f59e0b');
      // Central brass chalice / relic
      pxRect(ctx, x + w / 2 - 4, y + h / 2 - 5, 8, 10, purified ? '#fef08a' : '#d97706');
      break;
    }
    case 'crimson_door': {
      // Occult blood-streaked sealed slate doorway inspired directly by reference artwork
      outlinedBox(ctx, x + 4, y + 2, w - 8, h - 4, '#182233', WOOD_INK, '#334155');
      pxRect(ctx, x + 7, y + 5, w - 14, h - 8, '#1e293b');
      // Brass doorknob
      pxRect(ctx, x + 8, y + h * 0.52, 4, 4, '#eab308');
      // Painted crimson alchemical triangle + inverted cross sigil in center
      const sigX = x + w / 2;
      const sigY = y + h * 0.34;
      pxRect(ctx, sigX - 1, sigY - 9, 2, 3, '#dc2626');
      pxRect(ctx, sigX - 4, sigY - 6, 8, 2, '#dc2626');
      pxRect(ctx, sigX - 6, sigY - 4, 12, 2, '#ef4444');
      pxRect(ctx, sigX - 1, sigY - 2, 2, 10, '#dc2626');
      pxRect(ctx, sigX - 5, sigY + 2, 10, 2, '#dc2626');
      // Dripping pooling blood at bottom threshold & door seams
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
      pxRect(ctx, x + 8, y + h * 0.45, w - 16, 4, '#991b1b'); // crash push-bar
      break;
    }
    case 'main_gate': {
      // Stone side pillars & wrought-iron vertical bars
      outlinedBox(ctx, x + 2, y + 2, 10, h - 4, '#474c54', WOOD_INK, '#6c737d');
      outlinedBox(ctx, x + w - 12, y + 2, 10, h - 4, '#474c54', WOOD_INK, '#6c737d');
      pxRect(ctx, x + 12, y + 10, w - 24, 3, '#1e2026');
      pxRect(ctx, x + 12, y + h - 12, w - 24, 3, '#1e2026');
      for (let gx = x + 16; gx < x + w - 14; gx += 10) {
        pxRect(ctx, gx, y + 4, 3, h - 6, '#343842');
        pxRect(ctx, gx, y + 2, 3, 3, '#94a3b8'); // spear tip finial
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
      floorDropShadow(ctx, x + 4, y + 4, w - 8, h - 6);
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#4a301c', WOOD_INK, '#634128');
      ctx.strokeStyle = '#2e1d10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 7, y + 7);
      ctx.lineTo(x + w - 7, y + h - 7);
      ctx.stroke();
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
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#1f1918', WOOD_INK, '#474340');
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
      pxRect(ctx, x + w / 2 - 6, y + h / 2 - 4, 12, h / 2, '#3b2416');
      ctx.strokeStyle = '#3f291c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + 12, y + 10);
      ctx.moveTo(x + w / 2, y + h / 2 - 4);
      ctx.lineTo(x + w - 12, y + 12);
      ctx.stroke();
      break;
    }
    case 'fountain': {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const rOuter = Math.min(w, h) * 0.45;
      // Stone outer rim + mossy bevel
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
      // Basin water & central pedestal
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
      floorDropShadow(ctx, x + 4, y + 6, w - 8, h - 10);
      outlinedBox(ctx, x + 4, y + 6, w - 8, h - 12, '#3d2415', WOOD_INK, '#633c22');
      // High backrest rail & armrest scrolls
      pxRect(ctx, x + 6, y + 7, w - 12, 5, '#59341d');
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
        pxRect(ctx, x + 8, stepY, w - 16, 1, up ? '#8a5c2d' : '#58606e'); // step nosing highlight
      }
      // Wooden banister handrails & brass newel posts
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
      // Sculpted Medieval Plate Knight Statue on Stone Pedestal (NO robot look!)
      const unlocked = state.unlockedFlags.has('secret_knight_chamber');
      const kx = Math.round(x + w / 2 - (unlocked ? TILE_SIZE * 2 : 0));
      const ky = Math.round(y + h / 2 + 12);
      ctx.save();
      ctx.translate(kx, ky);

      // Floor drop shadow & stepped stone pedestal plinth
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      pxRect(ctx, -18, 8, 36, 11, WOOD_INK);
      pxRect(ctx, -16, 9, 32, 9, '#3f444d');
      pxRect(ctx, -15, 9, 30, 2, '#6c7482'); // top stone plinth bevel
      pxRect(ctx, -10, 12, 20, 4, '#78350f'); // engraved brass crest plate
      pxRect(ctx, -8, 13, 16, 2, '#d97706');

      // Steel sabatons & articulated greaves standing firmly on stone plinth
      pxRect(ctx, -10, -2, 8, 12, WOOD_INK);
      pxRect(ctx, -9, -1, 6, 10, '#64748b');
      pxRect(ctx, -8, 1, 2, 7, '#cbd5e1'); // steel leg highlight
      pxRect(ctx, 2, -2, 8, 12, WOOD_INK);
      pxRect(ctx, 3, -1, 6, 10, '#64748b');
      pxRect(ctx, 4, 1, 2, 7, '#cbd5e1');

      // Crimson heraldic surcoat / tabard & leather sword belt
      pxRect(ctx, -8, -14, 16, 15, WOOD_INK);
      pxRect(ctx, -7, -13, 14, 13, '#7f1d1d');
      pxRect(ctx, -2, -12, 4, 11, '#b45309'); // gold tabard center stripe
      pxRect(ctx, -11, -15, 22, 3, '#451a03'); // belt
      pxRect(ctx, -2, -15, 4, 3, '#eab308'); // brass buckle

      // Sculpted steel cuirass breastplate & curved pauldrons
      pxRect(ctx, -12, -26, 24, 13, WOOD_INK);
      pxRect(ctx, -10, -25, 20, 11, '#6c7585');
      pxRect(ctx, -5, -24, 10, 8, '#94a3b8'); // beveled chest ridge
      pxRect(ctx, -1, -24, 2, 8, '#e2e8f0');

      // Layered shoulder pauldrons
      pxRect(ctx, -16, -26, 7, 9, WOOD_INK);
      pxRect(ctx, -15, -25, 5, 7, '#94a3b8');
      pxRect(ctx, -14, -24, 3, 2, '#cbd5e1');
      pxRect(ctx, 9, -26, 7, 9, WOOD_INK);
      pxRect(ctx, 10, -25, 5, 7, '#94a3b8');
      pxRect(ctx, 11, -24, 3, 2, '#cbd5e1');

      // Left armored arm holding Heraldic Heater / Kite Shield
      pxRect(ctx, -19, -21, 13, 18, WOOD_INK);
      pxRect(ctx, -18, -20, 11, 15, '#94a3b8'); // steel shield rim
      pxRect(ctx, -16, -18, 7, 11, '#7f1d1d'); // crimson heraldic field
      pxRect(ctx, -13, -17, 1, 9, '#facc15'); // golden cross emblem
      pxRect(ctx, -15, -13, 5, 1, '#facc15');
      pxRect(ctx, -16, -5, 7, 3, WOOD_INK); // tapered shield tip
      pxRect(ctx, -15, -6, 5, 3, '#94a3b8');

      // Right steel gauntlet resting on tall Medieval Longsword
      pxRect(ctx, 11, -18, 6, 8, WOOD_INK);
      pxRect(ctx, 12, -17, 4, 6, '#94a3b8');
      // Tall grounded medieval greatsword (pommel -> grip -> ornate crossguard -> beveled steel blade)
      pxRect(ctx, 13, -34, 4, 5, '#d97706'); // pommel
      pxRect(ctx, 14, -29, 2, 7, '#78350f'); // leather grip
      pxRect(ctx, 8, -22, 14, 3, WOOD_INK);
      pxRect(ctx, 9, -21, 12, 2, '#eab308'); // brass crossguard
      pxRect(ctx, 12, -19, 6, 30, WOOD_INK);
      pxRect(ctx, 13, -19, 4, 29, '#cbd5e1'); // steel blade
      pxRect(ctx, 14, -18, 2, 26, '#f8fafc'); // specular fuller edge

      // Gorget collar & Medieval Pointed Armet / Sallet Knight Helmet with Crimson Plume!
      pxRect(ctx, -6, -29, 12, 4, WOOD_INK);
      pxRect(ctx, -5, -28, 10, 3, '#64748b');

      // Sweeping crimson feather crest plume atop helmet crown
      pxRect(ctx, -4, -49, 9, 4, '#7f1d1d');
      pxRect(ctx, -7, -46, 8, 4, '#b91c1c');
      pxRect(ctx, -9, -43, 5, 4, '#991b1b');
      pxRect(ctx, -3, -47, 5, 2, '#f59e0b'); // gold plume clasp

      // Contoured domed knight helm with pointed chevron visor (NO square robot head!)
      pxRect(ctx, -8, -42, 16, 4, WOOD_INK);
      pxRect(ctx, -9, -38, 18, 7, WOOD_INK);
      pxRect(ctx, -7, -31, 14, 4, WOOD_INK);
      pxRect(ctx, -6, -41, 12, 3, '#94a3b8');
      pxRect(ctx, -7, -38, 14, 7, '#7c8594');
      pxRect(ctx, -4, -40, 4, 4, '#e2e8f0'); // metallic crown specular
      pxRect(ctx, -5, -31, 10, 3, '#64748b'); // tapered chin bevor

      // Pointed medieval V-slit visor & breather cross-slits (authentic armor visor!)
      pxRect(ctx, -6, -36, 12, 1, '#090b10');
      pxRect(ctx, -4, -35, 8, 1, '#090b10');
      pxRect(ctx, -1, -36, 2, 6, '#334155'); // central helmet nose ridge
      pxRect(ctx, -4, -32, 2, 2, '#090b10'); // breather holes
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
      floorDropShadow(ctx, x + 3, y + 4, w - 6, h - 6);
      // Stall partition enclosure + slightly ajar stall door with chrome latch
      outlinedBox(ctx, x + 3, y + 3, w - 6, h - 6, '#232830', WOOD_INK, isCracked ? '#991b1b' : '#4a525e');
      pxRect(ctx, x + 6, y + 6, w - 12, h - 12, '#171b21');
      // Slightly ajar partition door on left side
      outlinedBox(ctx, x + 5, y + 8, 7, h - 14, '#363e4a', WOOD_INK, '#525d6e');
      pxRect(ctx, x + 9, y + h / 2 - 2, 2, 4, '#cbd5e1'); // chrome stall latch
      // Porcelain tank + contoured toilet bowl + seat rim + silver flush lever
      const tx = Math.round(x + w * 0.44);
      const ty = Math.round(y + h * 0.18);
      outlinedBox(ctx, tx, ty, 20, 8, '#cfc9bd', WOOD_INK, '#e8e3d9');
      pxRect(ctx, tx + 2, ty + 2, 4, 2, '#94a3b8'); // chrome flush lever
      outlinedBox(ctx, tx + 2, ty + 8, 16, 18, '#dcd7cd', WOOD_INK, '#ebe7de');
      pxRect(ctx, tx + 5, ty + 11, 10, 11, '#242930');
      break;
    }
    case 'bathroom_sink': {
      floorDropShadow(ctx, x + 4, y + 8, w - 8, h - 10);
      outlinedBox(ctx, x + 4, y + 6, w - 8, h - 10, '#363c46', WOOD_INK, '#525a68');
      // Backsplash mirror strip above counter
      pxRect(ctx, x + 6, y + 6, w - 12, 4, '#64748b');
      const basins = Math.max(1, Math.round(prop.w));
      const bw = (w - 16) / basins;
      for (let i = 0; i < basins; i++) {
        const bx = x + 10 + bw * i;
        outlinedBox(ctx, bx, y + h / 2 - 6, bw - 8, 16, '#cfc9bd', WOOD_INK, '#ebe6dc');
        pxRect(ctx, bx + (bw - 8) / 2 - 2, y + h / 2 - 8, 4, 4, '#94a3b8'); // chrome faucet
        pxRect(ctx, bx + (bw - 8) / 2 - 2, y + h / 2, 4, 4, '#242930'); // drain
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
      floorDropShadow(ctx, x + 6, y + 6, w - 12, h - 6);
      outlinedBox(ctx, x + 6, y + 4, w - 12, h - 8, '#5a626e', WOOD_INK, '#8a94a6');
      pxRect(ctx, x + 12, y + 10, w - 24, 11, '#262b33');
      pxRect(ctx, x + w / 2 - 2, y + 8, 4, 5, '#e2e8f0'); // chrome spigot
      // Subtle animated water drip
      const dropY = Math.round((state.timeSec * 14 + prop.x * 3) % 8);
      pxRect(ctx, x + w / 2 - 1, y + 12 + dropY, 2, 2, '#38bdf8');
      pxRect(ctx, x + w / 2 - 5, y + 23, 10, 3, '#94a3b8'); // push bar
      break;
    }
    case 'wall_clock': {
      pxRect(ctx, x + w / 2 - 14, y + h / 2 - 14, 28, 28, WOOD_INK);
      pxRect(ctx, x + w / 2 - 12, y + h / 2 - 12, 24, 24, '#784212');
      pxRect(ctx, x + w / 2 - 10, y + h / 2 - 10, 20, 20, '#ebe4d5');
      // Clock ticks & live sweeping red second hand
      pxRect(ctx, x + w / 2 - 1, y + h / 2 - 9, 2, 2, WOOD_INK);
      pxRect(ctx, x + w / 2 - 1, y + h / 2 + 7, 2, 2, WOOD_INK);
      pxRect(ctx, x + w / 2 - 1, y + h / 2 - 6, 2, 7, WOOD_INK);
      const secAngle = state.timeSec * 1.05;
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w / 2 + Math.cos(secAngle) * 7, y + h / 2 + Math.sin(secAngle) * 7);
      ctx.stroke();
      break;
    }
    case 'fire_cabinet': {
      outlinedBox(ctx, x + 8, y + 4, w - 16, h - 8, '#781818', WOOD_INK, '#b91c1c');
      pxRect(ctx, x + 13, y + 9, w - 26, h - 18, '#3d0c0c');
      // Coiled canvas hose + brass nozzle behind glass pane
      pxRect(ctx, x + w / 2 - 5, y + 12, 10, 12, '#dc2626');
      pxRect(ctx, x + w / 2 - 3, y + 24, 6, 5, '#eab308');
      pxRect(ctx, x + 13, y + 9, w - 26, h - 18, 'rgba(186, 230, 253, 0.22)');
      pxRect(ctx, x + w - 12, y + h / 2 - 2, 2, 5, '#cbd5e1');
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
      floorDropShadow(ctx, x + 3, y + 5, w - 6, h - 6);
      // Rolled burgundy arms & upholstered back
      outlinedBox(ctx, x + 2, y + 3, w - 4, h - 6, '#591616', WOOD_INK, '#872424');
      pxRect(ctx, x + 4, y + 5, w - 8, Math.max(8, h * 0.28), '#451010');
      const cushions = Math.max(2, Math.round(prop.w));
      const cw = (w - 16) / cushions;
      for (let c = 0; c < cushions; c++) {
        outlinedBox(ctx, x + 8 + c * cw, y + h * 0.34, Math.max(8, cw - 2), h * 0.54, '#7d2020', '#2b0909', '#a33333');
      }
      // Left & right padded armrests
      outlinedBox(ctx, x + 2, y + 6, 7, h - 11, '#661a1a', WOOD_INK, '#8c2828');
      outlinedBox(ctx, x + w - 9, y + 6, 7, h - 11, '#661a1a', WOOD_INK, '#8c2828');
      break;
    }
    case 'coffee_table': {
      floorDropShadow(ctx, x + 5, y + 7, w - 10, h - 9);
      outlinedBox(ctx, x + 4, y + 4, w - 8, h - 8, '#29221d', WOOD_INK, '#473c34');
      // Recessed glass surface + magazine shelf & diagonal sheen
      pxRect(ctx, x + 8, y + 8, w - 16, h - 16, '#1f2d36');
      pxRect(ctx, x + 12, y + 11, Math.min(18, w * 0.28), 10, '#a8a29e');
      pxRect(ctx, x + w - 26, y + h - 20, 12, 8, '#7c2d12');
      pxRect(ctx, x + 10, y + 10, Math.max(8, w * 0.35), 2, 'rgba(186, 230, 253, 0.35)');
      pxRect(ctx, x + 14, y + 14, Math.max(6, w * 0.24), 2, 'rgba(186, 230, 253, 0.22)');
      break;
    }
    case 'tv_console': {
      // Cracked widescreen TV & wood media cabinet matching indie horror reference!
      floorDropShadow(ctx, x + 6, y + 6, w - 12, h - 6);
      outlinedBox(ctx, x + 4, y + 14, w - 8, h - 16, '#5c3419', WOOD_INK, '#854d27');
      pxRect(ctx, x + 8, y + h - 14, w - 16, 8, '#170f0a'); // lower cubby with colorful binders/books
      for (let bx = x + 10; bx < x + w - 14; bx += 5) {
        pxRect(ctx, bx, y + h - 13, 3, 6, (bx % 2 === 0 ? '#dc2626' : '#3b82f6'));
      }
      // DVD/VHS player slot
      pxRect(ctx, x + w / 2 - 11, y + 17, 22, 4, '#1e293b');
      pxRect(ctx, x + w / 2 + 6, y + 18, 3, 2, '#38bdf8');
      // Sleek dark CRT/LCD TV with spiderweb crack & live static flicker
      const tw = Math.min(w - 6, 44);
      const tx = Math.round(x + (w - tw) / 2);
      outlinedBox(ctx, tx, y - 2, tw, 24, '#181a20', WOOD_INK, '#3f4552');
      const tvFlicker = 0.7 + 0.25 * Math.sin(state.timeSec * 17);
      pxRect(ctx, tx + 3, y + 1, tw - 6, 17, `rgba(71, 85, 105, ${tvFlicker})`);
      pxRect(ctx, tx + 5, y + 6 + Math.round(Math.sin(state.timeSec * 12) * 4), tw - 10, 2, 'rgba(226, 232, 240, 0.48)');
      // Spiderweb screen crack like reference image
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
      // Freezer seam & vertical handles
      pxRect(ctx, x + 7, y + Math.round(h * 0.36), w - 14, 2, '#1e242b');
      pxRect(ctx, x + 9, y + 8, 2, 10, '#cbd5e1');
      pxRect(ctx, x + 9, y + Math.round(h * 0.44), 2, Math.max(10, h * 0.32), '#cbd5e1');
      // Small fridge note magnets
      pxRect(ctx, x + w - 16, y + 10, 4, 4, '#ef4444');
      pxRect(ctx, x + w - 15, y + Math.round(h * 0.5), 5, 6, '#fef3c7');
      break;
    }
    case 'kitchen_counter': {
      floorDropShadow(ctx, x + 2, y + 4, w - 4, h - 4);
      // Slate-teal cafeteria/kitchenette counter inspired directly by the reference image!
      outlinedBox(ctx, x + 2, y + 2, w - 4, h - 6, '#2b5261', WOOD_INK, '#497d91');
      pxRect(ctx, x + 4, y + 4, w - 8, Math.max(8, h * 0.42), '#3c7185');
      // Microwave + steel sink / dish rack details along counter width
      if (w >= TILE_SIZE * 1.6) {
        outlinedBox(ctx, x + 8, y + 6, 22, 14, '#1b1e24', WOOD_INK, '#475569');
        pxRect(ctx, x + 11, y + 9, 12, 8, '#0f172a');
        pxRect(ctx, x + 25, y + 9, 3, 8, Math.sin(state.timeSec * 3.5) > 0 ? '#38bdf8' : '#0284c7'); // microwave keypad glow
        outlinedBox(ctx, x + w - 32, y + 6, 22, 14, '#64748b', WOOD_INK, '#94a3b8'); // steel sink basin
        pxRect(ctx, x + w - 27, y + 9, 12, 8, '#1e293b');
      } else {
        outlinedBox(ctx, x + 8, y + 6, w - 16, Math.max(10, h - 18), '#64748b', WOOD_INK, '#94a3b8');
        pxRect(ctx, x + 12, y + 10, w - 24, Math.max(6, h - 26), '#1e293b');
      }
      pxRect(ctx, x + 4, y + h - 10, w - 8, 5, '#1d3640');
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
      // Non-solid woven geometric rug with cream/beige borders & fringes
      pxRect(ctx, x + 4, y + 2, w - 8, h - 4, '#6e6456');
      pxRect(ctx, x + 7, y + 5, w - 14, h - 10, '#36322d');
      pxRect(ctx, x + 11, y + 9, w - 22, h - 18, '#595146');
      pxRect(ctx, x + 14, y + 12, w - 28, h - 24, '#292522');
      // Corner fringes
      for (let fy = y + 5; fy < y + h - 4; fy += 6) {
        pxRect(ctx, x + 1, fy, 3, 2, '#b8ae9c');
        pxRect(ctx, x + w - 4, fy, 3, 2, '#b8ae9c');
      }
      break;
    }
    case 'potted_plant': {
      floorDropShadow(ctx, x + 8, y + h * 0.55, w - 16, h * 0.35);
      const cxP = x + w / 2;
      const cyP = y + h * 0.62;
      const leafSway = Math.round(Math.sin(state.timeSec * 2.1 + prop.x) * 1.4);
      // Terracotta pot
      outlinedBox(ctx, cxP - 9, cyP - 2, 18, 15, '#7c3621', WOOD_INK, '#a64d32');
      pxRect(ctx, cxP - 11, cyP - 4, 22, 4, '#94432a');
      // Layered emerald botanical leaves with subtle draft sway
      pxRect(ctx, cxP - 13 + leafSway, cyP - 14, 10, 8, WOOD_INK);
      pxRect(ctx, cxP + 3 + leafSway, cyP - 14, 10, 8, WOOD_INK);
      pxRect(ctx, cxP - 8 + leafSway, cyP - 20, 16, 12, WOOD_INK);
      pxRect(ctx, cxP - 12 + leafSway, cyP - 13, 9, 6, '#1f5e34');
      pxRect(ctx, cxP + 3 + leafSway, cyP - 13, 9, 6, '#23693b');
      pxRect(ctx, cxP - 7 + leafSway, cyP - 19, 14, 10, '#2c7d48');
      pxRect(ctx, cxP - 4 + leafSway, cyP - 17, 6, 4, '#4ade80');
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
      // Brass lamp base + breathing warm shade aura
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
      // Illuminated chilled glass front with rows of soda cans + live neon sweep
      const neonAlpha = 0.78 + 0.2 * Math.sin(state.timeSec * 5.2 + prop.x);
      pxRect(ctx, x + 8, y + 6, w - 22, h - 18, `rgba(186, 230, 253, ${neonAlpha})`);
      pxRect(ctx, x + 10, y + 9, 4, 5, '#ef4444');
      pxRect(ctx, x + 16, y + 9, 4, 5, '#22c55e');
      pxRect(ctx, x + 10, y + 17, 4, 5, '#f59e0b');
      pxRect(ctx, x + 16, y + 17, 4, 5, '#3b82f6');
      pxRect(ctx, x + w - 12, y + 11, 5, 10, '#1e293b'); // digital keypad
      pxRect(ctx, x + w - 11, y + 12, 3, 2, Math.sin(state.timeSec * 4) > 0 ? '#22c55e' : '#ef4444');
      pxRect(ctx, x + 8, y + h - 10, w - 16, 5, '#0f172a'); // pickup flap
      break;
    }
    case 'cafeteria_table': {
      floorDropShadow(ctx, x + 3, y + 5, w - 6, h - 6);
      // Top & bottom attached bench seats
      outlinedBox(ctx, x + 8, y + 2, w - 16, 7, '#4f463d', WOOD_INK);
      outlinedBox(ctx, x + 8, y + h - 9, w - 16, 7, '#4f463d', WOOD_INK);
      // Long laminate dining table
      outlinedBox(ctx, x + 3, y + 10, w - 6, h - 20, '#6e6459', WOOD_INK, '#968b7e');
      // Lunch trays, mugs & rising hot steam wisps
      if (w >= TILE_SIZE * 1.8) {
        pxRect(ctx, x + 14, y + 14, 14, 9, '#334155');
        pxRect(ctx, x + 16, y + 16, 5, 5, '#e2e8f0');
        pxRect(ctx, x + w - 30, y + h - 23, 14, 9, '#475569');
        pxRect(ctx, x + w - 22, y + h - 21, 4, 4, '#dc2626');
        const steamOff = ((state.timeSec * 12 + prop.x) % 8);
        pxRect(ctx, x + 18 + Math.round(Math.sin(state.timeSec * 3) * 1.5), y + 14 - steamOff, 2, 3, 'rgba(226, 232, 240, 0.45)');
      }
      break;
    }
    case 'backpack_pickup': {
      if (prop.interactId && state.collectedInteractIds.has(prop.interactId)) break;
      const cxB = x + w / 2;
      const cyB = y + h / 2 + 2;
      floorDropShadow(ctx, cxB - 12, cyB - 10, 24, 22);
      // Sturdy student survival backpack with brass buckle straps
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
      // Venetian horizontal blind slats with gentle draft sway
      const slatSway = Math.round(Math.sin(state.timeSec * 2 + prop.x) * 1);
      for (let by = y + 9; by < y + h - 9; by += 5) {
        pxRect(ctx, x + 8, by + (by % 10 === 0 ? slatSway : 0), w - 16, 2, '#94a3b8');
      }
      pxRect(ctx, x + w / 2 - 1, y + 8, 2, h - 16, '#64748b'); // pull cord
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
      prop.interactId === 'fountain_sword' ||
      (prop.interactId === 'purification_clue_interact' &&
        state.unlockedFlags.has('past_5acts_done')))
  ) {
    const sparkle = 0.45 + 0.55 * Math.abs(Math.sin(state.timeSec * 3.5));
    pxRect(ctx, x + w / 2 - 2, y + h / 2 - 8, 5, 5, `rgba(253, 224, 71, ${sparkle})`);
  }
}
