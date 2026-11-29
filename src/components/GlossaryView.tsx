import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  Scale,
  Search,
  X,
} from 'lucide-react';
import type { AgriculturalProduct, MarketSector } from '../types/market.ts';
import {
  computeIndividualPrice,
  formatCurrency,
  pricePerPound,
} from '../utils/formatters.ts';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import {
  MinimizeWindowButton,
  useWindowMinimized,
} from './WindowControls.tsx';

type GlossaryCategory =
  | 'Todos'
  | 'Precios y Márgenes'
  | 'Empaques de Central'
  | 'Unidades en Colombia'
  | 'Calidad y Cosecha';

interface GlossaryTerm {
  id: string;
  term: string;
  category: Exclude<GlossaryCategory, 'Todos'>;
  shortRef: string;
  definition: string;
  practicalExample: string;
  formulaOrSpec?: string;
  sectors: MarketSector[];
}

interface GlossaryViewProps {
  sector?: MarketSector;
  products: AgriculturalProduct[];
  onInspectProduct?: (product: AgriculturalProduct) => void;
}

const ALL_CATEGORIES: GlossaryCategory[] = [
  'Todos',
  'Precios y Márgenes',
  'Empaques de Central',
  'Unidades en Colombia',
  'Calidad y Cosecha',
];

const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'precio-mayorista-empaque',
    term: 'Precio Mayorista Empaque',
    category: 'Precios y Márgenes',
    shortRef: 'Unidad de transacción en central',
    definition:
      'Es el valor total en pesos colombianos (COP) al que se negocia la unidad física mínima de despacho dentro de una central mayorista (por ejemplo, un bulto de 50 kg o una canastilla de 20 kg), sin fraccionar por kilos sueltos.',
    practicalExample:
      'Si la papa sabanera cotiza a $3.200/kg al por mayor y su empaque estándar es un bulto de 50 kg, el Precio Mayorista Empaque es $160.000.',
    formulaOrSpec: 'Precio Empaque = Precio Mayorista/kg × Peso neto del empaque (kg)',
    sectors: ['mayorista', 'tendero'],
  },
  {
    id: 'precio-mayorista-kg',
    term: 'Precio Mayorista por Kilogramo y Libra',
    category: 'Precios y Márgenes',
    shortRef: 'Referencia estandarizada',
    definition:
      'Valor unitario normalizado por kilogramo (1.000 g) o libra colombiana (500 g) calculado a partir de la cotización del empaque mayorista. Permite comparar productos con empaques distintos sobre una misma base.',
    practicalExample:
      'Sirve para saber si una canastilla de 15 kg de aguacate resulta más competitiva por kilo frente a una caja de 20 kg.',
    formulaOrSpec: '1 kg = 2 libras colombianas (500 g c/u)',
    sectors: ['mayorista', 'tendero'],
  },
  {
    id: 'precio-consumidor-final',
    term: 'Precio Consumidor Final',
    category: 'Precios y Márgenes',
    shortRef: 'Punto de venta al detal',
    definition:
      'Precio promedio al que el hogar colombiano adquiere el alimento en supermercados, fruvers, carnicerías, pescaderías o tiendas de barrio, tras incorporar transporte urbano, selección y venta al por menor.',
    practicalExample:
      'En tiendas de barrio y plazas locales suele expresarse por libra (500 g), medio kilo o unidad.',
    sectors: ['mayorista', 'tendero', 'consumidor'],
  },
  {
    id: 'brecha-comercial',
    term: 'Brecha Comercial y Margen de Tienda',
    category: 'Precios y Márgenes',
    shortRef: 'Margen de intermediación',
    definition:
      'Diferencia porcentual y absoluta en COP entre el costo de compra en central mayorista y el precio de venta al consumidor final. Permite estimar el margen bruto para cubrir flete urbano, merma y operación.',
    practicalExample:
      'Las hojas verdes y frutas delicadas suelen requerir márgenes más altos (+40% a +65%) por su merma rápida frente a granos secos (+18% a +30%).',
    formulaOrSpec: 'Margen (%) = ((Venta - Compra) ÷ Compra) × 100',
    sectors: ['mayorista', 'tendero'],
  },
  {
    id: 'brecha-regional',
    term: 'Brecha Regional y Arbitraje Logístico',
    category: 'Precios y Márgenes',
    shortRef: 'Diferencial entre ciudades',
    definition:
      'Diferencia de precio de un mismo producto entre plazas de distintas ciudades de Colombia (Bogotá, Medellín, Cali, Barranquilla, Bucaramanga y Pereira). Permite identificar si el sobrecosto obedece al flete terrestre o a escasez local.',
    practicalExample:
      'Un bulto de papa producido en Cundinamarca suele cotizar más económico en Corabastos (Bogotá) que en Granabastos (Barranquilla) por la distancia vial (~985 km).',
    sectors: ['mayorista'],
  },
  {
    id: 'valor-promedio-individual',
    term: 'Valor Promedio Individual',
    category: 'Precios y Márgenes',
    shortRef: 'Estimación por pieza',
    definition:
      'Costo aproximado de una sola unidad comercial (un aguacate, una piña, una mazorca o un plátano) calculado a partir del peso promedio de cada pieza y su precio vigente por kilogramo o libra.',
    practicalExample:
      'Si el tomate chonto está a $4.600/kg ($2.300/lb) y cada unidad pesa alrededor de 130 g, el valor estimado por tomate es de ~$600.',
    formulaOrSpec: 'Valor individual = Precio/kg × (Peso promedio en gramos ÷ 1.000)',
    sectors: ['mayorista', 'tendero', 'consumidor'],
  },
  {
    id: 'regresion-lineal-7d',
    term: 'Proyección Lineal (7 días)',
    category: 'Precios y Márgenes',
    shortRef: 'Tendencia estadística',
    definition:
      'Modelo de regresión lineal simple sobre los últimos 30 días de cotización para estimar la dirección tendencial de los próximos 7 días. Es una referencia estadística de inercia reciente y no sustituye choques climáticos o paros viales.',
    practicalExample:
      'Una pendiente negativa indica presión bajista reciente por mayor ingreso de carga a las centrales.',
    sectors: ['mayorista'],
  },
  {
    id: 'canastilla-plastica',
    term: 'Canastilla Plástica Agrícola (6 kg – 22 kg)',
    category: 'Empaques de Central',
    shortRef: 'Frutas, hortalizas y cárnicos',
    definition:
      'Contenedor plástico ventilado, rígido y apilable usado en Colombia para evitar el aplastamiento de frutas, verduras, pollo y pescado con hielo. Sus pesos más frecuentes son 6, 8, 10, 12, 15, 16, 20 y 22 kg según la densidad del producto.',
    practicalExample:
      'Mora y fresa usan canastillas bajas de 6–8 kg; mango, tomate y pollo en canal suelen despacharse en canastillas de 16–20 kg.',
    sectors: ['mayorista', 'tendero'],
  },
  {
    id: 'bulto-costales',
    term: 'Bulto o Costal (30 kg – 50 kg)',
    category: 'Empaques de Central',
    shortRef: 'Tubérculos, granos y raíces',
    definition:
      'Saco de polipropileno tejido o fique empleado tradicionalmente para cultivos resistentes de alto volumen. En Colombia el estándar clásico de papa, yuca, arroz y fríjol seco es el bulto de 50 kg (equivalente a 4 arrobas), aunque algunas hortalizas usan bultos de 30 o 40 kg.',
    practicalExample:
      'Un bulto de papa criolla o yuca equivale a 50 kg netos (100 libras colombianas); el brócoli o repollo suele comercializarse en bulto/bolsa de 30–40 kg.',
    sectors: ['mayorista', 'tendero'],
  },
  {
    id: 'caja-termica-carton',
    term: 'Caja de Cartón y Caja Térmica (12 kg – 20 kg)',
    category: 'Empaques de Central',
    shortRef: 'Cadena de frío y exportación',
    definition:
      'Empaque cerrado para productos que exigen protección mecánica o control estricto de temperatura. Las cajas térmicas de icopor o cartón parafinado de 15 kg conservan cortes de res, cerdo o filetes de pescado refrigerados.',
    practicalExample:
      'Postas al vacío de res o cerdo (15 kg), filete de tilapia o banano de exportación (15–20 kg).',
    sectors: ['mayorista'],
  },
  {
    id: 'atado-rueda-racimo',
    term: 'Atado, Rueda y Racimo (12 kg – 25 kg)',
    category: 'Empaques de Central',
    shortRef: 'Hortalizas de hoja y musáceas',
    definition:
      'Agrupación amarrada sin contenedor rígido. El «atado» agrupa manojos de cilantro, espinaca o cebolla larga; el «racimo» o bolsa de 25 kg aplica para plátano hartón; y la «rueda» se usa en tallos largos o panela/ahuyama según plaza.',
    practicalExample:
      'Cilantro y espinaca en atado/bulto de 12 kg; plátano hartón en bolsa o racimo de 25 kg.',
    sectors: ['mayorista', 'tendero'],
  },
  {
    id: 'libra-colombiana',
    term: 'Libra Colombiana (500 gramos)',
    category: 'Unidades en Colombia',
    shortRef: 'Estándar comercial nacional',
    definition:
      'A diferencia de la libra inglesa/estadounidense (453,6 g), en el comercio agroalimentario de Colombia 1 libra equivale exactamente a 500 gramos (medio kilogramo). Es la unidad más común para hacer mercado en tiendas, fruvers y plazas.',
    practicalExample:
      'Si el precio por kilo es $6.000/kg, una libra colombiana cuesta exactamente $3.000.',
    formulaOrSpec: '1 libra (CO) = 500 g = 0,5 kg | 1 kg = 2 libras',
    sectors: ['mayorista', 'tendero', 'consumidor'],
  },
  {
    id: 'kilogramo-hogar',
    term: 'Kilogramo y Media Libra en tu Mercado',
    category: 'Unidades en Colombia',
    shortRef: 'Conversión rápida para comprar',
    definition:
      'Un kilogramo equivale a 1.000 gramos, es decir, exactamente 2 libras colombianas. La media libra corresponde a 250 gramos (un cuarto de kilo) y suele usarse para hierbas, ajíes, champiñones o porciones pequeñas.',
    practicalExample:
      'Si la libra está a $2.400, el kilogramo cuesta $4.800 y la media libra cuesta $1.200.',
    formulaOrSpec: '1 kg = 2 libras (1.000 g) | 1/2 lb = 250 g',
    sectors: ['consumidor'],
  },
  {
    id: 'arroba-colombia',
    term: 'Arroba (@ = 12,5 kg)',
    category: 'Unidades en Colombia',
    shortRef: '25 libras colombianas',
    definition:
      'Medida tradicional de peso muy vigente en fincas, plazas regionales y negociaciones de café, granos, papa y panela. Equivale a exactamente 12,5 kilogramos o 25 libras colombianas (la cuarta parte de un bulto de 50 kg).',
    practicalExample:
      'Cuando un productor habla de «4 arrobas», se refiere a un bulto estándar de 50 kg.',
    formulaOrSpec: '1 arroba (@) = 12,5 kg = 25 lb | 4 arrobas = 1 bulto (50 kg)',
    sectors: ['mayorista', 'tendero'],
  },
  {
    id: 'carga-colombia',
    term: 'Carga (125 kg o 10 arrobas)',
    category: 'Unidades en Colombia',
    shortRef: 'Unidad rural de cosecha',
    definition:
      'Medida mayorista usada en zonas rurales y centros de acopio (especialmente en Boyacá, Cundinamarca, Nariño y Antioquia) para papa, maíz, fríjol y café pergamino. Equivale tradicionalmente a 125 kg (2 bultos de 62,5 kg o 2,5 bultos de 50 kg, es decir, 10 arrobas).',
    practicalExample:
      'Una carga de papa a $350.000 equivale a $2.800 por kilogramo.',
    formulaOrSpec: '1 carga = 125 kg = 10 arrobas = 250 libras colombianas',
    sectors: ['mayorista'],
  },
  {
    id: 'kilogramo-tonelada',
    term: 'Kilogramo (kg) y Tonelada Métrica (t)',
    category: 'Unidades en Colombia',
    shortRef: 'Base técnica SIPSA / DANE',
    definition:
      'El kilogramo es la unidad base oficial de reporte estadístico en centrales mayoristas colombianas (SIPSA-DANE). Para grandes despachos intermunicipales se usa la tonelada métrica (1.000 kg = 20 bultos de 50 kg).',
    practicalExample:
      'Los fletes entre centrales se estiman multiplicando la tarifa por kilogramo o por tonelada transportada.',
    sectors: ['mayorista'],
  },
  {
    id: 'etapas-cosecha',
    term: 'Estados de Cosecha (Pico, Activa, Siembra, Reposo)',
    category: 'Calidad y Cosecha',
    shortRef: 'Ciclo productivo anual',
    definition:
      'Calendario de precios: se construye con los precios mensuales del SIPSA-DANE. «Precio más bajo» marca los meses en que el producto suele estar más barato frente a su promedio del año, y «Precio más alto» los más caros. No es un calendario agronómico de siembra y cosecha',
    practicalExample:
      'Comprar frutas y verduras en meses de pico permite encontrar mejor sabor, frescura y precios más bajos.',
    sectors: ['mayorista', 'tendero', 'consumidor'],
  },
  {
    id: 'frescura-conservacion-hogar',
    term: 'Duración y Frescura en Casa',
    category: 'Calidad y Cosecha',
    shortRef: 'Cuidado de alimentos',
    definition:
      'Tiempo estimado que conserva su frescura y textura un alimento después de comprarlo, junto con recomendaciones simples sobre dónde guardarlo (despensa fresca y seca o nevera).',
    practicalExample:
      'El banano, el aguacate verde y el tomate se maduran mejor fuera de la nevera; las hojas verdes, fresas y carnes deben ir refrigeradas.',
    sectors: ['consumidor'],
  },
  {
    id: 'indice-disponibilidad',
    term: 'Índice de Disponibilidad de Cosecha (0 – 100%)',
    category: 'Calidad y Cosecha',
    shortRef: 'Abastecimiento en centrales',
    definition:
      'Indicador sintético del volumen diario de ingreso del producto a las principales centrales de abasto respecto a su capacidad normal de temporada. Valores altos (75–100%) suelen acompañarse de estabilidad o bajas de precio.',
    practicalExample:
      'Un índice inferior a 45% advierte oferta restringida por clima o fin de ciclo.',
    sectors: ['mayorista'],
  },
  {
    id: 'grados-brix-calidad',
    term: 'Grados Brix (°Bx) y Calibre Comercial',
    category: 'Calidad y Cosecha',
    shortRef: 'Parámetros de calidad',
    definition:
      'Los grados Brix miden el porcentaje de sólidos solubles (principalmente azúcares) en frutas como mango, piña o fresa, indicando dulzor y madurez. El calibre define el rango de diámetro o peso por unidad exigido para categoría Primera o Extra.',
    practicalExample:
      'Una piña Oro Miel con ≥14 °Bx garantiza sabor dulce listo para consumo.',
    sectors: ['mayorista'],
  },
  {
    id: 'conservacion-vida-anaquel',
    term: 'Temperatura Óptima, Humedad y Vida de Anaquel',
    category: 'Calidad y Cosecha',
    shortRef: 'Poscosecha y cadena de frío',
    definition:
      'Parámetros técnicos de almacenamiento para minimizar merma: temperatura en °C (refrigeración estricta de 0–4 °C para carnes y pescados; 7–13 °C para frutas tropicales), humedad relativa (%) y días estimados de vida útil comercial.',
    practicalExample:
      'Mantener el aguacate Hass por debajo de 5 °C puede causar daño por frío; su rango óptimo es 5–7 °C.',
    sectors: ['mayorista', 'tendero'],
  },
];

interface EquivalenceRow {
  unit: string;
  kg: string;
  pounds: string;
  typicalUse: string;
  factorKg: number;
  sectors: MarketSector[];
}

const STANDARD_EQUIVALENCES: EquivalenceRow[] = [
  {
    unit: 'Media libra colombiana',
    kg: '0,25 kg',
    pounds: '0,5 lb',
    typicalUse: 'Porciones pequeñas de hierbas, ajíes, champiñones o frutas',
    factorKg: 0.25,
    sectors: ['consumidor'],
  },
  {
    unit: 'Libra colombiana',
    kg: '0,5 kg',
    pounds: '1 lb',
    typicalUse: 'Venta al detal en tiendas, fruvers y carnicerías',
    factorKg: 0.5,
    sectors: ['mayorista', 'tendero', 'consumidor'],
  },
  {
    unit: 'Kilogramo estándar',
    kg: '1,0 kg',
    pounds: '2 lb',
    typicalUse: 'Referencia común en supermercados, plazas y mayoristas',
    factorKg: 1,
    sectors: ['mayorista', 'tendero', 'consumidor'],
  },
  {
    unit: 'Dos kilogramos',
    kg: '2,0 kg',
    pounds: '4 lb',
    typicalUse: 'Mercado familiar semanal de papa, yuca, plátano o frutas',
    factorKg: 2,
    sectors: ['consumidor'],
  },
  {
    unit: 'Canastilla pequeña',
    kg: '8,0 kg',
    pounds: '16 lb',
    typicalUse: 'Frutas blandas (mora, fresa, uchuva, champiñón)',
    factorKg: 8,
    sectors: ['mayorista', 'tendero'],
  },
  {
    unit: 'Arroba (@)',
    kg: '12,5 kg',
    pounds: '25 lb',
    typicalUse: 'Negociación rural y surtido mediano (café, grano, papa)',
    factorKg: 12.5,
    sectors: ['mayorista', 'tendero'],
  },
  {
    unit: 'Caja térmica / Posta',
    kg: '15,0 kg',
    pounds: '30 lb',
    typicalUse: 'Cortes de res, cerdo al vacío y filetes de pescado',
    factorKg: 15,
    sectors: ['mayorista', 'tendero'],
  },
  {
    unit: 'Canastilla estándar',
    kg: '20,0 kg',
    pounds: '40 lb',
    typicalUse: 'Tomate, aguacate, cítricos, mango y pollo en canal',
    factorKg: 20,
    sectors: ['mayorista', 'tendero'],
  },
  {
    unit: 'Bulto estándar',
    kg: '50,0 kg',
    pounds: '100 lb',
    typicalUse: 'Papa, yuca, arroz, fríjol y granos secos (4 arrobas)',
    factorKg: 50,
    sectors: ['mayorista', 'tendero'],
  },
  {
    unit: 'Carga rural',
    kg: '125,0 kg',
    pounds: '250 lb',
    typicalUse: 'Acopio en finca (10 arrobas = 2,5 bultos de 50 kg)',
    factorKg: 125,
    sectors: ['mayorista'],
  },
];

export function GlossaryView({
  sector = 'mayorista',
  products,
  onInspectProduct,
}: GlossaryViewProps) {
  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const theme = SECTOR_THEME[sector];

  const [categoryFilter, setCategoryFilter] =
    useState<GlossaryCategory>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [sampleProductId, setSampleProductId] = useState<string>(
    products[0]?.id ?? ''
  );
  const [customKgPrice, setCustomKgPrice] = useState<string>(
    String(
      isConsumer
        ? (products[0]?.retailPrice ?? 7000)
        : (products[0]?.wholesalePrice ?? 5000)
    )
  );
  const [calcMin, toggleCalcMin] = useWindowMinimized('glossary_calc');
  const [termsMin, toggleTermsMin] = useWindowMinimized('glossary_terms');
  const [equivMin, toggleEquivMin] = useWindowMinimized('glossary_equiv');
  const [packMin, togglePackMin] = useWindowMinimized('glossary_pack');

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === sampleProductId) ?? products[0] ?? null,
    [products, sampleProductId]
  );

  useEffect(() => {
    setCategoryFilter('Todos');
    if (selectedProduct) {
      setCustomKgPrice(
        String(
          isConsumer ? selectedProduct.retailPrice : selectedProduct.wholesalePrice
        )
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sector]);

  const numericKgPrice = useMemo(() => {
    const parsed = Number(customKgPrice);
    if (!Number.isFinite(parsed) || parsed <= 0) return 0;
    return parsed;
  }, [customKgPrice]);

  const sectorTerms = useMemo(
    () => GLOSSARY_TERMS.filter((item) => item.sectors.includes(sector)),
    [sector]
  );

  const availableCategories = useMemo(() => {
    const present = new Set(sectorTerms.map((t) => t.category));
    return ALL_CATEGORIES.filter(
      (cat) => cat === 'Todos' || present.has(cat)
    );
  }, [sectorTerms]);

  const filteredTerms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectorTerms.filter((item) => {
      if (categoryFilter !== 'Todos' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q) ||
        item.practicalExample.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.shortRef.toLowerCase().includes(q)
      );
    });
  }, [sectorTerms, categoryFilter, searchQuery]);

  const sectorEquivalences = useMemo(
    () => STANDARD_EQUIVALENCES.filter((row) => row.sectors.includes(sector)),
    [sector]
  );

  // Summarize real packaging distribution across current AgroPulso catalog
  const catalogPackagingSummary = useMemo(() => {
    if (isConsumer) return [];
    const groups = new Map<
      string,
      { label: string; count: number; sample: AgriculturalProduct }
    >();
    for (const p of products) {
      const key = p.wholesaleMinUnit;
      const existing = groups.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        groups.set(key, { label: key, count: 1, sample: p });
      }
    }
    return [...groups.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [products, isConsumer]);

  const handleSelectSampleProduct = (id: string) => {
    setSampleProductId(id);
    const match = products.find((p) => p.id === id);
    if (match) {
      setCustomKgPrice(
        String(isConsumer ? match.retailPrice : match.wholesalePrice)
      );
    }
  };

  const calculatorCards = useMemo(() => {
    if (isConsumer) {
      const indiv =
        selectedProduct?.individualUnit && numericKgPrice > 0
          ? computeIndividualPrice(numericKgPrice, selectedProduct.individualUnit)
          : null;
      const cards: Array<{
        label: string;
        factor: number;
        customVal?: number;
        highlight?: boolean;
      }> = [
        { label: 'Media libra (250 g)', factor: 0.25 },
        {
          label: 'Libra colombiana (500 g)',
          factor: 0.5,
          customVal: pricePerPound(numericKgPrice),
          highlight: true,
        },
        { label: 'Kilogramo (1 kg)', factor: 1 },
        { label: '2 kilogramos (4 lb)', factor: 2 },
      ];
      if (indiv !== null && selectedProduct?.individualUnit) {
        cards.push({
          label: `1 ${selectedProduct.individualUnit.label} (~${selectedProduct.individualUnit.avgGrams} g)`,
          factor: 0,
          customVal: indiv,
        });
      }
      return cards;
    }

    if (isTendero) {
      return [
        {
          label: 'Libra (500 g)',
          factor: 0.5,
          customVal: pricePerPound(numericKgPrice),
        },
        { label: 'Kilogramo (1 kg)', factor: 1 },
        { label: 'Arroba (12,5 kg)', factor: 12.5 },
        {
          label: selectedProduct
            ? `${selectedProduct.wholesaleMinUnit.split(' ')[0]} (${selectedProduct.wholesalePackKg} kg)`
            : 'Canastilla (20 kg)',
          factor: selectedProduct?.wholesalePackKg ?? 20,
          highlight: true,
        },
        { label: 'Bulto (50 kg)', factor: 50 },
      ];
    }

    return [
      {
        label: 'Libra (500 g)',
        factor: 0.5,
        customVal: pricePerPound(numericKgPrice),
      },
      { label: 'Kilogramo (1 kg)', factor: 1 },
      { label: 'Arroba (12,5 kg)', factor: 12.5 },
      {
        label: selectedProduct
          ? `${selectedProduct.wholesaleMinUnit.split(' ')[0]} (${selectedProduct.wholesalePackKg} kg)`
          : 'Canastilla (20 kg)',
        factor: selectedProduct?.wholesalePackKg ?? 20,
        highlight: true,
      },
      { label: 'Bulto (50 kg)', factor: 50 },
      { label: 'Carga (125 kg)', factor: 125 },
    ];
  }, [isConsumer, isTendero, selectedProduct, numericKgPrice]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header + Search + Category Tabs */}
      <section
        className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 ${theme.sectionBorderClass}`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="space-y-1 max-w-2xl">
            <div
              className={`flex items-center gap-2 text-xs font-medium ${theme.textClass}`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>
                {isConsumer
                  ? 'Guía práctica para compradores · Mercado colombiano'
                  : isTendero
                    ? 'Guía comercial para tenderos · Mercado colombiano'
                    : 'Referencia técnica · Mercado colombiano'}
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
              {isConsumer
                ? 'Guía de Medidas, Precios y Frescura en Casa'
                : 'Diccionario de Términos Agrícolas'}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isConsumer
                ? 'Explicación sencilla de las medidas de peso en Colombia (libra de 500 g, media libra, kilo), precios por unidad y consejos de temporada.'
                : isTendero
                  ? 'Conceptos clave para surtir tu tienda o fruver: costo por empaque, margen de ganancia, empaques de plaza y unidades estándar.'
                  : 'Guía práctica de conceptos de precios, tipos de empaque en centrales de abasto y unidades de peso oficiales en Colombia utilizadas en AgroPulso.'}
            </p>
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isConsumer
                  ? 'Buscar libra, kilo, cosecha...'
                  : 'Buscar término, empaque o unidad...'
              }
              className={`w-full min-h-[42px] pl-8 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 ${theme.ringFocusClass}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full min-w-0 overflow-x-auto no-scrollbar sm:flex-wrap">
            {availableCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat
                    ? theme.activeButtonClass
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
            {filteredTerms.length} de {sectorTerms.length} términos
          </span>
        </div>
      </section>

      {/* Interactive Colombian Unit & Packaging Equivalency Calculator */}
      <section
        className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 ${calcMin ? '' : 'space-y-4'} ${theme.sectionBorderClass}`}
      >
        <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${calcMin ? '' : 'pb-3 border-b border-slate-100'}`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div
                className={`flex items-center gap-2 text-xs font-medium ${theme.textClass}`}
              >
                <Calculator className="w-4 h-4 shrink-0" />
                <span>
                  {isConsumer
                    ? 'Calculadora para tu mercado'
                    : 'Simulador práctico de unidades'}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                {isConsumer
                  ? 'Calcula cuánto pagarías por media libra, libra, kilo o unidad'
                  : isTendero
                    ? 'Conversor de costo por kilogramo a libra, arroba, empaque y bulto'
                    : 'Conversor de precio por kilogramo a libra, arroba, canastilla, bulto y carga'}
              </h3>
            </div>
            <div className="lg:hidden shrink-0">
              <MinimizeWindowButton
                minimized={calcMin}
                onToggle={toggleCalcMin}
                title="Calculadora de medidas"
              />
            </div>
          </div>

          <div className="flex items-start gap-2.5 min-w-0 w-full lg:w-auto">
          {!calcMin && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full lg:w-auto min-w-0">
            {products.length > 0 && (
              <div className="min-w-0">
                <label
                  htmlFor="glossary-sample-product"
                  className="block text-xs text-slate-500 mb-1"
                >
                  {isConsumer
                    ? 'Cargar precio de alimento'
                    : 'Cargar precio mayorista de producto'}
                </label>
                <select
                  id="glossary-sample-product"
                  value={selectedProduct?.id ?? ''}
                  onChange={(e) => handleSelectSampleProduct(e.target.value)}
                  className={`w-full min-w-0 max-w-full min-h-[40px] px-2.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 ${theme.borderFocusClass}`}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (
                      {formatCurrency(
                        isConsumer ? p.retailPrice : p.wholesalePrice
                      )}
                      /kg)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="glossary-kg-input"
                className="block text-xs text-slate-500 mb-1"
              >
                Precio base por kilogramo (COP)
              </label>
              <input
                id="glossary-kg-input"
                type="number"
                min={100}
                step={100}
                value={customKgPrice}
                onChange={(e) => setCustomKgPrice(e.target.value)}
                className={`w-full min-h-[40px] px-3 text-xs font-mono font-semibold bg-slate-50 border border-slate-200 rounded-lg text-slate-900 tabular-nums ${theme.borderFocusClass}`}
              />
            </div>
          </div>
          )}
          <div className="hidden lg:block shrink-0">
            <MinimizeWindowButton
              minimized={calcMin}
              onToggle={toggleCalcMin}
              title="Calculadora de medidas"
            />
          </div>
          </div>
        </div>

        {!calcMin && (
        <div
          className={`grid grid-cols-2 sm:grid-cols-3 gap-3 ${
            calculatorCards.length >= 6
              ? 'lg:grid-cols-6'
              : calculatorCards.length === 5
                ? 'lg:grid-cols-5'
                : 'lg:grid-cols-4'
          }`}
        >
          {calculatorCards.map((item) => {
            const total =
              item.customVal !== undefined
                ? item.customVal
                : Math.round((numericKgPrice * item.factor) / 10) * 10;
            return (
              <div
                key={item.label}
                className={`rounded-lg border p-3 ${
                  item.highlight
                    ? theme.softCardClass
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="text-xs text-slate-500 truncate">
                  {item.label}
                </div>
                <div
                  className={`font-mono text-sm sm:text-base font-bold tabular-nums mt-1 ${
                    item.highlight ? theme.textClass : 'text-slate-900'
                  }`}
                >
                  {formatCurrency(total)}
                </div>
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* Glossary Terms Grid */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className={`px-4 sm:px-5 py-3 flex items-center justify-between gap-2 ${termsMin ? '' : 'border-b border-slate-200'}`}>
          <div className="text-sm font-semibold text-slate-900">
            Glosario de conceptos ({filteredTerms.length})
          </div>
          <MinimizeWindowButton
            minimized={termsMin}
            onToggle={toggleTermsMin}
            title="Términos del diccionario"
          />
        </div>
        {!termsMin && (filteredTerms.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-sm font-medium text-slate-800">
            No encontramos términos que coincidan con «{searchQuery}»
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isConsumer
              ? 'Intenta buscando palabras como libra, kilo, cosecha o frescura.'
              : 'Intenta buscando palabras como empaque, libra, arroba, canastilla, bulto o brecha.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('Todos');
              setSearchQuery('');
            }}
            className="mt-4 px-4 py-2.5 min-h-[44px] text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Ver todos los términos
          </button>
        </div>
      ) : (
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50/40 max-h-[560px] overflow-y-auto">
          {filteredTerms.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                {/* Unboxed metadata kicker (zero pills) */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                  <span className={`font-semibold ${theme.textClass}`}>
                    {item.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.shortRef}</span>
                </div>

                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  {item.term}
                </h3>

                <p className="text-xs text-slate-700 leading-relaxed">
                  {item.definition}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                <p className="text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-900">
                    Ejemplo práctico:{' '}
                  </span>
                  {item.practicalExample}
                </p>

                {item.formulaOrSpec && (
                  <div className="font-mono text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2 tabular-nums break-words overflow-x-auto">
                    {item.formulaOrSpec}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      ))}
      </section>

      {/* Standard Colombian Weights & Packaging Reference Table */}
      <section
        className={`bg-white border border-slate-200 rounded-xl overflow-hidden ${theme.sectionBorderClass}`}
      >
        <div className={`p-4 sm:p-5 ${equivMin ? '' : 'border-b border-slate-200'} flex flex-wrap items-center justify-between gap-2`}>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-2">
              <Scale className={`w-4 h-4 shrink-0 ${theme.textClass}`} />
              {isConsumer
                ? 'Tabla rápida de pesos al comprar en Colombia'
                : 'Tabla estándar de unidades y empaques en Colombia'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isConsumer
                ? 'Equivalencias entre gramos, libras colombianas y kilogramos.'
                : 'Equivalencias oficiales aplicadas en centrales mayoristas y comercio al detal.'}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              1 libra = 500 g exactos
            </span>
            <MinimizeWindowButton
              minimized={equivMin}
              onToggle={toggleEquivMin}
              title="Tabla de equivalencias"
            />
          </div>
        </div>

        {!equivMin && (
          <>
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {sectorEquivalences.map((row) => (
            <div key={row.unit} className="p-3.5 space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {row.unit}
                </span>
                <span className={`font-mono text-xs font-semibold tabular-nums ${theme.textClass}`}>
                  {row.kg} · {row.pounds}
                </span>
              </div>
              <p className="text-xs text-slate-600">{row.typicalUse}</p>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-5">
                  {isConsumer ? 'Medida' : 'Unidad / Empaque'}
                </th>
                <th className="py-2.5 px-4 text-right">Peso (kg)</th>
                <th className="py-2.5 px-4 text-right">Equiv. en libras (500 g)</th>
                <th className="py-2.5 px-5">
                  {isConsumer ? 'Cuándo se usa' : 'Uso habitual en centrales y comercios'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {sectorEquivalences.map((row) => (
                <tr key={row.unit} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-5 font-medium text-slate-900">
                    {row.unit}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {row.kg}
                  </td>
                  <td className={`py-2.5 px-4 text-right font-mono font-semibold tabular-nums ${theme.textClass}`}>
                    {row.pounds}
                  </td>
                  <td className="py-2.5 px-5 text-slate-600">
                    {row.typicalUse}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
          </>
        )}
      </section>

      {/* Live Catalog Packaging Formats Used in AgroPulso (Wholesale & Tendero only) */}
      {!isConsumer && catalogPackagingSummary.length > 0 && (
        <section
          className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 ${packMin ? '' : 'space-y-3'} ${theme.sectionBorderClass}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Empaques mayoristas más frecuentes en el catálogo actual
              </h3>
              {!packMin && (
                <p className="text-xs text-slate-500 mt-0.5">
                  Toca cualquiera para abrir la ficha de un producto representativo y ver su desglose por empaque, kg y libra.
                </p>
              )}
            </div>
            <MinimizeWindowButton
              minimized={packMin}
              onToggle={togglePackMin}
              title="Empaques frecuentes"
            />
          </div>

          {!packMin && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {catalogPackagingSummary.map((entry) => (
              <button
                key={entry.label}
                type="button"
                onClick={() => onInspectProduct?.(entry.sample)}
                className={`text-left border border-slate-200 rounded-lg p-3 min-h-[44px] transition-colors cursor-pointer ${theme.cardHoverClass}`}
              >
                <div className="text-xs font-semibold text-slate-900 truncate">
                  {entry.label}
                </div>
                <div className="text-xs text-slate-500 mt-1 flex items-center justify-between gap-2">
                  <span className="truncate">Ej: {entry.sample.name}</span>
                  <span className={`font-mono tabular-nums font-medium shrink-0 ${theme.textClass}`}>
                    {entry.count} prod.
                  </span>
                </div>
              </button>
            ))}
          </div>
          )}
        </section>
      )}
    </div>
  );
}
