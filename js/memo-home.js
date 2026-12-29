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

(function () {
  var root = document.documentElement;
  var sheet = document.querySelector(".memo .sheet");
  var content = document.querySelector(".memo .content");
  var media = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function releasePending() {
    root.classList.remove("typing-pending");
    if (window.memoTypingFallback) {
      window.clearTimeout(window.memoTypingFallback);
      window.memoTypingFallback = null;
    }
  }

  if (!sheet || !content) {
    releasePending();
    return;
  }

  var play = false;
  try {
    play = !(media && media.matches) && sessionStorage.getItem("memo-typewriter-played") !== "1";
    if (play) sessionStorage.setItem("memo-typewriter-played", "1");
  } catch (e) {
    play = false;
  }
  if (!play) {
    releasePending();
    return;
  }

  var items = [];
  var created = [];
  var finished = false;
  var frame = 0;
  var events = ["pointerdown", "touchstart", "wheel", "scroll", "keydown", "beforeprint"];

  function finish() {
    if (finished) return;
    finished = true;
    if (frame) window.cancelAnimationFrame(frame);
    items.forEach(function (item) { item.el.classList.remove("typing-hidden"); });
    var parents = [];
    created.forEach(function (span) {
      var parent = span.parentNode;
      if (!parent) return;
      if (parents.indexOf(parent) === -1) parents.push(parent);
      parent.replaceChild(document.createTextNode(span.textContent), span);
    });
    parents.forEach(function (parent) { parent.normalize(); });
    events.forEach(function (name) { window.removeEventListener(name, finish, true); });
    sheet.removeEventListener("focusin", finish);
    if (media && media.removeEventListener) media.removeEventListener("change", onMotion);
    releasePending();
    root.classList.remove("typing-active");
  }

  function onMotion() {
    if (media.matches) finish();
  }

  function add(el, kind) {
    var rect = el.getBoundingClientRect();
    if (!rect.width && !rect.height) {
      if (kind === "text") return;
      if (!el.getClientRects().length) return;
    }
    var vertical = !!el.closest(".margin-note");
    items.push({
      el: el,
      kind: kind,
      x: rect.left,
      y: vertical ? rect.top + 6 : rect.top + rect.height / 2,
      top: rect.top
    });
  }

  try {
    function walk(node) {
      var child = node.firstChild;
      while (child) {
        var next = child.nextSibling;
        if (child.nodeType === 3) {
          var text = child.nodeValue;
          if (text && /\S/.test(text)) {
            var frag = document.createDocumentFragment();
            Array.from(text).forEach(function (ch) {
              if (/\s/.test(ch)) {
                frag.appendChild(document.createTextNode(ch));
              } else {
                var span = document.createElement("span");
                span.className = "typing-char";
                span.textContent = ch;
                frag.appendChild(span);
                created.push(span);
              }
            });
            var inserted = Array.prototype.slice.call(frag.childNodes);
            node.replaceChild(frag, child);
            inserted.forEach(function (part) {
              if (part.nodeType === 1) chars.push(part);
            });
          }
        } else if (child.nodeType === 1) {
          var el = child;
          if (getComputedStyle(el).display === "none") {
            child = next;
            continue;
          }
          if (el === index) {
            Array.prototype.forEach.call(el.children, function (row) { add(row, "block"); });
          } else if (el.classList.contains("redaction") || el.classList.contains("hid-name") || el.namespaceURI === "http://www.w3.org/2000/svg") {
            add(el, "block");
          } else if (el.parentElement && el.parentElement.hasAttribute("data-tw-word") && el.querySelector('[aria-hidden="true"]')) {
            add(el, "text");
          } else if (el.id === "counter") {
            add(el, "block");
          } else {
            walk(el);
          }
        }
        child = next;
      }
    }

    var chars = [];
    var index = sheet.querySelector(".index");
    var notes = sheet.querySelectorAll(".margin-note svg");
    Array.prototype.forEach.call(notes, function (note) { add(note, "block"); });
    walk(content);

    // Measure wrapped characters in one batch.
    created.forEach(function (span) { add(span, "text"); });

    items.sort(function (a, b) { return a.y - b.y || a.x - b.x; });
    var lines = [];
    items.forEach(function (item) {
      var line = lines[lines.length - 1];
      if (line && Math.abs(item.y - line.y) <= 9) {
        line.items.push(item);
      } else {
        lines.push({ y: item.y, top: item.top, items: [item] });
      }
    });

    var first = [];
    var rest = [];
    lines.forEach(function (line) {
      line.items.sort(function (a, b) { return a.x - b.x; });
      var target = line.top < window.innerHeight ? first : rest;
      line.items.forEach(function (item) {
        var weight = item.kind === "block" ? 2.2 : (0.65 + Math.random() * 0.7);
        target.push({ item: item, weight: weight });
      });
      if (target.length) target[target.length - 1].afterLine = true;
    });

    function schedule(seq, start, duration) {
      var total = 0;
      seq.forEach(function (step, i) {
        step.weight += (step.afterLine && i < seq.length - 1) ? (5 + Math.random() * 4) : 0;
        total += step.weight;
      });
      var elapsed = 0;
      seq.forEach(function (step) {
        step.time = start + (total ? elapsed / total * duration : 0);
        elapsed += step.weight;
      });
    }

    schedule(first, 0, 4000);
    schedule(rest, 4000, 700);
    var steps = first.concat(rest);

    items.forEach(function (item) { item.el.classList.add("typing-hidden"); });
    root.classList.add("typing-active");
    releasePending();

    events.forEach(function (name) { window.addEventListener(name, finish, { capture: true, passive: true }); });
    sheet.addEventListener("focusin", finish);
    if (media && media.addEventListener) media.addEventListener("change", onMotion);

    var cursor = 0;
    var started = null;
    function tick(now) {
      if (finished) return;
      if (started === null) started = now;
      var elapsed = now - started;
      while (cursor < steps.length && steps[cursor].time <= elapsed) {
        steps[cursor].item.el.classList.remove("typing-hidden");
        cursor++;
      }
      if (cursor >= steps.length) {
        finish();
        return;
      }
      frame = window.requestAnimationFrame(tick);
    }
    frame = window.requestAnimationFrame(tick);
  } catch (e) {
    finish();
  }
})();
