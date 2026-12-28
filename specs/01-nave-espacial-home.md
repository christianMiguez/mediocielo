# SPEC 01 — Nave espacial que cruza la home al cargar

> **Estado:** Implementado
> **Depende de:** ninguna
> **Fecha:** 2026-12-28
> **Objetivo:** Al terminar de cargar la home, un platillo volador entra desde abajo a la izquierda, flota un momento arriba a la derecha y sale disparado hacia la esquina superior izquierda, en cada carga.

## Alcance

**Incluye:**

- Un SVG propio de la nave, un platillo volador con estela corta, insertado en `dist/index.html`.
- Los estilos de la nave, en el bloque `<style>` que ya existe en `dist/index.html`.
- La animación con GSAP, en el script en línea que ya existe en `dist/index.html`.
- Una versión más chica de la nave para celulares.
- La omisión completa de la animación con `prefers-reduced-motion: reduce`.

**Fuera de alcance (para futuras specs):**

- La nave en otras páginas: blog, institutos, landing de Google Ads y 404.
- Una pantalla de carga (loader) previa.
- Sonido.
- Interacción con la nave (clic, hover, seguimiento del cursor).
- Una estela que quede dibujada en la pantalla después del paso.
- Repetir la animación por scroll o por tiempo.

## Modelo de datos

No se guarda nada en el navegador.

Elementos nuevos en `dist/index.html`:

```html
<div class="mc-nave" aria-hidden="true">
  <svg class="mc-nave-svg"><!-- estela + g.mc-nave-platillo --></svg>
</div>
```

Convenciones:

- **`.mc-nave`** es una capa fija que ocupa toda la ventana. Lleva `overflow: hidden`, `pointer-events: none` y `z-index: 9999`. Empieza con `visibility: hidden`.
- **`.mc-nave-svg`** es lo que se mueve. Mide lo mismo que el platillo, y su centro es el punto `0,0`.
- **`.mc-nave-platillo`** es el platillo dentro del SVG. Al entrar se inclina un 40 % del ángulo de la trayectoria.
- **`.mc-nave-cola`** es la estela. Sale del centro del platillo, desborda el SVG y gira según la dirección. Su largo sigue a la velocidad: cero mientras flota.
- **Colores:** `#1c91bb` como principal, `#747ed1` como secundario, `#343f52` para detalles oscuros y blanco. La estela va de `#1c91bb` a transparente.
- **Id del degradado:** `mc-nave-estela`, para no chocar con `wa_float_gradient`.

| Pantalla       | Ancho de la nave | Largo de la estela al entrar |
| -------------- | ---------------- | ---------------------------- |
| Desde 576px    | 120px            | 240px                        |
| Hasta 575.98px | 64px             | 128px                        |

Fases de la animación:

| Fase        | Duración                                       | Qué pasa                                                                                       |
| ----------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Entrada     | 0,9 s                                          | Entra desde abajo a la izquierda y frena en el punto 78 % del ancho, 17 % del alto.             |
| Flotación   | 0,7 s                                          | Se balancea 7px y 5 grados, sin estela.                                                        |
| Impulso     | 0,12 s                                         | Retrocede un poco y se inclina hacia la salida.                                                |
| Salida      | Según la distancia (≈0,3 s; ≈0,18 s en celular) | Acelera hacia la esquina superior izquierda y se achica al 35 %. Va 2,5 veces más rápido que la entrada. |

## Plan de implementación

1. **Agregar el SVG y los estilos.** Insertar `.mc-nave` en `dist/index.html`, antes de los `<script>` de GSAP, y sus reglas en el `<style>` existente, con el tamaño para celulares. Prueba manual: la home se ve igual que antes; al quitar `visibility: hidden` desde el inspector aparece la nave.
2. **Animar el cruce.** En el script en línea, escuchar el evento `load` de `window` y mover `.mc-nave-svg` con un timeline de GSAP que recorre las cuatro fases. Empieza y termina totalmente fuera de la ventana. Los ángulos se calculan con el ancho y el alto de la ventana para que la estela siga la trayectoria. Prueba manual: recargar la home y ver el cruce.
3. **Limpiar al terminar.** Eliminar `.mc-nave` del DOM cuando la animación se completa. Prueba manual: después del cruce, `document.querySelector('.mc-nave')` devuelve `null`.
4. **Agregar las condiciones de omisión.** Reutilizar la constante `prefersReducedMotion` del script, y comprobar que `window.gsap` exista. Si alguna condición impide animar, eliminar `.mc-nave` sin mostrarla. Prueba manual: activar "reducir movimiento", recargar y ver que la nave no aparece.
5. **Cubrir los casos degradados.** Si la pestaña está oculta al cargar, esperar a `visibilitychange` para empezar. Prueba manual: abrir la home en una pestaña de fondo, cambiar a ella y ver el cruce.

## Criterios de aceptación

- [x] En una pestaña nueva, la nave aparece después del evento `load` de `window`, nunca antes.
- [x] La nave entra por la esquina inferior izquierda, se detiene arriba a la derecha y sale por la esquina superior izquierda.
- [x] Mientras flota, la nave está completa dentro de la ventana y no tiene estela.
- [x] La velocidad media de salida es 2,5 veces la de entrada, a 1440×900 y a 390×844.
- [x] La animación completa dura unos 2 segundos.
- [x] La estela sigue la dirección del movimiento a 1440×900 y a 390×844, tanto al entrar como al salir.
- [x] La nave mide 120px de ancho a 1440px de ventana y 64px a 390px.
- [x] La nave lleva una estela degradada que desaparece junto con ella.
- [x] La nave pasa por delante del menú, del título y del botón de WhatsApp.
- [x] Durante el cruce se puede hacer clic en los enlaces y botones que quedan debajo.
- [x] Durante el cruce no aparecen barras de scroll nuevas.
- [x] Al terminar, `.mc-nave` ya no está en el DOM.
- [x] Al recargar la home en la misma pestaña, la nave vuelve a pasar.
- [x] Al abrir la home en una pestaña nueva, la nave pasa.
- [x] Con `prefers-reduced-motion: reduce`, la nave no aparece.
- [x] Con el CDN de GSAP bloqueado, la nave no aparece y el código de la nave no genera errores en la consola.
- [x] El único archivo del sitio que cambia es `dist/index.html`.

## Decisiones

- **Sí:** entrar, detenerse y salir disparado hacia otra esquina, como un ovni. Reemplaza al cruce directo de 0,9 segundos, por pedido posterior.
- **Sí:** duración de salida según la distancia. Con una duración fija, en celulares la salida no se sentía más rápida que la entrada.
- **Sí:** entrada de abajo a la izquierda hacia arriba a la derecha. El pedido original también decía "de derecha a izquierda"; se aclaró y quedó esta.
- **No:** trayectorias de abajo a la derecha hacia arriba a la izquierda, o descendente. Descartadas en esa misma aclaración.
- **Sí:** SVG propio con los colores de la marca. Es liviano y nítido en cualquier pantalla.
- **Sí:** platillo volador. Reemplaza al cohete de la primera versión, por pedido posterior a la implementación.
- **Sí:** platillo con inclinación parcial. Alineado del todo con la diagonal, volaría de canto en celulares.
- **No:** `dist/assets/img/icons/lineal/rocket.svg`. Tiene aspecto de ícono genérico del template.
- **Sí:** solo en la home y en cada carga, recargas incluidas. Cambio pedido después de la implementación.
- **No:** una vez por sesión con `sessionStorage`. Era la primera versión; se descartó para que la nave se vea siempre.
- **No:** todo el sitio. Obligaría a tocar todas las páginas, incluida la landing de Google Ads.
- **Sí:** por delante de todo el contenido, sin bloquear clics. Transmite mejor que algo pasó volando.
- **Sí:** 0,9 segundos de entrada. Es rápido y todavía permite reconocer la nave.
- **No:** 0,6 segundos (casi no se percibe) ni 1,4 segundos (deja de sentirse rápido) para la entrada.
- **Sí:** estela corta dentro del mismo SVG. Refuerza la velocidad sin animar un elemento aparte.
- **Sí:** también en celulares, con la nave más chica.
- **Sí:** GSAP y código en `dist/index.html`. La librería ya se carga ahí y las demás animaciones de la home siguen ese patrón.
- **No:** `src/input.css`. Obligaría a recompilar `dist/style.css` y a cambiar su `?v=` en todas las páginas.
- **Sí:** empezar en el evento `load`, sin espera adicional. Es la lectura directa de "cuando todo haya cargado".
- **Sí:** corte de celular en 575.98px. Es uno de los que ya usa `dist/index.html`.
- **Sí:** respetar `prefers-reduced-motion`. Las animaciones actuales de la home ya lo hacen.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| Un recurso lento (por ejemplo, Google Tag Manager) demora el evento `load` y la nave aparece tarde. | Se acepta. La capa es fija, así que el cruce se ve bien aunque la persona ya haya hecho scroll. |
| El CDN de GSAP no responde. | La nave no se muestra y se elimina del DOM. |
| La home carga en una pestaña de fondo y nadie ve el cruce. | La animación espera a que la pestaña sea visible. |

## Qué **no** está en esta spec

- La nave en otras páginas del sitio.
- Pantalla de carga.
- Sonido o interacción con la nave.
- Estela persistente.
- Repeticiones por scroll o por tiempo.

Cada una de esas ideas, si llega, va en su propia spec.
