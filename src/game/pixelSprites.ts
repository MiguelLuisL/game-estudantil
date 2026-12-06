import { Gender } from '../types/game';

type FacingDir = 'down' | 'up' | 'left' | 'right';

const INK_LINE = 'rgba(14, 10, 16, 0.88)';


const CHARACTER_FRAME_WIDTH = 36;
const CHARACTER_FRAME_HEIGHT = 48;
const CHARACTER_PIXEL_SCALE = 0.56;
const CHARACTER_ORIGIN_X = CHARACTER_FRAME_WIDTH / 2;
const CHARACTER_ORIGIN_Y = 31;
const CHARACTER_DRAW_WIDTH = 42;
const CHARACTER_DRAW_HEIGHT = 56;

let characterFrameCanvas: HTMLCanvasElement | null = null;
let characterFrameContext: CanvasRenderingContext2D | null = null;

/**
 * Rasterize the detailed animation into a compact frame before enlarging it with
 * nearest-neighbour sampling. This keeps movement expressive while matching the
 * hand-painted, chunky pixel silhouettes in the reference screens.
 */
function drawPixelCharacter(
  target: CanvasRenderingContext2D,
  x: number,
  y: number,
  paint: (frame: CanvasRenderingContext2D) => void,
  fallback?: () => void
) {
  if (typeof document === 'undefined') {
    fallback?.();
    return;
  }
  if (!characterFrameCanvas) {
    characterFrameCanvas = document.createElement('canvas');
    characterFrameCanvas.width = CHARACTER_FRAME_WIDTH;
    characterFrameCanvas.height = CHARACTER_FRAME_HEIGHT;
    characterFrameContext = characterFrameCanvas.getContext('2d');
  }
  const frame = characterFrameContext;
  if (!characterFrameCanvas || !frame) {
    fallback?.();
    return;
  }

  frame.setTransform(1, 0, 0, 1, 0, 0);
  frame.clearRect(0, 0, CHARACTER_FRAME_WIDTH, CHARACTER_FRAME_HEIGHT);
  frame.imageSmoothingEnabled = true;
  frame.save();
  frame.translate(CHARACTER_ORIGIN_X, CHARACTER_ORIGIN_Y);
  frame.scale(CHARACTER_PIXEL_SCALE, CHARACTER_PIXEL_SCALE);
  paint(frame);
  frame.restore();

  const footAnchor =
    ((CHARACTER_ORIGIN_Y + 12 * CHARACTER_PIXEL_SCALE) / CHARACTER_FRAME_HEIGHT) *
    CHARACTER_DRAW_HEIGHT;
  target.save();
  target.imageSmoothingEnabled = false;
  target.drawImage(
    characterFrameCanvas,
    x - CHARACTER_DRAW_WIDTH / 2,
    y + 12 - footAnchor,
    CHARACTER_DRAW_WIDTH,
    CHARACTER_DRAW_HEIGHT
  );
  target.restore();
}

interface HorrorCharStyle {
  skinLight: string;
  skinMid: string;
  skinShadow: string;
  hairLight: string;
  hairMid: string;
  hairDark: string;
  topLight: string;
  topMid: string;
  topShadow: string;
  collar: string;
  ribbon: string;
  bottomLight: string;
  bottomMid: string;
  bottomDark: string;
  socks?: string;
  shoe: string;
  eyeColor: string;
  schoolEmblem?: string;
  isSkirt?: boolean;
  longHair?: boolean;
  ponytail?: boolean;
  hairClip?: string;
  beret?: { main: string; rim: string };
  cap?: { main: string; dark: string; visor: string; badge?: string };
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

function drawRoundedLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  fill: string | CanvasGradient,
  stroke = INK_LINE
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width + 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawSmoothHeadFront(
  ctx: CanvasRenderingContext2D,
  cy: number,
  style: HorrorCharStyle
) {
  // Subtle ears
  for (const ex of [-6.8, 6.8]) {
    ctx.fillStyle = style.skinShadow;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(ex, cy + 1.2, 1.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Natural oval-tapered jawline & cheekbones
  const faceGrad = ctx.createRadialGradient(-1.5, cy - 2, 1.5, 0, cy + 1, 9.5);
  faceGrad.addColorStop(0, style.skinLight);
  faceGrad.addColorStop(0.68, style.skinMid);
  faceGrad.addColorStop(1, style.skinShadow);

  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-6.6, cy - 1.5);
  ctx.bezierCurveTo(-7.2, cy - 7.8, 7.2, cy - 7.8, 6.6, cy - 1.5);
  ctx.bezierCurveTo(6.4, cy + 4.4, 3.2, cy + 7.4, 0, cy + 7.6);
  ctx.bezierCurveTo(-3.2, cy + 7.4, -6.4, cy + 4.4, -6.6, cy - 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawSmoothHeadSide(
  ctx: CanvasRenderingContext2D,
  cy: number,
  style: HorrorCharStyle
) {
  const faceGrad = ctx.createRadialGradient(1.5, cy - 1.5, 1.5, -0.5, cy + 1, 9);
  faceGrad.addColorStop(0, style.skinLight);
  faceGrad.addColorStop(0.68, style.skinMid);
  faceGrad.addColorStop(1, style.skinShadow);

  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-6, cy - 2);
  ctx.bezierCurveTo(-6.5, cy - 8, 6, cy - 8, 6.2, cy - 2.2);
  ctx.quadraticCurveTo(6.5, cy + 0.2, 7.6, cy + 1.6); // delicate nose bridge
  ctx.quadraticCurveTo(6.5, cy + 2.5, 6.1, cy + 3.2);
  ctx.quadraticCurveTo(6.0, cy + 6.4, 1.5, cy + 7.5); // chin
  ctx.bezierCurveTo(-3.2, cy + 7.4, -6, cy + 4.2, -6, cy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle ear
  ctx.fillStyle = style.skinShadow;
  ctx.beginPath();
  ctx.ellipse(-2.2, cy + 1.3, 1.4, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Smooth HD 2D Painted Vector Character (~1:4 realistic slender proportions, ~62-66px tall,
 * anti-aliased Bezier silhouettes, multi-stop gradients, organic hair flow & natural stride)
 */
function drawSmoothHorrorHuman(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  moving: boolean,
  timeSec: number,
  style: HorrorCharStyle,
  invisible = false
) {
  drawPixelCharacter(
    ctx,
    x,
    y,
    (frame) => drawDetailedHorrorHuman(frame, 0, 0, angle, moving, timeSec, style, invisible),
    () => drawDetailedHorrorHuman(ctx, x, y, angle, moving, timeSec, style, invisible)
  );
}

function drawDetailedHorrorHuman(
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
  const walkPhase = moving ? timeSec * 9.8 : 0;
  const stride = moving ? Math.sin(walkPhase) : 0;
  const breathe = Math.sin(timeSec * 2.8) * 0.75; // Natural chest/shoulder idle breathing
  const bob = moving
    ? -Math.abs(Math.sin(walkPhase)) * 1.4
    : Math.sin(timeSec * 1.8) * 0.45;
  const hairSway = moving
    ? Math.sin(walkPhase * 0.5) * 1.8
    : Math.sin(timeSec * 1.5) * 0.55;
  const scale = style.isAdult ? 1.07 : 1.0;

  ctx.save();
  if (invisible) ctx.globalAlpha = 0.36;
  else if (style.ghostly) ctx.globalAlpha = 0.82 + 0.1 * Math.sin(timeSec * 4.0);

  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft feathered floor shadow beneath sneakers/shoes (anchored at y + 12) with breathing ambient expansion
  const shadowScale = 11.5 + (moving ? 0 : breathe * 0.4);
  const shadowGrad = ctx.createRadialGradient(0, 12, 1, 0, 12, shadowScale);
  shadowGrad.addColorStop(
    0,
    style.ghostly ? 'rgba(130, 180, 210, 0.32)' : 'rgba(4, 3, 6, 0.62)'
  );
  shadowGrad.addColorStop(0.55, style.ghostly ? 'rgba(130, 180, 210, 0.14)' : 'rgba(4, 3, 6, 0.28)');
  shadowGrad.addColorStop(1, 'rgba(4, 3, 6, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 12, shadowScale, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const chestRise = moving ? 0 : breathe * 0.45;
  const hy = -41 + bob - chestRise * 0.55; // head center (~15px tall: -49..-34)
  const sy = -31 + bob - chestRise; // shoulder y with natural breathing lift
  const wy = -12 + bob; // waist y
  const hipY = -8 + bob;

  if (dir === 'left' || dir === 'right') {
    const flip = dir === 'left' ? -1 : 1;
    ctx.save();
    ctx.scale(flip, 1);

    const legF = stride * 5.2;
    const legB = -legF;
    const armF = stride * 4.4;
    const armB = -armF;

    // 1. Flowing back hair / ponytail (behind neck & torso)
    if (style.ponytail) {
      const pGrad = ctx.createLinearGradient(-8, hy, -15, hy + 22);
      pGrad.addColorStop(0, style.hairMid);
      pGrad.addColorStop(1, style.hairDark);
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = INK_LINE;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-6, hy - 1);
      ctx.quadraticCurveTo(-14 + hairSway, hy + 5, -13 + hairSway * 1.3, hy + 18);
      ctx.quadraticCurveTo(-9 + hairSway, hy + 16, -7, hy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hair tie ribbon
      ctx.fillStyle = style.hairClip ?? style.ribbon;
      ctx.beginPath();
      ctx.ellipse(-6.5, hy + 0.5, 1.8, 2.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (style.longHair) {
      const lhGrad = ctx.createLinearGradient(0, hy, 0, hy + 25);
      lhGrad.addColorStop(0, style.hairMid);
      lhGrad.addColorStop(1, style.hairDark);
      ctx.fillStyle = lhGrad;
      ctx.strokeStyle = INK_LINE;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-6, hy - 2);
      ctx.quadraticCurveTo(-11 + hairSway, hy + 12, -8 + hairSway, hy + 24);
      ctx.quadraticCurveTo(-2 + hairSway, hy + 23, -1, hy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 2. Back arm
    drawRoundedLimb(ctx, -1, sy + 2, -1 + armB, sy + 11, 3.2, style.topShadow);
    drawRoundedLimb(ctx, -1 + armB, sy + 11, armB * 1.15, sy + 18.5, 2.7, style.skinShadow);

    // 3. Striding slender legs & sneakers (foot plane at +12)
    for (const [lx, lift, isBack] of [
      [legB, stride < -0.25 ? -1.4 : 0, true],
      [legF, stride > 0.25 ? -1.4 : 0, false],
    ] as const) {
      const kneeX = lx * 0.55;
      const kneeY = hipY + 9 + lift * 0.4;
      const ankleX = lx;
      const footY = 10.8 + lift;

      if (style.isSkirt) {
        drawRoundedLimb(
          ctx,
          0,
          hipY + 1,
          kneeX,
          kneeY,
          3.8,
          isBack ? style.skinShadow : style.skinMid
        );
        drawRoundedLimb(
          ctx,
          kneeX,
          kneeY,
          ankleX,
          footY - 0.5,
          3.2,
          style.socks ?? '#e5e0d8'
        );
      } else {
        drawRoundedLimb(
          ctx,
          0,
          hipY,
          kneeX,
          kneeY,
          4.2,
          isBack ? style.bottomDark : style.bottomMid
        );
        drawRoundedLimb(
          ctx,
          kneeX,
          kneeY,
          ankleX,
          footY - 0.6,
          3.7,
          isBack ? style.bottomDark : style.bottomMid
        );
      }

      // Contoured shoe with thin pale sole edge
      ctx.fillStyle = style.shoe;
      ctx.strokeStyle = INK_LINE;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.ellipse(ankleX + 1.5, footY + 0.5, 3.8, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
      ctx.fillRect(ankleX - 1.5, footY + 1.4, 5.8, 0.9);
    }

    // 4. Slender shaded side torso
    const torsoGrad = ctx.createLinearGradient(-4, sy, 5, wy);
    torsoGrad.addColorStop(0, style.topLight);
    torsoGrad.addColorStop(0.55, style.topMid);
    torsoGrad.addColorStop(1, style.topShadow);
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-4.2, sy + 0.5);
    ctx.quadraticCurveTo(0, sy - 1, 4.4, sy + 1);
    ctx.quadraticCurveTo(5.1, sy + 9, 3.8, wy);
    ctx.lineTo(-3.8, wy);
    ctx.quadraticCurveTo(-5, sy + 10, -4.2, sy + 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Collar & necktie/ribbon
    ctx.fillStyle = style.collar;
    ctx.beginPath();
    ctx.moveTo(0.8, sy - 0.5);
    ctx.lineTo(4.6, sy + 1);
    ctx.lineTo(2.4, sy + 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = style.ribbon;
    ctx.beginPath();
    ctx.moveTo(3.2, sy + 2.8);
    ctx.lineTo(4.7, sy + 3.8);
    ctx.lineTo(4.3, sy + 9.2);
    ctx.lineTo(2.9, sy + 8.5);
    ctx.closePath();
    ctx.fill();
    if (style.schoolEmblem) {
      ctx.fillStyle = INK_LINE;
      ctx.fillRect(-3.8, sy + 7.2, 2.8, 3.4);
      ctx.fillStyle = style.schoolEmblem;
      ctx.fillRect(-3.3, sy + 7.7, 1.8, 2.4);
      ctx.fillStyle = '#f3d38a';
      ctx.fillRect(-2.8, sy + 8.2, 0.8, 1.1);
    }

    // Pleated skirt silhouette if skirt
    if (style.isSkirt) {
      const skGrad = ctx.createLinearGradient(-5, wy - 1, 6, wy + 10);
      skGrad.addColorStop(0, style.bottomLight);
      skGrad.addColorStop(0.65, style.bottomMid);
      skGrad.addColorStop(1, style.bottomDark);
      ctx.fillStyle = skGrad;
      ctx.strokeStyle = INK_LINE;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-4.2, wy - 0.5);
      ctx.lineTo(4.2, wy - 0.5);
      ctx.quadraticCurveTo(7.4, wy + 5, 7.6, wy + 9.5);
      ctx.quadraticCurveTo(0, wy + 10.8, -7.2, wy + 9.5);
      ctx.quadraticCurveTo(-6.8, wy + 5, -4.2, wy - 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle skirt pleat folds
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-1.8, wy + 1);
      ctx.lineTo(-2.8, wy + 9.3);
      ctx.moveTo(1.8, wy + 1);
      ctx.lineTo(3.0, wy + 9.3);
      ctx.stroke();
    }

    // Slender neck
    drawRoundedLimb(ctx, 0, sy, 0.4, hy + 6.5, 2.8, style.skinShadow, 'rgba(14,10,16,0.65)');

    // 5. Front articulated arm + sleeve + hand
    drawRoundedLimb(ctx, -0.4, sy + 2, -0.4 + armF * 0.7, sy + 10.5, 3.4, style.topLight);
    drawRoundedLimb(
      ctx,
      -0.4 + armF * 0.7,
      sy + 10.5,
      armF * 1.1,
      sy + 18.2,
      2.6,
      style.skinMid
    );

    // Held Flashlight glint
    if (style.hasFlashlight) {
      const fx = armF * 1.1;
      const fy = sy + 18.2;
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = INK_LINE;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.roundRect(fx - 1, fy - 1.4, 6.2, 2.8, 1);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.flashlightGlow ?? '#fef08a';
      ctx.beginPath();
      ctx.arc(fx + 5.2, fy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Smooth sculpted side head + expressive side eye with natural blink cycle
    drawSmoothHeadSide(ctx, hy, style);

    const blink = Math.sin(timeSec * 1.5 + 2.1) > 0.94;
    if (blink) {
      // Natural closed eye during blink
      ctx.strokeStyle = INK_LINE;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(2.4, hy + 0.3);
      ctx.quadraticCurveTo(3.8, hy + 1.1, 5.0, hy + 0.3);
      ctx.stroke();
    } else {
      // Open expressive side eye
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(3.6, hy - 0.5, 1.6, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = style.eyeColor;
      ctx.beginPath();
      ctx.ellipse(3.9, hy - 0.4, 1.0, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4.1, hy - 1.0, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK_LINE;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(2.0, hy - 2.3);
      ctx.quadraticCurveTo(3.8, hy - 2.9, 5.2, hy - 2.0);
      ctx.stroke();
    }

    // Cold condensation breath puff (atmospheric Japanese horror game touch)
    const breathCycle = (timeSec * 0.4) % 1.0;
    if (breathCycle > 0.65) {
      const puffProg = (breathCycle - 0.65) / 0.35;
      const puffA = (1 - puffProg) * 0.28;
      ctx.fillStyle = `rgba(224, 242, 254, ${puffA})`;
      ctx.beginPath();
      ctx.arc(6.8 + puffProg * 6.5, hy + 4.2 - puffProg * 3.2, 1.2 + puffProg * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (style.mustache) {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(4.4, hy + 3.4, 2.2, 0.9, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Layered smooth hair crown + bangs + sideburn lock
    const hGrad = ctx.createLinearGradient(-6, hy - 9, 5, hy + 5);
    hGrad.addColorStop(0, style.hairLight);
    hGrad.addColorStop(0.55, style.hairMid);
    hGrad.addColorStop(1, style.hairDark);
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-6.8, hy + 4.5);
    ctx.bezierCurveTo(-8.4, hy - 2, -6.4, hy - 9.4, 0.8, hy - 9.2);
    ctx.bezierCurveTo(6.4, hy - 9.0, 7.6, hy - 4.2, 6.2, hy - 2.6);
    ctx.quadraticCurveTo(3.6, hy - 4.8, 1.5, hy - 2.0); // parted fringe
    ctx.quadraticCurveTo(0.2, hy + 2.5, -1.5, hy + 4.8);
    ctx.quadraticCurveTo(-4.5, hy + 5.8, -6.8, hy + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft hair specular sheen arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-0.8, hy - 4.6, 3.8, Math.PI * 1.15, Math.PI * 1.75);
    ctx.stroke();

    if (style.hairClip) {
      ctx.fillStyle = style.hairClip;
      ctx.fillRect(-0.5, hy - 5.2, 3.6, 1.5);
    }

    if (style.beret) {
      ctx.fillStyle = style.beret.main;
      ctx.strokeStyle = INK_LINE;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(-0.8, hy - 7.8, 7.6, 3.2, -0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = style.beret.rim;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(-0.8, hy - 6.5, 6.2, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    if (style.cap) {
      ctx.fillStyle = style.cap.main;
      ctx.strokeStyle = INK_LINE;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-6.8, hy - 4.8);
      ctx.quadraticCurveTo(0, hy - 11.2, 6.4, hy - 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.cap.visor;
      ctx.beginPath();
      ctx.ellipse(5.5, hy - 4.8, 4.2, 1.3, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
    return;
  }

  // --- FRONT ('down') OR BACK ('up') SMOOTH VECTOR VIEW ---
  const facingBack = dir === 'up';
  const lLeg = moving ? Math.sin(walkPhase) * 2.2 : 0;
  const rLeg = -lLeg;
  const aL = moving ? stride * 3.0 : 0;
  const aR = style.waving ? -10 + Math.sin(timeSec * 5) * 2.5 : -aL;

  // Flowing back hair behind shoulders
  if (style.longHair && !facingBack) {
    const lhGrad = ctx.createLinearGradient(0, hy, 0, hy + 26);
    lhGrad.addColorStop(0, style.hairMid);
    lhGrad.addColorStop(1, style.hairDark);
    ctx.fillStyle = lhGrad;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-7.6, hy - 1);
    ctx.quadraticCurveTo(-9.5 + hairSway * 0.6, hy + 13, -8.2 + hairSway, hy + 24);
    ctx.quadraticCurveTo(0, hy + 26, 8.2 + hairSway, hy + 24);
    ctx.quadraticCurveTo(9.5 + hairSway * 0.6, hy + 13, 7.6, hy - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Slender legs (from hipY down to foot plane y + 12)
  for (const [lx, step] of [
    [-3.1, lLeg],
    [3.1, rLeg],
  ] as const) {
    const lift = Math.min(0, step);
    const kneeY = hipY + 9.5 + lift * 0.4;
    const footY = 10.6 + lift;
    if (style.isSkirt) {
      drawRoundedLimb(ctx, lx, hipY + 1, lx, kneeY, 3.6, style.skinMid);
      drawRoundedLimb(ctx, lx, kneeY, lx, footY, 3.2, style.socks ?? '#e5e0d8');
    } else {
      drawRoundedLimb(ctx, lx, hipY, lx, kneeY, 4.1, style.bottomMid);
      drawRoundedLimb(ctx, lx, kneeY, lx, footY, 3.7, style.bottomDark);
    }
    ctx.fillStyle = style.shoe;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.ellipse(lx, footY + 0.8, 2.7, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Arms
  drawRoundedLimb(ctx, -6.5, sy + 2.2, -7.8, sy + 10.5 + aL * 0.5, 3.1, style.topShadow);
  drawRoundedLimb(ctx, -7.8, sy + 10.5 + aL * 0.5, -8.1, sy + 17.5 + aL, 2.5, style.skinShadow);

  drawRoundedLimb(
    ctx,
    6.5,
    sy + 2.2,
    7.8,
    sy + 10.5 + (style.waving ? aR * 0.6 : aR * 0.5),
    3.1,
    style.topMid
  );
  drawRoundedLimb(
    ctx,
    7.8,
    sy + 10.5 + (style.waving ? aR * 0.6 : aR * 0.5),
    8.1,
    sy + 17.5 + aR,
    2.5,
    style.skinMid
  );

  // Tapered upper torso
  const tGrad = ctx.createLinearGradient(-6, sy, 6, wy);
  tGrad.addColorStop(0, style.topLight);
  tGrad.addColorStop(0.55, style.topMid);
  tGrad.addColorStop(1, style.topShadow);
  ctx.fillStyle = tGrad;
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-6.6, sy + 1.5);
  ctx.quadraticCurveTo(0, sy - 1.2, 6.6, sy + 1.5);
  ctx.quadraticCurveTo(6.4, sy + 9, 4.8, wy);
  ctx.lineTo(-4.8, wy);
  ctx.quadraticCurveTo(-6.4, sy + 9, -6.6, sy + 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!facingBack) {
    // V-neck collar & ribbon/tie
    ctx.fillStyle = style.collar;
    ctx.beginPath();
    ctx.moveTo(-3.4, sy + 0.5);
    ctx.lineTo(0, sy + 5.6);
    ctx.lineTo(3.4, sy + 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = style.ribbon;
    if (style.isSkirt) {
      ctx.beginPath();
      ctx.moveTo(-2.2, sy + 3.2);
      ctx.lineTo(2.2, sy + 3.2);
      ctx.lineTo(0, sy + 6.4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-1.1, sy + 3.2);
      ctx.lineTo(1.1, sy + 3.2);
      ctx.lineTo(0.8, sy + 10.6);
      ctx.lineTo(0, sy + 11.8);
      ctx.lineTo(-0.8, sy + 10.6);
      ctx.closePath();
      ctx.fill();
    }
    if (style.schoolEmblem) {
      ctx.fillStyle = INK_LINE;
      ctx.fillRect(-5.2, sy + 7.1, 3.4, 4.1);
      ctx.fillStyle = style.schoolEmblem;
      ctx.fillRect(-4.7, sy + 7.6, 2.4, 3.1);
      ctx.fillStyle = '#f3d38a';
      ctx.fillRect(-4.1, sy + 8.2, 1.2, 1.8);
    }
  }

  if (style.isSkirt) {
    const skGrad = ctx.createLinearGradient(-6, wy - 1, 6, wy + 10);
    skGrad.addColorStop(0, style.bottomLight);
    skGrad.addColorStop(0.65, style.bottomMid);
    skGrad.addColorStop(1, style.bottomDark);
    ctx.fillStyle = skGrad;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-4.9, wy - 0.5);
    ctx.lineTo(4.9, wy - 0.5);
    ctx.quadraticCurveTo(8.2, wy + 5.2, 8.6, wy + 9.6);
    ctx.quadraticCurveTo(0, wy + 11, -8.6, wy + 9.6);
    ctx.quadraticCurveTo(-8.2, wy + 5.2, -4.9, wy - 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = 0.8;
    for (const px of [-3.2, 0, 3.2]) {
      ctx.beginPath();
      ctx.moveTo(px * 0.7, wy + 0.5);
      ctx.lineTo(px * 1.1, wy + 9.5);
      ctx.stroke();
    }
  } else if (style.keyring) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(4.8, wy + 1.5, 1.7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Neck
  drawRoundedLimb(ctx, 0, sy, 0, hy + 6.5, 2.9, style.skinShadow, 'rgba(14,10,16,0.65)');

  // Head
  drawSmoothHeadFront(ctx, hy, style);

  const hGrad = ctx.createLinearGradient(-7, hy - 9, 7, hy + 6);
  hGrad.addColorStop(0, style.hairLight);
  hGrad.addColorStop(0.55, style.hairMid);
  hGrad.addColorStop(1, style.hairDark);

  if (facingBack) {
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-7.2, hy + 3.5);
    ctx.bezierCurveTo(-8.2, hy - 9.5, 8.2, hy - 9.5, 7.2, hy + 3.5);
    ctx.quadraticCurveTo(0, hy + 8.5, -7.2, hy + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (style.ponytail) {
      ctx.fillStyle = style.hairDark;
      ctx.beginPath();
      ctx.moveTo(-2.5, hy + 4);
      ctx.quadraticCurveTo(hairSway, hy + 12, -1.8 + hairSway, hy + 18);
      ctx.quadraticCurveTo(hairSway, hy + 19.5, 1.8 + hairSway, hy + 18);
      ctx.quadraticCurveTo(hairSway, hy + 12, 2.5, hy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.hairClip ?? style.ribbon;
      ctx.beginPath();
      ctx.ellipse(0, hy + 4.2, 2.2, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style.longHair) {
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(-7.2, hy + 3.5);
      ctx.quadraticCurveTo(-8.5 + hairSway, hy + 15, -6.8 + hairSway, hy + 22);
      ctx.quadraticCurveTo(0, hy + 24, 6.8 + hairSway, hy + 22);
      ctx.quadraticCurveTo(8.5 + hairSway, hy + 15, 7.2, hy + 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Expressive front eyes with natural blink cycle & brow tension
    const frontBlink = Math.sin(timeSec * 1.5 + 2.1) > 0.94;
    for (const ex of [-2.8, 2.8]) {
      if (frontBlink) {
        ctx.strokeStyle = INK_LINE;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(ex - 1.8, hy + 0.4);
        ctx.quadraticCurveTo(ex, hy + 1.2, ex + 1.8, hy + 0.4);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(ex, hy + 0.3, 1.75, 1.7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = style.eyeColor;
        ctx.beginPath();
        ctx.arc(ex, hy + 0.4, 1.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + 0.45, hy - 0.15, 0.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = INK_LINE;
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(ex - 1.8, hy - 1.3);
        ctx.quadraticCurveTo(ex, hy - 2.1, ex + 1.8, hy - 1.3);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = style.skinShadow;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, hy + 2.4);
    ctx.lineTo(0.2, hy + 3.2);
    ctx.moveTo(-1.3, hy + 4.8);
    ctx.quadraticCurveTo(0, hy + 5.4, 1.3, hy + 4.8);
    ctx.stroke();

    // Cold breath condensation puff in front view
    const frontBreathCycle = (timeSec * 0.4) % 1.0;
    if (frontBreathCycle > 0.65) {
      const pProg = (frontBreathCycle - 0.65) / 0.35;
      const pAlpha = (1 - pProg) * 0.25;
      ctx.fillStyle = `rgba(224, 242, 254, ${pAlpha})`;
      ctx.beginPath();
      ctx.arc(0, hy + 5.6 + pProg * 2.5, 1.3 + pProg * 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (style.mustache) {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(0, hy + 3.8, 3.8, 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layered crown + parted bangs
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-7.2, hy + 2.5);
    ctx.bezierCurveTo(-8.6, hy - 9.4, 8.6, hy - 9.4, 7.2, hy + 2.5);
    ctx.quadraticCurveTo(5.6, hy - 2.5, 3.2, hy - 1.2);
    ctx.quadraticCurveTo(1.2, hy - 4.2, 0, hy - 1.6);
    ctx.quadraticCurveTo(-1.8, hy - 4.2, -3.4, hy - 1.2);
    ctx.quadraticCurveTo(-5.8, hy - 2.5, -7.2, hy + 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (style.hairClip) {
      ctx.fillStyle = style.hairClip;
      ctx.fillRect(3.2, hy - 4.6, 2.8, 1.3);
    }

    // Soft shine highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, hy - 4.4, 4.2, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  if (style.beret) {
    ctx.fillStyle = style.beret.main;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(0, hy - 7.8, 8.2, 3.2, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = style.beret.rim;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, hy - 6.6, 6.6, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }
  if (style.cap) {
    ctx.fillStyle = style.cap.main;
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-7.2, hy - 4.5);
    ctx.quadraticCurveTo(0, hy - 11.4, 7.2, hy - 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (style.cap.badge) {
      ctx.fillStyle = style.cap.badge;
      ctx.fillRect(-1.2, hy - 8, 2.4, 2.2);
    }
    ctx.fillStyle = style.cap.visor;
    ctx.beginPath();
    ctx.ellipse(0, hy - 4.3, 7.6, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (style.hasFlashlight && !facingBack) {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK_LINE;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.arc(8.2, sy + 18 + aR, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = style.flashlightGlow ?? '#fef08a';
    ctx.beginPath();
    ctx.arc(8.2, sy + 18 + aR, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Smooth HD Collapsed / Waking-on-floor Pose (reference image 2 signature)
 */
export function drawCollapsedStudentSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  gender: Gender,
  timeSec: number,
  opts?: { isSebastian?: boolean; isMateus1984?: boolean; isSiko?: boolean }
) {
  drawPixelCharacter(
    ctx,
    x,
    y,
    (frame) => drawDetailedCollapsedStudentSprite(frame, 0, 0, gender, timeSec, opts),
    () => drawDetailedCollapsedStudentSprite(ctx, x, y, gender, timeSec, opts)
  );
}

function drawDetailedCollapsedStudentSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  gender: Gender,
  timeSec: number,
  opts?: { isSebastian?: boolean; isMateus1984?: boolean; isSiko?: boolean }
) {
  const breathe = Math.sin(timeSec * 2.2) * 0.5;
  const hairMid = opts?.isSebastian ? '#c9a13c' : opts?.isSiko ? '#2c2624' : '#2b1e18';
  const hairLight = opts?.isSebastian ? '#ecd078' : '#4f3b32';
  const topCol = opts?.isSebastian
    ? '#334155'
    : opts?.isSiko
      ? '#1e293b'
      : opts?.isMateus1984
        ? '#36262b'
        : gender === 'female'
          ? '#ded8ce'
          : '#2b2d36';
  const bottomCol = opts?.isSebastian ? '#1e2229' : '#241c1b';

  ctx.save();
  ctx.translate(x, y);

  // Soft shadow pool
  const shGrad = ctx.createRadialGradient(0, 3, 2, 0, 3, 24);
  shGrad.addColorStop(0, 'rgba(4, 3, 6, 0.56)');
  shGrad.addColorStop(1, 'rgba(4, 3, 6, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(0, 3, 24, 9.5, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Stretched legs & shoes
  drawRoundedLimb(ctx, -9, -1, -22, -2.5, 4.0, bottomCol);
  drawRoundedLimb(ctx, -9, 2.5, -21, 3.2, 4.0, bottomCol);
  ctx.fillStyle = '#141010';
  ctx.beginPath();
  ctx.ellipse(-23, -2.5, 2.4, 1.7, 0, 0, Math.PI * 2);
  ctx.ellipse(-22, 3.3, 2.4, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Curled hips + skirt/slacks + torso
  ctx.fillStyle = bottomCol;
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.ellipse(-7.5, 0.5 + breathe, 6.2, 5.2, 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.ellipse(0.5, 0.2 + breathe, 6.4, 5.4, 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Outstretched resting arm
  drawRoundedLimb(ctx, 1, 4.5 + breathe, 4.5, 7.2 + breathe, 2.8, '#e3c4aa');

  // Resting head & spread hair locks
  const fGrad = ctx.createRadialGradient(10.5, -0.5, 1, 10.5, 0, 7.5);
  fGrad.addColorStop(0, '#f0d7c2');
  fGrad.addColorStop(1, '#c49d80');
  ctx.fillStyle = fGrad;
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.ellipse(10.5, -0.2, 6.8, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hairMid;
  ctx.beginPath();
  ctx.ellipse(12.2, -2.2, 6.4, 4.8, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = hairLight;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(12, -3.5, 3.2, Math.PI * 1.1, Math.PI * 1.8);
  ctx.stroke();

  // Groggy closed eye
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(8.5, 1.5);
  ctx.quadraticCurveTo(10.2, 2.2, 11.8, 1.4);
  ctx.stroke();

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
    drawSmoothHorrorHuman(
      ctx,
      x,
      y,
      angle,
      moving,
      timeSec,
      {
        skinLight: '#f2d9c6',
        skinMid: '#e0bfa6',
        skinShadow: '#b08b72',
        hairLight: '#4f382c',
        hairMid: '#2b1e18',
        hairDark: '#140c09',
        topLight: '#f2ede6',
        topMid: '#dfd8cc',
        topShadow: '#b0a799',
        collar: '#f7f3ec',
        ribbon: '#881b26',
        bottomLight: '#362a28',
        bottomMid: '#261c1b',
        bottomDark: '#140e0d',
        socks: '#e4dfd6',
        shoe: '#141012',
        eyeColor: '#291814',
        schoolEmblem: '#8f2634',
        isSkirt: true,
        longHair: true,
        ponytail: true,
        hairClip: '#881b26',
        hasFlashlight: true,
        flashlightGlow: '#fef08a',
      },
      invisible
    );
  } else {
    drawSmoothHorrorHuman(
      ctx,
      x,
      y,
      angle,
      moving,
      timeSec,
      {
        skinLight: '#edd4be',
        skinMid: '#dabca2',
        skinShadow: '#a6856c',
        hairLight: '#473932',
        hairMid: '#261d19',
        hairDark: '#120d0b',
        topLight: '#464957',
        topMid: '#2b2d36',
        topShadow: '#181a20',
        collar: '#ebe4d9',
        ribbon: '#881b26',
        bottomLight: '#282832',
        bottomMid: '#18181f',
        bottomDark: '#0e0e12',
        shoe: '#0e0c0d',
        eyeColor: '#1f1816',
        schoolEmblem: '#8f2634',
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
  drawSmoothHorrorHuman(
    ctx,
    x,
    y,
    angle,
    moving,
    timeSec,
    {
      skinLight: '#f2d9c6',
      skinMid: '#dec4ac',
      skinShadow: '#ab8b71',
      hairLight: '#e8c96b',
      hairMid: '#c9a13c',
      hairDark: '#8a6b20',
      topLight: '#4a5566',
      topMid: '#323a45',
      topShadow: '#1e242b',
      collar: '#eae4da',
      ribbon: '#475569',
      bottomLight: '#2d333d',
      bottomMid: '#1e2229',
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
  drawSmoothHorrorHuman(
    ctx,
    x,
    y,
    angle,
    moving,
    timeSec,
    {
      skinLight: '#ebd0b9',
      skinMid: '#d6b79e',
      skinShadow: '#a07e64',
      hairLight: '#453730',
      hairMid: '#241c19',
      hairDark: '#120d0c',
      topLight: '#47363b',
      topMid: '#2e2226',
      topShadow: '#1a1215',
      collar: '#e8e2d8',
      ribbon: '#881b26',
      bottomLight: '#292427',
      bottomMid: '#181517',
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
  drawSmoothHorrorHuman(
    ctx,
    x,
    y,
    angle,
    moving,
    timeSec,
    {
      skinLight: '#f0d8c4',
      skinMid: '#dec3ad',
      skinShadow: '#a6876f',
      hairLight: '#4a413e',
      hairMid: '#292422',
      hairDark: '#141110',
      topLight: '#2e3c4f',
      topMid: '#1c2430',
      topShadow: '#0f141c',
      collar: '#eae5dc',
      ribbon: '#0369a1',
      bottomLight: '#28303d',
      bottomMid: '#1b2029',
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
  drawSmoothHorrorHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skinLight: '#f5e4d6',
    skinMid: '#e3cebb',
    skinShadow: '#b39982',
    hairLight: '#eef2f6',
    hairMid: '#cfd6df',
    hairDark: '#8b95a3',
    topLight: '#383e4f',
    topMid: '#242833',
    topShadow: '#14171f',
    collar: '#e2e8f0',
    ribbon: '#6ee7b7',
    bottomLight: '#292f3d',
    bottomMid: '#1c2029',
    bottomDark: '#0f1218',
    socks: '#dfe5ec',
    shoe: '#100e10',
    eyeColor: '#10b981',
    isSkirt: true,
    longHair: true,
    hairClip: '#a7f3d0',
  });
}

export function drawYumoFallenSprite(ctx: CanvasRenderingContext2D, x: number, y: number) {
  drawPixelCharacter(
    ctx,
    x,
    y,
    (frame) => drawDetailedYumoFallenSprite(frame, 0, 0),
    () => drawDetailedYumoFallenSprite(ctx, x, y)
  );
}

function drawDetailedYumoFallenSprite(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);

  const bloodGrad = ctx.createRadialGradient(0, 3, 2, 0, 3, 24);
  bloodGrad.addColorStop(0, 'rgba(130, 22, 24, 0.86)');
  bloodGrad.addColorStop(0.65, 'rgba(72, 10, 14, 0.65)');
  bloodGrad.addColorStop(1, 'rgba(72, 10, 14, 0)');
  ctx.fillStyle = bloodGrad;
  ctx.beginPath();
  ctx.ellipse(0, 3, 24, 12, 0.12, 0, Math.PI * 2);
  ctx.fill();

  drawRoundedLimb(ctx, -6, 0, -19, 2, 4.0, '#191e28');
  ctx.fillStyle = '#242833';
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 9.5, 5.2, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#d8dde3';
  ctx.beginPath();
  ctx.ellipse(-12, -1, 5.4, 5.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#6ee7b7';
  ctx.beginPath();
  ctx.ellipse(7.5, 2.2, 3.5, 1.8, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawLucySprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  ghostly: boolean
) {
  drawSmoothHorrorHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skinLight: ghostly ? '#dee8f0' : '#f0d8c4',
    skinMid: ghostly ? '#c7d5e0' : '#dec3ad',
    skinShadow: ghostly ? '#869bad' : '#a6876f',
    hairLight: '#66433d',
    hairMid: '#422a26',
    hairDark: '#241613',
    topLight: '#ece6dc',
    topMid: '#cfc8bc',
    topShadow: '#9e9588',
    collar: '#f2ede4',
    ribbon: '#a78bfa',
    bottomLight: '#2e3342',
    bottomMid: '#202430',
    bottomDark: '#12151e',
    socks: '#d8d2c7',
    shoe: '#100e10',
    eyeColor: ghostly ? '#38bdf8' : '#312e81',
    isSkirt: true,
    longHair: true,
    ghostly,
  });
}

export function drawMilitaSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawSmoothHorrorHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skinLight: '#f2dcc9',
    skinMid: '#dfc5b0',
    skinShadow: '#a88971',
    hairLight: '#543429',
    hairMid: '#362019',
    hairDark: '#1c0f0b',
    topLight: '#ece6dc',
    topMid: '#cfc8bc',
    topShadow: '#9e9588',
    collar: '#f2ede4',
    ribbon: '#7dd3fc',
    bottomLight: '#2c3547',
    bottomMid: '#1f2633',
    bottomDark: '#121720',
    socks: '#d8d2c7',
    shoe: '#100e10',
    eyeColor: '#1f1816',
    isSkirt: true,
    longHair: true,
    ponytail: true,
  });
}

export function drawJanitorSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawSmoothHorrorHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skinLight: '#90969e',
    skinMid: '#787e87',
    skinShadow: '#434852',
    hairLight: '#333842',
    hairMid: '#1e2128',
    hairDark: '#0b0c10',
    topLight: '#383a42',
    topMid: '#24252b',
    topShadow: '#121317',
    collar: '#525761',
    ribbon: '#24252b',
    bottomLight: '#24262c',
    bottomMid: '#17181c',
    bottomDark: '#0a0b0d',
    shoe: '#080708',
    eyeColor: '#0c0a0b',
    isAdult: true,
    keyring: true,
    cap: { main: '#242730', dark: '#14161c', visor: '#0e1014' },
  });
}

export function drawNightGuardSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawSmoothHorrorHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skinLight: '#edd0ba',
    skinMid: '#d6b49a',
    skinShadow: '#9e7c63',
    hairLight: '#59616e',
    hairMid: '#383e47',
    hairDark: '#1b1f24',
    topLight: '#374254',
    topMid: '#242c38',
    topShadow: '#141921',
    collar: '#cbd5e1',
    ribbon: '#141921',
    bottomLight: '#202633',
    bottomMid: '#141820',
    bottomDark: '#0a0c10',
    shoe: '#0a090a',
    eyeColor: '#1a1c20',
    isAdult: true,
    mustache: true,
    cap: { main: '#1e2530', dark: '#11161f', visor: '#0a0d12', badge: '#d97706' },
    hasFlashlight: true,
    flashlightGlow: '#fef08a',
  });
}

export function drawMotherSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawSmoothHorrorHuman(ctx, x, y, Math.PI / 2, false, timeSec, {
    skinLight: '#f4dcc9',
    skinMid: '#e2c1a8',
    skinShadow: '#b08c72',
    hairLight: '#855836',
    hairMid: '#5c3a21',
    hairDark: '#362111',
    topLight: '#e11d48',
    topMid: '#be123c',
    topShadow: '#881337',
    collar: '#fff1f2',
    ribbon: '#fda4af',
    bottomLight: '#475569',
    bottomMid: '#334155',
    bottomDark: '#1e293b',
    shoe: '#451a03',
    eyeColor: '#3b2416',
    isAdult: true,
    longHair: true,
    waving: true,
  });
}

/**
 * Smooth HD Spectral Girl Ghost Apparition (~1:4 slender ghostly form, feathered ragged veil)
 */
function drawSmoothGhostGirl(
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
  drawPixelCharacter(
    ctx,
    x,
    y,
    (frame) => drawDetailedGhostGirl(frame, 0, 0, chasing, timeSec, opts),
    () => drawDetailedGhostGirl(ctx, x, y, chasing, timeSec, opts)
  );
}

function drawDetailedGhostGirl(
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
  const hover = opts.stunned ? 0 : Math.sin(timeSec * (chasing ? 9.5 : 3.8)) * 2.8;
  const twitch = opts.stunned
    ? Math.sin(timeSec * 45) * 0.7
    : opts.isIllusion
      ? Math.sin(timeSec * 39) * 2.4
      : chasing
        ? Math.sin(timeSec * 25) * 1.1
        : 0;

  ctx.save();
  ctx.translate(x + twitch, y);
  ctx.globalAlpha = opts.isIllusion ? 0.68 + 0.2 * Math.sin(timeSec * 15) : 0.88;

  // Undulating spectral floor shadow & ectoplasmic pool
  const shadowPulse = Math.sin(timeSec * 3.8);
  const mistW = 15.5 + shadowPulse * 2.8;
  const mistH = 5.2 + Math.cos(timeSec * 3.1) * 1.4;
  const mist = ctx.createRadialGradient(0, 12, 1, 0, 12, mistW + 5);
  mist.addColorStop(0, opts.isIllusion ? 'rgba(88, 28, 135, 0.75)' : chasing ? 'rgba(127, 29, 29, 0.78)' : 'rgba(15, 12, 22, 0.72)');
  mist.addColorStop(0.48, opts.isIllusion ? 'rgba(59, 7, 100, 0.36)' : chasing ? 'rgba(88, 28, 28, 0.38)' : 'rgba(28, 20, 38, 0.35)');
  mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = mist;
  ctx.beginPath();
  ctx.ellipse(0, 12, mistW, mistH, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floating spectral dark embers/wisps ascending from the hem
  for (let i = 0; i < 4; i++) {
    const wispTime = (timeSec * 0.75 + i * 0.25) % 1.0;
    const wx = Math.sin(timeSec * 2.6 + i * 2.1) * (7.5 + i * 1.8);
    const wy = 12 - wispTime * 36;
    const wAlpha = Math.sin(wispTime * Math.PI) * 0.38;
    ctx.fillStyle = opts.isIllusion
      ? `rgba(168, 85, 247, ${wAlpha})`
      : chasing
        ? `rgba(239, 68, 68, ${wAlpha})`
        : `rgba(20, 16, 28, ${wAlpha})`;
    ctx.beginPath();
    ctx.ellipse(wx, wy, 1.5 + (1 - wispTime) * 1.1, 2.2, Math.sin(timeSec + i) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const hy = -40 + hover;
  const sy = -30 + hover;
  const wisp1 = Math.sin(timeSec * 5.2) * 2.4;
  const wisp2 = Math.cos(timeSec * 4.5) * 2.2;

  // Long hair behind shoulders
  const hairBackGrad = ctx.createLinearGradient(0, hy - 8, 0, hy + 28);
  hairBackGrad.addColorStop(0, opts.hair);
  hairBackGrad.addColorStop(1, opts.hairDark);
  ctx.fillStyle = hairBackGrad;
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-7.5, hy - 2);
  ctx.quadraticCurveTo(-10, hy + 16, -8 + wisp1 * 0.5, hy + 28);
  ctx.quadraticCurveTo(0, hy + 30, 8 - wisp1 * 0.5, hy + 28);
  ctx.quadraticCurveTo(10, hy + 16, 7.5, hy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gaunt drifting arms
  drawRoundedLimb(ctx, -6, sy + 2, -8, sy + 13, 2.7, opts.gownShade);
  drawRoundedLimb(ctx, -8, sy + 13, -7.5, sy + 19, 2.1, '#a8a399');
  drawRoundedLimb(ctx, 6, sy + 2, 8, sy + 13, 2.7, opts.gownShade);
  drawRoundedLimb(ctx, 8, sy + 13, 7.5, sy + 19, 2.1, '#a8a399');

  // Tapered tattered spectral gown
  const gownGrad = ctx.createLinearGradient(0, sy, 0, sy + 36);
  gownGrad.addColorStop(0, opts.stunned ? '#bae6fd' : opts.gown);
  gownGrad.addColorStop(0.65, opts.stunned ? '#7dd3fc' : opts.gownShade);
  gownGrad.addColorStop(1, opts.stain);
  ctx.fillStyle = gownGrad;
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-5.6, sy + 0.5);
  ctx.quadraticCurveTo(0, sy - 1, 5.6, sy + 0.5);
  ctx.quadraticCurveTo(8.5, sy + 18, 9.2 + wisp1, sy + 34);
  ctx.lineTo(4.2 + wisp2, sy + 29);
  ctx.lineTo(0.4 + wisp1, sy + 36);
  ctx.lineTo(-4.0 + wisp2, sy + 29.5);
  ctx.lineTo(-9.0 + wisp1, sy + 34);
  ctx.quadraticCurveTo(-8.5, sy + 18, -5.6, sy + 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pale corpse face
  drawSmoothHeadFront(ctx, hy, {
    skinLight: '#c9c5ba',
    skinMid: '#b5b1a6',
    skinShadow: '#7d786d',
    hairLight: opts.hair,
    hairMid: opts.hair,
    hairDark: opts.hairDark,
    topLight: opts.gown,
    topMid: opts.gown,
    topShadow: opts.gownShade,
    collar: opts.gown,
    ribbon: opts.stain,
    bottomLight: opts.gown,
    bottomMid: opts.gownShade,
    bottomDark: opts.stain,
    shoe: opts.gownShade,
    eyeColor: opts.eyeGlow,
  });

  // Hollow spectral sockets + glint
  for (const ex of [-2.8, 2.8]) {
    ctx.fillStyle = '#120f12';
    ctx.beginPath();
    ctx.ellipse(ex, hy + 0.5, 2.0, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
    if (chasing || opts.stunned || opts.isIllusion) {
      ctx.fillStyle = opts.stunned ? '#38bdf8' : opts.eyeGlow;
      ctx.beginPath();
      ctx.arc(ex, hy + 0.5, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hanging bangs framing cheekbones
  ctx.fillStyle = hairBackGrad;
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-7.2, hy + 8);
  ctx.bezierCurveTo(-8.4, hy - 9, 8.4, hy - 9, 7.2, hy + 8);
  ctx.quadraticCurveTo(5.6, hy - 2, 4.4, hy + 9);
  ctx.quadraticCurveTo(3.4, hy - 2.5, 0, hy - 2.2);
  ctx.quadraticCurveTo(-3.4, hy - 2.5, -4.4, hy + 9);
  ctx.quadraticCurveTo(-5.6, hy - 2, -7.2, hy + 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (opts.stunned && opts.stunnedTimer) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 15, 6, Math.sin(timeSec * 5) * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    const secs = Math.max(1, Math.ceil(opts.stunnedTimer));
    ctx.fillStyle = 'rgba(8, 47, 73, 0.92)';
    ctx.beginPath();
    ctx.roundRect(-14, -56, 28, 13, 3);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${secs}s`, 0, -49.5);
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
  drawSmoothGhostGirl(ctx, x, y, chasing, timeSec, {
    hair: isIllusion ? '#8b5cf6' : '#b28b2f',
    hairDark: isIllusion ? '#581c87' : '#6e5316',
    gown: isIllusion ? '#c4b5fd' : '#a8a296',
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
  drawSmoothGhostGirl(ctx, x, y, chasing, timeSec, {
    hair: '#1f1918',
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
 * Smooth HD 1984 Janitor Ghost (slender adult proportions, peaked cap, brass keys, swinging storm lantern)
 */
function drawSmoothMaleJanitorGhost(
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
  drawPixelCharacter(
    ctx,
    x,
    y,
    (frame) => drawDetailedMaleJanitorGhost(frame, 0, 0, chasing, timeSec, opts),
    () => drawDetailedMaleJanitorGhost(ctx, x, y, chasing, timeSec, opts)
  );
}

function drawDetailedMaleJanitorGhost(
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
  ctx.translate(x + driftX, y);
  ctx.scale(1.06, 1.06);

  // Spectral aura beneath floating janitor with pulsating ectoplasm
  const jPulse = Math.sin(timeSec * 3.4);
  const jAuraW = 21 + jPulse * 2.5;
  const jAuraH = 8 + Math.cos(timeSec * 2.8) * 1.5;
  const auraGrad = ctx.createRadialGradient(0, 9, 2, 0, 9, jAuraW + 4);
  auraGrad.addColorStop(
    0,
    isGuardian
      ? 'rgba(56, 189, 248, 0.36)'
      : chasing
        ? 'rgba(185, 28, 28, 0.44)'
        : isIllusion
          ? 'rgba(139, 92, 246, 0.35)'
          : 'rgba(30, 41, 59, 0.45)'
  );
  auraGrad.addColorStop(0.5, isGuardian ? 'rgba(56, 189, 248, 0.12)' : chasing ? 'rgba(185, 28, 28, 0.16)' : 'rgba(15, 23, 42, 0.18)');
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.ellipse(0, 10, jAuraW, jAuraH, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floating spectral dark embers from the janitor's hem
  for (let i = 0; i < 4; i++) {
    const pTime = (timeSec * 0.7 + i * 0.25) % 1.0;
    const px = Math.sin(timeSec * 2.2 + i * 2.5) * (11 + i * 1.5);
    const py = 10 - pTime * 42;
    const pAlpha = Math.sin(pTime * Math.PI) * 0.36;
    ctx.fillStyle = isGuardian
      ? `rgba(56, 189, 248, ${pAlpha})`
      : chasing
        ? `rgba(239, 68, 68, ${pAlpha})`
        : isIllusion
          ? `rgba(192, 132, 252, ${pAlpha})`
          : `rgba(15, 23, 42, ${pAlpha})`;
    ctx.beginPath();
    ctx.ellipse(px, py, 1.8 + (1 - pTime), 2.4, Math.sin(timeSec * 2 + i) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = isIllusion
    ? 0.62 + 0.18 * Math.sin(timeSec * 15)
    : isGuardian
      ? 0.8 + 0.1 * Math.sin(timeSec * 3.5)
      : 0.86 + 0.08 * Math.sin(timeSec * 3.8);

  const hy = -42 + hover;
  const sy = -31 + hover;
  const armBob = Math.sin(timeSec * (chasing ? 8.2 : 3.2)) * 2.2;

  const coatOuter = isIllusion ? '#2e1065' : isGuardian ? '#0f172a' : '#101620';
  const coatCore = isIllusion ? '#4c1d95' : isGuardian ? '#1e3a5f' : '#263140';
  const coatLight = isIllusion ? '#7c3aed' : isGuardian ? '#38bdf8' : '#475569';
  const stainCol = isIllusion ? '#7e22ce' : isGuardian ? '#0284c7' : '#6b1414';

  // Arms
  drawRoundedLimb(ctx, -8, sy + 2, -10.5, sy + 14 + armBob, 4.0, coatCore);
  drawRoundedLimb(ctx, -10.5, sy + 14 + armBob, -10.5, sy + 19 + armBob, 2.9, '#9aa5b5');

  drawRoundedLimb(ctx, 8, sy + 2, 10.5, sy + 14 - armBob, 4.0, coatCore);
  drawRoundedLimb(ctx, 10.5, sy + 14 - armBob, 10.5, sy + 19 - armBob, 2.9, '#9aa5b5');

  // Swinging storm lantern
  const lx = 10.5 + Math.sin(timeSec * (chasing ? 10 : 4)) * 1.6;
  const ly = sy + 20 - armBob;
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(lx, ly, 2.1, Math.PI, 0);
  ctx.stroke();

  const lCol = isGuardian ? '#38bdf8' : chasing ? '#ef4444' : '#f59e0b';
  const lanternGlow = ctx.createRadialGradient(lx, ly + 4, 1, lx, ly + 4, 14);
  lanternGlow.addColorStop(
    0,
    isGuardian
      ? 'rgba(56, 189, 248, 0.45)'
      : chasing
        ? 'rgba(239, 68, 68, 0.48)'
        : 'rgba(245, 158, 11, 0.38)'
  );
  lanternGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(lx, ly + 4, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#090a0f';
  ctx.beginPath();
  ctx.roundRect(lx - 2.6, ly + 1, 5.2, 7.2, 1);
  ctx.fill();
  ctx.fillStyle = lCol;
  ctx.fillRect(lx - 1.5, ly + 2.2, 3, 4.8);

  // Tattered spectral coveralls (legless floating ghost tails)
  const cGrad = ctx.createLinearGradient(-8, sy, 8, sy + 36);
  cGrad.addColorStop(0, coatLight);
  cGrad.addColorStop(0.45, coatCore);
  cGrad.addColorStop(1, coatOuter);
  ctx.fillStyle = cGrad;
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-8.2, sy + 1.5);
  ctx.quadraticCurveTo(0, sy - 1.5, 8.2, sy + 1.5);
  ctx.lineTo(8.8, sy + 22);
  const wA = Math.sin(timeSec * 6.2) * 2;
  ctx.lineTo(6.5 + wA, sy + 34);
  ctx.lineTo(2.4 - wA, sy + 27);
  ctx.lineTo(-0.8 + wA, sy + 35);
  ctx.lineTo(-4.8 - wA, sy + 27.5);
  ctx.lineTo(-8.5 + wA, sy + 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Collar, belt & 1984 brass badge
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(-3.6, sy + 1);
  ctx.lineTo(0, sy + 6);
  ctx.lineTo(3.6, sy + 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#eab308';
  ctx.fillRect(-6, sy + 6, 2.8, 2.6);
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(-7.5, sy + 15, 15, 2.2);
  ctx.fillStyle = stainCol;
  ctx.globalAlpha *= 0.65;
  ctx.beginPath();
  ctx.ellipse(2.5, sy + 14, 3.2, 4.8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = isIllusion ? 0.68 : isGuardian ? 0.84 : 0.88;

  // Spectral face
  drawSmoothHeadFront(ctx, hy, {
    skinLight: isIllusion ? '#ede9fe' : '#dfe5ed',
    skinMid: isIllusion ? '#d8ccf0' : isGuardian ? '#cbd5e1' : '#b4bdc7',
    skinShadow: isIllusion ? '#8b6fc2' : '#64748b',
    hairLight: '#475569',
    hairMid: '#334155',
    hairDark: '#1e293b',
    topLight: coatLight,
    topMid: coatCore,
    topShadow: coatOuter,
    collar: '#64748b',
    ribbon: '#334155',
    bottomLight: coatCore,
    bottomMid: coatOuter,
    bottomDark: '#080b10',
    shoe: '#080b10',
    eyeColor: '#ef4444',
  });

  // Hollow spectral eyes
  const eyeCol = isGuardian
    ? '#38bdf8'
    : chasing || isNightmare
      ? '#ef4444'
      : isIllusion
        ? '#c084fc'
        : '#f87171';
  for (const ex of [-2.8, 2.8]) {
    ctx.fillStyle = '#090a0f';
    ctx.beginPath();
    ctx.ellipse(ex, hy + 0.2, 2.0, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eyeCol;
    ctx.beginPath();
    ctx.arc(ex, hy + 0.2, 1.05, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mustache
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.ellipse(0, hy + 3.6, 4.2, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Peaked Caretaker Cap
  ctx.fillStyle = isGuardian ? '#1e3a5f' : '#1b2430';
  ctx.strokeStyle = INK_LINE;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(-7.2, hy - 4.4);
  ctx.quadraticCurveTo(0, hy - 11.4, 7.2, hy - 4.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#eab308';
  ctx.fillRect(-1.2, hy - 7.8, 2.4, 2.0);
  ctx.fillStyle = '#080b10';
  ctx.beginPath();
  ctx.ellipse(0, hy - 4.2, 7.8, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function drawGuardianGhostSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawSmoothMaleJanitorGhost(ctx, x, y, false, timeSec, { isGuardian: true });
}

export function drawFirstVictimGhostSprite(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number) {
  drawSmoothGhostGirl(ctx, x, y, false, timeSec, {
    hair: '#1c1917',
    hairDark: '#0c0a09',
    gown: '#57534e',
    gownShade: '#292524',
    stain: '#44403c',
    eyeGlow: '#fde047',
  });
}

export function drawStalkerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chasing: boolean,
  timeSec: number,
  isNightmare = false,
  isIllusion = false
) {
  drawSmoothMaleJanitorGhost(ctx, x, y, chasing, timeSec, {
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
  drawSmoothHorrorHuman(
    ctx,
    x,
    y,
    Math.PI / 2,
    true,
    timeSec * (chasing ? 1.35 : 0.75),
    {
      skinLight: '#64748b',
      skinMid: '#4b5563',
      skinShadow: '#2d3440',
      hairLight: '#334155',
      hairMid: '#1e293b',
      hairDark: '#0f172a',
      topLight: '#2c3242',
      topMid: '#1f232e',
      topShadow: '#12151c',
      collar: '#475569',
      ribbon: '#7f1d1d',
      bottomLight: '#222530',
      bottomMid: '#17181f',
      bottomDark: '#0a0b0f',
      shoe: '#08080a',
      eyeColor: isNightmare || chasing ? '#ef4444' : '#f87171',
      isAdult: true,
      keyring: true,
      cap: { main: '#14171f', dark: '#0b0d12', visor: '#080a0e' },
    },
    isIllusion
  );
}
