/* Regional timeline map.
   Mount: <div class="region-timeline" data-region="baluch"></div>
   Data: data/regions/{region}.json next to the page, unless data-src is set.
   Format and how to add a region: rug-id/data/regions/README.md
   Dark tiles match the Vacant map (Esri World Dark Gray). Dots are circles. */
(function () {
  var script = document.currentScript;
  var ver = "";
  if (script && script.src && script.src.indexOf("?") >= 0) {
    ver = script.src.slice(script.src.indexOf("?"));
  }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ns = "http://www.w3.org/2000/svg";
  var reflows = [];

  function mercX(lon) {
    return (lon + 180) / 360;
  }

  function mercY(lat) {
    var clamped = Math.max(-85, Math.min(85, lat));
    var s = Math.sin(clamped * Math.PI / 180);
    return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
  }

  function walkCoords(coords, fn) {
    if (!coords || !coords.length) return;
    if (typeof coords[0] === "number") fn(coords[0], coords[1]);
    else {
      for (var i = 0; i < coords.length; i++) walkCoords(coords[i], fn);
    }
  }

  function boundsOf(data) {
    var b = null;
    function add(lon, lat) {
      if (!isFinite(lon) || !isFinite(lat)) return;
      if (!b) b = { w: lon, s: lat, e: lon, n: lat };
      else {
        if (lon < b.w) b.w = lon;
        if (lon > b.e) b.e = lon;
        if (lat < b.s) b.s = lat;
        if (lat > b.n) b.n = lat;
      }
    }
    var periods = data.periods || [];
    for (var i = 0; i < periods.length; i++) {
      var g = periods[i].geometry;
      if (g && g.coordinates) walkCoords(g.coordinates, add);
      var extra = periods[i].places || [];
      for (var j = 0; j < extra.length; j++) {
        if (extra[j].coordinates) add(extra[j].coordinates[0], extra[j].coordinates[1]);
      }
    }
    var places = data.places || [];
    for (var k = 0; k < places.length; k++) {
      if (places[k].coordinates) add(places[k].coordinates[0], places[k].coordinates[1]);
    }
    if (!b) return null;
    if (b.e - b.w < 0.2) {
      b.w -= 0.5;
      b.e += 0.5;
    }
    if (b.n - b.s < 0.2) {
      b.s -= 0.5;
      b.n += 0.5;
    }
    return b;
  }

  function pathOf(geometry, project) {
    if (!geometry) return "";
    var polys = [];
    if (geometry.type === "Polygon") polys = [geometry.coordinates];
    else if (geometry.type === "MultiPolygon") polys = geometry.coordinates;
    else return "";
    var d = "";
    for (var i = 0; i < polys.length; i++) {
      var rings = polys[i] || [];
      for (var r = 0; r < rings.length; r++) {
        var ring = rings[r];
        if (!ring || !ring.length) continue;
        for (var p = 0; p < ring.length; p++) {
          var xy = project(ring[p][0], ring[p][1]);
          d += (p ? "L" : "M") + xy[0].toFixed(1) + " " + xy[1].toFixed(1) + " ";
        }
        d += "Z ";
      }
    }
    return d;
  }

  function sourcesOf(period) {
    var list = period.sources || [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (typeof s === "string") out.push({ title: s, url: "" });
      else if (s && (s.title || s.url)) out.push({ title: s.title || s.url, url: s.url || "" });
    }
    return out;
  }

  function mount(el) {
    var region = el.getAttribute("data-region") || "";
    var explicit = el.getAttribute("data-src");
    var url = "";
    if (explicit) url = new URL(explicit, document.baseURI).href;
    else if (/^[a-z0-9-]+$/.test(region)) url = new URL("data/regions/" + region + ".json", document.baseURI).href;
    else return;
    if (ver && url.indexOf("?") < 0) url += ver;

    el.setAttribute("role", "group");

    var frame = document.createElement("div");
    frame.className = "rt-frame";
    var tiles = document.createElement("div");
    tiles.className = "rt-tiles";
    tiles.setAttribute("aria-hidden", "true");
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "rt-svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var pathA = document.createElementNS(ns, "path");
    var pathB = document.createElementNS(ns, "path");
    pathA.setAttribute("class", "rt-shape");
    pathB.setAttribute("class", "rt-shape");
    pathA.style.opacity = "0";
    pathB.style.opacity = "0";
    var labels = document.createElementNS(ns, "g");
    svg.appendChild(pathA);
    svg.appendChild(pathB);
    svg.appendChild(labels);
    var periodEl = document.createElement("p");
    periodEl.className = "rt-period";
    frame.appendChild(tiles);
    frame.appendChild(svg);
    frame.appendChild(periodEl);

    var slider = document.createElement("label");
    slider.className = "rt-slider";
    var sr = document.createElement("span");
    sr.className = "rt-sr";
    sr.textContent = "Time period";
    var range = document.createElement("input");
    range.className = "rt-range";
    range.type = "range";
    range.min = "0";
    range.step = "1";
    range.value = "0";
    var ticks = document.createElement("div");
    ticks.className = "rt-ticks";
    ticks.setAttribute("aria-hidden", "true");
    var caption = document.createElement("p");
    caption.className = "rt-caption";
    var note = document.createElement("p");
    note.className = "rt-note";

    el.appendChild(frame);
    slider.appendChild(sr);
    slider.appendChild(range);
    el.appendChild(slider);
    el.appendChild(ticks);
    el.appendChild(caption);
    el.appendChild(note);

    var data = null;
    var index = 0;
    var view = null;
    var front = 0;
    var token = 0;
    var paths = [pathA, pathB];

    function fail(message) {
      periodEl.textContent = message;
      slider.hidden = true;
      ticks.hidden = true;
      caption.hidden = true;
      note.hidden = true;
    }

    function project(lon, lat) {
      return [mercX(lon) * view.world - view.originX, mercY(lat) * view.world - view.originY];
    }

    function layout() {
      var width = frame.clientWidth;
      var height = frame.clientHeight;
      if (width < 20 || height < 20 || !data) return;
      var b = data._bounds;
      var padX = 16;
      var padTop = 14;
      var padBottom = 42;
      var innerW = Math.max(40, width - padX * 2);
      var innerH = Math.max(40, height - padTop - padBottom);
      var dx = mercX(b.e) - mercX(b.w);
      var dy = mercY(b.s) - mercY(b.n);
      if (!(dx > 0) || !(dy > 0)) return;
      var z = 1;
      var tryZ;
      for (tryZ = 1; tryZ <= 8; tryZ++) {
        var attempt = 256 * Math.pow(2, tryZ);
        if (dx * attempt <= innerW && dy * attempt <= innerH) z = tryZ;
      }
      var world = 256 * Math.pow(2, z);
      var originX = ((mercX(b.w) + mercX(b.e)) / 2) * world - (padX + innerW / 2);
      var originY = ((mercY(b.n) + mercY(b.s)) / 2) * world - (padTop + innerH / 2);
      view = { world: world, originX: originX, originY: originY, width: width, height: height, z: z };

      svg.setAttribute("width", String(width));
      svg.setAttribute("height", String(height));
      svg.setAttribute("viewBox", "0 0 " + width + " " + height);
      svg.style.width = width + "px";
      svg.style.height = height + "px";

      while (tiles.firstChild) tiles.removeChild(tiles.firstChild);
      var x0 = Math.floor(originX / 256);
      var x1 = Math.floor((originX + width) / 256);
      var y0 = Math.floor(originY / 256);
      var y1 = Math.floor((originY + height) / 256);
      var across = x1 - x0 + 1;
      var down = y1 - y0 + 1;
      if (across > 0 && down > 0 && across * down <= 40) {
        for (var ty = y0; ty <= y1; ty++) {
          for (var tx = x0; tx <= x1; tx++) {
            var im = document.createElement("img");
            im.alt = "";
            im.draggable = false;
            im.style.left = (tx * 256 - originX) + "px";
            im.style.top = (ty * 256 - originY) + "px";
            im.src = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/" + z + "/" + ty + "/" + tx;
            im.onerror = function () {
              this.style.display = "none";
            };
            tiles.appendChild(im);
          }
        }
      }
    }

    function placesNow() {
      var period = data.periods[index];
      return (data.places || []).concat(period.places || []);
    }

    function drawLabels() {
      while (labels.firstChild) labels.removeChild(labels.firstChild);
      var places = placesNow();
      var bar = 36;
      for (var i = 0; i < places.length; i++) {
        var place = places[i];
        if (!place.coordinates || !place.name) continue;
        var xy = project(place.coordinates[0], place.coordinates[1]);
        if (xy[0] < -20 || xy[1] < -20 || xy[0] > view.width + 20 || xy[1] > view.height - bar) continue;
        var dot = document.createElementNS(ns, "circle");
        dot.setAttribute("class", "rt-dot");
        dot.setAttribute("cx", xy[0].toFixed(1));
        dot.setAttribute("cy", xy[1].toFixed(1));
        dot.setAttribute("r", "5");
        labels.appendChild(dot);
        var approx = place.name.length * 7.2 + 8;
        var anchor = "start";
        var dx = 8;
        if (xy[0] + approx > view.width - 8) {
          anchor = "end";
          dx = -8;
        }
        var text = document.createElementNS(ns, "text");
        text.setAttribute("class", "rt-name");
        text.setAttribute("x", xy[0].toFixed(1));
        text.setAttribute("y", xy[1].toFixed(1));
        text.setAttribute("dx", String(dx));
        text.setAttribute("dy", "4");
        text.setAttribute("text-anchor", anchor);
        text.textContent = place.name;
        labels.appendChild(text);
      }
    }

    function paint(animate) {
      if (!view || !data) return;
      var period = data.periods[index];
      var d = pathOf(period.geometry, project);
      var incoming = paths[1 - front];
      var outgoing = paths[front];
      incoming.setAttribute("d", d);
      var my = ++token;
      if (!animate || reduce) {
        incoming.style.opacity = "1";
        outgoing.style.opacity = "0";
      } else {
        incoming.style.opacity = "0";
        requestAnimationFrame(function () {
          if (my !== token) return;
          requestAnimationFrame(function () {
            if (my !== token) return;
            incoming.style.opacity = "1";
            outgoing.style.opacity = "0";
          });
        });
      }
      front = 1 - front;
      drawLabels();
      var years = period.years || "";
      periodEl.textContent = period.label + (years ? "  " + years : "");
      var ticksNodes = ticks.children;
      for (var t = 0; t < ticksNodes.length; t++) {
        ticksNodes[t].classList.toggle("rt-tick-on", t === index);
      }
      range.value = String(index);
      range.setAttribute("aria-valuenow", String(index));
      range.setAttribute("aria-valuetext", period.label + (years ? ", " + years : ""));
      note.textContent = period.note || "";
      note.hidden = !period.note;
      caption.textContent = "";
      caption.appendChild(document.createTextNode("Approximate extents. Sources: "));
      var sources = sourcesOf(period);
      for (var s = 0; s < sources.length; s++) {
        if (s) caption.appendChild(document.createTextNode("; "));
        if (sources[s].url) {
          var a = document.createElement("a");
          a.href = sources[s].url;
          a.textContent = sources[s].title;
          caption.appendChild(a);
        } else {
          caption.appendChild(document.createTextNode(sources[s].title));
        }
      }
      caption.appendChild(document.createTextNode("."));
    }

    function apply(next, animate) {
      if (!data || !data.periods.length) return;
      if (next < 0) next = 0;
      if (next > data.periods.length - 1) next = data.periods.length - 1;
      index = next;
      paint(animate);
    }

    range.addEventListener("input", function () {
      apply(parseInt(range.value, 10) || 0, true);
    });

    reflows.push(function () {
      layout();
      paint(false);
    });

    var resizeTimer = 0;
    function schedule() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        layout();
        paint(false);
      }, 60);
    }
    if (window.ResizeObserver) {
      var observer = new ResizeObserver(schedule);
      observer.observe(frame);
    } else {
      window.addEventListener("resize", schedule);
    }

    fetch(url)
      .then(function (res) {
        if (!res.ok) throw new Error("status");
        return res.json();
      })
      .then(function (json) {
        if (!json || !json.periods || !json.periods.length) {
          fail("No periods to show.");
          return;
        }
        json._bounds = boundsOf(json);
        if (!json._bounds) {
          fail("No periods to show.");
          return;
        }
        data = json;
        el.setAttribute("aria-label", (json.title || region || "Region") + " timeline");
        if (sr.textContent === "Time period" && json.title) sr.textContent = json.title + " time period";
        range.max = String(json.periods.length - 1);
        range.setAttribute("aria-valuemin", "0");
        range.setAttribute("aria-valuemax", range.max);
        for (var i = 0; i < json.periods.length; i++) {
          var tick = document.createElement("span");
          tick.className = "rt-tick";
          tick.textContent = json.periods[i].label || "";
          ticks.appendChild(tick);
        }
        layout();
        apply(0, false);
      })
      .catch(function () {
        fail("This region could not be loaded.");
      });
  }

  var nodes = document.querySelectorAll(".region-timeline[data-region]");
  for (var n = 0; n < nodes.length; n++) mount(nodes[n]);

  window.rkRegionTimelineReflow = function () {
    for (var i = 0; i < reflows.length; i++) reflows[i]();
  };
})();
