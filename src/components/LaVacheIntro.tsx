import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { IntroRamas } from './IntroRamas.tsx';

interface LaVacheIntroProps {
  open: boolean;
  onFinish: () => void;
}

const INTRO_16X9_SRC =
  './assets/aistudio/LAVACHE_motion_systems_16x9_fondo-terracota_36da9601.mp4';
const INTRO_9X16_SRC =
  './assets/aistudio/LAVACHE_motion_systems_9x16_fondo-terracota_5c98e887.mp4';

export function LaVacheIntro({ open, onFinish }: LaVacheIntroProps) {
  const [isPortrait, setIsPortrait] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerHeight > window.innerWidth && window.innerWidth < 900;
  });
  const [fadingOut, setFadingOut] = useState(false);
  const [growing, setGrowing] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dismissedRef = useRef(false);

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(
        window.innerHeight > window.innerWidth && window.innerWidth < 900
      );
    };
    window.addEventListener('resize', updateOrientation);
    return () => window.removeEventListener('resize', updateOrientation);
  }, []);

  const triggerClose = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setFadingOut(true);
    // Espera a que termine la salida animada (ramas que se retraen y cortina que sube)
    window.setTimeout(() => {
      onFinish();
    }, 680);
  };

  useEffect(() => {
    if (!open) {
      dismissedRef.current = false;
      setFadingOut(false);
      setGrowing(false);
      return;
    }

    const safetyTimer = window.setTimeout(() => {
      triggerClose();
    }, 9000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const vid = videoRef.current;
    if (vid) {
      vid.currentTime = 0;
      // Más rápido: el video completo dura unos 7,5 s en lugar de 12 s
      vid.playbackRate = 1.6;
      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Si el navegador bloquea el video, las ramas crecen igual sobre el fondo terracota
          window.setTimeout(() => setGrowing(true), 600);
        });
      }
    }

    return () => {
      window.clearTimeout(safetyTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!open) return null;

  const videoSrc = isPortrait ? INTRO_9X16_SRC : INTRO_16X9_SRC;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Intro de AgroPulso desarrollado por La Vache"
      onClick={triggerClose}
      className={`ap-intro fixed inset-0 z-[100] bg-[#B34229] flex items-center justify-center overflow-hidden cursor-pointer ${
        fadingOut ? 'is-leaving pointer-events-none' : ''
      }`}
    >
      <video
        ref={videoRef}
        key={videoSrc}
        src={videoSrc}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={triggerClose}
        onTimeUpdate={(e) => {
          // Las ramas brotan del ^ cuando el logotipo queda armado (segundo 7 del video)
          if (!growing && e.currentTarget.currentTime >= 7.1) setGrowing(true);
        }}
        className="w-full h-full object-contain sm:object-cover"
      />

      <IntroRamas
        growing={growing}
        portrait={isPortrait}
        fit={typeof window !== 'undefined' && window.innerWidth < 640 ? 'meet' : 'slice'}
      />

      {/* Bottom brand attribution + Skip button */}
      <div
        className="absolute inset-x-0 bottom-0 p-4 sm:p-6 pb-safe flex items-center justify-between gap-3 bg-gradient-to-t from-black/45 via-black/20 to-transparent"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-white/95 text-xs sm:text-sm leading-tight">
          <span className="font-display font-bold tracking-tight">
            AgroPulso
          </span>
          <span className="mx-2 text-white/60">·</span>
          <span className="font-medium text-white/90">
            Desarrollo realizado por <strong>La Vache</strong>
          </span>
          <span className="mx-2 text-white/60">·</span>
          <a
            href="mailto:jaco@lavache.org"
            onClick={(e) => e.stopPropagation()}
            className="font-medium text-white underline decoration-white/50 underline-offset-2 hover:decoration-white"
          >
            jaco@lavache.org
          </a>
        </div>

        <button
          type="button"
          onClick={triggerClose}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-semibold text-slate-900 bg-white/95 hover:bg-white rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Saltar intro
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
