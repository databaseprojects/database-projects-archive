/* Pool Party. Tiny to-scale swimmers, walkers, and floaties on the Swimming Pools page. */
(function () {
  var btn = document.getElementById("sp-party");
  var canvas = null;
  var ctx = null;
  var running = false;
  var raf = 0;
  var lastT = 0;
  var actors = [];
  var ripples = [];
  var poolCache = [];
  var cacheKey = "";
  var wanted = false;
  var lastScrollX = 0;
  var lastScrollY = 0;
  var prevPools = {};

  var SUITS = ["#e85d4c", "#2a6fdb", "#f2c14e", "#1f8a70", "#d94f8c", "#f4f1ea", "#3d4c6b", "#ef7b45"];
  var SKIN = ["#f1c7a4", "#d9a074", "#8d5a3c", "#5c3a28", "#c68654", "#e8b894"];
  var FLOATS = ["flamingo", "duck", "donut", "lounger"];

  function page() {
    return window.SwimmingPoolsPage || null;
  }

  function setBtn(on) {
    if (!btn) return;
    btn.classList.toggle("sp-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function parsePath(d) {
    var pts = [];
    if (!d) return pts;
    var re = /[ML]\s*([-\d.]+)[,\s]+([-\d.]+)/gi;
    var m;
    while ((m = re.exec(d))) pts.push([+m[1], +m[2]]);
    return pts;
  }

  function pointInPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1];
      var xj = poly[j][0], yj = poly[j][1];
      var hit = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }

  function polyBounds(poly) {
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var i = 0; i < poly.length; i++) {
      if (poly[i][0] < minX) minX = poly[i][0];
      if (poly[i][1] < minY) minY = poly[i][1];
      if (poly[i][0] > maxX) maxX = poly[i][0];
      if (poly[i][1] > maxY) maxY = poly[i][1];
    }
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
  }

  function centroid(poly) {
    var x = 0, y = 0;
    for (var i = 0; i < poly.length; i++) {
      x += poly[i][0];
      y += poly[i][1];
    }
    var n = Math.max(1, poly.length);
    return { x: x / n, y: y / n };
  }

  function nearestEdge(poly, x, y) {
    var best = null;
    var bestD = Infinity;
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i];
      var b = poly[(i + 1) % poly.length];
      var dx = b[0] - a[0];
      var dy = b[1] - a[1];
      var len2 = dx * dx + dy * dy || 1;
      var t = ((x - a[0]) * dx + (y - a[1]) * dy) / len2;
      if (t < 0) t = 0;
      if (t > 1) t = 1;
      var px = a[0] + dx * t;
      var py = a[1] + dy * t;
      var d = (px - x) * (px - x) + (py - y) * (py - y);
      if (d < bestD) {
        bestD = d;
        best = { x: px, y: py, nx: dy, ny: -dx };
      }
    }
    if (best) {
      var nl = Math.hypot(best.nx, best.ny) || 1;
      best.nx /= nl;
      best.ny /= nl;
    }
    return best;
  }

  function randomInPoly(poly, bounds) {
    for (var n = 0; n < 28; n++) {
      var x = bounds.minX + Math.random() * (bounds.maxX - bounds.minX);
      var y = bounds.minY + Math.random() * (bounds.maxY - bounds.minY);
      if (pointInPoly(x, y, poly)) return { x: x, y: y };
    }
    return centroid(poly);
  }

  function insetPoint(poly, pt, amount) {
    var c = centroid(poly);
    var dx = c.x - pt.x;
    var dy = c.y - pt.y;
    var len = Math.hypot(dx, dy) || 1;
    var next = { x: pt.x + dx / len * amount, y: pt.y + dy / len * amount };
    if (pointInPoly(next.x, next.y, poly)) return next;
    return c;
  }

  function frameOf(tile) {
    return tile ? tile.querySelector(".sp-frame") : null;
  }

  function collectPools() {
    var api = page();
    if (!api) return [];
    var pools = api.visiblePools();
    var byId = {};
    pools.forEach(function (pool) { byId[pool.id] = pool; });
    var viewW = window.innerWidth;
    var viewH = window.innerHeight;
    var pad = 80;
    var list = [];
    pools.forEach(function (pool) {
      var tile = api.tileById(pool.id);
      if (!tile || tile.hidden) return;
      var frame = frameOf(tile);
      if (!frame) return;
      var r = frame.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      if (r.right < -pad || r.left > viewW + pad || r.bottom < -pad || r.top > viewH + pad) return;
      var local = parsePath(pool.outline_path);
      if (local.length < 3) return;
      var sx = r.width / Math.max(1, pool.img_w);
      var sy = r.height / Math.max(1, pool.img_h);
      var screen = local.map(function (pt) {
        return [r.left + pt[0] * sx, r.top + pt[1] * sy];
      });
      var pxPerM = (r.width / Math.max(1, pool.img_w)) / Math.max(1e-6, pool.m_per_px || 0.05);
      if (pxPerM * 0.55 < 0.7) return;
      list.push({
        id: pool.id,
        pool: pool,
        rect: r,
        poly: screen,
        bounds: polyBounds(screen),
        pxPerM: pxPerM,
        tile: tile
      });
    });
    return list;
  }

  function poolById(id) {
    for (var i = 0; i < poolCache.length; i++) if (poolCache[i].id === id) return poolCache[i];
    return null;
  }

  function waterAt(x, y) {
    for (var i = 0; i < poolCache.length; i++) {
      var p = poolCache[i];
      if (x < p.bounds.minX || x > p.bounds.maxX || y < p.bounds.minY || y > p.bounds.maxY) continue;
      if (pointInPoly(x, y, p.poly)) return p;
    }
    return null;
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function pick(list) {
    return list[(Math.random() * list.length) | 0];
  }

  function makePerson(kind, x, y, poolId) {
    return {
      kind: kind,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      ang: rand(0, Math.PI * 2),
      suit: pick(SUITS),
      skin: pick(SKIN),
      poolId: poolId || null,
      target: null,
      wait: rand(0.4, 2.2),
      phase: rand(0, Math.PI * 2),
      floatKind: pick(FLOATS),
      diveT: 0,
      bob: rand(0, Math.PI * 2)
    };
  }

  function spawn() {
    actors = [];
    ripples = [];
    if (!poolCache.length) return;
    var walkers = Math.min(16, Math.max(6, Math.round(poolCache.length * 0.35)));
    var i;
    for (i = 0; i < walkers; i++) {
      var spot = drySpot();
      if (!spot) continue;
      var w = makePerson("walk", spot.x, spot.y, null);
      w.ang = rand(0, Math.PI * 2);
      actors.push(w);
    }
    poolCache.forEach(function (p, idx) {
      if (idx % 2 && poolCache.length > 8) return;
      var n = p.pxPerM * Math.min(p.pool.width_m || 4, p.pool.length_m || 8) > 28 ? 2 : 1;
      for (var k = 0; k < n; k++) {
        var pt = randomInPoly(p.poly, p.bounds);
        var kind = Math.random() < 0.45 ? "float" : "swim";
        var a = makePerson(kind, pt.x, pt.y, p.id);
        actors.push(a);
      }
    });
  }

  function stageBox() {
    var api = page();
    if (api && api.stage) return api.stage.getBoundingClientRect();
    return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight, width: window.innerWidth, height: window.innerHeight };
  }

  function drySpot() {
    var box = stageBox();
    var left = Math.max(8, box.left + 8);
    var right = Math.min(window.innerWidth - 8, box.right - 8);
    var top = Math.max(8, box.top + 8);
    var bottom = Math.min(window.innerHeight - 8, box.bottom - 8);
    if (right - left < 20 || bottom - top < 20) {
      left = 12; right = window.innerWidth - 12; top = 12; bottom = window.innerHeight - 12;
    }
    for (var n = 0; n < 40; n++) {
      var x = rand(left, right);
      var y = rand(top, bottom);
      if (!waterAt(x, y)) return { x: x, y: y };
    }
    return { x: (left + right) / 2, y: (top + bottom) / 2 };
  }

  function nearbyPool(x, y) {
    var best = null;
    var bestD = Infinity;
    poolCache.forEach(function (p) {
      var c = centroid(p.poly);
      var d = (c.x - x) * (c.x - x) + (c.y - y) * (c.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    });
    return best;
  }

  function addRipple(x, y, poolId, power) {
    ripples.push({
      x: x,
      y: y,
      poolId: poolId,
      r: 0.4,
      max: 7 + power * 8,
      life: 1,
      power: power
    });
  }

  function keepInWater(actor, pool) {
    if (pointInPoly(actor.x, actor.y, pool.poly)) return;
    var edge = nearestEdge(pool.poly, actor.x, actor.y);
    if (!edge) return;
    var back = insetPoint(pool.poly, edge, Math.max(1.2, pool.pxPerM * 0.35));
    actor.x = back.x;
    actor.y = back.y;
    actor.ang += Math.PI * 0.7;
    actor.target = randomInPoly(pool.poly, pool.bounds);
  }

  function stepWalk(actor, dt) {
    actor.wait -= dt;
    if (!actor.target || actor.wait <= 0) {
      var pool = nearbyPool(actor.x, actor.y);
      if (pool && Math.random() < 0.55) {
        var edge = nearestEdge(pool.poly, actor.x, actor.y);
        actor.target = edge ? { x: edge.x, y: edge.y, dive: pool.id } : drySpot();
      } else {
        actor.target = drySpot();
      }
      actor.wait = rand(1.6, 3.8);
    }
    var tx = actor.target.x - actor.x;
    var ty = actor.target.y - actor.y;
    var dist = Math.hypot(tx, ty);
    var speed = 18 + (actor.suit.charCodeAt(1) % 7);
    if (dist < 3) {
      if (actor.target.dive) {
        var divePool = poolById(actor.target.dive);
        if (divePool) {
          actor.kind = "dive";
          actor.poolId = divePool.id;
          actor.diveT = 0;
          actor.ang = Math.atan2(ty, tx);
          addRipple(actor.x, actor.y, divePool.id, 1);
          return;
        }
      }
      actor.target = null;
      return;
    }
    actor.ang = Math.atan2(ty, tx);
    var step = Math.min(dist, speed * dt);
    var nx = actor.x + tx / dist * step;
    var ny = actor.y + ty / dist * step;
    if (waterAt(nx, ny) && !(actor.target && actor.target.dive)) {
      actor.target = drySpot();
      return;
    }
    actor.x = nx;
    actor.y = ny;
    actor.phase += dt * 10;
  }

  function stepDive(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool) {
      actor.kind = "walk";
      actor.poolId = null;
      return;
    }
    actor.diveT += dt * 2.4;
    var dest = insetPoint(pool.poly, { x: actor.x, y: actor.y }, pool.pxPerM * 0.9);
    actor.x += (dest.x - actor.x) * Math.min(1, dt * 6);
    actor.y += (dest.y - actor.y) * Math.min(1, dt * 6);
    if (actor.diveT >= 1) {
      actor.kind = Math.random() < 0.4 ? "float" : "swim";
      actor.target = randomInPoly(pool.poly, pool.bounds);
      addRipple(actor.x, actor.y, pool.id, 0.7);
    }
  }

  function stepSwim(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool) {
      actor.kind = "walk";
      actor.poolId = null;
      return;
    }
    if (!actor.target || Math.hypot(actor.target.x - actor.x, actor.target.y - actor.y) < 2) {
      actor.target = randomInPoly(pool.poly, pool.bounds);
      if (Math.random() < 0.08) {
        actor.kind = "climb";
        var edge = nearestEdge(pool.poly, actor.x, actor.y);
        actor.target = edge;
        return;
      }
    }
    var tx = actor.target.x - actor.x;
    var ty = actor.target.y - actor.y;
    var dist = Math.hypot(tx, ty) || 1;
    var speed = pool.pxPerM * 0.55;
    actor.ang = Math.atan2(ty, tx);
    actor.x += tx / dist * speed * dt;
    actor.y += ty / dist * speed * dt;
    actor.phase += dt * 8;
    keepInWater(actor, pool);
    if (Math.random() < dt * 1.4) addRipple(actor.x, actor.y, pool.id, 0.25);
  }

  function stepFloat(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool) {
      actor.kind = "walk";
      actor.poolId = null;
      return;
    }
    actor.bob += dt * 1.4;
    actor.ang += Math.sin(actor.bob) * dt * 0.25;
    if (!actor.target) actor.target = randomInPoly(pool.poly, pool.bounds);
    var tx = actor.target.x - actor.x;
    var ty = actor.target.y - actor.y;
    var dist = Math.hypot(tx, ty);
    if (dist < 1.5) actor.target = randomInPoly(pool.poly, pool.bounds);
    else {
      var speed = pool.pxPerM * 0.18;
      actor.x += tx / dist * speed * dt;
      actor.y += ty / dist * speed * dt;
    }
    actor.x += Math.sin(actor.bob * 0.7) * pool.pxPerM * 0.04 * dt * 8;
    actor.y += Math.cos(actor.bob * 0.9) * pool.pxPerM * 0.03 * dt * 8;
    keepInWater(actor, pool);
  }

  function stepClimb(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool || !actor.target) {
      actor.kind = "walk";
      actor.poolId = null;
      return;
    }
    var tx = actor.target.x - actor.x;
    var ty = actor.target.y - actor.y;
    var dist = Math.hypot(tx, ty);
    if (dist < 2) {
      var out = nearestEdge(pool.poly, actor.x, actor.y);
      if (out) {
        var c = centroid(pool.poly);
        var dx = out.x - c.x;
        var dy = out.y - c.y;
        var len = Math.hypot(dx, dy) || 1;
        actor.x = out.x + dx / len * Math.max(3, pool.pxPerM * 0.45);
        actor.y = out.y + dy / len * Math.max(3, pool.pxPerM * 0.45);
      }
      actor.kind = "walk";
      actor.poolId = null;
      actor.target = drySpot();
      addRipple(out ? out.x : actor.x, out ? out.y : actor.y, pool.id, 0.45);
      return;
    }
    actor.ang = Math.atan2(ty, tx);
    var speed = pool.pxPerM * 0.5;
    actor.x += tx / dist * speed * dt;
    actor.y += ty / dist * speed * dt;
    actor.phase += dt * 8;
  }

  function step(dt) {
    var i;
    for (i = 0; i < actors.length; i++) {
      var a = actors[i];
      if (a.kind === "walk") stepWalk(a, dt);
      else if (a.kind === "dive") stepDive(a, dt);
      else if (a.kind === "swim") stepSwim(a, dt);
      else if (a.kind === "float") stepFloat(a, dt);
      else if (a.kind === "climb") stepClimb(a, dt);
    }
    for (i = ripples.length - 1; i >= 0; i--) {
      var r = ripples[i];
      r.life -= dt * 0.85;
      r.r += dt * (10 + r.power * 16);
      if (r.life <= 0) ripples.splice(i, 1);
    }
  }

  function drawPerson(actor, pxPerM) {
    var across = Math.max(0.7, 0.55 * pxPerM);
    var swim = actor.kind === "swim" || actor.kind === "dive" || actor.kind === "climb";
    var along = swim ? Math.max(1.0, 1.7 * pxPerM) : Math.max(0.8, 0.42 * pxPerM);
    ctx.save();
    ctx.translate(actor.x, actor.y);
    ctx.rotate(actor.ang);
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.beginPath();
    ctx.ellipse(0.4, 0.5, along * 0.48, across * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = actor.suit;
    ctx.beginPath();
    ctx.ellipse(0, 0, along * 0.42, across * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    var arm = Math.sin(actor.phase) * across * 0.35;
    ctx.strokeStyle = actor.skin;
    ctx.lineWidth = Math.max(0.6, across * 0.16);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-along * 0.05, -across * 0.28);
    ctx.lineTo(-along * 0.12, -across * 0.55 - arm);
    ctx.moveTo(-along * 0.05, across * 0.28);
    ctx.lineTo(-along * 0.12, across * 0.55 + arm);
    ctx.stroke();
    ctx.fillStyle = actor.skin;
    ctx.beginPath();
    ctx.arc(along * 0.38, 0, across * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFloatie(actor, pxPerM) {
    var size = Math.max(1.1, (actor.floatKind === "lounger" ? 1.7 : 1.25) * pxPerM);
    ctx.save();
    ctx.translate(actor.x, actor.y + Math.sin(actor.bob) * pxPerM * 0.04);
    ctx.rotate(actor.ang);
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.beginPath();
    ctx.ellipse(0.5, 0.6, size * 0.52, size * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    if (actor.floatKind === "flamingo") {
      ctx.fillStyle = "#f4a0c0";
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.5, size * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f4a0c0";
      ctx.lineWidth = Math.max(0.7, size * 0.08);
      ctx.beginPath();
      ctx.moveTo(size * 0.28, 0);
      ctx.quadraticCurveTo(size * 0.55, -size * 0.28, size * 0.42, -size * 0.42);
      ctx.stroke();
      ctx.fillStyle = "#222";
      ctx.beginPath();
      ctx.arc(size * 0.44, -size * 0.44, Math.max(0.5, size * 0.05), 0, Math.PI * 2);
      ctx.fill();
    } else if (actor.floatKind === "duck") {
      ctx.fillStyle = "#f2d24b";
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.48, size * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f0a202";
      ctx.beginPath();
      ctx.ellipse(size * 0.42, 0, size * 0.12, size * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (actor.floatKind === "donut") {
      ctx.strokeStyle = actor.suit;
      ctx.lineWidth = Math.max(1, size * 0.18);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(0.5, size * 0.05);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.32, 0.2, 1.1);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#7ec8e3";
      ctx.fillRect(-size * 0.5, -size * 0.22, size, size * 0.44);
      ctx.fillStyle = "#fff";
      for (var s = -2; s <= 2; s++) ctx.fillRect(-size * 0.5, s * size * 0.08, size, size * 0.03);
    }
    ctx.restore();
    drawPerson({
      kind: "float",
      x: actor.x,
      y: actor.y,
      ang: actor.ang,
      suit: actor.suit,
      skin: actor.skin,
      phase: actor.phase
    }, pxPerM * 0.92);
  }

  function draw() {
    if (!ctx || !canvas) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var i;
    for (i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      var pool = poolById(rp.poolId);
      var scale = pool ? pool.pxPerM : 6;
      ctx.save();
      if (pool) {
        ctx.beginPath();
        ctx.moveTo(pool.poly[0][0], pool.poly[0][1]);
        for (var p = 1; p < pool.poly.length; p++) ctx.lineTo(pool.poly[p][0], pool.poly[p][1]);
        ctx.closePath();
        ctx.clip();
      }
      ctx.strokeStyle = "rgba(255,255,255," + (0.75 * rp.life).toFixed(3) + ")";
      ctx.lineWidth = Math.max(0.6, scale * 0.06);
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r * scale * 0.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r * scale * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.power > 0.6) {
        ctx.fillStyle = "rgba(255,255,255," + (0.8 * rp.life).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, Math.max(0.8, scale * 0.12 * rp.life), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (i = 0; i < actors.length; i++) {
      var a = actors[i];
      var pxPerM = 6;
      if (a.poolId) {
        var ap = poolById(a.poolId);
        if (ap) pxPerM = ap.pxPerM;
      } else if (poolCache.length) {
        pxPerM = poolCache[0].pxPerM;
        var near = nearbyPool(a.x, a.y);
        if (near) pxPerM = near.pxPerM;
      }
      if (a.kind === "float") drawFloatie(a, pxPerM);
      else drawPerson(a, pxPerM);
    }
  }

  function resizeCanvas() {
    if (!canvas) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = window.innerWidth;
    var h = window.innerHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
  }

  function refreshCache(forceSpawn) {
    var next = collectPools();
    var nextById = {};
    next.forEach(function (p) { nextById[p.id] = p; });
    if (!forceSpawn && actors.length) {
      actors.forEach(function (a) {
        if (!a.poolId) return;
        var oldP = prevPools[a.poolId];
        var newP = nextById[a.poolId];
        if (!newP) {
          a.kind = "walk";
          a.poolId = null;
          a.target = null;
          return;
        }
        if (oldP && oldP.rect.width > 0 && oldP.rect.height > 0) {
          var u = (a.x - oldP.rect.left) / oldP.rect.width;
          var v = (a.y - oldP.rect.top) / oldP.rect.height;
          a.x = newP.rect.left + u * newP.rect.width;
          a.y = newP.rect.top + v * newP.rect.height;
          if (a.target && a.kind !== "walk") {
            var tu = (a.target.x - oldP.rect.left) / oldP.rect.width;
            var tv = (a.target.y - oldP.rect.top) / oldP.rect.height;
            a.target = {
              x: newP.rect.left + tu * newP.rect.width,
              y: newP.rect.top + tv * newP.rect.height
            };
          }
        }
        if (!pointInPoly(a.x, a.y, newP.poly)) {
          var pt = randomInPoly(newP.poly, newP.bounds);
          a.x = pt.x;
          a.y = pt.y;
        }
      });
    }
    poolCache = next;
    prevPools = nextById;
    var key = poolCache.map(function (p) {
      return p.id + ":" + p.rect.left.toFixed(1) + ":" + p.rect.top.toFixed(1) + ":" + p.rect.width.toFixed(1);
    }).join("|");
    if (forceSpawn || (!actors.length && poolCache.length)) spawn();
    cacheKey = key;
  }

  function tick(t) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    refreshCache(false);
    if (!poolCache.length) {
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    step(dt);
    draw();
  }

  function start() {
    if (running) return;
    var api = page();
    if (!api || api.look() !== "colour") return;
    canvas = document.createElement("canvas");
    canvas.className = "sp-party";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resizeCanvas();
    running = true;
    lastT = 0;
    lastScrollX = window.scrollX;
    lastScrollY = window.scrollY;
    refreshCache(true);
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastT = 0;
    actors = [];
    ripples = [];
    poolCache = [];
    prevPools = {};
    cacheKey = "";
    window.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", onScroll);
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = null;
    ctx = null;
  }

  function onResize() {
    resizeCanvas();
    refreshCache(false);
  }

  function onScroll() {
    var dx = window.scrollX - lastScrollX;
    var dy = window.scrollY - lastScrollY;
    lastScrollX = window.scrollX;
    lastScrollY = window.scrollY;
    actors.forEach(function (a) {
      a.x -= dx;
      a.y -= dy;
    });
    ripples.forEach(function (r) {
      r.x -= dx;
      r.y -= dy;
    });
    refreshCache(false);
  }

  function syncWanted() {
    var api = page();
    var colour = api && api.look() === "colour";
    if (wanted && colour) {
      setBtn(true);
      start();
    } else {
      setBtn(false);
      stop();
    }
  }

  function toggle() {
    var api = page();
    if (!wanted) {
      wanted = true;
      if (api && api.look() !== "colour") api.setLook("colour");
      syncWanted();
    } else {
      wanted = false;
      syncWanted();
    }
  }

  if (btn) btn.addEventListener("click", toggle);

  document.addEventListener("sp:update", function () {
    var api = page();
    if (wanted && api && api.look() !== "colour") {
      wanted = false;
    }
    syncWanted();
    if (running) refreshCache(false);
  });

  window.PoolParty = {
    onLook: function (look) {
      if (look !== "colour" && wanted) wanted = false;
      syncWanted();
    },
    active: function () { return running; }
  };

  setBtn(false);
})();
