/*
  Práctica 8: control de acceso con la secuencia serial 1101, en versión Mealy y Moore
  Arduino UNO con LCD 16x2. Las dos máquinas reciben la misma entrada X y el mismo reloj,
  para comparar en qué momento activa OPEN cada una.

  Mealy (4 estados): OPEN depende del estado y de X. Se activa en la transición S3 --1--> S0,
    es decir, en cuanto X vale 1 estando en S3, antes del flanco de reloj.
  Moore (5 estados): OPEN depende solo del estado. Se activa al llegar a S4, después del
    flanco, y dura un periodo de reloj completo.

  La tabla Mealy del enunciado manda S3 con 1 a S1 (reutiliza el último 1 y abre dos veces con
  1101101). Aquí se usa la versión corregida, S3 con 1 -> S0 / OPEN = 1, equivalente a Moore.

  Conexiones (botones entre el pin y GND, con INPUT_PULLUP: presionado = LOW):
    D2  botón X       mantenlo presionado para X = 1; suelto, X = 0
    D3  botón CLK     cada pulsación es un flanco de reloj
    D4  botón RESET   regresa las dos máquinas a S0
    D5  LED OPEN Mealy    D6  LED OPEN Moore   (cada uno con 220 ohms a GND)
    A5  potenciómetro VEL: a la izquierda el reloj es manual; al girarlo, automático
    D13 LED "L" de la placa: cambia de estado en cada flanco
    LCD 16x2: RS=A0, E=A1, D4=A2, D5=A3, D6=D11, D7=D12, RW a GND, contraste con potenciómetro

  Monitor serie a 9600 baudios: envía bits (por ejemplo 1101) y cada uno entra con su pulso
  de reloj; 'r' equivale a RESET.
*/
#include <LiquidCrystal.h>

const uint8_t PIN_X = 2, PIN_CLK = 3, PIN_RST = 4;
const uint8_t PIN_OPEN_MEALY = 5, PIN_OPEN_MOORE = 6;
const uint8_t PIN_VEL = A5;
const uint8_t PIN_LATIDO = LED_BUILTIN;       // D13
const unsigned long REBOTE_MS = 30;

LiquidCrystal lcd(A0, A1, A2, A3, 11, 12);    // RS, E, D4, D5, D6, D7

// Botón con antirrebote: acepta el cambio de inmediato y luego ignora el pin 30 ms.
struct Boton { uint8_t pin; bool nivel; unsigned long t; };
Boton bX = {PIN_X, false, 0}, bClk = {PIN_CLK, false, 0}, bRst = {PIN_RST, false, 0};

// Tablas de transición. MEALY_SIG[estado][x], MEALY_OPEN[estado][x], MOORE_SIG[estado][x].
const uint8_t MEALY_SIG[4][2]  = {{0, 1}, {0, 2}, {3, 2}, {0, 0}};
const uint8_t MEALY_OPEN[4][2] = {{0, 0}, {0, 0}, {0, 0}, {0, 1}};
const uint8_t MOORE_SIG[5][2]  = {{0, 1}, {0, 2}, {3, 2}, {0, 4}, {0, 1}};

uint8_t mealy = 0;              // estado de la máquina de Mealy (S0..S3)
uint8_t moore = 0;              // estado de la máquina de Moore (S0..S4)
unsigned int pulsos = 0;        // flancos de reloj desde el arranque
bool latido = false;
unsigned long tReloj = 0;       // instante del último flanco automático
unsigned int perAnterior = 0;           // para detectar que cambió la velocidad
char linea1[17] = "", linea2[17] = "";   // lo que hay ahora en el LCD

// Devuelve 1 al presionar, -1 al soltar y 0 si no cambió.
int8_t leer(Boton &b) {
  bool n = digitalRead(b.pin) == LOW;
  if (n != b.nivel && millis() - b.t >= REBOTE_MS) { b.nivel = n; b.t = millis(); return n ? 1 : -1; }
  return 0;
}

// Periodo del reloj automático en ms (0 = reloj manual).
unsigned int periodo() {
  int v = analogRead(PIN_VEL);
  if (v < 24) return 0;
  return map(v, 24, 1023, 1500, 80);
}

// Salidas. La de Mealy es combinacional: se recalcula con el nivel actual de X.
void mostrar() {
  uint8_t x = bX.nivel ? 1 : 0;
  uint8_t openMealy = MEALY_OPEN[mealy][x];
  uint8_t openMoore = moore == 4 ? 1 : 0;
  digitalWrite(PIN_OPEN_MEALY, openMealy ? HIGH : LOW);
  digitalWrite(PIN_OPEN_MOORE, openMoore ? HIGH : LOW);
  digitalWrite(PIN_LATIDO, latido ? HIGH : LOW);

  char a[17] = "Mealy S0 OPEN=0 ", b[17] = "Moore S0 OPEN=0 ";
  a[7] = '0' + mealy; a[14] = '0' + openMealy;
  b[7] = '0' + moore; b[14] = '0' + openMoore;
  if (strcmp(a, linea1) != 0) { strcpy(linea1, a); lcd.setCursor(0, 0); lcd.print(a); }   // solo si cambió
  if (strcmp(b, linea2) != 0) { strcpy(linea2, b); lcd.setCursor(0, 1); lcd.print(b); }
}

// Flanco de subida del reloj: las dos máquinas avanzan con el mismo bit X.
void flanco(uint8_t x) {
  uint8_t mAntes = mealy, oAntes = moore;
  uint8_t openMealy = MEALY_OPEN[mealy][x];      // salida Mealy durante esta transición
  mealy = MEALY_SIG[mealy][x];
  moore = MOORE_SIG[moore][x];
  pulsos++;
  latido = !latido;
  Serial.print(F("n=")); Serial.print(pulsos);
  Serial.print(F(" X=")); Serial.print(x);
  Serial.print(F(" Mealy S")); Serial.print(mAntes); Serial.print(F("->S")); Serial.print(mealy);
  Serial.print(F(" OPEN=")); Serial.print(openMealy);
  Serial.print(F(" | Moore S")); Serial.print(oAntes); Serial.print(F("->S")); Serial.print(moore);
  Serial.print(F(" OPEN=")); Serial.println(moore == 4 ? 1 : 0);
}

void reiniciar() {
  mealy = 0;
  moore = 0;
  Serial.println(F("RESET -> Mealy S0, Moore S0"));
}

void setup() {
  pinMode(PIN_X, INPUT_PULLUP);
  pinMode(PIN_CLK, INPUT_PULLUP);
  pinMode(PIN_RST, INPUT_PULLUP);
  pinMode(PIN_OPEN_MEALY, OUTPUT);
  pinMode(PIN_OPEN_MOORE, OUTPUT);
  pinMode(PIN_LATIDO, OUTPUT);
  lcd.begin(16, 2);
  Serial.begin(9600);
  Serial.println(F("Practica 8: control de acceso 1101, Mealy y Moore"));
  Serial.println(F("X=D2 CLK=D3 RESET=D4. Envia bits (ej. 1101) o 'r' para RESET."));
  Serial.println(F("n=0 Mealy S0 OPEN=0 | Moore S0 OPEN=0"));
  mostrar();
}

void loop() {
  leer(bX);                                         // X es un nivel: solo se actualiza
  if (leer(bRst) == 1) reiniciar();
  if (leer(bClk) == 1) flanco(bX.nivel ? 1 : 0);    // reloj manual

  unsigned int per = periodo();                     // reloj automático

  if (per != perAnterior) {                     // al cambiar la velocidad no se acumulan pulsos atrasados

    perAnterior = per;

    if (per != 0 && millis() - tReloj > per) tReloj = millis() - per;

  }
  if (per == 0) tReloj = millis();
  else if (millis() - tReloj >= per) { tReloj += per; flanco(bX.nivel ? 1 : 0); }

  while (Serial.available()) {
    char c = Serial.read();
    if (c == '0' || c == '1') flanco(c - '0');
    else if (c == 'r' || c == 'R') reiniciar();
  }
  mostrar();
}
