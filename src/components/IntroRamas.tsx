// Intro de La Vache intervenida con el producto: cuando aparece el ^ del logo,
// de él brotan ramas que crecen hacia los bordes y terminan en frutas y verduras.
// Coreografía: tronco y ramas se dibujan (stroke), luego brotan hojas y al final
// cada producto aparece en la punta de su rama, escalonado.

type Pt = [number, number];

const PRODUCTOS = [
  'tomate-chonto',
  'mango-tommy',
  'fresa-nacional',
  'limon-tahiti',
  'maiz-amarillo',
  'papa-criolla',
  'platano-harton',
  'aguacate-hass',
  'naranja-valencia',
  'mora-castilla',
];

// Puntas de rama en coordenadas normalizadas (0–1). Rodean el logotipo sin taparlo.
// Medidas tomadas del cierre del video: el logotipo ocupa x 0.21–0.79, y 0.39–0.63.
const PUNTAS_HORIZONTAL: Pt[] = [
  [0.3, 0.2], [0.62, 0.17], [0.38, 0.08], [0.52, 0.07], [0.14, 0.24],
  [0.84, 0.24], [0.09, 0.6], [0.91, 0.6], [0.11, 0.86], [0.89, 0.86],
];
// En vertical el logotipo ocupa casi todo el ancho (x 0.11–0.89, y 0.44–0.58).
const PUNTAS_VERTICAL: Pt[] = [
  [0.22, 0.2], [0.62, 0.17], [0.36, 0.1], [0.5, 0.06], [0.12, 0.31],
  [0.84, 0.3], [0.08, 0.71], [0.92, 0.71], [0.16, 0.84], [0.84, 0.84],
];
// Punta del ^ dentro del logotipo final
const APEX_HORIZONTAL: Pt = [0.405, 0.375];
const APEX_VERTICAL: Pt = [0.363, 0.44];

function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): { p: Pt; ang: number } {
  const u = 1 - t;
  const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
  const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  return { p: [x, y], ang: (Math.atan2(dy, dx) * 180) / Math.PI };
}

export function IntroRamas({
  growing,
  portrait,
  fit,
}: {
  growing: boolean;
  portrait: boolean;
  fit: 'slice' | 'meet';
}) {
  const W = portrait ? 900 : 1600;
  const H = portrait ? 1600 : 900;
  const a = portrait ? APEX_VERTICAL : APEX_HORIZONTAL;
  const apex: Pt = [W * a[0], H * a[1]];
  const puntas = (portrait ? PUNTAS_VERTICAL : PUNTAS_HORIZONTAL).map(
    ([x, y]) => [x * W, y * H] as Pt
  );
  const fruta = portrait ? 150 : 130;

  const ramas = puntas.map((tip, i) => {
    const lado = tip[0] < apex[0] ? -1 : 1;
    // Sale hacia arriba del ^ y se abre hacia el borde, pasando por encima del logotipo.
    const c1: Pt = [apex[0] + lado * W * 0.02, apex[1] - H * (0.22 + (i % 3) * 0.04)];
    const altura = Math.min(tip[1], H * 0.24);
    // Las ramas que bajan por los lados se abren hasta el borde para no cruzar el logotipo
    const baja = tip[1] > H * 0.4;
    const borde = portrait ? 0.12 : 0.02;
    const c2: Pt = [baja ? (lado < 0 ? -W * borde : W * (1 + borde)) : tip[0] - lado * W * 0.08, altura - H * 0.02];
    const d = `M${apex[0]} ${apex[1]} C${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${tip[0]} ${tip[1]}`;
    const hojas = [0.42, 0.68].map((t, k) => {
      const { p, ang } = bezier(apex, c1, c2, tip, t);
      return { p, ang: ang + (k % 2 === 0 ? -50 : 50) * lado, k };
    });
    return { d, tip, hojas, i };
  });

  return (
    <svg
      className={`ap-ramas ${growing ? 'is-growing' : ''}`}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio={`xMidYMid ${fit}`}
      aria-hidden="true"
    >
      {ramas.map(({ d, i }) => (
        <path
          key={`r${i}`}
          d={d}
          pathLength={1}
          className="ap-rama"
          style={{ animationDelay: `${i * 90}ms` }}
        />
      ))}
      {ramas.flatMap(({ hojas, i }) =>
        hojas.map(({ p, ang, k }) => (
          <g key={`h${i}-${k}`} transform={`translate(${p[0]} ${p[1]}) rotate(${ang})`}>
            <path
              className="ap-hoja"
              d="M0 0 C10 -12, 34 -12, 44 0 C34 12, 10 12, 0 0 Z"
              fill={(i + k) % 3 === 0 ? '#F2A71B' : '#3E8E4E'}
              style={{ animationDelay: `${i * 90 + 520 + k * 220}ms` }}
            />
          </g>
        ))
      )}
      {ramas.map(({ tip, i }) => (
        <image
          key={`f${i}`}
          className="ap-fruto"
          href={`./assets/products/${PRODUCTOS[i % PRODUCTOS.length]}.svg`}
          x={tip[0] - fruta / 2}
          y={tip[1] - fruta * 0.62}
          width={fruta}
          height={fruta * 0.75}
          style={{ animationDelay: `${i * 90 + 1000}ms` }}
        />
      ))}
    </svg>
  );
}
