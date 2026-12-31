import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import {
  PORTFOLIO_CONFIG,
  type BookItem,
  type DestinationAlbum,
  type GameCartridge,
  type ProjectItem,
  type SimsBuild,
} from '../data/portfolioData';
import type { InteractivePayload } from '../engine/roomScene';
import { drawTravelScene } from '../engine/textures';
import { studioAudio } from '../engine/audio';
import { PhaserGameModal } from './PhaserGameModal';

interface PortfolioModalProps {
  payload: InteractivePayload;
  onClose: () => void;
}

function TravelArtworkCanvas({
  dest,
  variant,
}: {
  dest: DestinationAlbum;
  variant: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const photo = dest.photos[variant] || dest.photos[0];

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawTravelScene(ctx, c.width, c.height, dest.artStyle, photo.palette, variant);
  }, [dest.artStyle, photo.palette, variant]);

  if (photo.url) {
    return (
      <img
        src={photo.url}
        alt={photo.caption}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={960}
      height={540}
      className="h-full w-full object-cover"
    />
  );
}

function JournalView() {
  const [entryIdx, setEntryIdx] = useState(0);
  const [turning, setTurning] = useState(false);
  const entries = PORTFOLIO_CONFIG.journalEntries;
  const active = entries[entryIdx];

  const switchEntry = (idx: number) => {
    if (idx === entryIdx || turning) return;
    studioAudio.playPageFlip();
    setTurning(true);
    setTimeout(() => {
      setEntryIdx(idx);
      setTurning(false);
    }, 180);
  };

  return (
    <div className="animate-pickup mx-auto flex max-w-3xl flex-col gap-3">
      {/* Compact Entry Index Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {entries.map((entry, idx) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => switchEntry(idx)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1 transition-colors ${
                entryIdx === idx
                  ? 'bg-[#e6a259] font-semibold text-[#1a120d]'
                  : 'bg-[#261c18] text-[#cbb6a0] hover:bg-[#342721]'
              }`}
            >
              {entry.date}
            </button>
          ))}
        </div>
        <span className="font-mono-data text-[11px] text-[#a9937e]">
          Entry {entryIdx + 1} / {entries.length}
        </span>
      </div>

      {/* Physical Stitched Notebook Sheet */}
      <div className="relative rounded-2xl border border-[#70533d]/50 bg-[#3a281d] p-2.5 shadow-[0_24px_54px_rgba(0,0,0,0.62)] sm:p-3">
        {/* Stacked paper edge peek on right */}
        <div className="pointer-events-none absolute bottom-3 right-1 top-3 w-2 rounded-r-md bg-gradient-to-r from-[#dfd3be] to-[#c4b197]" />

        <article
          className={`journal-lined-paper relative max-h-[62vh] overflow-y-auto rounded-lg py-6 pl-14 pr-6 text-[#261d17] shadow-inner transition-opacity duration-200 editorial-scroll sm:pl-16 sm:pr-10 ${
            turning ? 'opacity-40' : 'opacity-100'
          }`}
        >
          {/* Spiral/Ring Binding Holes */}
          <div className="pointer-events-none absolute bottom-5 left-3 top-5 flex flex-col justify-between">
            {Array.from({ length: 11 }).map((_, i) => (
              <span
                key={i}
                className="h-3.5 w-3.5 rounded-full border border-[#5a4232]/40 bg-[#2a1d15] shadow-inner"
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pb-1 text-xs text-[#735b49]">
            <span className="font-mono-data">{active.date}</span>
            <span>{active.mood}</span>
          </div>

          <h3 className="font-hand mt-1 text-[32px] font-bold leading-[1.08] text-[#2a1f18] sm:text-[38px]">
            {active.title}
          </h3>

          <p className="font-hand mt-3 inline-block rounded-sm bg-[#e6a259]/24 px-1.5 py-0.5 text-[21px] leading-[1.35] text-[#3a2a1f] sm:text-[23px]">
            “{active.excerpt}”
          </p>

          <div className="font-hand mt-5 whitespace-pre-line text-[22px] leading-[31px] text-[#2e231c] sm:text-[24px]">
            {active.body}
          </div>

          <div className="mt-7 flex items-center justify-between border-t border-[#4b382a]/15 pt-3 text-[11px] text-[#7c6451]">
            <span className="font-hand text-[20px]">— Dee</span>
            <span>
              Swap via <span className="font-mono-data">{PORTFOLIO_CONFIG.journalHtmlFile}</span>
            </span>
          </div>
        </article>
      </div>
    </div>
  );
}

function BookReaderView({ initialBook }: { initialBook: BookItem }) {
  const book = initialBook;
  const [spreadStart, setSpreadStart] = useState(0);
  const [flipping, setFlipping] = useState<'next' | 'prev' | null>(null);
  const [flipPageData, setFlipPageData] = useState<{
    heading: string;
    body: string;
    num: number;
  } | null>(null);

  const hasPrev = spreadStart >= 2;
  const hasNext = spreadStart + 2 < book.pages.length;

  const left = book.pages[spreadStart];
  const right = book.pages[spreadStart + 1];

  const turnNext = useCallback(() => {
    if (flipping || !hasNext) return;
    studioAudio.playPageFlip();
    setFlipPageData({
      heading: right ? right.heading : '',
      body: right ? right.body : '',
      num: spreadStart + 2,
    });
    setFlipping('next');
    window.setTimeout(() => {
      setSpreadStart((s) => Math.min(book.pages.length - 2, s + 2));
    }, 300);
    window.setTimeout(() => {
      setFlipping(null);
      setFlipPageData(null);
    }, 630);
  }, [flipping, hasNext, right, spreadStart, book.pages.length]);

  const turnPrev = useCallback(() => {
    if (flipping || !hasPrev) return;
    studioAudio.playPageFlip();
    setFlipPageData({
      heading: left.heading,
      body: left.body,
      num: spreadStart + 1,
    });
    setFlipping('prev');
    window.setTimeout(() => {
      setSpreadStart((s) => Math.max(0, s - 2));
    }, 300);
    window.setTimeout(() => {
      setFlipping(null);
      setFlipPageData(null);
    }, 630);
  }, [flipping, hasPrev, left, spreadStart]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        turnNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        turnPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turnNext, turnPrev]);

  return (
    <div
      className="animate-book-open flex w-full max-w-[920px] flex-col items-center gap-4 px-2"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Actual Physical Hardcover Book Floating Directly Over the Room */}
      <div
        className="relative w-full rounded-[10px] p-[10px] shadow-[0_36px_90px_rgba(0,0,0,0.82),0_10px_28px_rgba(0,0,0,0.55)] sm:p-[13px]"
        style={{
          background: `linear-gradient(145deg, ${book.spineColor} 0%, #1a120f 160%)`,
          boxShadow:
            '0 38px 90px rgba(0,0,0,0.84), inset 0 1px 0 rgba(255,245,225,0.16), inset 0 -3px 8px rgba(0,0,0,0.55)',
        }}
      >
        {/* Stacked cream page block ridges peeking out left & right */}
        <div
          className="pointer-events-none absolute bottom-[14px] left-[5px] top-[14px] hidden w-[8px] rounded-l-[2px] md:block"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to right, #cbb89d 0px, #efe4d2 1.5px, #b9a487 2.5px)',
          }}
        />
        <div
          className="pointer-events-none absolute bottom-[14px] right-[5px] top-[14px] hidden w-[8px] rounded-r-[2px] md:block"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to left, #cbb89d 0px, #efe4d2 1.5px, #b9a487 2.5px)',
          }}
        />

        {/* Subtle ribbon bookmark peeking under the center spine */}
        <div
          className="pointer-events-none absolute -bottom-6 left-1/2 hidden h-7 w-4 -translate-x-1/2 md:block"
          style={{
            backgroundColor: book.foilColor,
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
            opacity: 0.9,
          }}
        />

        {/* Two-Page Spread Perspective Surface */}
        <div className="book-perspective relative grid grid-cols-1 overflow-hidden rounded-[4px] md:grid-cols-2">
          {/* Left Page (clickable margin turns back) */}
          <button
            type="button"
            disabled={!hasPrev || Boolean(flipping)}
            onClick={turnPrev}
            aria-label={hasPrev ? 'Turn to previous pages' : undefined}
            className={`book-spread-left group relative flex min-h-[300px] flex-col justify-between p-6 text-left text-[#261c17] sm:min-h-[430px] sm:p-10 md:min-h-[455px] md:pr-11 ${
              hasPrev ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            <div className="w-full">
              <div className="flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-[#826854]">
                <span className="truncate pr-2">{book.author}</span>
                <span>{book.year}</span>
              </div>
              <div className="mt-2 h-px w-full bg-[#3a2a1f]/12" />
              <h4 className="mt-5 font-display text-xl font-semibold leading-snug text-[#1c130f] sm:text-[24px]">
                {left.heading}
              </h4>
              <p className="mt-4 whitespace-pre-line font-display text-[15px] font-normal leading-[1.76] text-[#2f231c] sm:text-[16px]">
                {left.body}
              </p>
            </div>

            <div className="mt-6 flex w-full items-center justify-between">
              <span
                className={`inline-flex items-center gap-1 text-[11px] text-[#7c624d] transition-opacity ${
                  hasPrev ? 'opacity-55 group-hover:opacity-100' : 'opacity-0'
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                prev
              </span>
              <span className="font-mono-data text-[11px] text-[#7c624d]">{spreadStart + 1}</span>
              <span className="w-10" />
            </div>
          </button>

          {/* Right Page (clickable margin turns forward) */}
          <button
            type="button"
            disabled={!hasNext || Boolean(flipping)}
            onClick={turnNext}
            aria-label={hasNext ? 'Turn to next pages' : undefined}
            className={`book-spread-right group relative flex min-h-[300px] flex-col justify-between border-t border-[#261c17]/12 p-6 text-left text-[#261c17] md:border-l md:border-t-0 sm:min-h-[430px] sm:p-10 md:min-h-[455px] md:pl-11 ${
              hasNext ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            {right ? (
              <>
                <div className="w-full">
                  <div className="flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-[#826854]">
                    <span className="truncate pr-2">{book.title}</span>
                    <span>{book.category}</span>
                  </div>
                  <div className="mt-2 h-px w-full bg-[#3a2a1f]/12" />
                  <h4 className="mt-5 font-display text-xl font-semibold leading-snug text-[#1c130f] sm:text-[24px]">
                    {right.heading}
                  </h4>
                  <p className="mt-4 whitespace-pre-line font-display text-[15px] font-normal leading-[1.76] text-[#2f231c] sm:text-[16px]">
                    {right.body}
                  </p>
                </div>

                <div className="mt-6 flex w-full items-center justify-between">
                  <span className="w-10" />
                  <span className="font-mono-data text-[11px] text-[#7c624d]">{spreadStart + 2}</span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] text-[#7c624d] transition-opacity ${
                      hasNext ? 'opacity-55 group-hover:opacity-100' : 'opacity-0'
                    }`}
                  >
                    next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center text-center text-[#7d6552]">
                <p className="font-display text-lg italic">End</p>
              </div>
            )}
          </button>

          {/* Realistic Recessed Center Binding Gutter */}
          <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-12 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#231811]/30 to-transparent md:block" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-px -translate-x-1/2 bg-[#2a1d15]/32 md:block" />

          {/* 3D Animated Turning Leaf */}
          {flipping === 'next' && flipPageData && (
            <div className="book-spread-right flip-next-anim pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 flex-col justify-between border-l border-[#261c17]/15 p-10 pl-11 text-[#261c17] md:flex">
              <div className="w-full">
                <div className="flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-[#826854]">
                  <span className="truncate pr-2">{book.title}</span>
                  <span>{book.category}</span>
                </div>
                <div className="mt-2 h-px w-full bg-[#3a2a1f]/12" />
                <h4 className="mt-5 font-display text-[24px] font-semibold leading-snug text-[#1c130f]">
                  {flipPageData.heading}
                </h4>
                <p className="mt-4 whitespace-pre-line font-display text-[16px] leading-[1.76] text-[#2f231c]">
                  {flipPageData.body}
                </p>
              </div>
              <div className="mt-6 text-center font-mono-data text-[11px] text-[#7c624d]">
                {flipPageData.num}
              </div>
            </div>
          )}

          {flipping === 'prev' && flipPageData && (
            <div className="book-spread-left flip-prev-anim pointer-events-none absolute inset-y-0 left-0 hidden w-1/2 flex-col justify-between border-r border-[#261c17]/15 p-10 pr-11 text-[#261c17] md:flex">
              <div className="w-full">
                <div className="flex items-center justify-between text-[10px] tracking-[0.14em] uppercase text-[#826854]">
                  <span className="truncate pr-2">{book.author}</span>
                  <span>{book.year}</span>
                </div>
                <div className="mt-2 h-px w-full bg-[#3a2a1f]/12" />
                <h4 className="mt-5 font-display text-[24px] font-semibold leading-snug text-[#1c130f]">
                  {flipPageData.heading}
                </h4>
                <p className="mt-4 whitespace-pre-line font-display text-[16px] leading-[1.76] text-[#2f231c]">
                  {flipPageData.body}
                </p>
              </div>
              <div className="mt-6 text-center font-mono-data text-[11px] text-[#7c624d]">
                {flipPageData.num}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tiny quiet hint below the floating book — no outer box or buttons */}
      <p className="mt-2 text-center text-[11px] tracking-wide text-[#e5d5c1]/70">
        Press Esc to exit · Click a page or use ← → to flip · {spreadStart + 1}–
        {Math.min(spreadStart + 2, book.pages.length)} of {book.pages.length}
      </p>
    </div>
  );
}

function SimsBuildArtCanvas({ build }: { build: SimsBuild }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;
    const [dark, mid, warm, light] = build.palette;

    // Dusk sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, dark);
    sky.addColorStop(0.55, mid);
    sky.addColorStop(0.84, warm);
    sky.addColorStop(1, dark);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Warm sunset sun disc
    const sun = ctx.createRadialGradient(w * 0.72, h * 0.44, 12, w * 0.72, h * 0.44, 120);
    sun.addColorStop(0, light);
    sun.addColorStop(0.45, `${warm}99`);
    sun.addColorStop(1, 'transparent');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // Ground horizon plane
    ctx.fillStyle = dark;
    ctx.fillRect(0, h * 0.76, w, h * 0.24);

    if (build.style === 'greenhouse') {
      // Brick writer's cottage + glowing Victorian glass conservatory
      ctx.fillStyle = '#332520';
      ctx.fillRect(72, 132, 156, 112);
      ctx.fillStyle = '#241915';
      ctx.beginPath();
      ctx.moveTo(58, 134);
      ctx.lineTo(150, 72);
      ctx.lineTo(242, 134);
      ctx.fill();
      // Glasshouse frame
      ctx.fillStyle = 'rgba(242,217,178,0.22)';
      ctx.fillRect(228, 146, 188, 98);
      ctx.beginPath();
      ctx.moveTo(224, 148);
      ctx.lineTo(322, 92);
      ctx.lineTo(420, 148);
      ctx.fill();
      ctx.strokeStyle = '#d4c3a7';
      ctx.lineWidth = 2.5;
      for (let x = 228; x <= 416; x += 31) {
        ctx.beginPath();
        ctx.moveTo(x, 146);
        ctx.lineTo(x, 244);
        ctx.stroke();
      }
      ctx.fillStyle = light;
      ctx.fillRect(108, 166, 36, 44);
      ctx.fillRect(166, 166, 36, 44);
      // Foliage silhouettes
      ctx.fillStyle = '#273a2c';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(250 + i * 32, 232 - (i % 2) * 14, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (build.style === 'loft') {
      // Tall industrial brick loft with arched steel dusk windows + string lights
      ctx.fillStyle = '#3b2421';
      ctx.fillRect(96, 56, 290, 188);
      ctx.fillStyle = '#241614';
      ctx.fillRect(88, 48, 306, 14);
      // Arched steel windows glowing amber
      [130, 220, 310].forEach((wx) => {
        ctx.fillStyle = light;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(wx, 108, 46, 86);
        ctx.beginPath();
        ctx.arc(wx + 23, 108, 23, Math.PI, 0);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#241614';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + 23, 85);
        ctx.lineTo(wx + 23, 194);
        ctx.moveTo(wx, 148);
        ctx.lineTo(wx + 46, 148);
        ctx.stroke();
      });
      // Rooftop string lights
      ctx.strokeStyle = 'rgba(247,210,158,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(92, 46);
      ctx.quadraticCurveTo(240, 74, 392, 46);
      ctx.stroke();
    } else if (build.style === 'coastal') {
      // Cliffside plaster terraces + arched pergola + reflecting pool
      ctx.fillStyle = '#2b3442';
      ctx.fillRect(0, 200, w, 120);
      ctx.fillStyle = '#e7dac6';
      ctx.fillRect(86, 134, 152, 84);
      ctx.fillRect(218, 108, 178, 110);
      // Reflecting pool
      ctx.fillStyle = warm;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(72, 224, 210, 20);
      ctx.globalAlpha = 1;
      // Arches & warm openings
      ctx.fillStyle = light;
      [112, 166, 252, 316].forEach((ax, i) => {
        const y = i < 2 ? 168 : 146;
        ctx.fillRect(ax, y, 28, 42);
      });
      // Cypress trees
      ctx.fillStyle = '#243129';
      [62, 412, 434].forEach((tx, idx) => {
        ctx.beginPath();
        ctx.ellipse(tx, 194 - idx * 8, 9, 44, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (build.style === 'modern') {
      // Low cantilevered mid-century desert home
      ctx.fillStyle = '#33241e';
      ctx.fillRect(72, 156, 336, 86);
      // Broad overhanging roofline
      ctx.fillStyle = '#1f1512';
      ctx.fillRect(42, 136, 404, 16);
      ctx.fillRect(160, 100, 240, 12);
      ctx.fillStyle = '#4c3227';
      ctx.fillRect(184, 112, 196, 44);
      // Floor-to-ceiling glowing glass
      ctx.fillStyle = light;
      ctx.globalAlpha = 0.88;
      ctx.fillRect(92, 168, 140, 62);
      ctx.fillRect(262, 168, 120, 62);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#241814';
      ctx.fillRect(138, 168, 4, 62);
      ctx.fillRect(186, 168, 4, 62);
      // Courtyard fire pit glow
      ctx.fillStyle = '#f2a45c';
      ctx.beginPath();
      ctx.arc(248, 250, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Cozy mossberry tea cottage with steep pitched roof & chimney
      ctx.fillStyle = '#e5d6be';
      ctx.fillRect(142, 142, 200, 102);
      ctx.fillStyle = '#52382c';
      ctx.beginPath();
      ctx.moveTo(118, 146);
      ctx.lineTo(242, 74);
      ctx.lineTo(366, 146);
      ctx.fill();
      ctx.fillRect(302, 72, 26, 44);
      // Warm glowing casement windows + door
      ctx.fillStyle = '#3b2820';
      ctx.fillRect(224, 184, 34, 60);
      ctx.fillStyle = light;
      ctx.fillRect(164, 170, 40, 36);
      ctx.fillRect(278, 170, 40, 36);
      // Garden bushes
      ctx.fillStyle = '#2c3d28';
      [112, 136, 350, 378].forEach((bx) => {
        ctx.beginPath();
        ctx.arc(bx, 232, 22, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }, [build]);

  return (
    <canvas
      ref={ref}
      width={480}
      height={275}
      className="h-full w-full rounded-md object-cover"
    />
  );
}

function SimsSheetContent({ build }: { build: SimsBuild }) {
  return (
    <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-12 sm:p-6">
      {/* Architectural Elevation Print */}
      <div className="relative aspect-[16/10] overflow-hidden rounded-[6px] border border-[#241b15]/15 bg-[#1a1512] shadow-sm sm:col-span-6 sm:aspect-auto sm:h-[296px]">
        <SimsBuildArtCanvas build={build} />
        <div className="absolute bottom-2.5 left-2.5 rounded-sm bg-[#140e0c]/78 px-2 py-0.5 font-mono-data text-[10px] text-[#f3ddc0]">
          Gallery ID: {build.galleryId}
        </div>
      </div>

      {/* Archival Spec Sheet Copy */}
      <div className="flex flex-col justify-between sm:col-span-6">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono-data text-[10px] uppercase tracking-wider text-[#785e49]">
            <span>{build.world}</span>
            <span aria-hidden="true">·</span>
            <span>{build.lotSize}</span>
            <span aria-hidden="true">·</span>
            <span>{build.value}</span>
          </div>

          <h3 className="mt-2 font-display text-2xl font-semibold leading-tight text-[#231912] sm:text-[26px]">
            {build.name}
          </h3>

          <p className="mt-3 text-[13.5px] leading-relaxed text-[#3f3026]">
            {build.story}
          </p>

          <ul className="mt-3.5 space-y-1.5 text-[12.5px] leading-snug text-[#4e3d31]">
            {build.notes.map((n) => (
              <li key={n} className="flex gap-2">
                <span className="text-[#b87138]">—</span>
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 border-t border-[#241b15]/12 pt-2.5 text-[11px] text-[#78604d]">
          {build.packs}
        </div>
      </div>
    </div>
  );
}

function SimsBuildsStackView({ builds }: { builds: SimsBuild[] }) {
  const [idx, setIdx] = useState(0);
  const [anim, setAnim] = useState<'to-back' | 'from-back' | null>(null);
  const [leavingIdx, setLeavingIdx] = useState<number | null>(null);

  const nextSheet = useCallback(() => {
    if (anim) return;
    studioAudio.playPageFlip();
    setLeavingIdx(idx);
    setAnim('to-back');
    setIdx((prev) => (prev + 1) % builds.length);
    window.setTimeout(() => {
      setAnim(null);
      setLeavingIdx(null);
    }, 560);
  }, [anim, idx, builds.length]);

  const prevSheet = useCallback(() => {
    if (anim) return;
    studioAudio.playPageFlip();
    setIdx((prev) => (prev - 1 + builds.length) % builds.length);
    setAnim('from-back');
    window.setTimeout(() => {
      setAnim(null);
    }, 520);
  }, [anim, builds.length]);

  // ArrowRight sends top paper to back; ArrowLeft pulls last paper back to top
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextSheet();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevSheet();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nextSheet, prevSheet]);

  // Render ordered stack layers back-to-front so sheets sit physically fanned in hand
  const stackOrder = [3, 2, 1, 0].map((depth) => ({
    depth,
    build: builds[(idx + depth) % builds.length],
  }));

  const leavingBuild = leavingIdx !== null ? builds[leavingIdx] : null;

  return (
    <div
      className="animate-pickup flex w-full max-w-[760px] flex-col items-center gap-6 px-2"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Fanned Stack of Archival Paper Sheets Floating Directly Over the Room */}
      <div className="relative h-[470px] w-full sm:h-[368px]">
        {stackOrder.map(({ depth, build }) => {
          const isTop = depth === 0;
          const rot = depth === 0 ? -0.4 : depth === 1 ? 2.6 : depth === 2 ? -3.1 : 4.6;
          const tx = depth === 0 ? 0 : depth === 1 ? 10 : depth === 2 ? -9 : 16;
          const ty = depth * 7;
          const scale = 1 - depth * 0.028;

          return (
            <div
              key={build.id}
              onClick={isTop ? nextSheet : undefined}
              role={isTop ? 'button' : undefined}
              tabIndex={isTop ? 0 : undefined}
              aria-label={isTop ? `Shuffle past ${build.name}` : undefined}
              className={`absolute inset-x-0 top-0 overflow-hidden rounded-[6px] border border-[#c9b599]/80 bg-[#f6efe2] text-[#241b15] transition-transform duration-500 ${
                isTop ? 'cursor-pointer' : ''
              } ${isTop && anim === 'from-back' ? 'anim-stack-from-back' : ''}`}
              style={{
                transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${scale})`,
                zIndex: 30 - depth * 5,
                boxShadow: isTop
                  ? '0 28px 65px rgba(0,0,0,0.68), 0 6px 18px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.6)'
                  : '0 18px 40px rgba(0,0,0,0.48)',
                opacity: depth === 3 ? 0.8 : 1,
                backgroundImage:
                  'linear-gradient(180deg, rgba(255,252,246,0.5) 0%, rgba(235,224,204,0.22) 100%)',
              }}
            >
              <SimsSheetContent build={build} />
            </div>
          );
        })}

        {/* Outgoing top paper physically sliding out and tucking behind the stack */}
        {anim === 'to-back' && leavingBuild && (
          <div
            className="anim-stack-to-back pointer-events-none absolute inset-x-0 top-0 overflow-hidden rounded-[6px] border border-[#c9b599]/80 bg-[#f6efe2] text-[#241b15]"
            style={{
              boxShadow:
                '0 32px 72px rgba(0,0,0,0.72), 0 8px 20px rgba(0,0,0,0.4)',
            }}
          >
            <SimsSheetContent build={leavingBuild} />
          </div>
        )}
      </div>

      {/* Single quiet footer hint — matches the floating book */}
      <p className="text-center text-[11px] tracking-wide text-[#e5d5c1]/70">
        Press ← → to shuffle papers · Esc to exit · {idx + 1} / {builds.length}
      </p>
    </div>
  );
}

function ProjectMiniCanvas({ simType }: { simType: ProjectItem['simType'] }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const w = c.width;
    const h = c.height;

    // Deep studio background
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#181416');
    bg.addColorStop(1, '#2b1e1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (simType === 'sims') {
      // Glowing miniature green diamond + live LCD mood bars
      ctx.fillStyle = '#6ec274';
      ctx.beginPath();
      ctx.moveTo(w / 2, 18);
      ctx.lineTo(w / 2 + 16, 44);
      ctx.lineTo(w / 2, 70);
      ctx.lineTo(w / 2 - 16, 44);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(w / 2, 18);
      ctx.lineTo(w / 2 + 16, 44);
      ctx.lineTo(w / 2, 44);
      ctx.closePath();
      ctx.fill();

      [0.86, 0.94, 0.68, 0.98].forEach((val, i) => {
        const y = 84 + i * 16;
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(22, y, w - 44, 7);
        ctx.fillStyle = val > 0.72 ? '#78b882' : '#e6a259';
        ctx.fillRect(22, y, (w - 44) * val, 7);
      });
    } else if (simType === 'cyberdeck') {
      // Mini dark terminal & hardware grid
      ctx.strokeStyle = 'rgba(232,164,92,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 18, w - 28, h - 36);
      ctx.fillStyle = '#111417';
      ctx.fillRect(16, 20, w - 32, h - 40);
      ctx.fillStyle = '#7ec896';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText('pi@deck:~$', 26, 44);
      ctx.fillStyle = '#d8cbb8';
      ctx.fillText('UPS 89%', 26, 66);
      ctx.fillText('DSI 800×480', 26, 86);
      ctx.fillStyle = '#e8b679';
      ctx.fillText('SERIAL OK', 26, 108);
      ctx.fillStyle = '#e8b679';
      ctx.fillRect(26, 120, 48, 5);
    } else if (simType === 'aibuddy') {
      // Audio voice waveform orb
      const glow = ctx.createRadialGradient(w / 2, h / 2 - 6, 4, w / 2, h / 2 - 6, 52);
      glow.addColorStop(0, 'rgba(246,184,108,0.65)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const bars = [14, 28, 44, 62, 48, 72, 46, 30, 52, 24, 16];
      bars.forEach((bh, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#f4c88c' : '#d98a5f';
        ctx.fillRect(20 + i * 10, h / 2 - bh / 2, 5, bh);
      });
    } else {
      // Concentric NFC RF coil ring
      [52, 40, 28, 16].forEach((r, i) => {
        ctx.strokeStyle = i === 1 ? '#f4c486' : 'rgba(232,164,92,0.45)';
        ctx.lineWidth = i === 1 ? 3.5 : 1.8;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.fillStyle = '#f4c486';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NFC', w / 2, h / 2 + 4);
    }
  }, [simType]);

  return (
    <canvas
      ref={ref}
      width={148}
      height={156}
      className="h-full w-full rounded-[4px] object-cover"
    />
  );
}

function LaptopFolderCarouselView({ projects }: { projects: ProjectItem[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const count = projects.length;

  const stepNext = useCallback(() => {
    studioAudio.playPageFlip();
    setActiveIdx((i) => (i + 1) % count);
  }, [count]);

  const stepPrev = useCallback(() => {
    studioAudio.playPageFlip();
    setActiveIdx((i) => (i - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stepNext, stepPrev]);

  const getRelativeOffset = (index: number) => {
    let diff = index - activeIdx;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  return (
    <div
      className="animate-pickup flex h-full w-full flex-col items-center justify-center gap-7"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Gliding Manila Folder & Clipped Project Card Carousel */}
      <div className="relative flex h-[500px] w-full max-w-[1160px] items-center justify-center overflow-visible sm:h-[540px]">
        {projects.map((project, idx) => {
          const offset = getRelativeOffset(idx);
          const isCenter = offset === 0;
          const isVisible = Math.abs(offset) <= 1;
          const refNo = String(idx + 1).padStart(3, '0');

          const translateX = offset === 0 ? '0%' : offset < 0 ? '-106%' : '106%';
          const scale = isCenter ? 1 : 0.78;
          const rotateDeg = offset === 0 ? -1.4 : offset < 0 ? -6.5 : 5.5;
          const zIndex = isCenter ? 30 : 12;

          const folderInner = (
            <div className="relative h-[438px] w-[336px] select-none sm:h-[472px] sm:w-[374px]">
              {/* Stacked archival divider tabs peeking out behind right edge */}
              <div
                className="pointer-events-none absolute -right-[18px] top-[14px] h-[404px] w-[96%] rounded-r-[10px] shadow-md sm:h-[434px]"
                style={{ backgroundColor: '#c9c4be', transform: 'rotate(2.2deg)' }}
              >
                <div className="absolute -right-[11px] top-[120px] h-[64px] w-[14px] rounded-r-[5px] bg-[#b5b0a8]" />
              </div>
              <div
                className="pointer-events-none absolute -right-[10px] top-[6px] h-[420px] w-[97%] rounded-r-[10px] shadow-md sm:h-[452px]"
                style={{ backgroundColor: '#ddd4cc', transform: 'rotate(1.1deg)' }}
              >
                <div className="absolute -right-[10px] top-[186px] h-[58px] w-[12px] rounded-r-[5px] bg-[#cbbab0]" />
              </div>

              {/* Front Kraft Manila Folder with Right Die-Cut Tab */}
              <div
                className="relative h-full w-full rounded-[9px] shadow-[0_34px_80px_rgba(0,0,0,0.72),0_10px_24px_rgba(0,0,0,0.45)]"
                style={{
                  background:
                    'linear-gradient(155deg, #e2d1b3 0%, #d4be9b 58%, #c1a882 100%)',
                }}
              >
                {/* Right folder tab */}
                <div
                  className="pointer-events-none absolute -right-[13px] top-[88px] h-[112px] w-[18px] rounded-r-[8px]"
                  style={{
                    background: 'linear-gradient(180deg, #dac7a6 0%, #c8b08a 100%)',
                    boxShadow: '4px 4px 10px rgba(0,0,0,0.22)',
                  }}
                />
                {/* Subtle upper paperclip accent */}
                <div
                  className="pointer-events-none absolute right-[58px] -top-[8px] h-[34px] w-[12px] rounded-full border-[2px] border-[#b79a8c]/75"
                  style={{ transform: 'rotate(5deg)' }}
                />

                {/* Bottom-Right Bold Folder Title Stamp (mirrors MINI PORTFOLIO aesthetic) */}
                <div className="absolute bottom-[36px] right-[26px] left-[26px] flex flex-col items-end text-right">
                  <h3
                    className="font-display text-[29px] font-bold uppercase leading-[0.94] tracking-tight text-[#3a2519] sm:text-[33px]"
                    style={{ transform: 'rotate(-2deg)' }}
                  >
                    {project.shortName}
                  </h3>
                  <div className="mt-1.5 h-[2px] w-[158px] bg-[#3a2519]/55" />
                </div>

                {/* Bottom-left reference footer */}
                <div className="absolute bottom-[16px] left-[22px] right-[22px] flex items-end justify-between text-[#4c3425]">
                  <div>
                    <div className="font-mono-data text-[10px] font-semibold tracking-wider">
                      REF. {refNo}
                    </div>
                    <div className="text-[10.5px] opacity-80">
                      {project.category} · {project.year}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold tracking-wide text-[#3a2519] opacity-80 transition-opacity group-hover:opacity-100">
                    Open link
                    <ExternalLink className="h-3 w-3" />
                  </span>
                </div>

                {/* Clipped White Archival ID / Project Card on Top-Left Face */}
                <div
                  className="absolute left-[16px] top-[24px] w-[262px] rounded-[7px] border border-[#2f231b]/18 bg-[#f4efe7] p-3.5 text-[#2c2119] shadow-[0_14px_26px_rgba(38,24,14,0.28),inset_0_0_0_2px_rgba(255,255,255,0.65)] sm:left-[20px] sm:w-[288px] sm:p-4"
                  style={{ transform: 'rotate(-3.6deg)' }}
                >
                  {/* Metallic Lobster-Clasp Lanyard Clip at Top Center-Left */}
                  <div className="pointer-events-none absolute -top-[28px] left-[70px] flex flex-col items-center">
                    <div className="h-[16px] w-[11px] rounded-full border-[2.5px] border-[#b7b1a9] bg-transparent shadow-sm" />
                    <div className="-mt-[3px] h-[16px] w-[8px] rounded-[3px] bg-gradient-to-b from-[#d8d3cc] to-[#7c766e] shadow-sm" />
                    <div className="-mt-[2px] h-[5px] w-[36px] rounded-[2px] bg-[#dcd6ce]/80 shadow-inner" />
                  </div>

                  {/* Subtle metallic pin accent on upper-left & folder right */}
                  <div className="pointer-events-none absolute -left-[7px] top-[14px] h-[14px] w-[14px] rotate-12 rounded-[2px] bg-gradient-to-br from-[#e7e2da] to-[#8f887f] shadow-md" />

                  <div className="flex items-center justify-between border-b border-[#3a2a1e]/18 pb-1.5">
                    <span className="font-display text-[15px] font-semibold tracking-tight text-[#251a12] sm:text-[17px]">
                      {project.shortName}
                    </span>
                    <span className="font-mono-data text-[9px] text-[#6d5440]">
                      NO. {refNo}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-12 gap-2.5">
                    <div className="col-span-7 flex flex-col justify-between space-y-1.5">
                      <div>
                        <div className="text-[8.5px] uppercase tracking-[0.12em] text-[#7c6450]">
                          Stack
                        </div>
                        <div className="font-hand text-[14px] leading-tight text-[#2b1f16]">
                          {project.stack}
                        </div>
                      </div>
                      <div>
                        <div className="text-[8.5px] uppercase tracking-[0.12em] text-[#7c6450]">
                          Brief
                        </div>
                        <p className="line-clamp-4 text-[10px] leading-[1.38] text-[#433326]">
                          {project.summary}
                        </p>
                      </div>
                    </div>

                    <div className="col-span-5 h-[108px] overflow-hidden rounded-[4px] border border-[#2c2119]/15 bg-[#1b1512] shadow-inner sm:h-[118px]">
                      <ProjectMiniCanvas simType={project.simType} />
                    </div>
                  </div>

                  {/* Crisp Barcode Strip */}
                  <div className="mt-2.5 border-t border-[#3a2a1e]/14 pt-2">
                    <div
                      className="h-[14px] w-full opacity-75"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(90deg, #2b1f17 0px, #2b1f17 1.5px, transparent 1.5px, transparent 4px, #2b1f17 4px, #2b1f17 7px, transparent 7px, transparent 9px, #2b1f17 9px, #2b1f17 10px, transparent 10px, transparent 13px)',
                      }}
                    />
                    <div className="mt-1 flex justify-between font-mono-data text-[8.5px] text-[#6d5440]">
                      <span>REF. {refNo}</span>
                      <span>{project.year}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );

          return (
            <div
              key={project.id}
              className="absolute transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `translateX(${translateX}) scale(${scale}) rotate(${rotateDeg}deg)`,
                opacity: isCenter ? 1 : isVisible ? 0.56 : 0,
                pointerEvents: isVisible ? 'auto' : 'none',
                zIndex,
              }}
            >
              {isCenter ? (
                <a
                  href={project.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block cursor-pointer transition-transform duration-300 hover:-translate-y-1.5"
                  aria-label={`Open ${project.name} in a new tab`}
                >
                  {folderInner}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => (offset < 0 ? stepPrev() : stepNext())}
                  className="block cursor-pointer text-left transition-opacity hover:opacity-85"
                  aria-label={`Preview ${project.name}`}
                >
                  {folderInner}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-center text-[11px] tracking-wide text-[#e5d5c1]/72">
        Press ← → to browse · Click folder to open project · Esc to exit · {activeIdx + 1} / {count}
      </p>
    </div>
  );
}

interface AlbumPhotoEntry {
  url: string;
  dest: DestinationAlbum;
  variant: number;
  caption: string;
  location: string;
  year: string;
  tiltDeg: number;
}

const ALBUM_PHOTOS: AlbumPhotoEntry[] = [
  // Spread 1 · Left Page (I)
  {
    url: 'https://upload.wikimedia.org/wikipedia/commons/9/9c/Palolem_Beach%2C_South_Goa.jpg',
    dest: PORTFOLIO_CONFIG.destinations[0],
    variant: 1,
    caption: 'Calm crescent cove & palms in South Goa',
    location: 'Palolem Beach, Goa',
    year: '2025',
    tiltDeg: -1.4,
  },
  {
    url: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Hoi_An_Ancient_Town%2C_Vietnam_%287090625471%29.jpg',
    dest: PORTFOLIO_CONFIG.destinations[2],
    variant: 0,
    caption: 'Warm ochre walls & silk lanterns at dusk',
    location: 'Hoi An, Vietnam',
    year: '2026',
    tiltDeg: 1.2,
  },
  // Spread 1 · Right Page (II)
  {
    url: 'https://images.unsplash.com/photo-1534531409543-069f6204c5b4?auto=format&fit=crop&w=1000&q=84',
    dest: PORTFOLIO_CONFIG.destinations[1],
    variant: 0,
    caption: 'Monsoon mist spilling across the basalt ridge',
    location: 'Western Ghats, Maharashtra',
    year: '2025',
    tiltDeg: 1.1,
  },
  {
    url: 'https://images.unsplash.com/photo-1649124917562-b6ed34219364?auto=format&fit=crop&w=1000&q=84',
    dest: PORTFOLIO_CONFIG.destinations[5],
    variant: 0,
    caption: 'Golden silhouette along the high tea ridge',
    location: 'Munnar Hills, Kerala',
    year: '2025',
    tiltDeg: -1.3,
  },
  // Spread 2 · Left Page (III)
  {
    url: 'https://upload.wikimedia.org/wikipedia/commons/c/ca/Ha_Long_Bay%2C_Vietnam.jpg',
    dest: PORTFOLIO_CONFIG.destinations[2],
    variant: 1,
    caption: 'Limestone karsts fading into emerald haze',
    location: 'Ha Long Bay, Vietnam',
    year: '2026',
    tiltDeg: 1.3,
  },
  {
    url: 'https://images.unsplash.com/photo-1659126574791-13313aa424bd?auto=format&fit=crop&w=1000&q=84',
    dest: PORTFOLIO_CONFIG.destinations[6],
    variant: 0,
    caption: 'Illuminated royal arches after evening rain',
    location: 'Mysore Palace, Karnataka',
    year: '2024',
    tiltDeg: -1.1,
  },
  // Spread 2 · Right Page (IV)
  {
    url: 'https://images.unsplash.com/photo-1683492838958-bcc64e43d19a?auto=format&fit=crop&w=1000&q=84',
    dest: PORTFOLIO_CONFIG.destinations[5],
    variant: 1,
    caption: 'Low sunset fog drifting over the valleys',
    location: 'Wayanad, Kerala',
    year: '2025',
    tiltDeg: -1.2,
  },
  {
    url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=84',
    dest: PORTFOLIO_CONFIG.destinations[0],
    variant: 0,
    caption: 'Last amber waves before the sky turned violet',
    location: 'Arabian Sea Coast',
    year: '2025',
    tiltDeg: 1.0,
  },
];

function AlbumPrint({ entry }: { entry: AlbumPhotoEntry }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className="flex flex-col items-center"
      style={{ transform: `rotate(${entry.tiltDeg}deg)` }}
    >
      {/* Thick matte ivory photographic print frame with archival corner mounts */}
      <div className="relative w-full bg-[#faf6ee] p-[8px] shadow-[0_10px_22px_rgba(40,26,16,0.28),0_2px_6px_rgba(40,26,16,0.18)] sm:p-[10px]">
        {/* Four delicate triangular dark-bronze photo-mounting corner tabs */}
        <span
          className="pointer-events-none absolute -left-[2px] -top-[2px] z-10 h-[18px] w-[18px] bg-[#362820]/85 shadow-sm"
          style={{ clipPath: 'polygon(0 0, 100% 0, 0 100%)' }}
        />
        <span
          className="pointer-events-none absolute -right-[2px] -top-[2px] z-10 h-[18px] w-[18px] bg-[#362820]/85 shadow-sm"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}
        />
        <span
          className="pointer-events-none absolute -bottom-[2px] -left-[2px] z-10 h-[18px] w-[18px] bg-[#362820]/85 shadow-sm"
          style={{ clipPath: 'polygon(0 0, 0 100%, 100% 100%)' }}
        />
        <span
          className="pointer-events-none absolute -bottom-[2px] -right-[2px] z-10 h-[18px] w-[18px] bg-[#362820]/85 shadow-sm"
          style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
        />

        {/* Real high-resolution photograph with subtle cohesive film grading */}
        <div className="relative h-[146px] w-full overflow-hidden bg-[#1e1714] sm:h-[176px] md:h-[188px]">
          {!imgFailed ? (
            <img
              src={entry.url}
              alt={entry.caption}
              loading="eager"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover sepia-[0.06] contrast-[1.03] saturate-[0.95] transition-transform duration-500 group-hover:scale-[1.02]"
            />
          ) : (
            <TravelArtworkCanvas dest={entry.dest} variant={entry.variant} />
          )}
          {/* Whisper-soft satin print vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              boxShadow: 'inset 0 0 22px rgba(20,12,8,0.18)',
              background:
                'linear-gradient(145deg, rgba(255,246,232,0.06) 0%, transparent 45%, rgba(28,18,12,0.08) 100%)',
            }}
          />
        </div>
      </div>

      {/* Handwritten fountain-pen sepia caption right on the cotton album page */}
      <div className="mt-2 flex w-full items-baseline justify-between gap-2 px-1 text-left">
        <span className="truncate font-hand text-[19px] leading-none text-[#463426] sm:text-[21px]">
          {entry.caption}
        </span>
        <span className="shrink-0 font-mono-data text-[9.5px] tracking-wide text-[#7c6550]">
          {entry.location.split(',')[0]} · {entry.year}
        </span>
      </div>
    </div>
  );
}

function AlbumCottonPage({
  photos,
  side,
  pageNum,
  onClick,
  disabled,
}: {
  photos: AlbumPhotoEntry[];
  side: 'left' | 'right';
  pageNum: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={
        !disabled
          ? side === 'left'
            ? 'Turn to previous album spread'
            : 'Turn to next album spread'
          : undefined
      }
      className={`group relative flex flex-col justify-between gap-6 py-6 sm:gap-7 sm:py-8 ${
        side === 'left' ? 'pl-6 pr-8 sm:pl-9 sm:pr-11' : 'pl-8 pr-6 sm:pl-11 sm:pr-9'
      } ${!disabled ? 'cursor-pointer' : 'cursor-default'}`}
      style={{
        background:
          side === 'left'
            ? 'linear-gradient(90deg, #eae0cd 0%, #f1e8d8 78%, #d6c5ad 100%)'
            : 'linear-gradient(270deg, #eae0cd 0%, #f1e8d8 78%, #d6c5ad 100%)',
        backgroundImage:
          side === 'left'
            ? 'radial-gradient(ellipse at 22% 18%, rgba(255,250,240,0.45), transparent 60%), linear-gradient(90deg, #e7dcc7 0%, #f1e8d8 78%, #cbb89d 100%)'
            : 'radial-gradient(ellipse at 78% 18%, rgba(255,250,240,0.45), transparent 60%), linear-gradient(270deg, #e7dcc7 0%, #f1e8d8 78%, #cbb89d 100%)',
      }}
    >
      {/* Subtle thin cotton texture framing rule */}
      <div className="pointer-events-none absolute inset-3.5 rounded-[2px] border border-[#7d654d]/12" />

      {/* 2 generously spaced hand-mounted photographic prints */}
      <div className="relative flex w-full flex-col gap-6 sm:gap-7">
        {photos.map((entry) => (
          <AlbumPrint key={entry.url} entry={entry} />
        ))}
      </div>

      {/* Subtle Roman numeral folio & quiet turn hint */}
      <div
        className={`relative mt-1 flex w-full items-center ${
          side === 'left' ? 'justify-between' : 'justify-between flex-row-reverse'
        } text-[11px] text-[#7c6550]`}
      >
        <span className="font-display italic tracking-widest opacity-75">{pageNum}</span>
        {!disabled && (
          <span className="inline-flex items-center gap-0.5 text-[10.5px] opacity-45 transition-opacity group-hover:opacity-95">
            {side === 'left' ? (
              <>
                <ChevronLeft className="h-3.5 w-3.5" />
                prev
              </>
            ) : (
              <>
                next
                <ChevronRight className="h-3.5 w-3.5" />
              </>
            )}
          </span>
        )}
      </div>
    </button>
  );
}

function TravelAlbumView() {
  const [spreadIdx, setSpreadIdx] = useState(0); // 0 = photos 1–4, 1 = photos 5–8
  const [flipping, setFlipping] = useState<'next' | 'prev' | null>(null);
  const [flipPhotos, setFlipPhotos] = useState<AlbumPhotoEntry[] | null>(null);
  const maxSpread = 1;

  const leftPhotos = ALBUM_PHOTOS.slice(spreadIdx * 4, spreadIdx * 4 + 2);
  const rightPhotos = ALBUM_PHOTOS.slice(spreadIdx * 4 + 2, spreadIdx * 4 + 4);
  const leftNum = spreadIdx === 0 ? 'I' : 'III';
  const rightNum = spreadIdx === 0 ? 'II' : 'IV';

  const flipNext = useCallback(() => {
    if (flipping || spreadIdx >= maxSpread) return;
    studioAudio.playPageFlip();
    setFlipPhotos(rightPhotos);
    setFlipping('next');
    window.setTimeout(() => setSpreadIdx((s) => Math.min(maxSpread, s + 1)), 300);
    window.setTimeout(() => {
      setFlipping(null);
      setFlipPhotos(null);
    }, 630);
  }, [flipping, spreadIdx, rightPhotos]);

  const flipPrev = useCallback(() => {
    if (flipping || spreadIdx <= 0) return;
    studioAudio.playPageFlip();
    setFlipPhotos(leftPhotos);
    setFlipping('prev');
    window.setTimeout(() => setSpreadIdx((s) => Math.max(0, s - 1)), 300);
    window.setTimeout(() => {
      setFlipping(null);
      setFlipPhotos(null);
    }, 630);
  }, [flipping, spreadIdx, leftPhotos]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        flipNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        flipPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flipNext, flipPrev]);

  return (
    <div
      className="animate-book-open flex w-full max-w-[960px] flex-col items-center gap-4 px-2"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Cloth-Bound Vintage Heirloom Photo Album Floating Directly Over Blurred Room */}
      <div
        className="relative w-full rounded-[10px] p-[11px] sm:p-[14px]"
        style={{
          background: 'linear-gradient(155deg, #4b3127 0%, #2c1b15 62%, #1d110d 100%)',
          boxShadow:
            '0 42px 96px rgba(0,0,0,0.86), 0 12px 30px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,236,210,0.16), inset 0 -3px 10px rgba(0,0,0,0.62)',
        }}
      >
        {/* Subtle brass corner protectors on outer leatherette cover */}
        <span className="pointer-events-none absolute left-0 top-0 h-6 w-6 rounded-tl-[10px] border-l-2 border-t-2 border-[#c8a165]/45" />
        <span className="pointer-events-none absolute right-0 top-0 h-6 w-6 rounded-tr-[10px] border-r-2 border-t-2 border-[#c8a165]/45" />
        <span className="pointer-events-none absolute bottom-0 left-0 h-6 w-6 rounded-bl-[10px] border-b-2 border-l-2 border-[#c8a165]/45" />
        <span className="pointer-events-none absolute bottom-0 right-0 h-6 w-6 rounded-br-[10px] border-b-2 border-r-2 border-[#c8a165]/45" />

        {/* Layered thick cotton album page blocks visible at outer edges */}
        <div
          className="pointer-events-none absolute bottom-[16px] left-[5px] top-[16px] hidden w-[9px] rounded-l-[2px] md:block"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to right, #cbb89d 0px, #efe5d5 1.8px, #b8a388 3px)',
          }}
        />
        <div
          className="pointer-events-none absolute bottom-[16px] right-[5px] top-[16px] hidden w-[9px] rounded-r-[2px] md:block"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to left, #cbb89d 0px, #efe5d5 1.8px, #b8a388 3px)',
          }}
        />

        {/* Subtle woven silk ribbon marker dangling beneath spine */}
        <div
          className="pointer-events-none absolute -bottom-6 left-1/2 hidden h-7 w-3.5 -translate-x-1/2 md:block"
          style={{
            background: 'linear-gradient(90deg, #6e332c, #8c443a, #5c2721)',
            clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
          }}
        />

        <div className="book-perspective relative grid grid-cols-1 overflow-hidden rounded-[4px] md:grid-cols-2">
          <AlbumCottonPage
            photos={leftPhotos}
            side="left"
            pageNum={leftNum}
            disabled={spreadIdx === 0 || Boolean(flipping)}
            onClick={flipPrev}
          />

          <AlbumCottonPage
            photos={rightPhotos}
            side="right"
            pageNum={rightNum}
            disabled={spreadIdx >= maxSpread || Boolean(flipping)}
            onClick={flipNext}
          />

          {/* Soft authentic bookbinding center gutter shadow */}
          <div
            className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[34px] -translate-x-1/2 md:block"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(44,28,18,0.16) 38%, rgba(28,16,10,0.38) 50%, rgba(44,28,18,0.16) 62%, transparent 100%)',
            }}
          />

          {/* 3D Turning Cotton Cardstock Page Overlay */}
          {flipping === 'next' && flipPhotos && (
            <div className="flip-next-anim pointer-events-none absolute inset-y-0 right-0 z-20 hidden w-1/2 md:block">
              <AlbumCottonPage photos={flipPhotos} side="right" pageNum={rightNum} disabled />
            </div>
          )}
          {flipping === 'prev' && flipPhotos && (
            <div className="flip-prev-anim pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-1/2 md:block">
              <AlbumCottonPage photos={flipPhotos} side="left" pageNum={leftNum} disabled />
            </div>
          )}
        </div>
      </div>

      {/* Tiny quiet hint below the bare photo album */}
      <p className="text-center text-[11px] tracking-wide text-[#e5d5c1]/72">
        Click page or press ← → to flip · Esc to exit · Spread {spreadIdx + 1} / {maxSpread + 1}
      </p>
    </div>
  );
}

function TvFilmView({ videoId, title }: { videoId: string; title: string }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[#cbb6a0]">{PORTFOLIO_CONFIG.tvIntroSubtitle}</p>
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#f2d0a4]/20 bg-black">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube.com/embed/${videoId}?rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#a9937e]">
        <span>
          Update <span className="font-mono-data text-[#e5be90]">PORTFOLIO_CONFIG.tvYoutubeVideoId</span> to play your own film.
        </span>
        <a
          href={`https://www.youtube.com/watch?v=${videoId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[#f0be82] hover:underline"
        >
          Open on YouTube
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}

export function PortfolioModal({ payload, onClose }: PortfolioModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const titleMap: Record<InteractivePayload['type'], string> = {
    journal: 'Personal Journal',
    book: (payload.data as BookItem)?.title || 'Reading Shelf',
    laptop: 'Hardware & Edge AI Projects',
    r36s: 'GBA Console',
    destination: (payload.data as DestinationAlbum)?.name || 'Travel Archive',
    sims: 'Sims 4 Builds',
    tv: (payload.data as { title?: string })?.title || 'Studio Introduction',
    window: 'Evening Horizon',
  };

  // Books render as a bare physical open book floating directly over the room — no outer modal div or header
  if (payload.type === 'book' && payload.data) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0908]/78 p-3 sm:p-6"
        onClick={onClose}
      >
        <BookReaderView initialBook={payload.data as BookItem} />
      </div>
    );
  }

  // Sims 4 builds render as a bare physical stack of paper sheets floating directly over the room
  if (payload.type === 'sims') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0908]/78 p-3 sm:p-6"
        onClick={onClose}
      >
        <SimsBuildsStackView
          builds={(payload.data as SimsBuild[]) || PORTFOLIO_CONFIG.simsBuilds}
        />
      </div>
    );
  }

  // GBA cartridge shelf floats completely unconfined over a softly blurred backdrop
  if (payload.type === 'r36s') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#120d0b]/74 p-3 backdrop-blur-xl sm:p-6"
        onClick={onClose}
      >
        <PhaserGameModal games={(payload.data as GameCartridge[]) || PORTFOLIO_CONFIG.games} />
      </div>
    );
  }

  // Laptop projects float as bare manila folders + clipped ID cards over softly blurred room
  if (payload.type === 'laptop') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#120d0b]/74 p-3 backdrop-blur-xl sm:p-6"
        onClick={onClose}
      >
        <LaptopFolderCarouselView
          projects={(payload.data as ProjectItem[]) || PORTFOLIO_CONFIG.projects}
        />
      </div>
    );
  }

  // World Map photoframe opens a bare physical 3-ring binder photo album over softly blurred room
  if (payload.type === 'destination') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#100b09]/76 p-3 backdrop-blur-xl sm:p-6"
        onClick={onClose}
      >
        <TravelAlbumView />
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0908]/84 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="editorial-scroll flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#f2d0a4]/22 bg-[#1a1412] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5 sm:px-6">
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-semibold text-[#f7ead9] sm:text-2xl">
              {titleMap[payload.type]}
            </h2>
            {payload.sublabel && (
              <p className="mt-0.5 text-xs text-[#b8a28c]">{payload.sublabel}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#f2d0a4]/20 bg-[#261c18] px-3 py-1.5 text-xs font-medium text-[#f2e2cf] hover:border-[#e6a259]/60"
          >
            <X className="h-3.5 w-3.5" />
            Close
          </button>
        </div>

        <div className="editorial-scroll flex-1 overflow-y-auto p-4 sm:p-5">
          {payload.type === 'journal' && <JournalView />}
          {payload.type === 'book' && payload.data && (
            <BookReaderView initialBook={payload.data as BookItem} />
          )}
          {payload.type === 'tv' && (
            <TvFilmView
              videoId={(payload.data as { videoId?: string })?.videoId || PORTFOLIO_CONFIG.tvYoutubeVideoId}
              title={(payload.data as { title?: string })?.title || PORTFOLIO_CONFIG.tvIntroTitle}
            />
          )}
        </div>
      </div>
    </div>
  );
}
