import { useEffect, useState } from 'react';
import TiendasComparador from './TiendasComparador';
import {
  X,
  BellPlus,
  TrendingUp,
  MapPin,
  Thermometer,
  Package,
  ShoppingBag,
  Calendar,
  Apple,
  Utensils,
  RefreshCw,
  Clock,
  Heart,
  Trash2,
} from 'lucide-react';
import type { AgriculturalProduct, MarketSector } from '../types/market.ts';
import {
  CURRENT_MONTH_INDEX,
  MONTH_NAMES,
  MONTH_STAGE_META,
  SEASON_STATUS_META,
  computeIndividualPrice,
  formatCurrency,
  formatPct,
  formatSpreadPct,
  formatTimeAgo,
  pricePerPound,
  etiquetaFuente,
  lineaCorabastos, lineaSipsaDiario, lineaTiendas, lineaTiendasMayor,
} from '../utils/formatters.ts';
import { ProduceVisual } from './ProduceVisual.tsx';
import { SECTOR_THEME } from '../utils/sectorTheme.ts';
import {
  getHealthyRecipesForProduct,
  type HealthyRecipe,
} from '../data/healthyRecipes.ts';
import type { StoredFavoriteRecipe } from '../lib/firebase.ts';

interface SavedFavoriteRecipe {
  recipeKey: string;
  productId: string;
  productName: string;
  recipe: HealthyRecipe;
  savedAt: string;
}

const FAVORITE_RECIPES_STORAGE_KEY = 'agropulso_favorite_recipes_v1';

function buildRecipeKey(productId: string, title: string): string {
  return `${productId}::${title}`;
}

function loadFavoriteRecipes(): SavedFavoriteRecipe[] {
  try {
    const raw = window.localStorage.getItem(FAVORITE_RECIPES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface ProductDetailDrawerProps {
  sector?: MarketSector;
  product: AgriculturalProduct | null;
  onClose: () => void;
  onCreateAlert: (product: AgriculturalProduct) => void;
  onOpenTrends: (product: AgriculturalProduct) => void;
  favoriteRecipes?: StoredFavoriteRecipe[];
  onToggleFavoriteRecipe?: (
    productId: string,
    productName: string,
    recipe: HealthyRecipe
  ) => void;
}

export function ProductDetailDrawer({
  sector = 'mayorista',
  product,
  onClose,
  onCreateAlert,
  onOpenTrends,
  favoriteRecipes: externalFavorites,
  onToggleFavoriteRecipe: externalToggleFavorite,
}: ProductDetailDrawerProps) {
  const [recipeIndex, setRecipeIndex] = useState(0);
  const [recipeTab, setRecipeTab] = useState<'suggested' | 'favorites'>('suggested');
  const [localFavorites, setLocalFavorites] = useState<SavedFavoriteRecipe[]>(
    () => loadFavoriteRecipes()
  );

  const favoriteRecipes = externalFavorites ?? localFavorites;

  useEffect(() => {
    setRecipeIndex(0);
    setRecipeTab('suggested');
  }, [product?.id]);

  useEffect(() => {
    if (externalFavorites) return;
    try {
      window.localStorage.setItem(
        FAVORITE_RECIPES_STORAGE_KEY,
        JSON.stringify(localFavorites)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [localFavorites, externalFavorites]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const isConsumer = sector === 'consumidor';
  const isTendero = sector === 'tendero';
  const isMayorista = sector === 'mayorista';
  const theme = SECTOR_THEME[sector];
  const healthyRecipes = getHealthyRecipesForProduct(
    product.id,
    product.name,
    product.category
  );
  const activeRecipe = healthyRecipes[recipeIndex % healthyRecipes.length];
  const activeRecipeKey = activeRecipe
    ? buildRecipeKey(product.id, activeRecipe.title)
    : '';
  const isActiveRecipeFavorite = favoriteRecipes.some(
    (fav) => fav.recipeKey === activeRecipeKey
  );

  const handleToggleFavorite = (
    targetProductId: string,
    targetProductName: string,
    recipe: HealthyRecipe
  ) => {
    if (externalToggleFavorite) {
      externalToggleFavorite(targetProductId, targetProductName, recipe);
      return;
    }
    const key = buildRecipeKey(targetProductId, recipe.title);
    setLocalFavorites((prev) => {
      const exists = prev.some((f) => f.recipeKey === key);
      if (exists) {
        return prev.filter((f) => f.recipeKey !== key);
      }
      return [
        {
          recipeKey: key,
          productId: targetProductId,
          productName: targetProductName,
          recipe,
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  const seasonMeta = SEASON_STATUS_META[product.seasonStatus];
  const spreadAbs = product.retailPrice - product.wholesalePrice;
  const spreadPct = formatSpreadPct(product.wholesalePrice, product.retailPrice);
  const wholesaleBoxTotal = product.wholesalePrice * product.wholesalePackKg;
  const wholesalePound = pricePerPound(product.wholesalePrice);
  const retailPound = pricePerPound(product.retailPrice);
  const individualRetail = computeIndividualPrice(
    product.retailPrice,
    product.individualUnit
  );
  const individualWholesale = computeIndividualPrice(
    product.wholesalePrice,
    product.individualUnit
  );

  const nutritionBlock = product.nutrition.sinDato ? (
    <div className="ap-sin-dato-bloque">
      <strong>Sin dato nutricional</strong>
      <span>
        Este producto no aparece en la Tabla de Composición de Alimentos Colombianos 2015 del ICBF, o solo aparece
        cocido o procesado. Preferimos no mostrar valores de otro alimento.
      </span>
    </div>
  ) : (
    <div className="border-t border-slate-200 pt-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-1.5">
          <Apple className={`w-4 h-4 ${theme.textClass}`} />
          Información nutricional
        </h3>
        <span className="text-xs text-slate-500">
          {product.nutrition.servingBasis}
        </span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        <div className="border border-slate-200 rounded-lg p-2.5 text-center">
          <div className="text-xs text-slate-500">Energía</div>
          <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
            {product.nutrition.caloriesKcal}
          </div>
          <div className="text-xs text-slate-400">kcal</div>
        </div>
        <div className="border border-slate-200 rounded-lg p-2.5 text-center">
          <div className="text-xs text-slate-500">Proteína</div>
          <div className={`font-mono text-sm font-semibold ${theme.textClass} tabular-nums mt-0.5`}>
            {product.nutrition.proteinG.toFixed(1)} g
          </div>
          <div className="text-xs text-slate-400">macro</div>
        </div>
        <div className="border border-slate-200 rounded-lg p-2.5 text-center">
          <div className="text-xs text-slate-500">Carbohidr.</div>
          <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
            {product.nutrition.carbsG.toFixed(1)} g
          </div>
          <div className="text-xs text-slate-400">macro</div>
        </div>
        <div className="border border-slate-200 rounded-lg p-2.5 text-center">
          <div className="text-xs text-slate-500">Fibra</div>
          <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
            {product.nutrition.fiberG == null ? 'sin dato' : `${product.nutrition.fiberG.toFixed(1)} g`}
          </div>
          <div className="text-xs text-slate-400">dietaria</div>
        </div>
        <div className="border border-slate-200 rounded-lg p-2.5 text-center">
          <div className="text-xs text-slate-500">Grasa</div>
          <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
            {product.nutrition.fatG.toFixed(1)} g
          </div>
          <div className="text-xs text-slate-400">total</div>
        </div>
      </div>

      {product.nutrition.highlightNutrients.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {product.nutrition.highlightNutrients.map((hn) => (
            <div
              key={hn.name}
              className="bg-slate-50 border border-slate-200/80 rounded-lg p-2.5"
            >
              <div className="text-xs text-slate-500 truncate">
                {hn.name}
              </div>
              <div className="font-mono text-xs font-semibold text-slate-900 mt-0.5 tabular-nums">
                {hn.amount}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-600 leading-relaxed">
        {product.nutrition.nutritionalSummary}
      </p>
    </div>
  );

  const healthyRecipeBlock = activeRecipe && (
    <div className="border-t border-slate-200 pt-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-1.5">
            <Utensils className={`w-4 h-4 ${theme.textClass}`} />
            Sugerencias saludables de consumo
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Recetas integradas en la app sin costos de API · Guarda tus favoritas en este dispositivo
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg max-w-full overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setRecipeTab('suggested')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              recipeTab === 'suggested'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Para este alimento
          </button>
          <button
            type="button"
            onClick={() => setRecipeTab('favorites')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              recipeTab === 'favorites'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Heart
              className={`w-3 h-3 ${
                favoriteRecipes.length > 0
                  ? 'fill-rose-500 text-rose-600'
                  : 'text-slate-500'
              }`}
            />
            Favoritas ({favoriteRecipes.length})
          </button>
        </div>
      </div>

      {recipeTab === 'suggested' ? (
        <div className={`border rounded-xl p-4 space-y-3 ${theme.softCardClass}`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h4 className={`text-sm font-semibold ${theme.textDarkClass}`}>
                {activeRecipe.title}
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                {activeRecipe.benefit}
              </p>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-xs text-slate-700 tabular-nums shrink-0">
              <span className="inline-flex items-center gap-1 bg-white/90 border border-slate-200 rounded-md px-2 py-0.5">
                <Clock className="w-3 h-3" />
                {activeRecipe.prepTime}
              </span>
              <span className="bg-white/90 border border-slate-200 rounded-md px-2 py-0.5">
                {activeRecipe.caloriesApprox}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
            <div className="bg-white/85 border border-slate-200/80 rounded-lg p-3">
              <div className="font-semibold text-slate-900 mb-1.5">
                Ingredientes
              </div>
              <ul className="space-y-1 text-slate-700 list-disc list-inside">
                {activeRecipe.ingredients.map((ing) => (
                  <li key={ing}>{ing}</li>
                ))}
              </ul>
            </div>
            <div className="bg-white/85 border border-slate-200/80 rounded-lg p-3">
              <div className="font-semibold text-slate-900 mb-1.5">
                Preparación rápida
              </div>
              <ol className="space-y-1 text-slate-700 list-decimal list-inside">
                {activeRecipe.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                handleToggleFavorite(product.id, product.name, activeRecipe)
              }
              aria-pressed={isActiveRecipeFavorite}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isActiveRecipeFavorite
                  ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  isActiveRecipeFavorite
                    ? 'fill-rose-500 text-rose-600'
                    : 'text-slate-500'
                }`}
              />
              {isActiveRecipeFavorite ? 'Guardada en favoritas' : 'Guardar favorita'}
            </button>

            {healthyRecipes.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setRecipeIndex((prev) => (prev + 1) % healthyRecipes.length)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Otra receta ({(recipeIndex % healthyRecipes.length) + 1}/
                {healthyRecipes.length})
              </button>
            )}
          </div>
        </div>
      ) : favoriteRecipes.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-xl p-5 text-center text-xs text-slate-600 space-y-1.5">
          <p className="font-medium text-slate-800">
            Aún no has guardado recetas favoritas
          </p>
          <p>
            Pulsa «Guardar favorita» en cualquier sugerencia saludable para conservarla localmente en tu dispositivo.
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {favoriteRecipes.map((fav) => (
            <div
              key={fav.recipeKey}
              className="border border-slate-200 bg-slate-50/70 rounded-xl p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className={`text-xs font-semibold uppercase tracking-wide ${theme.textClass}`}>
                    {fav.productName}
                  </div>
                  <h4 className="text-xs sm:text-sm font-semibold text-slate-900 mt-0.5">
                    {fav.recipe.title}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {fav.recipe.benefit} ·{' '}
                    <span className="font-mono">{fav.recipe.prepTime}</span> ·{' '}
                    <span className="font-mono">{fav.recipe.caloriesApprox}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleToggleFavorite(fav.productId, fav.productName, fav.recipe)
                  }
                  aria-label={`Quitar ${fav.recipe.title} de favoritas`}
                  className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-xs text-slate-700 bg-white border border-slate-200/80 rounded-lg p-2.5 space-y-1">
                <div>
                  <span className="font-semibold text-slate-900">Ingredientes: </span>
                  {fav.recipe.ingredients.join(' · ')}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Pasos: </span>
                  {fav.recipe.steps.join(' ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-slate-900/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        className="w-full sm:max-w-xl bg-white max-h-[92vh] sm:max-h-full sm:h-full rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-slate-200 overflow-y-auto flex flex-col pb-safe"
        onClick={(e) => e.stopPropagation()}
        aria-label={
          isConsumer
            ? `Guía de compra de ${product.name}`
            : `Ficha técnica de ${product.name}`
        }
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-white sticky top-0 z-20">
          <span className="w-10 h-1 bg-slate-300 rounded-full" aria-hidden="true" />
        </div>

        {/* Top bar */}
        <div className={`sticky top-0 sm:top-0 z-10 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4 ${theme.sectionBorderClass}`}>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 min-w-0">
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-xs font-semibold shrink-0 ${theme.badgeClass}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${theme.dotClass}`} aria-hidden="true" />
                {theme.label}
              </span>
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              {isMayorista ? (
                <span className="italic truncate">
                  {product.characteristics.botanicalName}
                </span>
              ) : isTendero ? (
                <span className="truncate">Variedad {product.variety}</span>
              ) : (
                <span className={`font-medium ${seasonMeta.textClass}`}>
                  {seasonMeta.shortLabel}
                </span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 truncate mt-0.5">
              {product.name}{product.verified ? <span className="ap-sindato is-ok">SIPSA · {product.sipsaName}</span> : <span className="ap-sindato">sin dato oficial</span>}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Cerrar ficha"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
          {/* Hero visual + season status */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
            <div className="sm:col-span-5">
              <ProduceVisual product={product} size="lg" className="h-full" />
            </div>
            <div className="sm:col-span-7 flex flex-col justify-between gap-3 py-1">
              <div>
                <div className={`text-xs font-semibold ${seasonMeta.textClass}`}>
                  {seasonMeta.label}
                </div>
                <p className="text-sm font-medium text-slate-900 mt-0.5">
                  {product.seasonWindow}
                </p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {product.upcomingEstimate ?? seasonMeta.description}
                </p>
              </div>
              {isConsumer ? (
                <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                  <span className="font-medium text-slate-900">Variedad: </span>
                  {product.variety}
                </div>
              ) : (
                <div className={`pt-2 border-t border-slate-100 ${product.supplyVolumeIndex < 0 ? 'hidden' : ''}`}>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span>
                      {isTendero
                        ? 'Abastecimiento en plaza'
                        : 'Disponibilidad actual de cosecha'}
                    </span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {product.supplyVolumeIndex}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${theme.progressBarClass}`}
                      style={{ width: `${product.supplyVolumeIndex}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Price comparison */}
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {isConsumer
                ? 'Precio de referencia para tu hogar'
                : isTendero
                  ? 'Precios de surtido, venta sugerida y margen'
                  : 'Comparativa de precios (kg, libra y unidad)'}
            </h3>

            {isConsumer ? (
              <><div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 border rounded-lg p-4 ${theme.softCardClass}`}>
                <div>
                  <div className="text-xs text-slate-600">Por libra (500 g)</div>
                  <div className={`font-mono text-2xl font-semibold ${theme.textClass} tabular-nums mt-1`}>
                    {formatCurrency(retailPound)}
                    <span className="text-xs font-normal text-slate-500">/lb</span>
                  </div>
                  <div className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">Precio estimado · no oficial</div>
                  <div className="text-xs font-mono font-medium text-slate-700 tabular-nums mt-1">
                    {formatCurrency(product.retailPrice)}
                    <span className="text-xs font-normal text-slate-500">
                      /kg (1.000 g)
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Presentación común: {product.retailUnit}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-600">
                    Valor aproximado por unidad
                  </div>
                  <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
                    {individualRetail !== null
                      ? formatCurrency(individualRetail)
                      : `${formatCurrency(retailPound)}/lb`}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {product.individualUnit
                      ? product.individualUnit.label
                      : 'Este alimento se vende principalmente por peso'}
                  </div>
                </div>
              </div>
                <div className="mt-4"><TiendasComparador productId={product.id} referenciaConsumidor={product.retailPrice} mayoristaHoy={product.verified ? product.wholesalePrice : null} publicados={product.tiendas ?? []} /></div></>
            ) : (
              <>
                <div className={`grid grid-cols-1 sm:grid-cols-3 gap-4 border rounded-lg p-4 ${theme.softCardClass}`}>
                  <div>
                    <div className="text-xs text-slate-600">
                      {isTendero ? 'Costo de surtido' : 'Compra mayorista'}
                    </div>
                    <div className={`font-mono text-xl font-semibold ${theme.textClass} tabular-nums mt-1`}>
                      {formatCurrency(product.wholesalePrice)}
                      <span className="text-xs font-normal text-slate-500">/kg</span>
                    </div>
                    <div className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">{etiquetaFuente(product)}{lineaCorabastos(product.corabastos) && <span className="block text-[11px] text-slate-500">{lineaCorabastos(product.corabastos)}</span>}{lineaSipsaDiario(product.sipsaDiario) && <span className="block text-[11px] text-slate-500">{lineaSipsaDiario(product.sipsaDiario)}</span>}</div>
                    <div className={`text-xs font-mono font-medium ${theme.textDarkClass} tabular-nums mt-0.5`}>
                      {formatCurrency(wholesalePound)}
                      <span className="text-xs font-normal text-slate-500">
                        /lb (500 g)
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                      {product.wholesaleMinUnit}: {formatCurrency(wholesaleBoxTotal)}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-500">
                      {isTendero ? 'Venta sugerida' : 'Consumidor final'}
                    </div>
                    <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
                      {formatCurrency(product.retailPrice)}
                      <span className="text-xs font-normal text-slate-500">/kg</span>
                    </div>
                    <div className="text-xs font-mono text-slate-500 tabular-nums mt-0.5">Precio estimado · no oficial</div>
                    <div className="text-xs font-mono font-medium text-slate-800 tabular-nums mt-0.5">
                      {formatCurrency(retailPound)}
                      <span className="text-xs font-normal text-slate-500">
                        /lb (500 g)
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Venta en {product.retailUnit}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-slate-500">
                      {isTendero ? 'Margen bruto' : 'Brecha comercial'}
                    </div>
                    <div className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
                      {formatPct(spreadPct)}
                    </div>
                    <div className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                      +{formatCurrency(spreadAbs)}/kg · +{formatCurrency(retailPound - wholesalePound)}/lb
                    </div>
                  </div>
                </div>

                {isTendero && lineaTiendasMayor(product.tiendas) && (
                  <div className="border border-sky-200 bg-sky-50 rounded-lg px-4 py-3 text-xs">
                    <div className="font-medium text-sky-900">Precio al por mayor publicado por tiendas</div>
                    <div className="font-mono tabular-nums text-sky-800 mt-1">{lineaTiendasMayor(product.tiendas)}</div>
                    <div className="text-[11px] text-slate-600 mt-1">
                      Es el precio que la tienda publica para compras de varias unidades, no el de la central.
                      {(product.tiendas ?? []).some((t) => t.ciudad) && ` Cobertura: ${[...new Set((product.tiendas ?? []).filter((t) => t.ciudad).map((t) => `${t.tienda} (${t.ciudad})`))].join(', ')}.`}
                    </div>
                  </div>
                )}

                {product.sipsaDiario && (
                  <details className="ap-acordeon border border-slate-200 rounded-lg px-4 py-3 text-xs">
                    <summary className="cursor-pointer font-medium text-slate-700">
                      Precio mayorista hoy en {product.sipsaDiario.ciudades.length} ciudades (SIPSA diario, {product.sipsaDiario.fecha})
                    </summary>
                    <table className="w-full mt-2 font-mono tabular-nums">
                      <thead><tr className="text-slate-500 font-sans"><th className="text-left font-normal">Mercado</th><th className="text-right font-normal">$/kg</th><th className="text-right font-normal">vs día anterior</th></tr></thead>
                      <tbody>
                        {product.sipsaDiario.ciudades.map((c, i) => (
                          <tr key={c.ciudad} className="border-t border-slate-100">
                            <td className="font-sans py-1">{c.ciudad}{i === 0 && <span className="ml-1 text-emerald-700">· más barato</span>}</td>
                            <td className="text-right">{formatCurrency(c.precio)}</td>
                            <td className={`text-right ${c.var && c.var > 0 ? 'text-rose-700' : c.var && c.var < 0 ? 'text-emerald-700' : 'text-slate-500'}`}>{c.var === null ? 'n.d.' : `${c.var > 0 ? '+' : ''}${c.var.toLocaleString('es-CO')} %`}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="mt-2 text-slate-500 font-sans">Fuente: DANE – SIPSA, boletín diario de precios mayoristas. Precio de la calidad más común, por kilo.</p>
                  </details>
                )}

                {/* Valor promedio individual */}
                <div className="border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="text-slate-500">Valor promedio individual</div>
                    <div className="font-medium text-slate-900 mt-0.5">
                      {product.individualUnit
                        ? product.individualUnit.label
                        : 'No aplica unidad individual (venta por peso)'}
                    </div>
                  </div>
                  {individualRetail !== null && individualWholesale !== null ? (
                    <div className="flex items-center gap-4 font-mono tabular-nums">
                      <div className="text-right">
                        <div className="text-xs text-slate-500 font-sans">
                          {isTendero ? 'Costo/ud' : 'Mayorista'}
                        </div>
                        <div className={`font-semibold ${theme.textClass}`}>
                          {formatCurrency(individualWholesale)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-500 font-sans">
                          {isTendero ? 'Venta/ud' : 'Consumidor'}
                        </div>
                        <div className="font-semibold text-slate-900">
                          {formatCurrency(individualRetail)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">
                      Referencia recomendada: {formatCurrency(retailPound)} por libra (500 g)
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          {/* For consumers, elevate nutrition & healthy recipes right below price */}
          {isConsumer && (
            <>
              {nutritionBlock}
              {healthyRecipeBlock}
            </>
          )}

          {/* 12-month harvest calendar */}
          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-500" />
                {isConsumer
                  ? 'Meses en que suele estar más barato (SIPSA)'
                  : isTendero
                    ? 'Calendario de precios (SIPSA)'
                    : 'Calendario de precios (SIPSA)'}
              </h3>
              <span className="text-xs text-slate-500">Mes actual: Nov</span>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
              {product.monthlyCalendar.map((stage, idx) => {
                const meta = MONTH_STAGE_META[stage];
                const isCurrent = idx === CURRENT_MONTH_INDEX;
                const consumerClass =
                  stage === 'pico'
                    ? 'bg-emerald-600 text-white'
                    : stage === 'cosecha'
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-slate-100 text-slate-500';
                return (
                  <div
                    key={MONTH_NAMES[idx]}
                    title={
                      isConsumer
                        ? `${MONTH_NAMES[idx]}: ${
                            stage === 'pico'
                              ? 'Mejor época y precio'
                              : stage === 'cosecha'
                                ? 'Buena disponibilidad'
                                : 'Menor oferta'
                          }`
                        : `${MONTH_NAMES[idx]}: ${meta.label}`
                    }
                    className={`rounded-md py-1.5 px-1 text-center transition-all ${
                      isConsumer ? consumerClass : meta.cellClass
                    } ${isCurrent ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                  >
                    <div className="font-mono text-xs font-medium">
                      {MONTH_NAMES[idx]}
                    </div>
                  </div>
                );
              })}
            </div>
            {isConsumer ? (
              <div className="flex flex-wrap items-center gap-4 mt-2.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  Mejor precio y frescura
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-100 border border-emerald-200 inline-block" />
                  Disponible en tienda
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-100 border border-slate-200 inline-block" />
                  Oferta limitada
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4 mt-2.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
                  Precio más bajo
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-200 inline-block" />
                  Precio bajo
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-100 border border-amber-300 inline-block" />
                  Precio alto
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-100 border border-slate-200 inline-block" />
                  Precio más alto
                </span>
              </div>
            )}
          </div>

          {/* Characteristics & quality specs (tailored by sector) */}
          <div className="border-t border-slate-200 pt-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              {isConsumer
                ? 'Origen, sabor y cómo conservarlo en casa'
                : isTendero
                  ? 'Origen, manejo y vida en tienda'
                  : 'Características técnicas y calidad'}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="border border-slate-200 rounded-lg p-3">
                <div className="text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {isConsumer ? '¿De dónde viene?' : 'Regiones de origen'}
                </div>
                <div className="font-medium text-slate-900 mt-1">
                  {product.characteristics.originRegions.length ? product.characteristics.originRegions.join(' · ') : 'Sin dato en el SIPSA'}
                  {product.characteristics.origenNota && (
                    <div className="text-[11px] font-normal text-slate-500 mt-1">{product.characteristics.origenNota}</div>
                  )}
                </div>
              </div>
              <div className="border border-slate-200 rounded-lg p-3">
                <div className="text-slate-500 flex items-center gap-1.5">
                  <Thermometer className="w-3.5 h-3.5" />
                  {isConsumer
                    ? 'Duración en casa'
                    : isTendero
                      ? 'Conservación en tienda'
                      : 'Conservación óptima'}
                </div>
                <div className="font-medium text-slate-900 mt-1 font-mono tabular-nums">
                  {product.characteristics.storageTemp === 'Sin dato'
                    ? 'Sin dato'
                    : isConsumer
                      ? `${product.characteristics.shelfLife} (${product.characteristics.storageTemp})`
                      : isTendero
                        ? `${product.characteristics.storageTemp} · ${product.characteristics.shelfLife}`
                        : `${product.characteristics.storageTemp} · ${product.characteristics.humidity}`}
                </div>
              </div>
            </div>

            {isMayorista && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 py-2 border-y border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500">Variedad comercial:</span>{' '}
                    <span className="font-medium text-slate-900">{product.variety}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Calibre estándar:</span>{' '}
                    <span className="font-medium text-slate-900">{product.characteristics.caliber}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Vida de anaquel:</span>{' '}
                    <span className="font-medium text-slate-900">{product.characteristics.shelfLife}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Promedio histórico May.:</span>{' '}
                    <span className="font-mono font-medium text-slate-900 tabular-nums">
                      {formatCurrency(product.historicalAvgWholesale)}/kg
                    </span>
                  </div>
                </div>

                {/* Quality metrics grid (Mayorista technical lab metrics) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {product.characteristics.qualityMetrics.map((qm) => (
                    <div
                      key={qm.label}
                      className="bg-slate-50 border border-slate-200/80 rounded-lg p-2.5"
                    >
                      <div className="text-xs text-slate-500">{qm.label}</div>
                      <div className="text-xs font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                        {qm.value}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <p className="text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">
                {isConsumer ? 'Sabor y textura: ' : 'Perfil sensorial: '}
              </span>
              {product.characteristics.flavorProfile}
            </p>
          </div>

          {/* Nutrition & healthy recipes for Mayorista & Tendero (below specs) */}
          {!isConsumer && (
            <>
              {nutritionBlock}
              {healthyRecipeBlock}
            </>
          )}

          {/* Buyer advice adapted per sector */}
          {!product.characteristics.buyerTipWholesale && !product.characteristics.buyerTipRetail ? null : isConsumer ? (
            <div className="border-t border-slate-200 pt-5 text-xs">
              <div className={`border rounded-lg p-4 ${theme.softCardClass}`}>
                <div className={`font-semibold ${theme.textDarkClass} flex items-center gap-1.5 mb-1.5`}>
                  <ShoppingBag className={`w-3.5 h-3.5 ${theme.textClass}`} />
                  Consejo para elegir el mejor en tienda
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {product.characteristics.buyerTipRetail}
                </p>
              </div>
            </div>
          ) : (
            <div className="border-t border-slate-200 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className={`border rounded-lg p-3.5 ${theme.softCardClass}`}>
                <div className={`font-semibold ${theme.textDarkClass} flex items-center gap-1.5 mb-1.5`}>
                  <Package className={`w-3.5 h-3.5 ${theme.textClass}`} />
                  {isTendero ? 'Qué exigir al surtir' : 'Guía compra mayorista'}
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {product.characteristics.buyerTipWholesale}
                </p>
              </div>
              <div className="border border-slate-200 rounded-lg p-3.5">
                <div className="font-semibold text-slate-900 flex items-center gap-1.5 mb-1.5">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {isTendero
                    ? 'Exhibición y recomendación al cliente'
                    : 'Guía consumidor final'}
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {product.characteristics.buyerTipRetail}
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onCreateAlert(product)}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.primaryBtnClass}`}
            >
              <BellPlus className="w-4 h-4" />
              {isConsumer ? 'Avisarme si baja de precio' : 'Crear alerta de precio'}
            </button>
            <button
              type="button"
              onClick={() => onOpenTrends(product)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <TrendingUp className="w-4 h-4" />
              {isConsumer ? 'Ver historial de precios' : 'Analizar tendencia histórica'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

