/* Swimming Pools. Per-city folders listed in cities.json. */
(function () {
  var COL_KEY = "spZoomCols";
  var MIN = 5;
  var MAX = 16;
  var DEF = 6;
  var ASSET_V = "20261221v2s";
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
  var mapCam = { zoom: 1, panX: 0, panY: 0 };
  var mapBase = null;
  var mapMaxZoom = 80;
  var mapZoomBox = document.getElementById("sp-map-zoom");
  var mapZoomIn = document.getElementById("sp-map-zin");
  var mapZoomOut = document.getElementById("sp-map-zout");
  var mapZoomReset = document.getElementById("sp-map-zreset");
  var mapPointers = {};
  var mapPan = null;
  var mapPinch = null;
  var mapSuppressClick = false;
  var mapLastTap = 0;
  var mapLastTapX = 0;
  var mapLastTapY = 0;
  var speckCanvas = null;
  var mapPaintQueued = false;
  var mapPaintStats = { pools: 0, images: 0, specks: 0, minCss: 0, maxCss: 0 };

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
    tile.addEventListener("click", function (e) {
      if (mapSuppressClick) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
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
    emitPage();
    if (view === "map") paintMapLayer(liveMapLayout());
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
    emitPage();
  }

  function applyCols(n) {
    cols = clampCols(n);
    grid.style.setProperty("--sp-cols", String(cols));
    grid.setAttribute("data-columns", String(cols));
    fillSlider(cols);
    saveCols(cols);
    emitPage();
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

  function emitPage() {
    document.dispatchEvent(new CustomEvent("sp:update"));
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

  function cameraProject(base) {
    var z = mapCam.zoom;
    var w = base.w;
    var h = base.h;
    return function (lat, lon) {
      var p = base.project(lat, lon);
      return {
        x: (p.x - w / 2) * z + w / 2 + mapCam.panX,
        y: (p.y - h / 2) * z + h / 2 + mapCam.panY
      };
    };
  }

  function liveMapLayout() {
    var base = mapBase || mapLayout();
    return { w: base.w, h: base.h, project: cameraProject(base) };
  }

  function updateMapViewBox() {
    if (!mapBase) return;
    var z = mapCam.zoom;
    var w = mapBase.w;
    var h = mapBase.h;
    var vbX = (0 - w / 2 - mapCam.panX) / z + w / 2;
    var vbY = (0 - h / 2 - mapCam.panY) / z + h / 2;
    mapSvg.setAttribute("viewBox", vbX.toFixed(3) + " " + vbY.toFixed(3) + " " + (w / z).toFixed(3) + " " + (h / z).toFixed(3));
  }

  function computeMaxZoom(base) {
    var shown = visiblePools();
    if (!shown.length) return 80;
    var ranked = shown.slice().sort(function (a, b) { return (a.area_m2 || 0) - (b.area_m2 || 0); });
    var pool = ranked[Math.floor(ranked.length / 2)] || shown[0];
    var box = poolMapBox({ w: base.w, h: base.h, project: base.project }, pool);
    var metres = Math.max(pool.width_m || 0, pool.length_m || 0, 6);
    var fitPx = Math.max(box.width, box.height, 0.05);
    var pxPerM = fitPx / Math.max(0.4, metres);
    var want = (Math.min(base.w, base.h) * 0.42) / 8;
    var z = want / Math.max(1e-6, pxPerM);
    if (!isFinite(z) || z < 80) z = 80;
    if (z > 640) z = 640;
    return z;
  }

  function clampMapCam() {
    if (!mapBase) return;
    if (mapCam.zoom < 1) mapCam.zoom = 1;
    if (mapCam.zoom > mapMaxZoom) mapCam.zoom = mapMaxZoom;
    if (mapCam.zoom <= 1.001) {
      mapCam.zoom = 1;
      mapCam.panX = 0;
      mapCam.panY = 0;
      return;
    }
    var maxX = mapBase.w * (mapCam.zoom - 1) * 0.55 + mapBase.w * 0.15;
    var maxY = mapBase.h * (mapCam.zoom - 1) * 0.55 + mapBase.h * 0.15;
    if (mapCam.panX > maxX) mapCam.panX = maxX;
    if (mapCam.panX < -maxX) mapCam.panX = -maxX;
    if (mapCam.panY > maxY) mapCam.panY = maxY;
    if (mapCam.panY < -maxY) mapCam.panY = -maxY;
  }

  function resetMapCam() {
    mapCam.zoom = 1;
    mapCam.panX = 0;
    mapCam.panY = 0;
  }

  function applyMapCamera() {
    if (view !== "map" || !mapBase) return;
    clampMapCam();
    updateMapViewBox();
    placeMap(liveMapLayout());
    emitPage();
  }

  function zoomMapAt(sx, sy, factor) {
    if (view !== "map" || !mapBase) return;
    var z0 = mapCam.zoom;
    var z1 = z0 * factor;
    if (z1 < 1) z1 = 1;
    if (z1 > mapMaxZoom) z1 = mapMaxZoom;
    if (Math.abs(z1 - z0) < 1e-6) return;
    var w = mapBase.w;
    var h = mapBase.h;
    var bx = (sx - w / 2 - mapCam.panX) / z0 + w / 2;
    var by = (sy - h / 2 - mapCam.panY) / z0 + h / 2;
    mapCam.zoom = z1;
    mapCam.panX = sx - w / 2 - (bx - w / 2) * z1;
    mapCam.panY = sy - h / 2 - (by - h / 2) * z1;
    applyMapCamera();
  }

  function stagePoint(e) {
    var rect = stage.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function drawMap() {
    var base = mapLayout();
    mapBase = base;
    mapMaxZoom = computeMaxZoom(base);
    clampMapCam();
    mapSvg.setAttribute("viewBox", "0 0 " + base.w + " " + base.h);
    while (mapSvg.firstChild) mapSvg.removeChild(mapSvg.firstChild);
    activeBoundaries().forEach(function (geo) {
      ringPoints(geo).forEach(function (ring) {
        if (!ring.length) return;
        var d = ring.map(function (ll, i) {
          var p = base.project(ll[1], ll[0]);
          return (i ? "L " : "M ") + p.x.toFixed(2) + " " + p.y.toFixed(2);
        }).join(" ") + " Z";
        var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        mapSvg.appendChild(path);
      });
    });
    updateMapViewBox();
    return liveMapLayout();
  }

  function utm10ToLatLon(easting, northing) {
    var a = 6378137;
    var f = 1 / 298.257222101;
    var k0 = 0.9996;
    var e2 = f * (2 - f);
    var ep2 = e2 / (1 - e2);
    var x = easting - 500000;
    var y = northing;
    var lon0 = -123 * Math.PI / 180;
    var M = y / k0;
    var mu = M / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256));
    var e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    var phi1 = mu
      + (3 * e1 / 2 - 27 * e1 * e1 * e1 / 32) * Math.sin(2 * mu)
      + (21 * e1 * e1 / 16 - 55 * Math.pow(e1, 4) / 32) * Math.sin(4 * mu)
      + (151 * e1 * e1 * e1 / 96) * Math.sin(6 * mu)
      + (1097 * Math.pow(e1, 4) / 512) * Math.sin(8 * mu);
    var sin1 = Math.sin(phi1);
    var cos1 = Math.cos(phi1);
    var tan1 = Math.tan(phi1);
    var n1 = a / Math.sqrt(1 - e2 * sin1 * sin1);
    var t1 = tan1 * tan1;
    var c1 = ep2 * cos1 * cos1;
    var r1 = a * (1 - e2) / Math.pow(1 - e2 * sin1 * sin1, 1.5);
    var d = x / (n1 * k0);
    var lat = phi1 - (n1 * tan1 / r1) * (
      d * d / 2
      - (5 + 3 * t1 + 10 * c1 - 4 * c1 * c1 - 9 * ep2) * Math.pow(d, 4) / 24
      + (61 + 90 * t1 + 298 * c1 + 45 * t1 * t1 - 252 * ep2 - 3 * c1 * c1) * Math.pow(d, 6) / 720
    );
    var lon = lon0 + (
      d
      - (1 + 2 * t1 + c1) * Math.pow(d, 3) / 6
      + (5 - 2 * c1 + 28 * t1 - 3 * c1 * c1 + 8 * ep2 + 24 * t1 * t1) * Math.pow(d, 5) / 120
    ) / cos1;
    return { lat: lat * 180 / Math.PI, lon: lon * 180 / Math.PI };
  }

  function poolMapBox(layout, pool) {
    var pts = [];
    if (pool.bbox_utm && pool.bbox_utm.length === 4) {
      var x0 = pool.bbox_utm[0];
      var y0 = pool.bbox_utm[1];
      var x1 = pool.bbox_utm[2];
      var y1 = pool.bbox_utm[3];
      [[x0, y0], [x0, y1], [x1, y0], [x1, y1]].forEach(function (xy) {
        var ll = utm10ToLatLon(xy[0], xy[1]);
        pts.push(layout.project(ll.lat, ll.lon));
      });
    } else {
      var widthM = (pool.img_w || 1) * (pool.m_per_px || 0);
      var heightM = (pool.img_h || 1) * (pool.m_per_px || 0);
      var dLat = (heightM / 2) / 111320;
      var dLon = (widthM / 2) / (111320 * Math.max(0.2, Math.cos(pool.lat * Math.PI / 180)));
      pts.push(layout.project(pool.lat - dLat, pool.lon - dLon));
      pts.push(layout.project(pool.lat - dLat, pool.lon + dLon));
      pts.push(layout.project(pool.lat + dLat, pool.lon - dLon));
      pts.push(layout.project(pool.lat + dLat, pool.lon + dLon));
    }
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    pts.forEach(function (p) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    });
    return {
      left: minX,
      top: minY,
      width: Math.max(0.01, maxX - minX),
      height: Math.max(0.01, maxY - minY)
    };
  }

  function mapDpr() {
    var dpr = window.devicePixelRatio || 1;
    if (dpr < 1) dpr = 1;
    if (dpr > 2) dpr = 2;
    return dpr;
  }

  function ensureSpeckCanvas() {
    if (speckCanvas && speckCanvas.isConnected) return speckCanvas;
    speckCanvas = document.createElement("canvas");
    speckCanvas.className = "sp-map-specks";
    speckCanvas.setAttribute("aria-hidden", "true");
    mapBox.appendChild(speckCanvas);
    return speckCanvas;
  }

  function queueMapPaint() {
    if (mapPaintQueued || view !== "map") return;
    mapPaintQueued = true;
    requestAnimationFrame(function () {
      mapPaintQueued = false;
      if (view === "map" && mapBase) paintMapLayer(liveMapLayout());
    });
  }

  function armMapImage(img) {
    if (!img) return false;
    if (img.dataset.spMapArm !== "1") {
      img.dataset.spMapArm = "1";
      img.loading = "eager";
      img.decoding = "async";
      img.addEventListener("load", queueMapPaint);
      img.addEventListener("error", queueMapPaint);
      if ((!img.complete || !img.naturalWidth) && img.getAttribute("src")) {
        img.src = img.getAttribute("src");
      }
    }
    return !!(img.complete && img.naturalWidth);
  }

  function activeMapImage(tile) {
    if (!tile) return null;
    return tile.querySelector(look === "photo" ? ".sp-photo" : ".sp-colour");
  }

  /* True geographic box, lifted only when it would be smaller than one device
     pixel so the browser actually paints a speck. Never the hit-target size. */
  function paintBox(box, dpr) {
    var minPx = 1 / dpr;
    var w = box.width;
    var h = box.height;
    var longSide = Math.max(w, h);
    var lifted = longSide > 0 && longSide < minPx;
    if (lifted) {
      var scale = minPx / longSide;
      w *= scale;
      h *= scale;
      if (w < minPx * 0.42) w = minPx * 0.42;
      if (h < minPx * 0.42) h = minPx * 0.42;
    }
    var cx = box.left + box.width / 2;
    var cy = box.top + box.height / 2;
    var left = cx - w / 2;
    var top = cy - h / 2;
    if (lifted) {
      left = Math.round(left * dpr) / dpr;
      top = Math.round(top * dpr) / dpr;
      w = Math.max(minPx * 0.42, Math.round(w * dpr) / dpr);
      h = Math.max(minPx * 0.42, Math.round(h * dpr) / dpr);
    }
    return { left: left, top: top, width: w, height: h, lifted: lifted, trueLong: longSide };
  }

  function fillWaterSpeck(ctx, pool, dest) {
    var colour = pool.water_hex || "#8fd4e4";
    if (look === "photo") colour = mixHex(colour, "#66707a", 0.42);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.rect(dest.left, dest.top, dest.width, dest.height);
    ctx.fill();
  }

  function mixHex(hex, other, t) {
    function ch(h, i) { return parseInt(h.replace("#", "").substr(i, 2), 16); }
    function pair(a, b) { return Math.max(0, Math.min(255, Math.round(a + (b - a) * t))); }
    if (!hex || hex.charAt(0) !== "#") hex = "#8fd4e4";
    var r = pair(ch(hex, 0), ch(other, 0));
    var g = pair(ch(hex, 2), ch(other, 2));
    var b = pair(ch(hex, 4), ch(other, 4));
    return "#" + [r, g, b].map(function (n) { return n.toString(16).padStart(2, "0"); }).join("");
  }

  function paintMapLayer(layout) {
    if (!layout || view !== "map") return;
    var canvas = ensureSpeckCanvas();
    canvas.hidden = false;
    var dpr = mapDpr();
    var w = Math.max(1, layout.w);
    var h = Math.max(1, layout.h);
    var bw = Math.round(w * dpr);
    var bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    try { ctx.imageSmoothingQuality = "high"; } catch (e) {}
    var stats = { pools: 0, images: 0, specks: 0, minCss: Infinity, maxCss: 0 };
    visiblePools().forEach(function (pool) {
      var tile = tileById(pool.id);
      if (!tile) return;
      var box = poolMapBox(layout, pool);
      if (!(box.width > 0) || !(box.height > 0)) return;
      if (box.left > w + 8 || box.top > h + 8 || box.left + box.width < -8 || box.top + box.height < -8) return;
      var dest = paintBox(box, dpr);
      stats.pools++;
      if (dest.trueLong < stats.minCss) stats.minCss = dest.trueLong;
      if (dest.trueLong > stats.maxCss) stats.maxCss = dest.trueLong;
      var img = activeMapImage(tile);
      var ready = armMapImage(img);
      if (ready) {
        ctx.drawImage(img, dest.left, dest.top, dest.width, dest.height);
        stats.images++;
      } else {
        fillWaterSpeck(ctx, pool, dest);
        stats.specks++;
      }
    });
    if (!isFinite(stats.minCss)) stats.minCss = 0;
    mapPaintStats = stats;
  }

  function hideMapPaint() {
    if (!speckCanvas) return;
    var ctx = speckCanvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, speckCanvas.width, speckCanvas.height);
    }
    speckCanvas.hidden = true;
    mapPaintStats = { pools: 0, images: 0, specks: 0, minCss: 0, maxCss: 0 };
  }

  function placeMap(layout) {
    var hit = phone() ? 22 : 16;
    visiblePools().forEach(function (pool) {
      var tile = tileById(pool.id);
      if (!tile) return;
      var box = poolMapBox(layout, pool);
      var hitW = Math.max(box.width, hit);
      var hitH = Math.max(box.height, hit);
      tile.style.width = hitW.toFixed(3) + "px";
      tile.style.height = hitH.toFixed(3) + "px";
      tile.style.left = (box.left + box.width / 2 - hitW / 2).toFixed(3) + "px";
      tile.style.top = (box.top + box.height / 2 - hitH / 2).toFixed(3) + "px";
      tile.style.setProperty("--sp-geo-w", box.width.toFixed(4) + "px");
      tile.style.setProperty("--sp-geo-h", box.height.toFixed(4) + "px");
    });
    paintMapLayer(layout);
  }

  function clearMapPlace() {
    Array.prototype.forEach.call(grid.querySelectorAll(".sp-tile"), function (tile) {
      tile.style.width = "";
      tile.style.height = "";
      tile.style.left = "";
      tile.style.top = "";
      tile.style.transform = "";
      tile.style.removeProperty("--sp-geo-w");
      tile.style.removeProperty("--sp-geo-h");
    });
    hideMapPaint();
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

  function setMapZoomVisible(on) {
    if (!mapZoomBox) return;
    mapZoomBox.hidden = !on;
  }

  function enterMap(animate) {
    var before = animate ? snapshot() : null;
    view = "map";
    setViewButtons();
    resetMapCam();
    stage.classList.add("sp-map-on");
    mapBox.hidden = false;
    mapBox.setAttribute("aria-hidden", "false");
    setMapZoomVisible(true);
    var layout = drawMap();
    placeMap(layout);
    if (animate) floatFrom(before);
    mapReady = true;
    emitPage();
  }

  function leaveMap(animate) {
    var before = animate ? snapshot() : null;
    view = "grid";
    setViewButtons();
    resetMapCam();
    stage.classList.remove("sp-map-on");
    stage.classList.remove("sp-map-panning");
    mapBox.hidden = true;
    mapBox.setAttribute("aria-hidden", "true");
    setMapZoomVisible(false);
    clearMapPlace();
    if (animate) floatFrom(before);
    emitPage();
  }

  function refreshMap() {
    if (view !== "map") return;
    var layout = drawMap();
    placeMap(layout);
    emitPage();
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
    var img = document.createElement("img");
    img.alt = poolLabel(pool);
    img.src = asset(pool.city_slug + "/" + (look === "photo" ? pool.photo : pool.drawing));
    art.appendChild(img);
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
      resetMapCam();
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
    window.addEventListener("scroll", function () {
      if (view === "map") emitPage();
    }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeLb();
    });
    bindMapNav();
  }

  function bindMapNav() {
    if (mapZoomIn) {
      mapZoomIn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!mapBase) return;
        zoomMapAt(mapBase.w / 2, mapBase.h / 2, 1.6);
      });
    }
    if (mapZoomOut) {
      mapZoomOut.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!mapBase) return;
        zoomMapAt(mapBase.w / 2, mapBase.h / 2, 1 / 1.6);
      });
    }
    if (mapZoomReset) {
      mapZoomReset.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        resetMapCam();
        applyMapCamera();
      });
    }
    if (mapZoomBox) {
      mapZoomBox.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    }

    stage.addEventListener("wheel", function (e) {
      if (view !== "map") return;
      e.preventDefault();
      var p = stagePoint(e);
      var factor = Math.exp(-e.deltaY * 0.00115);
      if (factor < 0.5) factor = 0.5;
      if (factor > 2) factor = 2;
      zoomMapAt(p.x, p.y, factor);
    }, { passive: false });

    stage.addEventListener("dblclick", function (e) {
      if (view !== "map") return;
      if (e.target.closest && (e.target.closest(".sp-tile") || e.target.closest(".sp-map-zoom"))) return;
      e.preventDefault();
      var p = stagePoint(e);
      zoomMapAt(p.x, p.y, 2);
    });

    stage.addEventListener("pointerdown", function (e) {
      if (view !== "map") return;
      if (e.target.closest && e.target.closest(".sp-map-zoom")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      mapPointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(mapPointers);
      if (ids.length === 1) {
        mapPan = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          panX: mapCam.panX,
          panY: mapCam.panY,
          moved: false
        };
        mapPinch = null;
      } else if (ids.length === 2) {
        var a = mapPointers[ids[0]];
        var b = mapPointers[ids[1]];
        var dx = a.x - b.x;
        var dy = a.y - b.y;
        mapPinch = {
          dist: Math.max(1, Math.hypot(dx, dy)),
          zoom: mapCam.zoom,
          cx: (a.x + b.x) / 2,
          cy: (a.y + b.y) / 2
        };
        mapPan = null;
        mapSuppressClick = true;
      }
    });

    window.addEventListener("pointermove", function (e) {
      if (view !== "map" || !mapPointers[e.pointerId]) return;
      mapPointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(mapPointers);
      if (ids.length >= 2 && mapPinch && mapBase) {
        var a = mapPointers[ids[0]];
        var b = mapPointers[ids[1]];
        var dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
        var rect = stage.getBoundingClientRect();
        var cx = (a.x + b.x) / 2 - rect.left;
        var cy = (a.y + b.y) / 2 - rect.top;
        var next = mapPinch.zoom * (dist / mapPinch.dist);
        zoomMapAt(cx, cy, next / mapCam.zoom);
        mapCam.panX += (a.x + b.x) / 2 - mapPinch.cx;
        mapCam.panY += (a.y + b.y) / 2 - mapPinch.cy;
        mapPinch.cx = (a.x + b.x) / 2;
        mapPinch.cy = (a.y + b.y) / 2;
        applyMapCamera();
        mapSuppressClick = true;
        return;
      }
      if (!mapPan || mapPan.id !== e.pointerId) return;
      var mx = e.clientX - mapPan.x;
      var my = e.clientY - mapPan.y;
      if (!mapPan.moved && Math.hypot(mx, my) < 6) return;
      mapPan.moved = true;
      mapSuppressClick = true;
      stage.classList.add("sp-map-panning");
      mapCam.panX = mapPan.panX + mx;
      mapCam.panY = mapPan.panY + my;
      applyMapCamera();
    });

    function endPointer(e) {
      if (!mapPointers[e.pointerId]) return;
      delete mapPointers[e.pointerId];
      var ids = Object.keys(mapPointers);
      if (ids.length < 2) mapPinch = null;
      if (mapPan && mapPan.id === e.pointerId) {
        var wasDrag = mapPan.moved;
        mapPan = null;
        stage.classList.remove("sp-map-panning");
        if (wasDrag) {
          mapSuppressClick = true;
          setTimeout(function () { mapSuppressClick = false; }, 0);
        } else if (e.pointerType !== "mouse") {
          var now = Date.now();
          var p = stagePoint(e);
          if (now - mapLastTap < 320 && Math.hypot(p.x - mapLastTapX, p.y - mapLastTapY) < 28) {
            if (!(e.target.closest && e.target.closest(".sp-tile"))) {
              zoomMapAt(p.x, p.y, 2);
              mapSuppressClick = true;
              setTimeout(function () { mapSuppressClick = false; }, 0);
            }
            mapLastTap = 0;
          } else {
            mapLastTap = now;
            mapLastTapX = p.x;
            mapLastTapY = p.y;
          }
        }
      }
      if (!ids.length && !mapSuppressClick) mapSuppressClick = false;
    }

    window.addEventListener("pointerup", endPointer);
    window.addEventListener("pointercancel", endPointer);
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
    emitPage();
  }).catch(function () {
    countEl.textContent = "Could not load pools";
  });

  window.SwimmingPoolsPage = {
    pools: function () { return pools; },
    visiblePools: visiblePools,
    look: function () { return look; },
    view: function () { return view; },
    setLook: function (next) {
      look = next;
      applyLook();
    },
    tileById: tileById,
    stage: stage,
    grid: grid,
    mapState: function () {
      return {
        zoom: mapCam.zoom,
        stats: mapPaintStats,
        w: mapBase ? mapBase.w : 0,
        h: mapBase ? mapBase.h : 0
      };
    }
  };
})();
