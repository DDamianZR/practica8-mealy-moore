import { iniciarPractica } from '../kit/app.js';
import { modelo, aperturas, MEALY_ENUNCIADO, MEALY, MOORE } from './modelo.js';
import { hw } from './hardware.js';
import { contenido } from './contenido.js';

const S = (v) => `S${v}`;
const paso = (k) => (v, e) => (e.tipo === 'ini' ? S(v) : `${S(e.antes[k])}→${S(v)}`);
const bit = (b) => [['nivel', 'X', Number(b)], ['pulsar', 'CLK']];
const bits = (c) => [...c].flatMap(bit);

// Los dos diagramas comparten la misma geometría: Moore es Mealy con S4 intercalado en el regreso.
const P = { S1: [90, 70], S2: [400, 70], S3: [400, 230], S4: [245, 230], S0: [90, 230] };
const nodo = (id, extra) => ({ id, x: P[id][0], y: P[id][1], ...extra });

iniciarPractica({
  num: 8,
  titulo: 'Máquinas de Mealy y Moore',
  subtitulo: 'Control de acceso que abre con la secuencia 1101, en un Arduino UNO',
  modelo,
  hw,
  sketch: { ruta: 'arduino/mealy_moore/mealy_moore.ino', nombre: 'mealy_moore.ino', librerias: 'LiquidCrystal (viene con el IDE de Arduino)' },
  ayuda: 'En la protoboard, <b>X</b> se queda presionado al hacer clic (X = 1) y <b>CLK</b> da un flanco por pulsación. Con 110 ya leído, pon X = 1 sin dar el pulso: el LED de Mealy enciende de inmediato y el de Moore espera al flanco. Teclas: <kbd>X</kbd> dato, <kbd>C</kbd> o <kbd>espacio</kbd> reloj, <kbd>R</kbd> botón RESET.',
  controles: {
    paso: { id: 'CLK', etiqueta: 'Pulso de reloj' },
    velocidad: 'VEL',
    demos: [
      { nombre: 'Secuencia correcta 1101 (Mealy abre antes del flanco)', pasos: [['reiniciar'], ...bits('110'), ['nivel', 'X', 1], ['espera', 1500], ['pulsar', 'CLK'], ['espera', 900], ['nivel', 'X', 0], ['pulsar', 'CLK']] },
      { nombre: '1101101: sin traslape, abre una sola vez', pasos: [['reiniciar'], ...bits('1101101'), ['nivel', 'X', 0]] },
      { nombre: 'Contraseña dos veces seguidas: 11011101', pasos: [['reiniciar'], ...bits('11011101'), ['nivel', 'X', 0]] },
      { nombre: 'Bit incorrecto: 1100 y luego 1011', pasos: [['reiniciar'], ...bits('1100'), ['espera', 700], ...bits('1011'), ['nivel', 'X', 0]] },
    ],
  },
  tabla: {
    titulo: 'Tabla de estados',
    leyenda: 'Estado y salida de las dos máquinas en cada pulso de reloj',
    columnas: [
      { k: 'n', t: 'Pulso' },
      { k: 'X', t: 'X', de: 'antes', ayuda: 'Valor de X en el flanco' },
      { k: 'M', t: 'Mealy', fmt: paso('M'), grupo: 'b' },
      { k: 'OPEN_MEALY', t: 'OPEN Mealy', de: 'antes', ayuda: 'Salida durante la transición (antes del flanco)' },
      { k: 'O', t: 'Moore', fmt: paso('O'), grupo: 'b2' },
      { k: 'OPEN_MOORE', t: 'OPEN Moore', ayuda: 'Salida del estado al que se llega (después del flanco)' },
    ],
    nota: 'Cada renglón es un flanco de reloj. OPEN Mealy es la salida durante esa transición (ya estaba activa antes del flanco); OPEN Moore es la salida del estado al que se llega (se activa después del flanco). Por eso coinciden en el mismo renglón aunque en el tiempo Mealy va adelante.',
  },
  serie: { ejemplo: 'r1101', nota: 'Envía bits (por ejemplo <code>1101</code>): cada uno entra con su pulso de reloj. <code>r</code> equivale al botón RESET.' },
  carta: {
    senales: [
      { k: 'CLK', tipo: 'clk' },
      { k: 'X', entrada: true, cls: 'entrada' },
      { k: 'M', etq: 'Estado Mealy', tipo: 'bus', fmt: S },
      { k: 'OPEN_MEALY', etq: 'OPEN Mealy' },
      { k: 'O', etq: 'Estado Moore', tipo: 'bus', fmt: S },
      { k: 'OPEN_MOORE', etq: 'OPEN Moore' },
    ],
    intro: 'Se dibuja con el mismo historial que llena la tabla. OPEN Mealy sube en cuanto X vale 1 estando en S3, <b>antes</b> del flanco, y baja con él; OPEN Moore sube justo <b>después</b> de ese mismo flanco y dura un periodo completo.',
  },
  fsmTitulo: 'Diagramas de estados',
  fsmIntro: 'Las dos máquinas reciben la misma X y el mismo reloj. En Mealy la salida va en la flecha (X / OPEN); en Moore va dentro del estado. Moore necesita el estado S4 para poder decir "abierto".',
  fsm: [
    {
      titulo: 'Mealy: 4 estados, la salida está en la transición (X / OPEN)',
      w: 500, h: 322,
      estados: [nodo('S0', { sub: 'espera', inicial: true }), nodo('S1', { sub: 'leyó 1' }), nodo('S2', { sub: 'leyó 11' }), nodo('S3', { sub: 'leyó 110' })],
      trans: [
        { id: 'M0-0', de: 'S0', a: 'S0', etq: '0/0', ang: 200 },
        { id: 'M0-1', de: 'S0', a: 'S1', etq: '1/0', c: 20, sep: 18 },
        { id: 'M1-0', de: 'S1', a: 'S0', etq: '0/0', c: 20, sep: 18 },
        { id: 'M1-1', de: 'S1', a: 'S2', etq: '1/0' },
        { id: 'M2-1', de: 'S2', a: 'S2', etq: '1/0', ang: 45 },
        { id: 'M2-0', de: 'S2', a: 'S3', etq: '0/0', sep: 18 },
        { id: 'M3-1', de: 'S3', a: 'S0', etq: '1/1  abre', c: 30 },
        { id: 'M3-0', de: 'S3', a: 'S0', etq: '0/0', c: -30 },
      ],
      estado: (v, sim) => ({ actual: S(v.M), ultima: sim.est.ultM, pulso: sim.n }),
    },
    {
      titulo: 'Moore: 5 estados, la salida está en el estado',
      w: 500, h: 322,
      estados: [nodo('S0', { sub: 'OPEN=0', inicial: true }), nodo('S1', { sub: 'OPEN=0' }), nodo('S2', { sub: 'OPEN=0' }), nodo('S3', { sub: 'OPEN=0' }), nodo('S4', { sub: 'OPEN=1', acepta: true })],
      trans: [
        { id: 'O0-0', de: 'S0', a: 'S0', etq: '0', ang: 200 },
        { id: 'O0-1', de: 'S0', a: 'S1', etq: '1', c: 20, sep: 14 },
        { id: 'O1-0', de: 'S1', a: 'S0', etq: '0', c: 20, sep: 14 },
        { id: 'O1-1', de: 'S1', a: 'S2', etq: '1' },
        { id: 'O2-1', de: 'S2', a: 'S2', etq: '1', ang: 45 },
        { id: 'O2-0', de: 'S2', a: 'S3', etq: '0', sep: 14 },
        { id: 'O3-1', de: 'S3', a: 'S4', etq: '1' },
        { id: 'O3-0', de: 'S3', a: 'S0', etq: '0', c: -124 },
        { id: 'O4-0', de: 'S4', a: 'S0', etq: '0' },
        { id: 'O4-1', de: 'S4', a: 'S1', etq: '1' },
      ],
      estado: (v, sim) => ({ actual: S(v.O), ultima: sim.est.ultO, pulso: sim.n }),
    },
  ],
  logica: {
    titulo: 'Circuito lógico equivalente',
    intro: 'Con codificación binaria (S0 = 00, S1 = 01, S2 = 10, S3 = 11) la máquina de Mealy son dos flip-flops D y su salida es una compuerta que mira directamente a X. La de Moore usa los mismos dos flip-flops y agrega un tercero, FF2, que guarda esa salida en el flanco: S4 = 100 y OPEN Moore = Q2. Los cables que se cruzan sin punto no están conectados.',
    w: 850, h: 352,
    dibujar(e) {
      const xX = 120; const xQ0n = 150; const xQ0 = 175; const xQ1n = 200; const xQ1 = 225;
      const ff1 = e.ffd(520, 82, { nombre: 'FF1', q: 'Q1', qn: true });
      const ff0 = e.ffd(520, 168, { nombre: 'FF0', q: 'Q0', qn: true });
      const ff2 = e.ffd(650, 244, { nombre: 'FF2 (solo Moore)', q: 'Q2' });
      const g1 = e.compuerta('and', 300, 62);
      const g2 = e.compuerta('and', 300, 100, { n: 3 });
      const or = e.compuerta('or', 390, 84);
      const xor = e.compuerta('xor', 300, 190);
      const g4 = e.compuerta('and', 390, 170);
      const g5 = e.compuerta('and', 300, 240, { n: 3 });
      // Entrada X
      const tX = e.terminal(86, 58, 'X', 'X');
      e.cable('X', [tX, [xX, 58], [xX, 270], g5.e[2]]);
      e.union('X', xX, 130); e.cable('X', [[xX, 130], g2.e[2]]);
      e.union('X', xX, xor.e[1][1]); e.cable('X', [[xX, xor.e[1][1]], xor.e[1]]);
      // Realimentación por arriba (el punto más alejado sube más alto: así no se cruzan)
      e.cable('Q1', [ff1.q, [584, 98], [584, 50], [xQ1, 50], [xQ1, 250], g5.e[0]]);
      e.union('Q1', xQ1, g1.e[0][1]); e.cable('Q1', [[xQ1, g1.e[0][1]], g1.e[0]]);
      e.union('Q1', xQ1, xor.e[0][1]); e.cable('Q1', [[xQ1, xor.e[0][1]], xor.e[0]]);
      e.cable('Q1N', [ff1.qn, [596, 132], [596, 38], [xQ1n, 38], [xQ1n, 110], g2.e[0]]);
      e.cable('Q0', [ff0.q, [608, 184], [608, 26], [xQ0, 26], [xQ0, 260], g5.e[1]]);
      e.union('Q0', xQ0, 120); e.cable('Q0', [[xQ0, 120], g2.e[1]]);
      e.cable('Q0N', [ff0.qn, [620, 218], [620, 14], [xQ0n, 14], [xQ0n, g4.e[0][1]], g4.e[0]]);
      e.union('Q0N', xQ0n, g1.e[1][1]); e.cable('Q0N', [[xQ0n, g1.e[1][1]], g1.e[1]]);
      for (const [t, y] of [["Q0'", 11], ['Q0', 23], ["Q1'", 35], ['Q1', 47]]) e.texto(410, y, t, { cls: 'tenue', ancla: 'middle' });
      // Estado siguiente
      e.cable('G1', [g1.y, [356, 76], [356, or.e[0][1]], or.e[0]]);
      e.cable('G2', [g2.y, [356, 120], [356, or.e[1][1]], or.e[1]]);
      e.cable('D1', [or.y, ff1.d]); e.texto(468, 93, 'D1', { cls: 'tenue', ancla: 'middle' });
      e.cable('XOR', [xor.y, [360, 204], [360, g4.e[1][1]], g4.e[1]]);
      e.cable('D0', [g4.y, ff0.d]); e.texto(468, 179, 'D0', { cls: 'tenue', ancla: 'middle' });
      // Salidas
      e.cable('OPEN_MEALY', [g5.y, ff2.d]);
      e.union('OPEN_MEALY', 370, 260);
      const tM = e.terminal(384, 302, 'OPEN Mealy', 'OPEN_MEALY', { lado: 'der' });
      e.cable('OPEN_MEALY', [[370, 260], [370, 302], tM]);
      e.texto(560, 254, 'D2 = Q1·Q0·X', { cls: 'tenue', ancla: 'middle' });
      const tO = e.terminal(726, 260, 'OPEN Moore', 'Q2', { lado: 'der' });
      e.cable('Q2', [ff2.q, tO]);
      // Reloj común
      const tClk = e.terminal(86, 334, 'CLK', null);
      e.cable(null, [tClk, [630, 334], [630, 294], ff2.clk]);
      e.union(null, 490, 334); e.cable(null, [[490, 334], [490, 132], ff1.clk]);
      e.union(null, 490, 218); e.cable(null, [[490, 218], ff0.clk]);
    },
    extra(h, tablaSimple) {
      const fila = (t, s) => [`<b>S${s}</b>`, ...[0, 1].map((x) => (t === MOORE ? `S${t[s][x]}` : `S${t[s][x][0]} / ${t[s][x][1]}`))];
      return [
        h('div', { class: 'dos' }, [
          h('div', {}, [h('h3', { text: 'Mealy corregida (siguiente / OPEN)' }), tablaSimple(['Estado', 'X = 0', 'X = 1'], [0, 1, 2, 3].map((s) => fila(MEALY, s))),
            h('p', { class: 'nota-chica', html: 'En el enunciado, S3 con X = 1 va a <b>S1 / 1</b>. Aquí va a <b>S0 / 1</b> para cumplir "regresar al estado inicial después de abrir".' })]),
          h('div', {}, [h('h3', { text: 'Moore (OPEN = 1 solo en S4)' }), tablaSimple(['Estado', 'X = 0', 'X = 1', 'OPEN'], [0, 1, 2, 3, 4].map((s) => [...fila(MOORE, s), s === 4 ? '<b class="ok">1</b>' : '0']))]),
        ]),
        h('h3', { text: 'Ecuaciones con flip-flops D' }),
        h('p', { html: "<code>D1 = Q1·Q0' + Q1'·Q0·X</code> &nbsp; <code>D0 = Q0'·(Q1 ⊕ X)</code> &nbsp; <code>OPEN Mealy = Q1·Q0·X</code><br><code>D2 = Q1·Q0·X</code> &nbsp; <code>OPEN Moore = Q2</code> &nbsp; (los estados 101, 110 y 111 de Moore no se usan y se toman como indiferentes)" }),
      ];
    },
  },
  contenido,
  pruebas() {
    const casos = [
      ['1101', 1, 1, 'Secuencia correcta: abre en el cuarto pulso'],
      ['1101101', 1, 1, 'Sin traslape: el último 1 de la primera secuencia no se reutiliza'],
      ['11011101', 2, 2, 'Contraseña dos veces seguidas'],
      ['0', 0, 0, 'Bit incorrecto en la primera posición'],
      ['10', 0, 0, 'Bit incorrecto en la segunda posición'],
      ['111', 0, 0, 'Un 1 de más en la tercera posición: se queda en S2'],
      ['11101', 1, 1, 'Después del 1 de más, la secuencia todavía se completa'],
      ['1100', 0, 0, 'Bit incorrecto en la cuarta posición: regresa a S0'],
      ['110011010', 1, 1, 'Error y luego la secuencia correcta'],
    ];
    const filas = casos.map(([c, m, o, nota]) => {
      const a = aperturas(c);
      return { celdas: [`<code>${c}</code>`, `Mealy ${m}, Moore ${o}`, `Mealy ${a.mealy}, Moore ${a.moore}`, nota], ok: a.mealy === m && a.moore === o };
    });
    const orig = aperturas('1101101', MEALY_ENUNCIADO).mealy;
    filas.push({ celdas: ['<code>1101101</code>', 'Mealy del enunciado 2, Moore 1', `Mealy del enunciado ${orig}, Moore ${aperturas('1101101').moore}`, 'Contraejemplo: la tabla original (S3 con 1 → S1) traslapa y no equivale a Moore'], ok: orig === 2 });
    return { cab: ['Bits de entrada', 'Aperturas esperadas', 'Aperturas obtenidas', 'Qué comprueba'], filas };
  },
});
