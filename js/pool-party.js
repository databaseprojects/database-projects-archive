/* Pool Party. To-scale swimmers, walkers, and floaties on the Swimming Pools page. */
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
  var wanted = false;
  var canvasWin = { top: 0, left: 0, w: 0, h: 0 };
  var layoutStamp = "";
  var geomMemo = {};

  var SUITS = ["#e85d4c", "#2a6fdb", "#f2c14e", "#1f8a70", "#d94f8c", "#f4f1ea", "#3d4c6b", "#ef7b45"];
  var SKIN = ["#f1c7a4", "#d9a074", "#8d5a3c", "#5c3a28", "#c68654", "#e8b894"];
  var FLOATS = ["flamingo", "duck", "donut", "lounger"];

  var BODY_M = 1.72;
  var HEAD_M = 0.19;
  var SHOULDER_M = 0.435;
  var WAIST_M = 0.30;
  var HIP_M = 0.34;
  var ARM_LEN_M = 0.65;
  var ARM_W_M = 0.085;
  var LEG_LEN_M = 0.85;
  var LEG_W_M = 0.12;
  var MAX_WALKERS = 4;
  var MIN_WALKERS = 3;
  var CANVAS_MAX_CSS = 3600;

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
    return !!(r && isFinite(r.left) && isFinite(r.top) && isFinite(r.width) && isFinite(r.height) && r.width >= 10 && r.height >= 10);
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
    } else if (off && frame.offsetWidth >= 10 && frame.offsetHeight >= 10 && (pinnedToViewport || !sane || (off && sane && (Math.abs(off.x - rectStageLeft) > 2 || Math.abs(off.y - rectStageTop) > 2)))) {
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
    if (!allowTiny && pxPerM * 0.55 < 0.7) return null;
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
      floatKind: pick(FLOATS),
      diveT: 0,
      bob: rand(0, Math.PI * 2),
      walkMps: rand(0.9, 1.2),
      swimMps: rand(0.4, 0.7),
      floatMps: rand(0.025, 0.055),
      stroke: Math.random() < 0.62 ? "free" : "breast",
      heightM: rand(1.70, 1.75)
    };
  }

  function placeInPool(actor, pool) {
    var pt = randomInPoly(pool.framePoly, pool.frameBounds);
    actor.space = "pool";
    actor.poolId = pool.id;
    actor.lx = pt.x;
    actor.ly = pt.y;
    actor.target = null;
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

  function spawnWalkers() {
    var need = MIN_WALKERS + ((Math.random() * (MAX_WALKERS - MIN_WALKERS + 1)) | 0);
    var guard = 0;
    while (walkerCount() < need && guard < 12) {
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
    if (roll < 0.10) n = 1;
    else if (roll < 0.13) n = 2;
    occupied[pool.id] = n;
    for (var k = 0; k < n; k++) {
      var kind = Math.random() < 0.42 ? "float" : "swim";
      var a = makePerson(kind, pool.id);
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
    var taken = 0;
    poolCache.forEach(function (p) { if (occupied[p.id]) taken++; });
    var view = viewBox();
    var onScreen = poolCache.filter(function (p) {
      return p.rect.bottom > view.top && p.rect.top < view.bottom && p.rect.right > view.left && p.rect.left < view.right;
    });
    var onScreenTaken = 0;
    onScreen.forEach(function (p) { if (occupied[p.id]) onScreenTaken++; });
    if (!onScreenTaken && onScreen.length) {
      var pickPool = onScreen[(Math.random() * onScreen.length) | 0];
      occupied[pickPool.id] = 1;
      var starter = makePerson(Math.random() < 0.42 ? "float" : "swim", pickPool.id);
      placeInPool(starter, pickPool);
      actors.push(starter);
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
    var far = Math.max(window.innerHeight * 2.2, 1400);
    if (walkerCount() > 8) {
      actors = actors.filter(function (a) {
        if (a.kind !== "walk") return true;
        return !(a.gy < box.top - far || a.gy > box.bottom + far);
      });
    }
    var guard = 0;
    while (visibleWalkerCount() < MIN_WALKERS && walkerCount() < 8 && guard < 8) {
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

  function keepInWater(actor, pool) {
    if (pointInPoly(actor.lx, actor.ly, pool.framePoly)) return;
    var edge = nearestEdge(pool.framePoly, actor.lx, actor.ly);
    if (!edge) return;
    var back = insetPoint(pool.framePoly, edge, Math.max(1.2, pool.pxPerM * 0.35));
    actor.lx = back.x;
    actor.ly = back.y;
    actor.ang += Math.PI * 0.7;
    actor.target = randomInPoly(pool.framePoly, pool.frameBounds);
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
          actor.kind = "dive";
          actor.space = "pool";
          actor.poolId = divePool.id;
          actor.lx = actor.gx - divePool.stageLeft;
          actor.ly = actor.gy - divePool.stageTop;
          actor.diveT = 0;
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

  function releasePoolActor(actor) {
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
    actor.target = null;
  }

  function stepDive(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool) {
      releasePoolActor(actor);
      return;
    }
    actor.diveT += dt * 1.15;
    var dest = insetPoint(pool.framePoly, { x: actor.lx, y: actor.ly }, pool.pxPerM * 0.9);
    actor.lx += (dest.x - actor.lx) * Math.min(1, dt * 2.4);
    actor.ly += (dest.y - actor.ly) * Math.min(1, dt * 2.4);
    if (actor.diveT >= 1) {
      actor.kind = Math.random() < 0.38 ? "float" : "swim";
      actor.target = randomInPoly(pool.framePoly, pool.frameBounds);
      addRipple(actor.lx, actor.ly, pool.id, 0.7);
    }
  }

  function stepSwim(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool) {
      releasePoolActor(actor);
      return;
    }
    if (!actor.target || Math.hypot(actor.target.x - actor.lx, actor.target.y - actor.ly) < Math.max(1.6, pool.pxPerM * 0.12)) {
      actor.target = randomInPoly(pool.framePoly, pool.frameBounds);
      if (Math.random() < 0.035) {
        actor.kind = "climb";
        actor.target = nearestEdge(pool.framePoly, actor.lx, actor.ly);
        return;
      }
    }
    var tx = actor.target.x - actor.lx;
    var ty = actor.target.y - actor.ly;
    var dist = Math.hypot(tx, ty) || 1;
    var speed = pool.pxPerM * actor.swimMps;
    actor.ang = Math.atan2(ty, tx);
    actor.lx += tx / dist * speed * dt;
    actor.ly += ty / dist * speed * dt;
    actor.phase += dt * (actor.stroke === "breast" ? 2.4 : 3.1);
    keepInWater(actor, pool);
    if (Math.random() < dt * 0.55) addRipple(actor.lx, actor.ly, pool.id, 0.22);
  }

  function stepFloat(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool) {
      releasePoolActor(actor);
      return;
    }
    actor.bob += dt * 0.55;
    actor.ang += Math.sin(actor.bob) * dt * 0.08;
    if (!actor.target) actor.target = randomInPoly(pool.framePoly, pool.frameBounds);
    var tx = actor.target.x - actor.lx;
    var ty = actor.target.y - actor.ly;
    var dist = Math.hypot(tx, ty);
    if (dist < Math.max(1.2, pool.pxPerM * 0.1)) actor.target = randomInPoly(pool.framePoly, pool.frameBounds);
    else {
      var speed = pool.pxPerM * actor.floatMps;
      actor.lx += tx / dist * speed * dt;
      actor.ly += ty / dist * speed * dt;
    }
    actor.lx += Math.sin(actor.bob * 0.7) * pool.pxPerM * 0.012 * dt;
    actor.ly += Math.cos(actor.bob * 0.85) * pool.pxPerM * 0.01 * dt;
    keepInWater(actor, pool);
  }

  function stepClimb(actor, dt) {
    var pool = poolById(actor.poolId);
    if (!pool || !actor.target) {
      releasePoolActor(actor);
      return;
    }
    var tx = actor.target.x - actor.lx;
    var ty = actor.target.y - actor.ly;
    var dist = Math.hypot(tx, ty);
    if (dist < Math.max(1.6, pool.pxPerM * 0.12)) {
      var out = nearestEdge(pool.framePoly, actor.lx, actor.ly);
      if (out) {
        var c = centroid(pool.framePoly);
        var dx = out.x - c.x;
        var dy = out.y - c.y;
        var len = Math.hypot(dx, dy) || 1;
        actor.gx = pool.stageLeft + out.x + dx / len * Math.max(3, pool.pxPerM * 0.45);
        actor.gy = pool.stageTop + out.y + dy / len * Math.max(3, pool.pxPerM * 0.45);
        addRipple(out.x, out.y, pool.id, 0.45);
      } else {
        actor.gx = pool.stageLeft + actor.lx;
        actor.gy = pool.stageTop + actor.ly;
      }
      actor.kind = "walk";
      actor.space = "stage";
      actor.poolId = null;
      actor.target = drySpot();
      return;
    }
    actor.ang = Math.atan2(ty, tx);
    var speed = pool.pxPerM * Math.min(0.55, actor.swimMps + 0.05);
    actor.lx += tx / dist * speed * dt;
    actor.ly += ty / dist * speed * dt;
    actor.phase += dt * 2.8;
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
      r.life -= dt * 0.7;
      r.r += dt * (6 + r.power * 10);
      if (r.life <= 0) ripples.splice(i, 1);
    }
  }

  function mpx(pxPerM, metres) {
    return metres * pxPerM;
  }

  function drawShadow(along, across) {
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.beginPath();
    ctx.ellipse(0.3, 0.4, along * 0.48, across * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHead(x, y, pxPerM, skin, alongBody) {
    var rx = mpx(pxPerM, alongBody ? HEAD_M * 0.50 : HEAD_M * 0.46);
    var ry = mpx(pxPerM, alongBody ? HEAD_M * 0.41 : HEAD_M * 0.50);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.85, rx), Math.max(0.75, ry), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(40,24,16,0.28)";
    ctx.lineWidth = Math.max(0.45, pxPerM * 0.012);
    ctx.stroke();
  }

  function limb(x1, y1, x2, y2, width) {
    ctx.lineWidth = Math.max(0.85, width);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawTorso(pxPerM, scale, suit) {
    var shoulder = mpx(pxPerM, SHOULDER_M * scale);
    var waist = mpx(pxPerM, WAIST_M * scale);
    var hip = mpx(pxPerM, HIP_M * scale);
    var shoulderX = mpx(pxPerM, 0.46 * scale);
    var chestX = mpx(pxPerM, 0.22 * scale);
    var waistX = mpx(pxPerM, 0.02 * scale);
    var hipX = mpx(pxPerM, -0.20 * scale);
    ctx.fillStyle = suit;
    ctx.beginPath();
    ctx.moveTo(shoulderX, -shoulder * 0.50);
    ctx.bezierCurveTo(chestX, -shoulder * 0.48, waistX + mpx(pxPerM, 0.08), -waist * 0.50, waistX, -waist * 0.50);
    ctx.bezierCurveTo(hipX + mpx(pxPerM, 0.08), -hip * 0.50, hipX, -hip * 0.48, hipX, -hip * 0.42);
    ctx.quadraticCurveTo(hipX - mpx(pxPerM, 0.07 * scale), 0, hipX, hip * 0.42);
    ctx.bezierCurveTo(hipX, hip * 0.48, hipX + mpx(pxPerM, 0.08), hip * 0.50, waistX, waist * 0.50);
    ctx.bezierCurveTo(waistX + mpx(pxPerM, 0.08), waist * 0.50, chestX, shoulder * 0.48, shoulderX, shoulder * 0.50);
    ctx.quadraticCurveTo(shoulderX + mpx(pxPerM, 0.05 * scale), 0, shoulderX, -shoulder * 0.50);
    ctx.closePath();
    ctx.fill();
    return { shoulderX: shoulderX, hipX: hipX, shoulder: shoulder, hip: hip };
  }

  function drawSwimmer(actor, pxPerM) {
    var h = actor.heightM || BODY_M;
    var scale = h / BODY_M;
    var half = mpx(pxPerM, h * 0.5);
    var armW = mpx(pxPerM, ARM_W_M);
    var legW = mpx(pxPerM, LEG_W_M);
    var armLen = mpx(pxPerM, ARM_LEN_M * scale);
    var phase = actor.phase;
    ctx.save();
    ctx.rotate(actor.ang);
    drawShadow(half * 2, mpx(pxPerM, SHOULDER_M * scale));
    var body = drawTorso(pxPerM, scale, actor.suit);
    var kick = Math.sin(phase) * mpx(pxPerM, 0.035);
    ctx.strokeStyle = actor.skin;
    limb(body.hipX, -body.hip * 0.18, -half + mpx(pxPerM, 0.04), -body.hip * 0.16 + kick, legW);
    limb(body.hipX, body.hip * 0.18, -half + mpx(pxPerM, 0.04), body.hip * 0.16 - kick, legW);

    if (actor.stroke === "breast") {
      var sweep = Math.sin(phase) * 0.5 + 0.5;
      var out = mpx(pxPerM, 0.08 + 0.14 * sweep);
      var reach = armLen * (0.55 + 0.28 * (1 - sweep));
      limb(body.shoulderX, -body.shoulder * 0.42, body.shoulderX + reach * 0.42, -body.shoulder * 0.42 - out, armW);
      limb(body.shoulderX + reach * 0.42, -body.shoulder * 0.42 - out, body.shoulderX + reach, -mpx(pxPerM, 0.05), armW);
      limb(body.shoulderX, body.shoulder * 0.42, body.shoulderX + reach * 0.42, body.shoulder * 0.42 + out, armW);
      limb(body.shoulderX + reach * 0.42, body.shoulder * 0.42 + out, body.shoulderX + reach, mpx(pxPerM, 0.05), armW);
    } else {
      var left = Math.sin(phase);
      var right = Math.sin(phase + Math.PI);
      var lReach = 0.22 + 0.78 * (left * 0.5 + 0.5);
      var rReach = 0.22 + 0.78 * (right * 0.5 + 0.5);
      limb(body.shoulderX, -body.shoulder * 0.40, body.shoulderX + armLen * lReach, -mpx(pxPerM, 0.07) - mpx(pxPerM, 0.04) * left, armW);
      limb(body.shoulderX, body.shoulder * 0.40, body.shoulderX + armLen * rReach, mpx(pxPerM, 0.07) + mpx(pxPerM, 0.04) * right, armW);
    }

    drawHead(half - mpx(pxPerM, HEAD_M * 0.50 * scale), 0, pxPerM, actor.skin, true);
    ctx.restore();
  }

  function drawLounger(actor, pxPerM) {
    var h = actor.heightM || BODY_M;
    var scale = h / BODY_M;
    var half = mpx(pxPerM, h * 0.5);
    var armW = mpx(pxPerM, ARM_W_M);
    var legW = mpx(pxPerM, LEG_W_M);
    ctx.save();
    ctx.rotate(actor.ang);
    drawShadow(half * 2, mpx(pxPerM, SHOULDER_M * scale));
    var body = drawTorso(pxPerM, scale, actor.suit);
    ctx.strokeStyle = actor.skin;
    limb(body.hipX, -body.hip * 0.16, -half + mpx(pxPerM, 0.05), -body.hip * 0.13, legW);
    limb(body.hipX, body.hip * 0.16, -half + mpx(pxPerM, 0.05), body.hip * 0.13, legW);
    limb(body.shoulderX, -body.shoulder * 0.42, body.hipX + mpx(pxPerM, 0.08), -body.shoulder * 0.52, armW);
    limb(body.shoulderX, body.shoulder * 0.42, body.hipX + mpx(pxPerM, 0.08), body.shoulder * 0.52, armW);
    drawHead(half - mpx(pxPerM, HEAD_M * 0.50 * scale), 0, pxPerM, actor.skin, true);
    ctx.restore();
  }

  function drawWalker(actor, pxPerM) {
    var scale = (actor.heightM || BODY_M) / BODY_M;
    var shoulder = mpx(pxPerM, SHOULDER_M * scale);
    var depth = mpx(pxPerM, 0.23 * scale);
    var armW = mpx(pxPerM, ARM_W_M);
    var swing = Math.sin(actor.phase) * mpx(pxPerM, 0.12);
    var step = Math.sin(actor.phase) * mpx(pxPerM, 0.11);
    ctx.save();
    ctx.rotate(actor.ang);
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.beginPath();
    ctx.ellipse(0.25, 0.35, shoulder * 0.55, depth * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = actor.skin;
    ctx.beginPath();
    ctx.ellipse(mpx(pxPerM, 0.08) + step, -mpx(pxPerM, 0.075), mpx(pxPerM, 0.12), mpx(pxPerM, 0.048), 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(mpx(pxPerM, 0.08) - step, mpx(pxPerM, 0.075), mpx(pxPerM, 0.12), mpx(pxPerM, 0.048), -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = actor.suit;
    ctx.beginPath();
    ctx.ellipse(-mpx(pxPerM, 0.01), 0, depth * 0.78, shoulder * 0.50, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = actor.skin;
    limb(-mpx(pxPerM, 0.01), -shoulder * 0.48, -mpx(pxPerM, 0.01) + swing, -shoulder * 0.50, armW);
    limb(-mpx(pxPerM, 0.01), shoulder * 0.48, -mpx(pxPerM, 0.01) - swing, shoulder * 0.50, armW);

    drawHead(mpx(pxPerM, 0.045), 0, pxPerM, actor.skin, false);
    ctx.restore();
  }

  function drawPerson(actor, pxPerM) {
    ctx.save();
    var pos = actorScreen(actor);
    if (!pos) {
      ctx.restore();
      return;
    }
    var c = canvasPoint(pos.x, pos.y);
    ctx.translate(c.x, c.y);
    if (actor.kind === "walk") drawWalker(actor, pxPerM);
    else if (actor.kind === "float") drawLounger(actor, pxPerM);
    else drawSwimmer(actor, pxPerM);
    ctx.restore();
  }

  function drawFloatie(actor, pxPerM) {
    var size = (actor.floatKind === "lounger" ? 1.85 : 1.35) * pxPerM;
    var pos = actorScreen(actor);
    if (!pos) return;
    var c = canvasPoint(pos.x, pos.y);
    ctx.save();
    ctx.translate(c.x, c.y + Math.sin(actor.bob) * pxPerM * 0.018);
    ctx.rotate(actor.ang);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.beginPath();
    ctx.ellipse(0.4, 0.5, size * 0.52, size * 0.34, 0, 0, Math.PI * 2);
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
      ctx.strokeStyle = "#f2a0b8";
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
    drawPerson(actor, pxPerM);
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
      if (a.kind === "float") drawFloatie(a, pxPerM);
      else drawPerson(a, pxPerM);
    }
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
      if (oldF && oldF.w >= 10 && oldF.h >= 10 && (Math.abs(oldF.w - r.width) > 0.2 || Math.abs(oldF.h - r.height) > 0.2)) {
        a.lx *= r.width / oldF.w;
        a.ly *= r.height / oldF.h;
        if (a.target && a.space === "pool") {
          a.target = {
            x: a.target.x * r.width / oldF.w,
            y: a.target.y * r.height / oldF.h,
            dive: a.target.dive
          };
        }
      }
      if (!pointInPoly(a.lx, a.ly, newP.framePoly)) {
        var pt = randomInPoly(newP.framePoly, newP.frameBounds);
        a.lx = pt.x;
        a.ly = pt.y;
      }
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

  function inspect() {
    refreshCache(false);
    var sr = stageRect();
    return {
      canvasParent: canvas && canvas.parentNode ? canvas.parentNode.id : null,
      canvasPosition: canvas ? getComputedStyle(canvas).position : null,
      canvasWin: canvasWin,
      walkers: walkerCount(),
      actors: actors.map(function (a) {
        var pos = actorScreen(a);
        var pool = a.poolId ? poolById(a.poolId) : null;
        var rect = pool ? pool.frame.getBoundingClientRect() : null;
        return {
          kind: a.kind,
          space: a.space,
          poolId: a.poolId,
          lx: a.lx,
          ly: a.ly,
          gx: a.gx,
          gy: a.gy,
          screenX: pos ? pos.x : null,
          screenY: pos ? pos.y : null,
          walkMps: a.walkMps,
          swimMps: a.swimMps,
          floatMps: a.floatMps,
          pxPerM: poolScale(a),
          poolRect: rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null,
          offsetX: rect && pos ? pos.x - rect.left : null,
          offsetY: rect && pos ? pos.y - rect.top : null,
          stageX: pos ? pos.x - sr.left : null,
          stageY: pos ? pos.y - sr.top : null
        };
      })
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
