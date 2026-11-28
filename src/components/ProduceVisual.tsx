import { useState } from 'react';
import { Sprout, Wheat, Carrot, Citrus, Beef, Fish, Egg } from 'lucide-react';
import type { AgriculturalProduct } from '../types/market.ts';

interface ProduceVisualProps {
  product: AgriculturalProduct;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function ProduceVisual({
  product,
  size = 'md',
  className = '',
}: ProduceVisualProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgError = failedSrc === product.imageUrl;

  const CategoryIcon =
    product.category === 'Frutas'
      ? Citrus
      : product.category === 'Hortalizas'
        ? Sprout
        : product.category === 'Granos y Legumbres'
          ? Wheat
          : product.category === 'Huevos y Lácteos'
            ? Egg
            : product.category === 'Carnes y Pollo'
              ? Beef
              : product.category === 'Pescados'
                ? Fish
                : Carrot;

  const sizeClasses =
    size === 'sm'
      ? 'w-10 h-10 rounded-lg'
      : size === 'lg'
        ? 'w-full aspect-[4/3] rounded-lg'
        : 'w-14 h-14 rounded-lg';

  // Variante del collage según el producto: alterna qué bloque es ocre y cuál verde
  let hash = 0;
  for (let i = 0; i < product.id.length; i++) hash = (hash * 31 + product.id.charCodeAt(i)) >>> 0;
  const fichaClass = `ap-ficha ap-ficha-${hash % 3} ap-ficha-${size}`;

  if (product.imageUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden shrink-0 ${fichaClass} ${sizeClasses} ${className}`}
      >
        <img
          key={product.imageUrl}
          src={product.imageUrl}
          alt={`${product.name} — ${product.variety}`}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(product.imageUrl ?? null)}
          className="ap-ficha-img"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center shrink-0 ${fichaClass} ${sizeClasses} ${className}`}
    >
      <CategoryIcon
        className={size === 'lg' ? 'w-10 h-10 mb-2' : size === 'sm' ? 'w-4 h-4' : 'w-6 h-6'}
        style={{ color: product.accentHex }}
        strokeWidth={1.75}
      />
      {size === 'lg' && (
        <span className="text-xs font-medium text-slate-600 px-3 text-center">
          {product.category} · {product.variety}
        </span>
      )}
    </div>
  );
}
