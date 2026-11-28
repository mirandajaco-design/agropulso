import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

const STORAGE_KEY = 'agropulso_minimized_windows_v1';
const BULK_EVENT = 'agropulso:windows-toggle-all';

function readStoredMap(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredMap(map: Record<string, boolean>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage access errors
  }
}

export function triggerBulkWindowMinimize(minimized: boolean, ids?: string[]) {
  const current = readStoredMap();
  if (ids && ids.length > 0) {
    for (const id of ids) {
      current[id] = minimized;
    }
    writeStoredMap(current);
  }
  window.dispatchEvent(
    new CustomEvent(BULK_EVENT, { detail: { minimized, ids } })
  );
}

export function useWindowMinimized(
  windowId: string,
  defaultMinimized = false
): [boolean, () => void, (next: boolean) => void] {
  const [minimized, setMinimized] = useState<boolean>(() => {
    const stored = readStoredMap();
    return typeof stored[windowId] === 'boolean'
      ? stored[windowId]
      : defaultMinimized;
  });

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ minimized: boolean; ids?: string[] }>)
        .detail;
      if (!detail) return;
      if (!detail.ids || detail.ids.includes(windowId)) {
        setMinimized(detail.minimized);
      }
    };
    window.addEventListener(BULK_EVENT, handler);
    return () => window.removeEventListener(BULK_EVENT, handler);
  }, [windowId]);

  const setAndPersist = useCallback(
    (next: boolean) => {
      setMinimized(next);
      const map = readStoredMap();
      map[windowId] = next;
      writeStoredMap(map);
    },
    [windowId]
  );

  const toggle = useCallback(() => {
    setMinimized((prev) => {
      const next = !prev;
      const map = readStoredMap();
      map[windowId] = next;
      writeStoredMap(map);
      return next;
    });
  }, [windowId]);

  return [minimized, toggle, setAndPersist];
}

interface MinimizeWindowButtonProps {
  minimized: boolean;
  onToggle: () => void;
  title?: string;
  compact?: boolean;
}

export function MinimizeWindowButton({
  minimized,
  onToggle,
  title,
  compact = false,
}: MinimizeWindowButtonProps) {
  const actionText = minimized ? 'Expandir' : 'Minimizar';
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const toggleRef = useRef(onToggle);
  toggleRef.current = onToggle;
  const refreshRef = useRef<() => void>(() => {});

  // Toda la barra del encabezado responde al clic, no solo el botón.
  // La barra es el bloque que contiene al botón y es hijo directo de la tarjeta.
  useEffect(() => {
    const btn = btnRef.current;
    if (!btn) return;
    const isCard = (el: HTMLElement) =>
      el.tagName === 'SECTION' ||
      (/\brounded-(xl|2xl|lg)\b/.test(el.className) && /\bborder\b/.test(el.className));
    let bar: HTMLElement | null = btn.parentElement;
    let depth = 0;
    while (bar && bar.parentElement && !isCard(bar.parentElement) && depth < 5) {
      bar = bar.parentElement;
      depth++;
    }
    // Solo si encontramos una barra real dentro de una tarjeta
    if (!bar || isCard(bar) || !bar.parentElement || !isCard(bar.parentElement)) return;
    // Algunas secciones tienen dos botones (móvil y escritorio) para el mismo estado:
    // la barra se enlaza una sola vez para que un clic no pliegue y despliegue a la vez.
    if (bar.dataset.apBound === '1') return;
    bar.dataset.apBound = '1';
    // Zona sensible: solo la franja del encabezado. Si dentro de la barra hay contenido
    // alto (listas, tablas, gráficas) junto al encabezado, la zona baja al bloque del botón.
    const findZone = (): HTMLElement => {
      let zone: HTMLElement = bar as HTMLElement;
      for (let i = 0; i < 5; i++) {
        const kids = Array.from(zone.children) as HTMLElement[];
        const kid = kids.find((c) => c.contains(btn));
        if (!kid) break;
        const tall = kids.some((c) => c !== kid && c.getBoundingClientRect().height >= 100);
        // También baja si la propia zona es más alta que una franja de encabezado
        const zoneTall = zone.getBoundingClientRect().height > 110;
        if (!tall && !zoneTall) break;
        if (kid.getBoundingClientRect().height === 0) break;
        zone = kid;
      }
      return zone;
    };
    let zone: HTMLElement | null = null;
    const refreshZone = () => {
      const next = findZone();
      if (zone && zone !== next) delete zone.dataset.apZone;
      zone = next;
      zone.dataset.apZone = '1';
    };
    refreshZone();
    refreshRef.current = () => window.setTimeout(refreshZone, 60);
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('button, a, input, select, textarea, label, [role="button"], [role="tab"]')) return;
      refreshZone();
      if (!zone || !zone.contains(target)) return;
      toggleRef.current();
      window.setTimeout(refreshZone, 60);
    };
    bar.addEventListener('click', onClick);
    return () => {
      if (!bar) return;
      delete bar.dataset.apBound;
      if (zone) delete zone.dataset.apZone;
      bar.removeEventListener('click', onClick);
    };
  }, []);
  const ariaLabel = title ? `${actionText} ${title}` : `${actionText} ventana`;

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
        refreshRef.current();
      }}
      title={ariaLabel}
      aria-label={ariaLabel}
      aria-expanded={!minimized}
      className={`ap-plegar ${compact ? '' : 'ap-plegar--texto'} ${minimized ? 'is-closed' : ''}`}
    >
      <ChevronDown className="w-4 h-4 shrink-0" strokeWidth={2.25} />
      {compact ? (
        <span className="sr-only">{actionText}</span>
      ) : (
        <span>{minimized ? 'Desplegar' : 'Plegar'}</span>
      )}
    </button>
  );
}
