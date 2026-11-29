import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import CAT from '../data/sipsa-catalogo.json';

type Row = [number, number, number, number, number, string];
const ROWS = CAT.rows as Row[];
const ciudadDe = (m: string) => m.split(',')[0].replace(/\s*\(.*\)$/, '').trim();
const CIUDADES = Array.from(new Set(CAT.mk.map(ciudadDe))).sort((a, b) => a.localeCompare(b, 'es'));
const cop = (n: number) => '$' + n.toLocaleString('es-CO');
const TEND: Record<string, string> = {
  '+': '▲ Sube poco', '++': '▲ Sube', '+++': '▲ Sube mucho',
  '-': '▼ Baja poco', '--': '▼ Baja', '---': '▼ Baja mucho', '=': '= Estable',
};
const unidad = (p: string) =>
  /^Huevo/.test(p) ? 'unidad' : /^(Aceite vegetal mezcla|Jugo de frutas|Vinagre)$/.test(p) ? 'litro' : 'kg';

export function CatalogoSipsa() {
  const [grupo, setGrupo] = useState<number | -1>(-1);
  const [ciudad, setCiudad] = useState('Bogotá');
  const [q, setQ] = useState('');

  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const nq = norm(q.trim());
  const okProd = (pi: number) =>
    (grupo === -1 || CAT.g[pi] === grupo) && (!nq || norm(CAT.pr[pi]).includes(nq));

  const filasCiudad = useMemo(
    () =>
      ciudad === 'Todas'
        ? []
        : ROWS.filter(([mi, pi]) => ciudadDe(CAT.mk[mi]) === ciudad && okProd(pi)).sort(
            (a, b) => CAT.pr[a[1]].localeCompare(CAT.pr[b[1]], 'es') || a[0] - b[0]
          ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ciudad, grupo, nq]
  );

  const resumen = useMemo(() => {
    if (ciudad !== 'Todas') return [];
    const by = new Map<number, Row[]>();
    for (const r of ROWS) if (okProd(r[1])) by.set(r[1], [...(by.get(r[1]) ?? []), r]);
    return [...by.entries()]
      .map(([pi, rs]) => {
        const s = [...rs].sort((a, b) => a[4] - b[4]);
        return { pi, n: rs.length, bajo: s[0], alto: s[s.length - 1] };
      })
      .sort((a, b) => CAT.pr[a.pi].localeCompare(CAT.pr[b.pi], 'es'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ciudad, grupo, nq]);

  const total = ciudad === 'Todas' ? resumen.length : filasCiudad.length;

  return (
    <section className="space-y-4">
      <div className="ap-fuente" role="note">
        <span className="ap-label">Fuente</span>
        <p>
          <strong>DANE – SIPSA</strong>, anexo semanal de precios mayoristas, semana del {CAT.semana}. {CAT.pr.length}{' '}
          productos en {CAT.mk.length} mercados. Precios en pesos por kilo, salvo huevos (por unidad) y aceite vegetal
          mezcla, jugo de frutas y vinagre (por litro). La tendencia compara con la semana anterior.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="ap-buscar">
          <Search className="w-4 h-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto…" />
        </label>
        <select className="ap-select" value={ciudad} onChange={(e) => setCiudad(e.target.value)} aria-label="Ciudad">
          <option value="Todas">Todas las ciudades (comparar)</option>
          {CIUDADES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <span className="text-xs text-slate-500 ml-auto">{total} resultados</span>
      </div>
      <div className="ap-paises">
        {[-1, ...CAT.grupos.map((_, i) => i)].map((i) => (
          <button key={i} type="button" className={`ap-pais ap-pais-sm ${grupo === i ? 'is-on' : ''}`} onClick={() => setGrupo(i)}>
            <span>{i === -1 ? 'Todos' : CAT.grupos[i]}</span>
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {ciudad === 'Todas' ? (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left px-3 py-2">Producto</th>
                <th className="text-right px-3 py-2">Más barato</th>
                <th className="text-left px-3 py-2">Dónde</th>
                <th className="text-right px-3 py-2">Más caro</th>
                <th className="text-left px-3 py-2">Dónde</th>
                <th className="text-right px-3 py-2">Mercados</th>
              </tr>
            </thead>
            <tbody>
              {resumen.map(({ pi, n, bajo, alto }) => (
                <tr key={pi} className="border-t border-slate-100">
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-900">{CAT.pr[pi]}</div>
                    <div className="text-xs text-slate-500">{CAT.grupos[CAT.g[pi]]} · por {unidad(CAT.pr[pi])}</div>
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold text-emerald-700">{cop(bajo[4])}</td>
                  <td className="px-3 py-2 text-slate-600">{CAT.mk[bajo[0]]}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold text-rose-700">{cop(alto[4])}</td>
                  <td className="px-3 py-2 text-slate-600">{CAT.mk[alto[0]]}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums">{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left px-3 py-2">Producto</th>
                <th className="text-left px-3 py-2">Mercado</th>
                <th className="text-right px-3 py-2">Precio medio</th>
                <th className="text-right px-3 py-2">Mín – Máx</th>
                <th className="text-left px-3 py-2">Tendencia</th>
              </tr>
            </thead>
            <tbody>
              {filasCiudad.map(([mi, pi, mn, mx, md, t], i) => (
                <tr key={i} className="border-t border-slate-100">
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-900">{CAT.pr[pi]}</div>
                    <div className="text-xs text-slate-500">{CAT.grupos[CAT.g[pi]]} · por {unidad(CAT.pr[pi])}</div>
                  </td>
                  <td className="px-3 py-2 text-slate-600">{CAT.mk[mi].replace(/^(Bogotá, D\.C\.|[^,]+),\s*/, '')}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold">{cop(md)}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600">
                    {cop(mn)} – {cop(mx)}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{TEND[t] ?? 'Sin comparación'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
