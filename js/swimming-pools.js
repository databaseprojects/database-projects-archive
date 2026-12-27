/* Swimming Pools. Per-city folders listed in cities.json. */
(function () {
  var COL_KEY = "spZoomCols";
  var MIN = 5;
  var MAX = 30;
  var DEF = 6;
  var PHONE_MIN = 3;
  var PHONE_MAX = 30;
  var PHONE_DEF = 3;
  var GAP_KEEP_DESK = 16;
  var GAP_KEEP_PHONE = 6;
  var ASSET_V = "20261226trace37";
  var LOAD_CAP = 12;
  var LOAD_MARGIN = "250px 0px";
  var LOAD_MARGIN_PX = 250;
  var RETRY_MAX = 3;
  var stage = document.getElementById("sp-stage");
  var grid = document.getElementById("sp-grid");
  var countEl = document.getElementById("sp-count");
  var emptyEl = document.getElementById("sp-empty");
  var slider = document.getElementById("sp-zslider");
  var countryRow = document.getElementById("sp-countries");
  var cityRow = document.getElementById("sp-cities");
  var hoodRow = document.getElementById("sp-hoods");
  var tags = document.getElementById("sp-tags");

  var cities = [];
  var pools = [];
  var look = "colour";
  var country = "all";
  var city = "all";
  var hood = "all";
  var cols = DEF;
  var lb = null;
  var lbPool = null;
  var lbLook = "colour";
  var lbSwipe = null;
  var loadQueue = [];
  var loadActive = 0;
  var loadObserver = null;
  var nearIds = {};

  function asset(path) {
    return path + (path.indexOf("?") >= 0 ? "&" : "?") + "v=" + ASSET_V;
  }

  function phone() {
    return window.Shared ? Shared.isPhone() : window.matchMedia("(max-width: 767px)").matches;
  }

  function sliderEnds() {
    return phone() ? { min: PHONE_MIN, max: PHONE_MAX } : { min: MIN, max: MAX };
  }

  function clampCols(n) {
    var ends = sliderEnds();
    n = Math.round(+n);
    if (!(n >= ends.min && n <= ends.max)) n = defaultCols();
    return n;
  }

  function defaultCols() {
    return phone() ? PHONE_DEF : DEF;
  }

  function storedCols() {
    var n = null;
    try {
      var raw = localStorage.getItem(COL_KEY);
      if (raw) n = parseInt(raw, 10);
    } catch (e) {}
    if (n) return clampCols(n);
    return defaultCols();
  }

  function saveCols(n) {
    try { localStorage.setItem(COL_KEY, String(n)); } catch (e) {}
  }

  function fillSlider(n) {
    var ends = sliderEnds();
    slider.min = String(ends.min);
    slider.max = String(ends.max);
    slider.value = String(n);
    var t = (n - ends.min) / Math.max(1, ends.max - ends.min);
    slider.style.setProperty("--sp-p", (t * 100).toFixed(2) + "%");
    slider.title = phone() ? "Columns (3 – 30)" : "Columns (5 – 30)";
  }

  function applyGridGaps(n) {
    var keep = phone() ? GAP_KEEP_PHONE : GAP_KEEP_DESK;
    var maxN = phone() ? PHONE_MAX : MAX;
    if (n <= keep) {
      grid.style.removeProperty("--sp-gap-x");
      grid.style.removeProperty("--sp-gap-y");
      grid.removeAttribute("data-dense");
      return;
    }
    var t = (n - keep) / Math.max(1, maxN - keep);
    var col0 = 0.8;
    var row0 = 1.05;
    var col1 = phone() ? 0.0625 : 0.25;
    var row1 = phone() ? 0.125 : 0.35;
    var col = col0 + (col1 - col0) * t;
    var row = row0 + (row1 - row0) * t;
    grid.style.setProperty("--sp-gap-x", col.toFixed(4) + "rem");
    grid.style.setProperty("--sp-gap-y", row.toFixed(4) + "rem");
    grid.setAttribute("data-dense", "1");
  }

  function cityBySlug(slug) {
    for (var i = 0; i < cities.length; i++) if (cities[i].slug === slug) return cities[i];
    return null;
  }

  function visiblePools() {
    return pools.filter(function (pool) {
      if (country !== "all" && pool.country_code !== country) return false;
      if (city !== "all" && pool.city_slug !== city) return false;
      if (hood !== "all" && pool.neighbourhood_slug !== hood) return false;
      return true;
    });
  }

  function tagButton(label, attrs, on) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sp-tag" + (on ? " sp-on" : "");
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    Object.keys(attrs).forEach(function (key) { btn.setAttribute(key, attrs[key]); });
    btn.textContent = label;
    return btn;
  }

  function uniqueCountries() {
    var seen = {};
    var list = [];
    cities.forEach(function (item) {
      if (seen[item.country_code]) return;
      seen[item.country_code] = true;
      list.push({ code: item.country_code, name: item.country });
    });
    return list;
  }

  function citiesForCountry() {
    return cities.filter(function (item) {
      return country === "all" || item.country_code === country;
    });
  }

  function hoodsForCity() {
    var meta = cityBySlug(city);
    if (!meta) return [];
    if (meta.neighbourhoods && meta.neighbourhoods.length) return meta.neighbourhoods;
    var seen = {};
    var list = [];
    pools.forEach(function (pool) {
      if (pool.city_slug !== city || seen[pool.neighbourhood_slug]) return;
      seen[pool.neighbourhood_slug] = true;
      list.push({ name: pool.neighbourhood, slug: pool.neighbourhood_slug });
    });
    return list;
  }

  function renderFilters() {
    countryRow.innerHTML = "";
    countryRow.appendChild(tagButton("All", { "data-sp-country": "all" }, country === "all"));
    uniqueCountries().forEach(function (item) {
      countryRow.appendChild(tagButton(item.name, { "data-sp-country": item.code }, country === item.code));
    });

    var cityList = citiesForCountry();
    var showCities = country !== "all" || cityList.length > 0;
    cityRow.innerHTML = "";
    if (showCities) {
      cityRow.appendChild(tagButton("All", { "data-sp-city": "all" }, city === "all"));
      cityList.forEach(function (item) {
        cityRow.appendChild(tagButton(item.name, { "data-sp-city": item.slug }, city === item.slug));
      });
    }
    if (window.Shared && Shared.syncSubtags) Shared.syncSubtags(cityRow, countryRow, showCities);
    else cityRow.hidden = !showCities;

    var showHoods = city !== "all";
    hoodRow.innerHTML = "";
    if (showHoods) {
      hoodRow.appendChild(tagButton("All", { "data-sp-hood": "all" }, hood === "all"));
      hoodsForCity().forEach(function (item) {
        hoodRow.appendChild(tagButton(item.name, { "data-sp-hood": item.slug }, hood === item.slug));
      });
    }
    var cityParent = cityRow.querySelector('[data-sp-city="' + city + '"]') || cityRow;
    if (window.Shared && Shared.syncSubtags) Shared.syncSubtags(hoodRow, cityParent, showHoods);
    else hoodRow.hidden = !showHoods;
    tags.setAttribute("data-country", country);
  }

  function poolLabel(pool) {
    return "Swimming pool in " + pool.neighbourhood + ", " + pool.city;
  }

  function tileImg(tile, which) {
    if (!tile) return null;
    return tile.querySelector(which === "photo" ? ".sp-photo" : ".sp-colour");
  }

  function imgReady(img, src) {
    return !!(img && src && img.getAttribute("src") === src && img.complete && img.naturalWidth);
  }

  function tileNear(tile) {
    if (!tile || tile.hidden) return false;
    var id = tile.getAttribute("data-id");
    if (nearIds[id]) return true;
    var r = tile.getBoundingClientRect();
    if (!(r.width > 0) || !(r.height > 0)) return false;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    return r.bottom >= -LOAD_MARGIN_PX && r.top <= vh + LOAD_MARGIN_PX;
  }

  function dropQueued(pred) {
    var kept = [];
    loadQueue.forEach(function (job) {
      if (pred(job)) {
        if (job.img && job.img.dataset.spLoad === "queued") job.img.dataset.spLoad = "";
        return;
      }
      kept.push(job);
    });
    loadQueue = kept;
  }

  function enqueueTile(tile) {
    if (!tile || tile.hidden) return;
    var img = tileImg(tile, look);
    if (!img) return;
    var src = img.getAttribute("data-src");
    if (!src) return;
    if (imgReady(img, src)) return;
    var state = img.dataset.spLoad;
    if (state === "queued" || state === "loading") return;
    img.dataset.spLoad = "queued";
    loadQueue.push({
      tile: tile,
      img: img,
      src: src,
      look: look
    });
    pumpLoads();
  }

  function finishLoad() {
    if (loadActive > 0) loadActive--;
    pumpLoads();
  }

  function startLoad(job) {
    var img = job.img;
    loadActive++;
    img.dataset.spLoad = "loading";
    img.onload = function () {
      img.onload = null;
      img.onerror = null;
      img.dataset.spLoad = "done";
      finishLoad();
    };
    img.onerror = function () {
      img.onload = null;
      img.onerror = null;
      var tries = +(img.dataset.spTries || 0) + 1;
      img.dataset.spTries = String(tries);
      img.removeAttribute("src");
      img.dataset.spLoad = "";
      finishLoad();
      if (tries > RETRY_MAX) return;
      if (job.look !== look || !job.tile || job.tile.hidden || !tileNear(job.tile)) return;
      window.setTimeout(function () {
        if (job.look === look && job.tile && !job.tile.hidden && tileNear(job.tile)) enqueueTile(job.tile);
      }, 350 * tries * tries);
    };
    img.decoding = "async";
    img.loading = "eager";
    img.src = job.src;
  }

  function pumpLoads() {
    var i = 0;
    while (loadActive < LOAD_CAP && i < loadQueue.length) {
      var job = loadQueue[i];
      var tile = job.tile;
      var img = job.img;
      if (!tile || tile.hidden || job.look !== look || img !== tileImg(tile, look) || !tileNear(tile)) {
        loadQueue.splice(i, 1);
        if (img && img.dataset.spLoad === "queued") img.dataset.spLoad = "";
        continue;
      }
      loadQueue.splice(i, 1);
      if (imgReady(img, job.src)) {
        img.dataset.spLoad = "done";
        continue;
      }
      startLoad(job);
    }
  }

  function observeTiles() {
    if (!window.IntersectionObserver) {
      Array.prototype.forEach.call(grid.querySelectorAll(".sp-tile:not([hidden])"), function (tile) {
        if (tileNear(tile)) enqueueTile(tile);
      });
      return;
    }
    if (!loadObserver) {
      loadObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var tile = entry.target;
          var id = tile.getAttribute("data-id");
          if (entry.isIntersecting && !tile.hidden) {
            nearIds[id] = true;
            enqueueTile(tile);
          } else {
            delete nearIds[id];
            dropQueued(function (job) { return job.tile === tile; });
          }
        });
        pumpLoads();
      }, { root: null, rootMargin: LOAD_MARGIN, threshold: 0 });
    }
    Array.prototype.forEach.call(grid.querySelectorAll(".sp-tile"), function (tile) {
      loadObserver.observe(tile);
    });
  }

  function refreshHydration() {
    dropQueued(function (job) {
      return job.look !== look || !job.tile || job.tile.hidden || !tileNear(job.tile);
    });
    Array.prototype.forEach.call(grid.querySelectorAll(".sp-tile:not([hidden])"), function (tile) {
      if (tileNear(tile)) enqueueTile(tile);
    });
    pumpLoads();
  }

  function makeTile(pool) {
    var tile = document.createElement("button");
    tile.type = "button";
    tile.className = "sp-tile";
    tile.setAttribute("data-id", pool.id);
    tile.setAttribute("aria-label", poolLabel(pool));
    var frame = document.createElement("span");
    frame.className = "sp-frame";
    frame.style.setProperty("--sp-ar", pool.img_w + " / " + pool.img_h);
    var colour = document.createElement("img");
    colour.className = "sp-colour";
    colour.alt = poolLabel(pool);
    colour.width = pool.img_w;
    colour.height = pool.img_h;
    colour.decoding = "async";
    colour.setAttribute("data-src", asset(pool.city_slug + "/" + pool.drawing));
    var photo = document.createElement("img");
    photo.className = "sp-photo";
    photo.alt = "";
    photo.width = pool.img_w;
    photo.height = pool.img_h;
    photo.decoding = "async";
    photo.setAttribute("data-src", asset(pool.city_slug + "/" + pool.photo));
    frame.appendChild(colour);
    frame.appendChild(photo);
    tile.appendChild(frame);
    tile.addEventListener("click", function () {
      openLb(pool, tile);
    });
    return tile;
  }

  function tileById(id) {
    return grid.querySelector('.sp-tile[data-id="' + id + '"]');
  }

  function renderTiles() {
    var have = {};
    pools.forEach(function (pool) {
      have[pool.id] = true;
      if (!tileById(pool.id)) grid.appendChild(makeTile(pool));
    });
    Array.prototype.slice.call(grid.querySelectorAll(".sp-tile")).forEach(function (tile) {
      if (!have[tile.getAttribute("data-id")]) {
        if (loadObserver) loadObserver.unobserve(tile);
        tile.remove();
      }
    });
    observeTiles();
  }

  function applyLook() {
    stage.setAttribute("data-look", look);
    Array.prototype.forEach.call(document.querySelectorAll(".sp-look [data-sp-look]"), function (btn) {
      var on = btn.getAttribute("data-sp-look") === look;
      btn.classList.toggle("sp-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    refreshHydration();
    emitPage();
  }

  function applyFilter() {
    var shown = visiblePools();
    var ids = {};
    shown.forEach(function (pool) { ids[pool.id] = true; });
    Array.prototype.forEach.call(grid.querySelectorAll(".sp-tile"), function (tile) {
      var on = !!ids[tile.getAttribute("data-id")];
      tile.hidden = !on;
      if (!on) {
        delete nearIds[tile.getAttribute("data-id")];
        dropQueued(function (job) { return job.tile === tile; });
      }
    });
    countEl.textContent = shown.length === 1 ? "1 pool" : shown.length + " pools";
    emptyEl.hidden = shown.length > 0;
    refreshHydration();
    emitPage();
  }

  function applyCols(n) {
    cols = clampCols(n);
    grid.style.setProperty("--sp-cols", String(cols));
    grid.setAttribute("data-columns", String(cols));
    applyGridGaps(cols);
    fillSlider(cols);
    saveCols(cols);
    refreshHydration();
    emitPage();
  }

  function emitPage() {
    document.dispatchEvent(new CustomEvent("sp:update"));
  }

  function tileXY(lat, lon, z) {
    var n = Math.pow(2, z);
    var x = ((lon + 180) / 360) * n;
    var rad = (lat * Math.PI) / 180;
    var y = (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n;
    return { x: x, y: y };
  }

  function mountMap(box, lat, lon) {
    var wrap = document.createElement("div");
    wrap.className = "vsf-lb-map";
    wrap.addEventListener("click", function (e) { e.stopPropagation(); });
    var z = 15;
    var p = tileXY(lat, lon, z);
    var tx = Math.floor(p.x);
    var ty = Math.floor(p.y);
    var tiles = document.createElement("div");
    tiles.className = "vsf-lb-tiles";
    var originX = (tx - 1) * 256;
    var originY = (ty - 1) * 256;
    var pointX = p.x * 256;
    var pointY = p.y * 256;
    tiles.style.transform = "translate(" + (74 - (pointX - originX)) + "px," + (74 - (pointY - originY)) + "px)";
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var im = document.createElement("img");
        im.alt = "";
        im.draggable = false;
        im.src = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/" + z + "/" + (ty + dy) + "/" + (tx + dx);
        im.style.left = (dx + 1) * 256 + "px";
        im.style.top = (dy + 1) * 256 + "px";
        tiles.appendChild(im);
      }
    }
    var dot = document.createElement("button");
    dot.type = "button";
    dot.className = "vsf-lb-dot";
    dot.setAttribute("aria-label", "Open in Google Maps");
    dot.addEventListener("click", function (e) {
      e.stopPropagation();
      window.open("https://www.google.com/maps?q=" + lat + "," + lon, "_blank", "noopener,noreferrer");
    });
    var label = document.createElement("div");
    label.className = "vsf-lb-map-label";
    var ns = lat >= 0 ? "N" : "S";
    var ew = lon >= 0 ? "E" : "W";
    label.textContent = Math.abs(lat).toFixed(4) + " " + ns + "  " + Math.abs(lon).toFixed(4) + " " + ew;
    wrap.appendChild(tiles);
    wrap.appendChild(dot);
    wrap.appendChild(label);
    box.appendChild(wrap);
  }

  function poolArt(pool, which) {
    return asset(pool.city_slug + "/" + (which === "photo" ? pool.photo : pool.drawing));
  }

  function lbList() {
    return visiblePools();
  }

  function lbIndex() {
    if (!lbPool) return -1;
    var list = lbList();
    for (var i = 0; i < list.length; i++) if (list[i].id === lbPool.id) return i;
    return -1;
  }

  function syncLbLook() {
    if (!lb) return;
    Array.prototype.forEach.call(lb.querySelectorAll("[data-sp-lb-look]"), function (btn) {
      var on = btn.getAttribute("data-sp-lb-look") === lbLook;
      btn.classList.toggle("sp-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function paintLbImage() {
    if (!lb || !lbPool) return;
    var img = lb.querySelector(".sp-lb-art img");
    if (!img) return;
    img.alt = poolLabel(lbPool);
    img.src = poolArt(lbPool, lbLook);
  }

  function paintLb() {
    if (!lb || !lbPool) return;
    lb.setAttribute("aria-label", poolLabel(lbPool));
    var cap = lb.querySelector(".sp-lb-cap");
    if (cap) cap.textContent = lbPool.neighbourhood + " · " + lbPool.city + " · " + lbPool.area_m2.toFixed(1) + " m²";
    paintLbImage();
    var oldMap = lb.querySelector(".vsf-lb-map");
    if (oldMap) oldMap.parentNode.removeChild(oldMap);
    mountMap(lb, lbPool.lat, lbPool.lon);
    syncLbLook();
  }

  function setLbLook(next) {
    if (next !== "colour" && next !== "photo") return;
    lbLook = next;
    paintLbImage();
    syncLbLook();
  }

  function stepLb(dir) {
    if (!lb || !lbPool) return;
    var list = lbList();
    if (list.length < 2) return;
    var i = lbIndex();
    if (i < 0) i = 0;
    lbPool = list[(i + dir + list.length) % list.length];
    paintLb();
  }

  function closeLb() {
    if (!lb) return;
    var node = lb;
    lb = null;
    lbPool = null;
    lbSwipe = null;
    node.classList.remove("sp-lb-on");
    document.documentElement.classList.remove("sp-lb-open");
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 280);
  }

  function navButton(cls, label, dir) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sp-lb-nav " + cls;
    btn.setAttribute("aria-label", label);
    btn.innerHTML = dir < 0
      ? '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M9 2 L3 10 L9 18" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M3 2 L9 10 L3 18" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      stepLb(dir);
    });
    return btn;
  }

  function openLb(pool) {
    closeLb();
    lbLook = look === "photo" ? "photo" : "colour";
    lbPool = pool;
    lb = document.createElement("div");
    lb.className = "sp-lb";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", poolLabel(pool));
    var cap = document.createElement("p");
    cap.className = "sp-lb-cap";
    cap.textContent = pool.neighbourhood + " · " + pool.city + " · " + pool.area_m2.toFixed(1) + " m²";
    var lookBar = document.createElement("div");
    lookBar.className = "sp-lb-look";
    lookBar.setAttribute("role", "group");
    lookBar.setAttribute("aria-label", "Pool view");
    ["colour", "photo"].forEach(function (which) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sp-tag" + (lbLook === which ? " sp-on" : "");
      btn.setAttribute("data-sp-lb-look", which);
      btn.setAttribute("aria-pressed", lbLook === which ? "true" : "false");
      btn.textContent = which === "photo" ? "Photo" : "Colour";
      lookBar.appendChild(btn);
    });
    lookBar.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-sp-lb-look]") : null;
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      setLbLook(btn.getAttribute("data-sp-lb-look"));
    });
    var art = document.createElement("div");
    art.className = "sp-lb-art";
    var img = document.createElement("img");
    img.alt = poolLabel(pool);
    img.src = poolArt(pool, lbLook);
    art.appendChild(img);
    lb.appendChild(cap);
    lb.appendChild(lookBar);
    lb.appendChild(art);
    lb.appendChild(navButton("sp-lb-prev", "Previous pool", -1));
    lb.appendChild(navButton("sp-lb-next", "Next pool", 1));
    mountMap(lb, pool.lat, pool.lon);
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLb();
    });
    lb.addEventListener("touchstart", function (e) {
      if (!e.changedTouches || !e.changedTouches[0]) return;
      if (e.target.closest && e.target.closest(".sp-lb-look, .sp-lb-nav, .vsf-lb-map")) {
        lbSwipe = null;
        return;
      }
      lbSwipe = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (!lbSwipe || !e.changedTouches || !e.changedTouches[0]) return;
      var dx = e.changedTouches[0].clientX - lbSwipe.x;
      var dy = e.changedTouches[0].clientY - lbSwipe.y;
      lbSwipe = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      stepLb(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.body.appendChild(lb);
    document.documentElement.classList.add("sp-lb-open");
    requestAnimationFrame(function () { if (lb) lb.classList.add("sp-lb-on"); });
  }

  function loadCity(meta) {
    return fetch(asset(meta.pools)).then(function (res) {
      if (!res.ok) throw new Error("pools");
      return res.json();
    }).then(function (list) {
      list.forEach(function (pool) {
        pool.city = meta.name;
        pool.city_slug = meta.slug;
        pool.country = meta.country;
        pool.country_code = meta.country_code;
        pools.push(pool);
      });
    });
  }

  function bind() {
    document.querySelector(".sp-look").addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-sp-look]") : null;
      if (!btn) return;
      look = btn.getAttribute("data-sp-look");
      applyLook();
      if (window.PoolParty && PoolParty.onLook) PoolParty.onLook(look);
    });
    tags.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest(".sp-tag") : null;
      if (!btn) return;
      var nextCountry = btn.getAttribute("data-sp-country");
      var nextCity = btn.getAttribute("data-sp-city");
      var nextHood = btn.getAttribute("data-sp-hood");
      if (nextCountry) {
        country = nextCountry;
        city = "all";
        hood = "all";
      } else if (nextCity) {
        city = nextCity;
        hood = "all";
        if (city !== "all") {
          var meta = cityBySlug(city);
          if (meta) country = meta.country_code;
        }
      } else if (nextHood) {
        hood = nextHood;
      }
      renderFilters();
      applyFilter();
    });
    slider.addEventListener("input", function () {
      applyCols(slider.value);
    });
    window.addEventListener("resize", function () {
      applyCols(cols);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeLb();
        return;
      }
      if (!lb) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepLb(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepLb(1);
      }
    });
  }

  cols = storedCols();
  applyCols(cols);
  applyLook();
  bind();
  countEl.textContent = "Loading…";

  fetch(asset("cities.json")).then(function (res) {
    if (!res.ok) throw new Error("cities");
    return res.json();
  }).then(function (manifest) {
    cities = manifest.cities || [];
    return cities.reduce(function (chain, meta) {
      return chain.then(function () { return loadCity(meta); });
    }, Promise.resolve());
  }).then(function () {
    pools.sort(function (a, b) { return (b.area_m2 || 0) - (a.area_m2 || 0); });
    renderTiles();
    renderFilters();
    applyLook();
    applyFilter();
    emitPage();
  }).catch(function () {
    countEl.textContent = "Could not load pools";
  });

  window.SwimmingPoolsPage = {
    pools: function () { return pools; },
    visiblePools: visiblePools,
    look: function () { return look; },
    view: function () { return "grid"; },
    setLook: function (next) {
      look = next;
      applyLook();
    },
    tileById: tileById,
    stage: stage,
    grid: grid
  };
})();
