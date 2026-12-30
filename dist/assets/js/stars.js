/*
 * Cielo estrellado de la home (specs/02).
 * Dibuja estrellas fijas en <canvas class="mc-cielo">, hace titilar una parte
 * y cada tanto lanza una estrella fugaz, nunca mientras la nave (specs/01) esté en pantalla.
 * Suma cuatro constelaciones chicas en las esquinas (specs/03).
 * Fugaces más seguidas, en tres tamaños, hacia los dos lados y a veces de a dos,
 * y un Saturno que flota en el borde derecho (specs/04).
 */
(function () {
  'use strict';

  var canvas = document.querySelector('.mc-cielo');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var DENSITY = 1 / 4000;          // estrellas por px² de ventana (≈ 230 en 1280×720)
  var TWINKLE_RATIO = 0.15;
  var MAX_DPR = 2;

  // Estrellas fugaces (specs/04)
  var SHOOTING_MIN = 3000;            // ms entre el final de una fugaz (o pareja) y la siguiente
  var SHOOTING_MAX = 6000;
  var SHOOTING_FIRST_MIN = 1000;      // ms tras la salida de la nave
  var SHOOTING_FIRST_MAX = 2000;
  var SHOOTING_NAVE_POLL = 500;       // ms entre comprobaciones mientras la nave está en el DOM
  var SHOOTING_PAIR_CHANCE = 0.2;
  var SHOOTING_PAIR_DELAY = [200, 600]; // ms entre la primera y la segunda de una pareja
  var SHOOTING_MAX_ACTIVE = 2;
  var SHOOTING_LEFT_CHANCE = 0.5;
  var SHOOTING_TYPES = [
    { id: 'chica',   weight: 0.6, length: [60, 100],  travel: [180, 280], duration: 600,  maxAlpha: 0.45, width: 1.0 },
    { id: 'mediana', weight: 0.3, length: [110, 180], travel: [260, 420], duration: 800,  maxAlpha: 0.6,  width: 1.2 },
    { id: 'grande',  weight: 0.1, length: [200, 280], travel: [420, 600], duration: 1100, maxAlpha: 0.85, width: 1.6 }
  ];

  // Saturno (specs/04). Coordenadas en px CSS a escala 1, relativas a su centro
  var SATURN = {
    cx: 0.94, cy: 0.54,               // proporción del ancho y alto del canvas
    r: 14,                            // radio del planeta
    ringRx: 35, ringRy: 10,           // semiejes del anillo (70 px de ancho total)
    ringInner: 0.68,                  // radio interno del anillo, en proporción de ringRx
    tilt: -20,                        // grados, inclinación del conjunto
    bodyColors: ['#efdcb2', '#b8975f'], // degradado radial del planeta, de luz a sombra
    ringColor: 'rgba(230, 214, 178, 0.55)',
    alpha: 0.85                       // opacidad máxima del conjunto
  };
  var SATURN_FLOAT_AMPLITUDE = 3;     // px CSS hacia arriba y hacia abajo
  var SATURN_FLOAT_PERIOD = 7000;     // ms por ciclo completo

  // Constelaciones (specs/03)
  var CONSTELLATION_SCALE_MOBILE = 0.7;   // ventanas de hasta 575.98px de ancho
  var CONSTELLATION_MARGIN = 12;          // px CSS de zona despejada alrededor
  var CONSTELLATION_EDGE = 16;            // px CSS mínimos al borde de la ventana
  var LINE_ALPHA = 0.2;                   // opacidad final de las líneas
  var CONSTELLATION_STAR_SCALE = 1.2;     // agranda las estrellas de las constelaciones
  var CONSTELLATION_TWINKLE_MIN = 0.88;   // opacidad mínima del titileo, sobre su base
  var HALO_RADIUS = 4;                    // radio del halo, en radios de la estrella
  var HALO_ALPHA = 0.18;                  // opacidad del centro del halo
  var LINE_WIDTH = 0.8;                   // px CSS
  var LINE_FADE = 1500;                   // ms del fundido de las líneas
  var GLOW_ALPHA = 0.12;                  // opacidad máxima del resplandor de Andrómeda
  var LINE_GAP = 3;                       // px CSS entre la punta de la línea y la estrella

  // Coordenadas en px CSS a escala 1, relativas al centro (cx, cy) de cada constelación
  var CONSTELLATIONS = [
    {
      id: 'pleyades',
      cx: 0.10, cy: 0.18,
      stars: [
        { x: 0, y: 2, r: 1.9 },      // Alcyone
        { x: -20, y: 4, r: 1.5 },    // Atlas
        { x: -21, y: -3, r: 1.1 },   // Pleione
        { x: 8, y: 12, r: 1.4 },     // Merope
        { x: 20, y: 4, r: 1.5 },     // Electra
        { x: 14, y: -9, r: 1.5 },    // Maia
        { x: 8, y: -17, r: 1.3 }     // Taygeta
      ],
      lines: [],
      glow: null
    },
    {
      id: 'andromeda',
      cx: 0.86, cy: 0.30,
      stars: [
        { x: -65, y: -14, r: 1.9 },  // Alpheratz
        { x: -25, y: -4, r: 1.4 },   // δ And
        { x: 12, y: 6, r: 1.9 },     // Mirach
        { x: 65, y: 18, r: 1.8 }     // Almach
      ],
      lines: [[0, 1], [1, 2], [2, 3]],
      glow: { x: 6, y: -16, rx: 9, ry: 3.5, angle: -0.6 }
    },
    {
      id: 'tres-marias',
      cx: 0.82, cy: 0.78,
      stars: [
        { x: -45, y: 6, r: 1.8 },    // Alnitak
        { x: 0, y: 0, r: 1.9 },      // Alnilam
        { x: 45, y: -6, r: 1.7 }     // Mintaka
      ],
      lines: [[0, 1], [1, 2]],
      glow: null
    },
    {
      id: 'cruz-del-sur',
      cx: 0.12, cy: 0.74,
      stars: [
        { x: 2, y: -50, r: 1.8 },    // Gacrux
        { x: 8, y: 50, r: 2.0 },     // Acrux
        { x: -38, y: -6, r: 1.9 },   // Mimosa
        { x: 36, y: -14, r: 1.4 },   // δ Crucis
        { x: 20, y: 14, r: 1.1 }     // ε Crucis, sin línea
      ],
      lines: [[0, 1], [2, 3]],
      glow: null
    }
  ];

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  var width = 0;
  var height = 0;
  var dpr = 1;
  var stars = [];
  var twinklers = [];
  var staticLayer = null;          // estrellas que no titilan, dibujadas una sola vez
  var shootings = [];              // fugaces activas, como máximo SHOOTING_MAX_ACTIVE
  var rafId = null;
  var shootingTimer = null;
  var pairTimer = null;            // segunda fugaz de una pareja, todavía sin lanzar
  var naveGone = false;            // la nave de specs/01 ya salió del DOM; se conserva al redimensionar
  var saturn = null;               // Saturno ubicado en la ventana actual
  var resizeTimer = null;
  var placed = [];                 // constelaciones ubicadas en la ventana actual
  var linesStart = null;           // momento en que empezó el fundido; se conserva al redimensionar

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  // Ubica cada constelación en px de la ventana, con su escala y su zona despejada
  function placeConstellations() {
    var scale = width <= 575.98 ? CONSTELLATION_SCALE_MOBILE : 1;
    placed = [];
    for (var i = 0; i < CONSTELLATIONS.length; i++) {
      var c = CONSTELLATIONS[i];
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      var j;
      for (j = 0; j < c.stars.length; j++) {
        var s = c.stars[j];
        minX = Math.min(minX, s.x - s.r); maxX = Math.max(maxX, s.x + s.r);
        minY = Math.min(minY, s.y - s.r); maxY = Math.max(maxY, s.y + s.r);
      }
      if (c.glow) {
        var g = Math.max(c.glow.rx, c.glow.ry);
        minX = Math.min(minX, c.glow.x - g); maxX = Math.max(maxX, c.glow.x + g);
        minY = Math.min(minY, c.glow.y - g); maxY = Math.max(maxY, c.glow.y + g);
      }

      // Corre el centro hacia adentro si la constelación se sale del borde
      var x = c.cx * width;
      var y = c.cy * height;
      x = Math.max(x, CONSTELLATION_EDGE - minX * scale);
      x = Math.min(x, width - CONSTELLATION_EDGE - maxX * scale);
      y = Math.max(y, CONSTELLATION_EDGE - minY * scale);
      y = Math.min(y, height - CONSTELLATION_EDGE - maxY * scale);

      var points = [];
      for (j = 0; j < c.stars.length; j++) {
        points.push({
          x: x + c.stars[j].x * scale,
          y: y + c.stars[j].y * scale,
          r: c.stars[j].r * scale * CONSTELLATION_STAR_SCALE,
          alpha: random(0.95, 1),
          period: random(2000, 5000),
          phase: Math.random() * Math.PI * 2
        });
      }

      placed.push({
        id: c.id,
        stars: points,
        lines: c.lines,
        glow: c.glow && {
          x: x + c.glow.x * scale,
          y: y + c.glow.y * scale,
          rx: c.glow.rx * scale,
          ry: c.glow.ry * scale,
          angle: c.glow.angle
        },
        scale: scale,
        box: {
          left: x + minX * scale - CONSTELLATION_MARGIN,
          right: x + maxX * scale + CONSTELLATION_MARGIN,
          top: y + minY * scale - CONSTELLATION_MARGIN,
          bottom: y + maxY * scale + CONSTELLATION_MARGIN
        }
      });
    }
  }

  function inConstellation(x, y) {
    for (var i = 0; i < placed.length; i++) {
      var b = placed[i].box;
      if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return true;
    }
    var sb = saturn && saturn.box;   // Saturno también tiene zona despejada (specs/04)
    if (sb && x >= sb.left && x <= sb.right && y >= sb.top && y <= sb.bottom) return true;
    return false;
  }

  function createStars() {
    var count = Math.round(width * height * DENSITY);
    stars = [];
    twinklers = [];
    for (var i = 0; i < count; i++) {
      // Las que caen dentro de una constelación se vuelven a sortear
      var x, y, tries = 0;
      do {
        x = Math.random() * width;
        y = Math.random() * height;
        tries++;
      } while (inConstellation(x, y) && tries < 30);
      var star = {
        x: x,
        y: y,
        r: random(0.4, 1.4),
        alpha: random(0.4, 1),
        twinkle: Math.random() < TWINKLE_RATIO,
        period: random(2000, 5000),
        phase: Math.random() * Math.PI * 2
      };
      stars.push(star);
      if (star.twinkle) twinklers.push(star);
    }
  }

  function drawStar(target, star, alpha) {
    target.globalAlpha = alpha;
    target.beginPath();
    target.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    target.fill();
  }

  function drawGlow(target, glow) {
    target.save();
    target.translate(glow.x, glow.y);
    target.rotate(glow.angle);
    target.scale(glow.rx, glow.ry);
    var gradient = target.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, 'rgba(230, 232, 247, ' + GLOW_ALPHA + ')');
    gradient.addColorStop(1, 'rgba(230, 232, 247, 0)');
    target.globalAlpha = 1;
    target.fillStyle = gradient;
    target.beginPath();
    target.arc(0, 0, 1, 0, Math.PI * 2);
    target.fill();
    target.restore();
  }

  function drawLines(target, alpha) {
    if (alpha <= 0) return;
    target.globalAlpha = alpha;
    target.strokeStyle = '#e6e8f7';
    target.lineWidth = LINE_WIDTH;
    target.lineCap = 'round';
    target.beginPath();
    for (var i = 0; i < placed.length; i++) {
      var c = placed[i];
      for (var j = 0; j < c.lines.length; j++) {
        var a = c.stars[c.lines[j][0]];
        var b = c.stars[c.lines[j][1]];
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var len = Math.sqrt(dx * dx + dy * dy);
        var gapA = (a.r + LINE_GAP * c.scale) / len;
        var gapB = (b.r + LINE_GAP * c.scale) / len;
        target.moveTo(a.x + dx * gapA, a.y + dy * gapA);
        target.lineTo(b.x - dx * gapB, b.y - dy * gapB);
      }
    }
    target.stroke();
  }

  // Halo quieto alrededor de cada estrella de constelación, en la capa estática
  function drawHalos(target) {
    target.globalAlpha = 1;
    for (var i = 0; i < placed.length; i++) {
      var list = placed[i].stars;
      for (var j = 0; j < list.length; j++) {
        var s = list[j];
        var radius = s.r * HALO_RADIUS;
        var gradient = target.createRadialGradient(s.x, s.y, 0, s.x, s.y, radius);
        gradient.addColorStop(0, 'rgba(230, 232, 247, ' + HALO_ALPHA + ')');
        gradient.addColorStop(1, 'rgba(230, 232, 247, 0)');
        target.fillStyle = gradient;
        target.beginPath();
        target.arc(s.x, s.y, radius, 0, Math.PI * 2);
        target.fill();
      }
    }
  }

  function drawConstellationStars(target, now) {
    target.fillStyle = '#e6e8f7';
    for (var i = 0; i < placed.length; i++) {
      var list = placed[i].stars;
      for (var j = 0; j < list.length; j++) {
        var s = list[j];
        if (now === null) {
          drawStar(target, s, s.alpha);
        } else {
          var wave = 0.5 + 0.5 * Math.sin((now / s.period) * Math.PI * 2 + s.phase);
          drawStar(target, s, s.alpha * (CONSTELLATION_TWINKLE_MIN + (1 - CONSTELLATION_TWINKLE_MIN) * wave));
        }
      }
    }
  }

  // Con movimiento reducido se pintan todas, incluidas las que titilarían
  function buildStaticLayer(includeTwinklers) {
    staticLayer = document.createElement('canvas');
    staticLayer.width = canvas.width;
    staticLayer.height = canvas.height;
    var layer = staticLayer.getContext('2d');
    layer.setTransform(dpr, 0, 0, dpr, 0, 0);
    layer.fillStyle = '#e6e8f7';
    for (var i = 0; i < stars.length; i++) {
      if (!stars[i].twinkle || includeTwinklers) drawStar(layer, stars[i], stars[i].alpha);
    }
    for (var j = 0; j < placed.length; j++) {
      if (placed[j].glow) drawGlow(layer, placed[j].glow);
    }
    drawHalos(layer);
    // Con movimiento reducido, estrellas y líneas de las constelaciones quedan quietas aquí
    if (includeTwinklers) {
      drawConstellationStars(layer, null);
      drawLines(layer, LINE_ALPHA);
      drawSaturn(layer, null);     // quieto, sin flotación
    }
  }

  // Dibuja una fugaz; devuelve false cuando ya terminó
  function drawShooting(s, now) {
    var progress = (now - s.start) / s.duration;
    if (progress >= 1) return false;
    if (progress < 0) return true;
    var cos = Math.cos(s.angle);
    var sin = Math.sin(s.angle);
    var headX = s.x0 + cos * s.travel * progress;
    var headY = s.y0 + sin * s.travel * progress;
    var tailX = headX - cos * s.length;
    var tailY = headY - sin * s.length;
    var alpha = s.maxAlpha * Math.sin(Math.PI * progress);

    var gradient = ctx.createLinearGradient(tailX, tailY, headX, headY);
    gradient.addColorStop(0, 'rgba(230, 232, 247, 0)');
    gradient.addColorStop(1, 'rgba(230, 232, 247, ' + alpha.toFixed(3) + ')');
    ctx.globalAlpha = 1;
    ctx.strokeStyle = gradient;
    ctx.lineWidth = s.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(headX, headY);
    ctx.stroke();
    return true;
  }

  function drawShootings(now) {
    if (!shootings.length) return;
    for (var i = shootings.length - 1; i >= 0; i--) {
      if (!drawShooting(shootings[i], now)) shootings.splice(i, 1);
    }
    // El intervalo se cuenta desde que termina la última fugaz activa (en una pareja, la segunda)
    if (!shootings.length && !pairTimer) scheduleShooting();
  }

  // Saturno pintado una vez en un canvas auxiliar; en cada cuadro solo se copia desplazado
  function buildSaturnSprite(scale) {
    var tilt = SATURN.tilt * Math.PI / 180;
    var cos = Math.cos(tilt);
    var sin = Math.sin(tilt);
    // Medio ancho y medio alto del anillo inclinado (elipse rotada)
    var ringHalfW = Math.sqrt(SATURN.ringRx * SATURN.ringRx * cos * cos + SATURN.ringRy * SATURN.ringRy * sin * sin);
    var ringHalfH = Math.sqrt(SATURN.ringRx * SATURN.ringRx * sin * sin + SATURN.ringRy * SATURN.ringRy * cos * cos);
    var halfW = (Math.max(ringHalfW, SATURN.r) + 2) * scale;   // 2 px de aire para el antialias
    var halfH = (Math.max(ringHalfH, SATURN.r) + 2) * scale;

    var sprite = document.createElement('canvas');
    sprite.width = Math.ceil(halfW * 2 * dpr);
    sprite.height = Math.ceil(halfH * 2 * dpr);
    var g = sprite.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.translate(halfW, halfH);
    g.scale(scale, scale);
    g.rotate(tilt);
    g.globalAlpha = SATURN.alpha;

    var rx = SATURN.ringRx, ry = SATURN.ringRy, k = SATURN.ringInner;
    // Medio anillo: mitad trasera (arriba, de π a 2π) o delantera (abajo, de 0 a π)
    function halfRing(from, to) {
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, from, to, false);
      g.ellipse(0, 0, rx * k, ry * k, 0, to, from, true);
      g.closePath();
      g.fillStyle = SATURN.ringColor;
      g.fill();
    }

    halfRing(Math.PI, Math.PI * 2);
    var body = g.createRadialGradient(-SATURN.r * 0.4, -SATURN.r * 0.4, SATURN.r * 0.1, 0, 0, SATURN.r);
    body.addColorStop(0, SATURN.bodyColors[0]);
    body.addColorStop(1, SATURN.bodyColors[1]);
    g.fillStyle = body;
    g.beginPath();
    g.arc(0, 0, SATURN.r, 0, Math.PI * 2);
    g.fill();
    halfRing(0, Math.PI);

    return { canvas: sprite, halfW: halfW, halfH: halfH };
  }

  // Ubica Saturno con su escala, el corrimiento por borde y su zona despejada
  function placeSaturn() {
    var scale = width <= 575.98 ? CONSTELLATION_SCALE_MOBILE : 1;
    var sprite = buildSaturnSprite(scale);
    var halfW = sprite.halfW;
    var halfH = sprite.halfH + SATURN_FLOAT_AMPLITUDE * scale;
    var x = SATURN.cx * width;
    var y = SATURN.cy * height;
    x = Math.min(Math.max(x, CONSTELLATION_EDGE + halfW), width - CONSTELLATION_EDGE - halfW);
    y = Math.min(Math.max(y, CONSTELLATION_EDGE + halfH), height - CONSTELLATION_EDGE - halfH);
    saturn = {
      x: x,
      y: y,
      scale: scale,
      sprite: sprite,
      box: {
        left: x - halfW - CONSTELLATION_MARGIN,
        right: x + halfW + CONSTELLATION_MARGIN,
        top: y - halfH - CONSTELLATION_MARGIN,
        bottom: y + halfH + CONSTELLATION_MARGIN
      }
    };
  }

  function drawSaturn(target, now) {
    var offset = now === null ? 0
      : SATURN_FLOAT_AMPLITUDE * saturn.scale * Math.sin((now / SATURN_FLOAT_PERIOD) * Math.PI * 2);
    var s = saturn.sprite;
    target.globalAlpha = 1;
    target.drawImage(s.canvas, saturn.x - s.halfW, saturn.y - s.halfH + offset, s.halfW * 2, s.halfH * 2);
  }

  function frame(now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;           // las líneas dejan su opacidad en el contexto
    ctx.drawImage(staticLayer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#e6e8f7';
    for (var i = 0; i < twinklers.length; i++) {
      var star = twinklers[i];
      var wave = 0.5 + 0.5 * Math.sin((now / star.period) * Math.PI * 2 + star.phase);
      drawStar(ctx, star, star.alpha * (0.15 + 0.85 * wave));
    }

    drawConstellationStars(ctx, now);

    // Las líneas aparecen cuando la nave de specs/01 ya no está en el DOM
    if (linesStart === null && !document.querySelector('.mc-nave')) linesStart = now;
    if (linesStart !== null) {
      drawLines(ctx, LINE_ALPHA * Math.min(1, (now - linesStart) / LINE_FADE));
    }

    drawSaturn(ctx, now);
    drawShootings(now);
    rafId = window.requestAnimationFrame(frame);
  }

  function pickShootingType() {
    var roll = Math.random();
    for (var i = 0; i < SHOOTING_TYPES.length; i++) {
      roll -= SHOOTING_TYPES[i].weight;
      if (roll < 0) return SHOOTING_TYPES[i];
    }
    return SHOOTING_TYPES[SHOOTING_TYPES.length - 1];
  }

  // half: null, 'left' o 'right' (mitad de la ventana de donde tiene que salir)
  function createShooting(half) {
    var type = pickShootingType();
    var toLeft = Math.random() < SHOOTING_LEFT_CHANCE;
    var minX = toLeft ? 0.4 : 0.05;
    var maxX = toLeft ? 0.95 : 0.6;
    if (half === 'left') maxX = Math.min(maxX, 0.5);
    if (half === 'right') minX = Math.max(minX, 0.5);
    var angle = random(20, 35);                    // bajo la horizontal, hacia la derecha
    if (toLeft) angle = 180 - angle;               // espejo: 145° a 160°, hacia la izquierda
    return {
      x0: random(minX, maxX) * width,
      y0: random(0, 1 / 3) * height,
      angle: angle * Math.PI / 180,
      length: random(type.length[0], type.length[1]),
      travel: random(type.travel[0], type.travel[1]),
      duration: type.duration,
      maxAlpha: type.maxAlpha,
      width: type.width,
      start: window.performance.now()
    };
  }

  function launchShooting() {
    shootingTimer = null;
    if (reduceMotion.matches || document.hidden) {
      scheduleShooting();
      return;
    }
    var first = createShooting(null);
    shootings.push(first);
    if (Math.random() < SHOOTING_PAIR_CHANCE) {
      var otherHalf = first.x0 < width / 2 ? 'right' : 'left';
      pairTimer = window.setTimeout(function () {
        pairTimer = null;
        if (shootings.length < SHOOTING_MAX_ACTIVE && !document.hidden) shootings.push(createShooting(otherHalf));
        // Si la primera ya terminó, el cuadro siguiente programa la próxima desde drawShootings
      }, random(SHOOTING_PAIR_DELAY[0], SHOOTING_PAIR_DELAY[1]));
    }
  }

  // La nave de specs/01 sigue en el DOM mientras cruza o espera a cruzar: comprobar cada tanto
  function waitForNave() {
    shootingTimer = null;
    if (document.querySelector('.mc-nave')) {
      shootingTimer = window.setTimeout(waitForNave, SHOOTING_NAVE_POLL);
      return;
    }
    naveGone = true;
    shootingTimer = window.setTimeout(launchShooting, random(SHOOTING_FIRST_MIN, SHOOTING_FIRST_MAX));
  }

  function scheduleShooting() {
    if (shootingTimer) window.clearTimeout(shootingTimer);
    shootingTimer = null;
    if (!naveGone) {
      waitForNave();
      return;
    }
    shootingTimer = window.setTimeout(launchShooting, random(SHOOTING_MIN, SHOOTING_MAX));
  }

  function stopAnimation() {
    if (rafId) window.cancelAnimationFrame(rafId);
    if (shootingTimer) window.clearTimeout(shootingTimer);
    if (pairTimer) window.clearTimeout(pairTimer);
    rafId = null;
    shootingTimer = null;
    pairTimer = null;
    shootings = [];
  }

  function start() {
    stopAnimation();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    placeConstellations();
    placeSaturn();
    createStars();

    if (reduceMotion.matches) {
      linesStart = -Infinity;      // si después se activa el movimiento, las líneas no repiten el fundido
      buildStaticLayer(true);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(staticLayer, 0, 0);
      return;
    }

    buildStaticLayer(false);
    rafId = window.requestAnimationFrame(frame);
    scheduleShooting();
  }

  // El canvas mide 100lvh: la barra del navegador móvil no lo redimensiona al hacer scroll
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (canvas.clientWidth !== width || canvas.clientHeight !== height) start();
    }, 200);
  });

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', start);
  }

  start();
})();
