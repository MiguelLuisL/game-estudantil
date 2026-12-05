import { Gender } from '../types/game';
import { pxRect } from './pixelUtils';

type FacingDir = 'down' | 'up' | 'left' | 'right';

const P_INK = '#090708';

interface HorrorCharStyle {
  skin: string;
  skinShadow: string;
  skinHighlight: string;
  hair: string;
  hairDark: string;
  hairLight: string;
  top: string;
  topShadow: string;
  topLight: string;
  collar: string;
  ribbon: string;
  bottom: string;
  bottomDark: string;
  socks?: string;
  shoe: string;
  eyeColor: string;
  isSkirt?: boolean;
  longHair?: boolean;
  hairClip?: string;
  beret?: { main: string; rim: string };
  cap?: { main: string; visor: string; badge?: string };
  mustache?: boolean;
  keyring?: boolean;
  hasFlashlight?: boolean;
  flashlightGlow?: string;
  waving?: boolean;
  ghostly?: boolean;
  isAdult?: boolean;
}

function getFacingDir(angle: number): FacingDir {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  if (Math.abs(c) >= Math.abs(s) * 0.92) {
    return c >= 0 ? 'right' : 'left';
  }
  return s < 0 ? 'up' : 'down';
}

/**
 * Draw an anatomically contoured rounded human head (crown, temples, jaw, chin) — zero boxy edges
 */
function drawContouredHeadFront(
  ctx: CanvasRenderingContext2D,
  hy: number,
  skin: string,
  skinShadow: string,
  skinHighlight: string
) {
  // Soft rounded outer ink silhouette
  pxRect(ctx, -6, hy, 12, 1, P_INK);
  pxRect(ctx, -8, hy + 1, 16, 2, P_INK);
  pxRect(ctx, -9, hy + 3, 18, 7, P_INK);
  pxRect(ctx, -8, hy + 10, 16, 3, P_INK);
  pxRect(ctx, -6, hy + 13, 12, 2, P_INK);
  pxRect(ctx, -3, hy + 15, 6, 1, P_INK);

  // Subtle side ears
  pxRect(ctx, -9, hy + 7, 2, 4, P_INK);
  pxRect(ctx, -8, hy + 8, 1, 2, skinShadow);
  pxRect(ctx, 7, hy + 7, 2, 4, P_INK);
  pxRect(ctx, 7, hy + 8, 1, 2, skinShadow);

  // Inner contoured flesh fill (forehead -> cheekbones -> tapered chin)
  pxRect(ctx, -5, hy + 1, 10, 1, skin);
  pxRect(ctx, -7, hy + 2, 14, 2, skin);
  pxRect(ctx, -8, hy + 4, 16, 6, skin);
  pxRect(ctx, -7, hy + 10, 14, 2, skin);
  pxRect(ctx, -5, hy + 12, 10, 2, skinShadow);
  pxRect(ctx, -3, hy + 14, 6, 1, skinShadow);

  // Cheek & forehead soft dimensionality
  pxRect(ctx, -6, hy + 9, 2, 2, skinHighlight);
  pxRect(ctx, 4, hy + 9, 2, 2, skinHighlight);
  pxRect(ctx, -4, hy + 3, 8, 2, skinHighlight);
}

function drawContouredHeadSide(
  ctx: CanvasRenderingContext2D,
  hy: number,
  skin: string,
  skinShadow: string,
  skinHighlight: string
) {
  // Rounded skull & organic front facial profile (brow -> tiny nose -> lip -> chin)
  pxRect(ctx, -5, hy, 10, 1, P_INK);
  pxRect(ctx, -7, hy + 1, 14, 2, P_INK);
  pxRect(ctx, -8, hy + 3, 16, 6, P_INK);
  pxRect(ctx, 7, hy + 8, 2, 3, P_INK); // nose bridge/tip
  pxRect(ctx, -7, hy + 9, 15, 3, P_INK);
  pxRect(ctx, -5, hy + 12, 12, 2, P_INK);
  pxRect(ctx, -3, hy + 14, 7, 2, P_INK);

  // Inner skin fill
  pxRect(ctx, -4, hy + 1, 8, 1, skin);
  pxRect(ctx, -6, hy + 2, 12, 2, skin);
  pxRect(ctx, -7, hy + 4, 14, 5, skin);
  pxRect(ctx, 6, hy + 9, 2, 2, skin); // nose tip
  pxRect(ctx, -6, hy + 9, 13, 3, skin);
  pxRect(ctx, -4, hy + 12, 10, 2, skinShadow);
  pxRect(ctx, -2, hy + 14, 5, 1, skinShadow);
  pxRect(ctx, 2, hy + 9, 3, 2, skinHighlight);
}

/**
 * Natural RPG Indie Horror Human Sprite (~52px tall sleek proportions matching reference art:
 * slender legs, tapered torso/waist, rounded cranium, strand hair, crisp pixel shading)
 */
function drawHorrorPixelHuman(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  timeSec: number,
  style: HorrorCharStyle,
  invisible = false
) {
  const dir = getFacingDir(angle);
  const walkPhase = moving ? timeSec * 10.5 : 0;
  const stride = moving ? Math.sin(walkPhase) : 0;
  const bob = moving ? (Math.abs(Math.sin(walkPhase)) > 0.65 ? -1 : 0) : Math.sin(timeSec * 1.8) * 0.4;
  const hairSway = moving ? Math.round(Math.sin(walkPhase * 0.5) * 1.2) : 0;
  const scale = style.isAdult ? 1.07 : 1.02;

  ctx.save();
  if (invisible) ctx.globalAlpha = 0.36;
  else if (style.ghostly) ctx.globalAlpha = 0.82 + 0.1 * Math.sin(timeSec * 4.2);

  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);

  // Crisp oval floor contact shadow aligned neatly beneath sneakers/loafers
  ctx.fillStyle = style.ghostly ? 'rgba(130, 175, 200, 0.22)' : 'rgba(5, 4, 4, 0.58)';
  ctx.beginPath();
  ctx.ellipse(0, 15, 9, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (dir === 'left' || dir === 'right') {
    const flip = dir === 'left' ? -1 : 1;
    ctx.save();
    ctx.scale(flip, 1);

    const b = Math.round(bob);
    const ty = -19 + b;
    const hy = -37 + b;

    // 1. Flowing back hair with tapered curved ends (long-haired characters)
    if (style.longHair) {
      pxRect(ctx, -8 + hairSway, hy + 5, 7, 18, P_INK);
      pxRect(ctx, -7 + hairSway, hy + 6, 5, 16, style.hairDark);
      pxRect(ctx, -6 + hairSway, hy + 7, 4, 13, style.hair);
      pxRect(ctx, -7 + hairSway, hy + 22, 4, 3, P_INK);
      pxRect(ctx, -6 + hairSway, hy + 21, 2, 3, style.hairDark);
    }

    // 2. Back swinging arm (slender sleeve + hand)
    const armFront = Math.round(stride * 3.2);
    const armBack = -armFront;
    pxRect(ctx, -2 + armBack, ty + 2, 4, 13, P_INK);
    pxRect(ctx, -1 + armBack, ty + 3, 2, 8, style.topShadow);
    pxRect(ctx, -1 + armBack, ty + 11, 2, 3, style.skinShadow);

    // 3. Slender striding legs + detailed sneakers/loafers (like reference character)
    const legA = Math.round(stride * 4);
    const legB = -legA;
    for (const [lx, lift, isBack] of [
      [legB - 2, stride < -0.35 ? -1 : 0, true],
      [legA - 2, stride > 0.35 ? -1 : 0, false],
    ] as const) {
      if (style.isSkirt) {
        pxRect(ctx, lx, -1 + lift, 5, 14, P_INK);
        pxRect(ctx, lx + 1, -1 + lift, 3, 6, isBack ? style.skinShadow : style.skin);
        pxRect(ctx, lx + 1, 5 + lift, 3, 5, style.socks ?? '#d6d0c4');
        pxRect(ctx, lx, 11 + lift, 6, 3, P_INK);
        pxRect(ctx, lx + 1, 11 + lift, 4, 2, style.shoe);
        pxRect(ctx, lx + 1, 13 + lift, 4, 1, '#94a3b8');
      } else {
        pxRect(ctx, lx, -2 + lift, 5, 14, P_INK);
        pxRect(ctx, lx + 1, -2 + lift, 3, 13, isBack ? style.bottomDark : style.bottom);
        pxRect(ctx, lx, 11 + lift, 7, 3, P_INK);
        pxRect(ctx, lx + 1, 11 + lift, 5, 2, style.shoe);
        pxRect(ctx, lx + 1, 13 + lift, 5, 1, '#94a3b8'); // crisp sole edge
      }
    }

    // 4. Sleek side-profile torso (angled collar, shaded sweater/blazer, narrow waist)
    pxRect(ctx, -5, ty, 10, 2, P_INK);
    pxRect(ctx, -5, ty + 2, 10, 14, P_INK);
    pxRect(ctx, -4, ty + 1, 8, 3, style.topLight);
    pxRect(ctx, -4, ty + 4, 8, 11, style.top);
    pxRect(ctx, -4, ty + 4, 3, 11, style.topShadow);
    pxRect(ctx, 1, ty + 1, 4, 3, style.collar);
    pxRect(ctx, 3, ty + 3, 2, 6, style.ribbon);

    if (style.isSkirt) {
      pxRect(ctx, -6, ty + 12, 12, 3, P_INK);
      pxRect(ctx, -7, ty + 15, 14, 5, P_INK);
      pxRect(ctx, -5, ty + 13, 10, 2, style.bottom);
      pxRect(ctx, -6, ty + 15, 12, 4, style.bottom);
      pxRect(ctx, -4, ty + 14, 2, 5, style.bottomDark);
      pxRect(ctx, 1, ty + 14, 2, 5, style.bottomDark);
    }

    // Neck connecting torso cleanly to sculpted chin
    pxRect(ctx, -2, ty - 2, 4, 3, P_INK);
    pxRect(ctx, -1, ty - 2, 3, 3, style.skinShadow);

    // 5. Front articulated arm + sleeve cuff + hand
    pxRect(ctx, -2 + armFront, ty + 3, 4, 8, P_INK);
    pxRect(ctx, -1 + armFront, ty + 4, 2, 7, style.topLight);
    pxRect(ctx, -1 + armFront, ty + 11, 3, 4, P_INK);
    pxRect(ctx, 0 + armFront, ty + 11, 2, 3, style.skin);

    // 6. Contoured human side-profile head
    drawContouredHeadSide(ctx, hy, style.skin, style.skinShadow, style.skinHighlight);

    // Expressive realistic anime-horror side eye + subtle mouth line
    pxRect(ctx, 3, hy + 6, 3, 1, P_INK);
    pxRect(ctx, 3, hy + 7, 3, 4, '#ece7de');
    pxRect(ctx, 4, hy + 7, 2, 4, style.eyeColor);
    pxRect(ctx, 4, hy + 8, 1, 1, '#ffffff');
    pxRect(ctx, 5, hy + 12, 2, 1, style.skinShadow);
    if (style.mustache) {
      pxRect(ctx, 4, hy + 11, 4, 2, '#475569');
    }

    // 7. Rounded layered hair crown + parted temple lock + nape curves
    pxRect(ctx, -6, hy - 2, 11, 2, P_INK);
    pxRect(ctx, -8, hy, 15, 4, P_INK);
    pxRect(ctx, -5, hy - 1, 9, 2, style.hairLight);
    pxRect(ctx, -7, hy + 1, 13, 3, style.hair);
    pxRect(ctx, -8, hy + 4, 7, 10, P_INK);
    pxRect(ctx, -7, hy + 4, 6, 9, style.hairDark);
    pxRect(ctx, -6, hy + 4, 4, 8, style.hair);
    pxRect(ctx, -1, hy + 3, 3, 7, style.hair);
    pxRect(ctx, 0, hy + 9, 2, 3, style.hairDark);
    pxRect(ctx, 4, hy + 2, 3, 4, style.hair);
    pxRect(ctx, 5, hy + 5, 2, 2, style.hairDark);
    if (style.hairClip) {
      pxRect(ctx, -1, hy + 2, 4, 2, style.hairClip);
    }

    if (style.beret) {
      pxRect(ctx, -7, hy - 5, 13, 2, P_INK);
      pxRect(ctx, -9, hy - 3, 16, 3, P_INK);
      pxRect(ctx, -7, hy - 4, 12, 3, style.beret.main);
      pxRect(ctx, -6, hy - 1, 11, 1, style.beret.rim);
    }
    if (style.cap) {
      pxRect(ctx, -7, hy - 5, 13, 2, P_INK);
      pxRect(ctx, -8, hy - 3, 15, 3, P_INK);
      pxRect(ctx, -7, hy - 4, 12, 3, style.cap.main);
      pxRect(ctx, 2, hy - 1, 7, 2, style.cap.visor);
    }

    if (style.hasFlashlight) {
      pxRect(ctx, 1 + armFront, ty + 12, 6, 3, P_INK);
      pxRect(ctx, 2 + armFront, ty + 13, 3, 1, '#64748b');
      pxRect(ctx, 5 + armFront, ty + 13, 2, 1, style.flashlightGlow ?? '#fde68a');
    }

    ctx.restore();
    ctx.restore();
    return;
  }

  // --- FRONT ('down') OR BACK ('up') CONTOURED VIEW ---
  const facingBack = dir === 'up';
  const b = Math.round(bob);
  const lStep = moving ? Math.round(Math.sin(walkPhase) * 2.5) : 0;
  const rStep = -lStep;
  const ty = -19 + b;
  const hy = -37 + b;

  // Back flowing long hair behind shoulders
  if (style.longHair && !facingBack) {
    pxRect(ctx, -9, hy + 5, 18, 13, P_INK);
    pxRect(ctx, -8 + hairSway, hy + 17, 16, 8, P_INK);
    pxRect(ctx, -8, hy + 6, 16, 12, style.hairDark);
    pxRect(ctx, -7 + hairSway, hy + 17, 14, 7, style.hairDark);
  }

  // Slender human legs (thigh -> knee/sock -> contoured loafer/sneaker)
  if (style.isSkirt) {
    for (const [lx, off] of [
      [-5, lStep],
      [2, rStep],
    ]) {
      const lift = Math.min(0, off);
      pxRect(ctx, lx - 1, -1 + lift, 5, 14, P_INK);
      pxRect(ctx, lx, -1 + lift, 3, 6, style.skinShadow);
      pxRect(ctx, lx, 5 + lift, 3, 6, style.socks ?? '#d6d0c4');
      pxRect(ctx, lx - 1, 11 + lift, 5, 3, P_INK);
      pxRect(ctx, lx, 11 + lift, 3, 2, style.shoe);
      pxRect(ctx, lx, 13 + lift, 3, 1, '#94a3b8');
    }
  } else {
    for (const [lx, off] of [
      [-5, lStep],
      [1, rStep],
    ]) {
      const lift = Math.min(0, off);
      pxRect(ctx, lx - 1, -2 + lift, 5, 14, P_INK);
      pxRect(ctx, lx, -2 + lift, 3, 12, style.bottom);
      pxRect(ctx, lx, 4 + lift, 3, 1, style.bottomDark);
      pxRect(ctx, lx - 1, 11 + lift, 5, 3, P_INK);
      pxRect(ctx, lx, 11 + lift, 3, 2, style.shoe);
      pxRect(ctx, lx, 13 + lift, 3, 1, '#94a3b8');
    }
  }

  // Articulated slender arms with sloped shoulder caps & hands
  const aL = moving ? Math.round(stride * 2.2) : 0;
  const aR = style.waving ? -6 + Math.round(Math.sin(timeSec * 5) * 2) : -aL;

  pxRect(ctx, -9, ty + 2 + aL, 4, 13, P_INK);
  pxRect(ctx, -8, ty + 3 + aL, 2, 8, style.topShadow);
  pxRect(ctx, -8, ty + 11 + aL, 2, 3, style.skinShadow);

  pxRect(ctx, 5, ty + 2 + aR, 4, 13, P_INK);
  pxRect(ctx, 6, ty + 3 + aR, 2, 8, style.top);
  pxRect(ctx, 6, ty + 11 + aR, 2, 3, style.skin);

  // Sleek tapered torso (sloped shoulders -> chest -> narrow waist -> hip/skirt flare)
  pxRect(ctx, -6, ty, 12, 2, P_INK);
  pxRect(ctx, -7, ty + 2, 14, 8, P_INK);
  pxRect(ctx, -6, ty + 10, 12, 6, P_INK);
  pxRect(ctx, -5, ty + 1, 10, 2, style.topLight);
  pxRect(ctx, -6, ty + 3, 12, 7, style.top);
  pxRect(ctx, -5, ty + 10, 10, 5, style.topShadow);

  // Subtle neck
  pxRect(ctx, -2, ty - 2, 4, 3, P_INK);
  pxRect(ctx, -1, ty - 2, 2, 3, style.skinShadow);

  if (style.isSkirt) {
    pxRect(ctx, -4, ty + 1, 8, 4, style.collar);
    if (!facingBack) {
      pxRect(ctx, -2, ty + 3, 4, 3, style.ribbon);
      pxRect(ctx, -1, ty + 6, 2, 2, style.ribbon);
    }
    pxRect(ctx, -7, ty + 12, 14, 3, P_INK);
    pxRect(ctx, -8, ty + 15, 16, 5, P_INK);
    pxRect(ctx, -6, ty + 13, 12, 2, style.bottom);
    pxRect(ctx, -7, ty + 15, 14, 4, style.bottom);
    for (let sx = -5; sx <= 4; sx += 4) {
      pxRect(ctx, sx, ty + 14, 2, 5, style.bottomDark);
    }
  } else {
    if (!facingBack) {
      pxRect(ctx, -4, ty + 1, 8, 6, style.collar);
      pxRect(ctx, -1, ty + 2, 2, 9, style.ribbon);
    }
    if (style.keyring) {
      pxRect(ctx, 4, ty + 13, 3, 3, '#cbd5e1');
    }
  }

  // Head
  drawContouredHeadFront(ctx, hy, style.skin, style.skinShadow, style.skinHighlight);

  if (facingBack) {
    pxRect(ctx, -6, hy - 2, 12, 2, P_INK);
    pxRect(ctx, -8, hy, 16, 3, P_INK);
    pxRect(ctx, -9, hy + 3, 18, 9, P_INK);
    pxRect(ctx, -7, hy + 12, 14, 4, P_INK);
    pxRect(ctx, -6, hy - 1, 12, 2, style.hair);
    pxRect(ctx, -8, hy + 1, 16, 11, style.hair);
    pxRect(ctx, -5, hy + 1, 10, 2, style.hairLight);
    pxRect(ctx, -6, hy + 11, 12, 4, style.hairDark);
    if (style.longHair) {
      pxRect(ctx, -8 + hairSway, hy + 12, 16, 10, P_INK);
      pxRect(ctx, -7 + hairSway, hy + 12, 14, 9, style.hair);
      pxRect(ctx, -6 + hairSway, hy + 18, 12, 3, style.hairDark);
    }
  } else {
    pxRect(ctx, -5, hy + 6, 3, 1, P_INK);
    pxRect(ctx, 2, hy + 6, 3, 1, P_INK);
    pxRect(ctx, -5, hy + 7, 3, 4, '#ece7de');
    pxRect(ctx, 2, hy + 7, 3, 4, '#ece7de');
    pxRect(ctx, -4, hy + 7, 2, 4, style.eyeColor);
    pxRect(ctx, 2, hy + 7, 2, 4, style.eyeColor);
    pxRect(ctx, -4, hy + 8, 1, 1, '#ffffff');
    pxRect(ctx, 2, hy + 8, 1, 1, '#ffffff');

    pxRect(ctx, 0, hy + 10, 1, 1, style.skinShadow);
    pxRect(ctx, -1, hy + 12, 2, 1, style.skinShadow);
    if (style.mustache) {
      pxRect(ctx, -4, hy + 11, 8, 2, '#475569');
    }

    pxRect(ctx, -6, hy - 2, 12, 2, P_INK);
    pxRect(ctx, -8, hy, 16, 4, P_INK);
    pxRect(ctx, -6, hy - 1, 12, 2, style.hair);
    pxRect(ctx, -7, hy + 1, 14, 3, style.hair);
    pxRect(ctx, -4, hy, 8, 2, style.hairLight);

    pxRect(ctx, -8, hy + 3, 3, 5, style.hair);
    pxRect(ctx, -7, hy + 7, 1, 2, style.hairDark);
    pxRect(ctx, -4, hy + 3, 3, 3, style.hairDark);
    pxRect(ctx, 1, hy + 3, 3, 3, style.hair);
    pxRect(ctx, 5, hy + 3, 3, 5, style.hairDark);
    pxRect(ctx, 6, hy + 7, 1, 2, style.hairDark);

    if (style.longHair) {
      pxRect(ctx, -9, hy + 4, 2, 10, style.hair);
      pxRect(ctx, 7, hy + 4, 2, 10, style.hair);
    }
    if (style.hairClip) {
      pxRect(ctx, 4, hy + 1, 4, 2, style.hairClip);
    }
  }

  if (style.beret) {
    pxRect(ctx, -7, hy - 5, 14, 2, P_INK);
    pxRect(ctx, -9, hy - 3, 18, 3, P_INK);
    pxRect(ctx, -7, hy - 4, 14, 3, style.beret.main);
    pxRect(ctx, -7, hy - 1, 14, 1, style.beret.rim);
  }
  if (style.cap) {
    pxRect(ctx, -7, hy - 5, 14, 2, P_INK);
    pxRect(ctx, -9, hy - 3, 18, 3, P_INK);
    pxRect(ctx, -7, hy - 4, 14, 3, style.cap.main);
    pxRect(ctx, -8, hy - 1, 16, 2, style.cap.visor);
  }

  if (style.hasFlashlight && !facingBack) {
    pxRect(ctx, 5, ty + 11 + aR, 4, 4, P_INK);
    pxRect(ctx, 6, ty + 12 + aR, 2, 2, style.flashlightGlow ?? '#fde68a');
  }

  ctx.restore();
}

export function drawStudentSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  gender: Gender,
  timeSec: number,
  invisible = false
) {
  if (gender === 'female') {
    drawHorrorPixelHuman(
      ctx,
      x,
      y,
      angle,
      moving,
      timeSec,
      {
        skin: '#dec3ad',
        skinHighlight: '#ebd4c1',
        skinShadow: '#ab8a71',
        hair: '#2d1f17',
        hairLight: '#4a3529',
        hairDark: '#170f0b',
        top: '#d4cdc1',
        topLight: '#e7e1d7',
        topShadow: '#a39a8c',
        collar: '#ebe5dc',
        ribbon: '#6e1e26',
        bottom: '#241a18',
        bottomDark: '#140d0c',
        socks: '#d1cbc0',
        shoe: '#141010',
        eyeColor: '#291814',
        isSkirt: true,
        longHair: true,
        hairClip: '#7f1d1d',
        hasFlashlight: true,
        flashlightGlow: '#fef08a',
      },
      invisible
    );
  } else {
    drawHorrorPixelHuman(
      ctx,
      x,
      y,
      angle,
      moving,
      timeSec,
      {
        skin: '#dabfa6',
        skinHighlight: '#e8d0ba',
        skinShadow: '#a6856c',
        hair: '#241c18',
        hairLight: '#3f322c',
        hairDark: '#120d0b',
        top: '#2a282d',
        topLight: '#423e45',
        topShadow: '#18161a',
        collar: '#ded7cb',
        ribbon: '#7f1d1d',
        bottom: '#18161a',
        bottomDark: '#0e0c0f',
        shoe: '#0c0a0b',
        eyeColor: '#1f1816',
        hasFlashlight: true,
        flashlightGlow: '#fef08a',
      },
      invisible
    );
  }
}

export function drawSebastianSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  timeSec: number,
  invisible = false
) {
  drawHorrorPixelHuman(
    ctx,
    x,
    y,
    angle,
    moving,
    timeSec,
    {
      skin: '#dec4ac',
      skinHighlight: '#ebd5c1',
      skinShadow: '#ab8b71',
      hair: '#c9a13c',
      hairLight: '#e3c366',
      hairDark: '#8a6b20',
      top: '#323a45',
      topLight: '#475261',
      topShadow: '#1e242b',
      collar: '#e2dcd2',
      ribbon: '#475569',
      bottom: '#1e2229',
      bottomDark: '#101318',
      shoe: '#0e0c0c',
      eyeColor: '#2563eb',
      hasFlashlight: true,
      flashlightGlow: '#e2e8f0',
    },
    invisible
  );
}

export function drawMateusSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  timeSec: number,
  invisible = false
) {
  drawHorrorPixelHuman(
    ctx,
    x,
    y,
    angle,
    moving,
    timeSec,
    {
      skin: '#d6b79e',
      skinHighlight: '#e4c9b3',
      skinShadow: '#a07e64',
      hair: '#241c19',
      hairLight: '#40332d',
      hairDark: '#120d0c',
      top: '#2e2226',
      topLight: '#47363b',
      topShadow: '#1a1215',
      collar: '#dfd8cc',
      ribbon: '#7f1d1d',
      bottom: '#181517',
      bottomDark: '#0d0b0c',
      shoe: '#0c0a0b',
      eyeColor: '#2c1912',
      hasFlashlight: true,
      flashlightGlow: '#fde68a',
    },
    invisible
  );
}

export function drawSikoSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  timeSec: number,
  invisible = false
) {
  drawHorrorPixelHuman(
    ctx,
    x,
    y,
    angle,
    moving,
    timeSec,
    {
      skin: '#dec3ad',
      skinHighlight: '#ebd4c1',
      skinShadow: '#a6876f',
      hair: '#292422',
      hairLight: '#4a413e',
      hairDark: '#141110',
      top: '#1c2430',
      topLight: '#2e3c4f',
      topShadow: '#0f141c',
      collar: '#e2ddd4',
      ribbon: '#0369a1',
      bottom: '#1b2029',
      bottomDark: '#0f131a',
      shoe: '#0c0a0b',
      eyeColor: '#0369a1',
      beret: { main: '#242c38', rim: '#7dd3fc' },
      hasFlashlight: true,
      flashlightGlow: '#bae6fd',
    },
    invisible
  );
}

export function drawYumoSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawHorrorPixelHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skin: '#e3cebb',
    skinHighlight: '#f0dfd0',
    skinShadow: '#b39982',
    hair: '#cfd6df',
    hairLight: '#eef2f6',
    hairDark: '#8b95a3',
    top: '#242833',
    topLight: '#383e4f',
    topShadow: '#14171f',
    collar: '#d8dde3',
    ribbon: '#6ee7b7',
    bottom: '#1c2029',
    bottomDark: '#0f1218',
    socks: '#d8dde3',
    shoe: '#100e10',
    eyeColor: '#10b981',
    isSkirt: true,
    longHair: true,
    hairClip: '#a7f3d0',
  });
}

export function drawYumoFallenSprite(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  ctx.fillStyle = 'rgba(72, 10, 14, 0.88)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 22, 11, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(130, 22, 24, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-2, 3, 15, 7, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Contoured fallen form
  pxRect(ctx, -13, -5, 20, 10, P_INK);
  pxRect(ctx, -11, -4, 16, 8, '#191e28');
  pxRect(ctx, -19, -5, 10, 10, P_INK);
  pxRect(ctx, -18, -4, 8, 8, '#d8dde3');
  pxRect(ctx, -17, -3, 5, 4, '#bae6fd');
  pxRect(ctx, 7, 1, 8, 5, P_INK);
  pxRect(ctx, 8, 2, 6, 3, '#6ee7b7');

  ctx.restore();
}

export function drawLucySprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  ghostly: boolean
) {
  drawHorrorPixelHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skin: ghostly ? '#c7d5e0' : '#dec3ad',
    skinHighlight: ghostly ? '#dee8f0' : '#ebd4c1',
    skinShadow: ghostly ? '#869bad' : '#a6876f',
    hair: '#422a26',
    hairLight: '#66433d',
    hairDark: '#241613',
    top: '#cfc8bc',
    topLight: '#e3ddd3',
    topShadow: '#9e9588',
    collar: '#e5dfd6',
    ribbon: '#a78bfa',
    bottom: '#202430',
    bottomDark: '#12151e',
    socks: '#cfc9bd',
    shoe: '#100e10',
    eyeColor: ghostly ? '#38bdf8' : '#312e81',
    isSkirt: true,
    longHair: true,
    ghostly,
  });
}

export function drawMilitaSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawHorrorPixelHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skin: '#dfc5b0',
    skinHighlight: '#edd6c4',
    skinShadow: '#a88971',
    hair: '#362019',
    hairLight: '#543429',
    hairDark: '#1c0f0b',
    top: '#cfc8bc',
    topLight: '#e3ddd3',
    topShadow: '#9e9588',
    collar: '#e5dfd6',
    ribbon: '#7dd3fc',
    bottom: '#1f2633',
    bottomDark: '#121720',
    socks: '#cfc9bd',
    shoe: '#100e10',
    eyeColor: '#1f1816',
    isSkirt: true,
    longHair: true,
  });
}

export function drawJanitorSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawHorrorPixelHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skin: '#787e87',
    skinHighlight: '#90969e',
    skinShadow: '#434852',
    hair: '#1e2128',
    hairLight: '#333842',
    hairDark: '#0b0c10',
    top: '#24252b',
    topLight: '#383a42',
    topShadow: '#121317',
    collar: '#525761',
    ribbon: '#24252b',
    bottom: '#17181c',
    bottomDark: '#0a0b0d',
    shoe: '#080708',
    eyeColor: '#0c0a0b',
    isAdult: true,
    keyring: true,
    cap: { main: '#242730', visor: '#0e1014' },
  });
}

export function drawNightGuardSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawHorrorPixelHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skin: '#d6b49a',
    skinHighlight: '#e4c6b0',
    skinShadow: '#9e7c63',
    hair: '#383e47',
    hairLight: '#59616e',
    hairDark: '#1b1f24',
    top: '#242c38',
    topLight: '#374254',
    topShadow: '#141921',
    collar: '#cbd5e1',
    ribbon: '#141921',
    bottom: '#141820',
    bottomDark: '#0a0c10',
    shoe: '#0a090a',
    eyeColor: '#1a1c20',
    isAdult: true,
    mustache: true,
    cap: { main: '#1e2530', visor: '#0a0d12', badge: '#d97706' },
    hasFlashlight: true,
    flashlightGlow: '#fef08a',
  });
}

export function drawMotherSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawHorrorPixelHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skin: '#e2c1a8',
    skinHighlight: '#efd3be',
    skinShadow: '#b08c72',
    hair: '#5c3a21',
    hairLight: '#855836',
    hairDark: '#362111',
    top: '#be123c',
    topLight: '#e11d48',
    topShadow: '#881337',
    collar: '#fff1f2',
    ribbon: '#fda4af',
    bottom: '#334155',
    bottomDark: '#1e293b',
    shoe: '#451a03',
    eyeColor: '#3b2416',
    isAdult: true,
    longHair: true,
    waving: true,
  });
}

/**
 * Contoured Indie Horror Spectral Girl Ghost (tapered floating tattered gown, organic hair, hollow eyes)
 */
function drawEerieGhostGirl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  opts: {
    hair: string;
    hairDark: string;
    gown: string;
    gownShade: string;
    stain: string;
    eyeGlow: string;
    stunned?: boolean;
    isIllusion?: boolean;
    stunnedTimer?: number;
  }
) {
  const hover = opts.stunned ? 0 : Math.sin(timeSec * (chasing ? 9.5 : 3.8)) * 2.5;
  const twitch = opts.stunned
    ? Math.sin(timeSec * 45) * 0.7
    : opts.isIllusion
      ? Math.sin(timeSec * 39) * 2.4
      : chasing
        ? Math.sin(timeSec * 25) * 1.1
        : 0;

  ctx.save();
  ctx.translate(Math.round(x + twitch), Math.round(y));
  ctx.globalAlpha = opts.isIllusion ? 0.68 + 0.2 * Math.sin(timeSec * 15) : 0.88;

  // Cold spectral mist shadow beneath floating apparition
  ctx.fillStyle = 'rgba(5, 4, 4, 0.52)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 11, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const gy = -15 + hover;
  const hy = -33 + hover;

  // Long straight tattered hair draping behind head/shoulders
  pxRect(ctx, -8, hy + 4, 16, 22, P_INK);
  pxRect(ctx, -9, hy + 10, 18, 18, P_INK);
  pxRect(ctx, -8, hy + 5, 16, 21, opts.hairDark);

  // Thin gaunt ghostly arms draping cleanly at sides
  pxRect(ctx, -9, gy + 2, 3, 12, P_INK);
  pxRect(ctx, -8, gy + 3, 2, 7, opts.gownShade);
  pxRect(ctx, -8, gy + 10, 2, 3, '#a39f95');

  pxRect(ctx, 6, gy + 2, 3, 12, P_INK);
  pxRect(ctx, 7, gy + 3, 2, 7, opts.gownShade);
  pxRect(ctx, 7, gy + 10, 2, 3, '#a39f95');

  // Tapered tattered ghost gown (narrower shoulders -> flaring ragged mist hem)
  pxRect(ctx, -6, gy, 12, 8, P_INK);
  pxRect(ctx, -7, gy + 8, 14, 13, P_INK);
  pxRect(ctx, -5, gy + 1, 10, 7, opts.stunned ? '#bae6fd' : opts.gown);
  pxRect(ctx, -6, gy + 8, 12, 12, opts.stunned ? '#bae6fd' : opts.gown);

  // Grime & dried blood stains + tattered sway tails
  pxRect(ctx, -5, gy + 9, 3, 10, opts.gownShade);
  pxRect(ctx, 2, gy + 6, 3, 12, opts.stain);
  const wisp1 = Math.round(Math.sin(timeSec * 5) * 1.5);
  const wisp2 = Math.round(Math.cos(timeSec * 4.5) * 1.5);
  pxRect(ctx, -6 + wisp1, gy + 20, 3, 4, P_INK);
  pxRect(ctx, -5 + wisp1, gy + 20, 2, 3, opts.gownShade);
  pxRect(ctx, -1 + wisp2, gy + 20, 3, 5, P_INK);
  pxRect(ctx, 0 + wisp2, gy + 20, 2, 4, opts.stain);
  pxRect(ctx, 3 + wisp1, gy + 20, 3, 4, P_INK);
  pxRect(ctx, 4 + wisp1, gy + 20, 2, 3, opts.gownShade);

  // Contoured pale corpse face
  drawContouredHeadFront(ctx, hy, '#b5b1a6', '#7d786d', '#c9c5ba');

  // Deep hollow eye sockets + eerie glint
  pxRect(ctx, -5, hy + 7, 4, 4, '#141110');
  pxRect(ctx, 1, hy + 7, 4, 4, '#141110');
  if (chasing || opts.stunned || opts.isIllusion) {
    pxRect(ctx, -4, hy + 8, 2, 2, opts.stunned ? '#38bdf8' : opts.eyeGlow);
    pxRect(ctx, 2, hy + 8, 2, 2, opts.stunned ? '#38bdf8' : opts.eyeGlow);
  }

  // Rounded hair crown + wispy hanging locks framing cheekbones
  pxRect(ctx, -6, hy - 2, 12, 2, P_INK);
  pxRect(ctx, -8, hy, 16, 4, P_INK);
  pxRect(ctx, -6, hy - 1, 12, 2, opts.hair);
  pxRect(ctx, -7, hy + 1, 14, 3, opts.hair);
  pxRect(ctx, -7, hy + 3, 3, 14, opts.hair);
  pxRect(ctx, 4, hy + 3, 3, 14, opts.hair);
  pxRect(ctx, -3, hy + 3, 2, 5, opts.hairDark);
  pxRect(ctx, 1, hy + 3, 2, 5, opts.hairDark);

  if (opts.stunned && opts.stunnedTimer) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 15, 6, Math.sin(timeSec * 5) * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    const secs = Math.max(1, Math.ceil(opts.stunnedTimer));
    pxRect(ctx, -14, -48, 28, 13, 'rgba(8, 47, 73, 0.9)');
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${secs}s`, 0, -41);
  }

  ctx.restore();
}

export function drawBlondeGhostSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  _isNightmare = false,
  isIllusion = false,
  stunnedTimer = 0
) {
  drawEerieGhostGirl(ctx, x, y, chasing, timeSec, {
    hair: isIllusion ? '#8b5cf6' : '#a8842c',
    hairDark: isIllusion ? '#581c87' : '#6e5316',
    gown: isIllusion ? '#c4b5fd' : '#a39e93',
    gownShade: isIllusion ? '#7e22ce' : '#736e63',
    stain: isIllusion ? '#581c87' : '#6e1919',
    eyeGlow: chasing ? '#ef4444' : '#facc15',
    stunned: stunnedTimer > 0 && !isIllusion,
    isIllusion,
    stunnedTimer,
  });
}

export function drawRedGirlSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  _isNightmare = false,
  isIllusion = false,
  stunnedTimer = 0
) {
  drawEerieGhostGirl(ctx, x, y, chasing, timeSec, {
    hair: '#1a1514',
    hairDark: '#0b0808',
    gown: '#991b1b',
    gownShade: '#691010',
    stain: '#450a0a',
    eyeGlow: '#ff2424',
    stunned: stunnedTimer > 0 && !isIllusion,
    isIllusion,
    stunnedTimer,
  });
}

/**
 * Spectral Male 1984 Janitor Ghost Renderer
 * Shared between the Main Story Pursuer ("O Zelador de 1984 / Vigilante") and the Guardian Vigilante Spirit.
 */
function drawMaleJanitorGhostCore(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  opts: {
    isNightmare?: boolean;
    isIllusion?: boolean;
    isGuardian?: boolean;
  }
) {
  const { isNightmare = false, isIllusion = false, isGuardian = false } = opts;
  const hover = Math.sin(timeSec * (chasing ? 7.2 : 3.4)) * (isNightmare ? 3.5 : 2.6);
  const driftX = isIllusion
    ? Math.sin(timeSec * 37) * 2.5
    : chasing
      ? Math.sin(timeSec * 18) * 1.4
      : Math.sin(timeSec * 2.1) * 1.0;

  ctx.save();
  ctx.translate(Math.round(x + driftX), Math.round(y));

  // Faint eerie spectral mist pool beneath hovering 1984 janitor apparition
  const auraGrad = ctx.createRadialGradient(0, 8, 2, 0, 8, 23);
  auraGrad.addColorStop(
    0,
    isGuardian
      ? 'rgba(56, 189, 248, 0.30)'
      : chasing
        ? 'rgba(185, 28, 28, 0.36)'
        : isIllusion
          ? 'rgba(139, 92, 246, 0.28)'
          : 'rgba(100, 116, 139, 0.28)'
  );
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.ellipse(0, 10, 19, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (chasing || isIllusion) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    const trailOff = -Math.sin(timeSec * 6) * 5;
    ctx.fillStyle = isIllusion ? '#a855f7' : isGuardian ? '#38bdf8' : '#64748b';
    ctx.beginPath();
    ctx.ellipse(trailOff, -12 + hover, 11, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.globalAlpha = isIllusion
    ? 0.62 + 0.18 * Math.sin(timeSec * 15)
    : isGuardian
      ? 0.78 + 0.1 * Math.sin(timeSec * 3.5)
      : 0.84 + 0.08 * Math.sin(timeSec * 3.8);

  const ty = -20 + hover;
  const hy = -39 + hover;

  // 1984 Janitor palette (stained charcoal-navy work coveralls + tarnished brass hardware)
  const coatOuter = isIllusion ? '#2e1065' : isGuardian ? '#0f172a' : '#0e131a';
  const coatCore = isIllusion ? '#4c1d95' : isGuardian ? '#1e3a5f' : '#263140';
  const coatLight = isIllusion ? '#7c3aed' : isGuardian ? '#38bdf8' : '#475569';
  const stainCol = isIllusion ? '#7e22ce' : isGuardian ? '#0284c7' : '#6b1414';

  // Broad male shoulders & gaunt outstretched janitor arms
  const armBob = Math.sin(timeSec * (chasing ? 8.2 : 3.2)) * 2;
  pxRect(ctx, -13, ty + 2 + armBob, 5, 16, coatOuter);
  pxRect(ctx, -12, ty + 3 + armBob, 3, 11, coatCore);
  pxRect(ctx, -12, ty + 14 + armBob, 3, 4, '#9aa5b5'); // pale corpse hand

  pxRect(ctx, 8, ty + 2 - armBob, 5, 16, coatOuter);
  pxRect(ctx, 9, ty + 3 - armBob, 3, 11, coatCore);
  pxRect(ctx, 9, ty + 14 - armBob, 3, 4, '#9aa5b5');

  // Ghostly swinging Janitor Storm Lantern held in right hand
  const lanternSwing = Math.round(Math.sin(timeSec * (chasing ? 10 : 4)) * 1.5);
  const lx = 9 + lanternSwing;
  const ly = ty + 16 - armBob;
  pxRect(ctx, lx, ly - 1, 2, 3, '#94a3b8'); // wire bail
  pxRect(ctx, lx - 2, ly + 2, 6, 8, '#090a0f');
  pxRect(
    ctx,
    lx - 1,
    ly + 3,
    4,
    5,
    isGuardian ? '#38bdf8' : chasing ? '#ef4444' : '#f59e0b'
  );
  const lanternGlow = ctx.createRadialGradient(lx + 1, ly + 5, 1, lx + 1, ly + 5, 13);
  lanternGlow.addColorStop(
    0,
    isGuardian
      ? 'rgba(56, 189, 248, 0.45)'
      : chasing
        ? 'rgba(239, 68, 68, 0.48)'
        : 'rgba(245, 158, 11, 0.36)'
  );
  lanternGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(lx + 1, ly + 5, 13, 0, Math.PI * 2);
  ctx.fill();

  // Tattered 1984 Janitor Work Coveralls torso (broad chest, utility pocket, chest badge, collar)
  pxRect(ctx, -8, ty, 16, 2, coatOuter);
  pxRect(ctx, -9, ty + 2, 18, 17, coatOuter);
  pxRect(ctx, -7, ty + 1, 14, 17, coatCore);
  pxRect(ctx, -6, ty + 2, 4, 14, coatLight); // fold highlight
  // Open work shirt collar + 1984 breast pocket & brass janitor badge
  pxRect(ctx, -4, ty + 1, 8, 5, '#64748b');
  pxRect(ctx, -2, ty + 2, 4, 4, '#334155');
  pxRect(ctx, 2, ty + 5, 4, 4, '#111827'); // pocket
  pxRect(ctx, -6, ty + 5, 3, 3, '#eab308'); // 1984 brass janitor badge
  // Belt + dangling phantom brass keyring
  pxRect(ctx, -7, ty + 12, 14, 2, '#0b0e14');
  pxRect(ctx, -2, ty + 12, 3, 2, '#ca8a04');
  pxRect(ctx, -7, ty + 14, 3, 5, '#eab308');
  pxRect(ctx, -8, ty + 17, 2, 3, '#ca8a04');
  // Rust / 1984 blood stain on coveralls
  pxRect(ctx, 1, ty + 9, 4, 7, stainCol);

  // Floating tattered mist tails below waist (legless 1984 ghost!)
  for (let i = 0; i < 4; i++) {
    const wx = -7 + i * 4;
    const sway = Math.round(Math.sin(timeSec * 6.2 + i * 1.4) * 1.8);
    const tailH = i === 1 || i === 2 ? 11 : 7;
    pxRect(ctx, wx + sway, ty + 18, 3, tailH, coatOuter);
    pxRect(ctx, wx + sway, ty + 18, 2, tailH - 2, i % 2 === 0 ? coatLight : coatCore);
  }

  // Upward-drifting spectral ectoplasm motes
  for (let m = 0; m < 3; m++) {
    const mx = Math.sin(timeSec * 3.1 + m * 2.2) * 13;
    const my = ty + 16 - ((timeSec * 16 + m * 11) % 36);
    pxRect(
      ctx,
      mx,
      my,
      2,
      2,
      isGuardian
        ? 'rgba(125, 211, 252, 0.7)'
        : chasing
          ? 'rgba(248, 113, 113, 0.72)'
          : 'rgba(203, 213, 225, 0.58)'
    );
  }

  // Pale male spectral face (sunken eye hollows, thick 1984 mustache, stern jaw)
  drawContouredHeadFront(
    ctx,
    hy,
    isIllusion ? '#d8ccf0' : isGuardian ? '#cbd5e1' : '#b4bdc7',
    isIllusion ? '#8b6fc2' : '#64748b',
    isIllusion ? '#ede9fe' : '#e2e8f0'
  );

  // Grizzled side hair tufts under cap
  pxRect(ctx, -9, hy + 2, 2, 6, '#334155');
  pxRect(ctx, 7, hy + 2, 2, 6, '#334155');

  // Hollow spectral eye cavities + piercing gaze
  pxRect(ctx, -5, hy + 6, 4, 4, '#090a0f');
  pxRect(ctx, 1, hy + 6, 4, 4, '#090a0f');
  const eyeCol = isGuardian
    ? '#38bdf8'
    : chasing || isNightmare
      ? '#ef4444'
      : isIllusion
        ? '#c084fc'
        : '#f87171';
  pxRect(ctx, -4, hy + 7, 2, 2, eyeCol);
  pxRect(ctx, 2, hy + 7, 2, 2, eyeCol);

  // Iconic thick gray-slate Janitor Mustache & shadowed jaw
  pxRect(ctx, -5, hy + 10, 10, 2, '#334155');
  pxRect(ctx, -4, hy + 11, 8, 2, '#475569');
  pxRect(ctx, -2, hy + 13, 4, 1, '#0b0a0d');

  // Authentic Peaked 1984 Caretaker / Janitor Cap with brass crest & brim
  pxRect(ctx, -7, hy - 5, 14, 2, P_INK);
  pxRect(ctx, -9, hy - 3, 18, 4, P_INK);
  pxRect(ctx, -7, hy - 4, 14, 3, isGuardian ? '#1e3a5f' : '#1b2430');
  pxRect(ctx, -5, hy - 4, 10, 1, '#475569');
  pxRect(ctx, -1, hy - 3, 2, 2, '#eab308'); // brass caretaker cap badge
  pxRect(ctx, -8, hy - 1, 16, 2, '#080b10'); // peaked visor brim

  ctx.restore();
}

export function drawGuardianGhostSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawMaleJanitorGhostCore(ctx, x, y, false, timeSec, { isGuardian: true });
}

export function drawFirstVictimGhostSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawEerieGhostGirl(ctx, x, y, false, timeSec, {
    hair: '#1c1917',
    hairDark: '#0c0a09',
    gown: '#57534e',
    gownShade: '#292524',
    stain: '#44403c',
    eyeGlow: '#fde047',
  });
}

/**
 * Initial Pursuer — Spectral Ghost of the Deceased 1984 Male Janitor
 */
export function drawStalkerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  isNightmare = false,
  isIllusion = false
) {
  drawMaleJanitorGhostCore(ctx, x, y, chasing, timeSec, {
    isNightmare,
    isIllusion,
    isGuardian: false,
  });
}

export function drawPossessedJanitorSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  isNightmare = false,
  isIllusion = false
) {
  const stride = Math.sin(timeSec * (chasing ? 11.5 : 5)) * 2.2;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (isIllusion) ctx.globalAlpha = 0.72;

  ctx.fillStyle = chasing ? 'rgba(130, 18, 18, 0.48)' : 'rgba(5, 4, 4, 0.58)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const ty = -15;
  const hy = -33;

  // Tapered trousers & heavy work boots
  pxRect(ctx, -6, 3 + stride * 0.4, 5, 11, P_INK);
  pxRect(ctx, -5, 4 + stride * 0.4, 3, 8, '#17181f');
  pxRect(ctx, 1, 3 - stride * 0.4, 5, 11, P_INK);
  pxRect(ctx, 2, 4 - stride * 0.4, 3, 8, '#17181f');

  // Sculpted arms
  pxRect(ctx, -11, ty + 2, 4, 12, P_INK);
  pxRect(ctx, -10, ty + 3, 2, 7, '#1b1f29');
  pxRect(ctx, -10, ty + 10, 2, 3, '#47505c');
  pxRect(ctx, 7, ty + 2, 4, 12, P_INK);
  pxRect(ctx, 8, ty + 3, 2, 7, '#242936');
  pxRect(ctx, 8, ty + 10, 2, 3, '#47505c');

  // Tapered jumpsuit torso
  pxRect(ctx, -7, ty, 14, 2, P_INK);
  pxRect(ctx, -8, ty + 2, 16, 14, P_INK);
  pxRect(ctx, -7, ty + 2, 14, 13, '#1f232e');
  pxRect(ctx, -5, ty + 1, 10, 2, '#2c3242');
  pxRect(ctx, 3, ty + 12, 4, 4, '#ca8a04'); // brass keys

  drawContouredHeadFront(ctx, hy, '#4b5563', '#2d3440', '#64748b');

  // Peaked janitor cap
  pxRect(ctx, -7, hy - 5, 14, 2, P_INK);
  pxRect(ctx, -9, hy - 3, 18, 4, P_INK);
  pxRect(ctx, -7, hy - 4, 14, 3, '#14171f');
  pxRect(ctx, -8, hy - 1, 16, 2, '#0a0c10');

  pxRect(ctx, -4, hy + 7, 3, 3, isNightmare || chasing ? '#ef4444' : '#f87171');
  pxRect(ctx, 1, hy + 7, 3, 3, isNightmare || chasing ? '#ef4444' : '#f87171');

  ctx.restore();
}
