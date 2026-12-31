import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Volume2, VolumeX } from 'lucide-react';
import { studioAudio } from './engine/audio';
import {
  createDeskScene,
  DESK_PRESETS,
  type DeskFocusId,
  type DeskSceneController,
} from './engine/deskScene';
import type { InteractivePayload } from './engine/roomScene';
import { PortfolioModal } from './components/PortfolioModal';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<DeskSceneController | null>(null);

  const [hovered, setHovered] = useState<InteractivePayload | null>(null);
  const [activeModal, setActiveModal] = useState<InteractivePayload | null>(null);
  const [activeFocus, setActiveFocus] = useState<DeskFocusId>('overview');
  const [hudExpanded, setHudExpanded] = useState<boolean>(true);
  const [soundOn, setSoundOn] = useState<boolean>(false);
  const [sceneReady, setSceneReady] = useState<boolean>(false);

  const handleSelect = useCallback((payload: InteractivePayload) => {
    studioAudio.playInteract();
    setActiveModal(payload);
    controllerRef.current?.setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setActiveModal((prev) => {
      if (prev?.type === 'book') {
        controllerRef.current?.retractBook();
      }
      return null;
    });
    controllerRef.current?.setModalOpen(false);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const controller = createDeskScene(mount, {
      onSelect: handleSelect,
      onHover: (item) => setHovered(item),
      onReady: () => setSceneReady(true),
    });

    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
      studioAudio.dispose();
    };
  }, [handleSelect]);

  // Keyboard shortcuts: H hides/shows bottom bar, Esc returns from zoom to Full Desk
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeModal) return;
      if (e.code === 'KeyH') setHudExpanded((v) => !v);
      if (e.code === 'Escape') {
        if (controllerRef.current?.retractBook()) return;
        if (activeFocus !== 'overview') {
          setActiveFocus('overview');
          controllerRef.current?.focusPreset('overview');
        }
      }
      if (e.code === 'Enter' && hovered) {
        controllerRef.current?.triggerActive();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal, activeFocus, hovered]);

  const handleFocus = useCallback((id: DeskFocusId) => {
    studioAudio.playInteract();
    setActiveFocus(id);
    controllerRef.current?.focusPreset(id);
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = studioAudio.toggleAmbience();
    setSoundOn(next);
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#120d0b] select-none">
      {/* Full-Viewport Single-Frame Interactive Sunset Desk */}
      <div ref={canvasMountRef} className="h-full w-full" />

      {/* Quiet Initial Backdrop Before First Frame */}
      {!sceneReady && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-[#140e0c]">
          <div className="font-display text-lg text-[#e7cfb4]">Setting the desk…</div>
        </div>
      )}

      {/* Minimal Top-Left Title */}
      <header className="pointer-events-none fixed left-6 top-5 z-20 flex flex-col gap-0.5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#f7e9d8] drop-shadow-sm">
          Dee’s Corner
        </h1>
        <p className="text-xs text-[#dfd0be]/80">
          Hover and click any object to open
        </p>
      </header>

      {/* Subtle Floating Hover Tooltip */}
      {hovered && !activeModal && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-20 -translate-x-1/2">
          <div className="flex items-center gap-3 rounded-xl border border-[#e8a45c]/55 bg-[#17110f]/94 px-4 py-2.5 shadow-xl">
            <div>
              <div className="font-display text-sm font-semibold text-[#f8ebdc]">
                {hovered.label}
              </div>
              {hovered.sublabel && (
                <div className="text-[11px] text-[#ccb59d]">{hovered.sublabel}</div>
              )}
            </div>
            <span className="border-l border-white/15 pl-3 font-mono-data text-[11px] text-[#f2bd7c]">
              Click
            </span>
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Focus & Atmosphere Dock */}
      {!activeModal && (
        <div className="fixed bottom-4 left-1/2 z-20 flex w-fit max-w-[94vw] -translate-x-1/2 flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => setHudExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#f2d0a4]/20 bg-[#17110f]/92 px-3 py-1 text-[11px] font-medium text-[#d9c3ac] hover:border-[#e8a45c]/50"
          >
            {hudExpanded ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Hide bar
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Desk view
              </>
            )}
          </button>

          {hudExpanded && (
            <nav className="flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#f2d0a4]/20 bg-[#17110f]/94 px-2 py-1.5 shadow-2xl sm:flex-nowrap">
              {DESK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleFocus(preset.id)}
                  className={`whitespace-nowrap shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeFocus === preset.id
                      ? 'bg-[#e6a259] text-[#1a120d]'
                      : 'text-[#d9c4ad] hover:bg-white/8 hover:text-[#f8ebdc]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}

              <div className="mx-1 hidden h-5 w-px bg-white/12 sm:block" />

              {/* Toggle Lo-fi Rain Music */}
              <button
                type="button"
                onClick={handleToggleSound}
                className={`inline-flex shrink-0 items-center justify-center rounded-xl p-1.5 transition-colors ${
                  soundOn
                    ? 'bg-[#36271e] text-[#f4c68c]'
                    : 'text-[#bfa790] hover:bg-white/8 hover:text-[#f4e4d0]'
                }`}
                title={soundOn ? 'Mute lo-fi rain music' : 'Play lo-fi rain music'}
                aria-label="Toggle lo-fi rain music"
              >
                {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </nav>
          )}
        </div>
      )}

      {/* Portfolio Inspection Overlay */}
      {activeModal && (
        <PortfolioModal payload={activeModal} onClose={handleCloseModal} />
      )}
    </div>
  );
}
