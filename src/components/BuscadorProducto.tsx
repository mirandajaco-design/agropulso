import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ChevronDown } from 'lucide-react';

/** Quita tildes y pasa a minúsculas, para que "platano" encuentre "Plátano". */
export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

type Props = {
  valor: string;
  onChange: (v: string) => void;
  placeholder?: string;
  anillo?: string;
  className?: string;
  /** Cuántos quedaron de cuántos, para mostrarlo al lado. */
  conteo?: { n: number; total: number };
};

/** Caja de búsqueda con lupa y botón de limpiar. Misma en todas las secciones. */
export function CajaBusqueda({ valor, onChange, placeholder = 'Buscar producto...', anillo = '', className = '', conteo }: Props) {
  return (
    <div className={`relative w-full sm:w-72 shrink-0 ${className}`}>
      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="search"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full min-h-[40px] pl-8 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden ${anillo}`}
      />
      {valor && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          aria-label="Limpiar búsqueda"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
      {valor && conteo && (
        <span className="absolute -bottom-4 left-1 text-[11px] text-slate-500 tabular-nums">
          {conteo.n} de {conteo.total}
        </span>
      )}
    </div>
  );
}

type Prod = { id: string; name: string; category?: string };

/**
 * Reemplaza un <select> de productos. Se escribe y la lista se filtra;
 * con el catálogo en varios cientos, bajar por el desplegable no es práctico.
 */
export function SelectorProductoBuscable({
  productos,
  valor,
  onChange,
  etiquetaVacia,
  detalle,
  anillo = '',
  className = '',
  id,
}: {
  productos: Prod[];
  valor: string;
  onChange: (id: string) => void;
  /** Texto de la opción que deja la selección vacía. Si no se pasa, no se ofrece. */
  etiquetaVacia?: string;
  /** Línea extra bajo el nombre, por ejemplo los precios. */
  detalle?: (p: Prod) => string;
  anillo?: string;
  className?: string;
  id?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [q, setQ] = useState('');
  const [activo, setActivo] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const seleccionado = productos.find((p) => p.id === valor);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [abierto]);

  const lista = useMemo(() => {
    const n = normalizar(q);
    if (!n) return productos;
    return productos.filter((p) => normalizar(`${p.name} ${p.category ?? ''}`).includes(n));
  }, [productos, q]);

  const elegir = (idProd: string) => {
    onChange(idProd);
    setAbierto(false);
    setQ('');
    entrada.current?.blur();
  };

  const texto = abierto ? q : (seleccionado?.name ?? '');

  return (
    <div ref={caja} className={`relative min-w-0 ${className}`}>
      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        ref={entrada}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={abierto}
        aria-autocomplete="list"
        value={texto}
        placeholder={seleccionado ? seleccionado.name : (etiquetaVacia ?? 'Buscar producto...')}
        onFocus={() => { setAbierto(true); setQ(''); setActivo(0); }}
        onChange={(e) => { setQ(e.target.value); setAbierto(true); setActivo(0); }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { setAbierto(false); entrada.current?.blur(); return; }
          if (e.key === 'ArrowDown') { e.preventDefault(); setAbierto(true); setActivo((i) => Math.min(i + 1, lista.length - 1)); return; }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActivo((i) => Math.max(i - 1, 0)); return; }
          if (e.key === 'Enter' && abierto && lista[activo]) { e.preventDefault(); elegir(lista[activo].id); }
        }}
        className={`w-full min-w-0 max-w-full min-h-[44px] pl-9 pr-8 py-2 text-sm font-semibold bg-white border-2 border-slate-400 shadow-sm rounded-lg text-slate-900 cursor-text hover:border-slate-600 ${anillo}`}
      />
      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />

      {abierto && (
        <div
          role="listbox"
          className="absolute z-40 mt-1 w-full max-h-72 overflow-auto bg-white border border-slate-300 rounded-lg shadow-xl"
        >
          {etiquetaVacia && !normalizar(q) && (
            <button
              type="button"
              onClick={() => elegir('')}
              className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 cursor-pointer border-b border-slate-100"
            >
              {etiquetaVacia}
            </button>
          )}
          {lista.length === 0 && (
            <div className="px-3 py-3 text-sm text-slate-500">
              Ningún producto coincide con «{q}».
            </div>
          )}
          {lista.map((p, i) => (
            <button
              key={p.id}
              type="button"
              role="option"
              aria-selected={p.id === valor}
              onMouseEnter={() => setActivo(i)}
              onClick={() => elegir(p.id)}
              className={`w-full text-left px-3 py-2 cursor-pointer ${
                i === activo ? 'bg-slate-100' : ''
              } ${p.id === valor ? 'font-semibold text-slate-900' : 'text-slate-700'}`}
            >
              <span className="text-sm">{p.name}</span>
              {p.category && <span className="text-xs text-slate-500"> · {p.category}</span>}
              {detalle && <span className="block text-[11px] text-slate-500 tabular-nums">{detalle(p)}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
