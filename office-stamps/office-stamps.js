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
  function fill(sel, values) {
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v; o.textContent = v.toUpperCase();
      sel.appendChild(o);
    });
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
  function card(s, i) {
    var open = openId === s.id;
    var el = document.createElement('article');
    el.className = 'os-card' + (open ? ' open' : '');
    el.dataset.id = s.id;
    el.innerHTML =
      '<button type="button" class="os-hit" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="panel-' + esc(s.id) + '">' +
      '<span class="os-stage"><img class="os-ink" src="' + esc(s.img) + '" alt="' + esc(s.wording) + '" width="' + s.w + '" height="' + s.h + '" loading="lazy" style="--a:' + s.display_angle_deg + 'deg"></span>' +
      '<span class="os-cap"><span class="os-w">' + esc(s.wording) + '</span><span class="os-n">' + String(i + 1).padStart(3, '0') + '</span></span>' +
      '</button>' + (open ? panel(s) : '');
    return el;
  }
  function render() {
    var terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    var list = stamps.filter(function (s) {
      if (cat.value && s.category !== cat.value) return false;
      if (shape.value && s.shape !== shape.value) return false;
      var h = hay(s);
      return terms.every(function (t) { return h.indexOf(t) !== -1; });
    });
    grid.innerHTML = '';
    list.forEach(function (s) { grid.appendChild(card(s, stamps.indexOf(s))); });
    count.textContent = list.length + ' / ' + stamps.length + ' IMPRESSIONS';
    none.hidden = list.length !== 0;
  }
  grid.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    var btn = e.target.closest('.os-hit');
    if (!btn) return;
    var id = btn.parentElement.dataset.id;
    openId = openId === id ? null : id;
    render();
    var again = grid.querySelector('.os-card[data-id="' + id + '"] .os-hit');
    if (again) again.focus({ preventScroll: true });
  });
  // The download attribute does not force downloads across origins.
  // Fetch as a blob where the storage worker allows this site's origin.
  var pending = {};
  grid.addEventListener('click', function (e) {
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

  q.addEventListener('input', render);
  cat.addEventListener('change', render);
  shape.addEventListener('change', render);

  fetch('data/stamps.json?v=20261230b').then(function (r) { return r.json(); }).then(function (data) {
    stamps = data;
    fill(cat, Array.from(new Set(data.map(function (s) { return s.category; }))).sort());
    fill(shape, Array.from(new Set(data.map(function (s) { return s.shape; }))).sort());
    document.getElementById('os-total').textContent = data.length;
    render();
  }).catch(function () {
    none.hidden = false;
    none.textContent = 'RECORD NOT LOADED.';
  });
})();
