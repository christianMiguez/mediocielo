# SPEC 04 — Fugaces más seguidas y variadas, y Saturno en el cielo

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02, SPEC 03
> **Fecha:** 2026-12-30
> **Objetivo:** En el cielo de la home las estrellas fugaces salen cada 3 a 6 s, en tres tamaños, hacia ambos lados y a veces de a dos, y un Saturno mediano flota en el borde derecho.

## Alcance

**Incluye:**

- Cambios en `dist/assets/js/stars.js` (canvas `.mc-cielo` de la SPEC 02):
  - **Frecuencia:** intervalo entre fugaces de 3 a 6 s (hoy 8 a 15 s).
  - **Primera fugaz:** sale 1 a 2 s después de que `.mc-nave` sale del DOM.
  - **Parejas:** en un 20 % de los lanzamientos sale una segunda fugaz 0,2 a 0,6 s después de la primera, en otro punto del cielo. Nunca hay más de dos a la vez.
  - **Tres tamaños:** chica (60 %), mediana (30 %, como hoy) y grande (10 %).
  - **Dirección:** mitad baja hacia la derecha (como hoy) y mitad hacia la izquierda, en espejo.
  - **Saturno:** esfera con degradado y anillo inclinado dibujados en el canvas, de unos 70 px de ancho con el anillo, en el borde derecho a media altura, flotando levemente.
- Zona despejada alrededor de Saturno: no caen estrellas sueltas dentro de su recuadro.
- Saturno a escala `CONSTELLATION_SCALE_MOBILE` en celulares.
- Con `prefers-reduced-motion: reduce`: sin fugaces (como hoy) y Saturno visible y quieto.
- Nuevo `?v=` en la etiqueta `<script>` de `stars.js` en `dist/index.html`.

**Fuera de alcance (para futuras specs):**

- Otros planetas, Luna o anillos de otros cuerpos.
- Interacción con Saturno o con el cielo: el canvas sigue con `pointer-events: none`.
- Imagen o SVG aparte para Saturno.
- Fugaces que esquivan las constelaciones o Saturno: pasan por encima.
- Fugaces ascendentes o en direcciones distintas de las dos diagonales descendentes.
- Cambios en la nave de la SPEC 01, en las estrellas sueltas o en las constelaciones de la SPEC 03.
- Cielo, fugaces o Saturno en otras páginas del sitio.

## Modelo de datos

No se guarda nada entre sesiones. Todo vive en memoria dentro de `dist/assets/js/stars.js`.

```js
// Fugaces activas: reemplaza la variable única `shooting` (como máximo dos)
var shootings = [];
// Una fugaz activa
var shooting = {
  x0, y0,              // px CSS, punto de salida
  angle,               // radianes; 20°–35° bajo la horizontal, o su espejo (145°–160°)
  length,              // px CSS, largo de la cola
  travel,              // px CSS, recorrido de la cabeza
  duration,            // ms
  maxAlpha,
  width,               // px CSS, grosor del trazo
  start,               // performance.now() al lanzarla
};

// Tipos de fugaz
var SHOOTING_TYPES = [
  { id: 'chica',   weight: 0.6, length: [60, 100],  travel: [180, 280], duration: 600,  maxAlpha: 0.45, width: 1.0 },
  { id: 'mediana', weight: 0.3, length: [110, 180], travel: [260, 420], duration: 800,  maxAlpha: 0.6,  width: 1.2 },
  { id: 'grande',  weight: 0.1, length: [200, 280], travel: [420, 600], duration: 1100, maxAlpha: 0.85, width: 1.6 },
];

// Constantes nuevas o cambiadas
var SHOOTING_MIN = 3000;            // ms (antes 8000)
var SHOOTING_MAX = 6000;            // ms (antes 15000)
var SHOOTING_FIRST_MIN = 1000;      // ms tras la salida de la nave
var SHOOTING_FIRST_MAX = 2000;
var SHOOTING_NAVE_POLL = 500;       // ms entre comprobaciones mientras la nave está en el DOM
var SHOOTING_PAIR_CHANCE = 0.2;
var SHOOTING_PAIR_DELAY = [200, 600]; // ms entre la primera y la segunda de una pareja
var SHOOTING_MAX_ACTIVE = 2;
var SHOOTING_LEFT_CHANCE = 0.5;

// Saturno. Coordenadas en px CSS a escala 1, relativas a su centro
var SATURN = {
  cx: 0.94, cy: 0.54,               // proporción del ancho y alto del canvas
  r: 14,                            // radio del planeta
  ringRx: 35, ringRy: 10,           // semiejes del anillo (70 px de ancho total)
  ringInner: 0.68,                  // radio interno del anillo, en proporción de ringRx
  tilt: -20,                        // grados, inclinación del conjunto
  bodyColors: ['#efdcb2', '#b8975f'], // degradado radial del planeta, de luz a sombra
  ringColor: 'rgba(230, 214, 178, 0.55)',
  alpha: 0.85,                      // opacidad máxima del conjunto
};
var SATURN_FLOAT_AMPLITUDE = 3;     // px CSS hacia arriba y hacia abajo
var SATURN_FLOAT_PERIOD = 7000;     // ms por ciclo completo
```

Convenciones:

- **Intervalo:** se cuenta desde que termina la última fugaz activa (en una pareja, la segunda) hasta que sale la siguiente.
- **Coordinación con la nave:** mientras `.mc-nave` está en el DOM, se vuelve a comprobar cada `SHOOTING_NAVE_POLL` ms sin lanzar nada. La primera vez que ya no está, la siguiente fugaz sale tras `SHOOTING_FIRST_MIN`–`SHOOTING_FIRST_MAX`. Si la nave nunca aparece (GSAP bloqueado), la primera sale 1 a 2 s después de cargar.
- **Tamaño:** cada fugaz sortea su tipo según `weight`. En una pareja, cada una sortea el suyo.
- **Dirección:** hacia la derecha, `x0` entre el 5 % y el 60 % del ancho y ángulo de 20° a 35°. Hacia la izquierda, `x0` entre el 40 % y el 95 % del ancho y ángulo de 145° a 160°. En los dos casos, `y0` en el tercio superior.
- **Pareja:** la segunda fugaz sale del lado opuesto de la ventana a la primera (si la primera salió en la mitad izquierda, la segunda sale en la derecha, y al revés), con su propia dirección al azar.
- **Saturno:** se dibuja en cada cuadro (no en la capa estática) por encima de las estrellas y las constelaciones y por debajo de las fugaces. La mitad trasera del anillo va detrás de la esfera y la delantera, delante.
- **Flotación:** desplazamiento vertical `SATURN_FLOAT_AMPLITUDE * sin(2π · t / SATURN_FLOAT_PERIOD)`.
- **Escala y borde:** `CONSTELLATION_SCALE_MOBILE` y `CONSTELLATION_EDGE` de la SPEC 03 se aplican igual a Saturno, contando la amplitud de la flotación.
- **Zona despejada:** el recuadro de Saturno (anillo + flotación) más `CONSTELLATION_MARGIN` entra en el mismo nuevo sorteo de estrellas sueltas que las constelaciones.

## Plan de implementación

1. **Fugaces en lista.** Cambiar `shooting` por el arreglo `shootings`, dibujar cada una con su propia duración, brillo y grosor, y programar la siguiente cuando termina la última. Con las constantes y el tamaño de hoy, sin cambios visibles. Prueba manual: las fugaces se ven igual que antes y no hay errores en la consola.
2. **Frecuencia y primera fugaz.** Aplicar `SHOOTING_MIN`/`SHOOTING_MAX` de 3 a 6 s, la comprobación de la nave cada 500 ms y la primera fugaz 1 a 2 s después de que sale la nave. Prueba manual: en una pestaña nueva, la primera fugaz aparece poco después de que se va la nave y luego sale una cada 3 a 6 s.
3. **Tamaños y dirección.** Agregar `SHOOTING_TYPES` con su sorteo por peso y la dirección hacia la izquierda en espejo. Prueba manual: en un minuto se ven fugaces chicas, medianas y alguna grande, hacia los dos lados.
4. **Parejas.** En un 20 % de los lanzamientos, programar una segunda fugaz 0,2 a 0,6 s después, del lado opuesto. Nunca más de `SHOOTING_MAX_ACTIVE`. Prueba manual: cada tanto aparecen dos fugaces casi juntas y nunca tres.
5. **Saturno.** Dibujar esfera y anillo en su posición, con escala y corrimiento por borde, y agregar su recuadro a la zona despejada. Prueba manual: a 1440×900 Saturno se ve en el borde derecho, entre Andrómeda y las Tres Marías, sin estrellas sueltas encima.
6. **Flotación y movimiento reducido.** Animar el desplazamiento vertical. Con `prefers-reduced-motion: reduce`, pintar Saturno una sola vez en la capa estática, quieto. Prueba manual: Saturno sube y baja unos pocos px en un ciclo lento; con movimiento reducido queda quieto y no hay fugaces.
7. **Caché del script.** Cambiar el `?v=` de `stars.js` en `dist/index.html` por la fecha de implementación. Prueba manual: en la pestaña Red, la home pide `stars.js` con el `?v=` nuevo.

## Criterios de aceptación

- [x] Entre el final de una fugaz (o pareja) y la salida de la siguiente pasan entre 3 y 6 s.
- [x] Mientras `.mc-nave` está en el DOM no aparece ninguna fugaz.
- [x] La primera fugaz aparece entre 1 y 2 s (más hasta 0,5 s de comprobación) después de que `.mc-nave` sale del DOM.
- [x] Con el CDN de GSAP bloqueado, la primera fugaz aparece entre 1 y 2 s después de cargar.
- [x] Hay tres tamaños de fugaz distinguibles; en una muestra de 50 fugaces, las chicas son la mayoría y las grandes, las menos.
- [x] Hay fugaces que bajan hacia la derecha y otras hacia la izquierda, todas desde el tercio superior.
- [x] Cada tanto salen dos fugaces con menos de 1 s de diferencia, desde mitades opuestas de la ventana.
- [x] Nunca hay más de dos fugaces a la vez.
- [x] A 1440×900, Saturno mide unos 70 px de ancho con el anillo y se ve completo en el borde derecho, a media altura, sin tocar Andrómeda ni las Tres Marías.
- [x] A 390×844, Saturno se ve completo, a 70 % del tamaño de escritorio, sin salirse de la ventana.
- [x] El anillo pasa por detrás de la esfera arriba y por delante abajo.
- [x] Saturno sube y baja como máximo 3 px (escala 1), en un ciclo de unos 7 s.
- [x] Ninguna estrella suelta cae dentro del recuadro de Saturno más 12px de margen.
- [x] A 1280×720 sigue habiendo entre 200 y 260 estrellas sueltas.
- [x] Las fugaces pasan por encima de Saturno y de las constelaciones.
- [x] Con `prefers-reduced-motion: reduce` no hay fugaces y Saturno se ve quieto desde el inicio.
- [x] La nave, las estrellas sueltas y las constelaciones se ven y se comportan igual que antes.
- [x] El canvas sigue sin bloquear clics.
- [x] `dist/index.html` carga `stars.js` con un `?v=` nuevo.
- [x] Los únicos archivos que cambian son `dist/assets/js/stars.js` y `dist/index.html`.
- [x] La home carga sin errores en la consola.

## Decisiones

- **Sí:** intervalo de 3 a 6 s. Lo pidió el usuario: cielo bastante activo.
- **No:** 4 a 8 s (más contenido) ni 2 a 4 s (casi lluvia de estrellas).
- **Sí:** hasta dos fugaces a la vez, como pareja ocasional del 20 %. Con un intervalo de 3 a 6 s y fugaces de menos de 1,1 s, dos no se cruzarían solas; la pareja lo hace a propósito y se puede controlar.
- **No:** pareja frecuente (40 %), más cargada.
- **No:** temporizadores independientes por fugaz. La frecuencia real se vuelve difícil de controlar.
- **Sí:** primera fugaz 1 a 2 s después de la nave. Da sensación de cielo vivo desde el principio.
- **Sí:** comprobar la nave cada 500 ms en lugar de reprogramar un intervalo completo. No se preguntó; es lo que permite cumplir el punto anterior.
- **Sí:** tres tamaños con 60 / 30 / 10. Con más frecuencia hace falta que no se vean todas iguales; las grandes quedan como un pequeño premio.
- **No:** rangos continuos sin tipos. Variación más sutil y más difícil de verificar.
- **Sí:** valores concretos de cada tamaño (largo, recorrido, duración, brillo, grosor). No se preguntaron; la mediana es la fugaz de hoy y las otras dos se escalan alrededor.
- **Sí:** mitad hacia la izquierda, en espejo. Lo pidió el usuario. Se pierde en parte el contraste de dirección con la nave que buscaba la SPEC 02; como las fugaces nunca coinciden con la nave, no hay choque.
- **Sí:** la segunda de una pareja sale de la mitad opuesta. No se preguntó; evita que las dos se pisen.
- **Sí:** las fugaces pasan por encima de constelaciones y Saturno. Duran menos de un segundo; esquivarlas limitaría mucho las salidas.
- **Sí:** Saturno en esta spec. El usuario lo pidió durante la definición y prefirió no separarlo.
- **Sí:** Saturno dibujado en el canvas dentro de `stars.js`. Sin archivos nuevos y con el mismo estilo del cielo.
- **No:** imagen o SVG aparte, ni un punto brillante con anillo mínimo.
- **Sí:** mediano, unos 70 px con el anillo. Lo pidió el usuario; protagonismo parecido a una constelación.
- **Sí:** borde derecho a media altura (94 %, 54 %), entre Andrómeda y las Tres Marías.
- **No:** borde izquierdo ni arriba al centro.
- **Sí:** flotación leve, 3 px en 7 s. Los valores no se preguntaron; son lo bastante chicos para no distraer.
- **No:** quieto, ni fundido de entrada tras la nave. Al elegir la flotación, Saturno está visible desde el inicio.
- **Sí:** colores beige y dorado apagados para Saturno. No se preguntó; es el único elemento con color propio del cielo, para que se lea como planeta y no como otra estrella.
- **Sí:** Saturno a 70 % en celular, con corrimiento por borde y zona despejada, igual que las constelaciones. No se preguntó; mantiene el criterio de la SPEC 03.
- **Sí:** Saturno quieto y sin fugaces con movimiento reducido. Mismo criterio que las SPEC 02 y 03.
- **Sí:** `?v=` nuevo en el `<script>` de `stars.js`. Sin eso, quien ya visitó la home puede seguir viendo el cielo anterior.

## Verificación

Probado en Chromium sin interfaz (Playwright), registrando los trazos de las fugaces en el canvas:

- A 1440×900, en 90 s: 21 fugaces, intervalos de 3,2 a 5,6 s, los tres tamaños (600, 800 y 1100 ms), hacia los dos lados y cinco parejas. Nunca más de dos a la vez.
- La primera fugaz salió 2,2 s después de que la nave dejó el DOM; con GSAP bloqueado, 2,8 s después de cargar (incluye la espera de la comprobación).
- Con movimiento reducido no se dibujó ninguna fugaz y Saturno quedó quieto.
- Capturas a 1440×900, 390×844 y 844×390: Saturno completo en el borde derecho, sin tocar Andrómeda ni las Tres Marías.
- Sin errores en la consola.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Con fugaces cada 3 a 6 s, parejas y grandes al 0,85, el cielo distrae del texto. | Todo está en constantes; se ajusta al probar el paso 4. |
| En celular apaisado (844×390), Saturno queda pegado a Andrómeda o a las Tres Marías. | Corrimiento por borde; se revisa a 844×390 en el paso 5. Si se superponen, se acepta como en la SPEC 03 o se baja la escala. |
| Saturno queda detrás de una tarjeta translúcida o de texto de la home. | Se acepta: el canvas es fijo y al hacer scroll vuelve a quedar libre, como las constelaciones. |
| Dibujar Saturno con degradados en cada cuadro gasta de más en celulares. | El planeta y el anillo se pueden pintar una vez en un canvas auxiliar y copiar con el desplazamiento de la flotación. |
| Las fugaces hacia la izquierda se leen como si "chocaran" con la nave. | Siguen sin aparecer mientras `.mc-nave` está en el DOM. |

## Qué **no** está en esta spec

- Otros planetas o la Luna.
- Interacción con Saturno o con el cielo.
- Imagen o SVG aparte para Saturno.
- Fugaces que esquivan elementos o en otras direcciones.
- Cambios en la nave, las estrellas sueltas o las constelaciones.
- Cielo en otras páginas.

Cada una de esas ideas, si llega, va en su propia spec.
