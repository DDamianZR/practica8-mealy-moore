// Modelo único del control de acceso con la secuencia 1101, en versión Mealy y Moore.
// Las dos máquinas reciben la misma X y el mismo reloj. De aquí salen la protoboard, el LCD,
// los diagramas de estados, el circuito lógico, la tabla, la carta de tiempos y el monitor serie.
import { periodoVel } from '../kit/arduino.js';

// MEALY[estado][x] = [siguiente, OPEN]. Tabla corregida: S3 con 1 abre y regresa a S0.
export const MEALY = [[[0, 0], [1, 0]], [[0, 0], [2, 0]], [[3, 0], [2, 0]], [[0, 0], [0, 1]]];
// Tabla tal como viene en el enunciado: S3 con 1 va a S1 (reutiliza el último 1: traslape).
export const MEALY_ENUNCIADO = [[[0, 0], [1, 0]], [[0, 0], [2, 0]], [[3, 0], [2, 0]], [[0, 0], [1, 1]]];
// MOORE[estado][x] = siguiente. OPEN = 1 solo en S4.
export const MOORE = [[0, 1], [0, 2], [3, 2], [0, 4], [0, 1]];
export const openMoore = (s) => (s === 4 ? 1 : 0);
export const openMealy = (s, x) => MEALY[s][x ? 1 : 0][1];

// Circuito equivalente con codificación binaria (S0 = 00 ... S3 = 11; Moore agrega Q2, S4 = 100).
//   D1 = Q1·Q0' + Q1'·Q0·X      D0 = Q0'·(Q1 xor X)      OPEN Mealy = Q1·Q0·X
//   D2 = Q1·Q0·X (la salida Mealy registrada)             OPEN Moore = Q2
export function nodos(q1, q0, x) {
  const g1 = q1 & (q0 ^ 1);
  const g2 = (q1 ^ 1) & q0 & x;
  const xor = q1 ^ x;
  return { g1, g2, d1: g1 | g2, xor, d0: (q0 ^ 1) & xor, open: q1 & q0 & x };
}
export function mealyEcuaciones(s, x) {
  const n = nodos((s >> 1) & 1, s & 1, x ? 1 : 0);
  return [(n.d1 << 1) | n.d0, n.open];
}
export function mooreEcuaciones(s, x) {
  const n = nodos((s >> 1) & 1, s & 1, x ? 1 : 0);
  return (n.open << 2) | (n.d1 << 1) | n.d0;
}

// Recorre una cadena de bits y devuelve, por pulso, si cada máquina abrió.
// Mealy abre durante el pulso (antes del flanco); Moore queda abierta después de ese flanco.
export function correr(bits, tablaMealy = MEALY) {
  let m = 0; let o = 0;
  return [...bits].map((c) => {
    const x = Number(c);
    const [mSig, om] = tablaMealy[m][x];
    const r = { x, mAntes: m, m: mSig, openMealy: om, oAntes: o, o: MOORE[o][x], openMoore: openMoore(MOORE[o][x]) };
    m = r.m; o = r.o;
    return r;
  });
}
export const aperturas = (bits, tablaMealy = MEALY) => {
  const t = correr(bits, tablaMealy);
  return { mealy: t.filter((p) => p.openMealy).length, moore: t.filter((p) => p.openMoore).length };
};

function flanco(est, x) {
  const [m, om] = MEALY[est.m][x];
  const o = MOORE[est.o][x];
  const n = est.n + 1;
  const linea = `n=${n} X=${x} Mealy S${est.m}->S${m} OPEN=${om} | Moore S${est.o}->S${o} OPEN=${openMoore(o)}`;
  return { est: { ...est, m, o, n, latido: est.latido ? 0 : 1, ultM: `M${est.m}-${x}`, ultO: `O${est.o}-${x}`, am: est.am + om, ao: est.ao + openMoore(o) }, serie: [linea], flanco: true };
}
const reset = (est) => ({ est: { ...est, m: 0, o: 0, ultM: null, ultO: null, am: 0, ao: 0 }, serie: ['RESET -> Mealy S0, Moore S0'] });

export const modelo = {
  entradas: { X: { tipo: 'boton' }, CLK: { tipo: 'boton' }, RST: { tipo: 'boton' }, VEL: { tipo: 'pot', ini: 0 } },
  inicial: () => ({ m: 0, o: 0, n: 0, latido: 0, forzado: null, ultM: null, ultO: null, am: 0, ao: 0 }),
  arranque: () => ['Practica 8: control de acceso 1101, Mealy y Moore', "X=D2 CLK=D3 RESET=D4. Envia bits (ej. 1101) o 'r' para RESET.", 'n=0 Mealy S0 OPEN=0 | Moore S0 OPEN=0'],
  boton(est, id, ent) {
    if (id === 'CLK') return flanco(est, ent.X ? 1 : 0);
    if (id === 'RST') return reset(est);
    return null;
  },
  tick: (est, ent) => flanco(est, ent.X ? 1 : 0),
  periodo: (est, ent) => periodoVel(ent.VEL),
  periodoDe: periodoVel,
  // Por Serial: cada '0' o '1' es un bit de X con su pulso de reloj; 'r' es RESET.
  texto(est, txt) {
    const pasos = [];
    let e = est;
    for (const c of txt) {
      if (c === '0' || c === '1') {
        e = { ...e, forzado: Number(c) }; pasos.push({ est: e });
        const r = flanco(e, Number(c)); e = r.est; pasos.push(r);
      } else if (c === 'r' || c === 'R') { const r = reset(e); e = r.est; pasos.push(r); }
    }
    pasos.push({ est: { ...e, forzado: null } });
    return pasos;
  },
  senales(est, ent) {
    const x = est.forzado ?? (ent.X ? 1 : 0);
    const q1 = (est.m >> 1) & 1; const q0 = est.m & 1;
    const n = nodos(q1, q0, x);
    return { X: x, M: est.m, O: est.o, OPEN_MEALY: openMealy(est.m, x), OPEN_MOORE: openMoore(est.o),
      Q1: q1, Q1N: q1 ^ 1, Q0: q0, Q0N: q0 ^ 1, G1: n.g1, G2: n.g2, D1: n.d1, XOR: n.xor, D0: n.d0, Q2: (est.o >> 2) & 1 };
  },
  salidas(est, ent) {
    const x = est.forzado ?? (ent.X ? 1 : 0);
    const om = openMealy(est.m, x);
    return { pines: { D5: om, D6: openMoore(est.o), D13: est.latido },
      lcd: [`Mealy S${est.m} OPEN=${om}`, `Moore S${est.o} OPEN=${openMoore(est.o)}`] };
  },
  resumen(est, ent) {
    const x = est.forzado ?? (ent.X ? 1 : 0);
    return `X = ${x}   Mealy S${est.m} OPEN=${openMealy(est.m, x)}   Moore S${est.o} OPEN=${openMoore(est.o)}   aperturas: Mealy ${est.am}, Moore ${est.ao}`;
  },
};
