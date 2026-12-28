import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { metaDeHoy } from '../js/calc/meta.js';
import { EJERCICIOS, RUTINAS, MUSCULOS, TIPOS } from '../js/datos-iniciales.js';
import { RUTINA_PILOTO, semanaPlan, ajustarPlan, diaDeGym, cambiarEjercicio } from '../js/plan-piloto.js';
import { leerCSV, leerTCX, leerArchivo, juntar, ritmo, aSegundos, local } from '../js/calc/carreras.js';

// Las fechas de estas pruebas cuentan desde un inicio fijo, aparte del que trae la rutina.
const R = { ...RUTINA_PILOTO, inicio: '2027-01-04' };
const cfg = JSON.parse(readFileSync(new URL('../progresion.json', import.meta.url)));
const f = (m, d) => new Date(2027, m - 1, d, 18, 0);
const ej = (id) => EJERCICIOS.find((e) => e.id === id);
const series = (n, peso, reps, rir = null) => Array.from({ length: n }, () => ({ peso, reps, rir, hecha: true }));

test('catálogo: ids únicos y toda rutina usa ejercicios que existen', () => {
  assert.equal(new Set(EJERCICIOS.map((e) => e.id)).size, EJERCICIOS.length);
  for (const e of EJERCICIOS) assert.ok(MUSCULOS[e.musculo] && TIPOS[e.tipo], e.id);
  const dias = RUTINAS.flatMap((r) => r.fases?.flatMap((x) => x.dias) || r.dias);
  assert.equal(new Set(dias.map((d) => d.id)).size, dias.length);
  for (const d of dias) for (const p of d.ejercicios) assert.ok(ej(p.ejercicioId) && p.min <= p.max, `${d.id} ${p.ejercicioId}`);
});

test('semanas: inicio, cambios de fase y fechas de descarga del plan', () => {
  assert.equal(semanaPlan(R, new Date(2026, 11, 28)).antes, true);
  assert.equal(semanaPlan(R, f(1, 3)).antes, true);
  const n = (m, d) => semanaPlan(R, f(m, d));
  assert.deepEqual([n(1, 4).n, n(1, 10).n, n(1, 11).n], [1, 1, 2]);
  assert.deepEqual([[1, 31], [2, 1], [3, 28], [3, 29], [5, 2], [5, 3], [7, 4], [7, 5], [12, 26]].map(([m, d]) => n(m, d).fase.id),
    ['p0', 'p1', 'p1', 'p2', 'p2', 'p3', 'p3', 'p4', 'p4']);
  for (const [m, d] of [[2, 22], [3, 22], [4, 26], [5, 31], [6, 28], [8, 9], [9, 20], [11, 1], [12, 13]]) assert.ok(n(m, d).descarga, `${d}/${m}`);
});

test('la rutina empieza el 11 de enero y todo se recorre una semana', () => {
  const n = (m, d) => semanaPlan(RUTINA_PILOTO, f(m, d));
  assert.equal(n(1, 10).antes, true);
  assert.deepEqual([n(1, 11).antes, n(1, 11).n, n(1, 12).cardio[2].km], [false, 1, 3]);
  assert.equal(diaDeGym(RUTINA_PILOTO, n(2, 1), 1).id, 'p-pruebas');
  assert.deepEqual([n(2, 7).fase.id, n(2, 8).fase.id, n(3, 1).descarga, n(5, 10).calor], ['p0', 'p1', true, true]);
});

test('carreras de enero y de finales de junio', () => {
  const km = (m, d, dow) => semanaPlan(R, f(m, d)).cardio[dow]?.km;
  assert.deepEqual([km(1, 4, 2), km(1, 4, 6), km(1, 11, 6), km(1, 18, 2), km(1, 18, 6), km(1, 4, 4)], [3, 3, 3.5, 3.5, 4, undefined]);
  assert.match(semanaPlan(R, f(1, 30)).cardio[6].texto, /2\.4 km/);
  assert.equal(km(6, 21, 6), 13);
});

test('series de enero: 2 y 1, luego 2, luego 3 y 2, luego 2', () => {
  const s = (m, d) => R.fases[0].dias[0].ejercicios.slice(0, 6).map((p) => ajustarPlan(p, semanaPlan(R, f(m, d))).series);
  assert.deepEqual([s(1, 4), s(1, 11), s(1, 18), s(1, 25)], [[2, 2, 2, 1, 1, 1], [2, 2, 2, 2, 2, 2], [3, 3, 3, 2, 2, 2], [2, 2, 2, 2, 2, 2]]);
});

test('el lunes 25 de enero tocan pruebas; descarga baja a 2 series', () => {
  assert.equal(diaDeGym(R, semanaPlan(R, f(1, 25)), 1).id, 'p-pruebas');
  assert.equal(diaDeGym(R, semanaPlan(R, f(1, 18)), 1).id, 'p0-a');
  assert.equal(ajustarPlan(R.fases[1].dias[0].ejercicios[0], semanaPlan(R, f(2, 22))).series, 2);
});

const meta = (id, plan, historial, hoy) => metaDeHoy({ ej: ej(id), plan, historial, hoy, cfg });

test('regreso: lo hecho antes del plan baja a 80 % y al mínimo de repeticiones', () => {
  const plan = { series: 2, min: 10, max: 12, rir: 4, desde: R.inicio, sinSubir: true };
  const inicio = meta('remo-maquina', plan, [{ fecha: null, unidad: 'lb', series: series(3, 120, 10) }], f(1, 4));
  assert.deepEqual([inicio.regla, inicio.peso, inicio.reps], ['regreso', 95, [10, 10]]);
  const m = meta('dominadas', { ...plan, min: 4, max: 5 }, [{ fecha: new Date(2026, 10, 12), unidad: 'kg', series: series(5, 0, 6) }], f(1, 6));
  assert.deepEqual([m.peso, m.reps], [0, [4, 4]]);
});

test('semana 2: anotar 4 en reserva no pide más repeticiones', () => {
  const m = meta('remo-maquina', { series: 2, min: 10, max: 12, rir: 4, desde: R.inicio, sinSubir: true },
    [{ fecha: f(1, 4), unidad: 'lb', series: series(2, 95, 10, 4) }], f(1, 11));
  assert.deepEqual([m.regla, m.peso, m.reps], ['repite', 95, [10, 10]]);
});

test('segundos: sube de 5 en 5 y al tope pide variante, no lastre', () => {
  const plan = { series: 3, min: 25, max: 45, rir: 3, desde: R.inicio };
  const a = meta('plancha-frontal', plan, [{ fecha: f(2, 1), unidad: 'kg', series: series(3, 0, 25, 3) }], f(2, 8));
  assert.deepEqual([a.reps, a.texto], [[30, 30, 30], 'Meta de hoy: 3×30 s con tu peso corporal']);
  const b = meta('plancha-frontal', plan, [{ fecha: f(2, 1), unidad: 'kg', series: series(3, 0, 45, 3) }], f(2, 8));
  assert.deepEqual([b.regla, b.peso, b.reps], ['tope', 0, [45, 45, 45]]);
});

test('de fuerza a resistencia: baja el peso para el rango nuevo', () => {
  const m = meta('press-hombro-maquina', { series: 3, min: 10, max: 12, rir: 3, desde: R.inicio },
    [{ fecha: f(4, 28), unidad: 'lb', plan: { min: 6, max: 8 }, series: series(3, 100, 8, 3) }], f(5, 5));
  assert.equal(m.regla, 'cambio-rango');
  assert.deepEqual([m.peso, m.reps], [95, [10, 10, 10]]);
});

test('bisagra: nunca sube dos escalones aunque sobre reserva', () => {
  const m = meta('rumano-mancuernas', { series: 3, min: 8, max: 10, rir: 3, unPaso: true, desde: R.inicio },
    [{ fecha: f(2, 5), unidad: 'kg', series: series(3, 20, 10, 4) }], f(2, 12));
  assert.equal(m.peso, 22);
});

const CSV_EN = `﻿Activity Type,Date,Favorite,Title,Distance,Calories,Time,Avg HR,Max HR,Avg Pace
Running,2026-06-14 07:02:11,false,"Monterrey, larga","18.02","1,250",01:58:14,158,176,6:34
Treadmill Running,2026-06-10 19:30:00,false,Caminadora,3.00,210,00:20:15.4,149,161,6:45
Strength Training,2026-06-09 19:30:00,false,Fuerza,0.00,300,01:00:00,110,140,--
Track Running,2026-06-08 07:00:00,false,Pista,"2,400",190,00:12:10,--,--,5:04
`;

test('CSV de Garmin: solo carreras, comillas, comas y pista en metros', () => {
  const { carreras: c, omitidas } = leerCSV(CSV_EN);
  assert.equal(omitidas, 1);
  assert.deepEqual(c.map((x) => [x.inicio, x.km, x.seg, x.fc]),
    [['2026-06-14T07:02:11', 18.02, 7094, 158], ['2026-06-10T19:30:00', 3, 1215, 149], ['2026-06-08T07:00:00', 2.4, 730, null]]);
  assert.deepEqual([c[0].nombre, c[0].kcal], ['Monterrey, larga', 1250]);
});

test('CSV en español o con nombres de columna desconocidos usa el orden de Garmin', () => {
  const { carreras: [c] } = leerCSV('Clase,Cuándo,Fav,Nombre,Dist.,Cal.,Dur.,FC,FCM\r\nCarrera,2027-01-05 07:00:00,false,Monterrey Carrera,"3,01",230,21:30,150,165\r\n');
  assert.deepEqual([c.km, c.seg, c.fc, c.fcMax], [3.01, 1290, 150, 165]);
});

const TCX = `<?xml version="1.0"?><TrainingCenterDatabase><Activities><Activity Sport="Running"><Id>2027-01-05T13:00:00.000Z</Id>
<Lap StartTime="2027-01-05T13:00:00.000Z"><TotalTimeSeconds>420</TotalTimeSeconds><DistanceMeters>1000</DistanceMeters><Calories>70</Calories>
<AverageHeartRateBpm><Value>140</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>150</Value></MaximumHeartRateBpm>
<Track><Trackpoint><DistanceMeters>5</DistanceMeters></Trackpoint></Track></Lap>
<Lap StartTime="2027-01-05T13:07:00.000Z"><TotalTimeSeconds>840</TotalTimeSeconds><DistanceMeters>2000</DistanceMeters><Calories>140</Calories>
<AverageHeartRateBpm><Value>155</Value></AverageHeartRateBpm><MaximumHeartRateBpm><Value>170</Value></MaximumHeartRateBpm></Lap>
</Activity></Activities></TrainingCenterDatabase>`;

test('TCX: suma vueltas, pondera el pulso y pasa a hora local', () => {
  const { carreras: [c] } = leerTCX(TCX);
  assert.deepEqual([c.km, c.seg, c.fc, c.fcMax, c.kcal], [3, 1260, 150, 170, 210]);
  assert.equal(c.inicio, local(new Date('2027-01-05T13:00:00Z')));
});

test('juntar: no duplica y Garmin reemplaza la anotada a mano', () => {
  const { carreras } = leerArchivo(CSV_EN);
  const manual = { id: 'm1', fuente: 'manual', inicio: '2026-06-10T12:00:00', km: 3.1, seg: 1200 };
  const a = juntar([manual], carreras);
  assert.deepEqual([a.nuevas.length, a.repetidas, a.reemplazan], [3, 0, ['m1']]);
  assert.deepEqual(juntar(a.nuevas, carreras), { nuevas: [], repetidas: 3, reemplazan: [] });
});

test('archivos ajenos, tiempos y ritmo', () => {
  assert.equal(leerArchivo('hola'), null);
  assert.equal(leerArchivo('<gpx></gpx>'), null);
  assert.equal(leerCSV('fecha,hora,entrenamiento,ejercicio,serie,tipo,peso\n2027-01-05,7:00,A,Remo,1,trabajo,40'), null);
  assert.deepEqual(['21:30', '1:02:03', '25', '', 'x', '0'].map(aSegundos), [1290, 3723, 1500, null, null, null]);
  assert.equal(ritmo(3, 1260), '7:00');
});

test('press de banca en lugar de la máquina, también en rutinas ya guardadas', () => {
  const usos = (r, id) => r.fases.flatMap((x) => x.dias).flatMap((d) => d.ejercicios).filter((p) => p.ejercicioId === id).length;
  assert.deepEqual([usos(RUTINA_PILOTO, 'press-pecho-maquina'), usos(RUTINA_PILOTO, 'press-banca')], [0, 5]);
  const vieja = structuredClone(RUTINA_PILOTO);
  cambiarEjercicio(vieja, 'press-banca', 'press-pecho-maquina');
  vieja.fases[0].dias[0].ejercicios[0].series = 5;
  assert.equal(cambiarEjercicio(vieja, 'press-pecho-maquina', 'press-banca'), true);
  assert.equal(usos(vieja, 'press-banca'), 5);
  assert.equal(vieja.fases[0].dias[0].ejercicios[0].series, 5);
  assert.equal(cambiarEjercicio(vieja, 'press-pecho-maquina', 'press-banca'), false);
});
