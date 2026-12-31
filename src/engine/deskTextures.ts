import * as THREE from 'three';
import type { BookItem } from '../data/portfolioData';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

/** Realistic heart-shaped variegated Money Plant (Pothos) leaf with alpha cutout */
export function createPothosLeafTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
} {
  const s = 256;
  const [cMap, ctx] = makeCanvas(s, s);
  const [cAlpha, aCtx] = makeCanvas(s, s);

  aCtx.fillStyle = '#000000';
  aCtx.fillRect(0, 0, s, s);

  const traceLeaf = (t: CanvasRenderingContext2D) => {
    t.beginPath();
    t.moveTo(s * 0.5, s * 0.96); // pointed tip at bottom (hanging naturally)
    t.bezierCurveTo(s * 0.08, s * 0.72, s * 0.02, s * 0.24, s * 0.34, s * 0.14);
    t.quadraticCurveTo(s * 0.48, s * 0.1, s * 0.5, s * 0.24); // heart notch
    t.quadraticCurveTo(s * 0.52, s * 0.1, s * 0.66, s * 0.14);
    t.bezierCurveTo(s * 0.98, s * 0.24, s * 0.92, s * 0.72, s * 0.5, s * 0.96);
    t.closePath();
  };

  // Alpha mask
  traceLeaf(aCtx);
  aCtx.fillStyle = '#ffffff';
  aCtx.fill();

  // Base emerald/sage gradient with warm sunlit variation
  ctx.fillStyle = '#2c4a2e';
  ctx.fillRect(0, 0, s, s);
  traceLeaf(ctx);
  ctx.save();
  ctx.clip();

  const grad = ctx.createLinearGradient(0, s * 0.12, s, s * 0.94);
  grad.addColorStop(0, '#3c6336');
  grad.addColorStop(0.5, '#2d522d');
  grad.addColorStop(1, '#203c22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Authentic golden-pothos variegated marbling streaks
  const flecks = [
    [0.36, 0.34, 0.18, 0.08, 0.4, 0.32],
    [0.64, 0.46, 0.16, 0.07, -0.5, 0.28],
    [0.42, 0.62, 0.14, 0.06, 0.35, 0.24],
    [0.58, 0.28, 0.12, 0.05, -0.35, 0.26],
    [0.52, 0.74, 0.09, 0.05, 0.2, 0.22],
  ];
  flecks.forEach(([fx, fy, rw, rh, rot, alpha]) => {
    ctx.save();
    ctx.translate(s * fx, s * fy);
    ctx.rotate(rot);
    ctx.fillStyle = `rgba(176, 198, 108, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * rw, s * rh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Central midrib & delicate curved lateral veins
  ctx.strokeStyle = 'rgba(164, 194, 114, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.22);
  ctx.lineTo(s * 0.5, s * 0.92);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(148, 178, 100, 0.35)';
  for (let i = 1; i <= 4; i++) {
    const y0 = s * (0.26 + i * 0.13);
    const span = s * (0.28 - i * 0.035);
    ctx.beginPath();
    ctx.moveTo(s * 0.5, y0);
    ctx.quadraticCurveTo(s * 0.5 - span * 0.6, y0 - 8, s * 0.5 - span, y0 + 18);
    ctx.moveTo(s * 0.5, y0);
    ctx.quadraticCurveTo(s * 0.5 + span * 0.6, y0 - 8, s * 0.5 + span, y0 + 18);
    ctx.stroke();
  }

  // Soft glossy upper-left specular sheen
  const sheen = ctx.createRadialGradient(s * 0.38, s * 0.38, 4, s * 0.38, s * 0.38, s * 0.32);
  sheen.addColorStop(0, 'rgba(235, 224, 178, 0.22)');
  sheen.addColorStop(1, 'rgba(235, 224, 178, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, s, s);

  ctx.restore();

  const map = new THREE.CanvasTexture(cMap);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;

  const alphaMap = new THREE.CanvasTexture(cAlpha);
  alphaMap.anisotropy = anisotropy;

  return { map, alphaMap };
}

/** Crisp GBA horizontal handheld screen texture showing a warm sunset pixel platformer */
export function createGbaScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 170);
  // Dusk gradient sky
  const g = ctx.createLinearGradient(0, 0, 0, 170);
  g.addColorStop(0, '#2a1d35');
  g.addColorStop(0.55, '#8c493e');
  g.addColorStop(1, '#e89d58');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 170);

  // Pixel sun
  ctx.fillStyle = '#ffe0a3';
  ctx.beginPath();
  ctx.arc(178, 72, 24, 0, Math.PI * 2);
  ctx.fill();

  // Retro stepped ground & platforms
  ctx.fillStyle = '#241a18';
  ctx.fillRect(0, 134, 256, 36);
  ctx.fillRect(46, 98, 56, 10);
  ctx.fillRect(142, 82, 64, 10);

  // Gold coins & hero
  ctx.fillStyle = '#ffd166';
  [64, 84, 162, 184].forEach((cx, i) => {
    ctx.beginPath();
    ctx.arc(cx, i < 2 ? 84 : 68, 5, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#e8784d';
  ctx.fillRect(28, 114, 14, 20);

  // Subtle title strip
  ctx.fillStyle = 'rgba(20, 14, 14, 0.55)';
  ctx.fillRect(0, 0, 256, 22);
  ctx.fillStyle = '#f5dec2';
  ctx.font = 'bold 11px "JetBrains Mono", monospace';
  ctx.fillText('PRESS TO PLAY · 5 GAMES', 12, 14);

  // Subtle LCD scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < 170; y += 3) {
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Authentic warm espresso-slate Game Boy Advance lens bezel with champagne wordmark */
export function createGbaBezelTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 340);
  ctx.fillStyle = '#2d2423';
  ctx.fillRect(0, 0, 512, 340);

  // Subtle moulded sheen across the glass lens frame
  const sheen = ctx.createLinearGradient(0, 0, 512, 340);
  sheen.addColorStop(0, 'rgba(255,235,215,0.08)');
  sheen.addColorStop(0.5, 'rgba(0,0,0,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 340);

  // Warm champagne-ivory italic wordmark tucked cleanly along lower bezel margin
  ctx.fillStyle = '#e7dbd0';
  ctx.font = 'italic 700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAME BOY ADVANCE', 256, 304);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Digital warm-amber LED desk clock face with AM/PM & IST indicator */
export function createClockTexture(timeStr: string, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(320, 128);
  ctx.fillStyle = '#120e0d';
  ctx.fillRect(0, 0, 320, 128);

  // Subtle inner glass reflection
  const sheen = ctx.createLinearGradient(0, 0, 320, 128);
  sheen.addColorStop(0, 'rgba(255,220,180,0.09)');
  sheen.addColorStop(0.55, 'rgba(0,0,0,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 320, 128);

  const parts = timeStr.trim().split(/\s+/);
  const digits = parts[0] || timeStr;
  const meridiem = (parts[1] || '').toUpperCase();

  ctx.fillStyle = '#f8be76';
  ctx.shadowColor = '#e88b3d';
  ctx.shadowBlur = 14;
  ctx.font = '600 66px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(digits, 24, 66);

  if (meridiem) {
    ctx.shadowBlur = 8;
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.fillText(meridiem, 246, 50);
  }

  ctx.shadowBlur = 4;
  ctx.fillStyle = 'rgba(248, 190, 118, 0.72)';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText('IST', 248, 84);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Minimalist moody-warm wall weekly planner board */
export function createPlannerTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 360);
  // Warm bone matte board
  ctx.fillStyle = '#e8dfd1';
  ctx.fillRect(0, 0, 512, 360);

  // Subtle frame line
  ctx.strokeStyle = '#c4b19b';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 336);

  ctx.fillStyle = '#3c2e26';
  ctx.font = 'italic 600 28px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Weekly Notes', 256, 54);

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const gx = 30;
  const gy = 80;
  const gw = 452;
  const gh = 240;
  const cw = gw / 4;
  const ch = gh / 2;

  ctx.strokeStyle = '#c2b09c';
  ctx.lineWidth = 1.5;
  ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';

  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = gx + col * cw;
    const y = gy + row * ch;
    ctx.strokeRect(x, y, cw, ch);
    ctx.fillStyle = '#6c5646';
    ctx.fillText(i < 7 ? days[i] : 'Notes', x + 10, y + 22);
  }

  // Soft handwritten-style horizontal ink marks
  ctx.strokeStyle = 'rgba(72, 52, 40, 0.32)';
  ctx.lineWidth = 2;
  [
    [42, 126, 98],
    [42, 144, 82],
    [156, 126, 210],
    [270, 126, 332],
    [382, 142, 434],
    [156, 246, 218],
    [270, 260, 316],
  ].forEach(([x1, y, x2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  });

  // One tiny pinned terracotta note on lower-right corner
  ctx.save();
  ctx.translate(425, 294);
  ctx.rotate(0.06);
  ctx.fillStyle = '#a8654e';
  ctx.fillRect(-34, -34, 68, 68);
  ctx.fillStyle = 'rgba(248, 232, 214, 0.85)';
  ctx.font = '500 9px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ship dusk', 0, -4);
  ctx.fillText('desk v2', 0, 10);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Small minimalist warm-paper note cards pinned beneath the left side of shelf */
export function createStickyNoteTexture(
  bgHex: string,
  line1: string,
  line2: string,
  anisotropy: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(160, 160);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 160, 160);

  // Subtle top tape strip
  ctx.fillStyle = 'rgba(255, 246, 232, 0.35)';
  ctx.fillRect(54, 4, 52, 14);

  ctx.fillStyle = '#2d211b';
  ctx.font = '500 20px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(line1, 80, 74);
  ctx.font = '400 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#4a362b';
  ctx.fillText(line2, 80, 104);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Soft backlit shelf strip wash on plaster wall */
export function createWarmWashTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255, 204, 138, 0.72)');
  g.addColorStop(0.28, 'rgba(244, 168, 96, 0.28)');
  g.addColorStop(1, 'rgba(244, 150, 76, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Authentic open journal spread with dense handwritten cursive gibberish, crossed-out phrase & doodle */
export function createOpenJournalTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 340);
  // Warm stitched espresso leather cover backing
  ctx.fillStyle = '#332018';
  ctx.fillRect(0, 0, 512, 340);

  // Left & Right warm cream deckled pages
  const leftGrad = ctx.createLinearGradient(12, 0, 250, 0);
  leftGrad.addColorStop(0, '#eee5d4');
  leftGrad.addColorStop(0.9, '#f3ecde');
  leftGrad.addColorStop(1, '#d3c2aa');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(14, 14, 236, 312);

  const rightGrad = ctx.createLinearGradient(262, 0, 498, 0);
  rightGrad.addColorStop(0, '#d3c2aa');
  rightGrad.addColorStop(0.12, '#f3ecde');
  rightGrad.addColorStop(1, '#eee5d4');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(262, 14, 236, 312);

  // Stitched spine rings
  ctx.fillStyle = '#241a16';
  for (let y = 30; y < 318; y += 22) {
    ctx.fillRect(242, y, 28, 5);
  }

  // Ruled lines & left margin rule
  ctx.strokeStyle = 'rgba(130, 108, 88, 0.25)';
  ctx.lineWidth = 1.1;
  for (let y = 58; y < 310; y += 19) {
    ctx.beginPath();
    ctx.moveTo(26, y);
    ctx.lineTo(234, y);
    ctx.moveTo(276, y);
    ctx.lineTo(486, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(176, 94, 72, 0.28)';
  ctx.beginPath();
  ctx.moveTo(46, 18);
  ctx.lineTo(46, 322);
  ctx.stroke();

  // Cursive date headings
  ctx.fillStyle = '#3b2920';
  ctx.font = '600 20px "Caveat", Georgia, serif';
  ctx.fillText('14 Oct · dusk', 52, 46);
  ctx.fillText('notes / ideas', 280, 46);

  // Helper to draw convincing looped cursive handwriting gibberish lines
  const drawHandwritingLine = (x0: number, y: number, len: number, seed: number) => {
    ctx.strokeStyle = 'rgba(48, 34, 26, 0.72)';
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    let x = x0;
    ctx.moveTo(x, y);
    let step = 0;
    while (x < x0 + len) {
      const wordW = 14 + Math.abs(Math.sin(seed + step * 1.9)) * 28;
      const wordEnd = Math.min(x0 + len, x + wordW);
      while (x < wordEnd) {
        const amp = 2.4 + Math.abs(Math.cos(x * 0.27 + seed)) * 3.8;
        const tall = Math.sin(x * 0.19 + seed * 2) > 0.84 ? 4.5 : 0;
        const dy = Math.sin(x * 0.72 + step) * (amp + tall);
        ctx.quadraticCurveTo(x + 2, y - dy, x + 4.5, y + (step % 2 === 0 ? 0.6 : -0.8));
        x += 4.5;
      }
      x += 6 + (step % 3) * 2.5;
      ctx.moveTo(x, y);
      step++;
    }
    ctx.stroke();
  };

  for (let i = 0; i < 11; i++) {
    const ly = 72 + i * 19;
    const lineLen = 135 + Math.abs(Math.sin(i * 2.3)) * 42;
    if (i === 5) continue; // natural paragraph break
    drawHandwritingLine(52, ly, lineLen, i * 3.1);
  }
  // Right page handwriting + small sketched star/crescent doodle + highlight scratch
  for (let i = 0; i < 7; i++) {
    const ly = 72 + i * 19;
    drawHandwritingLine(280, ly, 128 + (i % 3) * 30, 40 + i * 2.7);
  }
  // Warm amber highlighter swipe over one phrase
  ctx.fillStyle = 'rgba(232, 162, 86, 0.26)';
  ctx.fillRect(280, 102, 118, 12);

  // Subtle hand-drawn house doodle in lower-right corner
  ctx.strokeStyle = 'rgba(110, 74, 52, 0.62)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.rect(396, 240, 56, 42);
  ctx.moveTo(388, 240);
  ctx.lineTo(424, 212);
  ctx.lineTo(460, 240);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Minimalist scented candle label wrapped around amber glass jar */
export function createCandleLabelTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#e7dccb';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#9c8369';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 240, 80);

  ctx.fillStyle = '#2d211b';
  ctx.font = '600 20px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Amber & Cedar', 128, 46);
  ctx.fillStyle = '#6c5646';
  ctx.font = '400 11px "JetBrains Mono", monospace';
  ctx.fillText('SOY WAX · HAND POURED', 128, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Framed mini quote artwork resting beside books on shelf */
export function createShelfQuoteTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(240, 320);
  ctx.fillStyle = '#231a17';
  ctx.fillRect(0, 0, 240, 320);
  ctx.strokeStyle = 'rgba(232, 186, 126, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 204, 284);

  ctx.fillStyle = '#edd9be';
  ctx.font = 'italic 500 28px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Quiet', 120, 120);
  ctx.fillText('hours', 120, 158);
  ctx.fillText('build', 120, 196);
  ctx.fillText('lasting', 120, 234);
  ctx.fillText('things.', 120, 272);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Soft backlit laptop keyboard grid texture */
export function createKeyboardTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 220);
  ctx.fillStyle = '#1c1817';
  ctx.fillRect(0, 0, 512, 220);

  const rows = 5;
  const cols = 14;
  const padX = 16;
  const padY = 14;
  const kw = (512 - padX * 2) / cols;
  const kh = (220 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      if (r === 4 && col > 3 && col < 10) continue; // spacebar merged
      ctx.fillStyle = '#292321';
      ctx.fillRect(padX + col * kw + 2, padY + r * kh + 2, kw - 5, kh - 5);
      ctx.strokeStyle = 'rgba(244, 190, 124, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(padX + col * kw + 2, padY + r * kh + 2, kw - 5, kh - 5);
    }
  }
  // Spacebar
  ctx.fillStyle = '#292321';
  ctx.fillRect(padX + 4 * kw + 2, padY + 4 * kh + 2, kw * 6 - 5, kh - 5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** High-resolution cloth-bound front book cover texture for the 3D shelf expand view */
export function createBookCoverTexture(book: BookItem, anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 720;
  const [c, ctx] = makeCanvas(w, h);

  // Rich cloth-bound gradient base matching book.spineColor
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, book.spineColor);
  bg.addColorStop(0.85, book.spineColor);
  bg.addColorStop(1, '#18110f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle woven linen grain
  ctx.fillStyle = 'rgba(255,245,230,0.032)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let x = 0; x < w; x += 4) {
    ctx.fillRect(x, 0, 1, h);
  }

  // Deep hinge crease groove along left binding edge
  const hinge = ctx.createLinearGradient(0, 0, 48, 0);
  hinge.addColorStop(0, 'rgba(0,0,0,0.42)');
  hinge.addColorStop(0.55, 'rgba(0,0,0,0.12)');
  hinge.addColorStop(0.68, 'rgba(255,240,220,0.1)');
  hinge.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hinge;
  ctx.fillRect(0, 0, 48, h);

  // Soft golden-hour highlight across upper right
  const sheen = ctx.createRadialGradient(w * 0.72, h * 0.24, 18, w * 0.72, h * 0.24, 340);
  sheen.addColorStop(0, 'rgba(255,220,170,0.14)');
  sheen.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Embossed double foil border
  ctx.strokeStyle = `${book.foilColor}aa`;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 44, w - 82, h - 88);
  ctx.strokeStyle = `${book.foilColor}4d`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(58, 54, w - 102, h - 108);

  // Category & year eyebrow
  ctx.fillStyle = `${book.foilColor}cc`;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${book.category.toUpperCase()}  ·  ${book.year}`, w * 0.52, 118);

  // Small diamond ornament divider
  ctx.fillStyle = book.foilColor;
  ctx.beginPath();
  ctx.moveTo(w * 0.52, 144);
  ctx.lineTo(w * 0.52 + 8, 152);
  ctx.lineTo(w * 0.52, 160);
  ctx.lineTo(w * 0.52 - 8, 152);
  ctx.closePath();
  ctx.fill();

  // Word-wrapped display title
  ctx.fillStyle = book.foilColor;
  ctx.font = '600 48px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  const words = book.title.split(' ');
  const lines: string[] = [];
  let current = '';
  const maxW = w - 150;
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxW && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const lineH = 56;
  const startY = Math.max(255, 315 - ((lines.length - 1) * lineH) / 2);
  lines.forEach((line, idx) => {
    ctx.fillText(line, w * 0.52, startY + idx * lineH);
  });

  // Subtitle wrapped beneath title
  ctx.fillStyle = 'rgba(242, 232, 218, 0.82)';
  ctx.font = 'italic 23px "Fraunces", Georgia, serif';
  const subWords = book.coverSubtitle.split(' ');
  const subLines: string[] = [];
  let subCur = '';
  for (const sw of subWords) {
    const test = subCur ? `${subCur} ${sw}` : sw;
    if (ctx.measureText(test).width > w - 165 && subCur) {
      subLines.push(subCur);
      subCur = sw;
    } else {
      subCur = test;
    }
  }
  if (subCur) subLines.push(subCur);
  const subStartY = startY + lines.length * lineH + 22;
  subLines.forEach((line, idx) => {
    ctx.fillText(line, w * 0.52, subStartY + idx * 30);
  });

  // Bottom author & quiet read-prompt rule
  ctx.strokeStyle = `${book.foilColor}55`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(118, h - 148);
  ctx.lineTo(w - 94, h - 148);
  ctx.stroke();

  ctx.fillStyle = 'rgba(242, 232, 218, 0.88)';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(book.author, w * 0.52, h - 110);

  ctx.fillStyle = `${book.foilColor}bb`;
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText('CLICK COVER TO READ', w * 0.52, h - 78);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Soft rosy-peach airbrush cheek blush decal for the glowing silicone panda lamp */
export function createPandaBlushTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 152, 130, 0.58)');
  g.addColorStop(0.55, 'rgba(255, 168, 140, 0.24)');
  g.addColorStop(1, 'rgba(255, 178, 148, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Vintage topographic parchment world map texture for the desk photoframe */
export function createWorldMapTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 768;
  const h = 560;
  const [c, ctx] = makeCanvas(w, h);

  // Aged parchment vellum radial wash
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 80, w * 0.5, h * 0.5, w * 0.62);
  bg.addColorStop(0, '#efe2c4');
  bg.addColorStop(0.55, '#dfc89e');
  bg.addColorStop(1, '#b89a6e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle vintage paper grain & foxing flecks
  for (let i = 0; i < 420; i++) {
    const px = Math.random() * w;
    const py = Math.random() * h;
    const r = 0.6 + Math.random() * 2.2;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(92, 68, 42, 0.045)' : 'rgba(255, 246, 224, 0.06)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine graticule latitude / longitude grid
  ctx.strokeStyle = 'rgba(92, 66, 38, 0.22)';
  ctx.lineWidth = 1;
  for (let x = 58; x <= w - 58; x += 54) {
    ctx.beginPath();
    ctx.moveTo(x, 42);
    ctx.lineTo(x, h - 42);
    ctx.stroke();
  }
  for (let y = 52; y <= h - 52; y += 46) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(w - 40, y);
    ctx.stroke();
  }

  // Equator & Tropic subtle dashed lines
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = 'rgba(130, 74, 48, 0.32)';
  ctx.beginPath();
  ctx.moveTo(40, h * 0.56);
  ctx.lineTo(w - 40, h * 0.56);
  ctx.stroke();
  ctx.restore();

  const drawLand = (pts: [number, number][], tint = '#a8926a') => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px * w, py * h);
      else ctx.lineTo(px * w, py * h);
    });
    ctx.closePath();
    // Soft topographic coastal shadow halo
    ctx.save();
    ctx.strokeStyle = 'rgba(84, 62, 38, 0.18)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.strokeStyle = '#56412b';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  };

  // North America
  drawLand([
    [0.08, 0.22], [0.16, 0.16], [0.27, 0.18], [0.33, 0.25], [0.30, 0.31],
    [0.29, 0.38], [0.25, 0.43], [0.23, 0.48], [0.20, 0.45], [0.18, 0.41],
    [0.14, 0.36], [0.11, 0.31], [0.07, 0.26],
  ], '#a48f68');

  // Greenland
  drawLand([
    [0.34, 0.10], [0.42, 0.10], [0.43, 0.17], [0.37, 0.20], [0.33, 0.16],
  ], '#b4a07a');

  // South America
  drawLand([
    [0.23, 0.49], [0.28, 0.48], [0.33, 0.54], [0.34, 0.62], [0.31, 0.72],
    [0.28, 0.83], [0.25, 0.84], [0.24, 0.72], [0.22, 0.60], [0.21, 0.53],
  ], '#a08b63');

  // Europe
  drawLand([
    [0.45, 0.28], [0.49, 0.19], [0.54, 0.17], [0.57, 0.23], [0.56, 0.32],
    [0.52, 0.35], [0.47, 0.36], [0.44, 0.32],
  ], '#b09b73');

  // Africa
  drawLand([
    [0.44, 0.38], [0.52, 0.38], [0.57, 0.43], [0.60, 0.52], [0.58, 0.62],
    [0.54, 0.74], [0.50, 0.76], [0.48, 0.66], [0.46, 0.55], [0.42, 0.49],
    [0.42, 0.43],
  ], '#9d875f');

  // Asia + India peninsula + SE Asia
  drawLand([
    [0.55, 0.20], [0.66, 0.16], [0.78, 0.18], [0.87, 0.22], [0.88, 0.31],
    [0.82, 0.36], [0.79, 0.43], [0.76, 0.49], [0.73, 0.44], [0.70, 0.42],
    [0.67, 0.53], [0.64, 0.44], [0.60, 0.41], [0.57, 0.36], [0.55, 0.28],
  ], '#aa946c');

  // Japan & Maritime SE Asia
  drawLand([[0.85, 0.30], [0.88, 0.32], [0.86, 0.36], [0.84, 0.34]], '#a8926a');
  drawLand([[0.74, 0.54], [0.79, 0.56], [0.81, 0.59], [0.75, 0.58]], '#a8926a');

  // Australia
  drawLand([
    [0.77, 0.65], [0.86, 0.64], [0.90, 0.72], [0.87, 0.79], [0.79, 0.78],
    [0.75, 0.72],
  ], '#a48f68');

  // Delicate vintage compass rose in the Indian/South Atlantic ocean
  const cx = w * 0.39;
  const cy = h * 0.73;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(72, 50, 30, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    const len = i % 2 === 0 ? 34 : 21;
    ctx.fillStyle = i % 2 === 0 ? '#5c4028' : 'rgba(92, 64, 40, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Subtle travel route arc & terracotta pins marking India & Vietnam trips
  const pins: [number, number][] = [
    [0.658, 0.468], // Goa / West Coast
    [0.672, 0.495], // South India
    [0.742, 0.448], // Vietnam
  ];
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(164, 68, 42, 0.78)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(pins[0][0] * w, pins[0][1] * h);
  ctx.quadraticCurveTo(0.705 * w, 0.42 * h, pins[2][0] * w, pins[2][1] * h);
  ctx.stroke();
  ctx.restore();

  pins.forEach(([px, py]) => {
    ctx.fillStyle = '#9f3e29';
    ctx.beginPath();
    ctx.arc(px * w, py * h, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f3e5c7';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  // Double-line antique map border
  ctx.strokeStyle = '#4e3924';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Subtle corner cartouche label
  ctx.fillStyle = 'rgba(235, 220, 186, 0.86)';
  ctx.fillRect(52, h - 102, 206, 54);
  ctx.strokeStyle = '#56412b';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(52, h - 102, 206, 54);

  ctx.fillStyle = '#3c2a1b';
  ctx.font = '600 22px "Fraunces", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('World Atlas', 155, h - 75);
  ctx.fillStyle = '#6c5035';
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillText('TRAVEL ALBUM · 12 PRINTS', 155, h - 58);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Authentic VS Code Dark+ engineering workspace texture for the desk laptop */
export function createVsCodeScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 640;
  const h = 400;
  const [c, ctx] = makeCanvas(w, h);

  // Base editor canvas
  ctx.fillStyle = '#1e1e1e';
  ctx.fillRect(0, 0, w, h);

  // Top title bar
  ctx.fillStyle = '#2c2c2c';
  ctx.fillRect(0, 0, w, 20);
  ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((dot, i) => {
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(16 + i * 14, 10, 3.8, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#a8a8a8';
  ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('deskScene.ts — dees-corner', w / 2, 13);

  // Far-left activity bar
  ctx.fillStyle = '#181818';
  ctx.fillRect(0, 20, 30, h - 42);
  ctx.fillStyle = '#007acc';
  ctx.fillRect(0, 28, 2.5, 22);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === 0 ? '#e6e6e6' : '#6c6c6c';
    ctx.fillRect(9, 32 + i * 32, 12, 12);
  }

  // Explorer sidebar
  ctx.fillStyle = '#252526';
  ctx.fillRect(30, 20, 122, h - 42);
  ctx.fillStyle = '#bbbbbb';
  ctx.font = '600 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('EXPLORER', 42, 36);

  const files = [
    { name: '▾ src', color: '#cccccc', active: false, indent: 0 },
    { name: '  ▾ engine', color: '#cccccc', active: false, indent: 4 },
    { name: '    deskScene.ts', color: '#4fc1ff', active: true, indent: 8 },
    { name: '    textures.ts', color: '#c8c8c8', active: false, indent: 8 },
    { name: '  ▾ hardware', color: '#cccccc', active: false, indent: 4 },
    { name: '    esp32_hud.cpp', color: '#dcdcaa', active: false, indent: 8 },
    { name: '  portfolio.ts', color: '#c8c8c8', active: false, indent: 4 },
    { name: '  Projects.tsx', color: '#4ec9b0', active: false, indent: 4 },
    { name: 'package.json', color: '#ce9178', active: false, indent: 0 },
    { name: 'README.md', color: '#9cdcfe', active: false, indent: 0 },
  ];
  ctx.font = '400 10px "JetBrains Mono", monospace';
  files.forEach((f, idx) => {
    const y = 56 + idx * 19;
    if (f.active) {
      ctx.fillStyle = '#37373d';
      ctx.fillRect(30, y - 12, 122, 18);
    }
    ctx.fillStyle = f.color;
    ctx.fillText(f.name, 40, y);
  });

  // Editor Tab Bar
  ctx.fillStyle = '#252526';
  ctx.fillRect(152, 20, w - 152, 26);
  ctx.fillStyle = '#1e1e1e';
  ctx.fillRect(152, 20, 124, 26);
  ctx.fillStyle = '#007acc';
  ctx.fillRect(152, 20, 124, 2);
  ctx.fillStyle = '#f0f0f0';
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillText('TS  deskScene.ts', 164, 37);
  ctx.fillStyle = '#8e8e8e';
  ctx.fillText('C++  esp32_hud.cpp', 290, 37);
  ctx.fillText('MD  README.md', 428, 37);

  // Subtle active line highlight
  ctx.fillStyle = '#282828';
  ctx.fillRect(152, 145, w - 152, 17);

  // Code lines (VS Code Dark+ palette)
  const codeLines: { text: string; parts: [string, string][] }[] = [
    { text: '', parts: [['// hardware & creative web engineering', '#6a9955']] },
    { text: '', parts: [['import ', '#c586c0'], ['{ ', '#d4d4d4'], ['renderHud, syncBLE ', '#9cdcfe'], ['} ', '#d4d4d4'], ['from ', '#c586c0'], ["'@dee/core'", '#ce9178']] },
    { text: '', parts: [['import ', '#c586c0'], ['type ', '#569cd6'], ['{ ', '#d4d4d4'], ['ProjectNode ', '#4ec9b0'], ['} ', '#d4d4d4'], ['from ', '#c586c0'], ["'./types'", '#ce9178']] },
    { text: '', parts: [] },
    { text: '', parts: [['export async function ', '#569cd6'], ['bootStudio', '#dcdcaa'], ['(', '#d4d4d4'], ['mode', '#9cdcfe'], [': ', '#d4d4d4'], ["'dusk'", '#ce9178'], [') {', '#d4d4d4']] },
    { text: '', parts: [['  const ', '#569cd6'], ['deck ', '#9cdcfe'], ['= ', '#d4d4d4'], ['await ', '#c586c0'], ['initCyberdeck', '#dcdcaa'], ['({ ', '#d4d4d4'], ['hz: ', '#9cdcfe'], ['120', '#b5cea8'], [' });', '#d4d4d4']] },
    { text: '', parts: [['  const ', '#569cd6'], ['clip ', '#9cdcfe'], ['= ', '#d4d4d4'], ['connectLcdHairclip', '#dcdcaa'], ['(', '#d4d4d4'], ["'BLE-04'", '#ce9178'], [');', '#d4d4d4']] },
    { text: '', parts: [['  const ', '#569cd6'], ['ai   ', '#9cdcfe'], ['= ', '#d4d4d4'], ['startVoiceBuddy', '#dcdcaa'], ['(', '#d4d4d4'], ['deck', '#9cdcfe'], ['.mic);', '#d4d4d4']] },
    { text: '', parts: [] },
    { text: '', parts: [['  if ', '#c586c0'], ['(clip.ready && ai.whisper) {', '#d4d4d4']] },
    { text: '', parts: [['    renderHud', '#dcdcaa'], ['({ ', '#d4d4d4'], ['energy: ', '#9cdcfe'], ['94', '#b5cea8'], [', focus: ', '#9cdcfe'], ['98', '#b5cea8'], [' });', '#d4d4d4']] },
    { text: '', parts: [['    await ', '#c586c0'], ['syncToAtlas', '#dcdcaa'], ['(', '#d4d4d4'], ['ai.notes', '#9cdcfe'], [');', '#d4d4d4']] },
    { text: '', parts: [['  }', '#d4d4d4']] },
    { text: '', parts: [['  return ', '#c586c0'], ['{ ', '#d4d4d4'], ['status: ', '#9cdcfe'], ["'live'", '#ce9178'], [', projects: ', '#9cdcfe'], ['4', '#b5cea8'], [' };', '#d4d4d4']] },
    { text: '', parts: [['}', '#d4d4d4']] },
  ];

  ctx.font = '400 11px "JetBrains Mono", monospace';
  codeLines.forEach((line, idx) => {
    const y = 68 + idx * 17;
    // Line number
    ctx.fillStyle = '#6e7681';
    ctx.textAlign = 'right';
    ctx.fillText(String(idx + 1), 178, y);

    // Tokens
    ctx.textAlign = 'left';
    let x = 192;
    line.parts.forEach(([tok, col]) => {
      ctx.fillStyle = col;
      ctx.fillText(tok, x, y);
      x += ctx.measureText(tok).width;
    });
  });

  // Crisp right minimap bars
  ctx.fillStyle = '#1b1b1b';
  ctx.fillRect(w - 58, 46, 58, h - 122);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 3 === 0 ? 'rgba(86,156,214,0.45)' : i % 2 === 0 ? 'rgba(206,145,120,0.4)' : 'rgba(156,220,254,0.32)';
    ctx.fillRect(w - 50, 56 + i * 7, 16 + ((i * 13) % 28), 3);
  }

  // Bottom Integrated Terminal
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(152, 316, w - 152, 62);
  ctx.fillStyle = '#333333';
  ctx.fillRect(152, 316, w - 152, 1);
  ctx.fillStyle = '#bbbbbb';
  ctx.font = '500 9px "JetBrains Mono", monospace';
  ctx.fillText('TERMINAL    PROBLEMS 0    OUTPUT', 166, 332);
  ctx.fillStyle = '#4ec9b0';
  ctx.fillText('dee@studio:~/corner$', 166, 352);
  ctx.fillStyle = '#e5e5e5';
  ctx.fillText('npm run build  →  ✓ built in 1.4s', 300, 352);
  ctx.fillStyle = '#6a9955';
  ctx.fillText('listening on :3000 · ready', 166, 368);

  // Classic VS Code blue bottom status bar
  ctx.fillStyle = '#007acc';
  ctx.fillRect(0, h - 22, w, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('main*   0 errors   0 warnings', 14, h - 8);
  ctx.textAlign = 'right';
  ctx.fillText('TypeScript React   UTF-8   Spaces: 2', w - 14, h - 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Brushed dark-graphite front wedge face for the Switch charging dock with subtle brightness icon */
export function createSwitchDockFrontTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 96;
  const [c, ctx] = makeCanvas(w, h);

  // Anodized dark brushed gunmetal vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#5a5a5e');
  grad.addColorStop(0.28, '#46464a');
  grad.addColorStop(0.75, '#343438');
  grad.addColorStop(1, '#262629');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine horizontal brushed-aluminum hairline grain
  for (let y = 0; y < h; y += 2) {
    const alpha = 0.025 + ((y * 17) % 7) * 0.008;
    ctx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(0, y, w, 1);
  }

  // Crisp top & bottom machined bevel edge highlights
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 0, w, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, h - 3, w, 3);

  // Tiny etched white brightness/sun button icon inside a rounded square on lower-right
  const ix = w - 82;
  const iy = h / 2 + 2;
  const bw = 42;
  const bh = 38;
  ctx.strokeStyle = 'rgba(232,232,236,0.68)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(ix - bw / 2, iy - bh / 2, bw, bh, 6);
  ctx.stroke();

  // Sun core + 8 fine rays
  ctx.beginPath();
  ctx.arc(ix, iy, 6.5, 0, Math.PI * 2);
  ctx.stroke();
  for (let r = 0; r < 8; r++) {
    const ang = (r / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(ix + Math.cos(ang) * 9.5, iy + Math.sin(ang) * 9.5);
    ctx.lineTo(ix + Math.cos(ang) * 13.5, iy + Math.sin(ang) * 13.5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Deep obsidian OLED screen glass texture with subtle diagonal studio reflection matching photo */
export function createSwitchScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 288;
  const [c, ctx] = makeCanvas(w, h);

  // Sleek dark obsidian OLED panel
  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, '#1e1d20');
  base.addColorStop(0.45, '#19181b');
  base.addColorStop(1, '#121114');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Subtle diagonal glass specular reflection sweep (exact aesthetic of reference render)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.22, 0);
  ctx.lineTo(w * 0.56, 0);
  ctx.lineTo(w * 0.14, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  const refl = ctx.createLinearGradient(0, 0, w * 0.5, h);
  refl.addColorStop(0, 'rgba(255,255,255,0.06)');
  refl.addColorStop(1, 'rgba(255,255,255,0.01)');
  ctx.fillStyle = refl;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w * 0.62, 0);
  ctx.lineTo(w * 0.80, 0);
  ctx.lineTo(w * 0.42, h);
  ctx.lineTo(w * 0.24, h);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  ctx.fill();
  ctx.restore();

  // Ultra-subtle inner bezel border edge
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/** Crisp Joy-Con round button cap texture with white glyph or metallic-ringed Home icon */
export function createJoyConButtonTexture(
  glyph: 'X' | 'Y' | 'A' | 'B' | 'up' | 'down' | 'left' | 'right' | 'home',
  anisotropy: number
): THREE.CanvasTexture {
  const s = 128;
  const [c, ctx] = makeCanvas(s, s);

  if (glyph === 'home') {
    // Silver metallic outer ring around dark inner Home cap
    ctx.fillStyle = '#d4d6de';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.49, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#242228';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.37, 0, Math.PI * 2);
    ctx.fill();

    // Tiny white house silhouette
    ctx.fillStyle = '#f0eff4';
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.28);
    ctx.lineTo(s * 0.72, s * 0.48);
    ctx.lineTo(s * 0.66, s * 0.48);
    ctx.lineTo(s * 0.66, s * 0.7);
    ctx.lineTo(s * 0.34, s * 0.7);
    ctx.lineTo(s * 0.34, s * 0.48);
    ctx.lineTo(s * 0.28, s * 0.48);
    ctx.closePath();
    ctx.fill();
    // Little dark door cutout
    ctx.fillStyle = '#242228';
    ctx.fillRect(s * 0.45, s * 0.55, s * 0.1, s * 0.15);
  } else {
    // Matte obsidian circular cap
    ctx.fillStyle = '#232128';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.49, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#eceaf2';
    if (glyph === 'up' || glyph === 'down' || glyph === 'left' || glyph === 'right') {
      ctx.save();
      ctx.translate(s / 2, s / 2);
      const rot =
        glyph === 'up' ? 0 : glyph === 'right' ? Math.PI / 2 : glyph === 'down' ? Math.PI : -Math.PI / 2;
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(20, 14);
      ctx.lineTo(-20, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.font = '700 64px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, s / 2, s / 2 + 3);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

