// Portada editorial de cada módulo: estilo collage (papel, bloques inclinados,
// puntos de semitono, recorte en blanco y negro, sello circular y etiquetas con filete rojo).
interface PortadaProps {
  number: string;
  title: string;
  description: string;
  sectorLabel: string;
  meta: string;
  imageUrl: string;
  imageAlt: string;
}

export function Portada({
  number,
  title,
  description,
  sectorLabel,
  meta,
  imageUrl,
  imageAlt,
}: PortadaProps) {
  return (
    <section className="ap-portada" aria-labelledby={`portada-${number}`}>
      <div className="ap-portada-texto">
        <p className="ap-label">
          Módulo {number} · {sectorLabel}
        </p>
        <h2 id={`portada-${number}`} className="ap-portada-titulo">
          {title}
        </h2>
        <p className="ap-portada-desc">{description}</p>
        <p className="ap-label ap-label-meta">{meta}</p>
      </div>

      <div className="ap-collage" aria-hidden="true">
        <span className="ap-numero">{number}</span>
        <span className="ap-bloque ap-bloque-1" />
        <span className="ap-bloque ap-bloque-2" />
        <span className="ap-bloque ap-bloque-3" />
        <img className="ap-recorte" src={imageUrl} alt={imageAlt} />
        <svg className="ap-sello" viewBox="0 0 120 120">
          <defs>
            <path id={`circulo-${number}`} d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
          </defs>
          <text fontSize="10.5" letterSpacing="2.2">
            <textPath href={`#circulo-${number}`}>
              AGROPULSO · PRECIOS DE LA TIERRA · COLOMBIA ·
            </textPath>
          </text>
          <path d="M60 48 L70 60 L60 72 L50 60 Z" fill="#D2452F" />
        </svg>
      </div>
    </section>
  );
}
