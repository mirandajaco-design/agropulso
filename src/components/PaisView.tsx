import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import SIPSA from '../data/sipsa.json';
import CHILE from '../data/chile.json';
import CAT from '../data/sipsa-catalogo.json';
import { CatalogoSipsa } from './CatalogoSipsa.tsx';

export type PaisId = 'CO' | 'CO+' | 'CL' | 'PE' | 'MX' | 'EC';

export const PAISES: { id: PaisId; nombre: string; fuente: string; estado: 'listo' | 'pendiente' }[] = [
  { id: 'CO', nombre: 'Colombia', fuente: 'DANE – SIPSA', estado: 'listo' },
  { id: 'CL', nombre: 'Chile', fuente: 'ODEPA', estado: 'listo' },
  { id: 'PE', nombre: 'Perú', fuente: 'MIDAGRI – SISAP', estado: 'pendiente' },
  { id: 'MX', nombre: 'México', fuente: 'SNIIM', estado: 'pendiente' },
  { id: 'EC', nombre: 'Ecuador', fuente: 'MAG – SIPA', estado: 'pendiente' },
];

const PENDIENTES: Record<Exclude<PaisId, 'CO' | 'CO+' | 'CL'>, { mercado: string; porque: string; falta: string; url: string }> = {
  PE: {
    mercado: 'Gran Mercado Mayorista de Lima y Mercado de Frutas N.º 2',
    porque:
      'El MIDAGRI publica el reporte diario en PDF en gob.pe, pero esa página no deja leer los archivos desde aquí.',
    falta: 'El PDF "Reporte de Ingreso y Precios en el Gran Mercado Mayorista de Lima" del día.',
    url: 'https://www.gob.pe/institucion/midagri/colecciones/335-reporte-de-ingreso-y-precios-en-el-gran-mercado-mayorista-de-lima',
  },
  MX: {
    mercado: 'Central de Abasto de Iztapalapa (CDMX), Guadalajara y Monterrey',
    porque:
      'El SNIIM muestra los precios en un formulario de consulta que solo responde dentro del navegador.',
    falta: 'La exportación a Excel de "Frutas y hortalizas" en la Central de Abasto de Iztapalapa.',
    url: 'http://www.economia-sniim.gob.mx/Nuevo/Home.aspx?opcion=Consultas/MercadosNacionales/PreciosDeMercado/Agricolas/ConsultaFrutasYHortalizas.aspx?SubOpcion=4|0',
  },
  EC: {
    mercado: 'Mercados mayoristas de Quito y Guayaquil',
    porque:
      'El boletín quincenal del MAG trae variaciones e índices, pero no la tabla de precios por producto.',
    falta: 'La descarga de precios mayoristas de la app SIPA-Precios del MAG.',
    url: 'https://sipa.agricultura.gob.ec',
  },
};

const clp = (n: number) => '$' + n.toLocaleString('es-CL');

type Fila = (typeof CHILE.filas)[number];

export function FuenteBanner({ total, verificados }: { total: number; verificados: number }) {
  return (
    <div className="ap-fuente" role="note">
      <span className="ap-label">Fuente</span>
      <p>
        Precios mayoristas oficiales del <strong>{SIPSA.fuente}</strong>, semana del {SIPSA.semana}.{' '}
        {verificados} de {total} productos tienen dato oficial; los demás llevan la marca «sin dato oficial». Huevos, aceite mezcla, jugo y vinagre no se incluyen porque el SIPSA los reporta por unidad o por litro.
        Los productos sin ficha propia muestran solo el precio oficial. El historial mensual (enero 2025 – octubre 2026) también es del SIPSA en los productos que lo tienen. El precio al consumidor es una <strong>estimación</strong> de AgroPulso. Nutrición: TCAC 2015 del ICBF. Temporada: meses de precio bajo según el SIPSA. Donde no hay fuente, la app dice «sin dato».{' '}
        <a href={SIPSA.url} target="_blank" rel="noreferrer">
          Ver fuente <ExternalLink className="inline w-3 h-3" />
        </a>
      </p>
    </div>
  );
}

export function SelectorPais({ pais, onPais }: { pais: PaisId; onPais: (p: PaisId) => void }) {
  return (
    <div className="ap-paises" role="tablist" aria-label="País">
      {PAISES.map((p) => (
        <button
          key={p.id}
          type="button"
          role="tab"
          aria-selected={pais === p.id}
          className={`ap-pais ${pais === p.id ? 'is-on' : ''}`}
          onClick={() => onPais(p.id)}
        >
          <span>{p.nombre}</span>
          <small>{p.estado === 'listo' ? p.fuente : 'en preparación'}</small>
        </button>
      ))}
    </div>
  );
}

export function PaisView({ pais }: { pais: Exclude<PaisId, 'CO'> }) {
  const [grupo, setGrupo] = useState<'Todos' | 'Frutas' | 'Hortalizas'>('Todos');
  const filas = useMemo(
    () => CHILE.filas.filter((f: Fila) => grupo === 'Todos' || f.grupo === grupo),
    [grupo]
  );

  if (pais === 'CO+') return <CatalogoSipsa />;
  if (pais !== 'CL') {
    const info = PENDIENTES[pais];
    const nombre = PAISES.find((p) => p.id === pais)?.nombre;
    return (
      <section className="ap-pais-pendiente">
        <span className="ap-label">{nombre} · en preparación</span>
        <h3 className="font-display text-2xl text-slate-900 mt-3">Todavía no hay precios oficiales cargados</h3>
        <p className="text-slate-700 mt-2 max-w-2xl">
          Fuente prevista: <strong>{PAISES.find((p) => p.id === pais)?.fuente}</strong>, {info.mercado}. {info.porque}
        </p>
        <p className="text-slate-700 mt-2 max-w-2xl">
          Para activarlo hace falta: {info.falta} Preferimos dejar este país vacío antes que mostrar precios sin
          respaldo.
        </p>
        <a className="ap-plegar-todo inline-flex mt-4" href={info.url} target="_blank" rel="noreferrer">
          Ir a la fuente oficial <ExternalLink className="w-3.5 h-3.5 ml-1" />
        </a>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="ap-fuente" role="note">
        <span className="ap-label">Fuente</span>
        <p>
          <strong>{CHILE.fuente}</strong>. {CHILE.mercado}, {CHILE.fecha}. {CHILE.nota}{' '}
          <a href={CHILE.url} target="_blank" rel="noreferrer">
            Ver fuente <ExternalLink className="inline w-3 h-3" />
          </a>
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-xl text-slate-900">
          Lo Valledor · {filas.length} productos · pesos chilenos (CLP)
        </h3>
        <div className="ap-segmented" role="tablist">
          {(['Todos', 'Frutas', 'Hortalizas'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrupo(g)}
              className={grupo === g ? 'is-on bg-slate-900 text-white px-3 py-1.5' : 'px-3 py-1.5'}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="text-left px-3 py-2">Producto</th>
              <th className="text-left px-3 py-2">Calidad</th>
              <th className="text-right px-3 py-2">Promedio</th>
              <th className="text-right px-3 py-2">Mín – Máx</th>
              <th className="text-left px-3 py-2">Empaque</th>
              <th className="text-right px-3 py-2">≈ por kilo</th>
              <th className="text-left px-3 py-2">Origen</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f: Fila, i: number) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="px-3 py-2">
                  <div className="font-medium text-slate-900">{f.producto}</div>
                  <div className="text-xs text-slate-500">{f.variedad}</div>
                </td>
                <td className="px-3 py-2 text-slate-700">{f.calidad}</td>
                <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold">{clp(f.prom)}</td>
                <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600">
                  {clp(f.min)} – {clp(f.max)}
                </td>
                <td className="px-3 py-2 text-slate-700">{f.unidad}</td>
                <td className="px-3 py-2 text-right font-mono tabular-nums">{f.porKg ? clp(f.porKg) : '—'}</td>
                <td className="px-3 py-2 text-slate-600">{f.origen}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        «—» en precio por kilo: el empaque se vende por unidad, atado o docena y no se puede convertir sin inventar
        un peso.
      </p>
    </section>
  );
}
