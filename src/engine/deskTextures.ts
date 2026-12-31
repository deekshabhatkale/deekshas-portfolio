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

/** Digital warm-amber LED desk clock face */
export function createClockTexture(timeStr: string, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 112);
  ctx.fillStyle = '#120e0d';
  ctx.fillRect(0, 0, 256, 112);

  // Subtle inner glass reflection
  const sheen = ctx.createLinearGradient(0, 0, 256, 112);
  sheen.addColorStop(0, 'rgba(255,220,180,0.08)');
  sheen.addColorStop(0.5, 'rgba(0,0,0,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 112);

  ctx.fillStyle = '#f5b873';
  ctx.shadowColor = '#e88b3d';
  ctx.shadowBlur = 12;
  ctx.font = '500 58px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(timeStr, 128, 60);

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
