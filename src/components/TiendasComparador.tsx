import { useEffect, useMemo, useState } from 'react';

type Unidad = 'kg' | 'lb' | 'g';
interface Registro {
  tienda: string;
  precio: number;
  cantidad: number;
  unidad: Unidad;
  cerca: boolean;
  fecha: string;
}

const TIENDAS = ['D1', 'Ara', 'Éxito', 'Carulla', 'Tienda del barrio', 'Plaza de mercado', 'Otra'];
const CLAVE = 'ap-precios-tiendas';

function leer(): Record<string, Registro[]> {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) || '{}');
  } catch {
    return {};
  }
}
function guardar(d: Record<string, Registro[]>) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(d));
  } catch {
    /* sin almacenamiento */
  }
}

const porKg = (r: Registro) => {
  const kg = r.unidad === 'kg' ? r.cantidad : r.unidad === 'lb' ? r.cantidad * 0.5 : r.cantidad / 1000;
  return kg > 0 ? r.precio / kg : 0;
};
const fmt = (n: number) => '$' + Math.round(n).toLocaleString('es-CO');

export default function TiendasComparador({
  productId,
  referenciaConsumidor,
  mayoristaHoy,
  publicados = [],
}: {
  productId: string;
  referenciaConsumidor: number;
  mayoristaHoy: number | null;
  publicados?: { tienda: string; nombre: string; empaque: string; precio: number; porKg: number | null; unidades: number | null; fecha: string; url: string; promo?: boolean; ciudad?: string }[];
}) {
  const [todo, setTodo] = useState<Record<string, Registro[]>>({});
  const [tienda, setTienda] = useState('D1');
  const [otra, setOtra] = useState('');
  const [precio, setPrecio] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [unidad, setUnidad] = useState<Unidad>('kg');
  const [cerca, setCerca] = useState(false);

  useEffect(() => setTodo(leer()), []);
  const lista = useMemo(() => {
    const propios = (todo[productId] || []).map((r) => ({ ...r, kg: porKg(r), web: null as null | { nombre: string; url: string } }));
    const web = publicados
      .filter((t) => t.porKg && !propios.some((r) => r.tienda === t.tienda))
      .map((t) => ({ tienda: t.tienda, precio: t.precio, cantidad: 1, unidad: 'kg' as Unidad, cerca: false, fecha: t.fecha, kg: t.porKg as number, web: { nombre: t.nombre + (t.promo ? ' (precio con descuento)' : '') + (t.ciudad ? ` · ${t.ciudad}` : ''), url: t.url } }));
    return [...propios, ...web].sort((a, b) => a.kg - b.kg);
  }, [todo, productId, publicados]);
  const porUnidad = publicados.filter((t) => !t.porKg);
  const mejor = lista[0];
  const mejorCerca = lista.find((r) => r.cerca);

  const agregar = () => {
    const p = Number(precio.replace(/\D/g, ''));
    const c = Number(cantidad.replace(',', '.'));
    const nombre = tienda === 'Otra' ? otra.trim() || 'Otra' : tienda;
    if (!p || !c) return;
    const previos = (todo[productId] || []).filter((r) => r.tienda !== nombre);
    const nuevo = { ...todo, [productId]: [...previos, { tienda: nombre, precio: p, cantidad: c, unidad, cerca, fecha: new Date().toISOString().slice(0, 10) }] };
    setTodo(nuevo);
    guardar(nuevo);
    setPrecio('');
  };
  const quitar = (nombre: string) => {
    const nuevo = { ...todo, [productId]: (todo[productId] || []).filter((r) => r.tienda !== nombre) };
    setTodo(nuevo);
    guardar(nuevo);
  };

  return (
    <div className="border border-slate-200 rounded-lg px-4 py-3 text-xs space-y-3">
      <div>
        <div className="font-medium text-slate-800 text-sm">¿Dónde te sale mejor?</div>
        <p className="text-slate-500 mt-0.5">
          Anota el precio que viste en cada tienda; se guarda solo en este dispositivo. Donde el supermercado publica precios en
          su web (por ahora D1 y Éxito), AgroPulso los muestra con la fecha de consulta: pueden cambiar en tienda, según la ciudad o cuando termine una promoción.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-0.5">
          <span className="text-slate-500">Tienda</span>
          <select value={tienda} onChange={(e) => setTienda(e.target.value)} className="border border-slate-300 rounded px-2 py-1 bg-white">
            {TIENDAS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        {tienda === 'Otra' && (
          <label className="flex flex-col gap-0.5">
            <span className="text-slate-500">Nombre</span>
            <input value={otra} onChange={(e) => setOtra(e.target.value)} className="border border-slate-300 rounded px-2 py-1 w-32" placeholder="Olímpica, Jumbo…" />
          </label>
        )}
        <label className="flex flex-col gap-0.5">
          <span className="text-slate-500">Precio pagado</span>
          <input inputMode="numeric" value={precio} onChange={(e) => setPrecio(e.target.value)} className="border border-slate-300 rounded px-2 py-1 w-24 font-mono" placeholder="$" />
        </label>
        <label className="flex flex-col gap-0.5">
          <span className="text-slate-500">Por</span>
          <span className="flex gap-1">
            <input inputMode="decimal" value={cantidad} onChange={(e) => setCantidad(e.target.value)} className="border border-slate-300 rounded px-2 py-1 w-14 font-mono" />
            <select value={unidad} onChange={(e) => setUnidad(e.target.value as Unidad)} className="border border-slate-300 rounded px-1 py-1 bg-white">
              <option value="kg">kg</option>
              <option value="lb">lb</option>
              <option value="g">g</option>
            </select>
          </span>
        </label>
        <label className="flex items-center gap-1 pb-1">
          <input type="checkbox" checked={cerca} onChange={(e) => setCerca(e.target.checked)} />
          <span>Me queda cerca</span>
        </label>
        <button onClick={agregar} className="border border-slate-800 bg-slate-900 text-white rounded px-3 py-1">
          Agregar
        </button>
      </div>

      {porUnidad.length > 0 && (
        <p className="text-slate-600">
          {porUnidad.map((t) => `${t.tienda} lo vende por ${t.empaque}: $${t.precio.toLocaleString('es-CO')} (${t.nombre}, web ${t.fecha})`).join(' · ')}. No se pasa a $/kg porque no informa el peso.
        </p>
      )}
      {lista.length > 0 && (
        <>
          <div className="grid sm:grid-cols-2 gap-2">
            {mejor && (
              <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2">
                <div className="text-emerald-800 font-medium">Mejor oferta</div>
                <div className="font-mono">{mejor.tienda}: {fmt(mejor.kg)}/kg</div>
              </div>
            )}
            {mejorCerca && mejorCerca !== mejor && (
              <div className="rounded border border-sky-200 bg-sky-50 px-3 py-2">
                <div className="text-sky-800 font-medium">Mejor opción cerca</div>
                <div className="font-mono">
                  {mejorCerca.tienda}: {fmt(mejorCerca.kg)}/kg
                  <span className="text-slate-500 font-sans"> · {fmt(mejorCerca.kg - mejor.kg)}/kg más que la mejor oferta</span>
                </div>
              </div>
            )}
          </div>
          <table className="w-full font-mono tabular-nums">
            <thead>
              <tr className="text-slate-500 font-sans">
                <th className="text-left font-normal">Tienda</th>
                <th className="text-right font-normal">$/kg</th>
                <th className="text-right font-normal">vs referencia</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lista.map((r) => {
                const dif = referenciaConsumidor ? ((r.kg - referenciaConsumidor) / referenciaConsumidor) * 100 : null;
                return (
                  <tr key={r.tienda} className="border-t border-slate-100">
                    <td className="font-sans py-1">
                      {r.tienda}
                      {r.cerca && <span className="ml-1 text-sky-700">· cerca</span>}
                      <span className="block text-[10px] text-slate-400">
                        {r.web ? (
                          <a href={r.web.url} target="_blank" rel="noreferrer" className="underline">
                            Precio publicado en su web · {r.web.nombre} · {r.fecha}
                          </a>
                        ) : (
                          `Registrado por ti · ${r.fecha}`
                        )}
                      </span>
                    </td>
                    <td className="text-right">{fmt(r.kg)}</td>
                    <td className={`text-right ${dif !== null && dif > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                      {dif === null ? '—' : `${dif > 0 ? '+' : ''}${Math.round(dif)} %`}
                    </td>
                    <td className="text-right">
                      {!r.web && <button onClick={() => quitar(r.tienda)} className="text-slate-400 hover:text-rose-700 font-sans" aria-label={`Quitar ${r.tienda}`}>
                        ✕
                      </button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
      <p className="text-slate-500">
        Referencia consumidor (estimado): {fmt(referenciaConsumidor)}/kg
        {mayoristaHoy ? ` · mayorista oficial: ${fmt(mayoristaHoy)}/kg` : ''}. Si una tienda está muy por encima, vale la pena
        comparar; si queda cerca, la diferencia por kilo te dice cuánto pagas por la comodidad.
      </p>
    </div>
  );
}
