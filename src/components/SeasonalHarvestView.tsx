import { useMemo, useState } from 'react';
import { CajaBusqueda, normalizar } from './BuscadorProducto.tsx';
import FAO_CAL from '../data/fao-calendario.json';

type FaoCal = { cultivo: string; region: string; participacion: string | null; siembra: number[]; cosecha: number[]; todoElAno: boolean; fuente?: string; url?: string; nota?: string; pico?: number[] };
const FAO = (FAO_CAL as unknown as { productos: Record<string, FaoCal> }).productos;
const FAO_URL = 'https://cropcalendar.apps.fao.org/#/home?id=CO&lang=es';
import OFERTA_JSON from '../data/oferta-centrales.json';
type Oferta = { ali: string; anos: number[]; alta: number[]; baja: number[]; estable: boolean; indice: number[]; origenMes: Record<string, string> };
const OFERTA = (OFERTA_JSON as unknown as { productos: Record<string, Oferta> }).productos;
const OFERTA_URL = 'https://microdatos.dane.gov.co/index.php/catalog/697/get-microdata';
// Si hay dato DANE reciente, reemplaza las fuentes bibliográficas de frutas (mango, mora, lulo, aguacate).
const calFao = (id: string): FaoCal | undefined => (FAO[id] && !(FAO[id].nota && OFERTA[id]) ? FAO[id] : undefined);
const picoOferta = (o: Oferta | undefined) => (o && o.alta.length ? o.indice.indexOf(Math.max(...o.indice)) + 1 : null);

type EstadoMes = { sie: boolean; cos: boolean; pico: boolean; baja: boolean };
function estadoMes(p: AgriculturalProduct, mes: number): EstadoMes {
  const f = calFao(p.id);
  if (f) {
    const cos = f.cosecha.includes(mes);
    return {
      sie: f.siembra.includes(mes),
      cos,
      pico: f.pico ? f.pico.includes(mes) : cos && p.monthlyCalendar[mes - 1] === 'pico',
      baja: false,
    };
  }
  const o = OFERTA[p.id];
  if (!o) return { sie: false, cos: false, pico: false, baja: false };
  return { sie: false, cos: o.alta.includes(mes), pico: mes === picoOferta(o), baja: o.baja.includes(mes) };
}
const SIN_COSECHA = new Set(['Carnes y Pollo', 'Pescados', 'Huevos y Lácteos', 'Procesados']);
import {
  Apple,
  Calendar,
  ChevronRight,
  Clock,
  MapPin,
  Sprout,
  Thermometer,
} from 'lucide-react';
import type {
  AgriculturalProduct,
  MarketSector,
  SeasonStatus,
} from '../types/market.ts';
import {
  CURRENT_MONTH_INDEX,
  MONTH_FULL,
  MONTH_NAMES,
  MONTH_STAGE_META,
  SEASON_STATUS_META,
  computeIndividualPrice,
  formatCurrency,
  formatSpreadPct,
  pricePerPound,
} from '../utils/formatters.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import { ProduceVisual } from './ProduceVisual.tsx';
import {
  MinimizeWindowButton,
  useWindowMinimized,
} from './WindowControls.tsx';

interface SeasonalHarvestViewProps {
  sector?: MarketSector;
  products: AgriculturalProduct[];
  onInspectProduct: (product: AgriculturalProduct) => void;
}

type SeasonTab = 'all' | SeasonStatus;

const TABS: Array<{ value: SeasonTab; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 'en_cosecha', label: 'Precio bajo ahora' },
  { value: 'proxima_cosecha', label: 'Baja pronto' },
  { value: 'temporada_baja', label: 'Precio alto ahora' },
  { value: 'todo_el_ano', label: 'Estable o sin dato' },
];

export function SeasonalHarvestView({
  sector = 'mayorista',
  products: todosLosProductos,
  onInspectProduct,
}: SeasonalHarvestViewProps) {
  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const theme = SECTOR_THEME[sector];

  const [activeTab, setActiveTab] = useState<SeasonTab>('all');
  const [vista, setVista] = useState<'precio' | 'campo'>('campo');
  const [campoFiltro, setCampoFiltro] = useState<'todos' | 'cos' | 'pico' | 'sie' | 'baja'>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [cardsMin, toggleCardsMin] = useWindowMinimized('seasons_cards');

  // Todo lo de abajo se arma sobre la lista ya filtrada por el buscador.
  const products = useMemo(() => {
    const n = normalizar(busqueda);
    if (!n) return todosLosProductos;
    return todosLosProductos.filter((p) => normalizar(`${p.name} ${p.category}`).includes(n));
  }, [todosLosProductos, busqueda]);
  const [matrixMin, toggleMatrixMin] = useWindowMinimized('seasons_matrix');

  const counts = useMemo(() => {
    return {
      all: products.length,
      en_cosecha: products.filter((p) => p.seasonStatus === 'en_cosecha').length,
      proxima_cosecha: products.filter((p) => p.seasonStatus === 'proxima_cosecha')
        .length,
      temporada_baja: products.filter((p) => p.seasonStatus === 'temporada_baja')
        .length,
      todo_el_ano: products.filter((p) => p.seasonStatus === 'todo_el_ano').length,
    };
  }, [products]);

  const filteredAll = useMemo(() => {
    if (activeTab === 'all') return products;
    return products.filter((p) => p.seasonStatus === activeTab);
  }, [products, activeTab]);
  // Los productos sin serie de precios del SIPSA van aparte, en un acordeón.
  const filtered = useMemo(() => filteredAll.filter((p) => !p.sinCalendario), [filteredAll]);
  const sinDato = useMemo(() => filteredAll.filter((p) => p.sinCalendario), [filteredAll]);
  const conCalendario = useMemo(() => products.filter((p) => !p.sinCalendario), [products]);
  const sinCalendarioTodos = useMemo(() => products.filter((p) => p.sinCalendario), [products]);
  const tieneCampo = (p: AgriculturalProduct) => Boolean(calFao(p.id)) || (Boolean(OFERTA[p.id]) && !SIN_COSECHA.has(p.category));
  const conCampo = useMemo(() => products.filter(tieneCampo).sort((a, b) => a.name.localeCompare(b.name, 'es')), [products]);
  const sinCampo = useMemo(() => products.filter((p) => !tieneCampo(p)), [products]);
  const MES_ACTUAL = CURRENT_MONTH_INDEX + 1;
  const conteoCampo = useMemo(() => {
    const c = { cos: 0, pico: 0, sie: 0, baja: 0 };
    conCampo.forEach((p) => {
      const e = estadoMes(p, MES_ACTUAL);
      if (e.cos) c.cos++;
      if (e.pico) c.pico++;
      if (e.sie) c.sie++;
      if (e.baja) c.baja++;
    });
    return c;
  }, [conCampo, MES_ACTUAL]);
  const filasCampo = useMemo(
    () => (campoFiltro === 'todos' ? conCampo : conCampo.filter((p) => estadoMes(p, MES_ACTUAL)[campoFiltro])),
    [conCampo, campoFiltro, MES_ACTUAL]
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header summary & filter tabs */}
      <section
        className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 ${theme.sectionBorderClass}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold rounded border ${theme.badgeClass}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${theme.dotClass}`} />
                Vista {theme.label}
              </span>
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              {isConsumer
                ? 'Alimentos en temporada · Frescura y mejor precio'
                : isTendero
                  ? 'Temporadas de cosecha para surtido de tienda'
                  : 'Cosechas activas, próximos cortes y características'}
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl">
              {isConsumer
                ? 'Descubre qué alimentos están en su mejor momento de cosecha para llevar productos más frescos a casa y aprovechar mejores precios por libra.'
                : isTendero
                  ? 'Identifica los productos en pico de cosecha para conseguir mejor costo en plaza, revisa su vida en anaquel y planifica tu inventario.'
                  : 'Consulta qué productos están en pico de cosecha, cuáles entran en producción próximamente y revisa sus parámetros de calidad, calibre, conservación y nutrición.'}
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Ciclo: Noviembre 2026
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full min-w-0 overflow-x-auto no-scrollbar w-full sm:w-fit sm:flex-wrap">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setActiveTab(tab.value)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.value
                  ? theme.activeButtonClass
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label} ({counts[tab.value]})
            </button>
          ))}
        </div>
      </section>

      {/* Product Harvest & Characteristics Cards */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className={`px-4 sm:px-5 py-3 flex items-center justify-between gap-2 ${cardsMin ? '' : 'border-b border-slate-200'}`}>
          <div className="text-sm font-semibold text-slate-900">
            Fichas de temporada · con datos del SIPSA ({filtered.length} productos)
          </div>
          <MinimizeWindowButton
            minimized={cardsMin}
            onToggle={toggleCardsMin}
            title="Fichas de temporada"
          />
        </div>
        {!cardsMin && (
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 max-h-[620px] overflow-y-auto bg-slate-50/40">
        {filtered.map((product) => {
          const seasonMeta = SEASON_STATUS_META[product.seasonStatus];
          const primaryQuality = product.characteristics.qualityMetrics[0];
          const marginPct = formatSpreadPct(
            product.wholesalePrice,
            product.retailPrice
          );
          const indivPrice = product.individualUnit
            ? computeIndividualPrice(product.retailPrice, product.individualUnit)
            : null;

          return (
            <article
              key={product.id}
              onClick={() => onInspectProduct(product)}
              className={`min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden transition-colors flex flex-col cursor-pointer ${theme.cardHoverClass}`}
            >
              {/* Image or botanical graphic header */}
              <div className="p-4 pb-0">
                <ProduceVisual product={product} size="lg" />
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  {/* Clean unboxed kicker line (zero pills!) */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className={`font-semibold ${seasonMeta.textClass}`}>
                      {seasonMeta.label}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-500">{product.category}</span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 mt-1">
                    {product.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {product.variety} · {product.seasonWindow}
                  </p>

                  {product.upcomingEstimate && (
                    <p className="text-xs font-medium text-amber-800 mt-2">
                      {product.upcomingEstimate}
                    </p>
                  )}

                  {/* Key Characteristics summary adapted by sector */}
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                        <MapPin className="w-3.5 h-3.5" />
                        Origen
                      </span>
                      <span className="font-medium text-slate-800 min-w-0 flex-1 text-right truncate">
                        {product.characteristics.originRegions.length ? product.characteristics.originRegions.slice(0, 2).join(', ') : 'Sin dato'}
                      </span>
                    </div>

                    {sector === 'mayorista' && product.characteristics.caliber !== 'Sin dato' && (
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                          <Sprout className="w-3.5 h-3.5" />
                          {primaryQuality?.label ?? 'Calibre'}
                        </span>
                        <span className="font-mono font-medium text-slate-800 tabular-nums min-w-0 flex-1 text-right truncate">
                          {primaryQuality?.value ?? product.characteristics.caliber}
                        </span>
                      </div>
                    )}

                    <div className={`flex items-center justify-between gap-2 min-w-0 ${product.characteristics.storageTemp === 'Sin dato' ? 'hidden' : ''}`}>
                      <span className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                        {isConsumer ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : (
                          <Thermometer className="w-3.5 h-3.5" />
                        )}
                        {isConsumer
                          ? 'Duración en casa'
                          : isTendero
                            ? 'Vida en anaquel'
                            : 'Conservación'}
                      </span>
                      <span className="font-mono text-slate-800 tabular-nums min-w-0 flex-1 text-right truncate">
                        {isConsumer
                          ? product.characteristics.shelfLife
                          : isTendero
                            ? product.characteristics.shelfLife
                            : product.characteristics.storageTemp}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-slate-500">
                        <Apple className="w-3.5 h-3.5" />
                        Nutrición (100 g)
                      </span>
                      <span className="font-mono text-slate-800 tabular-nums">
                        {product.nutrition.sinDato
                          ? 'Sin dato'
                          : `${product.nutrition.caloriesKcal} kcal · ${product.nutrition.proteinG.toFixed(1)} g prot`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom pricing + CTA adapted by sector */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3">
                  {isConsumer ? (
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                        <div className="text-xs text-slate-500">
                          Precio estimado hogar
                        </div>
                        <div className={`font-mono font-semibold tabular-nums ${theme.textClass}`}>
                          {formatCurrency(pricePerPound(product.retailPrice))}/lb
                        </div>
                        <div className="font-mono text-xs text-slate-500 tabular-nums">
                          {formatCurrency(product.retailPrice)}/kg
                          {indivPrice ? ` · ~${formatCurrency(indivPrice)}/ud` : ''}
                        </div>
                      </div>
                    </div>
                  ) : isTendero ? (
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                        <div className="text-xs text-slate-500">Compra plaza</div>
                        <div className={`font-mono font-semibold tabular-nums ${theme.textClass}`}>
                          {formatCurrency(pricePerPound(product.wholesalePrice))}/lb
                        </div>
                        <div className="font-mono text-xs text-slate-500 tabular-nums">
                          {formatCurrency(product.wholesalePrice)}/kg
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Venta público</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(pricePerPound(product.retailPrice))}/lb
                        </div>
                        <div className={`font-mono text-xs font-semibold tabular-nums ${theme.textClass}`}>
                          Margen +{marginPct.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                        <div className="text-xs text-slate-500">Mayorista</div>
                        <div className={`font-mono font-semibold tabular-nums ${theme.textClass}`}>
                          {formatCurrency(product.wholesalePrice)}/kg
                        </div>
                        <div className="font-mono text-xs text-slate-500 tabular-nums">
                          {formatCurrency(pricePerPound(product.wholesalePrice))}/lb · Emp{' '}
                          {formatCurrency(product.wholesalePrice * product.wholesalePackKg)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Consumidor</div>
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(product.retailPrice)}/kg
                        </div>
                        <div className="font-mono text-xs text-slate-500 tabular-nums">
                          {formatCurrency(pricePerPound(product.retailPrice))}/lb
                          {indivPrice ? ` · ~${formatCurrency(indivPrice)}/ud` : ''}
                        </div>
                      </div>
                    </div>
                  )}

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 ${theme.textClass}`}
                  >
                    {isConsumer
                      ? 'Ver frescura y nutrición'
                      : isTendero
                        ? 'Ver ficha y márgenes'
                        : 'Ficha y nutrición'}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </article>
          );
        })}
        </div>
        )}
        {!cardsMin && sinDato.length > 0 && (
          <details className="ap-acordeon border-t border-slate-200">
            <summary>
              <span>Sin dato de temporada</span>
              <small>{sinDato.length} productos · el SIPSA no tiene serie mensual de precios suficiente</small>
            </summary>
            <div className="ap-acordeon-lista">
              {sinDato.map((p) => (
                <button key={p.id} type="button" onClick={() => onInspectProduct(p)}>
                  {p.name}
                </button>
              ))}
            </div>
          </details>
        )}
      </section>

      {/* Full 12-Month Harvest Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className={`px-4 sm:px-5 py-4 ${matrixMin ? '' : 'border-b border-slate-200'} flex flex-wrap items-center justify-between gap-3`}>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
              {isConsumer
                ? '¿Cuándo comprar más fresco y económico? (Ene – Dic)'
                : 'Matriz anual de precios (SIPSA) y temporadas (Ene – Dic)'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isConsumer
                ? 'Columna en negro corresponde al mes actual (Noviembre). En los meses de «Mejor época» suele haber mayor frescura y mejores precios.'
                : 'Columna resaltada en negro corresponde al mes actual (Noviembre). Toca un producto para ver su ficha.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-slate-600 min-w-0">
            <div role="tablist" aria-label="Qué mostrar" className="inline-flex border border-slate-300 rounded-full overflow-hidden">
              {([['campo', 'Siembra y cosecha'], ['precio', 'Precio']] as const).map(([v, l]) => (
                <button key={v} type="button" role="tab" aria-selected={vista === v} onClick={() => setVista(v)}
                  className={`px-3 py-1 text-xs font-medium ${vista === v ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'}`}>{l}</button>
              ))}
            </div>
            {vista === 'campo' ? (
              <>
                <span className="inline-flex items-center gap-1.5"><span className="w-4 h-4 rounded-sm bg-lime-200 border border-lime-400 text-lime-900 text-[10px] font-semibold inline-flex items-center justify-center">S</span>Siembra</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-4 h-4 rounded-sm bg-amber-700 text-white text-[10px] font-semibold inline-flex items-center justify-center">C</span>Cosecha</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-4 h-4 rounded-sm bg-amber-900 text-amber-100 text-[10px] font-semibold inline-flex items-center justify-center">★</span>Pico</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-4 h-4 rounded-sm bg-slate-100 text-slate-400 text-[10px] font-semibold inline-flex items-center justify-center">–</span>Poca oferta</span>
              </>
            ) : (<>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-sm bg-emerald-600 text-white font-mono text-xs font-semibold inline-flex items-center justify-center">
                ▼
              </span>
              {'Precio más bajo'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-sm bg-emerald-200 text-emerald-900 font-mono text-xs font-semibold inline-flex items-center justify-center">
                ↓
              </span>
              {'Precio bajo'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-sm bg-amber-100 text-amber-900 border border-amber-300 font-mono text-xs font-semibold inline-flex items-center justify-center">
                ↑
              </span>
              {'Precio alto'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-sm bg-slate-100 text-slate-500 border border-slate-200 font-mono text-xs font-semibold inline-flex items-center justify-center">
                ▲
              </span>
              {'Precio más alto'}
            </span>
            </>)}
            <MinimizeWindowButton
              minimized={matrixMin}
              onToggle={toggleMatrixMin}
              title="Matriz anual de precios"
            />
          </div>
        </div>

        {!matrixMin && vista === 'campo' && (
          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
            <p className="px-4 sm:px-5 py-2 text-xs text-slate-500 border-b border-slate-100">
              Con siembra (S): calendario de cultivos de la FAO para Colombia (19/03/2025;{' '}
              <a href={FAO_URL} target="_blank" rel="noreferrer" className="underline">ver fuente</a>), región que más produce; su pico es el mes de cosecha con
              precio SIPSA más bajo. Filas «Llegada a centrales»: meses en que llega al menos 10 % más que el promedio del año a las centrales mayoristas del
              país, igual en 2023, 2024 y 2025 (DANE, abastecimiento SIPSA;{' '}
              <a href={OFERTA_URL} target="_blank" rel="noreferrer" className="underline">microdatos</a>); el pico es el mes de mayor llegada. Indica la
              temporada de cosecha, aunque diciembre también sube por demanda. Pasa el cursor por un mes para ver de qué departamento viene.
            </p>
            {/* Filtro por lo que pasa este mes: evita recorrer filas que ahora no dicen nada */}
            <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex flex-wrap items-center gap-x-2 gap-y-2">
              <CajaBusqueda
                valor={busqueda}
                onChange={setBusqueda}
                placeholder="Buscar producto..."
                anillo={theme.ringFocusClass}
                className="mr-2 mb-1 sm:w-64"
                conteo={{ n: products.length, total: todosLosProductos.length }}
              />
              <span className="text-[11px] uppercase tracking-wide text-slate-500 font-medium mr-1">
                En {MONTH_FULL[CURRENT_MONTH_INDEX]}
              </span>
              {([
                ['todos', 'Todos', conCampo.length],
                ['cos', 'En cosecha', conteoCampo.cos],
                ['pico', 'En su pico', conteoCampo.pico],
                ['sie', 'En siembra', conteoCampo.sie],
                ['baja', 'Poca oferta', conteoCampo.baja],
              ] as const).map(([k, label, n]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCampoFiltro(k)}
                  aria-pressed={campoFiltro === k}
                  disabled={n === 0}
                  className={`px-2.5 py-1 min-h-[30px] text-xs font-medium rounded-full border whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-default ${
                    campoFiltro === k
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {label} <span className="opacity-70 font-mono">{n}</span>
                </button>
              ))}
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="sticky left-0 z-10 bg-slate-50 py-2.5 pl-4 sm:pl-5 pr-3 min-w-[140px] sm:min-w-[180px] border-r border-slate-200/70">Producto</th>
                  <th className="py-2.5 px-2 min-w-[120px]">Cultivo · región</th>
                  {MONTH_NAMES.map((m, idx) => (
                    <th key={m} className={`py-2.5 px-1.5 text-center font-mono ${idx === CURRENT_MONTH_INDEX ? 'bg-slate-900 text-white font-semibold' : ''}`}>{m}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filasCampo.map((p) => {
                  const f = calFao(p.id);
                  const o = OFERTA[p.id];
                  const maxMes = picoOferta(o);
                  return (
                    <tr key={p.id} onClick={() => onInspectProduct(p)} className="hover:bg-slate-50/80 cursor-pointer transition-colors">
                      <td className="sticky left-0 z-10 bg-white py-2.5 pl-4 sm:pl-5 pr-3 font-medium text-slate-900 whitespace-nowrap border-r border-slate-100">{p.name}</td>
                      <td className="py-2.5 px-2 whitespace-nowrap text-slate-600" title={f?.participacion ?? undefined}>
                        {f ? (
                          <>
                            {f.cultivo} · {f.region.replace('Región ', '').replace('Zona ', '')}
                            {f.nota ? (
                              <span className="block text-[10px] text-slate-400 whitespace-normal max-w-[220px]">
                                {f.nota} ·{' '}
                                <a href={f.url} target="_blank" rel="noreferrer" className="underline" onClick={(e) => e.stopPropagation()} title={f.fuente}>fuente</a>
                              </span>
                            ) : (
                              f.todoElAno && <span className="block text-[10px] text-slate-400">se siembra todo el año; meses de mayor actividad</span>
                            )}
                          </>
                        ) : (
                          <>
                            Llegada a centrales · DANE
                            <span className="block text-[10px] text-slate-400 whitespace-normal max-w-[220px]">
                              {o.estable && !o.alta.length ? 'Llega parejo todo el año' : `Promedio ${o.anos[0]}–${o.anos[o.anos.length - 1]}`}
                            </span>
                          </>
                        )}
                      </td>
                      {MONTH_NAMES.map((m, idx) => {
                        const mes = idx + 1;
                        const origen = o?.origenMes[String(mes)];
                        if (!f) {
                          const alta = o.alta.includes(mes);
                          const baja = o.baja.includes(mes);
                          const pico = mes === maxMes;
                          const cls = pico ? 'bg-amber-900 text-amber-100' : alta ? 'bg-amber-600 text-white' : baja ? 'bg-slate-100 text-slate-400' : 'bg-slate-50 text-slate-300';
                          const txt = pico ? '★' : alta ? 'C' : baja ? '–' : '';
                          const pct = Math.round((o.indice[idx] - 1) * 100);
                          return (
                            <td key={m} className="p-1 text-center">
                              <div
                                title={`${p.name} — ${m}: llega ${pct >= 0 ? '+' : ''}${pct} % frente al promedio del año${origen ? `; viene sobre todo de ${origen}` : ''}`}
                                className={`h-6 rounded flex items-center justify-center text-[10px] font-semibold ${cls} ${idx === CURRENT_MONTH_INDEX ? 'ring-1 ring-slate-900' : ''}`}
                              >
                                {txt}
                              </div>
                            </td>
                          );
                        }
                        const sie = f.siembra.includes(mes);
                        const cos = f.cosecha.includes(mes);
                        const pico = f.pico ? f.pico.includes(mes) : cos && p.monthlyCalendar[idx] === 'pico';
                        const cls = pico
                          ? 'bg-amber-900 text-amber-100'
                          : cos
                            ? 'bg-amber-700 text-white'
                            : sie
                              ? 'bg-lime-200 text-lime-900 border border-lime-400'
                              : 'bg-slate-50 text-slate-300';
                        const txt = pico ? '★' : cos && sie ? 'S·C' : cos ? 'C' : sie ? 'S' : '';
                        const label = [sie && 'siembra', cos && 'cosecha', pico && 'pico'].filter(Boolean).join(', ') || 'sin actividad principal';
                        return (
                          <td key={m} className="p-1 text-center">
                            <div title={`${p.name} — ${m}: ${label}${origen ? `; a las centrales llega sobre todo de ${origen}` : ''}`} className={`h-6 rounded flex items-center justify-center text-[10px] font-semibold ${cls} ${idx === CURRENT_MONTH_INDEX ? 'ring-1 ring-slate-900' : ''}`}>
                              {txt}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filasCampo.length === 0 && (
              <p className="px-4 sm:px-5 py-6 text-sm text-slate-500">
                Ningún producto está en ese estado en {MONTH_FULL[CURRENT_MONTH_INDEX].toLowerCase()}.
              </p>
            )}
          </div>
        )}
        {!matrixMin && vista === 'campo' && sinCampo.length > 0 && (
          <details className="ap-acordeon border-t border-slate-200">
            <summary>
              <span>Productos sin calendario de cosecha</span>
              <small>{sinCampo.length} productos: carnes, pescados, lácteos, procesados (no tienen cosecha) y los que el DANE no registra en las centrales. Ver «Precio».</small>
            </summary>
            <div className="ap-acordeon-lista">
              {sinCampo.map((p) => (
                <button key={p.id} type="button" onClick={() => onInspectProduct(p)}>{p.name}</button>
              ))}
            </div>
          </details>
        )}
        {!matrixMin && vista === 'precio' && (
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="sticky left-0 z-10 bg-slate-50 py-2.5 pl-4 sm:pl-5 pr-3 min-w-[140px] sm:min-w-[180px] border-r border-slate-200/70">
                  Producto
                </th>
                <th className="py-2.5 px-2 min-w-[100px]">Estado</th>
                {MONTH_NAMES.map((m, idx) => (
                  <th
                    key={m}
                    className={`py-2.5 px-1.5 text-center font-mono ${
                      idx === CURRENT_MONTH_INDEX
                        ? 'bg-slate-900 text-white font-semibold'
                        : ''
                    }`}
                  >
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {conCalendario.map((p) => {
                const seasonMeta = SEASON_STATUS_META[p.seasonStatus];
                return (
                  <tr
                    key={p.id}
                    onClick={() => onInspectProduct(p)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="sticky left-0 z-10 bg-white py-2.5 pl-4 sm:pl-5 pr-3 font-medium text-slate-900 whitespace-nowrap border-r border-slate-100">
                      {p.name}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span className={`text-xs font-medium ${seasonMeta.textClass}`}>
                        {seasonMeta.shortLabel}
                      </span>
                    </td>
                    {p.monthlyCalendar.map((stage, idx) => {
                      const stageMeta = MONTH_STAGE_META[stage];
                      return (
                        <td key={idx} className="p-1 text-center">
                          <div
                            title={`${p.name} — ${MONTH_NAMES[idx]}: ${stageMeta.label}`}
                            className={`h-6 rounded flex items-center justify-center font-mono text-xs ${stageMeta.cellClass} ${
                              idx === CURRENT_MONTH_INDEX
                                ? 'ring-1 ring-slate-900'
                                : ''
                            }`}
                          >
                            {stage === 'pico'
                              ? '▼'
                              : stage === 'cosecha'
                                ? '↓'
                                : stage === 'siembra'
                                  ? '↑'
                                  : stage === 'reposo'
                                    ? '▲'
                                    : '·'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        )}
        {!matrixMin && vista === 'precio' && sinCalendarioTodos.length > 0 && (
          <details className="ap-acordeon border-t border-slate-200">
            <summary>
              <span>Productos sin calendario de precios</span>
              <small>{sinCalendarioTodos.length} productos sin serie mensual en el SIPSA</small>
            </summary>
            <div className="ap-acordeon-lista">
              {sinCalendarioTodos.map((p) => (
                <button key={p.id} type="button" onClick={() => onInspectProduct(p)}>
                  {p.name}
                </button>
              ))}
            </div>
          </details>
        )}
      </section>
    </div>
  );
}
