# SPEC 05 — Marciano dentro de la cúpula de la nave

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-30
> **Objetivo:** Dentro de la cúpula del platillo de la home se ve la cabeza de un marciano verde, mínima y con cara de póker, detrás del vidrio, que parpadea una vez mientras la nave flota.

## Alcance

**Incluye:**

- Cambios en el SVG de `.mc-nave` en `dist/index.html` (SPEC 01):
  - **Cabeza:** la clásica de ovni, ovalada, ancha arriba y angosta en el mentón, verde con contorno oscuro. Cara de póker: dos ojos de puntito y la boca como una línea recta. Sin antenas, nariz, manos ni cuerpo.
  - **Dentro del vidrio:** la cabeza queda recortada por la forma de la cúpula y con un velo celeste translúcido encima, para que se lea como "adentro".
  - **Base:** la parte de abajo de la cabeza queda tapada por el disco del platillo, como si estuviera sentado.
  - La cúpula se separa en tres capas: relleno, velo y contorno. El reflejo blanco queda por encima de todo, corrido hacia el borde izquierdo para no tapar la cabeza.
- **Parpadeo:** un parpadeo de 0,15 s durante la flotación (fase de 0,7 s de la SPEC 01), agregado al timeline de GSAP existente.
- Se ve igual en celulares: es parte del mismo SVG, que ya se achica a 64 px.

**Fuera de alcance (para futuras specs):**

- Cuerpo, hombros, manos o saludo.
- Antenas, ojos grandes, otras expresiones o más de un parpadeo.
- Imagen o archivo aparte para el marciano.
- Cambios en la trayectoria, las fases, la estela, los tamaños o los colores de la nave.
- La nave o el marciano en otras páginas.

## Modelo de datos

No se guarda nada. Todo vive en el SVG y el script en línea de `dist/index.html`.

Coordenadas del SVG de la nave (centro del platillo en `0,0`, `viewBox="-60 -60 120 120"`). La cúpula de hoy es `M-27 -5C-27 -43 27 -43 27 -5Z` (54 de ancho, cima en y ≈ −33).

```html
<defs>
  <!-- además del degradado mc-nave-estela que ya existe -->
  <clipPath id="mc-nave-cupula">
    <path d="M-27 -5C-27 -43 27 -43 27 -5Z"/>
  </clipPath>
</defs>
<g class="mc-nave-platillo">
  <path d="M-27 -5C-27 -43 27 -43 27 -5Z" fill="#d3eef8"/>              <!-- 1. fondo de la cúpula -->
  <g class="mc-nave-marciano" clip-path="url(#mc-nave-cupula)">          <!-- 2. marciano -->
    <!-- cabeza: huevo invertido de 19 de ancho, de y −29,5 (coronilla) a y −10 (mentón) -->
    <g class="mc-nave-ojos"><!-- dos puntitos r 1,4 en (±3,6, −20,5) --></g>
    <!-- boca: línea recta de 5 en y −15,5, 1,5 de grosor -->
  </g>
  <path d="M-27 -5C-27 -43 27 -43 27 -5Z" fill="#d3eef8" fill-opacity=".3"/>   <!-- 3. velo del vidrio -->
  <path d="M-27 -5C-27 -43 27 -43 27 -5Z" stroke="#343f52" stroke-width="3" stroke-linejoin="round"/> <!-- 4. contorno -->
  <path d="M-20 -11C-19.5 -17 -17 -21.5 -13.5 -24.5" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>  <!-- 5. reflejo, corrido a la izquierda -->
  <!-- resto del platillo sin cambios: base violeta, disco celeste, luces -->
</g>
```

Valores:

| Elemento | Valor |
| -------- | ----- |
| Verde de la cabeza | `#8fd16a` |
| Contorno de la cabeza | `#343f52`, 2 de grosor |
| Ojos y boca | `#343f52` |
| Velo del vidrio | `#d3eef8` al 30 % |
| Parpadeo | `scaleY` de `.mc-nave-ojos` a 0,1 y vuelta, 0,075 s de ida y 0,075 s de vuelta, con `svgOrigin: '0 -20.5'` (centro de los ojos) |
| Momento del parpadeo | segundo 1,15 del timeline (la flotación va de 0,9 a 1,6) |

Convenciones:

- **Id del recorte:** `mc-nave-cupula`, para no chocar con `mc-nave-estela` ni con `wa_float_gradient`.
- **Sin cambios de tamaño:** la cabeza entra completa dentro de la cúpula, sin tocar el contorno.
- **Orden:** el disco del platillo (la elipse celeste) se sigue dibujando después de la cúpula, así tapa la base de la cabeza. Los ojos y la boca quedan enteros por encima del borde del disco.
- **Inclinación:** el marciano va dentro de `.mc-nave-platillo`, así se inclina con la nave sin código nuevo.

## Plan de implementación

1. **Separar la cúpula en capas.** Cambiar el path único de la cúpula por relleno, velo y contorno, y agregar el `clipPath`. Prueba manual: la nave se ve igual que antes.
2. **Dibujar el marciano.** Agregar `g.mc-nave-marciano` con cabeza, ojos y boca entre el relleno y el velo. Prueba manual: con `visibility: visible` desde el inspector, a 120 px y a 64 px se reconoce la cabeza verde con los dos puntitos y la boca, recortada por el vidrio y con la base tapada por el disco.
3. **Parpadeo.** En `lanzarNave()`, tomar `.mc-nave-ojos` y sumar al timeline un `scaleY` a 0,1 con `yoyo` en el segundo 1,15. Prueba manual: al recargar la home, el marciano parpadea una vez mientras la nave está quieta arriba a la derecha.

## Criterios de aceptación

- [x] Dentro de la cúpula se ve la cabeza ovalada y verde de un marciano, con dos ojos de puntito y la boca en línea recta.
- [x] No hay antenas, cuerpo ni manos.
- [x] Ninguna parte del marciano sale del contorno de la cúpula.
- [x] El disco del platillo tapa la base de la cabeza.
- [x] El marciano se ve detrás del vidrio: el velo celeste lo cubre y el reflejo blanco queda por encima.
- [x] A 390×844, con la nave a 64 px, la cabeza y los ojos se distinguen.
- [x] El marciano parpadea una sola vez, durante la flotación, y en el resto del cruce tiene los ojos abiertos.
- [x] El marciano se inclina junto con el platillo en todas las fases.
- [x] La trayectoria, los tiempos, la estela y el tamaño de la nave no cambian.
- [x] Con `prefers-reduced-motion: reduce` o sin GSAP, la nave (y el marciano) no aparece, como hoy.
- [x] Al terminar, `.mc-nave` ya no está en el DOM.
- [x] El único archivo que cambia es `dist/index.html`.
- [x] La home carga sin errores en la consola.

## Decisiones

- **Sí:** marciano verde clásico. Lo eligió el usuario: se reconoce al instante aunque sea chico.
- **No:** colores de la marca ni silueta oscura sin rasgos.
- **Sí:** solo la cabeza. Lo eligió el usuario: más simple y deja más vidrio a la vista.
- **No:** cabeza y hombros.
- **Sí:** parpadeo durante la flotación. Lo eligió el usuario; es el único momento en que la nave está quieta y se alcanza a ver.
- **No:** saludo con la mano (demasiado detalle a 64 px) ni marciano quieto.
- **Sí:** un solo parpadeo de 0,15 s en el segundo 1,15. No se preguntó; cae en medio de la flotación, lejos de la frenada y del impulso.
- **Sí:** dibujado en el mismo SVG de la nave. Sin archivos nuevos y con el mismo trazo oscuro de 2–3 unidades que el resto de la nave.
- **No:** imagen PNG o SVG externo.
- **Sí:** recorte con `clipPath` más velo al 30 %. No se preguntó; es lo mínimo para que se lea como "adentro" sin agregar detalle. El velo se ajusta si apaga demasiado el verde.
- **Sí:** verde `#8fd16a`. No se preguntó; es un verde suave que contrasta con el celeste del vidrio y el contorno `#343f52` sin chocar con los colores de la marca.
- **Sí:** cara de póker mínima: cabeza ovalada de ovni, ojos de puntito y boca en línea. Lo pidió el usuario después de ver la primera versión (ojos grandes con brillo y antenas), que le pareció demasiado simpática.
- **No:** ojos grandes inclinados ni antenas con bolita (primera versión, ya publicada y reemplazada).
- **Sí:** se mantiene el parpadeo, ahora de los puntitos. No se pidió quitarlo.
- **Sí:** cabeza más arriba y un poco más chica que en el primer intento (centro en y −15). Al probar, el borde del disco cortaba los ojos y se veía solo media cabeza.
- **Sí:** reflejo del vidrio corrido hacia la izquierda y un poco más fino. En su lugar original tapaba la cabeza.

## Verificación

Probado en Chromium sin interfaz (Playwright):

- SVG suelto a 360, 120 y 64 px, y con los ojos cerrados: cabeza, ojos y boca se distinguen a los tres tamaños; nada sale de la cúpula y el disco tapa solo la base de la cabeza.
- Home a 1440×900 y 390×844, captura durante la flotación: el marciano se ve detrás del vidrio.
- Ojos registrados en cada cuadro: un solo parpadeo, entre los 1,10 y los 1,26 s del cruce (flotación de 0,9 a 1,6 s), y abiertos el resto del tiempo. Repetido con la versión de cara de póker.
- `.mc-nave` sale del DOM a los ~1,9–2,0 s, como antes.
- Sin errores en la consola, salvo los de los recursos externos que bloqueé a propósito durante la prueba.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| A 64 px la cabeza mide unos 12 px y los rasgos se pierden. | Revisado a 390×844: los puntitos y la boca se distinguen. Si no alcanza en algún celular, se agrandan un poco los puntitos. |
| El velo apaga el verde y el marciano se ve gris. | Se baja la opacidad del velo; el reflejo blanco ya da sensación de vidrio. |
| El parpadeo dura tan poco que no se nota. | Los tiempos están en el timeline; se alargan a 0,2 s si hace falta. |
| Con la nave inclinada al salir, el `svgOrigin` del parpadeo se corre. | El parpadeo termina antes del impulso (segundo 1,6), cuando la nave vuelve a estar casi derecha. |

## Qué **no** está en esta spec

- Cuerpo, manos o saludo.
- Antenas, otras expresiones o más parpadeos.
- Imagen aparte para el marciano.
- Cambios en el vuelo de la nave.
- La nave en otras páginas.

Cada una de esas ideas, si llega, va en su propia spec.
