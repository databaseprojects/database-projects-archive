/* Pool Party. To-scale walkers and colourful round floaties on the Swimming Pools page.
   Rings stay inside the water by a clearance of their outer radius plus a small buffer.
   Scroll coordinates stay locked to the page. */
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
  var poolByKey = {};
  var prevFrames = {};
  var occupied = {};
  var interiorCache = {};
  var wanted = false;
  var canvasWin = { top: 0, left: 0, w: 0, h: 0 };
  var layoutStamp = "";
  var geomMemo = {};
  var nextActorId = 1;

  var SUITS = ["#e85d4c", "#2a6fdb", "#f2c14e", "#1f8a70", "#d94f8c", "#f4f1ea", "#3d4c6b", "#ef7b45"];
  var SKIN = ["#f1c7a4", "#d9a074", "#8d5a3c", "#5c3a28", "#c68654", "#e8b894"];
  var RINGS = [
    { name: "coral", kind: "solid", colours: ["#ff6f91"] },
    { name: "sunny", kind: "solid", colours: ["#ffe14a"] },
    { name: "tangerine", kind: "solid", colours: ["#ff8c32"] },
    { name: "mint", kind: "solid", colours: ["#6dce9a"] },
    { name: "lime", kind: "solid", colours: ["#b6e04a"] },
    { name: "lavender", kind: "solid", colours: ["#c9b0f2"] },
    { name: "red-white", kind: "stripe", colours: ["#e53935", "#ffffff"] },
    { name: "pastel-stripe", kind: "stripe", colours: ["#f7b6d2", "#fff4f8"] },
    { name: "citrus-stripe", kind: "stripe", colours: ["#ffb703", "#fff6d8"] }
  ];

  var BODY_M = 1.72;
  var HEAD_M = 0.19;
  var SHOULDER_M = 0.435;
  var ARM_W_M = 0.085;
  var OUTER_R_M = 0.62;
  var INNER_R_M = 0.33;
  var CANVAS_MAX_CSS = 3600;

  function page() {
    return window.SwimmingPoolsPage || null;
  }

  function setBtn(on) {
    if (!btn) return;
    btn.classList.toggle("sp-icon-on", on);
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

  function edgeInfo(poly, x, y) {
    var edge = nearestEdge(poly, x, y);
    if (!edge) return null;
    var dist = Math.hypot(edge.x - x, edge.y - y);
    var nx = edge.nx;
    var ny = edge.ny;
    var eps = 0.6;
    var posIn = pointInPoly(edge.x + nx * eps, edge.y + ny * eps, poly);
    var negIn = pointInPoly(edge.x - nx * eps, edge.y - ny * eps, poly);
    if (!posIn && negIn) {
      nx = -nx;
      ny = -ny;
    } else if (posIn === negIn) {
      var c = centroid(poly);
      var toward = (c.x - edge.x) * nx + (c.y - edge.y) * ny;
      if (toward < 0) {
        nx = -nx;
        ny = -ny;
      }
    }
    return {
      x: edge.x,
      y: edge.y,
      nx: nx,
      ny: ny,
      dist: dist,
      inside: pointInPoly(x, y, poly)
    };
  }

  function poolInterior(pool) {
    var key = pool.id + ":" + pool.rect.width.toFixed(2) + "x" + pool.rect.height.toFixed(2);
    if (interiorCache[key]) return interiorCache[key];
    var poly = pool.framePoly;
    var b = pool.frameBounds;
    var best = null;
    var bestD = -1;
    var cols = 16;
    var rows = 16;
    var ix, iy, x, y, info;
    for (iy = 0; iy <= rows; iy++) {
      for (ix = 0; ix <= cols; ix++) {
        x = b.minX + (b.maxX - b.minX) * (ix / cols);
        y = b.minY + (b.maxY - b.minY) * (iy / rows);
        if (!pointInPoly(x, y, poly)) continue;
        info = edgeInfo(poly, x, y);
        if (info && info.dist > bestD) {
          bestD = info.dist;
          best = { x: x, y: y };
        }
      }
    }
    if (!best) {
      var c = centroid(poly);
      best = pointInPoly(c.x, c.y, poly) ? c : { x: poly[0][0], y: poly[0][1] };
      info = edgeInfo(poly, best.x, best.y);
      bestD = info ? info.dist : 0;
    }
    var step = Math.max(b.maxX - b.minX, b.maxY - b.minY) / 28;
    var n;
    for (n = 0; n < 10; n++) {
      var moved = false;
      var dirs = [[step, 0], [-step, 0], [0, step], [0, -step], [step, step], [step, -step], [-step, step], [-step, -step]];
      for (var d = 0; d < dirs.length; d++) {
        x = best.x + dirs[d][0];
        y = best.y + dirs[d][1];
        if (!pointInPoly(x, y, poly)) continue;
        info = edgeInfo(poly, x, y);
        if (info && info.dist > bestD) {
          bestD = info.dist;
          best = { x: x, y: y };
          moved = true;
        }
      }
      if (!moved) step *= 0.55;
    }
    var result = { pole: best, maxDist: Math.max(0, bestD) };
    interiorCache[key] = result;
    return result;
  }

  function fitRing(actor, pool, field) {
    field = field || poolInterior(pool);
    var want = pool.pxPerM * OUTER_R_M;
    var buffer = Math.max(1.15, pool.pxPerM * 0.06);
    var radius = want;
    if (field.maxDist < want + buffer) {
      radius = field.maxDist - buffer;
      if (radius < pool.pxPerM * 0.2) radius = Math.max(0.6, field.maxDist * 0.72);
    }
    if (radius > field.maxDist * 0.92) radius = field.maxDist * 0.92;
    if (!(radius > 0.4)) radius = Math.max(0.4, field.maxDist * 0.5);
    actor.radiusPx = radius;
    var clearance = radius + buffer;
    if (clearance > field.maxDist) clearance = field.maxDist;
    actor.clearance = Math.max(0, clearance);
    actor.narrow = (field.maxDist - actor.clearance) < Math.max(1.5, pool.pxPerM * 0.2);
    return field;
  }

  function frameOf(tile) {
    return tile ? tile.querySelector(".sp-frame") : null;
  }

  function stageEl() {
    var api = page();
    return api && api.stage ? api.stage : document.getElementById("sp-stage");
  }

  function stageRect() {
    var stage = stageEl();
    if (stage) return stage.getBoundingClientRect();
    return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight, width: window.innerWidth, height: window.innerHeight };
  }

  function viewBox() {
    var vv = window.visualViewport;
    if (vv && vv.height > 0 && vv.width > 0) {
      var left = vv.offsetLeft || 0;
      var top = vv.offsetTop || 0;
      return {
        left: left,
        top: top,
        right: left + vv.width,
        bottom: top + vv.height,
        width: vv.width,
        height: vv.height
      };
    }
    return {
      left: 0,
      top: 0,
      right: window.innerWidth,
      bottom: window.innerHeight,
      width: window.innerWidth,
      height: window.innerHeight
    };
  }

  function rectSane(r) {
    return !!(r && isFinite(r.left) && isFinite(r.top) && isFinite(r.width) && isFinite(r.height) && r.width >= 2 && r.height >= 2);
  }

  function stageOffsetOf(frame, stage) {
    var x = 0;
    var y = 0;
    var n = frame;
    var guard = 0;
    while (n && n !== stage && guard < 16) {
      x += n.offsetLeft || 0;
      y += n.offsetTop || 0;
      n = n.offsetParent;
      guard++;
    }
    if (n !== stage) return null;
    return { x: x, y: y };
  }

  function syntheticRect(sr, stageLeft, stageTop, w, h) {
    return {
      left: sr.left + stageLeft,
      top: sr.top + stageTop,
      right: sr.left + stageLeft + w,
      bottom: sr.top + stageTop + h,
      width: w,
      height: h
    };
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function pick(list) {
    return list[(Math.random() * list.length) | 0];
  }

  function measurePool(pool, api, sr, stage, allowTiny) {
    var tile = api.tileById(pool.id);
    if (!tile || tile.hidden) return null;
    var frame = frameOf(tile);
    if (!frame) return null;
    var local = parsePath(pool.outline_path);
    if (local.length < 3) return null;

    var r = frame.getBoundingClientRect();
    var prev = geomMemo[pool.id];
    var gridView = !api.view || api.view() !== "map";
    var off = gridView && stage ? stageOffsetOf(frame, stage) : null;
    var w;
    var h;
    var stageLeft;
    var stageTop;
    var rect;
    var sane = rectSane(r);
    var rectStageLeft = sane ? r.left - sr.left : 0;
    var rectStageTop = sane ? r.top - sr.top : 0;
    var rectAgrees = sane && off && Math.abs(off.x - rectStageLeft) <= 2 && Math.abs(off.y - rectStageTop) <= 2;
    var pinnedToViewport = sane && Math.abs(r.left) < 1 && Math.abs(r.top) < 1 && (Math.abs(sr.left) > 2 || Math.abs(sr.top) > 2);

    if (rectAgrees) {
      w = r.width;
      h = r.height;
      stageLeft = rectStageLeft;
      stageTop = rectStageTop;
      rect = r;
    } else if (off && frame.offsetWidth >= 2 && frame.offsetHeight >= 2 && (pinnedToViewport || !sane || (off && sane && (Math.abs(off.x - rectStageLeft) > 2 || Math.abs(off.y - rectStageTop) > 2)))) {
      w = frame.offsetWidth;
      h = frame.offsetHeight;
      stageLeft = off.x;
      stageTop = off.y;
      rect = syntheticRect(sr, stageLeft, stageTop, w, h);
    } else if (sane && !pinnedToViewport) {
      w = r.width;
      h = r.height;
      stageLeft = rectStageLeft;
      stageTop = rectStageTop;
      rect = r;
    } else if (prev) {
      w = prev.w;
      h = prev.h;
      stageLeft = prev.stageLeft;
      stageTop = prev.stageTop;
      rect = syntheticRect(sr, stageLeft, stageTop, w, h);
    } else {
      return null;
    }

    var sx = w / Math.max(1, pool.img_w);
    var sy = h / Math.max(1, pool.img_h);
    var framePoly = local.map(function (pt) {
      return [pt[0] * sx, pt[1] * sy];
    });
    var screen = framePoly.map(function (pt) {
      return [rect.left + pt[0], rect.top + pt[1]];
    });
    var stagePoly = framePoly.map(function (pt) {
      return [stageLeft + pt[0], stageTop + pt[1]];
    });
    var pxPerM = (w / Math.max(1, pool.img_w)) / Math.max(1e-6, pool.m_per_px || 0.05);
    if (!allowTiny && w >= 10 && h >= 10 && pxPerM * 0.55 < 0.7) return null;
    if (!allowTiny && (!(w >= 2) || !(h >= 2))) return null;
    var rec = {
      id: pool.id,
      pool: pool,
      rect: rect,
      frame: frame,
      poly: screen,
      framePoly: framePoly,
      stagePoly: stagePoly,
      bounds: polyBounds(screen),
      frameBounds: polyBounds(framePoly),
      stageBounds: polyBounds(stagePoly),
      pxPerM: pxPerM,
      tile: tile,
      stageLeft: stageLeft,
      stageTop: stageTop
    };
    geomMemo[pool.id] = { w: w, h: h, stageLeft: stageLeft, stageTop: stageTop };
    return rec;
  }

  function collectPools() {
    var api = page();
    if (!api) return [];
    var pools = api.visiblePools();
    var byId = {};
    pools.forEach(function (pool) { byId[pool.id] = pool; });
    var stage = stageEl();
    var sr = stageRect();
    var view = viewBox();
    var pad = Math.max(view.height, 480);
    var list = [];
    var seen = {};
    pools.forEach(function (pool) {
      var rec = measurePool(pool, api, sr, stage, false);
      if (!rec) return;
      var r = rec.rect;
      if (r.right < view.left - pad || r.left > view.right + pad || r.bottom < view.top - pad || r.top > view.bottom + pad) return;
      list.push(rec);
      seen[pool.id] = true;
    });
    actors.forEach(function (a) {
      if (!a.poolId || seen[a.poolId]) return;
      var pool = byId[a.poolId];
      if (!pool) return;
      var rec = measurePool(pool, api, sr, stage, true);
      if (!rec) return;
      list.push(rec);
      seen[a.poolId] = true;
    });
    return list;
  }

  function poolById(id) {
    return poolByKey[id] || null;
  }

  function waterAtStage(x, y) {
    for (var i = 0; i < poolCache.length; i++) {
      var p = poolCache[i];
      if (x < p.stageBounds.minX || x > p.stageBounds.maxX || y < p.stageBounds.minY || y > p.stageBounds.maxY) continue;
      if (pointInPoly(x, y, p.stagePoly)) return p;
    }
    return null;
  }

  function nearbyPoolStage(x, y) {
    var best = null;
    var bestD = Infinity;
    poolCache.forEach(function (p) {
      var c = centroid(p.stagePoly);
      var d = (c.x - x) * (c.x - x) + (c.y - y) * (c.y - y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    });
    return best;
  }

  function peopleInPool(id) {
    var n = 0;
    for (var i = 0; i < actors.length; i++) {
      if (actors[i].poolId === id && actors[i].kind !== "walk") n++;
    }
    return n;
  }

  function walkerCount() {
    var n = 0;
    for (var i = 0; i < actors.length; i++) if (actors[i].kind === "walk") n++;
    return n;
  }

  function makePerson(kind, poolId) {
    return {
      id: nextActorId++,
      kind: kind,
      space: poolId ? "pool" : "stage",
      lx: 0,
      ly: 0,
      gx: 0,
      gy: 0,
      vx: 0,
      vy: 0,
      ang: rand(0, Math.PI * 2),
      suit: pick(SUITS),
      skin: pick(SKIN),
      poolId: poolId || null,
      target: null,
      wait: rand(0.6, 2.4),
      phase: rand(0, Math.PI * 2),
      ring: pick(RINGS),
      motion: Math.random() < 0.46 ? "orbit" : "figure",
      omega: rand(0.16, 0.32),
      spin: rand(0.1, 0.28) * (Math.random() < 0.5 ? -1 : 1),
      enterT: 0,
      bob: rand(0, Math.PI * 2),
      driftT: rand(0, Math.PI * 2),
      floatAge: 0,
      walkMps: rand(0.9, 1.2),
      floatMps: rand(0.03, 0.055),
      heightM: rand(1.7, 1.75),
      radiusPx: 0,
      clearance: 0,
      narrow: false
    };
  }

  function randomSafe(pool, clearance) {
    var b = pool.frameBounds;
    var poly = pool.framePoly;
    for (var n = 0; n < 28; n++) {
      var x = b.minX + Math.random() * (b.maxX - b.minX);
      var y = b.minY + Math.random() * (b.maxY - b.minY);
      if (!pointInPoly(x, y, poly)) continue;
      var info = edgeInfo(poly, x, y);
      if (info && info.inside && info.dist >= clearance) return { x: x, y: y };
    }
    return null;
  }

  function placeInPool(actor, pool) {
    var field = fitRing(actor, pool);
    var pt = field.pole;
    if (!actor.narrow) {
      var safe = randomSafe(pool, actor.clearance);
      if (safe) pt = safe;
    }
    actor.space = "pool";
    actor.poolId = pool.id;
    actor.lx = pt.x;
    actor.ly = pt.y;
    actor.vx = 0;
    actor.vy = 0;
    actor.target = null;
    actor.driftT = rand(0, Math.PI * 2);
    actor.floatAge = 0;
  }

  function visibleStageBox() {
    var sr = stageRect();
    var stage = stageEl();
    var view = viewBox();
    var h = stage ? stage.offsetHeight : sr.height;
    var w = stage ? stage.clientWidth : sr.width;
    var top = clamp(view.top - sr.top, 0, h);
    var bottom = clamp(view.bottom - sr.top, 0, h);
    var left = clamp(view.left - sr.left, 0, w);
    var right = clamp(view.right - sr.left, 0, w);
    if (bottom - top < 24) {
      top = 8;
      bottom = Math.max(32, h - 8);
    }
    if (right - left < 24) {
      left = 8;
      right = Math.max(32, w - 8);
    }
    return { left: left + 8, right: right - 8, top: top + 8, bottom: bottom - 8, width: w, height: h };
  }

  function drySpot() {
    var box = visibleStageBox();
    for (var n = 0; n < 48; n++) {
      var x = rand(box.left, box.right);
      var y = rand(box.top, box.bottom);
      if (!waterAtStage(x, y)) return { x: x, y: y };
    }
    return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  }

  function walkerGoal() {
    var box = visibleStageBox();
    var w = Math.max(0, box.right - box.left);
    var h = Math.max(0, box.bottom - box.top);
    var n = Math.round((w * h) / 42000);
    if (n < 10) n = 10;
    if (n > 20) n = 20;
    return n;
  }

  function spawnWalkers() {
    var need = walkerGoal();
    var guard = 0;
    while (walkerCount() < need && guard < 28) {
      guard++;
      var spot = drySpot();
      if (!spot) break;
      var w = makePerson("walk", null);
      w.gx = spot.x;
      w.gy = spot.y;
      w.ang = rand(0, Math.PI * 2);
      actors.push(w);
    }
  }

  function occupyPool(pool) {
    if (occupied[pool.id] != null) return;
    var n = 0;
    var roll = Math.random();
    if (roll < 0.08) n = 2;
    else if (roll < 0.36) n = 1;
    occupied[pool.id] = n;
    for (var k = 0; k < n; k++) {
      var a = makePerson("float", pool.id);
      placeInPool(a, pool);
      actors.push(a);
    }
  }

  function spawn() {
    actors = [];
    ripples = [];
    occupied = {};
    if (!poolCache.length) return;
    poolCache.forEach(occupyPool);
    var view = viewBox();
    var onScreen = poolCache.filter(function (p) {
      return p.rect.bottom > view.top && p.rect.top < view.bottom && p.rect.right > view.left && p.rect.left < view.right;
    });
    var have = 0;
    onScreen.forEach(function (p) { if (occupied[p.id]) have++; });
    var want = Math.min(6, onScreen.length);
    var guard = 0;
    while (have < want && guard < 16) {
      guard++;
      var open = onScreen.filter(function (p) { return !occupied[p.id]; });
      if (!open.length) break;
      var pickPool = open[(Math.random() * open.length) | 0];
      occupied[pickPool.id] = 1;
      var starter = makePerson("float", pickPool.id);
      placeInPool(starter, pickPool);
      actors.push(starter);
      have++;
    }
    spawnWalkers();
  }

  function visibleWalkerCount() {
    var box = visibleStageBox();
    var n = 0;
    actors.forEach(function (a) {
      if (a.kind !== "walk") return;
      if (a.gx >= box.left && a.gx <= box.right && a.gy >= box.top && a.gy <= box.bottom) n++;
    });
    return n;
  }

  function recycleWalkers() {
    var box = visibleStageBox();
    var goal = walkerGoal();
    var far = Math.max(window.innerHeight * 1.8, 1100);
    if (walkerCount() > goal + 8) {
      var dropped = 0;
      actors = actors.filter(function (a) {
        if (a.kind !== "walk") return true;
        var outside = a.gy < box.top - far || a.gy > box.bottom + far;
        if (outside && dropped < walkerCount() - goal) {
          dropped++;
          return false;
        }
        return true;
      });
    }
    var guard = 0;
    while (visibleWalkerCount() < goal && walkerCount() < goal + 6 && guard < 24) {
      guard++;
      var spot = drySpot();
      if (!spot) break;
      var w = makePerson("walk", null);
      w.gx = spot.x;
      w.gy = spot.y;
      w.ang = rand(0, Math.PI * 2);
      actors.push(w);
    }
  }

  function addRipple(lx, ly, poolId, power) {
    ripples.push({
      lx: lx,
      ly: ly,
      poolId: poolId,
      r: 0.4,
      max: 7 + power * 8,
      life: 1,
      power: power
    });
  }

  function releaseWalker(actor) {
    var pool = actor.poolId ? poolById(actor.poolId) : null;
    if (pool) {
      actor.gx = pool.stageLeft + actor.lx;
      actor.gy = pool.stageTop + actor.ly;
    } else if (actor.poolId && geomMemo[actor.poolId]) {
      var g = geomMemo[actor.poolId];
      actor.gx = g.stageLeft + actor.lx;
      actor.gy = g.stageTop + actor.ly;
    }
    actor.kind = "walk";
    actor.space = "stage";
    actor.poolId = null;
    actor.vx = 0;
    actor.vy = 0;
    actor.target = null;
  }

  function medianScale() {
    if (!poolCache.length) return 8;
    var vals = poolCache.map(function (p) { return p.pxPerM; }).sort(function (a, b) { return a - b; });
    return vals[(vals.length / 2) | 0];
  }

  function poolScale(actor) {
    if (actor.poolId) {
      var pool = poolById(actor.poolId);
      if (pool) return pool.pxPerM;
    }
    return medianScale();
  }

  function stepWalk(actor, dt) {
    actor.wait -= dt;
    if (!actor.target || actor.wait <= 0) {
      var pool = nearbyPoolStage(actor.gx, actor.gy);
      if (pool && peopleInPool(pool.id) < 2 && Math.random() < 0.12) {
        var edge = nearestEdge(pool.stagePoly, actor.gx, actor.gy);
        actor.target = edge ? { x: edge.x, y: edge.y, dive: pool.id } : drySpot();
      } else {
        actor.target = drySpot();
      }
      actor.wait = rand(2.4, 5.2);
    }
    var tx = actor.target.x - actor.gx;
    var ty = actor.target.y - actor.gy;
    var dist = Math.hypot(tx, ty);
    var pxPerM = poolScale(actor);
    var speed = actor.walkMps * pxPerM;
    if (dist < Math.max(2.2, pxPerM * 0.18)) {
      if (actor.target.dive) {
        var divePool = poolById(actor.target.dive);
        if (divePool && peopleInPool(divePool.id) < 2) {
          actor.kind = "enter";
          actor.space = "pool";
          actor.poolId = divePool.id;
          actor.lx = actor.gx - divePool.stageLeft;
          actor.ly = actor.gy - divePool.stageTop;
          actor.vx = 0;
          actor.vy = 0;
          actor.enterT = 0;
          actor.floatAge = 0;
          actor.ang = Math.atan2(ty, tx);
          actor.target = null;
          addRipple(actor.lx, actor.ly, divePool.id, 1);
          return;
        }
      }
      actor.target = null;
      return;
    }
    actor.ang = Math.atan2(ty, tx);
    var step = Math.min(dist, speed * dt);
    var nx = actor.gx + tx / dist * step;
    var ny = actor.gy + ty / dist * step;
    if (waterAtStage(nx, ny) && !(actor.target && actor.target.dive)) {
      actor.target = drySpot();
      return;
    }
    actor.gx = nx;
    actor.gy = ny;
    actor.phase += dt * actor.walkMps * 5.4;
  }

  function springTo(actor, tx, ty, dt, omega, cap) {
    if (!isFinite(actor.lx) || !isFinite(actor.ly) || !isFinite(tx) || !isFinite(ty)) return;
    var ax = (tx - actor.lx) * omega * omega - 2 * omega * actor.vx;
    var ay = (ty - actor.ly) * omega * omega - 2 * omega * actor.vy;
    if (!isFinite(ax) || !isFinite(ay)) return;
    actor.vx += ax * dt;
    actor.vy += ay * dt;
    var sp = Math.hypot(actor.vx, actor.vy);
    if (cap > 0 && sp > cap) {
      actor.vx *= cap / sp;
      actor.vy *= cap / sp;
    }
    actor.lx += actor.vx * dt;
    actor.ly += actor.vy * dt;
  }

  function containSoft(actor, pool, dt) {
    var field = poolInterior(pool);
    if (!isFinite(actor.lx) || !isFinite(actor.ly)) {
      actor.lx = field.pole.x;
      actor.ly = field.pole.y;
      actor.vx = 0;
      actor.vy = 0;
      return edgeInfo(pool.framePoly, actor.lx, actor.ly);
    }
    var info = edgeInfo(pool.framePoly, actor.lx, actor.ly);
    if (!info) return info;
    var limit = actor.clearance || 0;
    var gap = info.inside ? info.dist : -info.dist;
    if (!info.inside && info.dist > Math.max(8, (actor.radiusPx || 4) * 1.4)) {
      var dx = field.pole.x - actor.lx;
      var dy = field.pole.y - actor.ly;
      var len = Math.hypot(dx, dy) || 1;
      var step = Math.min(len, Math.max(1.5, pool.pxPerM * 0.18));
      actor.lx += dx / len * step;
      actor.ly += dy / len * step;
      var outward = actor.vx * dx + actor.vy * dy;
      if (outward < 0) {
        actor.vx -= dx / len * outward / len;
        actor.vy -= dy / len * outward / len;
      }
      return edgeInfo(pool.framePoly, actor.lx, actor.ly);
    }
    if (gap >= limit) return info;
    var inwardSpeed = actor.vx * info.nx + actor.vy * info.ny;
    if (inwardSpeed < 0) {
      actor.vx -= info.nx * inwardSpeed;
      actor.vy -= info.ny * inwardSpeed;
    }
    var maxPush = Math.max(1.2, pool.pxPerM * 0.12);
    var push = Math.min(limit - gap, maxPush);
    var gain = 1 - Math.exp(-Math.max(0.016, dt) * 5);
    actor.lx += info.nx * push * Math.max(gain, 0.35);
    actor.ly += info.ny * push * Math.max(gain, 0.35);
    info = edgeInfo(pool.framePoly, actor.lx, actor.ly);
    if (!info) return info;
    gap = info.inside ? info.dist : -info.dist;
    if (gap < limit) {
      var rest = Math.min(limit - gap, maxPush);
      actor.lx += info.nx * rest;
      actor.ly += info.ny * rest;
    }
    return info;
  }

  function separateFloats(actor, pool, dt) {
    if (actor.narrow) return;
    for (var i = 0; i < actors.length; i++) {
      var other = actors[i];
      if (other === actor || other.poolId !== actor.poolId || other.kind === "walk") continue;
      var dx = actor.lx - other.lx;
      var dy = actor.ly - other.ly;
      var dist = Math.hypot(dx, dy) || 0.001;
      var minD = (actor.radiusPx || 4) + (other.radiusPx || 4) + Math.max(1.2, pool.pxPerM * 0.04);
      if (dist >= minD) continue;
      var push = (minD - dist) * (1 - Math.exp(-dt * 2)) * 0.5;
      var nx = dx / dist;
      var ny = dy / dist;
      actor.lx += nx * push;
      actor.ly += ny * push;
      var away = actor.vx * nx + actor.vy * ny;
      if (away < 0) {
        actor.vx -= nx * away;
        actor.vy -= ny * away;
      }
    }
  }

  function driftTarget(actor, field, pool) {
    var reach = Math.max(0, field.maxDist - actor.clearance);
    var ax = reach * (actor.motion === "orbit" ? 0.82 : 0.86);
    var ay = reach * (actor.motion === "orbit" ? 0.72 : 0.58);
    var t = actor.driftT;
    var tx;
    var ty;
    if (actor.motion === "orbit") {
      tx = field.pole.x + Math.cos(t) * ax;
      ty = field.pole.y + Math.sin(t) * ay;
    } else {
      tx = field.pole.x + Math.sin(t) * ax;
      ty = field.pole.y + Math.sin(t * 2) * ay * 0.5;
    }
    var info = edgeInfo(pool.framePoly, tx, ty);
    var i;
    for (i = 0; i < 6 && (!info || !info.inside || info.dist < actor.clearance); i++) {
      tx = field.pole.x + (tx - field.pole.x) * 0.62;
      ty = field.pole.y + (ty - field.pole.y) * 0.62;
      info = edgeInfo(pool.framePoly, tx, ty);
    }
    if (!info || !info.inside || info.dist < actor.clearance) {
      tx = field.pole.x;
      ty = field.pole.y;
    }
    return { x: tx, y: ty };
  }

  function stepEnter(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool) {
      releaseWalker(actor);
      return;
    }
    var field = fitRing(actor, pool);
    if (!actor.target) actor.target = { x: field.pole.x, y: field.pole.y };
    actor.enterT += dt;
    var cap = pool.pxPerM * 0.55;
    springTo(actor, actor.target.x, actor.target.y, dt, 2.6, cap);
    containSoft(actor, pool, dt);
    var dist = Math.hypot(actor.target.x - actor.lx, actor.target.y - actor.ly);
    if (dist < Math.max(1.2, pool.pxPerM * 0.08) || actor.enterT > 1.5) {
      actor.kind = "float";
      actor.vx *= 0.15;
      actor.vy *= 0.15;
      actor.target = null;
      actor.floatAge = 0;
      addRipple(actor.lx, actor.ly, pool.id, 0.65);
    }
  }

  function stepLeave(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool || !actor.target) {
      releaseWalker(actor);
      return;
    }
    var cap = pool.pxPerM * 0.42;
    springTo(actor, actor.target.x, actor.target.y, dt, 2.3, cap);
    var dist = Math.hypot(actor.target.x - actor.lx, actor.target.y - actor.ly);
    if (dist < Math.max(1.4, pool.pxPerM * 0.1)) {
      var c = centroid(pool.framePoly);
      var dx = actor.target.x - c.x;
      var dy = actor.target.y - c.y;
      var len = Math.hypot(dx, dy) || 1;
      var out = Math.max(4, pool.pxPerM * 0.55);
      var rippleX = actor.target.x;
      var rippleY = actor.target.y;
      actor.gx = pool.stageLeft + actor.target.x + dx / len * out;
      actor.gy = pool.stageTop + actor.target.y + dy / len * out;
      actor.kind = "walk";
      actor.space = "stage";
      actor.poolId = null;
      actor.vx = 0;
      actor.vy = 0;
      actor.ang = Math.atan2(dy, dx);
      actor.target = drySpot();
      addRipple(rippleX, rippleY, pool.id, 0.45);
    }
  }

  function stepFloat(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool) {
      releaseWalker(actor);
      return;
    }
    var field = fitRing(actor, pool);
    actor.bob += dt * 0.65;
    actor.ang += dt * actor.spin;
    actor.floatAge += dt;
    if (actor.narrow) {
      var capStill = pool.pxPerM * 0.04;
      springTo(actor, field.pole.x, field.pole.y, dt, 2.4, capStill);
      actor.vx *= Math.max(0, 1 - dt * 3);
      actor.vy *= Math.max(0, 1 - dt * 3);
      containSoft(actor, pool, dt);
      return;
    }
    if (actor.floatAge > 9 && Math.random() < dt * 0.012) {
      var edge = nearestEdge(pool.framePoly, actor.lx, actor.ly);
      if (edge) {
        actor.kind = "leave";
        actor.target = { x: edge.x, y: edge.y };
        actor.vx *= 0.25;
        actor.vy *= 0.25;
        return;
      }
    }
    actor.driftT += dt * actor.omega;
    var dest = driftTarget(actor, field, pool);
    var cap = pool.pxPerM * Math.max(0.045, actor.floatMps * 2.4);
    springTo(actor, dest.x, dest.y, dt, 1.25, cap);
    separateFloats(actor, pool, dt);
    containSoft(actor, pool, dt);
  }

  function step(dt) {
    var i;
    for (i = 0; i < actors.length; i++) {
      var a = actors[i];
      if (a.kind === "walk") stepWalk(a, dt);
      else if (a.kind === "enter") stepEnter(a, dt);
      else if (a.kind === "leave") stepLeave(a, dt);
      else stepFloat(a, dt);
    }
    for (i = ripples.length - 1; i >= 0; i--) {
      var r = ripples[i];
      r.life -= dt * 0.7;
      r.r += dt * (6 + r.power * 10);
      if (r.life <= 0) ripples.splice(i, 1);
    }
  }

  function mpx(pxPerM, metres) {
    return metres * pxPerM;
  }

  function drawHead(x, y, pxPerM, skin) {
    var rx = mpx(pxPerM, HEAD_M * 0.46);
    var ry = mpx(pxPerM, HEAD_M * 0.5);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.7, rx), Math.max(0.65, ry), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(40,24,16,0.28)";
    ctx.lineWidth = Math.max(0.4, pxPerM * 0.012);
    ctx.stroke();
  }

  function limb(x1, y1, x2, y2, width) {
    ctx.lineWidth = Math.max(0.7, width);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawWalker(actor, pxPerM) {
    var scale = (actor.heightM || BODY_M) / BODY_M;
    var shoulder = mpx(pxPerM, SHOULDER_M * scale);
    var depth = mpx(pxPerM, 0.23 * scale);
    var armW = mpx(pxPerM, ARM_W_M);
    var swing = Math.sin(actor.phase) * mpx(pxPerM, 0.12);
    var stepOut = Math.sin(actor.phase) * mpx(pxPerM, 0.11);
    ctx.save();
    ctx.rotate(actor.ang);
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.beginPath();
    ctx.ellipse(0.25, 0.35, shoulder * 0.55, depth * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = actor.skin;
    ctx.beginPath();
    ctx.ellipse(mpx(pxPerM, 0.08) + stepOut, -mpx(pxPerM, 0.075), mpx(pxPerM, 0.12), mpx(pxPerM, 0.048), 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(mpx(pxPerM, 0.08) - stepOut, mpx(pxPerM, 0.075), mpx(pxPerM, 0.12), mpx(pxPerM, 0.048), -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = actor.suit;
    ctx.beginPath();
    ctx.ellipse(-mpx(pxPerM, 0.01), 0, depth * 0.78, shoulder * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = actor.skin;
    limb(-mpx(pxPerM, 0.01), -shoulder * 0.48, -mpx(pxPerM, 0.01) + swing, -shoulder * 0.5, armW);
    limb(-mpx(pxPerM, 0.01), shoulder * 0.48, -mpx(pxPerM, 0.01) - swing, shoulder * 0.5, armW);

    drawHead(mpx(pxPerM, 0.045), 0, pxPerM, actor.skin);
    ctx.restore();
  }

  function drawSeated(actor, pxPerM, innerPx) {
    var scale = (actor.heightM || BODY_M) / BODY_M;
    var shoulder = mpx(pxPerM, SHOULDER_M * scale);
    var fit = innerPx * 0.9;
    if (shoulder > fit && shoulder > 0) scale *= fit / shoulder;
    ctx.save();
    ctx.scale(scale, scale);
    var armW = mpx(pxPerM, ARM_W_M);
    ctx.fillStyle = actor.suit;
    ctx.beginPath();
    ctx.ellipse(-mpx(pxPerM, 0.02), 0, mpx(pxPerM, 0.15), mpx(pxPerM, 0.2), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = actor.skin;
    ctx.beginPath();
    ctx.ellipse(-mpx(pxPerM, 0.16), -mpx(pxPerM, 0.09), mpx(pxPerM, 0.085), mpx(pxPerM, 0.042), -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-mpx(pxPerM, 0.16), mpx(pxPerM, 0.09), mpx(pxPerM, 0.085), mpx(pxPerM, 0.042), 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = actor.skin;
    limb(mpx(pxPerM, 0.02), -mpx(pxPerM, 0.12), mpx(pxPerM, 0.05), -mpx(pxPerM, 0.24), armW);
    limb(mpx(pxPerM, 0.02), mpx(pxPerM, 0.12), mpx(pxPerM, 0.05), mpx(pxPerM, 0.24), armW);
    drawHead(mpx(pxPerM, 0.12), 0, pxPerM, actor.skin);
    ctx.restore();
  }

  function drawFloatie(actor, pxPerM) {
    var pos = actorScreen(actor);
    if (!pos) return;
    var R = actor.radiusPx || mpx(pxPerM, OUTER_R_M);
    var inner = Math.max(0.5, R * (INNER_R_M / OUTER_R_M));
    var tube = Math.max(0.6, (R - inner) / 2);
    var mid = (R + inner) / 2;
    var ring = actor.ring || RINGS[0];
    var c = canvasPoint(pos.x, pos.y);
    var bob = Math.sin(actor.bob) * Math.min(R * 0.035, pxPerM * 0.018);
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(actor.ang);
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.beginPath();
    ctx.arc(Math.max(0.25, pxPerM * 0.02), Math.max(0.35, pxPerM * 0.025), R * 0.96, 0, Math.PI * 2);
    ctx.fill();
    if (ring.kind === "stripe") {
      ctx.strokeStyle = ring.colours[0];
      ctx.lineWidth = Math.max(1, R - inner);
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.arc(0, 0, mid, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = ring.colours[1];
      var slices = 8;
      for (var s = 0; s < slices; s += 2) {
        ctx.beginPath();
        ctx.arc(0, 0, mid, (s / slices) * Math.PI * 2, ((s + 1) / slices) * Math.PI * 2);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = ring.colours[0];
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.arc(0, 0, inner, 0, Math.PI * 2, true);
      ctx.fill("evenodd");
      ctx.strokeStyle = "rgba(255,255,255,0.72)";
      ctx.lineWidth = Math.max(0.55, tube * 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, mid + tube * 0.12, -0.2, 1.15);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = Math.max(0.4, pxPerM * 0.012);
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, inner, 0, Math.PI * 2);
    ctx.stroke();
    drawSeated(actor, pxPerM, inner);
    ctx.restore();
  }

  function actorScreen(actor) {
    var sr = stageRect();
    if (actor.space === "pool" && actor.poolId) {
      var pool = poolById(actor.poolId);
      var stageLeft = null;
      var stageTop = null;
      var rect = null;
      if (pool) {
        stageLeft = pool.stageLeft;
        stageTop = pool.stageTop;
        rect = pool.rect;
      } else if (geomMemo[actor.poolId]) {
        stageLeft = geomMemo[actor.poolId].stageLeft;
        stageTop = geomMemo[actor.poolId].stageTop;
      }
      if (stageLeft == null) return null;
      return {
        x: sr.left + stageLeft + actor.lx,
        y: sr.top + stageTop + actor.ly,
        rect: rect
      };
    }
    return { x: sr.left + actor.gx, y: sr.top + actor.gy, rect: sr };
  }

  function canvasPoint(screenX, screenY) {
    var sr = stageRect();
    var left = canvasWin.left;
    var top = canvasWin.top;
    if (canvas) {
      var offLeft = canvas.offsetLeft;
      var offTop = canvas.offsetTop;
      var cr = canvas.getBoundingClientRect();
      var layoutLeft = cr.left - sr.left;
      var layoutTop = cr.top - sr.top;
      var pinned = Math.abs(cr.left) < 1 && Math.abs(cr.top) < 1 && (Math.abs(sr.left) > 2 || Math.abs(sr.top) > 2);
      var agrees = cr.width >= 10 && cr.height >= 10 && isFinite(offLeft) && isFinite(offTop) &&
        Math.abs(layoutLeft - offLeft) <= 2 && Math.abs(layoutTop - offTop) <= 2;
      if (agrees && !pinned) {
        left = layoutLeft;
        top = layoutTop;
      } else if (isFinite(offLeft) && isFinite(offTop)) {
        left = offLeft;
        top = offTop;
      }
    }
    return { x: screenX - sr.left - left, y: screenY - sr.top - top };
  }

  function draw() {
    if (!ctx || !canvas) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvasWin.w, canvasWin.h);
    var i;
    for (i = 0; i < ripples.length; i++) {
      var rp = ripples[i];
      var pool = poolById(rp.poolId);
      if (!pool) continue;
      var sr = stageRect();
      var liveLeft = sr.left + pool.stageLeft;
      var liveTop = sr.top + pool.stageTop;
      var scale = pool.pxPerM;
      var origin = canvasPoint(liveLeft, liveTop);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(origin.x + pool.framePoly[0][0], origin.y + pool.framePoly[0][1]);
      for (var p = 1; p < pool.framePoly.length; p++) {
        ctx.lineTo(origin.x + pool.framePoly[p][0], origin.y + pool.framePoly[p][1]);
      }
      ctx.closePath();
      ctx.clip();
      var rc = canvasPoint(liveLeft + rp.lx, liveTop + rp.ly);
      ctx.strokeStyle = "rgba(255,255,255," + (0.75 * rp.life).toFixed(3) + ")";
      ctx.lineWidth = Math.max(0.6, scale * 0.06);
      ctx.beginPath();
      ctx.arc(rc.x, rc.y, rp.r * scale * 0.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rc.x, rc.y, rp.r * scale * 0.2, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.power > 0.6) {
        ctx.fillStyle = "rgba(255,255,255," + (0.8 * rp.life).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(rc.x, rc.y, Math.max(0.8, scale * 0.12 * rp.life), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (i = 0; i < actors.length; i++) {
      var a = actors[i];
      var pxPerM = poolScale(a);
      if (a.kind === "walk") drawWalkerAt(a, pxPerM);
      else drawFloatie(a, pxPerM);
    }
  }

  function drawWalkerAt(actor, pxPerM) {
    var pos = actorScreen(actor);
    if (!pos) return;
    var c = canvasPoint(pos.x, pos.y);
    ctx.save();
    ctx.translate(c.x, c.y);
    drawWalker(actor, pxPerM);
    ctx.restore();
  }

  function placeCanvas(force) {
    if (!canvas) return false;
    var stage = stageEl();
    if (!stage) return false;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var stageW = Math.max(1, stage.clientWidth);
    var stageH = Math.max(1, stage.offsetHeight);
    var view = viewBox();
    var viewH = view.height;
    var canvasH = Math.min(stageH, Math.min(CANVAS_MAX_CSS, Math.max(Math.round(viewH * 2.4), viewH + 480)));
    var sr = stage.getBoundingClientRect();
    var visTop = clamp(view.top - sr.top, 0, stageH);
    var visBot = clamp(view.bottom - sr.top, 0, stageH);
    var covered = canvasWin.h > 0 &&
      canvasWin.w === stageW &&
      Math.abs(canvasWin.h - canvasH) < 1 &&
      visTop >= canvasWin.top - 0.5 &&
      visBot <= canvasWin.top + canvasWin.h + 0.5;
    if (!force && covered) return false;
    var top = visTop - (canvasH - Math.max(1, visBot - visTop)) / 2;
    top = clamp(top, 0, Math.max(0, stageH - canvasH));
    canvasWin = { top: top, left: 0, w: stageW, h: canvasH };
    canvas.style.left = "0px";
    canvas.style.top = top + "px";
    canvas.style.width = stageW + "px";
    canvas.style.height = canvasH + "px";
    var pxW = Math.max(1, Math.round(stageW * dpr));
    var pxH = Math.max(1, Math.round(canvasH * dpr));
    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;
    return true;
  }

  function refreshCache(forceSpawn) {
    var next = collectPools();
    var nextById = {};
    next.forEach(function (p) { nextById[p.id] = p; });
    actors.forEach(function (a) {
      if (a.space !== "pool" || !a.poolId) return;
      var oldF = prevFrames[a.poolId];
      var newP = nextById[a.poolId];
      if (!newP || !rectSane(newP.rect)) return;
      var r = newP.rect;
      if (oldF && oldF.w >= 2 && oldF.h >= 2 && (Math.abs(oldF.w - r.width) > 0.2 || Math.abs(oldF.h - r.height) > 0.2)) {
        a.lx *= r.width / oldF.w;
        a.ly *= r.height / oldF.h;
        a.vx = 0;
        a.vy = 0;
        if (a.target) {
          a.target = {
            x: a.target.x * r.width / oldF.w,
            y: a.target.y * r.height / oldF.h
          };
        }
      }
      fitRing(a, newP);
      var info = edgeInfo(newP.framePoly, a.lx, a.ly);
      var gap = info ? (info.inside ? info.dist : -info.dist) : -1;
      if (!info || gap < a.clearance) containSoft(a, newP, 0.05);
    });
    poolCache = next;
    poolByKey = nextById;
    var frames = {};
    next.forEach(function (p) {
      frames[p.id] = { w: p.rect.width, h: p.rect.height };
    });
    Object.keys(prevFrames).forEach(function (id) {
      if (!frames[id]) frames[id] = prevFrames[id];
    });
    prevFrames = frames;
    next.forEach(occupyPool);
    if (forceSpawn || (!actors.length && poolCache.length)) spawn();
    recycleWalkers();
  }

  function currentStamp() {
    var api = page();
    var stage = stageEl();
    var view = viewBox();
    return [
      api && api.view ? api.view() : "",
      api && api.look ? api.look() : "",
      stage ? stage.clientWidth : 0,
      stage ? stage.offsetHeight : 0,
      Math.round(view.width),
      Math.round(view.height),
      Math.round(view.top),
      Math.round(view.left)
    ].join(":");
  }

  function tick(t) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    var stamp = currentStamp();
    if (stamp !== layoutStamp) {
      layoutStamp = stamp;
      placeCanvas(true);
    } else {
      placeCanvas(false);
    }
    refreshCache(false);
    if (!poolCache.length) {
      if (ctx) ctx.clearRect(0, 0, canvasWin.w, canvasWin.h);
      return;
    }
    step(dt);
    draw();
  }

  function start() {
    if (running) return;
    var api = page();
    var stage = stageEl();
    if (!api || !stage || api.look() !== "colour") return;
    canvas = document.createElement("canvas");
    canvas.className = "sp-party";
    canvas.setAttribute("aria-hidden", "true");
    stage.appendChild(canvas);
    ctx = canvas.getContext("2d");
    running = true;
    lastT = 0;
    layoutStamp = currentStamp();
    placeCanvas(true);
    refreshCache(true);
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onResize);
      window.visualViewport.addEventListener("scroll", onScroll);
    }
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastT = 0;
    actors = [];
    ripples = [];
    poolCache = [];
    poolByKey = {};
    prevFrames = {};
    occupied = {};
    interiorCache = {};
    geomMemo = {};
    canvasWin = { top: 0, left: 0, w: 0, h: 0 };
    window.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", onScroll);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener("resize", onResize);
      window.visualViewport.removeEventListener("scroll", onScroll);
    }
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = null;
    ctx = null;
  }

  function onResize() {
    placeCanvas(true);
    refreshCache(false);
    draw();
  }

  function onScroll() {
    if (!running) return;
    var moved = placeCanvas(false);
    if (moved) {
      refreshCache(false);
      draw();
    }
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
    if (running) {
      layoutStamp = "";
      placeCanvas(true);
      refreshCache(false);
      draw();
    }
  });

  function actorInspect(a) {
    var pos = actorScreen(a);
    var pool = a.poolId ? poolById(a.poolId) : null;
    var rect = pool ? pool.frame.getBoundingClientRect() : null;
    var sr = stageRect();
    var info = null;
    if (pool && a.kind !== "walk") info = edgeInfo(pool.framePoly, a.lx, a.ly);
    return {
      id: a.id,
      kind: a.kind,
      space: a.space,
      poolId: a.poolId,
      lx: a.lx,
      ly: a.ly,
      gx: a.gx,
      gy: a.gy,
      vx: a.vx,
      vy: a.vy,
      ang: a.ang,
      screenX: pos ? pos.x : null,
      screenY: pos ? pos.y : null,
      walkMps: a.walkMps,
      floatMps: a.floatMps,
      pxPerM: poolScale(a),
      radiusPx: a.radiusPx || 0,
      clearance: a.clearance || 0,
      narrow: !!a.narrow,
      ring: a.ring ? a.ring.name : null,
      dist: info ? (info.inside ? info.dist : -info.dist) : null,
      inside: info ? info.inside : null,
      poolRect: rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null,
      offsetX: rect && pos ? pos.x - rect.left : null,
      offsetY: rect && pos ? pos.y - rect.top : null,
      stageX: pos ? pos.x - sr.left : null,
      stageY: pos ? pos.y - sr.top : null
    };
  }

  function inspect() {
    refreshCache(false);
    var sr = stageRect();
    return {
      canvasParent: canvas && canvas.parentNode ? canvas.parentNode.id : null,
      canvasPosition: canvas ? getComputedStyle(canvas).position : null,
      canvasWin: canvasWin,
      walkers: walkerCount(),
      stageLeft: sr.left,
      stageTop: sr.top,
      actors: actors.map(actorInspect)
    };
  }

  window.PoolParty = {
    onLook: function (look) {
      if (look !== "colour" && wanted) wanted = false;
      syncWanted();
    },
    active: function () { return running; },
    inspect: inspect
  };

  setBtn(false);
})();
