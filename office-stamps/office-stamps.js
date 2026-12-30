(function () {
  var grid = document.getElementById('os-grid');
  var q = document.getElementById('os-q');
  var cat = document.getElementById('os-cat');
  var shape = document.getElementById('os-shape');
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
    return [s.wording, s.category, s.shape, s.issuer, s.ink, s.date, s.catalogue_no, 'p. ' + s.page, (s.keywords || []).join(' ')].join(' ').toLowerCase();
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
      '<div><h2>' + esc(s.wording) + '</h2>' +
      '<dl>' +
      '<dt>Category</dt><dd>' + esc(s.category) + '</dd>' +
      '<dt>Shape</dt><dd>' + esc(s.shape) + '</dd>' +
      '<dt>Issuer</dt><dd>' + esc(s.issuer) + '</dd>' +
      '<dt>Ink</dt><dd>' + esc(s.ink) + '</dd>' +
      '<dt>Date</dt><dd>' + esc(s.date) + '</dd>' +
      '<dt>Angle as found</dt><dd>' + esc(s.display_angle_deg) + '&deg;</dd>' +
      '</dl>' +
      '<div class="os-dl">' +
      '<a href="' + esc(s.stl) + '" download="' + esc(s.id + '.stl') + '" data-stl>STL · 3D PRINT</a>' +
      '<a href="' + esc(s.png) + '" download>PNG</a>' +
      '<a href="' + esc(s.svg) + '" download>SVG</a>' +
      '</div>' +
      '<p class="os-tags">STL ' + esc((s.stl_mm || []).slice(0, 2).join(' × ')) + ' × ' + esc((s.stl_mm || [])[2]) + ' mm, mirrored relief.</p>' +
      '</div>' +
      '<div><h2>Source</h2><dl>' +
      '<dt>Document</dt><dd>' + esc(src.title) + '</dd>' +
      '<dt>Publisher</dt><dd>' + esc(src.publisher) + '</dd>' +
      '<dt>Date</dt><dd>' + esc(src.date) + '</dd>' +
      '<dt>Page</dt><dd>' + esc(src.page) + '</dd>' +
      '<dt>Impression</dt><dd>' + esc(src.kind) + '</dd>' +
      '<dt>Link</dt><dd><a href="' + esc(src.page_url) + '" target="_blank" rel="noopener">Internet Archive, p. ' + esc(s.page) + '</a> · <a href="' + esc(src.url) + '" target="_blank" rel="noopener">catalogue record</a></dd>' +
      '<dt>Rights</dt><dd>' + esc(src.basis) + '</dd>' +
      '</dl></div></div>';
  }
  var filtered = [];
  var cards = {};
  var viewer = document.createElement('dialog');
  var viewerImage = null;
  var lastWidth = 0;
  var returnId = null;
  var pointerStart = null;

  viewer.id = 'os-viewer';
  viewer.className = 'os-viewer';
  viewer.setAttribute('aria-label', 'Office Stamps');
  viewer.innerHTML =
    '<div class="os-viewer-bar">' +
      '<button type="button" class="os-nav" data-viewer-step="-1" aria-label="Previous impression">← PREV</button>' +
      '<span class="os-viewer-count" aria-live="polite"></span>' +
      '<div class="os-viewer-actions">' +
        '<button type="button" class="os-nav" data-viewer-step="1" aria-label="Next impression">NEXT →</button>' +
        '<button type="button" class="os-nav os-close" aria-label="Close">×</button>' +
      '</div>' +
    '</div>' +
    '<div class="os-viewer-body">' +
      '<div class="os-viewer-image"><img class="os-viewer-ink" alt=""></div>' +
      '<div class="os-viewer-info"></div>' +
    '</div>';
  document.body.appendChild(viewer);
  viewerImage = viewer.querySelector('.os-viewer-ink');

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

  function card(s, i) {
    var el = document.createElement('article');
    el.className = 'os-card';
    el.dataset.id = s.id;
    el.innerHTML =
      '<button type="button" class="os-hit" aria-haspopup="dialog" aria-controls="os-viewer" aria-label="' + esc(s.wording) + '">' +
      '<span class="os-stage"><img class="os-ink" src="' + esc(s.img) + '" alt="' + esc(s.wording) + '" width="' + s.w + '" height="' + s.h + '" loading="lazy" style="--a:' + s.display_angle_deg + 'deg;--os-mask:url(' + esc(s.img) + ')"></span>' +
      '<span class="os-cap"><span class="os-w">' + esc(s.wording) + '</span><span class="os-n">' + String(i + 1).padStart(3, '0') + '</span></span>' +
      '</button>';
    return el;
  }

  function overlap(a, b) {
    var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    var h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  }
  function core(a) {
    var w = Math.max(44, a.w * 0.58);
    var h = Math.max(44, a.h * 0.68);
    w = Math.min(w, a.w); h = Math.min(h, a.h);
    return { x: a.x + (a.w - w) / 2, y: a.y + (a.h - h) / 2, w: w, h: h };
  }
  function clear(a, b) {
    if (!overlap(a, b)) return true;
    if (overlap(core(a), b) || overlap(a, core(b))) return false;
    return overlap(a, b) <= Math.min(a.w * a.h, b.w * b.h) * 0.24;
  }

  function layout() {
    var W = grid.clientWidth;
    if (!W) return;
    lastWidth = W;
    var mobile = W < 560;
    var cols = mobile ? (W < 300 ? 2 : 3) : W < 850 ? 3 : 4;
    // Use one common scale so the impressions retain their relative sizes.
    var scale = Math.min((W / cols) / 490, mobile ? 0.32 : 0.60);
    var placed = [];
    var margin = mobile ? 4 : 12;

    filtered.forEach(function (s, i) {
      var rnd = randomFor(s.id);
      var rx = rnd(), ry = rnd(), rz = rnd();
      var iw = s.w * scale, ih = s.h * scale;
      var maxImage = Math.min(W - margin * 2 - 12, mobile ? W * 0.62 : W * 0.38);
      var fit = Math.min(1, maxImage / iw, (mobile ? 175 : 360) / ih);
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
      // Retain the original order roughly from left to right and top to bottom.
      var floor = 0;
      if (placed.length > cols) {
        floor = placed[placed.length - cols].y;
      }
      // Consider only recent impressions for speed; older ones are well above.
      var recent = placed.slice(-Math.max(12, cols * 5));
      // Starting height: never place above the current row's preceding band.
      var minY = margin;
      if (i >= cols * 2) {
        minY = Math.max(margin, floor - (mobile ? 55 : 110));
      }

      candidates.forEach(function (x, c) {
        var a = { x: x, y: minY, w: w, h: h };
        // Find the highest valid position by scanning downward in small steps.
        var y = minY;
        var step = mobile ? 4 : 6;
        var limit = recent.reduce(function (m, b) { return Math.max(m, b.y + b.h); }, minY) + 8;
        a.y = y;
        while (y < limit) {
          a.y = y;
          var ok = true;
          for (var j = 0; j < recent.length; j++) {
            if (!clear(a, recent[j])) { ok = false; break; }
          }
          if (ok) break;
          y += step;
        }
        a.y = y;
        var touches = recent.some(function (b) { return overlap(a, b) > 0; });
        var target = (i % cols + 0.5) / cols;
        var centre = (x + w / 2) / W;
        var score = y + Math.abs(centre - target) * (mobile ? 38 : 90)
          + Math.abs(centre - rx) * (mobile ? 12 : 28)
          - (touches ? (mobile ? 5 : 12) : 0);
        if (!best || score < best.score) best = { x: x, y: y, w: w, h: h, score: score };
      });

      // Fill a little of the remaining whitespace without covering another centre.
      var p = { x: Math.round(best.x), y: Math.round(best.y), w: w, h: h };
      var extra = Math.round(ry * (mobile ? 10 : 20));
      var shifted = { x: p.x, y: p.y + extra, w: w, h: h };
      if (placed.every(function (b) { return clear(shifted, b); })) p = shifted;
      p.x = Math.max(margin, Math.min(p.x, W - margin - p.w));
      p.x = Math.round(p.x);
      if (p.x + p.w > W - margin) p.x = Math.max(0, Math.floor(W - margin - p.w));

      placed.push(p);
      var el = cards[s.id];
      el.style.left = p.x + 'px';
      el.style.top = p.y + 'px';
      el.style.width = p.w + 'px';
      el.style.height = p.h + 'px';
      el.style.zIndex = String(2 + Math.floor(rz * 4));
      var im = el.querySelector('img');
      im.style.width = iw.toFixed(2) + 'px';
      im.style.height = ih.toFixed(2) + 'px';
    });
    var bottom = placed.reduce(function (m, p) { return Math.max(m, p.y + p.h); }, 0);
    grid.style.height = placed.length ? Math.ceil(bottom + margin) + 'px' : '0px';
  }

  function render(initial) {
    var terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    filtered = stamps.filter(function (s) {
      if (cat.value && s.category !== cat.value) return false;
      if (shape.value && s.shape !== shape.value) return false;
      var h = hay(s);
      return terms.every(function (t) { return h.indexOf(t) !== -1; });
    });
    var matches = {};
    filtered.forEach(function (s) { matches[s.id] = true; });
    stamps.forEach(function (s) { cards[s.id].hidden = !matches[s.id]; });
    document.getElementById('os-clear-search').hidden = !q.value;
    count.textContent = filtered.length + ' / ' + stamps.length + ' IMPRESSIONS';
    none.hidden = filtered.length !== 0;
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
  function setHash(id, push) {
    var url = location.pathname + location.search + '#stamp-' + encodeURIComponent(id);
    if (push) history.pushState({ osViewer: true }, '', url);
    else history.replaceState(history.state, '', url);
  }
  function lockPage(lock) {
    document.documentElement.classList.toggle('os-locked', lock);
  }

  function showViewer(id) {
    var s = stamps[indexOfId(stamps, id)];
    if (!s) return;
    if (indexOfId(filtered, id) < 0) {
      q.value = ''; cat.resetFilter(); shape.resetFilter();
      render();
    }
    if (openId && cards[openId]) {
      cards[openId].classList.remove('open');
      cards[openId].querySelector('.os-hit').setAttribute('aria-expanded', 'false');
    }
    openId = id;
    cards[id].classList.add('open');
    cards[id].querySelector('.os-hit').setAttribute('aria-expanded', 'true');
    var idx = indexOfId(filtered, id);
    viewerImage.src = s.img;
    viewerImage.style.setProperty('--os-mask', 'url(' + s.img + ')');
    viewerImage.alt = s.wording;
    viewerImage.width = s.w;
    viewerImage.height = s.h;
    // Keep relative proportions, while allowing each impression to be read clearly.
    var relative = Math.min(1, Math.max(0.72, 0.64 + Math.max(s.w / 850, s.h / 639) * 0.45));
    viewerImage.style.setProperty('--scale', relative.toFixed(3));
    var info = viewer.querySelector('.os-viewer-info');
    info.innerHTML = panel(s);
    viewer.setAttribute('aria-labelledby', 'os-viewer-title');
    info.querySelector('h2').id = 'os-viewer-title';
    viewer.querySelector('.os-viewer-count').textContent = (idx + 1) + ' / ' + filtered.length;
    viewer.querySelector('[data-viewer-step="-1"]').disabled = idx <= 0;
    viewer.querySelector('[data-viewer-step="1"]').disabled = idx >= filtered.length - 1;
    // Disabled buttons lose focus; keep keyboard focus inside the viewer.
    if (!viewer.open) {
      returnId = id;
      viewer.showModal();
      lockPage(true);
      viewer.querySelector('.os-close').focus({ preventScroll: true });
    } else if (document.activeElement && document.activeElement.disabled) {
      viewer.querySelector('.os-close').focus({ preventScroll: true });
    }
    viewer.querySelector('.os-viewer-body').scrollTop = 0;
    info.scrollTop = 0;
  }

  function hideViewer() {
    if (viewer.open) viewer.close();
    lockPage(false);
    var id = openId || returnId;
    if (id && cards[id]) {
      cards[id].classList.remove('open');
      var btn = cards[id].querySelector('.os-hit');
      btn.setAttribute('aria-expanded', 'false');
      openId = null;
      if (!cards[id].hidden) {
        btn.focus({ preventScroll: true });
        var r = btn.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) btn.scrollIntoView({ block: 'center', behavior: 'auto' });
      }
    }
    openId = null;
  }

  function closeViewer() {
    if (!viewer.open) return;
    hideViewer();
    if (history.state && history.state.osViewer) {
      history.back();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  function step(delta) {
    if (!viewer.open) return;
    var idx = indexOfId(filtered, openId);
    var next = idx + delta;
    if (idx < 0 || next < 0 || next >= filtered.length) return;
    setHash(filtered[next].id, false);
    showViewer(filtered[next].id);
  }

  function syncHash() {
    var id = hashId();
    if (id) {
      if (!viewer.open || openId !== id) showViewer(id);
    } else if (viewer.open) hideViewer();
  }

  grid.addEventListener('click', function (e) {
    var btn = e.target.closest('.os-hit');
    if (!btn) return;
    var id = btn.parentElement.dataset.id;
    setHash(id, true);
    showViewer(id);
  });

  viewer.addEventListener('click', function (e) {
    if (e.target === viewer) {
      var r = viewer.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeViewer();
      return;
    }
    if (e.target.closest('.os-close')) { closeViewer(); return; }
    var nav = e.target.closest('[data-viewer-step]');
    if (nav && !nav.disabled) step(Number(nav.getAttribute('data-viewer-step')));
  });
  viewer.addEventListener('cancel', function (e) {
    e.preventDefault();
    closeViewer();
  });
  document.addEventListener('keydown', function (e) {
    if (!viewer.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  viewer.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' || !e.isPrimary) { pointerStart = null; return; }
    if (e.target.closest('a,button')) { pointerStart = null; return; }
    pointerStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  viewer.addEventListener('pointerup', function (e) {
    if (!pointerStart || pointerStart.id !== e.pointerId) return;
    var dx = e.clientX - pointerStart.x;
    var dy = e.clientY - pointerStart.y;
    pointerStart = null;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  });
  viewer.addEventListener('pointercancel', function () { pointerStart = null; });
  viewerImage.addEventListener('dragstart', function (e) { e.preventDefault(); });

  window.addEventListener('hashchange', syncHash);
  window.addEventListener('popstate', syncHash);

  function filterChanged() { render(); }
  q.addEventListener('input', filterChanged);
  cat.addEventListener('change', filterChanged);
  shape.addEventListener('change', filterChanged);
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
    var a = e.target.closest('a[data-stl]');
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

  fetch('data/stamps.json?v=20261230f').then(function (r) { return r.json(); }).then(function (data) {
    stamps = data;
    fill(cat, Array.from(new Set(data.map(function (s) { return s.category; }))).sort());
    fill(shape, Array.from(new Set(data.map(function (s) { return s.shape; }))).sort());
    document.getElementById('os-total').textContent = data.length;
    stamps.forEach(function (s, i) {
      cards[s.id] = card(s, i);
      grid.appendChild(cards[s.id]);
    });
    render();
    syncHash();
  }).catch(function () {
    none.hidden = false;
    none.textContent = 'RECORD NOT LOADED.';
  });
})();
