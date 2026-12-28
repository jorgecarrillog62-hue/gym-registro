// Carreras: leer archivos de Garmin Connect (CSV y TCX), juntarlas y resumirlas. Funciones puras.

const dos = (n) => String(n).padStart(2, '0');
/** "AAAA-MM-DDTHH:MM:SS" en hora local. */
export const local = (f) => {
  const d = new Date(f);
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
};

/** "1:02:03" o "25:30" → segundos. Un número solo son minutos. */
export function aSegundos(texto) {
  const p = String(texto ?? '').trim().replace(',', '.').split(':').map(Number);
  if (!p[0] && p.length === 1 || p.some((x) => !Number.isFinite(x) || x < 0) || p.length > 3) return null;
  return Math.round(p.length === 1 ? p[0] * 60 : p.reduce((t, x) => t * 60 + x, 0)) || null;
}

/** Ritmo "6:45" por km. */
export function ritmo(km, seg) {
  if (!(km > 0) || !(seg > 0)) return '—';
  const s = Math.round(seg / km);
  return `${Math.floor(s / 60)}:${dos(s % 60)}`;
}

function numero(texto) {
  let t = String(texto ?? '').trim();
  if (!t || /^-+$/.test(t)) return null;
  t = t.includes(',') && t.includes('.') ? t.replace(/,/g, '') : t.replace(',', '.');
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
}

export function filasCSV(texto) {
  const filas = [];
  let fila = [], celda = '', comillas = false;
  const t = texto.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') { celda += '"'; i++; } else if (c === '"') comillas = false; else celda += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') { fila.push(celda); celda = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      fila.push(celda); filas.push(fila); fila = []; celda = '';
    } else celda += c;
  }
  if (celda || fila.length) { fila.push(celda); filas.push(fila); }
  return filas.filter((f) => f.some((x) => x.trim()));
}

const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const ES_CARRERA = /run|carrera|correr|trote/;

// Garmin siempre empieza la lista con estas columnas en este orden, aunque el idioma cambie los nombres.
const COLUMNAS = {
  tipo: [0, /^(activity type|tipo de actividad)$/], fecha: [1, /^(date|fecha)$/], nombre: [3, /^(title|titulo)$/],
  km: [4, /^(distance|distancia)$/], kcal: [5, /^(calories|calorias)$/], seg: [6, /^(time|tiempo|duracion)$/],
  fc: [7, /^(avg hr|average hr|fc media|frecuencia cardiaca media)$/], fcMax: [8, /^(max hr|fc maxima|frecuencia cardiaca maxima)$/],
};

/** CSV de la lista de actividades. Devuelve {carreras, omitidas} o null si no es un archivo de Garmin. */
export function leerCSV(texto) {
  const [cab, ...filas] = filasCSV(texto);
  if (!cab || cab.length < 7) return null;
  const nombres = cab.map(plano);
  const col = Object.fromEntries(Object.entries(COLUMNAS).map(([k, [pos, re]]) => {
    const i = nombres.findIndex((n) => re.test(n));
    return [k, i >= 0 ? i : pos];
  }));
  const carreras = [];
  let omitidas = 0, conFecha = 0;
  for (const f of filas) {
    const m = String(f[col.fecha] ?? '').match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(:\d{2})?/);
    if (!m) { omitidas++; continue; }
    conFecha++;
    let km = numero(f[col.km]);
    const seg = aSegundos(f[col.seg]);
    if (!ES_CARRERA.test(plano(f[col.tipo] ?? '')) || !(km > 0) || !seg) { omitidas++; continue; }
    if (seg / km < 120) km /= 1000; // en pista Garmin da metros
    carreras.push(carrera({ inicio: `${m[1]}T${m[2]}${m[3] || ':00'}`, km, seg, fc: numero(f[col.fc]), fcMax: numero(f[col.fcMax]), kcal: numero(String(f[col.kcal] ?? '').replace(/[.,](?=\d{3}$)/, '')), nombre: f[col.nombre] }));
  }
  return conFecha ? { carreras, omitidas } : null;
}

const redondo = (n) => (n > 0 ? Math.round(n) : null);
const carrera = ({ inicio, km, seg, fc, fcMax, kcal, nombre }) => ({
  id: `g-${inicio}`, fuente: 'garmin', inicio, km: Math.round(km * 100) / 100, seg: Math.round(seg),
  fc: redondo(fc), fcMax: redondo(fcMax), kcal: redondo(kcal), nombre: (nombre || '').trim() || 'Carrera',
});

/** TCX de una actividad. Mismo resultado que leerCSV. */
export function leerTCX(texto) {
  if (!/<TrainingCenterDatabase/.test(texto)) return null;
  const carreras = [];
  let omitidas = 0;
  for (const [, deporte, cuerpo] of texto.matchAll(/<Activity\s[^>]*Sport="([^"]*)"[^>]*>([\s\S]*?)<\/Activity>/g)) {
    const inicio = new Date(cuerpo.match(/<Id>([^<]+)<\/Id>/)?.[1] ?? NaN);
    let km = 0, seg = 0, kcal = 0, latidos = 0, segFc = 0, fcMax = 0;
    for (const [, vuelta] of cuerpo.replace(/<Track>[\s\S]*?<\/Track>/g, '').matchAll(/<Lap[\s>]([\s\S]*?)<\/Lap>/g)) {
      const v = (re) => parseFloat(vuelta.match(re)?.[1]) || 0;
      const s = v(/<TotalTimeSeconds>([^<]+)/);
      const fc = v(/<AverageHeartRateBpm[^>]*>\s*<Value>([^<]+)/);
      km += v(/<DistanceMeters>([^<]+)/) / 1000;
      seg += s;
      kcal += v(/<Calories>([^<]+)/);
      fcMax = Math.max(fcMax, v(/<MaximumHeartRateBpm[^>]*>\s*<Value>([^<]+)/));
      if (fc) { latidos += fc * s; segFc += s; }
    }
    if (!/run/i.test(deporte) || Number.isNaN(inicio.getTime()) || !(km > 0) || !(seg > 0)) { omitidas++; continue; }
    carreras.push(carrera({ inicio: local(inicio), km, seg, fc: segFc ? latidos / segFc : null, fcMax, kcal }));
  }
  return { carreras, omitidas };
}

export const leerArchivo = (texto) => (/^\s*(﻿)?\s*</.test(texto) ? leerTCX(texto) : leerCSV(texto));

/**
 * Separa las nuevas de las que ya estaban (mismo inicio, con 2 min de margen).
 * Si había una anotada a mano ese día con distancia parecida, la de Garmin la reemplaza.
 */
export function juntar(previas, leidas) {
  const nuevas = [], reemplazan = [];
  let repetidas = 0;
  const misma = (a, b) => a.fuente === 'garmin' && Math.abs(new Date(a.inicio) - new Date(b.inicio)) < 120000;
  for (const c of leidas) {
    if ([...previas, ...nuevas].some((p) => misma(p, c))) { repetidas++; continue; }
    const manual = previas.find((p) => p.fuente === 'manual' && !reemplazan.includes(p.id)
      && p.inicio.slice(0, 10) === c.inicio.slice(0, 10) && Math.abs(p.km - c.km) <= 0.1 * c.km);
    if (manual) reemplazan.push(manual.id);
    nuevas.push(c);
  }
  return { nuevas, repetidas, reemplazan };
}

export const sumaKm = (carreras) => Math.round(carreras.reduce((t, c) => t + c.km, 0) * 10) / 10;
