// Montaje físico: de esta descripción salen el dibujo de la protoboard, la guía pin a pin,
// la tabla de pines y wokwi/diagram.json.
import { crearHW } from '../kit/hw.js';

export const hw = crearHW()
  .lcd()
  .pot('VEL', { col: 1, pin: 'A5', etiqueta: 'VEL (velocidad del reloj)', corto: 'VEL', nota: 'A la izquierda: reloj manual. Al girarlo: reloj automático' })
  .boton('X', { col: 8, pin: 'D2', etiqueta: 'X', corto: 'X', color: 'azul', cable: 'azul', tecla: 'x', modo: 'nivel', nota: 'Entrada serie: presionado = 1' })
  .boton('CLK', { col: 12, pin: 'D3', etiqueta: 'CLK', color: 'amarillo', cable: 'amarillo', tecla: 'c', nota: 'Reloj: cada pulsación es un flanco' })
  .boton('RST', { col: 16, pin: 'D4', etiqueta: 'RESET', color: 'rojo', cable: 'blanco', tecla: 'r', nota: 'Regresa las dos máquinas a S0' })
  .led('OM', { col: 21, pin: 'D5', color: 'verde', etiqueta: 'OPEN Mealy', corto: 'MEALY', cable: 'verde' })
  .led('OO', { col: 25, pin: 'D6', color: 'azul', etiqueta: 'OPEN Moore', corto: 'MOORE', cable: 'cafe' })
  .pin('D13', 'Salida', 'LED integrado "L"', 'Cambia en cada flanco de reloj')
  .fin();
