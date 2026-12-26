/* Confeti ligero en canvas, sin dependencias externas. */
window.BirthdayConfetti = (function () {
  "use strict";

  var COLORS = ["#D95B78", "#F08A6A", "#E7B25C", "#B7A4DB", "#3E7C6B", "#FFF7EA"];
  var canvas = null;
  var ctx = null;
  var particles = [];
  var rafId = null;
  var lastTime = 0;
  var dpr = 1;

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.className = "confetti-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2000;";
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
  }

  function resize() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  function burst(options) {
    if (prefersReducedMotion()) return;
    ensureCanvas();

    var opts = options || {};
    var x = typeof opts.x === "number" ? opts.x : window.innerWidth / 2;
    var y = typeof opts.y === "number" ? opts.y : window.innerHeight * 0.35;
    var count = opts.count || 90;
    var power = opts.power || 1;
    var spread = opts.spread || 1;

    for (var i = 0; i < count; i++) {
      var angle = random(-Math.PI * 0.92, -Math.PI * 0.08);
      var speed = random(5, 14) * power;
      particles.push({
        x: x + random(-12, 12),
        y: y + random(-8, 8),
        vx: Math.cos(angle) * speed * spread,
        vy: Math.sin(angle) * speed,
        size: random(5, 11),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: random(0, Math.PI * 2),
        vr: random(-0.22, 0.22),
        shape: Math.random() > 0.35 ? "rect" : "circle",
        life: 0,
        maxLife: random(110, 190),
        sway: random(0.02, 0.06),
        swayPhase: random(0, Math.PI * 2)
      });
    }

    if (!rafId) {
      lastTime = 0;
      rafId = window.requestAnimationFrame(loop);
    }
  }

  function loop(now) {
    if (!ctx) return;
    var delta = lastTime ? Math.min((now - lastTime) / 16.6667, 2.2) : 1;
    lastTime = now;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += delta;
      p.vy += 0.22 * delta;
      p.vx *= Math.pow(0.985, delta);
      p.vy *= Math.pow(0.992, delta);
      p.x += (p.vx + Math.sin(p.life * p.sway + p.swayPhase) * 0.8) * delta;
      p.y += p.vy * delta;
      p.rotation += p.vr * delta;

      if (p.life > p.maxLife || p.y > window.innerHeight + 60) {
        particles.splice(i, 1);
        continue;
      }

      var fade = Math.min(1, (p.maxLife - p.life) / 28);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = window.requestAnimationFrame(loop);
    } else {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      rafId = null;
      lastTime = 0;
    }
  }

  return { burst: burst };
})();
