# Práctica 8: Máquinas de Mealy y Moore

Control de acceso que activa **OPEN** al recibir la secuencia serial `1101`, en versión Mealy y en versión Moore, implementado en un **Arduino UNO** con LCD 16x2. Las dos máquinas corren a la vez con la misma entrada y el mismo reloj para comparar el momento de activación.

**Simulador en línea:** https://ddamianzr.github.io/practica8-mealy-moore/

La página incluye la protoboard interactiva con el LCD, los dos diagramas de estados animados, el circuito lógico equivalente, la tabla de estados, la carta de tiempos, la guía de conexiones imprimible, el sketch y las 8 preguntas del enunciado. Todo sale de un solo modelo (`src/modelo.js`).

## Tablas

Mealy corregida (siguiente estado / OPEN):

| Estado | X = 0 | X = 1 |
|---|---|---|
| S0 | S0 / 0 | S1 / 0 |
| S1 | S0 / 0 | S2 / 0 |
| S2 | S3 / 0 | S2 / 0 |
| S3 | S0 / 0 | **S0 / 1** |

Moore:

| Estado | X = 0 | X = 1 | OPEN |
|---|---|---|---|
| S0 | S0 | S1 | 0 |
| S1 | S0 | S2 | 0 |
| S2 | S3 | S2 | 0 |
| S3 | S0 | S4 | 0 |
| S4 | S0 | S1 | 1 |

La tabla de Mealy del enunciado manda S3 con 1 a S1 (traslape): con `1101101` abre dos veces y Moore una. Aquí se usa S3 con 1 → S0 / 1, que cumple "regresar al estado inicial después de abrir" y es equivalente a Moore.

```
D1 = Q1·Q0' + Q1'·Q0·X      D0 = Q0'·(Q1 xor X)      OPEN Mealy = Q1·Q0·X
D2 = Q1·Q0·X                                          OPEN Moore = Q2
```

Mealy activa OPEN antes del flanco (en cuanto X = 1 estando en S3); Moore, después del flanco y durante un periodo completo.

## Conexiones

| Pin | Va a | Nota |
|---|---|---|
| 2 | Botón X → GND | `INPUT_PULLUP`; presionado = 1 |
| 3 | Botón CLK → GND | cada pulsación es un flanco |
| 4 | Botón RESET → GND | las dos máquinas a S0 |
| 5 | LED OPEN Mealy | con 220 Ω a GND |
| 6 | LED OPEN Moore | con 220 Ω a GND |
| A5 | Cursor del potenciómetro VEL | a la izquierda: reloj manual; al girarlo: automático |
| A0, A1, A2, A3, 11, 12 | LCD: RS, E, D4, D5, D6, D7 | `LiquidCrystal lcd(A0, A1, A2, A3, 11, 12)` |
| 13 | LED "L" de la placa | cambia en cada flanco |

La guía hoyo por hoyo (incluido el LCD y su potenciómetro de contraste) está en la sección **Armado** de la página (botón *Imprimir guía*).

## Archivos

- `arduino/mealy_moore/mealy_moore.ino`: sketch (Monitor Serie a 9600 baudios; acepta bits como `1101` y `r` para RESET). Usa la librería LiquidCrystal incluida en el IDE.
- `wokwi/diagram.json`: el mismo hardware para [Wokwi](https://wokwi.com/projects/new/arduino-uno).
- `src/`: modelo, hardware y contenido de la página. `kit/`: componentes comunes a las 10 prácticas (copia de [practicas-dsd](https://github.com/DDamianZR/practicas-dsd)).
- `tests/`: `npm test` (Node 20 o superior, sin dependencias).

## Pruebas

`npm test` verifica 1101, 1101101 (sin traslape), 11011101 (dos aperturas), un bit incorrecto en cada posición, la equivalencia de las dos máquinas en todas las cadenas de hasta 12 bits, la tabla original del enunciado como contraejemplo, las ecuaciones contra las tablas, la diferencia temporal entre las salidas, que el cableado dibujado sea eléctricamente correcto y que el sketch, compilado con g++ contra un Arduino simulado, produzca los mismos LEDs, el mismo LCD y el mismo Monitor Serie que el modelo de la página (se omite si no hay g++).

Para verlo en local: `npx serve .` o `python -m http.server` y abrir la dirección que indique (los módulos ES no cargan con `file://`).

Las otras prácticas: https://ddamianzr.github.io/practicas-dsd/
