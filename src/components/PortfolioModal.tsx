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

function LaptopProjectsView({ projects }: { projects: ProjectItem[] }) {
  const [active, setActive] = useState<ProjectItem>(projects[0]);
  const [needs, setNeeds] = useState({ Energy: 82, Focus: 91, Social: 64, Creativity: 96 });
  const [ringTapped, setRingTapped] = useState(false);

  return (
    <div className="overflow-hidden rounded-xl border border-[#f2d0a4]/20 bg-[#141114]">
      {/* Desktop workspace grid */}
      <div className="grid min-h-[420px] grid-cols-1 lg:grid-cols-12">
        {/* Sidebar App List */}
        <div className="border-b border-white/10 bg-[#1a1518] p-4 lg:col-span-4 lg:border-b-0 lg:border-r">
          <div className="mb-3 text-xs font-medium text-[#bba590]">Builds & Prototypes</div>
          <div className="space-y-2">
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  studioAudio.playInteract();
                  setActive(p);
                  setRingTapped(false);
                }}
                className={`w-full rounded-lg border px-3.5 py-3 text-left transition-colors ${
                  active.id === p.id
                    ? 'border-[#e8a45c]/55 bg-[#2d211b] text-[#f7ead9]'
                    : 'border-transparent bg-transparent text-[#c2ac96] hover:bg-white/5'
                }`}
              >
                <div className="font-medium text-sm">{p.shortName}</div>
                <div className="mt-0.5 text-[11px] text-[#a68f7b]">
                  {p.category} · <span className="font-mono-data">{p.year}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Active Window Pane */}
        <div className="flex flex-col justify-between p-6 lg:col-span-8">
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#cfa477]">
                <span>{active.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-data">{active.year}</span>
                <span aria-hidden="true">·</span>
                <span>{active.stack}</span>
              </div>
              <h3 className="mt-2 font-display text-2xl font-semibold text-[#f7ead9]">
                {active.name}
              </h3>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#cbb6a0]">
                {active.summary}
              </p>
            </div>

            {/* Interactive Simulation Panel */}
            <div className="rounded-lg border border-[#f2d0a4]/16 bg-[#1e1717] p-4">
              {active.simType === 'sims' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#eed7bb]">Live LCD Hairclip Needs Preview</span>
                    <button
                      type="button"
                      onClick={() =>
                        setNeeds({ Energy: 98, Focus: 95, Social: 84, Creativity: 100 })
                      }
                      className="rounded-md bg-[#3c2d1f] px-3 py-1 text-xs font-medium text-[#f5ce9b] hover:bg-[#523d29]"
                    >
                      Refill Needs
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {Object.entries(needs).map(([k, v]) => (
                      <div key={k} className="space-y-1.5">
                        <div className="flex justify-between text-[#d7c4af]">
                          <span>{k}</span>
                          <span className="font-mono-data">{v}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${v}%`,
                              backgroundColor: v > 70 ? '#78a87e' : '#e6a259',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {active.simType === 'cyberdeck' && (
                <div className="font-mono-data space-y-1 text-xs leading-relaxed text-[#a9d1a9]">
                  <div>pi@dusk-deck:~$ neofetch --compact</div>
                  <div className="text-[#d7cbb8]">Display: 4.3" DSI Touch (800×480)</div>
                  <div className="text-[#d7cbb8]">Battery: Dual 18650 UPS · 89% (4h 12m remaining)</div>
                  <div className="text-[#e8b679]">Status: Ready for field serial debugging</div>
                </div>
              )}

              {active.simType === 'aibuddy' && (
                <div className="space-y-2.5 text-xs">
                  <div className="font-medium text-[#eed7bb]">Whisper → Note Cleanup → MongoDB Sync</div>
                  <div className="rounded bg-[#141010] p-2.5 text-[#c9b39d]">
                    Spoken: “check esp32 deep sleep current tomorrow and finish the autumn essay draft”
                  </div>
                  <div className="rounded bg-[#1c261d] p-2.5 text-[#c7dec8]">
                    Synced Note: 1. Measure ESP32 deep-sleep draw. 2. Finish autumn essay draft.
                  </div>
                </div>
              )}

              {active.simType === 'nfcring' && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-medium text-[#eed7bb]">NTAG215 Smart Ring Tap Demo</div>
                    <div className="mt-1 text-[#b8a28d]">
                      {ringTapped
                        ? 'NFC handshake complete — opening digital profile & vCard.'
                        : 'Tap preview to simulate an instant conference phone scan.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      studioAudio.playInteract();
                      setRingTapped(true);
                    }}
                    className="rounded-md bg-[#3c2d1f] px-3.5 py-2 font-medium text-[#f5ce9b] hover:bg-[#523d29]"
                  >
                    {ringTapped ? 'Connected' : 'Simulate Tap'}
                  </button>
                </div>
              )}
            </div>

            <ul className="space-y-1.5 text-xs leading-relaxed text-[#bea993]">
              {active.highlights.map((h) => (
                <li key={h} className="flex gap-2">
                  <span className="text-[#e6a259]">—</span>
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
            <span className="font-mono-data text-[#9f8a75]">Build archive</span>
            <a
              href={active.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#e6a259] px-4 py-2 font-semibold text-[#1b120d] hover:bg-[#f0b471]"
            >
              Open Demo
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Centered dark taskbar strip */}
      <div className="flex items-center justify-between border-t border-white/10 bg-[#120e10] px-5 py-2 text-[11px] text-[#9e8975]">
        <span>Dee’s Corner Desk</span>
        <span className="font-mono-data">4 Hardware Projects</span>
        <span>Cozy Dusk Profile</span>
      </div>
    </div>
  );
}

function TravelGalleryView({ initialDest }: { initialDest: DestinationAlbum }) {
  const [dest, setDest] = useState<DestinationAlbum>(initialDest);
  const [photoIdx, setPhotoIdx] = useState(0);
  const photo = dest.photos[photoIdx];

  return (
    <div className="space-y-5">
      {/* Horizontal Destination Switcher */}
      <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3">
        {PORTFOLIO_CONFIG.destinations.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => {
              studioAudio.playPageFlip();
              setDest(d);
              setPhotoIdx(0);
            }}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs transition-colors ${
              d.id === dest.id
                ? 'bg-[#e6a259] font-semibold text-[#1a120d]'
                : 'bg-[#231a16] text-[#cbb6a0] hover:bg-[#32251f]'
            }`}
          >
            {d.shortName}
          </button>
        ))}
      </div>

      {/* Main Lightbox Frame */}
      <div className="overflow-hidden rounded-xl border border-[#f2d0a4]/20 bg-[#140f0e]">
        <div className="relative aspect-[16/9] w-full bg-[#120d0b]">
          <TravelArtworkCanvas dest={dest} variant={photoIdx} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#120d0b]/90 via-[#120d0b]/35 to-transparent p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs text-[#e8c69b]">
                  {photo.location} · <span className="font-mono-data">{dest.year}</span>
                </div>
                <p className="mt-1 font-display text-lg text-[#f8ecde] sm:text-xl">
                  {photo.caption}
                </p>
              </div>
              <div className="font-mono-data text-[11px] text-[#cbb59f]">
                {photo.exif}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5 text-xs">
          <div className="text-[#c1ab95]">{dest.subtitle}</div>
          <div className="flex items-center gap-2">
            <span className="font-mono-data text-[#a9927b]">
              {photoIdx + 1} / {dest.photos.length}
            </span>
            <button
              type="button"
              onClick={() =>
                setPhotoIdx((p) => (p - 1 + dest.photos.length) % dest.photos.length)
              }
              className="rounded-md border border-[#f2d0a4]/20 bg-[#241b17] p-1.5 text-[#f2e2cf] hover:border-[#e6a259]/60"
              aria-label="Previous photo"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPhotoIdx((p) => (p + 1) % dest.photos.length)}
              className="rounded-md border border-[#f2d0a4]/20 bg-[#241b17] p-1.5 text-[#f2e2cf] hover:border-[#e6a259]/60"
              aria-label="Next photo"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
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
          {payload.type === 'laptop' && (
            <LaptopProjectsView projects={(payload.data as ProjectItem[]) || PORTFOLIO_CONFIG.projects} />
          )}
          {payload.type === 'destination' && payload.data && (
            <TravelGalleryView initialDest={payload.data as DestinationAlbum} />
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
