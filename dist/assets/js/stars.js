/*
 * Cielo estrellado de la home (specs/02).
 * Dibuja estrellas fijas en <canvas class="mc-cielo">, hace titilar una parte
 * y cada tanto lanza una estrella fugaz, nunca mientras la nave (specs/01) esté en pantalla.
 * Suma cuatro constelaciones chicas en las esquinas (specs/03).
 */
(function () {
  'use strict';

  var canvas = document.querySelector('.mc-cielo');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var DENSITY = 1 / 4000;          // estrellas por px² de ventana (≈ 230 en 1280×720)
  var TWINKLE_RATIO = 0.15;
  var SHOOTING_MIN = 8000;         // ms (specs/03: antes 12000)
  var SHOOTING_MAX = 15000;        // ms (specs/03: antes 25000)
  var SHOOTING_DURATION = 800;     // ms
  var SHOOTING_MAX_ALPHA = 0.6;
  var MAX_DPR = 2;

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
  var shooting = null;
  var rafId = null;
  var shootingTimer = null;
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
    }
  }

  function drawShooting(now) {
    var progress = (now - shooting.start) / SHOOTING_DURATION;
    if (progress >= 1) {
      shooting = null;
      scheduleShooting();
      return;
    }
    var cos = Math.cos(shooting.angle);
    var sin = Math.sin(shooting.angle);
    var headX = shooting.x0 + cos * shooting.travel * progress;
    var headY = shooting.y0 + sin * shooting.travel * progress;
    var tailX = headX - cos * shooting.length;
    var tailY = headY - sin * shooting.length;
    var alpha = SHOOTING_MAX_ALPHA * Math.sin(Math.PI * progress);

    var gradient = ctx.createLinearGradient(tailX, tailY, headX, headY);
    gradient.addColorStop(0, 'rgba(230, 232, 247, 0)');
    gradient.addColorStop(1, 'rgba(230, 232, 247, ' + alpha.toFixed(3) + ')');
    ctx.globalAlpha = 1;
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(headX, headY);
    ctx.stroke();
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

    if (shooting) drawShooting(now);
    rafId = window.requestAnimationFrame(frame);
  }

  function launchShooting() {
    shootingTimer = null;
    // La nave de specs/01 sigue en el DOM mientras cruza o espera a cruzar: probar más tarde
    if (reduceMotion.matches || document.hidden || document.querySelector('.mc-nave')) {
      scheduleShooting();
      return;
    }
    shooting = {
      x0: random(0.05, 0.6) * width,
      y0: random(0, 1 / 3) * height,
      angle: random(20, 35) * Math.PI / 180,   // bajo la horizontal, hacia la derecha
      length: random(110, 180),
      travel: random(260, 420),
      start: window.performance.now()
    };
  }

  function scheduleShooting() {
    if (shootingTimer) window.clearTimeout(shootingTimer);
    shootingTimer = window.setTimeout(launchShooting, random(SHOOTING_MIN, SHOOTING_MAX));
  }

  function stopAnimation() {
    if (rafId) window.cancelAnimationFrame(rafId);
    if (shootingTimer) window.clearTimeout(shootingTimer);
    rafId = null;
    shootingTimer = null;
    shooting = null;
  }

  function start() {
    stopAnimation();
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    placeConstellations();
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
