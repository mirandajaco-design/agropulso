// Las fechas que se muestran en la interfaz salen de los propios archivos de datos.
// Si están escritas a mano en los componentes, cada actualización obliga a tocar el
// código y tarde o temprano la pantalla miente sobre qué tan fresco es el dato.
import SIPSA from '../data/sipsa.json';
import DIARIO from '../data/sipsa-diario.json';
import CORA from '../data/corabastos.json';

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** "diciembre" -> "dic" */
const abrev = (mes: string) => {
  const i = MESES.indexOf(mes.toLowerCase());
  return i < 0 ? mes.slice(0, 3) : MESES[i].slice(0, 3);
};

/** "14 de diciembre de 2026" -> "14 dic" */
export function fechaCorta(texto: string): string {
  const m = /(\d{1,2})\s+de\s+([a-záéíóú]+)/i.exec(texto ?? '');
  return m ? `${m[1]} ${abrev(m[2])}` : (texto ?? '');
}

/**
 * "5 al 11 de diciembre de 2026" -> "5–11 dic"
 * "28 de noviembre al 4 de diciembre de 2026" -> "28 nov–4 dic"
 */
export function semanaCorta(texto: string): string {
  const cruzada = /(\d{1,2})\s+de\s+([a-záéíóú]+)\s+al\s+(\d{1,2})\s+de\s+([a-záéíóú]+)/i.exec(texto ?? '');
  if (cruzada) return `${cruzada[1]} ${abrev(cruzada[2])}–${cruzada[3]} ${abrev(cruzada[4])}`;
  const misma = /(\d{1,2})\s+al\s+(\d{1,2})\s+de\s+([a-záéíóú]+)/i.exec(texto ?? '');
  if (misma) return `${misma[1]}–${misma[2]} ${abrev(misma[3])}`;
  return texto ?? '';
}

/** "5–11 dic": la semana que cubre el boletín semanal cargado. */
export const SEMANA_SIPSA = semanaCorta((SIPSA as { semana?: string }).semana ?? '');

/** "14 dic": el día del boletín diario cargado. */
export const FECHA_DIARIO = fechaCorta((DIARIO as { fecha?: string }).fecha ?? '');

/** "27 nov": el día del boletín de Corabastos cargado. */
export const FECHA_CORABASTOS = fechaCorta((CORA as { fecha?: string }).fecha ?? '');
