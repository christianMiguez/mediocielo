# SPEC 03 — Constelaciones en el cielo de la home

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-28
> **Objetivo:** En el cielo estrellado de la home se distinguen cuatro constelaciones chicas (Tres Marías, Cruz del Sur, Andrómeda y Pléyades), con estrellas algo más brillantes y líneas tenues que aparecen después de que pasa la nave.

## Alcance

**Incluye:**

- Cuatro constelaciones dibujadas en el canvas `.mc-cielo` de la SPEC 02, en `dist/assets/js/stars.js`:
  - **Tres Marías:** solo las tres estrellas del cinturón de Orión, unidas por líneas.
  - **Cruz del Sur:** las cuatro estrellas principales unidas en cruz, más una quinta estrella chica sin línea.
  - **Andrómeda:** la cadena Alpheratz, δ And, Mirach y Almach unida por líneas, con un resplandor mínimo de la galaxia cerca de Mirach.
  - **Pléyades:** cúmulo apretado de siete estrellas, sin líneas.
- Tamaño chico y posición fija en cada esquina de la ventana, lejos del texto central.
- Escala más chica en celulares, con las cuatro constelaciones visibles.
- Titileo suave en todas las estrellas de las constelaciones.
- Líneas que aparecen con un fundido cuando la nave de la SPEC 01 sale del DOM.
- Zona despejada: no caen estrellas sueltas dentro de cada constelación.
- Con `prefers-reduced-motion: reduce`, estrellas y líneas visibles desde el inicio y quietas.
- Parámetro `?v=` en la etiqueta `<script>` de `stars.js` en `dist/index.html`.

**Fuera de alcance (para futuras specs):**

- Nombres de las constelaciones, con hover o fijos.
- Interacción con el cielo: el canvas sigue con `pointer-events: none`.
- Orión completo y otras constelaciones.
- Posiciones al azar o disposición astronómicamente realista.
- Luna, planetas, parallax o movimiento del cielo.
- Constelaciones en otras páginas del sitio.
- Cambios en la nave de la SPEC 01, en las estrellas sueltas o en las fugaces de la SPEC 02.

## Modelo de datos

No se guarda nada entre sesiones. Todo vive en memoria dentro de `dist/assets/js/stars.js`.

```js
// Una constelación. Las coordenadas de sus estrellas son px CSS a escala 1,
// relativas al centro de la constelación (cx, cy).
const constellation = {
  id: 'cruz-del-sur',          // 'tres-marias' | 'cruz-del-sur' | 'andromeda' | 'pleyades'
  cx: 0.12, cy: 0.74,          // centro, en proporción del ancho y alto del canvas
  stars: [{ x: 0, y: -50, r: 1.8 } /* ... */],
  lines: [[0, 1], [2, 3]],     // pares de índices de stars; [] en las Pléyades
  glow: null,                  // solo Andrómeda: { x, y, rx, ry, angle }
};

// Constantes nuevas
const CONSTELLATION_SCALE_MOBILE = 0.7;   // ventanas de hasta 575.98px de ancho
const CONSTELLATION_MARGIN = 12;          // px CSS de zona despejada alrededor
const CONSTELLATION_EDGE = 16;            // px CSS mínimos al borde de la ventana
const LINE_ALPHA = 0.15;                  // opacidad final de las líneas
const LINE_WIDTH = 0.8;                   // px CSS
const LINE_FADE = 1500;                   // ms del fundido de las líneas
const GLOW_ALPHA = 0.12;                  // opacidad máxima del resplandor de Andrómeda
```

Posición y tamaño de cada constelación (a escala 1):

| Constelación | Centro (`cx`, `cy`) | Tamaño aproximado | Estrellas | Líneas |
| ------------ | ------------------- | ----------------- | --------- | ------ |
| Pléyades | 10 %, 18 % | 45 × 35 px | 7 | No |
| Andrómeda | 86 %, 30 % | 130 × 40 px | 4 + resplandor | Sí, en cadena |
| Tres Marías | 82 %, 78 % | 90 × 12 px | 3 | Sí, en línea |
| Cruz del Sur | 12 %, 74 % | 80 × 100 px | 5 | Sí, en cruz (la quinta sin línea) |

Convenciones:

- **Brillo:** las estrellas de las constelaciones tienen radio de 1,1 a 2 px y opacidad base de 0,9 a 1. Las sueltas de la SPEC 02 van de 0,4 a 1,4 px.
- **Color:** estrellas, líneas y resplandor usan el mismo `#e6e8f7` que el resto del cielo.
- **Titileo:** cada estrella de constelación tiene su propio período (2 a 5 s) y desfase, con opacidad entre 0,7 y 1 de su base. Las líneas no titilan.
- **Escala:** `CONSTELLATION_SCALE_MOBILE` multiplica coordenadas y radios cuando la ventana mide hasta 575.98px de ancho, el mismo corte que la SPEC 01.
- **Borde:** si una constelación queda a menos de `CONSTELLATION_EDGE` del borde, su centro se corre hacia adentro hasta entrar completa.
- **Zona despejada:** al crear las estrellas sueltas, las que caen dentro del recuadro de una constelación más `CONSTELLATION_MARGIN` se vuelven a sortear. Así la cantidad total no cambia.
- **Fundido de líneas:** empieza en el primer cuadro en que `document.querySelector('.mc-nave')` devuelve `null`. Si la nave nunca aparece (GSAP bloqueado), empieza en el primer cuadro.
- **Redimensionado:** centros, escala y zonas despejadas se recalculan en cada regeneración de la SPEC 02. Las líneas no repiten el fundido si ya habían aparecido.

## Plan de implementación

1. **Datos de las constelaciones.** Agregar en `stars.js` el arreglo con las cuatro constelaciones, sus estrellas, líneas y el resplandor de Andrómeda, y las constantes nuevas. Todavía no se dibujan. Prueba manual: la home se ve igual que antes y no hay errores en la consola.
2. **Estrellas de las constelaciones.** Calcular centro y escala de cada constelación al iniciar y al redimensionar, con el corrimiento por borde. Dibujar sus estrellas en cada cuadro con el titileo suave. Prueba manual: en las cuatro esquinas se reconocen las formas, más brillantes que las estrellas sueltas.
3. **Zona despejada.** Al crear las estrellas sueltas, volver a sortear las que caen dentro del recuadro de una constelación más el margen. Prueba manual: ninguna estrella suelta se mete dentro de las formas; a 1280×720 siguen siendo entre 200 y 260 estrellas sueltas.
4. **Líneas con fundido.** Dibujar las líneas de Tres Marías, Cruz del Sur y Andrómeda. Su opacidad sube de 0 a `LINE_ALPHA` en `LINE_FADE` ms desde que `.mc-nave` ya no está en el DOM. Prueba manual: en una pestaña nueva, las líneas aparecen después de que la nave se va.
5. **Resplandor de Andrómeda.** Dibujar una elipse con degradado radial junto a Mirach, con opacidad máxima `GLOW_ALPHA`, en la capa estática. Prueba manual: se adivina una mancha tenue junto a Andrómeda.
6. **Celular y movimiento reducido.** Aplicar `CONSTELLATION_SCALE_MOBILE` hasta 575.98px. Con `prefers-reduced-motion: reduce`, pintar estrellas, líneas y resplandor una sola vez en la capa estática, sin titileo ni fundido. Prueba manual: a 390×844 se ven las cuatro sin salirse de la ventana; con movimiento reducido todo aparece quieto desde el inicio.
7. **Caché del script.** Cambiar `./assets/js/stars.js` por `./assets/js/stars.js?v=` con la fecha de implementación en `dist/index.html`. Prueba manual: en la pestaña Red, la home pide `stars.js` con el `?v=` nuevo.

## Criterios de aceptación

- [x] A 1440×900 se ven las cuatro constelaciones completas: Pléyades arriba a la izquierda, Andrómeda arriba a la derecha, Cruz del Sur abajo a la izquierda y Tres Marías abajo a la derecha.
- [x] A 390×844 se ven las cuatro constelaciones completas, a 70 % del tamaño de escritorio, sin salirse de la ventana.
- [x] Las Tres Marías tienen tres estrellas y dos líneas.
- [x] La Cruz del Sur tiene cinco estrellas y dos líneas cruzadas; la quinta estrella no tiene línea.
- [x] Andrómeda tiene cuatro estrellas, tres líneas y un resplandor junto a Mirach.
- [x] Las Pléyades tienen siete estrellas y ninguna línea.
- [x] Ninguna constelación mide más de 140px de ancho a escala 1.
- [x] Las estrellas de las constelaciones tienen un radio de al menos 1,1 px, mayor que el de la mayoría de las sueltas.
- [x] Las líneas tienen una opacidad final de 0,15.
- [x] Ninguna estrella suelta cae dentro del recuadro de una constelación más 12px de margen.
- [x] A 1280×720 sigue habiendo entre 200 y 260 estrellas sueltas.
- [x] Todas las estrellas de las constelaciones titilan, sin bajar de 0,7 de su opacidad base y no todas al mismo ritmo.
- [x] En una pestaña nueva, las líneas no se ven mientras `.mc-nave` está en el DOM y terminan de aparecer unos 1,5 s después de que sale.
- [x] Con el CDN de GSAP bloqueado, las líneas aparecen igual al cargar.
- [x] Al redimensionar la ventana, las constelaciones se reubican en sus esquinas y las líneas no repiten el fundido.
- [x] Con `prefers-reduced-motion: reduce`, estrellas, líneas y resplandor se ven desde el inicio y nada se mueve.
- [x] El titileo de las sueltas y la nave funcionan igual que antes; las fugaces solo cambian de intervalo (ver Desvíos).
- [x] El canvas sigue sin bloquear clics.
- [x] `dist/index.html` carga `stars.js` con un `?v=` nuevo.
- [x] Los únicos archivos que cambian son `dist/assets/js/stars.js` y `dist/index.html`.
- [x] La home carga sin errores en la consola.

## Decisiones

- **Sí:** estrellas más brillantes y líneas tenues. Se reconocen sin saber astronomía y no compiten con el texto.
- **No:** solo estrellas, sin líneas. Pasarían por estrellas sueltas para quien no las conoce.
- **No:** nombres al pasar el mouse. Obliga a quitar `pointer-events: none` del canvas o a detectar el cursor aparte.
- **Sí:** chicas, de 45 a 140px de ancho. Es lo que se pidió ("chico igual").
- **No:** medianas, de 180 a 260px. Pelearían con títulos y tarjetas.
- **Sí:** posiciones fijas en las esquinas. Dejan el centro libre para el texto y se ven siempre en el mismo lugar.
- **No:** posiciones al azar ni disposición realista. Al azar pueden caer detrás del texto; la realista también.
- **Sí:** Andrómeda arriba a la derecha, debajo de donde flota la nave (78 %, 17 %). Como las líneas aparecen después de la nave, no compiten.
- **Sí:** solo las tres estrellas de las Tres Marías. Es lo que se reconoce en Argentina y queda más chico.
- **No:** Orión completo. Más grande y más cargado.
- **Sí:** Pléyades sin líneas. A simple vista se reconocen como cúmulo; con líneas se verían raras.
- **Sí:** Andrómeda con líneas y un resplandor mínimo de la galaxia. Le da identidad propia frente a las Tres Marías.
- **Sí:** cuatro estrellas en Andrómeda (con δ And). No se preguntó; con solo tres casi alineadas se confundiría con las Tres Marías.
- **Sí:** quinta estrella chica sin línea en la Cruz del Sur (ε Crucis). No se preguntó; es la "estrella intrusa" que la vuelve reconocible.
- **Sí:** las cuatro en celular, a 70 %. No se pierde ninguna y entran sin amontonarse.
- **No:** solo dos o ninguna en celular.
- **Sí:** titileo suave, entre 0,7 y 1. Las estrellas viven como el resto sin que la forma se apague.
- **No:** estrellas quietas.
- **Sí:** líneas con fundido después de la nave. Un pequeño premio tras el cruce, y no compiten con él.
- **No:** líneas desde el primer cuadro.
- **Sí:** zona despejada con nuevo sorteo. La forma se lee limpia y la densidad de la SPEC 02 se mantiene.
- **No:** dejar caer las sueltas donde caigan.
- **Sí:** todo visible y quieto con movimiento reducido. Mismo criterio que la SPEC 02.
- **No:** quitar las constelaciones con movimiento reducido.
- **Sí:** todo dentro de `stars.js`. El canvas y el bucle ya están ahí; no hace falta otro archivo ni recompilar `dist/style.css`.
- **Sí:** `?v=` en el `<script>` de `stars.js`. No se preguntó; sin eso, quien ya visitó la home puede seguir viendo el cielo sin constelaciones.

## Desvíos durante la implementación

- **Estrellas fugaces más seguidas:** por pedido durante la implementación, el intervalo entre fugaces pasa de 12–25 s a 8–15 s (`SHOOTING_MIN = 8000`, `SHOOTING_MAX = 15000`). Esto cambia el criterio de la SPEC 02 y queda fuera del alcance original de esta spec.
- **Separación de las líneas:** las líneas no tocan las estrellas, sino que dejan 3 px (`LINE_GAP`, escalado) más el radio de cada estrella. Así la forma se lee más limpia.
- **Opacidad del contexto:** las líneas dejaban su opacidad en el contexto del canvas y apagaban la capa estática en el cuadro siguiente. Cada cuadro ahora vuelve `globalAlpha` a 1 antes de pintar la capa estática.
- **Constelaciones más resaltantes:** por pedido posterior, las estrellas de las constelaciones son un 20 % más grandes (`CONSTELLATION_STAR_SCALE = 1.2`), con opacidad base de 0,95 a 1 y un halo quieto de 4 radios (`HALO_ALPHA = 0.18`). Titilan menos, entre 0,88 y 1 (`CONSTELLATION_TWINKLE_MIN`), y las líneas suben a 0,2. Reemplaza los valores de 0,7 y 0,15 de los criterios.
- **Celular apaisado (844×390):** las Pléyades quedan detrás del logo del menú. Se acepta, como prevé la tabla de riesgos; las otras tres se ven completas.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| En pantallas muy bajas (celular apaisado) las constelaciones de arriba y abajo quedan muy cerca o tapan el menú. | Corrimiento por borde con `CONSTELLATION_EDGE`. Se revisa a 844×390 durante el paso 6. |
| Una constelación queda detrás de una tarjeta translúcida y no se lee. | Se acepta: el canvas es fijo y al hacer scroll vuelve a quedar libre. Las esquinas reducen el problema. |
| Las líneas al 0,15 no se ven en pantallas con poco contraste. | El valor está en una constante y se ajusta en el paso 4 si hace falta. |
| Comprobar `.mc-nave` en cada cuadro gasta de más. | Se comprueba solo hasta que empieza el fundido. |

## Qué **no** está en esta spec

- Nombres de las constelaciones.
- Interacción con el cielo.
- Orión completo u otras constelaciones.
- Posiciones al azar o realistas.
- Luna, planetas o parallax.
- Constelaciones en otras páginas.
- Cambios en la nave, las estrellas sueltas o las fugaces.

Cada una de esas ideas, si llega, va en su propia spec.
