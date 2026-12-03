/* Rug group tags and region dropdown.
   Hiding starts only after html.rk-ready, so the page stays intact without JavaScript.
   Region slugs match data-region on each .rk-type. */
(function () {
  var nav = document.getElementById("rk-jump");
  var fold = document.getElementById("rk-tagfold");
  var toggle = document.getElementById("rk-tags-toggle");
  var drop = document.getElementById("rk-tagdrop");
  var tags = document.getElementById("rk-tags");
  if (!nav || !fold || !toggle || !drop || !tags) return;

  /* In-page section anchors, not tags. They scroll and leave the filter alone. */
  var SECTION_JUMPS = {
    checks: true,
    "pile-knot-weave": true,
    sources: true,
    "open-knot": true,
    "open-pile": true,
    "open-structure": true,
    "open-motifs": true,
    "open-colours": true,
    "open-edges": true,
    "baluch-motifs": true,
    "baluch-knot": true,
    "baluch-pile": true,
    "baluch-structure": true,
    "baluch-colours": true,
    "baluch-edges": true,
    "baluch-region": true,
    "baluch-marks": true,
    "baluch-size": true
  };
  var REGIONS = {
    turkmen: [
      { id: "amu-darya", label: "Amu Darya" },
      { id: "akhal-merv", label: "Akhal and Merv" },
      { id: "khiva", label: "Khiva" },
      { id: "northern-afghanistan", label: "Northern Afghanistan" },
      { id: "other", label: "Other / unspecified" }
    ],
    persian: [
      { id: "heriz-district", label: "Heriz district" },
      { id: "sarab", label: "Sarab" },
      { id: "ardabil", label: "Ardabil" },
      { id: "north-west-iran", label: "North-west Iran" },
      { id: "kurdistan", label: "Kurdistan" },
      { id: "hamadan", label: "Hamadan" },
      { id: "kurdish-iran-anatolia", label: "Western Iran and eastern Anatolia" },
      { id: "sultanabad-arak", label: "Sultanabad / Arak" },
      { id: "fars", label: "Fars" },
      { id: "kerman", label: "Kerman" },
      { id: "khorasan-sistan", label: "Khorasan and Sistan" },
      { id: "other", label: "Other / unspecified" }
    ],
    caucasian: [
      { id: "kazak", label: "Kazak" },
      { id: "moghan", label: "Moghan" },
      { id: "kuba", label: "Kuba" },
      { id: "shirvan", label: "Shirvan" },
      { id: "karabagh", label: "Karabagh" },
      { id: "gendje", label: "Gendje" },
      { id: "zakatala", label: "Zakatala" },
      { id: "lezghi", label: "Lezghi" },
      { id: "other", label: "Other / unspecified" }
    ],
    anatolian: [
      { id: "usak", label: "Uşak" },
      { id: "central-anatolia", label: "Central Anatolia" },
      { id: "prayer-towns", label: "Ladik, Kayseri and others" },
      { id: "hereke", label: "Hereke" },
      { id: "hakkari-van", label: "Hakkari / Van" },
      { id: "other", label: "Other / unspecified" }
    ],
    egyptian: [
      { id: "mamluk", label: "Mamluk" }
    ],
    chinese: [
      { id: "northern-china", label: "Northern China" },
      { id: "east-turkestan", label: "East Turkestan" }
    ],
    european: [
      { id: "scandinavia", label: "Sweden, Finland and Norway" },
      { id: "europe-and-us", label: "Europe and the US" }
    ],
    american: [
      { id: "navajo", label: "Navajo" },
      { id: "hooked", label: "USA and Canada" }
    ],
    flatweaves: [
      { id: "kilim", label: "Kilim" },
      { id: "bessarabia", label: "Bessarabia" },
      { id: "soumak", label: "Soumak" },
      { id: "other", label: "Other / unspecified" }
    ]
  };

  var names = {};
  var links = nav.querySelectorAll("a[href^='#']");
  for (var n = 0; n < links.length; n++) {
    names[links[n].getAttribute("href").slice(1)] = links[n].textContent.replace(/\s+/g, " ").trim();
  }

  var current = { tag: "", region: "" };
  var builtFor = "";
  var fromPop = false;

  try { history.scrollRestoration = "manual"; } catch (e) {}

  function elementFrom(target) {
    if (!target) return null;
    if (target.nodeType === 1) return target;
    return target.parentElement;
  }

  function hashFor(tag, region) {
    if (!tag) return "";
    if (!region) return "#tag=" + tag;
    return "#tag=" + tag + "&region=" + region;
  }

  function urlWithoutHash() {
    return location.pathname + location.search;
  }

  function readHash(hash) {
    var raw = (hash || "").replace(/^#/, "");
    var out = { tag: "", region: "", scroll: null, jump: false };
    if (!raw) return out;
    if (raw.indexOf("tag=") !== -1) {
      var params = new URLSearchParams(raw);
      var tag = (params.get("tag") || "").toLowerCase();
      var region = (params.get("region") || "").toLowerCase();
      if (REGIONS[tag]) {
        out.tag = tag;
        out.region = region;
      }
      return out;
    }
    var id = raw;
    try { id = decodeURIComponent(raw); } catch (e) {}
    if (SECTION_JUMPS[id]) {
      out.jump = true;
      out.scroll = document.getElementById(id);
      return out;
    }
    if (REGIONS[id]) {
      out.tag = id;
      out.region = "all";
      out.scroll = document.getElementById(id);
      return out;
    }
    var el = document.getElementById(id);
    if (!el) return out;
    var sheet = document.getElementById("baluch-sheet");
    if (sheet && (el === sheet || sheet.contains(el))) {
      out.tag = "persian";
      out.region = "khorasan-sistan";
      out.scroll = el;
      return out;
    }
    var art = el.classList && el.classList.contains("rk-type") ? el : (el.closest ? el.closest(".rk-type") : null);
    if (!art) return out;
    var sec = art.closest ? art.closest(".rk-group") : null;
    if (!sec || !REGIONS[sec.id]) return out;
    out.tag = sec.id;
    out.region = art.getAttribute("data-region") || "";
    out.scroll = el;
    return out;
  }

  function setOpen(open) {
    if (!current.tag) open = false;
    fold.hidden = !current.tag;
    if (current.tag) fold.classList.add("rk-drop-motion");
    fold.classList.toggle("rk-drop-open", !!open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    drop.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) drop.removeAttribute("inert");
    else drop.setAttribute("inert", "");
    var buttons = tags.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      if (open) buttons[i].removeAttribute("tabindex");
      else buttons[i].setAttribute("tabindex", "-1");
    }
  }

  function buildDrop(tag) {
    while (tags.firstChild) tags.removeChild(tags.firstChild);
    var list = REGIONS[tag] || [];
    var label = names[tag] || tag;
    var spoken = [label + " regions: All in this group"];
    var i;
    for (i = 0; i < list.length; i++) spoken.push(list[i].label);
    tags.setAttribute("aria-label", spoken.join(", "));
    toggle.setAttribute("aria-label", label + " regions");
    addButton("all", "All in this group");
    for (i = 0; i < list.length; i++) addButton(list[i].id, list[i].label);
  }

  function addButton(id, label) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vsf-tag";
    btn.setAttribute("data-rk-region", id);
    btn.textContent = label;
    tags.appendChild(btn);
  }

  function markRegions() {
    var buttons = tags.querySelectorAll("button[data-rk-region]");
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute("data-rk-region") === current.region;
      buttons[i].classList.toggle("active", on);
      buttons[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function reflowMaps() {
    window.requestAnimationFrame(function () {
      if (window.rkMountBrMap) window.rkMountBrMap();
      if (window.rkRegionTimelineReflow) window.rkRegionTimelineReflow();
      window.requestAnimationFrame(function () {
        if (window.rkMountBrMap) window.rkMountBrMap();
        if (window.rkRegionTimelineReflow) window.rkRegionTimelineReflow();
      });
    });
  }

  function paint() {
    var groups = document.querySelectorAll(".rk-group");
    var i;
    for (i = 0; i < groups.length; i++) {
      groups[i].classList.toggle("rk-open", groups[i].id === current.tag);
    }
    var types = document.querySelectorAll(".rk-group .rk-type");
    for (i = 0; i < types.length; i++) {
      var art = types[i];
      var sec = art.closest(".rk-group");
      var inGroup = sec && sec.id === current.tag;
      var show = inGroup && (current.region === "all" || (current.region && art.getAttribute("data-region") === current.region));
      art.classList.toggle("rk-show", !!show);
    }
    var baluch = document.getElementById("baluch");
    var sheet = document.getElementById("baluch-sheet");
    var showSheet = !!(baluch && baluch.classList.contains("rk-show"));
    if (sheet) sheet.classList.toggle("rk-show", showSheet);
    for (i = 0; i < links.length; i++) {
      var id = links[i].getAttribute("href").slice(1);
      var on = id === current.tag;
      links[i].classList.toggle("active", on);
      if (on) links[i].setAttribute("aria-current", "true");
      else links[i].removeAttribute("aria-current");
    }
    if (current.tag !== builtFor) {
      buildDrop(current.tag);
      builtFor = current.tag;
    }
    markRegions();
    setOpen(!!current.tag);
    document.documentElement.classList.add("rk-ready");
    if (showSheet) reflowMaps();
  }

  function scrollToParsed(parsed, mode, state) {
    window.requestAnimationFrame(function () {
      if (mode === "pop" && state && typeof state.y === "number") window.scrollTo(0, state.y);
      else if (parsed.scroll) parsed.scroll.scrollIntoView();
    });
  }

  function sync(parsed, mode, state) {
    if (!parsed.jump) {
      current.tag = parsed.tag;
      current.region = parsed.region;
      paint();
    } else if (mode === "init") {
      paint();
    }
    if (mode !== "init" || parsed.scroll || parsed.jump) scrollToParsed(parsed, mode, state);
  }

  function select(tag, region) {
    var prev = { tag: current.tag, region: current.region };
    current.tag = tag;
    current.region = region;
    paint();
    var next = hashFor(tag, region);
    if ((location.hash || "") === next) return;
    var state = history.state || {};
    history.replaceState({
      y: window.scrollY,
      tag: typeof state.tag === "string" ? state.tag : prev.tag,
      region: typeof state.region === "string" ? state.region : prev.region
    }, "");
    history.pushState({ y: window.scrollY, tag: tag, region: region }, "", next || urlWithoutHash());
  }

  nav.addEventListener("click", function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var node = elementFrom(e.target);
    if (!node || !node.closest) return;
    var link = node.closest("a[href^='#']");
    if (!link || !nav.contains(link)) return;
    var id = link.getAttribute("href").slice(1);
    if (SECTION_JUMPS[id]) {
      if (current.tag) {
        e.preventDefault();
        var jumpEl = document.getElementById(id);
        if (jumpEl) jumpEl.scrollIntoView();
      }
      return;
    }
    if (!REGIONS[id]) return;
    e.preventDefault();
    if (current.tag === id) {
      select("", "");
      return;
    }
    select(id, "");
  });

  toggle.addEventListener("click", function () {
    if (!current.tag) return;
    setOpen(!fold.classList.contains("rk-drop-open"));
  });

  toggle.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowRight") return;
    if (!current.tag) return;
    setOpen(true);
    var first = tags.querySelector("button");
    if (!first) return;
    e.preventDefault();
    first.focus();
  });

  tags.addEventListener("click", function (e) {
    var node = elementFrom(e.target);
    if (!node || !node.closest) return;
    var btn = node.closest("button[data-rk-region]");
    if (!btn || !tags.contains(btn)) return;
    var region = btn.getAttribute("data-rk-region");
    if (current.region === region) select(current.tag, "");
    else select(current.tag, region);
  });

  tags.addEventListener("keydown", function (e) {
    var buttons = tags.querySelectorAll("button");
    var list = [];
    var i;
    for (i = 0; i < buttons.length; i++) list.push(buttons[i]);
    var index = list.indexOf(document.activeElement);
    if (index < 0) return;
    var next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (index + 1) % list.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (index - 1 + list.length) % list.length;
    else return;
    e.preventDefault();
    list[next].focus();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!fold.classList.contains("rk-drop-open")) return;
    setOpen(false);
    toggle.focus();
  });

  window.addEventListener("popstate", function (e) {
    fromPop = true;
    sync(readHash(location.hash), "pop", e.state);
    window.setTimeout(function () { fromPop = false; }, 0);
  });

  window.addEventListener("hashchange", function () {
    if (fromPop) return;
    sync(readHash(location.hash), "hash", null);
  });

  var initial = readHash(location.hash);
  sync(initial, "init", null);
  history.replaceState({ y: window.scrollY, tag: current.tag, region: current.region }, "");
})();

/* Map tiles only. Adapted from js/vacant.js tileXY / mountMap.
   Zoom 5 frames the eastern Iran / Afghanistan border inside the 148px box.
   The latitude and longitude below are the frame centre, not a cited weaving point,
   and they are not printed. No location dot: no source gives a precise centre. */
(function () {
  var lat = 33.6;
  var lon = 60.6;
  var z = 5;

  function tileXY(latitude, longitude, zoom) {
    var n = Math.pow(2, zoom);
    var x = ((longitude + 180) / 360) * n;
    var rad = (latitude * Math.PI) / 180;
    var y = (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n;
    return { x: x, y: y };
  }

  function place(box) {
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

    box.insertBefore(tiles, box.firstChild);
  }

  function mountBrMap() {
    var box = document.getElementById("br-map");
    if (!box) return;
    var existing = box.querySelector(".vsf-lb-tiles");
    var visible = box.offsetWidth > 0 && box.offsetHeight > 0;
    if (existing && existing.getAttribute("data-rk-live") === "1" && visible) return;
    if (!visible) {
      if (!existing) place(box);
      return;
    }
    if (existing) existing.parentNode.removeChild(existing);
    place(box);
    var tiles = box.querySelector(".vsf-lb-tiles");
    if (tiles) tiles.setAttribute("data-rk-live", "1");
  }

  window.rkMountBrMap = mountBrMap;
  mountBrMap();
})();
