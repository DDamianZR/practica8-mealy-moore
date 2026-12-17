// Guiones que se ejecutan igual en el modelo de la página y en el sketch compilado.
const bit = (b) => (b === '1' ? [['presionar', 'X'], ['pulsar', 'CLK']] : [['soltar', 'X'], ['pulsar', 'CLK']]);
const bits = (c) => [...c].flatMap(bit);
export const escenarios = [
  { nombre: 'secuencia correcta 1101 con los botones (Mealy abre antes del flanco)', pasos: [
    ['presionar', 'X'], ['pulsar', 'CLK'], ['pulsar', 'CLK'], ['soltar', 'X'], ['pulsar', 'CLK'],
    ['presionar', 'X'], ['esperar', 200], ['pulsar', 'CLK'], ['soltar', 'X'], ['pulsar', 'CLK'] ] },
  { nombre: 'sin traslape y contraseña dos veces seguidas', pasos: [...bits('1101101'), ['pulsar', 'RST'], ...bits('11011101'), ['soltar', 'X']] },
  { nombre: 'bit incorrecto en cada posición y RESET', pasos: [
    ['enviar', '0'], ['enviar', 'r10'], ['enviar', 'r111'], ['enviar', 'r1100'], ['enviar', 'r1101'], ['enviar', 'r11101'], ['pulsar', 'RST'], ['enviar', '110'], ['presionar', 'X'], ['soltar', 'X'] ] },
  { nombre: 'reloj automático y reinicio de la placa', pasos: [
    ['presionar', 'X'], ['pot', 'VEL', 1023], ['esperar', 200], ['soltar', 'X'], ['esperar', 80], ['presionar', 'X'], ['esperar', 80],
    ['pot', 'VEL', 0], ['esperar', 500], ['soltar', 'X'], ['reiniciar'], ['enviar', '1101'], ['pulsar', 'CLK'] ] },
];
