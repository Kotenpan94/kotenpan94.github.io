// Portfolio scripts: pixel starfield, placeholder thumbnails, project filter.
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Small seeded random generator so each placeholder looks the same on every load.
  function rng(seed) {
    var s = 0;
    for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  // ---------- Hero starfield (drawn at low resolution, scaled up = chunky pixels) ----------
  var field = document.querySelector(".starfield");
  if (field) {
    var ctx = field.getContext("2d");
    var PX = 4; // one "pixel" = 4 screen pixels
    var stars = [];

    var setup = function () {
      var w = Math.ceil(field.offsetWidth / PX);
      var h = Math.ceil(field.offsetHeight / PX);
      field.width = w;
      field.height = h;
      var r = rng("gabe-stars");
      stars = [];
      var n = Math.round((w * h) / 90);
      for (var i = 0; i < n; i++) {
        stars.push({ x: Math.floor(r() * w), y: Math.floor(r() * h), p: r() * 6.28, big: r() > 0.93 });
      }
    };

    var draw = function (t) {
      ctx.clearRect(0, 0, field.width, field.height);
      ctx.fillStyle = cssVar("--star") || "#e9e2ff";
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        // Fade stars toward the left so the text stays readable.
        var fade = Math.min(1, (s.x / field.width) * 1.6);
        var tw = reduceMotion ? 0.7 : 0.45 + 0.55 * Math.abs(Math.sin(t / 1400 + s.p));
        ctx.globalAlpha = fade * tw * 0.8;
        ctx.fillRect(s.x, s.y, 1, 1);
        if (s.big) {
          ctx.globalAlpha = fade * tw * 0.35;
          ctx.fillRect(s.x - 1, s.y, 1, 1);
          ctx.fillRect(s.x + 1, s.y, 1, 1);
          ctx.fillRect(s.x, s.y - 1, 1, 1);
          ctx.fillRect(s.x, s.y + 1, 1, 1);
        }
      }
      ctx.globalAlpha = 1;
    };

    var last = 0;
    var loop = function (t) {
      if (t - last > 120) { draw(t); last = t; }
      requestAnimationFrame(loop);
    };

    setup();
    draw(0);
    if (!reduceMotion) requestAnimationFrame(loop);
    window.addEventListener("resize", function () { setup(); draw(performance.now()); });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { draw(performance.now()); });
  }

  // ---------- Placeholder art: a little pixel landscape per project ----------
  // Delete a .thumb's <canvas> and add <img src="media/..." alt="..."> to use a real screenshot.
  function paintScene(canvas) {
    var W = 64, H = 40;
    canvas.width = W;
    canvas.height = H;
    var c = canvas.getContext("2d");
    var r = rng(canvas.dataset.seed || "x");
    var hue = Number(canvas.dataset.hue || 260);

    // Sky in four stepped bands
    for (var b = 0; b < 4; b++) {
      c.fillStyle = "hsl(" + (hue + b * 6) + " 45% " + (12 + b * 7) + "%)";
      c.fillRect(0, Math.floor((H * b) / 4), W, Math.ceil(H / 4));
    }
    // Stars
    c.fillStyle = "hsl(" + hue + " 80% 92%)";
    for (var i = 0; i < 26; i++) c.fillRect(Math.floor(r() * W), Math.floor(r() * H * 0.55), 1, 1);
    // Moon
    var mx = 8 + Math.floor(r() * 46), my = 5 + Math.floor(r() * 6);
    c.fillStyle = "hsl(" + (hue + 40) + " 70% 85%)";
    c.fillRect(mx, my, 4, 4);
    c.fillRect(mx - 1, my + 1, 6, 2);
    // Two layers of blocky skyline / hills
    var layers = [[hue - 10, 30, 22, 9], [hue - 20, 18, 30, 5]];
    for (var L = 0; L < layers.length; L++) {
      var lay = layers[L];
      c.fillStyle = "hsl(" + lay[0] + " 35% " + lay[1] + "%)";
      var x = 0;
      while (x < W) {
        var w = 3 + Math.floor(r() * 7);
        var h = Math.floor(H - lay[2] + r() * lay[3]);
        c.fillRect(x, h, w, H - h);
        if (L === 1 && r() > 0.5) {
          c.fillStyle = "hsl(" + (hue + 50) + " 90% 75%)";
          c.fillRect(x + 1, h + 2, 1, 1);
          c.fillStyle = "hsl(" + lay[0] + " 35% " + lay[1] + "%)";
        }
        x += w;
      }
    }
  }
  document.querySelectorAll("canvas.scene").forEach(paintScene);

  // ---------- Project filter ----------
  var buttons = document.querySelectorAll(".filter");
  var cards = document.querySelectorAll(".card");
  var status = document.querySelector("#filter-status");

  buttons.forEach(function (btn) {
    var f = btn.dataset.filter;
    var n = f === "all" ? cards.length : document.querySelectorAll('.card[data-cat~="' + f + '"]').length;
    var count = btn.querySelector(".count");
    if (count) count.textContent = n;

    btn.addEventListener("click", function () {
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      var shown = 0;
      cards.forEach(function (card) {
        var match = f === "all" || (" " + card.dataset.cat + " ").indexOf(" " + f + " ") > -1;
        card.hidden = !match;
        if (match) shown++;
      });
      if (status) status.textContent = "Showing " + shown + " project" + (shown === 1 ? "" : "s");
    });
  });

  // ---------- Footer year ----------
  var year = document.querySelector("#year");
  if (year) year.textContent = new Date().getFullYear();
})();
