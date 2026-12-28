/*
 * Cielo estrellado de la home (specs/02).
 * Dibuja estrellas fijas en <canvas class="mc-cielo">, hace titilar una parte
 * y cada tanto lanza una estrella fugaz, nunca mientras la nave (specs/01) esté en pantalla.
 */
(function () {
  'use strict';

  var canvas = document.querySelector('.mc-cielo');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var DENSITY = 1 / 4000;          // estrellas por px² de ventana (≈ 230 en 1280×720)
  var TWINKLE_RATIO = 0.15;
  var SHOOTING_MIN = 12000;        // ms
  var SHOOTING_MAX = 25000;        // ms
  var SHOOTING_DURATION = 800;     // ms
  var SHOOTING_MAX_ALPHA = 0.6;
  var MAX_DPR = 2;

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

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function createStars() {
    var count = Math.round(width * height * DENSITY);
    stars = [];
    twinklers = [];
    for (var i = 0; i < count; i++) {
      var star = {
        x: Math.random() * width,
        y: Math.random() * height,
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
    ctx.drawImage(staticLayer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#e6e8f7';
    for (var i = 0; i < twinklers.length; i++) {
      var star = twinklers[i];
      var wave = 0.5 + 0.5 * Math.sin((now / star.period) * Math.PI * 2 + star.phase);
      drawStar(ctx, star, star.alpha * (0.15 + 0.85 * wave));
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
    createStars();

    if (reduceMotion.matches) {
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
