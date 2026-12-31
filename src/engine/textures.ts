import * as THREE from 'three';
import type { BookItem, DestinationAlbum } from '../data/portfolioData';

/** Deterministic seeded PRNG for consistent organic wood/plaster textures */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function setupTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface PBRSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

/** Aged smoked-oak wide plank floor with albedo, bump & roughness variation */
export function createOakFloorTextures(anisotropy: number): PBRSet {
  const rand = mulberry32(42);
  const w = 1024;
  const h = 1024;
  const [cMap, mCtx] = makeCanvas(w, h);
  const [cBump, bCtx] = makeCanvas(w, h);
  const [cRough, rCtx] = makeCanvas(w, h);

  const rows = 8;
  const plankH = h / rows;

  mCtx.fillStyle = '#38261c';
  mCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#9a9a9a';
  rCtx.fillRect(0, 0, w, h);

  for (let r = 0; r < rows; r++) {
    const y0 = r * plankH;
    const cols = 2;
    const offset = r % 2 === 0 ? 0 : w * 0.38;

    for (let c = -1; c <= cols; c++) {
      const plankW = w / cols;
      const x0 = c * plankW + offset;
      const baseHue = 22 + (rand() - 0.5) * 6;
      const baseSat = 34 + (rand() - 0.5) * 12;
      const baseLit = 23 + (rand() - 0.5) * 8;

      mCtx.fillStyle = `hsl(${baseHue}, ${baseSat}%, ${baseLit}%)`;
      mCtx.fillRect(x0 + 2, y0 + 2, plankW - 4, plankH - 4);

      const bVal = Math.floor(140 + (rand() - 0.5) * 35);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x0 + 2, y0 + 2, plankW - 4, plankH - 4);

      const rVal = Math.floor(108 + rand() * 58); // satin-matte oak reflection
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(x0 + 2, y0 + 2, plankW - 4, plankH - 4);

      // Fine longitudinal wood grain streaks
      for (let g = 0; g < 36; g++) {
        const gy = y0 + 3 + rand() * (plankH - 6);
        const alpha = 0.06 + rand() * 0.14;
        const dark = rand() > 0.32;
        mCtx.strokeStyle = dark
          ? `rgba(22, 13, 8, ${alpha})`
          : `rgba(128, 86, 56, ${alpha * 0.7})`;
        mCtx.lineWidth = 1 + rand() * 2.2;
        mCtx.beginPath();
        mCtx.moveTo(x0, gy);
        const wave = (rand() - 0.5) * 8;
        mCtx.bezierCurveTo(
          x0 + plankW * 0.33,
          gy + wave,
          x0 + plankW * 0.66,
          gy - wave * 0.7,
          x0 + plankW,
          gy + (rand() - 0.5) * 3
        );
        mCtx.stroke();

        bCtx.strokeStyle = dark ? 'rgba(60,60,60,0.22)' : 'rgba(200,200,200,0.16)';
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.moveTo(x0, gy);
        bCtx.lineTo(x0 + plankW, gy);
        bCtx.stroke();

        rCtx.strokeStyle = dark ? 'rgba(180,180,180,0.18)' : 'rgba(90,90,90,0.18)';
        rCtx.beginPath();
        rCtx.moveTo(x0, gy);
        rCtx.lineTo(x0 + plankW, gy);
        rCtx.stroke();
      }

      // Subtle wood knot
      if (rand() > 0.55) {
        const kx = x0 + 40 + rand() * (plankW - 80);
        const ky = y0 + 20 + rand() * (plankH - 40);
        const grad = mCtx.createRadialGradient(kx, ky, 2, kx, ky, 14);
        grad.addColorStop(0, 'rgba(18, 10, 6, 0.55)');
        grad.addColorStop(1, 'rgba(18, 10, 6, 0)');
        mCtx.fillStyle = grad;
        mCtx.beginPath();
        mCtx.ellipse(kx, ky, 16, 7, 0, 0, Math.PI * 2);
        mCtx.fill();
      }

      // Plank seams
      mCtx.strokeStyle = '#140c08';
      mCtx.lineWidth = 3;
      mCtx.strokeRect(x0 + 1, y0 + 1, plankW - 2, plankH - 2);
      bCtx.strokeStyle = '#141414';
      bCtx.lineWidth = 4;
      bCtx.strokeRect(x0 + 1, y0 + 1, plankW - 2, plankH - 2);
      rCtx.strokeStyle = '#dcdcdc';
      rCtx.lineWidth = 3;
      rCtx.strokeRect(x0 + 1, y0 + 1, plankW - 2, plankH - 2);
    }
  }

  return {
    map: setupTexture(cMap, true, anisotropy, 3, 3),
    bumpMap: setupTexture(cBump, false, anisotropy, 3, 3),
    roughnessMap: setupTexture(cRough, false, anisotropy, 3, 3),
  };
}

/** Moody Venetian warm taupe-espresso plaster wall textures */
export function createPlasterWallTextures(anisotropy: number): PBRSet {
  const rand = mulberry32(99);
  const size = 512;
  const [cMap, mCtx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  mCtx.fillStyle = '#4e3f3a';
  mCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Soft trowel plaster clouds
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 20 + rand() * 85;
    const lighter = rand() > 0.48;
    const grad = mCtx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(0, lighter ? 'rgba(116, 94, 83, 0.08)' : 'rgba(42, 32, 30, 0.09)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    mCtx.fillStyle = grad;
    mCtx.beginPath();
    mCtx.arc(x, y, rad, 0, Math.PI * 2);
    mCtx.fill();

    const bv = lighter ? 'rgba(175,175,175,0.08)' : 'rgba(75,75,75,0.08)';
    const bg = bCtx.createRadialGradient(x, y, 2, x, y, rad);
    bg.addColorStop(0, bv);
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Subtle mineral speckles
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const a = 0.03 + rand() * 0.06;
    mCtx.fillStyle = rand() > 0.5 ? `rgba(255,232,210,${a})` : `rgba(20,14,12,${a})`;
    mCtx.fillRect(x, y, 1.5, 1.5);
  }

  return {
    map: setupTexture(cMap, true, anisotropy, 2, 1),
    bumpMap: setupTexture(cBump, false, anisotropy, 2, 1),
  };
}

/** Rich American Walnut wood grain for desk, bookshelf, credenza, bed */
export function createWalnutTextures(anisotropy: number, dark = false): PBRSet {
  const rand = mulberry32(dark ? 202 : 101);
  const size = 512;
  const [cMap, mCtx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  mCtx.fillStyle = dark ? '#2a1d16' : '#432d21';
  mCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const n = Math.sin(y * 0.06) * 0.5 + Math.sin(y * 0.19) * 0.25 + (rand() - 0.5) * 0.35;
    const alpha = Math.max(0.02, Math.abs(n) * 0.18);
    mCtx.fillStyle = n > 0
      ? (dark ? `rgba(68, 46, 33, ${alpha})` : `rgba(104, 71, 49, ${alpha})`)
      : `rgba(18, 10, 7, ${alpha})`;
    mCtx.fillRect(0, y, size, 2.5);

    const bAlpha = Math.max(0.03, Math.abs(n) * 0.2);
    bCtx.fillStyle = n > 0 ? `rgba(195,195,195,${bAlpha})` : `rgba(55,55,55,${bAlpha})`;
    bCtx.fillRect(0, y, size, 2);
  }

  return {
    map: setupTexture(cMap, true, anisotropy),
    bumpMap: setupTexture(cBump, false, anisotropy),
  };
}

/** Woven geometric wool rug in muted charcoal, sand & terracotta */
export function createWovenRugTextures(anisotropy: number): PBRSet {
  const rand = mulberry32(77);
  const size = 1024;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = '#362d2a';
  ctx.fillRect(0, 0, size, size);

  // Outer woven border
  ctx.strokeStyle = '#9c6648';
  ctx.lineWidth = 22;
  ctx.strokeRect(48, 48, size - 96, size - 96);

  ctx.strokeStyle = '#c8b298';
  ctx.lineWidth = 6;
  ctx.strokeRect(86, 86, size - 172, size - 172);
  ctx.strokeRect(108, 108, size - 216, size - 216);

  // Geometric diamond lattice
  ctx.strokeStyle = 'rgba(205, 184, 156, 0.42)';
  ctx.lineWidth = 8;
  const step = 128;
  for (let y = 140; y < size - 140; y += step) {
    for (let x = 140; x < size - 140; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + step / 2, y + 12);
      ctx.lineTo(x + step - 12, y + step / 2);
      ctx.lineTo(x + step / 2, y + step - 12);
      ctx.lineTo(x + 12, y + step / 2);
      ctx.closePath();
      ctx.stroke();

      if ((x + y) % (step * 2) === 0) {
        ctx.fillStyle = 'rgba(158, 92, 66, 0.55)';
        ctx.beginPath();
        ctx.moveTo(x + step / 2, y + 36);
        ctx.lineTo(x + step - 36, y + step / 2);
        ctx.lineTo(x + step / 2, y + step - 36);
        ctx.lineTo(x + 36, y + step / 2);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Fine textile weave noise
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = `rgba(0,0,0,${0.04 + rand() * 0.06})`;
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = y % 8 === 0 ? '#a8a8a8' : '#555555';
    bCtx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 6) {
    ctx.fillStyle = `rgba(255,235,212,${0.02 + rand() * 0.03})`;
    ctx.fillRect(x, 0, 2, size);
  }

  return {
    map: setupTexture(cMap, true, anisotropy),
    bumpMap: setupTexture(cBump, false, anisotropy),
  };
}

/** Slubbed linen texture for bedding, pillows, curtains, and sofa */
export function createLinenTextures(hexColor: string, anisotropy: number): PBRSet {
  const rand = mulberry32(hexColor.charCodeAt(1) * 17);
  const size = 256;
  const [cMap, ctx] = makeCanvas(size, size);
  const [cBump, bCtx] = makeCanvas(size, size);

  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < size; i += 3) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,235,0.045)' : 'rgba(0,0,0,0.055)';
    ctx.fillRect(0, i, size, 1.5);
    ctx.fillRect(i, 0, 1.5, size);

    bCtx.fillStyle = i % 6 === 0 ? 'rgba(210,210,210,0.35)' : 'rgba(65,65,65,0.35)';
    bCtx.fillRect(0, i, size, 1.5);
    bCtx.fillRect(i, 0, 1.5, size);
  }

  return {
    map: setupTexture(cMap, true, anisotropy, 2, 2),
    bumpMap: setupTexture(cBump, false, anisotropy, 2, 2),
  };
}

/** Soft glowing circular dust mote sprite */
export function createDustSpriteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 232, 190, 1)');
  grad.addColorStop(0.35, 'rgba(255, 198, 130, 0.55)');
  grad.addColorStop(1, 'rgba(255, 170, 95, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft floor contact shadow gradient texture */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(8, 5, 4, 0.72)');
  grad.addColorStop(0.55, 'rgba(8, 5, 4, 0.28)');
  grad.addColorStop(1, 'rgba(8, 5, 4, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/** Cloth-bound literary book spine with foil stamping */
export function createBookSpineTexture(book: BookItem, anisotropy: number): THREE.CanvasTexture {
  const rand = mulberry32(book.id.length * 31 + book.shelf * 19);
  const [c, ctx] = makeCanvas(160, 512);
  ctx.fillStyle = book.spineColor;
  ctx.fillRect(0, 0, 160, 512);

  // Subtle buckram cloth grain
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,230,0.04)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rand() * 160, rand() * 512, 2 + rand() * 3, 2);
  }

  // Spine edge vignette
  const sideGrad = ctx.createLinearGradient(0, 0, 160, 0);
  sideGrad.addColorStop(0, 'rgba(0,0,0,0.42)');
  sideGrad.addColorStop(0.14, 'rgba(0,0,0,0)');
  sideGrad.addColorStop(0.86, 'rgba(0,0,0,0)');
  sideGrad.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, 160, 512);

  // Foil-stamped bands
  ctx.fillStyle = book.foilColor;
  ctx.fillRect(14, 48, 132, 3);
  ctx.fillRect(14, 58, 132, 1.5);
  ctx.fillRect(14, 452, 132, 1.5);
  ctx.fillRect(14, 460, 132, 3);

  // Subtle publisher diamond mark
  ctx.beginPath();
  ctx.moveTo(80, 412);
  ctx.lineTo(90, 424);
  ctx.lineTo(80, 436);
  ctx.lineTo(70, 424);
  ctx.closePath();
  ctx.fillStyle = book.foilColor;
  ctx.globalAlpha = 0.72;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Vertical serif title
  ctx.save();
  ctx.translate(80, 244);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = book.foilColor;
  ctx.font = '600 28px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(book.spineLabel, 0, 0);
  ctx.restore();

  return setupTexture(c, true, anisotropy);
}

/** Atmospheric painterly scene drawer reused by BOTH 3D wall frames and modal lightbox! */
export function drawTravelScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  artStyle: DestinationAlbum['artStyle'],
  palette: [string, string, string, string],
  variant = 0
): void {
  const [skyTop, skyMid, horizon, glow] = palette;
  const rand = mulberry32(artStyle.charCodeAt(0) * 131 + variant * 53 + artStyle.length * 17);

  // Dusk atmospheric sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.45, skyMid);
  sky.addColorStop(0.82, horizon);
  sky.addColorStop(1, glow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft horizon sun glow
  const sunX = w * (0.28 + ((variant * 0.24 + rand() * 0.14) % 0.48));
  const sunY = h * (0.48 + (variant % 2) * 0.06);
  const sunGlow = ctx.createRadialGradient(sunX, sunY, w * 0.02, sunX, sunY, w * 0.38);
  sunGlow.addColorStop(0, 'rgba(255, 240, 200, 0.92)');
  sunGlow.addColorStop(0.22, 'rgba(248, 190, 122, 0.55)');
  sunGlow.addColorStop(1, 'rgba(248, 150, 88, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Wispy dusk clouds
  for (let i = 0; i < 6; i++) {
    const cx = rand() * w;
    const cy = h * (0.14 + rand() * 0.28);
    const cw = w * (0.16 + rand() * 0.22);
    const ch = h * (0.018 + rand() * 0.026);
    ctx.fillStyle = `rgba(255, 214, 168, ${0.12 + rand() * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sun disc
  ctx.fillStyle = 'rgba(255, 244, 214, 0.9)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, Math.min(w, h) * 0.085, 0, Math.PI * 2);
  ctx.fill();

  const horizonY = h * 0.62;

  // Water / mist base for lower third
  const ground = ctx.createLinearGradient(0, horizonY, 0, h);
  ground.addColorStop(0, horizon);
  ground.addColorStop(0.35, skyMid);
  ground.addColorStop(1, '#140f0e');
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Helper: draw mountain silhouette ridge
  const drawRidge = (baseY: number, amp: number, color: string, seedShift: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 28) {
      const t = x / w;
      const y =
        baseY -
        Math.sin(t * Math.PI * (2 + seedShift) + seedShift * 1.9) * amp -
        Math.sin(t * Math.PI * 5.2 + seedShift) * (amp * 0.35);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };

  if (artStyle === 'goa' || artStyle === 'honnavar') {
    // Glowing water reflection ripples
    for (let i = 0; i < 24; i++) {
      const ry = horizonY + (i / 24) * (h - horizonY);
      const rw = w * (0.1 + (i / 24) * 0.25) * (0.7 + rand() * 0.6);
      ctx.fillStyle = `rgba(255, 212, 146, ${0.32 - (i / 24) * 0.2})`;
      ctx.fillRect(sunX - rw / 2 + (rand() - 0.5) * 14, ry, rw, 2 + i * 0.14);
    }
    drawRidge(horizonY + 4, h * 0.055, 'rgba(38, 28, 30, 0.72)', variant + 1);

    // Leaning coconut palm silhouettes
    const drawPalm = (px: number, tilt: number, scale: number) => {
      ctx.strokeStyle = '#181211';
      ctx.lineWidth = Math.max(3, w * 0.013 * scale);
      ctx.beginPath();
      ctx.moveTo(px, h);
      const tx = px + tilt * w * 0.11 * scale;
      const ty = h * (0.28 + (1 - scale) * 0.16);
      ctx.quadraticCurveTo(px + tilt * w * 0.04, h * 0.62, tx, ty);
      ctx.stroke();

      ctx.lineWidth = Math.max(2, w * 0.006 * scale);
      for (let f = 0; f < 6; f++) {
        const ang = -Math.PI * 0.9 + (f / 5) * Math.PI * 1.1;
        const fx = tx + Math.cos(ang) * w * 0.14 * scale;
        const fy = ty + Math.sin(ang) * h * 0.12 * scale + h * 0.045 * scale;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx + Math.cos(ang) * w * 0.08 * scale, ty - h * 0.03 * scale, fx, fy);
        ctx.stroke();
      }
    };
    drawPalm(w * 0.16, 1, 1.0);
    drawPalm(w * 0.84, -0.9, 0.82);

    if (artStyle === 'honnavar') {
      // Wooden boardwalk leading toward horizon
      ctx.fillStyle = '#201613';
      ctx.beginPath();
      ctx.moveTo(w * 0.25, h);
      ctx.lineTo(w * 0.48, horizonY + h * 0.05);
      ctx.lineTo(w * 0.54, horizonY + h * 0.05);
      ctx.lineTo(w * 0.78, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 200, 130, 0.42)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.27, h);
      ctx.lineTo(w * 0.485, horizonY + h * 0.05);
      ctx.moveTo(w * 0.76, h);
      ctx.lineTo(w * 0.535, horizonY + h * 0.05);
      ctx.stroke();
    }
  } else if (artStyle === 'vietnam') {
    // Limestone karsts emerging from golden water
    drawRidge(horizonY + 2, h * 0.16, 'rgba(42, 34, 40, 0.62)', 2.1 + variant);
    drawRidge(horizonY + 14, h * 0.11, 'rgba(26, 20, 24, 0.85)', 4.3 + variant);

    // Floating Hoi An paper lanterns glowing warmly
    for (let i = 0; i < 11; i++) {
      const lx = w * (0.1 + rand() * 0.8);
      const ly = i < 6 ? h * (0.2 + rand() * 0.22) : h * (0.72 + rand() * 0.2);
      const lr = i < 6 ? w * 0.016 : w * 0.011;
      const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, lr * 3.8);
      lg.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
      lg.addColorStop(0.35, 'rgba(240, 128, 66, 0.5)');
      lg.addColorStop(1, 'rgba(240, 128, 66, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(lx - lr * 4, ly - lr * 4, lr * 8, lr * 8);
      ctx.fillStyle = '#ffe5a3';
      ctx.beginPath();
      ctx.arc(lx, ly, lr * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (artStyle === 'mysore') {
    // Palace domes illuminated with warm amber dots
    ctx.fillStyle = '#1b1416';
    const base = h * 0.72;
    ctx.fillRect(w * 0.12, base - h * 0.18, w * 0.76, h * 0.24);
    ctx.beginPath();
    ctx.arc(w * 0.5, base - h * 0.18, w * 0.11, Math.PI, 0);
    ctx.arc(w * 0.26, base - h * 0.18, w * 0.06, Math.PI, 0);
    ctx.arc(w * 0.74, base - h * 0.18, w * 0.06, Math.PI, 0);
    ctx.fill();

    // Central tower spire
    ctx.beginPath();
    ctx.moveTo(w * 0.45, base - h * 0.26);
    ctx.lineTo(w * 0.5, base - h * 0.44);
    ctx.lineTo(w * 0.55, base - h * 0.26);
    ctx.closePath();
    ctx.fill();

    // Glowing architectural bulb garlands
    ctx.fillStyle = '#ffd985';
    for (let x = w * 0.14; x < w * 0.86; x += w * 0.025) {
      ctx.beginPath();
      ctx.arc(x, base - h * 0.16, 1.8, 0, Math.PI * 2);
      ctx.arc(x, base - h * 0.06, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let a = Math.PI; a <= Math.PI * 2; a += 0.2) {
      ctx.beginPath();
      ctx.arc(w * 0.5 + Math.cos(a) * w * 0.11, base - h * 0.18 + Math.sin(a) * w * 0.11, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (artStyle === 'maharashtra') {
    // Basalt monsoon cliffs & glowing white cascading waterfall
    drawRidge(h * 0.56, h * 0.18, '#1e2c2e', 1.2 + variant);
    ctx.fillStyle = '#182121';
    ctx.fillRect(0, h * 0.52, w * 0.38, h * 0.48);
    ctx.fillRect(w * 0.62, h * 0.48, w * 0.38, h * 0.52);

    const wfGrad = ctx.createLinearGradient(0, h * 0.44, 0, h * 0.96);
    wfGrad.addColorStop(0, 'rgba(244, 232, 214, 0.85)');
    wfGrad.addColorStop(0.7, 'rgba(182, 206, 204, 0.52)');
    wfGrad.addColorStop(1, 'rgba(255, 224, 185, 0.08)');
    ctx.fillStyle = wfGrad;
    ctx.fillRect(w * 0.44, h * 0.44, w * 0.075, h * 0.52);
    ctx.fillRect(w * 0.54, h * 0.5, w * 0.04, h * 0.46);

    // Mist veil
    const mist = ctx.createRadialGradient(w * 0.5, h * 0.88, 4, w * 0.5, h * 0.88, w * 0.35);
    mist.addColorStop(0, 'rgba(235, 226, 214, 0.48)');
    mist.addColorStop(1, 'rgba(235, 226, 214, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);
  } else {
    // Layered moody hills & silhouettes (Kodaikanal, Wayanad, Pondicherry, Bangalore)
    drawRidge(horizonY - h * 0.03, h * 0.11, 'rgba(62, 48, 52, 0.52)', 0.9 + variant);
    drawRidge(horizonY + h * 0.06, h * 0.09, 'rgba(38, 30, 32, 0.78)', 2.4 + variant);
    drawRidge(horizonY + h * 0.17, h * 0.07, '#191413', 4.1 + variant);

    if (artStyle === 'kodaikanal' || artStyle === 'wayanad') {
      // Pine silhouettes along foreground ridge
      ctx.fillStyle = '#141110';
      for (let i = 0; i < 14; i++) {
        const px = w * (0.04 + (i / 13) * 0.92);
        const ph = h * (0.14 + rand() * 0.16);
        ctx.beginPath();
        ctx.moveTo(px, h);
        ctx.lineTo(px - w * 0.025, h);
        ctx.lineTo(px, h - ph);
        ctx.lineTo(px + w * 0.025, h);
        ctx.closePath();
        ctx.fill();
      }
    } else if (artStyle === 'pondicherry') {
      // Colonial arch silhouette + warm bougainvillea clusters
      ctx.fillStyle = '#221719';
      ctx.fillRect(0, h * 0.44, w * 0.28, h * 0.56);
      ctx.fillRect(w * 0.76, h * 0.5, w * 0.24, h * 0.5);
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(182, 74, 92, 0.65)' : 'rgba(232, 134, 108, 0.48)';
        ctx.beginPath();
        ctx.arc(w * (0.06 + rand() * 0.28), h * (0.28 + rand() * 0.24), w * (0.025 + rand() * 0.03), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Bangalore warm blossom canopy glow
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 136, 138, 0.44)' : 'rgba(245, 192, 152, 0.34)';
        ctx.beginPath();
        ctx.arc(rand() * w, h * (0.18 + rand() * 0.34), w * (0.04 + rand() * 0.05), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle fine-art film vignette & warm grain border
  const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(12, 8, 6, 0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

/** Framed museum-matted travel photograph texture for the 3D gallery wall */
export function createFramedPhotoTexture(dest: DestinationAlbum, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 384);
  // Warm cream archival matte board
  ctx.fillStyle = '#e7dfd2';
  ctx.fillRect(0, 0, 512, 384);

  // Subtle matte bevel shadow
  ctx.fillStyle = 'rgba(24, 18, 14, 0.28)';
  ctx.fillRect(36, 36, 440, 294);

  // Inner artwork canvas
  const [artCanvas, artCtx] = makeCanvas(436, 290);
  drawTravelScene(artCtx, 436, 290, dest.artStyle, dest.photos[0].palette, 0);
  ctx.drawImage(artCanvas, 38, 38);

  // Minimal museum caption beneath artwork
  ctx.fillStyle = '#40342e';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(dest.shortName, 38, 355);
  ctx.fillStyle = '#7c6a5e';
  ctx.font = '400 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(dest.year, 474, 355);

  return setupTexture(c, true, anisotropy);
}

/** Dark-mode Windows 11-inspired glowing laptop wallpaper texture */
export function createLaptopScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 320);
  const g = ctx.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, '#141724');
  g.addColorStop(0.45, '#3b2434');
  g.addColorStop(0.78, '#8a4c3b');
  g.addColorStop(1, '#e89d5d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);

  // Abstract glass bloom curves
  const orb = ctx.createRadialGradient(340, 160, 15, 340, 160, 190);
  orb.addColorStop(0, 'rgba(255, 210, 145, 0.55)');
  orb.addColorStop(0.5, 'rgba(182, 92, 68, 0.25)');
  orb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb;
  ctx.fillRect(0, 0, 512, 320);

  // Minimal floating project window preview
  ctx.fillStyle = 'rgba(20, 16, 18, 0.72)';
  ctx.fillRect(88, 52, 336, 192);
  ctx.strokeStyle = 'rgba(244, 194, 134, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(88, 52, 336, 192);

  ctx.fillStyle = '#f3d4ab';
  ctx.font = '600 18px "Fraunces", Georgia, serif';
  ctx.fillText('Hardware & Edge AI', 112, 96);
  ctx.fillStyle = 'rgba(244, 232, 218, 0.65)';
  ctx.font = '400 12px "JetBrains Mono", monospace';
  ctx.fillText('4 interactive prototypes ready', 112, 122);

  // Taskbar
  ctx.fillStyle = 'rgba(15, 12, 14, 0.85)';
  ctx.fillRect(0, 286, 512, 34);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i === 0 ? '#e89d5d' : 'rgba(244, 232, 218, 0.6)';
    ctx.fillRect(198 + i * 26, 296, 14, 14);
  }

  return setupTexture(c, true, anisotropy);
}

/** Atmospheric TV screen idle frame */
export function createTvScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(640, 360);
  drawTravelScene(ctx, 640, 360, 'honnavar', ['#1a1624', '#4d323b', '#b86c4b', '#f2bd7c'], 1);

  // Subtle dark cinema scrim
  const scrim = ctx.createLinearGradient(0, 0, 0, 360);
  scrim.addColorStop(0, 'rgba(14,10,9,0.28)');
  scrim.addColorStop(1, 'rgba(14,10,9,0.72)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, 640, 360);

  // Crisp play ring
  ctx.strokeStyle = 'rgba(248, 224, 192, 0.88)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(320, 165, 36, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8e6ce';
  ctx.beginPath();
  ctx.moveTo(311, 150);
  ctx.lineTo(337, 165);
  ctx.lineTo(311, 180);
  ctx.closePath();
  ctx.fill();

  ctx.font = '500 22px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7eadd';
  ctx.fillText('Watch Studio Introduction', 320, 240);

  ctx.font = '400 12px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(244, 212, 174, 0.78)';
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY', 320, 268);

  return setupTexture(c, true, anisotropy);
}
