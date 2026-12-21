/* Swimming Pools. Per-city folders listed in cities.json. */
(function () {
  var COL_KEY = "spZoomCols";
  var MIN = 5;
  var MAX = 16;
  var DEF = 6;
  var ASSET_V = "20261221sp3";
  var stage = document.getElementById("sp-stage");
  var grid = document.getElementById("sp-grid");
  var mapBox = document.getElementById("sp-map");
  var mapSvg = document.getElementById("sp-map-svg");
  var countEl = document.getElementById("sp-count");
  var emptyEl = document.getElementById("sp-empty");
  var slider = document.getElementById("sp-zslider");
  var gridBtn = document.getElementById("sp-view-grid");
  var mapBtn = document.getElementById("sp-view-map");
  var countryRow = document.getElementById("sp-countries");
  var cityRow = document.getElementById("sp-cities");
  var hoodRow = document.getElementById("sp-hoods");
  var tags = document.getElementById("sp-tags");

  var cities = [];
  var pools = [];
  var boundaries = {};
  var look = "colour";
  var view = "grid";
  var country = "all";
  var city = "all";
  var hood = "all";
  var cols = DEF;
  var lb = null;
  var mapReady = false;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function asset(path) {
    return path + (path.indexOf("?") >= 0 ? "&" : "?") + "v=" + ASSET_V;
  }

  function phone() {
    return window.Shared ? Shared.isPhone() : window.matchMedia("(max-width: 767px)").matches;
  }

  function sliderEnds() {
    return phone() ? { min: 3, max: 6 } : { min: MIN, max: MAX };
  }

  function clampCols(n) {
    var ends = sliderEnds();
    n = Math.round(+n);
    if (!(n >= ends.min && n <= ends.max)) n = defaultCols();
    return n;
  }

  function defaultCols() {
    return phone() ? 3 : DEF;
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
    slider.title = phone() ? "Columns (3 – 6)" : "Columns (5 – 16)";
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

  function ensureOutline(tile, pool) {
    if (tile.querySelector(".sp-outline")) return;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "sp-outline");
    svg.setAttribute("viewBox", "0 0 " + pool.img_w + " " + pool.img_h);
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pool.outline_path);
    svg.appendChild(path);
    tile.querySelector(".sp-frame").appendChild(svg);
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
    colour.loading = "lazy";
    colour.src = asset(pool.city_slug + "/" + pool.drawing);
    var photo = document.createElement("img");
    photo.className = "sp-photo";
    photo.alt = "";
    photo.width = pool.img_w;
    photo.height = pool.img_h;
    photo.decoding = "async";
    photo.loading = "lazy";
    photo.src = asset(pool.city_slug + "/" + pool.photo);
    frame.appendChild(colour);
    frame.appendChild(photo);
    tile.appendChild(frame);
    tile.addEventListener("click", function () { openLb(pool, tile); });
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
      if (!have[tile.getAttribute("data-id")]) tile.remove();
    });
  }

  function applyLook() {
    stage.setAttribute("data-look", look);
    Array.prototype.forEach.call(document.querySelectorAll("[data-sp-look]"), function (btn) {
      var on = btn.getAttribute("data-sp-look") === look;
      btn.classList.toggle("sp-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (look === "outline") {
      pools.forEach(function (pool) {
        var tile = tileById(pool.id);
        if (tile) ensureOutline(tile, pool);
      });
    }
  }

  function applyFilter() {
    var shown = visiblePools();
    var ids = {};
    shown.forEach(function (pool) { ids[pool.id] = true; });
    Array.prototype.forEach.call(grid.querySelectorAll(".sp-tile"), function (tile) {
      tile.hidden = !ids[tile.getAttribute("data-id")];
    });
    countEl.textContent = shown.length === 1 ? "1 pool" : shown.length + " pools";
    emptyEl.hidden = shown.length > 0;
  }

  function applyCols(n) {
    cols = clampCols(n);
    grid.style.setProperty("--sp-cols", String(cols));
    grid.setAttribute("data-columns", String(cols));
    fillSlider(cols);
    saveCols(cols);
  }

  function mercator(lat, lon) {
    var x = (lon + 180) / 360;
    var s = Math.sin(lat * Math.PI / 180);
    var y = 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
    return { x: x, y: y };
  }

  function ringPoints(geo) {
    var rings = [];
    function take(geom) {
      if (!geom) return;
      if (geom.type === "Polygon") rings.push(geom.coordinates[0] || []);
      else if (geom.type === "MultiPolygon") {
        geom.coordinates.forEach(function (poly) { rings.push(poly[0] || []); });
      } else if (geom.type === "GeometryCollection") {
        (geom.geometries || []).forEach(take);
      }
    }
    if (geo.type === "FeatureCollection") (geo.features || []).forEach(function (f) { take(f.geometry); });
    else if (geo.type === "Feature") take(geo.geometry);
    else take(geo);
    return rings;
  }

  function activeBoundaries() {
    var list = [];
    cities.forEach(function (item) {
      if (country !== "all" && item.country_code !== country) return;
      if (city !== "all" && item.slug !== city) return;
      if (boundaries[item.slug]) list.push(boundaries[item.slug]);
    });
    return list;
  }

  function mapLayout() {
    var rect = stage.getBoundingClientRect();
    var w = Math.max(1, rect.width);
    var h = Math.max(1, rect.height);
    var pts = [];
    activeBoundaries().forEach(function (geo) {
      ringPoints(geo).forEach(function (ring) {
        ring.forEach(function (ll) { pts.push(mercator(ll[1], ll[0])); });
      });
    });
    if (!pts.length) {
      visiblePools().forEach(function (pool) { pts.push(mercator(pool.lat, pool.lon)); });
    }
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    pts.forEach(function (p) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    });
    if (!isFinite(minX)) {
      minX = 0; minY = 0; maxX = 1; maxY = 1;
    }
    var pad = 0.08;
    var bw = Math.max(1e-9, maxX - minX);
    var bh = Math.max(1e-9, maxY - minY);
    minX -= bw * pad;
    maxX += bw * pad;
    minY -= bh * pad;
    maxY += bh * pad;
    bw = maxX - minX;
    bh = maxY - minY;
    var scale = Math.min(w / bw, h / bh);
    var ox = (w - bw * scale) / 2;
    var oy = (h - bh * scale) / 2;
    function project(lat, lon) {
      var p = mercator(lat, lon);
      return {
        x: ox + (p.x - minX) * scale,
        y: oy + (p.y - minY) * scale
      };
    }
    return { w: w, h: h, project: project };
  }

  function drawMap() {
    var layout = mapLayout();
    mapSvg.setAttribute("viewBox", "0 0 " + layout.w + " " + layout.h);
    while (mapSvg.firstChild) mapSvg.removeChild(mapSvg.firstChild);
    activeBoundaries().forEach(function (geo) {
      ringPoints(geo).forEach(function (ring) {
        if (!ring.length) return;
        var d = ring.map(function (ll, i) {
          var p = layout.project(ll[1], ll[0]);
          return (i ? "L " : "M ") + p.x.toFixed(2) + " " + p.y.toFixed(2);
        }).join(" ") + " Z";
        var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        mapSvg.appendChild(path);
      });
    });
    return layout;
  }

  function mapSize(pool, maxArea) {
    var ends = sliderEnds();
    var t = (ends.max - cols) / Math.max(1, ends.max - ends.min);
    var base = phone() ? 11 + t * 16 : 12 + t * 22;
    var rel = Math.sqrt((pool.area_m2 || 1) / Math.max(1, maxArea));
    return Math.max(8, base * (0.42 + 0.58 * rel));
  }

  function placeMap(layout) {
    var shown = visiblePools();
    var maxArea = 1;
    shown.forEach(function (pool) { if (pool.area_m2 > maxArea) maxArea = pool.area_m2; });
    shown.forEach(function (pool) {
      var tile = tileById(pool.id);
      if (!tile) return;
      var size = mapSize(pool, maxArea);
      var ar = pool.img_w / Math.max(1, pool.img_h);
      var tw = ar >= 1 ? size : size * ar;
      var th = ar >= 1 ? size / ar : size;
      var p = layout.project(pool.lat, pool.lon);
      tile.style.width = tw.toFixed(2) + "px";
      tile.style.height = th.toFixed(2) + "px";
      tile.style.left = (p.x - tw / 2).toFixed(2) + "px";
      tile.style.top = (p.y - th / 2).toFixed(2) + "px";
    });
  }

  function clearMapPlace() {
    Array.prototype.forEach.call(grid.querySelectorAll(".sp-tile"), function (tile) {
      tile.style.width = "";
      tile.style.height = "";
      tile.style.left = "";
      tile.style.top = "";
      tile.style.transform = "";
    });
  }

  function snapshot() {
    var map = {};
    Array.prototype.forEach.call(grid.querySelectorAll(".sp-tile:not([hidden])"), function (tile) {
      var r = tile.getBoundingClientRect();
      if (r.width) map[tile.getAttribute("data-id")] = r;
    });
    return map;
  }

  function floatFrom(before) {
    if (!before || reduceMotion) return;
    var items = Array.prototype.slice.call(grid.querySelectorAll(".sp-tile:not([hidden])"));
    var step = Math.min(12, 420 / Math.max(items.length, 1));
    items.forEach(function (tile, i) {
      var a = before[tile.getAttribute("data-id")];
      if (!a) return;
      (tile.getAnimations ? tile.getAnimations() : []).forEach(function (an) {
        if (an.id === "sp-flow") an.cancel();
      });
      var b = tile.getBoundingClientRect();
      var dx = a.left + a.width / 2 - (b.left + b.width / 2);
      var dy = a.top + a.height / 2 - (b.top + b.height / 2);
      var scale = a.width / Math.max(1, b.width);
      if (!isFinite(scale) || scale <= 0) scale = 1;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(scale - 1) < 0.04) return;
      var anim = tile.animate(
        [
          { transform: "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px) scale(" + scale.toFixed(4) + ")" },
          { transform: "none" }
        ],
        { duration: 620, delay: i * step, easing: "cubic-bezier(.22,.8,.25,1)", fill: "both" }
      );
      anim.id = "sp-flow";
    });
  }

  function setViewButtons() {
    gridBtn.classList.toggle("sp-icon-on", view === "grid");
    mapBtn.classList.toggle("sp-icon-on", view === "map");
    gridBtn.setAttribute("aria-pressed", view === "grid" ? "true" : "false");
    mapBtn.setAttribute("aria-pressed", view === "map" ? "true" : "false");
  }

  function enterMap(animate) {
    var before = animate ? snapshot() : null;
    view = "map";
    setViewButtons();
    stage.classList.add("sp-map-on");
    mapBox.hidden = false;
    mapBox.setAttribute("aria-hidden", "false");
    var layout = drawMap();
    placeMap(layout);
    if (animate) floatFrom(before);
    mapReady = true;
  }

  function leaveMap(animate) {
    var before = animate ? snapshot() : null;
    view = "grid";
    setViewButtons();
    stage.classList.remove("sp-map-on");
    mapBox.hidden = true;
    mapBox.setAttribute("aria-hidden", "true");
    clearMapPlace();
    if (animate) floatFrom(before);
  }

  function refreshMap() {
    if (view !== "map") return;
    var layout = drawMap();
    placeMap(layout);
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

  function closeLb() {
    if (!lb) return;
    var node = lb;
    lb = null;
    node.classList.remove("sp-lb-on");
    document.documentElement.classList.remove("sp-lb-open");
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 280);
  }

  function openLb(pool, tile) {
    closeLb();
    if (look === "outline") ensureOutline(tile, pool);
    lb = document.createElement("div");
    lb.className = "sp-lb";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", poolLabel(pool));
    var cap = document.createElement("p");
    cap.className = "sp-lb-cap";
    cap.textContent = pool.neighbourhood + " · " + pool.city + " · " + pool.area_m2.toFixed(1) + " m²";
    var art = document.createElement("div");
    art.className = "sp-lb-art";
    if (look === "outline") {
      var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 " + pool.img_w + " " + pool.img_h);
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", pool.outline_path);
      svg.appendChild(path);
      art.appendChild(svg);
    } else {
      var img = document.createElement("img");
      img.alt = poolLabel(pool);
      img.src = asset(pool.city_slug + "/" + (look === "photo" ? pool.photo : pool.drawing));
      art.appendChild(img);
    }
    lb.appendChild(cap);
    lb.appendChild(art);
    mountMap(lb, pool.lat, pool.lon);
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLb();
    });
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
      return fetch(asset(meta.boundary)).then(function (res) {
        if (!res.ok) throw new Error("boundary");
        return res.json();
      }).then(function (geo) {
        boundaries[meta.slug] = geo;
      });
    });
  }

  function bind() {
    document.querySelector(".sp-look").addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-sp-look]") : null;
      if (!btn) return;
      look = btn.getAttribute("data-sp-look");
      applyLook();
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
      refreshMap();
    });
    gridBtn.addEventListener("click", function () {
      if (view !== "grid") leaveMap(true);
    });
    mapBtn.addEventListener("click", function () {
      if (view !== "map") enterMap(true);
    });
    slider.addEventListener("input", function () {
      applyCols(slider.value);
      refreshMap();
    });
    window.addEventListener("resize", function () {
      applyCols(cols);
      refreshMap();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeLb();
    });
  }

  cols = storedCols();
  applyCols(cols);
  setViewButtons();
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
  }).catch(function () {
    countEl.textContent = "Could not load pools";
  });
})();
