// Plan de piloto 2027: ejercicios nuevos, rutina por fases y calendario por semana.
// Todo lo que cambia según la semana (series, descargas, carreras, pruebas) sale de semanaPlan() y ajustarPlan().

const ej = (id, nombre, musculo, secundarios, tipo, unidad, compuesto, extra = {}) =>
  ({ id, nombre, musculo, secundarios, tipo, unidad, compuesto, incremento: null, inicio: null, ...extra });

// medida: 's' segundos, 'm' metros (sin medida = repeticiones). lado: se cuenta por lado.
// sinLastre: al llegar al tope no se agrega peso, se busca una variante más difícil.
const seg = { medida: 's', sinLastre: true };
const lado = { lado: true };

export const EJERCICIOS_PILOTO = [
  ej('prensa', 'Prensa de piernas', 'cuadriceps', ['gluteo'], 'maquina', 'kg', true),
  ej('prensa-una-pierna', 'Prensa a una pierna', 'cuadriceps', ['gluteo'], 'maquina', 'kg', true, lado),
  ej('prensa-frenado', 'Frenado: prensa a una pierna con pausa', 'cuadriceps', ['gluteo'], 'maquina', 'kg', true, lado),
  ej('sentadilla-goblet', 'Sentadilla goblet', 'cuadriceps', ['gluteo', 'abdomen'], 'mancuerna', 'kg', true),
  ej('zancada', 'Zancada fija', 'cuadriceps', ['gluteo'], 'mancuerna', 'kg', true, lado),
  ej('bulgara', 'Sentadilla búlgara', 'cuadriceps', ['gluteo'], 'mancuerna', 'kg', true, lado),
  ej('subida-banco', 'Subida a banco bajo', 'cuadriceps', ['gluteo'], 'corporal', 'kg', true, lado),
  ej('rumano-mancuernas', 'Peso muerto rumano con mancuernas', 'isquiotibiales', ['gluteo'], 'mancuerna', 'kg', true),
  ej('peso-muerto-elevado', 'Peso muerto elevado o con barra hexagonal', 'isquiotibiales', ['gluteo', 'espalda'], 'barra', 'kg', true),
  ej('bisagra-palo', 'Bisagra con palo en la espalda', 'isquiotibiales', ['gluteo'], 'corporal', 'kg', false, { sinLastre: true }),
  ej('puente-gluteo', 'Puente de glúteo', 'gluteo', ['isquiotibiales'], 'corporal', 'kg', false, { sinLastre: true }),
  ej('extension-espalda', 'Extensión de espalda a 45°', 'espalda', ['gluteo', 'isquiotibiales'], 'corporal', 'kg', false),
  ej('extension-espalda-pausa', 'Extensión de espalda sostenida', 'espalda', ['gluteo'], 'corporal', 'kg', false, seg),
  ej('press-pecho-maquina', 'Press de pecho en máquina', 'pecho', ['triceps', 'deltoides-anterior'], 'maquina', 'lb', true),
  ej('press-hombro-maquina', 'Press de hombro sentado en máquina', 'deltoides-anterior', ['triceps', 'deltoides-lateral'], 'maquina', 'lb', true),
  ej('remo-un-brazo', 'Remo en polea a un brazo', 'espalda', ['biceps', 'deltoides-posterior'], 'polea', 'lb', true, lado),
  ej('lagartija-inclinada', 'Lagartija inclinada', 'pecho', ['triceps', 'deltoides-anterior'], 'corporal', 'kg', true, { sinLastre: true }),
  ej('lagartijas', 'Lagartijas', 'pecho', ['triceps', 'deltoides-anterior'], 'corporal', 'kg', true, { sinLastre: true }),
  ej('plancha-frontal', 'Plancha frontal', 'abdomen', [], 'corporal', 'kg', false, seg),
  ej('plancha-alcance', 'Plancha con alcance alterno', 'abdomen', ['deltoides-anterior'], 'corporal', 'kg', false, { ...lado, sinLastre: true }),
  ej('plancha-lateral', 'Plancha lateral', 'abdomen', [], 'corporal', 'kg', false, { ...seg, ...lado }),
  ej('plancha-lateral-pierna', 'Plancha lateral con pierna elevada', 'abdomen', ['gluteo'], 'corporal', 'kg', false, { ...seg, ...lado }),
  ej('pallof', 'Press Pallof en polea', 'abdomen', [], 'polea', 'lb', false, lado),
  ej('pallof-pausa', 'Press Pallof con pausa', 'abdomen', [], 'polea', 'lb', false, { medida: 's', lado: true }),
  ej('dead-bug', 'Dead bug', 'abdomen', [], 'corporal', 'kg', false, { ...lado, sinLastre: true }),
  ej('caminata-una-mancuerna', 'Caminata con una mancuerna', 'abdomen', ['antebrazo', 'trapecio'], 'mancuerna', 'kg', false, { medida: 'm', lado: true }),
  ej('caminata-granjero', 'Caminata de granjero', 'antebrazo', ['trapecio', 'abdomen'], 'mancuerna', 'kg', false, { medida: 'm' }),
  ej('volante-disco', 'Volante: disco al frente, giros lentos', 'deltoides-anterior', ['antebrazo'], 'mancuerna', 'kg', false, { medida: 's' }),
  ej('muneca', 'Extensión y flexión de muñeca', 'antebrazo', [], 'mancuerna', 'kg', false),
  ej('barbilla', 'Cuello: retraer la barbilla', 'cuello', [], 'corporal', 'kg', false, { sinLastre: true }),
  ej('cuello-mano', 'Cuello: empujar contra tu mano (4 direcciones)', 'cuello', [], 'corporal', 'kg', false, seg),
  ej('cuello-liga', 'Cuello: liga sostenida', 'cuello', [], 'corporal', 'kg', false, seg),
];

// [ejercicioId, series, min, max, descanso (s), repeticiones en reserva, extras]
const dia = (id, nombre, diaSemana, filas, extra = {}) => ({
  id, nombre, diaSemana, ...extra,
  ejercicios: filas.map(([ejercicioId, series, min, max, descanso, rir, mas]) => ({ ejercicioId, series, min, max, descanso, rir, ...mas })),
});
// unPaso: nunca sube dos escalones de golpe (bisagras). circuito: 2 vueltas al inicio y 3 desde la semana 9.
const unPaso = { unPaso: true };
const circuito = { circuito: true };

export const CALENTAMIENTO = 'Calienta 10 min: 5 de bici o caminata; luego curl-up, plancha lateral y bird dog sosteniendo 8 s; y una serie ligera del primer ejercicio.';

const circuitoD = [
  ['pajaros-maquina', 3, 15, 15, 0, 3], ['dead-bug', 3, 8, 8, 0, 3], ['muneca', 3, 15, 15, 0, 3], ['caminata-granjero', 3, 30, 30, 90, 3],
];

export const RUTINA_PILOTO = {
  id: 'piloto', nombre: 'Piloto 2027', inicio: '2027-01-11',
  fases: [
    {
      id: 'p0', nombre: 'Regreso gradual', desdeSemana: 1,
      nota: `${CALENTAMIENTO} Usa un peso con el que te sobren 4 repeticiones; desde la semana 3, que te sobren 3.`,
      dias: [
        dia('p0-a', 'Gym A', 1, [
          ['prensa', 3, 10, 12, 90, 4], ['remo-maquina', 3, 10, 12, 90, 4], ['extension-espalda', 3, 10, 12, 60, 4, { sinLastre: true }],
          ['press-banca', 2, 10, 12, 90, 4], ['bisagra-palo', 2, 10, 10, 45, 4], ['plancha-frontal', 2, 20, 30, 45, 4],
          ['barbilla', 1, 8, 10, 30, 4], ['cuello-mano', 2, 8, 10, 30, 4],
        ]),
        dia('p0-b', 'Gym B', 3, [
          ['sentadilla-goblet', 3, 10, 10, 90, 4], ['dominadas', 3, 4, 5, 120, 4, { sinLastre: true }], ['press-hombro-maquina', 3, 10, 12, 90, 4],
          ['puente-gluteo', 2, 12, 15, 60, 4], ['pallof', 2, 10, 10, 45, 4], ['pantorrilla-pie', 2, 12, 15, 45, 4],
        ]),
        dia('p0-c', 'Gym C', 5, [
          ['rumano-mancuernas', 3, 10, 10, 90, 4, unPaso], ['subida-banco', 3, 8, 8, 90, 4], ['remo-un-brazo', 3, 10, 12, 60, 4],
          ['lagartija-inclinada', 2, 8, 10, 60, 4], ['caminata-una-mancuerna', 2, 20, 20, 60, 4], ['dead-bug', 2, 6, 8, 45, 4],
          ['barbilla', 1, 8, 10, 30, 4], ['cuello-mano', 2, 8, 10, 30, 4],
        ]),
        dia('p-pruebas', 'Pruebas de fuerza', null, [
          ['prensa', 1, 5, 5, 180, 1, { prueba: 'carga' }], ['press-banca', 1, 5, 5, 180, 1, { prueba: 'carga' }],
          ['remo-maquina', 1, 5, 5, 180, 1, { prueba: 'carga' }], ['lagartijas', 1, 1, 50, 120, 0, { prueba: 'maximo' }],
        ], { pruebas: true }),
      ],
    },
    {
      id: 'p1', nombre: 'Base', desdeSemana: 5,
      nota: `${CALENTAMIENTO} Lo último del Gym C es un circuito: una serie de cada ejercicio, descansas 60 s y repites.`,
      dias: [
        dia('p1-a', 'Gym A', 1, [
          ['sentadilla-goblet', 3, 8, 10, 120, 3], ['prensa-una-pierna', 3, 8, 10, 90, 3], ['press-banca', 3, 8, 12, 90, 3],
          ['extension-espalda-pausa', 3, 20, 40, 60, 3], ['pantorrilla-pie', 3, 12, 15, 60, 2], ['plancha-frontal', 3, 25, 45, 45, 3],
          ['cuello-mano', 2, 10, 15, 30, 3],
        ]),
        dia('p1-b', 'Gym B', 3, [
          ['remo-maquina', 3, 8, 12, 90, 3], ['press-hombro-maquina', 3, 8, 12, 90, 3], ['dominadas', 3, 5, 8, 120, 3, { sinLastre: true }],
          ['press-inclinado', 3, 8, 12, 90, 3], ['pajaros-maquina', 2, 12, 15, 60, 3], ['pallof', 3, 10, 10, 45, 3],
        ]),
        dia('p1-c', 'Gym C', 5, [
          ['rumano-mancuernas', 3, 8, 10, 120, 3, unPaso], ['zancada', 3, 8, 8, 90, 3], ['remo-un-brazo', 3, 10, 10, 60, 3],
          ['caminata-una-mancuerna', 3, 25, 30, 60, 3], ['plancha-lateral', 2, 20, 40, 45, 3],
          ['cuello-mano', 2, 10, 15, 30, 3],
          ['volante-disco', 3, 40, 40, 0, 3, circuito], ['caminata-granjero', 3, 30, 30, 0, 3, circuito], ['dead-bug', 3, 8, 8, 60, 3, circuito],
        ]),
        dia('p1-d', 'Gym D (opcional)', null, [
          ['pajaros-maquina', 3, 12, 15, 60, 3], ['volante-disco', 3, 30, 40, 60, 3], ['caminata-granjero', 3, 30, 30, 60, 3],
          ['muneca', 2, 15, 15, 45, 3], ['dead-bug', 3, 8, 8, 45, 3],
        ]),
      ],
    },
    {
      id: 'p2', nombre: 'Fuerza y motor', desdeSemana: 13,
      nota: `${CALENTAMIENTO} Si el rumano todavía te molesta, no pases al peso muerto elevado: sigue con rumano ligero.`,
      dias: [
        dia('p2-a', 'Gym A', 1, [
          ['hack-squat', 3, 5, 6, 150, 3], ['prensa-una-pierna', 3, 6, 8, 120, 3], ['press-banca', 3, 5, 8, 120, 3],
          ['extension-espalda', 3, 8, 10, 90, 3, unPaso], ['pantorrilla-pie', 3, 8, 12, 60, 2], ['plancha-alcance', 3, 6, 8, 60, 3],
          ['cuello-liga', 2, 20, 30, 30, 3],
        ]),
        dia('p2-b', 'Gym B', 3, [
          ['remo-maquina', 3, 6, 8, 120, 3], ['press-hombro-maquina', 3, 6, 8, 120, 3], ['dominadas', 3, 6, 8, 120, 3],
          ['lagartijas', 2, 10, 20, 90, 2], ['pajaros-maquina', 3, 12, 15, 60, 2], ['pallof-pausa', 3, 15, 20, 45, 3],
        ]),
        dia('p2-c', 'Gym C', 5, [
          ['peso-muerto-elevado', 3, 5, 6, 150, 3, unPaso], ['bulgara', 3, 6, 8, 120, 3], ['remo-un-brazo', 3, 8, 10, 90, 2],
          ['caminata-una-mancuerna', 3, 30, 30, 60, 3], ['plancha-lateral-pierna', 3, 15, 30, 45, 2],
          ['cuello-liga', 2, 20, 30, 30, 3],
          ['volante-disco', 3, 40, 40, 0, 3, circuito], ['caminata-granjero', 3, 30, 30, 0, 3, circuito], ['dead-bug', 3, 8, 8, 60, 3, circuito],
        ]),
        dia('p2-d', 'Gym D (opcional)', null, [
          ['pajaros-maquina', 3, 12, 15, 60, 3], ['volante-disco', 3, 30, 40, 60, 3], ['caminata-granjero', 3, 30, 30, 60, 3],
          ['muneca', 2, 15, 15, 45, 3], ['dead-bug', 3, 8, 8, 45, 3],
        ]),
      ],
    },
    {
      id: 'p3', nombre: 'Específica con calor', desdeSemana: 18,
      nota: `${CALENTAMIENTO} Frenado: empuja rápido, pausa 2 s y regresa lento.`,
      dias: [
        dia('p3-a', 'Gym A', 1, [
          ['hack-squat', 3, 5, 5, 120, 3], ['prensa-frenado', 3, 12, 15, 60, 3], ['extension-espalda-pausa', 3, 30, 45, 60, 3],
          ['lagartijas', 3, 10, 15, 60, 3], ['pantorrilla-pie', 3, 15, 15, 45, 2], ['cuello-liga', 2, 20, 30, 30, 3],
        ]),
        dia('p3-b', 'Gym B', 3, [
          ['remo-maquina', 3, 10, 12, 60, 3], ['press-hombro-maquina', 3, 10, 12, 60, 3], ['dominadas', 2, 6, 10, 120, 3],
          ['volante-disco', 3, 45, 60, 60, 3], ['pallof-pausa', 3, 20, 30, 45, 3],
        ]),
        dia('p3-c', 'Gym C', 5, [
          ['peso-muerto-elevado', 3, 5, 6, 120, 3, unPaso], ['bulgara', 2, 8, 8, 90, 3], ['remo-un-brazo', 3, 10, 12, 60, 3],
          ['caminata-granjero', 4, 30, 40, 60, 3], ['plancha-lateral', 2, 30, 45, 45, 2], ['cuello-liga', 2, 20, 30, 30, 3],
        ]),
        dia('p3-d', 'Gym D (opcional)', null, circuitoD),
      ],
    },
    {
      id: 'p4', nombre: 'Carrera y mantenimiento', desdeSemana: 27,
      nota: `${CALENTAMIENTO} En semana de carrera en pista: 2 series en A y B, sin cuello el miércoles, y descansa el viernes.`,
      dias: [
        dia('p4-a', 'Gym A', 1, [
          ['hack-squat', 3, 4, 6, 120, 3], ['prensa-frenado', 2, 10, 12, 60, 3], ['press-banca', 2, 6, 8, 90, 3],
          ['extension-espalda', 2, 10, 12, 60, 3, unPaso], ['plancha-alcance', 2, 8, 8, 45, 3], ['cuello-liga', 2, 20, 30, 30, 3],
        ]),
        dia('p4-b', 'Gym B', 3, [
          ['remo-maquina', 3, 6, 10, 90, 3], ['press-hombro-maquina', 2, 8, 10, 90, 3], ['dominadas', 2, 6, 10, 90, 3],
          ['volante-disco', 2, 45, 60, 60, 3], ['pallof', 2, 10, 10, 45, 3],
        ]),
        dia('p4-c', 'Gym C', 5, [
          ['peso-muerto-elevado', 3, 5, 6, 120, 3, unPaso], ['bulgara', 2, 8, 8, 90, 3], ['pantorrilla-pie', 2, 12, 15, 45, 3],
          ['caminata-una-mancuerna', 3, 30, 30, 60, 3], ['plancha-lateral', 2, 30, 45, 45, 3], ['cuello-liga', 2, 20, 30, 30, 3],
        ]),
        dia('p4-d', 'Gym D (opcional)', null, circuitoD.map(([id, , ...r]) => [id, 2, ...r])),
      ],
    },
  ],
};

// ---------- calendario de cardio ----------
const km = (n) => ({ texto: `${n} km suaves`, km: n });
const t = (texto) => ({ texto });
const camina = (min) => t(`${min} min de caminata inclinada`);
const intervalos = (n, min) => t(`Intervalos: ${n} × ${min} min fuertes, 3 min suaves entre cada uno`);
const umbral = (min) => t(`Umbral: 2 × ${min} min, 4 min suaves en medio`);
const prueba = t('Prueba de 2.4 km, siempre en la misma caminadora');
const calor = (min) => t(`${min} min suaves en calor`);

// semana: [martes, jueves, sábado]
const CARDIO = {
  1: [km(3), null, km(3)], 2: [km(3), null, km(3.5)], 3: [km(3.5), null, km(4)], 4: [km(3.5), null, prueba],
  5: [intervalos(3, 3), camina(25), km(4.5)], 6: [intervalos(3, 3), camina(25), km(5)], 7: [intervalos(4, 3), km(3), km(5.5)],
  8: [intervalos(2, 3), camina(20), km(4)], 9: [intervalos(3, 4), km(3.5), km(6)], 10: [intervalos(3, 4), km(3.5), km(6.5)],
  11: [intervalos(4, 4), km(4), km(7)], 12: [t('20 a 25 min suaves'), camina(20), prueba],
  13: [intervalos(4, 4), km(4), km(7.5)], 14: [intervalos(4, 4), km(4), km(8)], 15: [intervalos(4, 4), km(4.5), km(8.5)],
  16: [intervalos(4, 4), km(4.5), km(9)], 17: [intervalos(2, 4), km(3), km(6)],
  18: [calor(30), null, calor(40)], 19: [calor(50), null, calor(60)],
  20: [intervalos(4, 4), km(4.5), km(9.5)], 21: [umbral(15), km(4.5), km(10)], 22: [intervalos(2, 4), km(3), km(7)],
  23: [umbral(20), km(5), km(11)], 24: [intervalos(4, 4), km(5), km(12)],
  25: [t('Simulacro: 40 min continuos a esfuerzo 6-7 de 10'), km(5), km(13)], 26: [t('20 a 25 min suaves'), camina(20), prueba],
};
const DESCARGAS = [8, 12, 17, 22, 26, 32, 38, 44, 50];
const PRUEBAS = [4, 12, 26, 50];
const CALOR_TRAS_GYM = { 18: [20, 25, 30], 19: [40, 40, 45] };
const TRONCO = 'Hoy mides tu tronco en lugar del core: plancha frontal, plancha lateral de cada lado y Sørensen (boca abajo, tronco horizontal, máximo 4 min). Omite Sørensen si te molesta la espalda.';

const DIA_MS = 86400000;
const fechaDe = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };

/** Lunes (00:00 local) de la semana de `f`. */
export function lunesDe(f) {
  const d = new Date(f);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
}

function cardioDe(n) {
  if (CARDIO[n]) return CARDIO[n];
  if (PRUEBAS.includes(n)) return CARDIO[26];
  if (DESCARGAS.includes(n)) return CARDIO[22];
  return [(n - 27) % 2 === 0 ? intervalos(4, 4) : umbral(20), km(5), { texto: '8 a 13 km suaves', km: 8 }];
}

/**
 * Qué toca en la semana de `fecha`. Antes del inicio devuelve la semana 1 con `antes: true`.
 * cardio va por día de la semana (0 domingo … 6 sábado).
 */
export function semanaPlan(rutina, fecha = new Date()) {
  const inicio = lunesDe(fechaDe(rutina.inicio));
  const real = Math.floor(Math.round((lunesDe(fecha) - inicio) / DIA_MS) / 7) + 1;
  const n = Math.max(1, real);
  const fase = rutina.fases.filter((f) => f.desdeSemana <= n).at(-1);
  const [mar, jue, sab] = cardioDe(n);
  const cardio = Object.fromEntries([[2, mar], [4, jue], [6, sab]].filter(([, c]) => c));
  const pruebas = PRUEBAS.includes(n);
  return {
    n, fase, antes: real < 1, cardio, pruebas,
    lunes: new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + (n - 1) * 7),
    descarga: DESCARGAS.includes(n), calor: n in CALOR_TRAS_GYM,
    trasGym: Object.fromEntries((CALOR_TRAS_GYM[n] || []).map((min, i) => [i * 2 + 1, `Al terminar: ${min} min suaves en calor`])),
    guia: n === 3 || pruebas && n !== 4 ? { 3: TRONCO } : {},
  };
}

/** Plan de un ejercicio con los cambios de la semana: series, reserva y si toca progresar. */
export function ajustarPlan(p, sem) {
  if (!sem) return { ...p };
  let { series, rir } = p;
  if (!p.prueba) {
    if (sem.n === 1) series = Math.max(1, series - 1);
    else if (sem.n === 2 || sem.n === 4 || sem.calor) series = Math.min(series, 2);
    else if (sem.n < 9 && p.circuito) series = Math.min(series, 2);
    if (sem.descarga) series = Math.ceil(series / 2);
    if (sem.n === 3 || sem.n === 4) rir = Math.min(rir ?? 3, 3);
  }
  return { ...p, series, rir, sinSubir: sem.n <= 2 || sem.n === 4 || sem.descarga };
}

/** El día de gym que toca ese día de la semana (en semana de pruebas, el lunes cambia). */
export function diaDeGym(rutina, sem, diaSemana) {
  if (sem.pruebas && diaSemana === 1) return rutina.fases.flatMap((f) => f.dias).find((d) => d.pruebas) || null;
  return sem.fase.dias.find((d) => d.diaSemana === diaSemana) || null;
}

/** Cambia un ejercicio por otro en toda la rutina, con las mismas series. Devuelve true si cambió algo. */
export function cambiarEjercicio(rutina, de, a) {
  let cambio = false;
  for (const d of rutina.fases.flatMap((f) => f.dias)) {
    if (d.ejercicios.some((p) => p.ejercicioId === a)) continue;
    for (const p of d.ejercicios) if (p.ejercicioId === de) { p.ejercicioId = a; cambio = true; }
  }
  return cambio;
}
