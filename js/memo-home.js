(function () {
  function rnd(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawGrain(c, seed) {
    var rect = c.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width));
    var h = Math.max(1, Math.round(rect.height));
    var scale = 0.5;
    c.width = Math.round(w * scale);
    c.height = Math.round(h * scale);
    var ctx = c.getContext("2d");
    if (!ctx) return;
    var W = c.width;
    var H = c.height;
    var r = rnd(seed);
    for (var i = 0; i < W * H; i++) {
      if (r() < 0.025) r();
    }
    for (var i = 0; i < (W * H) / 8000; i++) {
      for (var j = 0; j < 6; j++) r();
    }
    var specks = [[0.23, 0.08], [0.68, 0.17], [0.43, 0.32], [0.76, 0.47], [0.31, 0.61], [0.59, 0.75], [0.36, 0.88]];
    ctx.fillStyle = "rgba(70,68,62,0.22)";
    specks.forEach(function (p, i) {
      ctx.beginPath();
      ctx.ellipse(W * p[0], H * p[1], i % 2 === 0 ? 0.8 : 0.6, 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    for (var i = 0; i < 3; i++) {
      ctx.fillStyle = "rgba(0,0,0," + (0.015 + r() * 0.02).toFixed(2) + ")";
      var x = r() * W;
      ctx.fillRect(x, 0, 0.6 + r() * 1.4, H);
    }
    var edge = Math.max(6, Math.min(W, H) * 0.035);
    [false, true].forEach(function (right) {
      var x = right ? W : 0;
      var cx = right ? W - edge : edge;
      var top = H * (right ? 0.62 : 0.12);
      var length = H * (right ? 0.22 : 0.26);
      var cy = top + length / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(right ? W - edge : 0, top, edge, length);
      ctx.clip();
      ctx.translate(x, cy);
      ctx.scale(edge, length / 2);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, "rgba(110,108,102,0.07)");
      g.addColorStop(1, "rgba(110,108,102,0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx < x ? -1 : 0, -1, 1, 2);
      ctx.restore();
    });
    var g = ctx.createRadialGradient(0, H, 0, 0, H, edge * 2.5);
    g.addColorStop(0, "rgba(110,108,102,0.06)");
    g.addColorStop(1, "rgba(110,108,102,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, H - edge * 2.5, edge * 2.5, edge * 2.5);
  }

  var grain = document.getElementById("grain");
  if (grain) {
    var redraw = function () { drawGrain(grain, 11); };
    redraw();
    if (window.ResizeObserver) {
      new ResizeObserver(redraw).observe(grain);
    } else {
      window.addEventListener("resize", redraw);
    }
  }

  function setBracket() {
    var svg = document.querySelector(".bracket-svg");
    var path = document.querySelector(".bracket-path");
    if (!svg || !path) return;
    var h = svg.getBoundingClientRect().height || 80;
    svg.setAttribute("viewBox", "0 0 14 " + h);
    path.setAttribute("d", "M12 2 Q4 4 5 " + (h * 0.25) + " Q6 " + (h * 0.45) + " 1 " + (h * 0.5) + " Q6 " + (h * 0.55) + " 5 " + (h * 0.75) + " Q4 " + (h - 4) + " 12 " + (h - 2));
  }
  setBracket();
  window.addEventListener("resize", setBracket);

  var TYPE = "'Courier New', Courier, 'Nimbus Mono PS', monospace";
  var WORN = { e: -0.05, t: 0.04 };
  function twNumber(text) {
    var out = '<span class="tw" style="font-family:' + TYPE + ';font-size:12px;letter-spacing:0em;font-weight:400;color:#000">';
    var parts = String(text).split(" ");
    parts.forEach(function (word, wi) {
      out += '<span data-tw-word="" style="position:relative;white-space:nowrap">';
      Array.from(word).forEach(function (ch) {
        var dy = WORN[ch] || 0;
        if (dy) out += '<span style="position:relative;top:' + dy + 'em">' + ch + "</span>";
        else out += ch;
      });
      out += "</span>";
      if (wi < parts.length - 1) out += " ";
    });
    out += "</span>";
    return out;
  }

  var counter = document.getElementById("counter");
  if (counter) {
    var vals = [4182];
    function render() {
      counter.innerHTML = vals.map(function (v, i) {
        var last = i === vals.length - 1;
        return '<span class="counter-val">' + twNumber(String(v).padStart(6, "0")) +
          (last ? "" : '<span aria-hidden="true" class="counter-strike"></span>') +
          "</span>";
      }).join("");
    }
    function tick() {
      var last = vals[vals.length - 1];
      var next = Math.random() < 0.3 ? Math.max(1, last - (1 + Math.floor(Math.random() * 12))) : last + 1 + Math.floor(Math.random() * 3);
      vals = vals.concat([next]);
      if (vals.length > 4) vals = vals.slice(vals.length - 4);
      render();
      window.setTimeout(tick, 1800 + Math.random() * 2200);
    }
    window.setTimeout(tick, 2000);
  }
})();
