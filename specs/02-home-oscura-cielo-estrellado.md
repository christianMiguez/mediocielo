# SPEC 02 — Home oscura con cielo estrellado

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-28
> **Objetivo:** La home pasa a un tema oscuro fijo sobre un cielo estrellado animado en canvas, con algunas estrellas que titilan y estrellas fugaces sutiles que nunca coinciden con la nave de la SPEC 01.

## Alcance

**Incluye:**

- Tema oscuro permanente en `dist/index.html`: fondo, textos, menú, tarjetas, secciones y pie.
- Logo legible sobre oscuro: se mantiene la nube `logo-isotype-dark.png` y el texto "mediocielo" pasa a `#e6e8f7` (ver Desvíos).
- Un `<canvas>` fijo detrás de todo el contenido, dibujado por un script nuevo, `dist/assets/js/stars.js`.
- Estrellas fijas con densidad sutil, de las que un 15 % titila.
- Estrellas fugaces sutiles, una cada 12 a 25 s, que no aparecen mientras la nave de la SPEC 01 está en pantalla.
- Cielo quieto (sin titileo ni fugaces) con `prefers-reduced-motion: reduce`.
- Revisión una por una de las decoraciones SVG y PNG de la home: se aclaran con filtro CSS o se quitan.
- Recompilación de `dist/style.css` y actualización de su `?v=` en las 19 páginas.

**Fuera de alcance (para futuras specs):**

- Tema oscuro en otras páginas: hub de escuelas, nichos, blog, casos, privacidad y 404.
- Tema claro alternativo, detección de `prefers-color-scheme` o botón claro/oscuro.
- Parallax o movimiento del cielo con el scroll.
- Luna, constelaciones u otros elementos del cielo.
- Cambios en la nave de la SPEC 01 (recorrido, colores, duración).
- Nuevas imágenes: la home deja de usar `bg23.webp`, pero no se reemplaza por otra.

## Modelo de datos

No se guarda nada entre sesiones. El estado vive en memoria dentro de `dist/assets/js/stars.js`:

```js
// Una estrella fija
const star = {
  x: 0, y: 0,        // px CSS, origen arriba a la izquierda de la ventana
  r: 0.4,            // radio en px CSS, entre 0.4 y 1.4
  alpha: 0.8,        // opacidad base, entre 0.4 y 1
  twinkle: false,    // true en el 15 % de las estrellas
  period: 3000,      // ms, entre 2000 y 5000 (solo si twinkle)
  phase: 0,          // desfase inicial al azar, en radianes
};

// Una estrella fugaz activa (como máximo una a la vez)
const shooting = { x0, y0, angle, length, start, duration: 800 };

// Constantes
const DENSITY = 1 / 4000;          // estrellas por px² de ventana (≈ 230 en 1280×720)
const TWINKLE_RATIO = 0.15;
const SHOOTING_MIN = 12000;        // ms
const SHOOTING_MAX = 25000;        // ms
```

Elemento nuevo en `dist/index.html`, primer hijo de `<body>`:

```html
<canvas class="mc-cielo" aria-hidden="true"></canvas>
```

Convenciones:

- **`.mc-cielo`** es `position: fixed; inset: 0; z-index: -1; pointer-events: none`. Queda detrás de todo el contenido, y la nave (`z-index: 9999`) pasa por delante.
- **Resolución:** el canvas usa `devicePixelRatio`, con un tope de 2.
- **Redimensionado:** al cambiar el tamaño de la ventana, las estrellas se regeneran con una espera de 200 ms.
- **Fugaces:** bajan desde el tercio superior de la ventana hacia abajo y a la derecha, con un ángulo de entre 20° y 35° bajo la horizontal. Es una dirección distinta de la diagonal ascendente de la nave.
- **Coordinación con la nave:** antes de lanzar una fugaz se comprueba `document.querySelector('.mc-nave')`. Si la nave sigue en el DOM, la fugaz se reprograma para otro intervalo de 12 a 25 s.

Paleta (sustituciones de clases Tailwind en `dist/index.html`):

| Uso | Hoy | Pasa a |
| --- | --- | --- |
| Fondo de la página (`<body>`) | `!bg-[#f0f0f8]` | Degradado vertical de `#0b0d1f` a `#151833` |
| Títulos | `#343f52` | `#e6e8f7` |
| Texto general | `#60697b` | `#a7acc9` |
| Texto chico secundario | `#9499a3` | `#8a8fb0` |
| Fondo de tarjetas | `bg-white` | `bg-[rgba(20,22,48,0.7)]` |
| Borde de tarjetas | `#e0e4ef` / `#c5c9ee` | `rgba(255,255,255,0.08)` / `rgba(116,126,209,0.4)` |
| Fondos de chips e íconos | `#e6e8f7` | `rgba(116,126,209,0.18)` |
| Hover de filas | `#f5f4ff` / `#f0f0f8` | `rgba(255,255,255,0.05)` |
| Acento | `#747ed1` | Sin cambio |
| Botones de WhatsApp | `#1c91bb` | Sin cambio |

## Plan de implementación

1. **Paleta base.** Cambiar el fondo de `<body>` por el degradado, los colores de títulos y texto, el menú de `navbar-light` a `navbar-dark` y el logo a `logo-light.png` / `logo-light@2x.png`. Recompilar con `npm run build:prod` y cambiar `style.css?v=` a la fecha de implementación en las 19 páginas de `dist/` (sin `dist/demo`). Prueba manual: la home se lee completa sobre fondo oscuro, aunque las tarjetas sigan blancas.
2. **Secciones transparentes.** Quitar la imagen `bg23.webp` y el velo blanco de la sección de `#mobiles`, el `!bg-[#FFFFFF]` de `#demos` y adaptar o quitar el separador SVG en forma de ola que está al inicio de `#demos`. Prueba manual: el fondo oscuro se ve continuo de arriba abajo.
3. **Tarjetas translúcidas.** Aplicar la paleta a tarjetas de planes, FAQ, servicios, fundador y extras: fondo, bordes, chips, hovers y textos internos. Recompilar. Prueba manual: ninguna tarjeta queda con fondo blanco.
4. **Decoraciones.** Revisar `pie.svg`, `scribble.svg`, `tri.svg`, `circle.svg`, `doodle1.svg`, `doodle2.svg`, `blurry.webp`, `icon-grape.png` y los íconos `fi*.png`. Cada uno se deja como está, se aclara con un filtro CSS o se quita. La decisión de cada uno se anota en el mensaje de commit. Prueba manual: ninguna decoración se ve como una mancha oscura o un recuadro blanco.
5. **Canvas con estrellas fijas.** Crear `dist/assets/js/stars.js`, agregar `<canvas class="mc-cielo">` y sus estilos en el `<style>` de `dist/index.html`, y cargar el script con `defer`. Dibujar las estrellas sin animación, con soporte de `devicePixelRatio` y regeneración al redimensionar. Prueba manual: se ven estrellas detrás del contenido y quedan quietas al hacer scroll.
6. **Titileo.** Animar con `requestAnimationFrame` la opacidad del 15 % de las estrellas con una onda seno de 2 a 5 s, con desfase propio. Con `prefers-reduced-motion: reduce` se dibuja una sola vez y no se anima. Prueba manual: algunas estrellas titilan a ritmos distintos; con movimiento reducido en el sistema, ninguna se mueve.
7. **Estrellas fugaces.** Programar una fugaz cada 12 a 25 s al azar: 0,8 s de duración, cola degradada, opacidad máxima de 0,6. No se lanzan si `.mc-nave` sigue en el DOM ni con `prefers-reduced-motion: reduce`. Prueba manual: en una pestaña nueva, la nave pasa y la primera fugaz aparece después; en ningún momento hay una fugaz mientras la nave está en pantalla.

## Criterios de aceptación

- [x] En `dist/index.html` no queda ninguna clase `bg-white`, `!bg-[#FFFFFF]` ni `!bg-[#f0f0f8]`. Solo queda `bg-white/20`, el círculo translúcido de los encabezados violeta de "Incluido" y "Podés sumar".
- [x] La home ya no carga `bg23.webp`.
- [x] El logo del menú se ve sobre el fondo oscuro (nube original y texto claro; ver Desvíos).
- [x] Los enlaces del menú, del menú móvil y del pie se leen sobre el fondo oscuro.
- [x] El texto general (`#a7acc9`) sobre el fondo de las tarjetas tiene un contraste de al menos 4,5:1.
- [x] El canvas `.mc-cielo` cubre toda la ventana y queda quieto al hacer scroll.
- [x] A 1280×720 hay entre 200 y 260 estrellas.
- [x] Entre el 10 % y el 20 % de las estrellas titilan, y no todas al mismo ritmo.
- [x] Al redimensionar la ventana, el cielo vuelve a cubrirla entera sin estirarse ni pixelarse.
- [x] El canvas no bloquea clics: todos los enlaces y botones de la home siguen funcionando.
- [x] Entre dos estrellas fugaces pasan entre 12 y 25 s.
- [x] Nunca hay más de una estrella fugaz a la vez.
- [x] Mientras `.mc-nave` está en el DOM no aparece ninguna estrella fugaz.
- [x] La nave de la SPEC 01 sigue cruzando por delante del cielo, igual que antes.
- [x] Con `prefers-reduced-motion: reduce` se ven las estrellas, pero ninguna titila y no hay fugaces.
- [x] La home carga sin errores en la consola.
- [x] Las 19 páginas de `dist/` (sin `dist/demo`) enlazan `style.css` con el mismo `?v=` nuevo.
- [x] Las demás páginas del sitio se ven igual que antes de esta spec.

## Decisiones

- **Sí:** solo la home. Es la vitrina; el resto del sitio va en otra spec si el resultado convence.
- **No:** incluir el hub de escuelas. Es la landing de Google Ads y tocarla tiene más riesgo.
- **Sí:** siempre oscuro. Es lo más simple y encaja con el nombre Medio Cielo.
- **No:** `prefers-color-scheme` ni botón claro/oscuro. Obligan a mantener dos temas.
- **Sí:** canvas con un script propio. Posiciones al azar, se adapta a cualquier pantalla y es liviano.
- **No:** solo CSS con `box-shadow`. Las posiciones quedan fijas y se notan repetidas.
- **No:** imagen de cielo de fondo. Habría que conseguirla o hacerla, y pesa más.
- **Sí:** script en archivo aparte, `dist/assets/js/stars.js`. Es más código que la nave y se puede reutilizar si el tema llega a otras páginas. La SPEC 01, en cambio, usó el script en línea.
- **Sí:** cielo fijo detrás del contenido. Da profundidad sin código extra.
- **No:** parallax. Más vistoso, pero más código; queda para otra spec.
- **Sí:** tarjetas oscuras translúcidas. Las estrellas se adivinan detrás y la home se ve como un solo tema.
- **No:** tarjetas oscuras sólidas (tapan el cielo) ni tarjetas blancas (rompen el tema).
- **Sí:** `#mobiles` y `#demos` transparentes. El cielo se ve de punta a punta.
- **Sí:** azul noche con el violeta `#747ed1` como acento. Mantiene la marca.
- **No:** negro casi puro (menos "cielo") ni violeta profundo (el acento pierde fuerza).
- **Sí:** `#8a8fb0` para el texto chico secundario. No se preguntó; sale de la paleta elegida, un paso más apagado que `#a7acc9`.
- **Sí:** densidad sutil, con 15 % de estrellas que titilan. Se nota sin competir con el texto.
- **Sí:** editar las clases Tailwind en `dist/index.html` y recompilar. Es como está hecho el resto del sitio. Esto cambia el criterio de la SPEC 01, que evitó recompilar `dist/style.css`.
- **No:** hoja aparte que pise colores bajo una clase en `<body>`. Habría que pelear con muchos `!important` y quedaría frágil.
- **Sí:** cielo quieto con `prefers-reduced-motion`. Accesible y coherente con la nave y las demás animaciones de la home.
- **Sí:** logo claro y revisión de decoraciones una por una. Algunas pueden seguir funcionando sobre oscuro; quitarlas todas sería perder identidad sin necesidad.
- **Sí:** estrellas fugaces sutiles, cada 12 a 25 s. Se descubren sin distraer.
- **Sí:** "que no choquen con la nave" se interpreta así: ninguna fugaz mientras `.mc-nave` siga en el DOM, y además con otra dirección (descendente hacia la derecha, contra la diagonal ascendente de la nave). Como la nave va en `z-index: 9999` y el canvas en `-1`, tampoco pueden superponerse en profundidad.

## Desvíos durante la implementación

- **Logo:** `logo-light.png` resultó ser el logo de la plantilla ("Sandbox"), no el de Medio Cielo. Se mantiene la nube `logo-isotype-dark.png`, que es celeste y se ve bien sobre oscuro, y el texto `.mediocielo-logo-title` / `.mediocielo-logo-subtitle` pasa a `#e6e8f7` en el `<style>` de la home.
- **Header fijo:** `dist/assets/js/theme.js` cambia `navbar-dark` por `navbar-light` en el header clonado que aparece al hacer scroll. Como `theme.js` es compartido por todo el sitio, no se toca: en el `<style>` de la home, `.navbar-clone.navbar-stick` lleva fondo `rgba(11,13,31,0.92)` y sus enlaces y la hamburguesa van en blanco.
- **Colores del tema en el `<style>` de la home:** los títulos `h1`–`h6` (el tema los fija en `#343f52`) y la tarjeta del fundador (`.mc-about-*`, ya definida ahí) se recolorean en ese bloque, porque no dependen de clases del elemento. El rótulo "Quién está detrás" pasa de `#5b65bd` a `#9aa1e6` por contraste.
- **Colores que no estaban en la tabla:** los números 01–04 de "Cómo trabajamos" (`#e8e9f5` → `rgba(255,255,255,0.07)`), la comilla de los testimonios (`rgba(52,63,82,0.05)` → `rgba(255,255,255,0.05)`), el nombre de la empresa en los testimonios (`text-indigo-800` → `#747ed1`) y los títulos de los planes (`.card-title` fija su propio color; se agrega `!text-[#e6e8f7]`).
- **Ola divisoria:** se quitó, y la sección de `#mobiles` recibe `pb-[6.95vw]` (el alto que ocupaba la ola) para que el celular no tape el título de los planes.
- **Tamaño del canvas:** `width: 100%` y `height: 100lvh` (con `100vh` de respaldo) en lugar de `inset: 0`. Así la barra del navegador móvil no estira el canvas ni regenera las estrellas al hacer scroll. Al redimensionar solo se regenera si el tamaño del canvas cambió.
- **Decoraciones revisadas:** `pie.svg`, `scribble.svg`, `tri.svg`, `circle.svg`, `doodle1.svg` y `doodle2.svg` son de colores y se ven bien sobre oscuro. `blurry.webp` queda como un resplandor de nebulosa. `icon-grape.png`, los íconos `fi*.png`, `devices3.webp` y `f1.webp` no tienen fondo blanco propio. No se quitó ni se filtró ninguna.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Algún color claro escrito a mano queda sin cambiar y aparece texto oscuro sobre fondo oscuro. | Criterio de aceptación sobre clases prohibidas y recorrido visual completo de la home, en escritorio y en celular. |
| Los íconos `fi*.png` o las capturas tienen fondo blanco propio y se ven como recuadros. | Paso 4: se revisa cada imagen; si hace falta, se le pone un contenedor con borde redondeado o se quita. |
| Estilos del tema Sandbox (`navbar-light`, `bg-overlay-light-600`, colores por defecto de `h1`–`h6`) siguen forzando colores claros. | Se cambian por sus equivalentes oscuros del tema (`navbar-dark`) o se pisan con clases en el elemento. |
| El canvas animado gasta batería en celulares. | `requestAnimationFrame` se pausa solo con la pestaña oculta, el tope de `devicePixelRatio` es 2 y solo se redibuja el 15 % que titila más la fugaz. |
| El navegador no soporta canvas o el script falla. | El fondo degradado de `<body>` queda igual: la home se ve oscura y legible, sin estrellas. |
| Se olvida actualizar el `?v=` de `style.css` y quien vuelve a la home ve la CSS vieja (texto oscuro sobre fondo oscuro). | Está en el paso 1 y en los criterios de aceptación. |

## Qué **no** está en esta spec

- Tema oscuro en otras páginas del sitio.
- Tema claro alternativo, por sistema o con botón.
- Parallax del cielo.
- Luna, constelaciones u otros elementos.
- Cambios en la nave de la SPEC 01.
- Imágenes nuevas para reemplazar `bg23.webp`.

Cada una de esas ideas, si llega, va en su propia spec.
