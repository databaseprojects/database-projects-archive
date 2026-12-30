(function () {
  var grid = document.getElementById('os-grid');
  var q = document.getElementById('os-q');
  var cat = document.getElementById('os-cat');
  var shape = document.getElementById('os-shape');
  var setSel = document.getElementById('os-set');
  var SETS = [['matthews', 'Matthews, 1914'], ['cia', 'CIA reading room'], ['canada', 'Canada Post Office, 1951']];
  var count = document.getElementById('os-count');
  var none = document.getElementById('os-none');
  var stamps = [];
  var openId = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hay(s) {
    return [s.wording, s.category, s.shape, s.issuer, s.ink, s.date, s.catalogue_no, 'p. ' + s.page, (s.keywords || []).join(' '), setLabel(s)].join(' ').toLowerCase();
  }
  function setLabel(s) {
    for (var i = 0; i < SETS.length; i++) if (SETS[i][0] === s.set) return SETS[i][1];
    return '';
  }
  function fillSets() {
    setSel.innerHTML = '';
    var all = document.createElement('option');
    all.value = '';
    all.textContent = 'All';
    setSel.appendChild(all);
    SETS.forEach(function (pair) {
      if (!stamps.some(function (s) { return s.set === pair[0]; })) return;
      var o = document.createElement('option');
      o.value = pair[0];
      o.textContent = pair[1];
      setSel.appendChild(o);
    });
    setSel.resetFilter = function () { setSel.value = ''; };
  }
  function fill(select, values) {
    select.innerHTML = '';
    var all = document.createElement('option');
    all.value = '';
    all.textContent = 'All';
    select.appendChild(all);
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v;
      o.textContent = v;
      select.appendChild(o);
    });
    select.resetFilter = function () { select.value = ''; };
  }
  function panel(s) {
    var src = s.source;
    return '<div class="os-panel" id="panel-' + esc(s.id) + '">' +
      '<div><h2>' + (s.wording ? esc(s.wording) : '<span class="os-untranscribed">NO READABLE OCR TEXT</span>') + '</h2>' +
      (s.wording_source === 'OCR' ? '<p class="os-ocr-note">OCR TEXT</p>' : '') +
      '<dl>' +
      '<dt>Category</dt><dd>' + esc(s.category) + '</dd>' +
      '<dt>Source</dt><dd>' + esc(src.title) + '</dd>' +
      '<dt>Date</dt><dd>' + esc(s.date) + '</dd>' +
      '<dt>Link</dt><dd><a href="' + esc(src.page_url) + '" target="_blank" rel="noopener">Internet Archive, p. ' + esc(s.page) + '</a> · <a href="' + esc(src.url) + '" target="_blank" rel="noopener">' + (s.set === 'canada' ? 'volume record' : 'catalogue record') + '</a></dd>' +
      '</dl>' +
      '<div class="os-dl">' +
      '<a href="' + esc(s.png) + '" download>PNG</a>' +
      '<a href="' + esc(s.svg) + '" download="' + esc(s.id + '.svg') + '"' + (/^https?:/.test(s.svg) ? ' data-remote' : '') + '>SVG</a>' +
      '</div></div></div>';
  }
  var filtered = [];
  var cards = {};
  var viewer = document.createElement('div');
  var lastWidth = 0;
  var returnId = null;
  var baseHeight = 0;
  var zTop = 30;
  var TABLE_KEY = 'office-stamps-table';
  var SIZE_KEY = 'office-stamps-size';
  var slider = document.getElementById('os-size');
  var shuffleButton = document.getElementById('os-shuffle');
  var table = { order: null, seeds: {}, moved: {} };
  var desktopSize = 1;

  function isPhone() { return window.matchMedia('(max-width: 640px)').matches; }
  function reducedMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(v, Math.max(lo, hi))); }
  function bandName() { return isPhone() ? 'phone' : 'desk'; }
  try {
    var savedTable = JSON.parse(localStorage.getItem(TABLE_KEY) || 'null');
    if (savedTable && typeof savedTable === 'object') {
      table.order = Array.isArray(savedTable.order) ? savedTable.order : null;
      table.seeds = savedTable.seeds && typeof savedTable.seeds === 'object' ? savedTable.seeds : {};
      table.moved = savedTable.moved && typeof savedTable.moved === 'object' ? savedTable.moved : {};
    }
    var savedSize = parseFloat(localStorage.getItem(SIZE_KEY));
    if (savedSize >= 0.5 && savedSize <= 1.5) desktopSize = savedSize;
  } catch (e) {}
  var size = isPhone() ? 1 : desktopSize;
  function saveTable() {
    try { localStorage.setItem(TABLE_KEY, JSON.stringify(table)); } catch (e) {}
  }

  viewer.id = 'os-viewer';
  viewer.className = 'os-viewer';
  viewer.hidden = true;
  viewer.tabIndex = -1;
  viewer.setAttribute('role', 'dialog');
  viewer.setAttribute('aria-modal', 'false');
  viewer.setAttribute('aria-label', 'Office Stamps');
  viewer.innerHTML =
    '<div class="os-viewer-inner">' +
    '<div class="os-viewer-bar">' +
      '<button type="button" class="os-nav" data-viewer-step="-1" aria-label="Previous impression">← PREV</button>' +
      '<span class="os-viewer-count" aria-live="polite"></span>' +
      '<div class="os-viewer-actions">' +
        '<button type="button" class="os-nav" data-viewer-step="1" aria-label="Next impression">NEXT →</button>' +
        '<button type="button" class="os-nav os-close" aria-label="Close">×</button>' +
      '</div>' +
    '</div>' +
    '<div class="os-viewer-info"></div>' +
    '</div>';
  grid.appendChild(viewer);

  function seedFor(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function randomFor(text) {
    var a = seedFor('office-stamps-1914:' + text);
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function label(s) {
    if (s.wording) return s.wording_source === 'OCR' ? s.wording + ' (OCR text)' : s.wording;
    return (setLabel(s) || 'Office stamp') + ', p. ' + s.page;
  }
  function card(s, i) {
    var el = document.createElement('article');
    el.className = 'os-card';
    el.dataset.id = s.id;
    el.innerHTML =
      '<button type="button" class="os-hit" aria-haspopup="dialog" aria-expanded="false" aria-controls="os-viewer" aria-label="' + esc(label(s)) + '">' +
      '<span class="os-stage"><img class="os-ink" draggable="false" decoding="async" data-src="' + esc(s.img) + '" alt="' + esc(label(s)) + '" width="' + s.w + '" height="' + s.h + '" style="--a:' + s.display_angle_deg + 'deg"></span>' +
      '<span class="os-cap"><span class="os-w">' + esc(s.wording) + '</span><span class="os-n">' + String(i + 1).padStart(3, '0') + '</span></span>' +
      '</button>';
    return el;
  }

  function overlap(a, b) {
    var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    var h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  }

  function record(id) {
    var el = cards[id];
    return {
      x: el.offsetLeft / grid.clientWidth,
      y: el.offsetTop,
      size: size,
      z: parseInt(el.style.zIndex, 10) || 2
    };
  }

  function layout() {
    var W = grid.clientWidth;
    if (!W) return;
    lastWidth = W;
    var mobile = W < 560;
    var baseCols = mobile ? (W < 300 ? 2 : 3) : W < 850 ? 3 : 4;
    var cols = Math.max(1, Math.round(baseCols / size));
    // Use one common scale so the impressions retain their relative sizes.
    var scale = Math.min((W / baseCols) / 490, mobile ? 0.32 : 0.60) * size;
    var placed = [];
    var margin = mobile ? 4 : 12;
    var gap = mobile ? 8 : 18;
    var saved = table.moved[bandName()] || {};

    function clear(a, b) {
      if (a.x >= b.x + b.w + gap || b.x >= a.x + a.w + gap ||
          a.y >= b.y + b.h + gap || b.y >= a.y + a.h + gap) return true;
      if (!a.light) return false;
      return overlap(a, b) <= Math.min(a.w * a.h, b.w * b.h) * 0.06;
    }

    var generatedBottom = 0;
    filtered.forEach(function (s, i) {
      var seed = table.seeds[s.id];
      var rnd = randomFor(seed ? s.id + ':' + seed : s.id);
      var rx = rnd(), ry = rnd(), rz = rnd();
      var light = rnd() < 0.2;
      var iw = s.w * scale, ih = s.h * scale;
      var maxImage = Math.min(W - margin * 2 - 12, (mobile ? W * 0.62 : W * 0.38) * Math.max(1, size));
      var fit = Math.min(1, maxImage / iw, ((mobile ? 175 : 360) * Math.max(1, size)) / ih);
      iw *= fit; ih *= fit;
      var angle = Math.abs(Number(s.display_angle_deg) || 0) * Math.PI / 180;
      var w = Math.max(44, Math.ceil(iw * Math.cos(angle) + ih * Math.sin(angle)) + 2);
      var h = Math.max(44, Math.ceil(iw * Math.sin(angle) + ih * Math.cos(angle)) + 2);
      w = Math.min(w, W - margin * 2);

      var best = null;
      var candidates = [];
      var span = Math.max(0, W - margin * 2 - w);
      for (var c = 0; c < cols * 3; c++) {
        candidates.push(margin + span * ((c + 0.15 + 0.7 * rnd()) / (cols * 3)));
      }
      var floor = 0;
      if (placed.length > cols) floor = placed[placed.length - cols].y;
      var minY = margin;
      if (i >= cols * 2) minY = Math.max(margin, floor - (mobile ? 55 : 110));
      var recent = placed.slice(-Math.max(16, cols * 6));

      candidates.forEach(function (x) {
        var a = { x: x, y: minY, w: w, h: h, light: light };
        var y = minY;
        var stepY = mobile ? 4 : 6;
        var guard = 0;
        while (guard++ < 3000) {
          a.y = y;
          var ok = true;
          for (var j = 0; j < recent.length; j++) {
            if (!clear(a, recent[j])) {
              ok = false;
              if (!light) y = Math.max(y + 1, Math.ceil(recent[j].y + recent[j].h + gap));
              else y += stepY;
              break;
            }
          }
          if (ok) break;
        }
        a.y = y;
        var target = (i % cols + 0.5) / cols;
        var centre = (x + w / 2) / W;
        var score = y + Math.abs(centre - target) * (mobile ? 38 : 90)
          + Math.abs(centre - rx) * (mobile ? 12 : 28);
        if (!best || score < best.score) best = { x: x, y: y, light: light, score: score };
      });

      var p = {
        x: Math.round(clamp(best.x, margin, W - margin - w)),
        y: Math.round(best.y + ry * (mobile ? 10 : 20)),
        w: w, h: h, light: light
      };
      placed.push(p);
      generatedBottom = Math.max(generatedBottom, p.y + p.h);

      var el = cards[s.id];
      var x = p.x, y = p.y;
      var z = 2 + Math.floor(rz * 4);
      var moved = saved[s.id];
      if (moved && filtered.length === stamps.length) {
        x = moved.x * W;
        y = moved.y * size / (moved.size || 1);
        z = moved.z || z;
        if (z >= zTop) zTop = z + 1;
      }
      el.style.width = p.w + 'px';
      el.style.height = p.h + 'px';
      el.style.zIndex = String(z);
      el.style.left = Math.round(clamp(x, 0, W - w)) + 'px';
      el.style.top = Math.round(Math.max(0, y)) + 'px';
      var im = el.querySelector('img');
      im.style.width = iw.toFixed(2) + 'px';
      im.style.height = ih.toFixed(2) + 'px';
    });
    baseHeight = placed.length ? Math.ceil(generatedBottom + margin) : 0;
    fitGrid();
    if (openId) positionViewer(false);
  }

  var imgObserver = null;
  function loadImg(im) {
    if (!im || !im.dataset.src) return;
    im.src = im.dataset.src;
    im.removeAttribute('data-src');
    if (imgObserver) imgObserver.unobserve(im);
  }
  function watchImages() {
    var imgs = grid.querySelectorAll('img[data-src]');
    if (!('IntersectionObserver' in window)) {
      imgs.forEach(loadImg);
      return;
    }
    imgObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) loadImg(en.target); });
    }, { rootMargin: '800px 0px' });
    imgs.forEach(function (im) { imgObserver.observe(im); });
  }
  function fitGrid() {
    var bottom = 0;
    filtered.forEach(function (s) {
      var el = cards[s.id];
      bottom = Math.max(bottom, el.offsetTop + el.offsetHeight);
    });
    grid.style.height = filtered.length
      ? Math.max(baseHeight, Math.ceil(bottom + (grid.clientWidth < 560 ? 4 : 12))) + 'px'
      : '0px';
  }

  function render(initial) {
    var terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    filtered = stamps.filter(function (s) {
      if (setSel.value && s.set !== setSel.value) return false;
      if (cat.value && s.category !== cat.value) return false;
      if (shape.value && s.shape !== shape.value) return false;
      var h = hay(s);
      return terms.every(function (t) { return h.indexOf(t) !== -1; });
    });
    if (table.order) {
      var order = {};
      table.order.forEach(function (id, i) { order[id] = i; });
      filtered.sort(function (a, b) {
        var x = Object.prototype.hasOwnProperty.call(order, a.id) ? order[a.id] : stamps.length;
        var y = Object.prototype.hasOwnProperty.call(order, b.id) ? order[b.id] : stamps.length;
        return x - y;
      });
    }
    var matches = {};
    filtered.forEach(function (s) { matches[s.id] = true; });
    stamps.forEach(function (s) { cards[s.id].hidden = !matches[s.id]; });
    document.getElementById('os-clear-search').hidden = !q.value;
    count.textContent = filtered.length + ' / ' + stamps.length + ' IMPRESSIONS';
    none.hidden = filtered.length !== 0;
    if (openId && !matches[openId]) {
      hideViewer(true);
      history.replaceState(null, '', location.pathname + location.search);
    }
    layout();
  }

  function indexOfId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
    return -1;
  }
  function hashId() {
    var h = location.hash.slice(1);
    if (h.indexOf('stamp-') !== 0) return null;
    try { h = decodeURIComponent(h.slice(6)); } catch (e) { return null; }
    return cards[h] ? h : null;
  }
  var backPending = false;
  var queuedId = null;
  var backTimer = null;
  function finishBack() {
    if (!backPending) return;
    backPending = false;
    clearTimeout(backTimer);
    if (queuedId && openId === queuedId) {
      var id = queuedId;
      queuedId = null;
      history.pushState({ osViewer: true }, '', location.pathname + location.search + '#stamp-' + encodeURIComponent(id));
    }
    queuedId = null;
  }
  function setHash(id, push) {
    if (backPending) { queuedId = id; return; }
    var url = location.pathname + location.search + '#stamp-' + encodeURIComponent(id);
    if (push) history.pushState({ osViewer: true }, '', url);
    else history.replaceState(history.state, '', url);
  }
  function positionViewer(opening) {
    if (!openId || !cards[openId]) return;
    var el = cards[openId];
    var im = el.querySelector('img');
    var gr = grid.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var vh = window.innerHeight;
    var phone = isPhone();
    var iw = parseFloat(im.style.width) || el.offsetWidth;
    var ih = parseFloat(im.style.height) || el.offsetHeight;
    var angle = (Number(stamps[indexOfId(stamps, openId)].display_angle_deg) || 0) * 0.35;
    var rad = Math.abs(angle) * Math.PI / 180;
    var bw = iw * Math.cos(rad) + ih * Math.sin(rad);
    var bh = iw * Math.sin(rad) + ih * Math.cos(rad);
    var zoom = phone ? 1.8 : 1.7;
    // Include the lifted stamp's white sheet when keeping it inside the viewport.
    bw = Math.max(bw, el.offsetWidth + 4);
    zoom = Math.min(zoom, (vw - 24) / Math.max(1, bw));
    zoom = Math.min(zoom, (vh * (phone ? 0.46 : 0.58)) / Math.max(1, bh));
    zoom = Math.max(1, zoom);

    var cx = el.offsetLeft + el.offsetWidth / 2;
    var cy = el.offsetTop + el.offsetHeight / 2;
    var w = bw * zoom, h = bh * zoom;
    var leftLimit = 8 - gr.left;
    var rightLimit = vw - 8 - gr.left;
    var tx = clamp(cx, leftLimit + w / 2, rightLimit - w / 2);
    var ty = Math.max(cy, h / 2);
    el.style.setProperty('--zoom', zoom.toFixed(3));
    el.style.setProperty('--dx', (tx - cx).toFixed(1) + 'px');
    el.style.setProperty('--dy', (ty - cy).toFixed(1) + 'px');

    var cw = phone ? vw - 24 : 320;
    viewer.style.width = cw + 'px';
    var ch = viewer.offsetHeight;
    var sheetW = Math.max(w, (el.offsetWidth + 4) * zoom);
    var sheetH = Math.max(h, (el.offsetHeight + 4) * zoom);
    var top = ty - sheetH / 2, bottom = ty + sheetH / 2;
    var left = tx - sheetW / 2, right = tx + sheetW / 2;
    var x = phone ? 12 - gr.left : clamp(tx - cw / 2, leftLimit + 4, rightLimit - cw - 4);
    var y = bottom;
    var place = 'below';

    if (!phone) {
      if (opening) {
        var viewTop = -gr.top;
        var viewBottom = vh - gr.top;
        var belowRoom = viewBottom - bottom;
        var aboveRoom = top - viewTop;
        var visible = bottom > viewTop && top < viewBottom;
        var canAbove = top - ch >= -gr.top - window.scrollY + 8;
        if (!visible || belowRoom >= ch + 8) place = 'below';
        else if (canAbove && aboveRoom >= ch + 8 && top - ch >= 0) place = 'above';
        else if (right + cw <= rightLimit) place = 'right';
        else if (left - cw >= leftLimit) place = 'left';
        else if (canAbove && aboveRoom > belowRoom) place = 'above';
      } else {
        place = viewer.dataset.place || 'below';
      }
      if (place === 'above') y = top - ch;
      if (place === 'right' || place === 'left') {
        x = place === 'right' ? right : left - cw;
        y = clamp(cy - 24, -gr.top + 8, vh - gr.top - ch - 8);
        y = clamp(y, top - ch / 2, bottom);
      }
    }
    x = clamp(x, leftLimit, rightLimit - cw);
    viewer.dataset.place = place;
    viewer.style.left = Math.round(x) + 'px';
    viewer.style.top = Math.round(y) + 'px';
    fitGrid();
    var needed = Math.ceil(Math.max(bottom, y + ch) + 12);
    if (needed > parseFloat(grid.style.height || '0')) grid.style.height = needed + 'px';
  }

  function bringIntoView() {
    if (!openId) return;
    var el = cards[openId];
    var gr = grid.getBoundingClientRect();
    var im = el.querySelector('img');
    var angle = (Number(stamps[indexOfId(stamps, openId)].display_angle_deg) || 0) * 0.35 * Math.PI / 180;
    var zoom = parseFloat(el.style.getPropertyValue('--zoom')) || 1;
    var iw = parseFloat(im.style.width) || 0, ih = parseFloat(im.style.height) || 0;
    var h = (iw * Math.abs(Math.sin(angle)) + ih * Math.abs(Math.cos(angle))) * zoom;
    var top = gr.top + el.offsetTop + el.offsetHeight / 2 + (parseFloat(el.style.getPropertyValue('--dy')) || 0) - h / 2;
    var bottom = top + h;
    var cardTop = gr.top + viewer.offsetTop;
    var cardBottom = cardTop + viewer.offsetHeight;
    var groupTop = Math.min(top, cardTop);
    var groupBottom = Math.max(bottom, cardBottom);
    var vh = window.innerHeight;
    var dy = 0;
    if (groupBottom - groupTop <= vh - 16) {
      if (groupTop < 8) dy = groupTop - 8;
      else if (groupBottom > vh - 8) dy = groupBottom - vh + 8;
    } else {
      if (cardBottom > vh - 8) dy = cardBottom - vh + 8;
      if (cardTop - dy < 8) dy = cardTop - 8;
    }
    if (Math.abs(dy) > 1) {
      window.scrollBy({ top: dy, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  }

  function resetStamp(id) {
    if (!id || !cards[id]) return;
    var el = cards[id];
    el.classList.remove('open');
    el.querySelector('.os-hit').setAttribute('aria-expanded', 'false');
    el.style.removeProperty('--zoom');
    el.style.removeProperty('--dx');
    el.style.removeProperty('--dy');
  }

  function showViewer(id, options) {
    options = options || {};
    var s = stamps[indexOfId(stamps, id)];
    if (!s) return;
    if (indexOfId(filtered, id) < 0) {
      q.value = ''; cat.resetFilter(); shape.resetFilter(); setSel.resetFilter();
      render();
    }
    if (openId && openId !== id) resetStamp(openId);
    if (viewer.hidden) returnId = id;
    openId = id;
    var el = cards[id];
    loadImg(el.querySelector('img'));
    // Keep the card next to its stamp in the keyboard order.
    el.after(viewer);
    el.classList.add('open');
    el.querySelector('.os-hit').setAttribute('aria-expanded', 'true');
    var idx = indexOfId(filtered, id);
    var info = viewer.querySelector('.os-viewer-info');
    info.innerHTML = panel(s);
    viewer.setAttribute('aria-labelledby', 'os-viewer-title');
    info.querySelector('h2').id = 'os-viewer-title';
    viewer.querySelector('.os-viewer-count').textContent = (idx + 1) + ' / ' + filtered.length;
    viewer.querySelector('[data-viewer-step="-1"]').disabled = idx <= 0;
    viewer.querySelector('[data-viewer-step="1"]').disabled = idx >= filtered.length - 1;
    viewer.hidden = false;
    positionViewer(true);
    var inner = viewer.querySelector('.os-viewer-inner');
    inner.classList.remove('os-emerge');
    void inner.offsetWidth;
    inner.classList.add('os-emerge');
    if (options.focus) viewer.focus({ preventScroll: true });
    bringIntoView();
  }

  function hideViewer(keepFocus) {
    var id = openId || returnId;
    var focusInside = viewer.contains(document.activeElement);
    viewer.hidden = true;
    openId = null;
    resetStamp(id);
    if (id && cards[id] && !cards[id].hidden && !keepFocus && focusInside) {
      cards[id].querySelector('.os-hit').focus({ preventScroll: true });
    }
    if (stamps.length) fitGrid();
  }

  function closeViewer(keepFocus) {
    if (viewer.hidden) return;
    hideViewer(keepFocus);
    queuedId = null;
    if (history.state && history.state.osViewer) {
      backPending = true;
      history.back();
      clearTimeout(backTimer);
      backTimer = setTimeout(function () {
        if (backPending) {
          history.replaceState(null, '', location.pathname + location.search);
          finishBack();
        }
      }, 1000);
    } else {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  function step(delta) {
    if (viewer.hidden) return;
    var idx = indexOfId(filtered, openId);
    var next = idx + delta;
    if (idx < 0 || next < 0 || next >= filtered.length) return;
    var label = document.activeElement && document.activeElement.getAttribute('data-viewer-step');
    setHash(filtered[next].id, false);
    showViewer(filtered[next].id);
    if (label != null) {
      var b = viewer.querySelector('[data-viewer-step="' + label + '"]');
      if (b && !b.disabled) b.focus({ preventScroll: true });
      else viewer.querySelector('.os-close').focus({ preventScroll: true });
    }
  }

  function syncHash() {
    if (backPending) {
      if (!queuedId) {
        finishBack();
      } else {
        finishBack();
        return;
      }
    }
    var id = hashId();
    if (id) {
      if (viewer.hidden || openId !== id) showViewer(id);
    } else if (!viewer.hidden) hideViewer();
  }

  var drag = null;
  var skipClick = false;
  var skipTimer = null;

  grid.addEventListener('pointerdown', function (e) {
    var btn = e.target.closest('.os-hit');
    if (!btn || (e.button != null && e.button !== 0) || e.isPrimary === false) return;
    var el = btn.parentElement;
    clearTimeout(skipTimer);
    skipClick = false;
    drag = {
      el: el, id: el.dataset.id, pid: e.pointerId,
      x0: e.clientX, y0: e.clientY, scroll0: window.scrollY,
      left: el.offsetLeft, top: el.offsetTop, moved: false
    };
  });

  document.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.pid) return;
    var dx = e.clientX - drag.x0;
    var dy = e.clientY - drag.y0 + (window.scrollY - drag.scroll0);
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.x0) < 5 && Math.abs(e.clientY - drag.y0) < 5) return;
      drag.moved = true;
      closeViewer(true);
      drag.el.getAnimations && drag.el.getAnimations().forEach(function (a) { a.cancel(); });
      drag.el.classList.add('fp-dragging');
      zTop++;
      drag.el.style.zIndex = String(zTop);
      try { drag.el.setPointerCapture(e.pointerId); } catch (err) {}
    }
    e.preventDefault();
    var x = clamp(drag.left + dx, 0, grid.clientWidth - drag.el.offsetWidth);
    var y = Math.max(0, drag.top + dy);
    drag.el.style.left = Math.round(x) + 'px';
    drag.el.style.top = Math.round(y) + 'px';
    var needed = Math.ceil(y + drag.el.offsetHeight + 12);
    if (needed > parseFloat(grid.style.height || '0')) grid.style.height = needed + 'px';
  });

  function endDrag(e) {
    if (!drag || (e.pointerId != null && e.pointerId !== drag.pid)) return;
    var d = drag;
    drag = null;
    if (!d.moved) return;
    d.el.classList.remove('fp-dragging');
    try { if (d.el.hasPointerCapture(d.pid)) d.el.releasePointerCapture(d.pid); } catch (err) {}
    var band = bandName();
    if (filtered.length === stamps.length) {
      if (!table.moved[band] || !Object.keys(table.moved[band]).length) {
        table.moved[band] = {};
        filtered.forEach(function (s) { table.moved[band][s.id] = record(s.id); });
      }
    } else if (!table.moved[band]) {
      table.moved[band] = {};
    }
    table.moved[band][d.id] = record(d.id);
    saveTable();
    fitGrid();
    skipClick = true;
    clearTimeout(skipTimer);
    skipTimer = setTimeout(function () { skipClick = false; }, 400);
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  grid.addEventListener('dragstart', function (e) {
    if (e.target.closest('.os-card')) e.preventDefault();
  });

  grid.addEventListener('click', function (e) {
    var el = e.target.closest('.os-card');
    if (!el) return;
    if (skipClick && e.detail !== 0) {
      e.preventDefault();
      e.stopPropagation();
      skipClick = false;
      return;
    }
    var id = el.dataset.id;
    if (openId !== id || viewer.hidden) {
      setHash(id, viewer.hidden);
      showViewer(id, { focus: e.detail === 0 });
    }
  });

  viewer.addEventListener('click', function (e) {
    if (e.target.closest('.os-close')) { closeViewer(); return; }
    var nav = e.target.closest('[data-viewer-step]');
    if (nav && !nav.disabled) step(Number(nav.getAttribute('data-viewer-step')));
  });

  document.addEventListener('click', function (e) {
    if (viewer.hidden || !e.target.isConnected) return;
    if (viewer.contains(e.target)) return;
    if (e.target.closest && e.target.closest('.os-card')) return;
    // Keep the selected impression open while changing its ink.
    if (e.target.closest && e.target.closest('.os-inkpick')) return;
    closeViewer(true);
  });

  document.addEventListener('keydown', function (e) {
    if (viewer.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      var id = openId;
      closeViewer();
      if (id && cards[id] && !cards[id].hidden) cards[id].querySelector('.os-hit').focus({ preventScroll: true });
      return;
    }
    if (e.shiftKey) return;
    var t = e.target;
    if (t && t.closest && t.closest('input, select, textarea, [contenteditable="true"], .os-inkpick')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  window.addEventListener('hashchange', syncHash);
  window.addEventListener('popstate', syncHash);

  function fillSlider() {
    slider.style.setProperty('--fp-p', ((size - 0.5) * 100).toFixed(2) + '%');
    if (Math.abs(parseFloat(slider.value) - size * 100) > 0.01) slider.value = String(Math.round(size * 100));
    slider.setAttribute('aria-valuetext', Math.round(size * 100) + '%');
  }
  var sizeFrame = 0;
  slider.addEventListener('input', function () {
    size = clamp(parseFloat(slider.value) / 100, 0.5, 1.5);
    fillSlider();
    if (!sizeFrame) sizeFrame = requestAnimationFrame(function () {
      sizeFrame = 0;
      if (stamps.length) layout();
    });
  });
  slider.addEventListener('change', function () {
    if (!isPhone()) {
      desktopSize = size;
      try { localStorage.setItem(SIZE_KEY, String(size)); } catch (e) {}
    }
  });
  fillSlider();

  shuffleButton.addEventListener('click', function () {
    if (filtered.length < 2 || (drag && drag.moved)) return;
    closeViewer(true);
    var before = new Map();
    filtered.forEach(function (s) {
      var el = cards[s.id];
      before.set(s.id, { x: el.offsetLeft, y: el.offsetTop });
    });
    var subset = filtered.map(function (s) { return s.id; });
    for (var i = subset.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var held = subset[i]; subset[i] = subset[j]; subset[j] = held;
    }
    var visible = {};
    subset.forEach(function (id) { visible[id] = true; });
    var all = table.order ? table.order.filter(function (id) { return cards[id]; }) : stamps.map(function (s) { return s.id; });
    var known = {};
    all.forEach(function (id) { known[id] = true; });
    stamps.forEach(function (s) { if (!known[s.id]) all.push(s.id); });
    var k = 0;
    table.order = all.map(function (id) { return visible[id] ? subset[k++] : id; });
    var seed = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    subset.forEach(function (id) {
      table.seeds[id] = seed;
      ['desk', 'phone'].forEach(function (band) {
        if (table.moved[band]) delete table.moved[band][id];
      });
    });
    saveTable();
    render();
    if (!reducedMotion()) filtered.forEach(function (s) {
      var el = cards[s.id];
      var from = before.get(s.id);
      if (el.animate && from) {
        el.getAnimations().forEach(function (a) { a.cancel(); });
        el.animate([
          { transform: 'translate(' + (from.x - el.offsetLeft) + 'px,' + (from.y - el.offsetTop) + 'px)' },
          { transform: 'translate(0,0)' }
        ], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
    });
  });

  function filterChanged() { render(); }
  q.addEventListener('input', filterChanged);
  cat.addEventListener('change', filterChanged);
  shape.addEventListener('change', filterChanged);
  setSel.addEventListener('change', filterChanged);
  document.getElementById('os-clear-search').addEventListener('click', function () {
    q.value = '';
    render();
    q.focus();
  });

  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      if (stamps.length && grid.clientWidth !== lastWidth) layout();
    }).observe(grid);
  } else {
    window.addEventListener('resize', function () {
      if (stamps.length && grid.clientWidth !== lastWidth) layout();
    });
  }

  // The download attribute does not force downloads across origins.
  // Fetch as a blob where the storage worker allows this site's origin.
  var pending = {};
  viewer.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-remote]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var remote = new URL(a.href, location.href);
    if (remote.origin === location.origin) return;
    if (location.hostname !== 'databaseprojects.ca' && location.hostname !== 'www.databaseprojects.ca') return;
    e.preventDefault();
    var href = remote.href;
    var filename = a.getAttribute('download');
    if (pending[href]) return;
    pending[href] = true;
    fetch(href).then(function (r) {
      if (!r.ok) throw new Error('Download failed: ' + r.status);
      return r.blob();
    }).then(function (blob) {
      var url = URL.createObjectURL(new Blob([blob], { type: 'application/octet-stream' }));
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }).catch(function () {
      location.href = href;
    }).finally(function () {
      delete pending[href];
    });
  });

  var inkPick = document.querySelector('.os-inkpick');
  var inkButtons = Array.prototype.slice.call(inkPick.querySelectorAll('[data-ink]'));
  function currentInk() {
    var ink = document.documentElement.getAttribute('data-os-ink') || 'black';
    return (ink === 'blue' || ink === 'red') ? ink : 'black';
  }
  function setInk(ink, save) {
    if (ink !== 'blue' && ink !== 'red') ink = 'black';
    document.documentElement.setAttribute('data-os-ink', ink);
    inkButtons.forEach(function (b) {
      var on = b.getAttribute('data-ink') === ink;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    if (save) {
      try { localStorage.setItem('office-stamps-ink', ink); } catch (e) {}
    }
  }
  inkButtons.forEach(function (b) {
    b.addEventListener('click', function () { setInk(b.getAttribute('data-ink'), true); });
  });
  inkPick.addEventListener('keydown', function (e) {
    var keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(e.key in keys) && e.key !== 'Home' && e.key !== 'End') return;
    var i = inkButtons.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    if (e.key === 'Home') i = 0;
    else if (e.key === 'End') i = inkButtons.length - 1;
    else i = (i + keys[e.key] + inkButtons.length) % inkButtons.length;
    setInk(inkButtons[i].getAttribute('data-ink'), true);
    inkButtons[i].focus();
  });
  setInk(currentInk(), false);

  fetch('data/stamps.json?v=20261230i').then(function (r) { return r.json(); }).then(function (data) {
    stamps = data;
    fillSets();
    fill(cat, Array.from(new Set(data.map(function (s) { return s.category; }))).sort());
    fill(shape, Array.from(new Set(data.map(function (s) { return s.shape; }))).sort());
    document.getElementById('os-total').textContent = data.length;
    stamps.forEach(function (s, i) {
      cards[s.id] = card(s, i);
      grid.appendChild(cards[s.id]);
    });
    watchImages();
    render();
    syncHash();
  }).catch(function () {
    none.hidden = false;
    none.textContent = 'RECORD NOT LOADED.';
  });
})();
