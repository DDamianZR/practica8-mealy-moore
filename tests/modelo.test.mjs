import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearSim, tramosCarta, filasTabla } from '../kit/sim.js';
import { modelo, MEALY, MOORE, MEALY_ENUNCIADO, correr, aperturas, mealyEcuaciones, mooreEcuaciones, openMoore } from '../src/modelo.js';

const todas = (n) => Array.from({ length: 2 ** n }, (_, v) => v.toString(2).padStart(n, '0'));

test('1101 abre una vez, en el cuarto pulso, en las dos máquinas', () => {
  const t = correr('1101');
  assert.deepEqual(t.map((p) => p.openMealy), [0, 0, 0, 1]);
  assert.deepEqual(t.map((p) => p.openMoore), [0, 0, 0, 1]);
  assert.deepEqual(t.map((p) => p.m), [1, 2, 3, 0]); // Mealy regresa a S0 al abrir
  assert.deepEqual(t.map((p) => p.o), [1, 2, 3, 4]); // Moore pasa por S4
});
test('después de abrir regresan al estado inicial', () => {
  assert.equal(correr('11010').at(-1).m, 0);
  assert.equal(correr('11010').at(-1).o, 0);
});
test('1101101: sin traslape, las dos abren una sola vez', () => {
  assert.deepEqual(aperturas('1101101'), { mealy: 1, moore: 1 });
});
test('contraejemplo: con la tabla Mealy del enunciado 1101101 abre dos veces', () => {
  assert.equal(aperturas('1101101', MEALY_ENUNCIADO).mealy, 2);
  assert.equal(aperturas('1101101').moore, 1);
});
test('la contraseña dos veces seguidas (11011101) abre dos veces', () => {
  assert.deepEqual(aperturas('11011101'), { mealy: 2, moore: 2 });
});
test('un bit incorrecto reinicia la búsqueda en cualquier posición', () => {
  assert.equal(correr('0').at(-1).m, 0);          // primer bit incorrecto
  assert.equal(correr('10').at(-1).m, 0);         // segundo
  assert.equal(correr('111').at(-1).m, 2);        // tercero: un 1 de más conserva "11"
  assert.equal(correr('1100').at(-1).m, 0);       // cuarto
  for (const c of ['0', '10', '1100', '1011', '0110']) assert.deepEqual(aperturas(c), { mealy: 0, moore: 0 }, c);
  assert.deepEqual(aperturas('11101'), { mealy: 1, moore: 1 }); // 1(1101)
});
test('Mealy corregida y Moore son equivalentes: mismas aperturas en todas las cadenas de hasta 12 bits', () => {
  for (let n = 1; n <= 12; n++) for (const c of todas(n)) {
    const t = correr(c);
    for (const p of t) assert.equal(p.openMealy, p.openMoore, c);
  }
});
test('abren exactamente cuando aparece 1101 sin reutilizar bits', () => {
  for (const c of todas(12)) {
    let resto = c; let esperadas = 0;
    for (let i = resto.indexOf('1101'); i >= 0; i = resto.indexOf('1101')) { esperadas += 1; resto = resto.slice(i + 4); }
    assert.equal(aperturas(c).mealy, esperadas, c);
  }
});
test('las ecuaciones del circuito dan lo mismo que las tablas', () => {
  for (let s = 0; s < 4; s++) for (const x of [0, 1]) assert.deepEqual(mealyEcuaciones(s, x), MEALY[s][x], `Mealy S${s}, X=${x}`);
  for (let s = 0; s < 5; s++) for (const x of [0, 1]) assert.equal(mooreEcuaciones(s, x), MOORE[s][x], `Moore S${s}, X=${x}`);
});
test('Moore es Mealy más un flip-flop: Q1Q0 coinciden y Q2 es la salida Mealy registrada', () => {
  for (const c of todas(10)) for (const p of correr(c)) {
    assert.equal(p.o & 3, p.m, c);
    assert.equal(p.o >> 2, p.openMealy, c);
  }
});
test('diferencia temporal: Mealy sube antes del flanco y Moore después', () => {
  const sim = crearSim(modelo);
  for (const b of '110') { sim.nivel('X', Number(b)); sim.pulsar('CLK'); }
  sim.nivel('X', 1); // cuarto bit presente, todavía sin flanco
  assert.equal(sim.senales().OPEN_MEALY, 1);
  assert.equal(sim.senales().OPEN_MOORE, 0);
  assert.deepEqual(sim.salidas().pines, { D5: 1, D6: 0, D13: 1 });
  sim.pulsar('CLK');
  assert.equal(sim.senales().OPEN_MEALY, 0);
  assert.equal(sim.senales().OPEN_MOORE, 1);
  sim.pulsar('CLK');
  assert.equal(openMoore(sim.est.o), 0); // Moore dura exactamente un periodo
  const tr = tramosCarta(sim.hist);
  const f4 = tr.findIndex((t) => t.flanco && t.n === 4);
  assert.equal(tr[f4 - 1].v.OPEN_MEALY, 1); assert.equal(tr[f4 - 1].v.OPEN_MOORE, 0);
  assert.equal(tr[f4].v.OPEN_MEALY, 0); assert.equal(tr[f4].v.OPEN_MOORE, 1);
});
test('tabla: OPEN Mealy se registra en el pulso 4 junto con OPEN Moore', () => {
  const sim = crearSim(modelo);
  sim.enviar('1101');
  const filas = filasTabla(sim.hist, [{ k: 'n' }, { k: 'X', de: 'antes' }, { k: 'OPEN_MEALY', de: 'antes' }, { k: 'OPEN_MOORE' }]);
  assert.deepEqual(filas.map((f) => f.celdas.join('')), ['0000', '1100', '2100', '3000', '4111']);
});
test('RESET regresa las dos máquinas a S0 y el LCD lo muestra', () => {
  const sim = crearSim(modelo);
  sim.enviar('110'); sim.pulsar('RST');
  assert.deepEqual(sim.salidas().lcd, ['Mealy S0 OPEN=0', 'Moore S0 OPEN=0']);
});
test('el reloj automático obedece al potenciómetro', () => {
  const sim = crearSim(modelo);
  sim.nivel('X', 1); sim.pot('VEL', 1023); sim.avanzar(170);
  assert.equal(sim.n, 2);
  assert.equal(sim.est.m, 2);
});
