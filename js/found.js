/* Found Photographs: column size, row / table / antigravity layouts, hover, flip, lightbox. */

/* Gallery and tag handoff. The gallery fills the layout methods. The tag
   code fills tagLayout, layoutCluster, and mountTags, and calls only this
   object. The compact index loads through window.fpIndexReady. */
window.fpGallery = {
  holdReleased: false,
  holdGlide: null,
  runGlides: null,
  dropMotion: null,
  columnWidth: null,
  aspectHeight: null,
  tableSpreadHeight: null,
  fitTableHeight: null,
  seatTable: null,
  easeCovers: null,
  tagLayout: null,
  layoutCluster: null,
  mountTags: null
};

/* Timing for Found Photographs. The numbers are the ones the page already used. */
var FP_TIME = {
  REVEAL: 700,
  TAGS_WAIT: 4000,
  IMAGE_GIVE_UP: 20000,
  AG_SHADE_TAIL: 800,
  GLIDE_PAD: 90,
  HOVER_SOON: 60,
  HOVER_AFTER_LAYOUT: 80,
  FACE_FADE: 240,
  NO_BACK: 900,
  HINT: 1600,
  LB_CLOSE: 340,
  DRAG_CLICK_GAP: 40,
  TILE_LEAVE: 600,
  RESIZE: 150,
  FOLD: 280,
  ABOUT_CLOSE: 480,
  /* Throw back onto the table: each print leaves on its own clock. */
  TOSS_DUR_MIN: 340,
  TOSS_DUR_SPAN: 160,
  TOSS_DELAY_MAX: 120,
  TOSS_LAUNCH: 16,
  TOSS_LAUNCH_SPAN: 18,
  TOSS_SIDE: 28
};

(function () {
  var COL_KEY = "fpZoomCols";
  var LAYOUT_KEY = "fpLayout";
  var POS_KEY = "fpTablePosV2";
  var TIGHT_KEY = "fpTableShuffleTight";
  var MIN = 6;
  var MAX = 20;
  var DEF = 6;
  var PRINT_MAX = 430;
  /* Row hover: large end of the size slider is 1.03, small end is 1.12. */
  var HOVER_AT_LARGE = 1.03;
  var HOVER_AT_SMALL = 1.12;
  var HYST = 0.72;
  var DRAG_THRESH = 5;
  var SC_MIN = 0.94;
  var SC_MAX = 1.06;
  var zTop = 30;
  var itemDrag = null;
  var zLock = null;
  var draggingSlider = false;
  var zVal = null;
  var pendingCols = null;
  var lazyIo = null;
  /* How far ahead of the viewport an off-screen tile may start loading. */
  var LAZY_LEAD = 200;
  /* Same limit box as the w_800 file, stepped down. w_200 is the file a
     2x phone actually picks (tiles are about 80–120 CSS pixels). */
  var THUMB_WIDTHS = [200, 400, 800];
  /* Table and Antigravity place at most this many prints. At today's 622
     the cap is never reached, so those layouts stay as they are. */
  var FP_SCATTER_CAP = 700;
  var fpIndex = null;
  var fpIds = [];
  var fpShuffle = [];
  var fpOrder = [];
  var fpPool = [];
  var fpById = new Map();
  var fpWinKey = "";
  var fpSample = null;
  var fpSampleKey = "";
  var fpScrollRaf = 0;
  var fpGeom = null;
  var fpGeomKey = "";
  var fpOrderGen = 0;

  function fisherYates(list) {
    var i;
    for (i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var held = list[i];
      list[i] = list[j];
      list[j] = held;
    }
    return list;
  }

  function fpPhoto(id) {
    var ar = (fpIndex.ar[id] || 8500) / 10000;
    var names = [];
    var tg = fpIndex.tg[id] || [];
    var i;
    for (i = 0; i < tg.length; i++) {
      var name = fpIndex.tags[tg[i]];
      if (name && names.indexOf(name) < 0) names.push(name);
    }
    return {
      key: fpIndex.key[id] || "",
      bk: fpIndex.bk[id] || "",
      ar: ar,
      sv: (fpIndex.sv && fpIndex.sv[String(id)]) || "",
      loc: (fpIndex.loc && fpIndex.loc[String(id)]) || null,
      cut: fpCutDir(fpIndex.key[id] || ""),
      tags: names
    };
  }

  /* Fronts with the scanner bed cut away: a transparent PNG under cutouts/.
     The original JPG stays where it was; only the gallery points elsewhere. */
  var fpCutSet = null;
  function fpCutDir(key) {
    if (!key) return "";
    if (!fpCutSet) {
      fpCutSet = {};
      (fpIndex.co || []).forEach(function (k) { fpCutSet[k] = "cutouts"; });
      (fpIndex.co2 || []).forEach(function (k) { fpCutSet[k] = "cutouts-v2"; });
    }
    return fpCutSet[key] || "";
  }

  function fpSizedUrl(key, w, cut) {
    if (!key) return "";
    var cloud = fpIndex.cloud || "vtyvhdpv";
    var path = cut ? "found-photographs/found-photographs/" + cut + "/" + key + ".png" : "found-photographs/found-photographs/" + key + ".jpg";
    return "https://res.cloudinary.com/" + cloud + "/image/upload/f_auto,q_auto,c_limit,w_" + w + ",h_" + w + "/" + path;
  }

  function grid() {
    return document.querySelector(".fp-grid");
  }

  function tiles() {
    var g = grid();
    if (!g) return [];
    return Array.prototype.slice.call(g.querySelectorAll(".fp-tile")).sort(function (a, b) {
      return (+a.getAttribute("data-order") || 0) - (+b.getAttribute("data-order") || 0);
    });
  }

  function clampCols(n) {
    return Shared.clampCount(n, MIN, MAX, DEF);
  }

  function phoneSlider() {
    return Shared.isPhone();
  }

  function tabletSlider() {
    return Shared.isTablet();
  }

  function sliderBand() {
    if (phoneSlider()) return "phone";
    if (tabletSlider()) return "tablet";
    return "desk";
  }

  function sliderEnds() {
    if (phoneSlider()) return { min: 3, max: 7 };
    if (tabletSlider()) return { min: 4, max: 18 };
    return { min: MIN, max: MAX };
  }

  /* Tablet column counts sit on a shorter track so each slider position is
     about a fifth wider, with 4 across at the large end. Store the desktop
     equivalent so a tablet visit does not overwrite a desktop size. */
  function desktopColsForStore(n) {
    n = Math.round(+n);
    if (!tabletSlider()) return n;
    var ends = sliderEnds();
    var t = (n - ends.min) / (ends.max - ends.min);
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    return Math.round(MIN + t * (MAX - MIN));
  }

  function colsForThisScreen(stored) {
    stored = clampCols(stored);
    if (!tabletSlider()) return stored;
    var ends = sliderEnds();
    var t = (stored - MIN) / (MAX - MIN);
    return Math.round(ends.min + t * (ends.max - ends.min));
  }

  function persistCols(n) {
    if (phoneSlider()) return;
    saveCols(desktopColsForStore(n));
  }

  function clampSlider(n) {
    var ends = sliderEnds();
    return Shared.clampRange(n, ends.min, ends.max);
  }

  function cols() {
    var g = grid();
    var raw = g ? g.getAttribute("data-columns") || DEF : DEF;
    if (phoneSlider() || tabletSlider()) return clampSlider(raw);
    return clampCols(raw);
  }

  function storedCols() {
    if (window.fpReadSaved) return window.fpReadSaved().cols;
    var n = DEF;
    try {
      n = parseInt(localStorage.getItem(COL_KEY), 10);
    } catch (e) {}
    return clampCols(n || DEF);
  }

  function savedCols() {
    try {
      var raw = localStorage.getItem(COL_KEY);
      if (raw == null || raw === "") return null;
      var n = Math.round(+raw);
      if (n >= MIN && n <= MAX) return n;
    } catch (e) {}
    return null;
  }

  function saveCols(n) {
    try {
      localStorage.setItem(COL_KEY, String(n));
    } catch (e) {}
  }

  function normalizeLayout(v) {
    if (v === "table") return "table";
    if (v === "antigravity") return "antigravity";
    return "row";
  }

  function layoutMode() {
    if (window.fpReadSaved) return window.fpReadSaved().layout;
    var v = "row";
    try {
      v = localStorage.getItem(LAYOUT_KEY) || "row";
    } catch (e) {}
    return normalizeLayout(v);
  }

  function saveLayout(v) {
    v = normalizeLayout(v);
    try {
      localStorage.setItem(LAYOUT_KEY, v);
    } catch (e) {}
    return v;
  }

  function isTable() {
    return layoutMode() === "table";
  }

  function isAg() {
    return layoutMode() === "antigravity";
  }

  function isScatter() {
    return isTable() || isAg();
  }

  function imgOf(tile) {
    return tile.querySelector("img");
  }

  function hiSrc(src, px) {
    return Shared.imageSrc(src, px);
  }

  function galleryBox(nw, nh, allowUpscale) {
    if (!(nw > 1) || !(nh > 1)) return null;
    var maxW = Math.min(window.innerWidth * 0.96, 1600);
    var maxH = window.innerHeight * 0.92;
    var fit = Math.min(maxW / nw, maxH / nh);
    if (!allowUpscale && fit > 1) fit = 1;
    fit *= 0.81;
    return { w: nw * fit, h: nh * fit };
  }

  function lockGalleryBox(img, nw, nh, allowUpscale) {
    var box = galleryBox(nw, nh, allowUpscale);
    if (!box || !img) return;
    img.style.width = box.w.toFixed(2) + "px";
    img.style.height = box.h.toFixed(2) + "px";
    img.style.maxWidth = "none";
    img.style.maxHeight = "none";
  }

  /* Front and back are the same print. The face that opened sets the box;
     the other face fills that box instead of sizing from its own scan. */
  function fillOpenBox(from, img) {
    if (!from || !img) return;
    img.style.width = from.style.width;
    img.style.height = from.style.height;
    img.style.maxWidth = "none";
    img.style.maxHeight = "none";
    img.style.objectFit = "fill";
  }

  function hasBack(tile) {
    return !!(tile.getAttribute("data-back") || "").trim();
  }

  function posKey(tile) {
    var src = tile.getAttribute("data-front") || "";
    var base = (src.match(/FastFoto_[^/?#]+/i) || src.match(/[^/]+\.(?:jpe?g|png|webp)/i) || [src])[0];
    /* A cut-out front is a .png; keep the saved table spot keyed on the .jpg name. */
    return (base || src).split("?")[0].replace(/^(FastFoto_[^/]+)\.png$/i, "$1.jpg");
  }

  function loadPos() {
    try {
      var raw = localStorage.getItem(POS_KEY);
      var o = raw ? JSON.parse(raw) : {};
      return o && typeof o === "object" ? o : {};
    } catch (e) {
      return {};
    }
  }

  function savePos(map) {
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(map || {}));
    } catch (e) {}
  }

  function hasTableArrangement() {
    var map = loadPos();
    var k;
    for (k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k)) return true;
    }
    return false;
  }

  /* A saved spread with no angle at all is the straight pose left behind
     when landing used to record a missing tilt as zero. */
  function arrangementHasTilt() {
    var map = loadPos();
    var k;
    for (k in map) {
      if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
      var rec = map[k];
      if (rec && typeof rec.r === "number" && rec.r !== 0) return true;
    }
    return false;
  }

  function clampSc(s) {
    s = +s;
    if (!(s > 0)) return 1;
    if (s < SC_MIN) return SC_MIN;
    if (s > SC_MAX) return SC_MAX;
    return s;
  }

  function gapPx(g) {
    var raw = getComputedStyle(g).columnGap || getComputedStyle(g).gap || "16px";
    var n = parseFloat(raw);
    return n > 0 ? n : 16;
  }

  function tileWidth(g) {
    g = g || grid();
    var n = cols();
    var w = (g && g.clientWidth) || Math.min(document.documentElement.clientWidth || 900, 1200);
    var gap = g ? gapPx(g) : 16;
    var colW = n > 0 ? (w - gap * Math.max(0, n - 1)) / n : w;
    return Math.max(72, Math.min(PRINT_MAX, Math.floor(colW)));
  }

  function columnWidth(g) {
    g = g || grid();
    var n = cols();
    var w = (g && g.clientWidth) || Math.min(document.documentElement.clientWidth || 900, 1200);
    var gap = g ? gapPx(g) : 16;
    var colW = n > 0 ? (w - gap * Math.max(0, n - 1)) / n : w;
    if (!(colW > 1)) colW = w;
    return Math.min(PRINT_MAX, colW);
  }

  function tileHeight(tile, tw) {
    var ar = parseFloat(tile.style.getPropertyValue("--fp-ar"));
    if (!(ar > 0.2 && ar < 5)) ar = 0.85;
    return Math.max(80, tw / ar);
  }

  function aspectHeight(tile, tw) {
    var ar = parseFloat(tile.style.getPropertyValue("--fp-ar"));
    if (!(ar > 0.2 && ar < 5)) ar = 0.85;
    return tw / ar;
  }

  function syncAspect(tile) {
    var img = imgOf(tile);
    if (!img) return;
    if (tile.style.getPropertyValue("--fp-ar")) return;
    var go = function () {
      if (tile.style.getPropertyValue("--fp-ar")) return;
      if (!(img.naturalWidth > 1 && img.naturalHeight > 1)) return;
      var ar = (img.naturalWidth / img.naturalHeight).toFixed(5);
      tile.style.setProperty("--fp-ar", ar);
    };
    if (img.complete && img.naturalWidth > 1) go();
    else img.addEventListener("load", go, { once: true });
  }

  function releaseHold(g, fade) {
    if (!g || !g.classList.contains("fp-hold")) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fade || reduce) {
      g.classList.remove("fp-hold");
      g.classList.remove("fp-reveal");
      return;
    }
    g.classList.add("fp-reveal");
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!g.classList.contains("fp-hold")) return;
        g.classList.remove("fp-hold");
      });
    });
    var clear = function (ev) {
      if (ev && ev.target !== g) return;
      g.removeEventListener("transitionend", clear);
      g.classList.remove("fp-reveal");
    };
    g.addEventListener("transitionend", clear);
    setTimeout(function () { g.classList.remove("fp-reveal"); }, FP_TIME.REVEAL);
  }

  function settleArrival() {
    var g = grid();
    if (!g || !g.classList.contains("fp-hold")) return;
    var imgs = Array.prototype.slice.call(g.querySelectorAll(".fp-tile > img"));
    var left = imgs.length;
    var waited = false;
    var opened = false;
    function finish() {
      if (opened) return;
      opened = true;
      if (!g.classList.contains("fp-hold")) return;
      imgs.forEach(function (img) {
        if (!(img.naturalWidth > 0)) {
          if (!img.complete) {
            img.style.opacity = "0";
            var show = function () {
              img.removeEventListener("load", show);
              img.removeEventListener("error", show);
              img.style.opacity = "";
            };
            img.addEventListener("load", show);
            img.addEventListener("error", show);
          }
          return;
        }
        img.style.filter = "contrast(1)";
      });
      void g.offsetWidth;
      imgs.forEach(function (img) {
        img.style.filter = "";
      });
      /* Tags start loading in the document head. Hold the photos until they
         are mounted so the bar and the prints appear together. A failed or
         stalled file still opens the page. */
      var paint = function () {
        if (window.fpGallery.holdReleased) return;
        window.fpGallery.holdReleased = true;
        releaseHold(g, waited);
      };
      var ready = window.fpTagsReady;
      if (!ready || !ready.then) {
        paint();
        return;
      }
      var timer = setTimeout(paint, FP_TIME.TAGS_WAIT);
      ready.then(function (data) {
        clearTimeout(timer);
        if (window.fpGallery.mountTags) window.fpGallery.mountTags(data);
        paint();
      }).catch(function () {
        clearTimeout(timer);
        paint();
      });
    }
    function note(late) {
      if (opened) return;
      if (late) waited = true;
      left -= 1;
      if (left <= 0) finish();
    }
    if (!imgs.length) {
      finish();
      return;
    }
    imgs.forEach(function (img) {
      /* Unloaded tiles keep their box and must not hold the page open. */
      if (!img.getAttribute("src")) {
        note(false);
        return;
      }
      var late = !(img.naturalWidth > 0);
      var onDone = function () {
        if (img._fpSettled) return;
        if (!(img.naturalWidth > 0) && !img.complete) return;
        img._fpSettled = true;
        img.removeEventListener("load", onDone);
        img.removeEventListener("error", onDone);
        note(late);
      };
      img.addEventListener("load", onDone);
      img.addEventListener("error", onDone);
      onDone();
    });
    setTimeout(finish, FP_TIME.IMAGE_GIVE_UP);
  }

  function viewSize() {
    return {
      vh: window.innerHeight || document.documentElement.clientHeight || 800,
      vw: window.innerWidth || document.documentElement.clientWidth || 800
    };
  }

  function tileOnScreen(tile) {
    var r = tile.getBoundingClientRect();
    if (!(r.width > 0 || r.height > 0)) return false;
    var v = viewSize();
    return r.bottom > 0 && r.top < v.vh && r.right > 0 && r.left < v.vw;
  }

  function thumbCssPx(tile) {
    var w = tile ? parseFloat(tile.style.getPropertyValue("--fp-tile-w")) : NaN;
    if (!(w > 0)) w = tileWidth();
    return w;
  }

  /* Same limit box as the w_800 file (c_limit, so nothing is cropped).
     f_auto and q_auto stay their own segments. The width and height live in
     one segment with the commas encoded, because a raw comma would split srcset. */
  function cloudinarySized(url, w) {
    var mark = url.match(/\/image\/upload\/([^/]+)\/(.+)$/);
    if (!mark || !/w_\d+/.test(mark[1])) return "";
    var origin = url.slice(0, url.indexOf("/image/upload/"));
    return origin + "/image/upload/f_auto/q_auto/c_limit%2Cw_" + w + "%2Ch_" + w + "/" + mark[2];
  }

  function commaThumb(url) {
    var m = url.match(/^(.*)\/image\/upload\/.*?c_limit(?:%2C|,)w_(\d+)(?:%2C|,)h_\d+\/(.+)$/);
    if (!m) return url;
    return m[1] + "/image/upload/f_auto,q_auto,c_limit,w_" + m[2] + ",h_" + m[2] + "/" + m[3];
  }

  function thumbPick(cssPx) {
    var need = cssPx * (window.devicePixelRatio || 1);
    var i;
    for (i = 0; i < THUMB_WIDTHS.length; i++) {
      if (THUMB_WIDTHS[i] >= need) return THUMB_WIDTHS[i];
    }
    return THUMB_WIDTHS[THUMB_WIDTHS.length - 1];
  }

  function syncThumbSizes() {
    tiles().forEach(function (tile) {
      var img = imgOf(tile);
      if (!img || !img.getAttribute("srcset")) return;
      var text = Math.max(1, Math.round(thumbCssPx(tile))) + "px";
      if (img.getAttribute("sizes") !== text) img.setAttribute("sizes", text);
    });
  }

  function assignPhoto(tile) {
    var img = imgOf(tile);
    if (!img || img.getAttribute("src")) return;
    var url = tile.getAttribute("data-front") || "";
    if (!url) return;
    var css = thumbCssPx(tile);
    var chosen = thumbPick(css);
    var src = cloudinarySized(url, chosen) || url;
    var parts = [];
    var i;
    for (i = 0; i < THUMB_WIDTHS.length; i++) {
      var sized = cloudinarySized(url, THUMB_WIDTHS[i]);
      if (sized) parts.push(sized + " " + THUMB_WIDTHS[i] + "w");
    }
    img.decoding = "async";
    if (parts.length > 1) {
      img.setAttribute("sizes", Math.max(1, Math.round(css)) + "px");
      img.setAttribute("srcset", parts.join(", "));
    }
    /* On screen, fetch with the opening. Off screen, native lazy. The
       observer only hands a tile over once it is inside the short lead. */
    img.setAttribute("loading", tileOnScreen(tile) ? "eager" : "lazy");
    img.src = src;
  }

  function armLazy() {
    syncThumbSizes();
    var pending = [];
    tiles().forEach(function (tile) {
      var img = imgOf(tile);
      if (!img || img.getAttribute("src")) return;
      if (tileOnScreen(tile)) assignPhoto(tile);
      else pending.push(tile);
    });
    if (!pending.length) return;
    if (!window.IntersectionObserver) {
      pending.forEach(assignPhoto);
      return;
    }
    if (!lazyIo) {
      lazyIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          assignPhoto(entry.target);
          lazyIo.unobserve(entry.target);
        });
      }, { root: null, rootMargin: LAZY_LEAD + "px 0px", threshold: 0 });
    }
    pending.forEach(function (tile) { lazyIo.observe(tile); });
  }

  function setCount() {
    var c = document.querySelector(".fp-count");
    if (!c) return;
    if (fpIndex) {
      c.textContent = fpOrder.length + " of " + fpIndex.n;
      return;
    }
    var n = tiles().length;
    c.textContent = n + " of " + n;
  }

  function fillSlider(v) {
    var s = document.querySelector(".fp-zslider");
    if (!s) return;
    var ends = sliderEnds();
    s.min = String(ends.min);
    s.max = String(ends.max);
    if (draggingSlider) return;
    s.style.setProperty("--fp-p", (((v - ends.min) / (ends.max - ends.min)) * 100).toFixed(2) + "%");
    if (+s.value !== v) s.value = v;
  }

  function syncLayoutButtons() {
    var mode = layoutMode();
    var g = grid();
    if (g) g.setAttribute("data-fp-layout", mode);
    document.querySelectorAll(".fp-laybtn").forEach(function (b) {
      var on = b.getAttribute("data-fp-lay") === mode;
      b.classList.toggle("fp-lay-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var ag = document.querySelector(".fp-ag");
    if (ag) {
      var agOn = mode === "antigravity";
      ag.classList.toggle("fp-ag-on", agOn);
      ag.setAttribute("aria-pressed", agOn ? "true" : "false");
    }
    var scatter = mode === "table" || mode === "antigravity";
    document.body.classList.toggle("fp-under-menu", scatter);
    if (scatter) {
      var nav = document.querySelector(".bk-nav");
      if (nav) document.documentElement.style.setProperty("--fp-nav-h", nav.offsetHeight + "px");
    }
  }

  function applyRowWidths(g) {
    g = g || grid();
    if (!g || isScatter()) return;
    if (fpIndex) {
      renderRowWindow();
      return;
    }
    var tw = tileWidth(g);
    g.style.setProperty("--fp-cols", String(cols()));
    g.style.setProperty("--fp-tile-w", tw + "px");
    tiles().forEach(function (tile) {
      tile.style.setProperty("--fp-tile-w", tw + "px");
    });
  }

  function clearScatter(g) {
    if (!g) return;
    g.style.removeProperty("--fp-table-h");
    tiles().forEach(function (tile) {
      tile.style.removeProperty("--fp-nx");
      tile.style.removeProperty("--fp-ny");
      tile.style.removeProperty("--fp-sc");
      tile.style.removeProperty("--fp-z");
      tile.style.removeProperty("--fp-rot");
      tile.classList.remove("fp-dragging");
    });
  }

  function surfaceHeight(g, tw, items) {
    var gw = g.clientWidth || 800;
    var area = items.length * tw * tw * 1.12 * 0.62;
    var h = Math.ceil(area / Math.max(gw, 1));
    return Math.max(Math.floor((window.innerHeight || 700) * 0.72), h, Math.ceil(tw * 1.12 * 2.2));
  }

  function tableSpreadHeight(g, tw, items) {
    var base = surfaceHeight(g, tw, items);
    var vh = window.innerHeight || 700;
    return Math.ceil(Math.max(base * 1.55, vh * 1.4));
  }

  /* Nudge apart pairs that nearly cover each other. A little overlap stays.
     Equal-and-opposite pushes keep the scatter centred. */
  function easeCovers(pts, widthOf, heightOf, bounds, coverLimit) {
    var n = pts.length;
    var limit = coverLimit > 0 ? coverLimit : 0.36;
    var i;
    var j;
    var iter;
    for (iter = 0; iter < 22; iter++) {
      var worst = 0;
      for (i = 0; i < n; i++) {
        var aw = widthOf(i);
        var ah = heightOf(i);
        for (j = i + 1; j < n; j++) {
          var bw = widthOf(j);
          var bh = heightOf(j);
          var ax = pts[i].x;
          var ay = pts[i].y;
          var bx = pts[j].x;
          var by = pts[j].y;
          var ox = Math.min(ax + aw, bx + bw) - Math.max(ax, bx);
          var oy = Math.min(ay + ah, by + bh) - Math.max(ay, by);
          if (!(ox > 0) || !(oy > 0)) continue;
          var small = Math.min(aw * ah, bw * bh);
          if (!(small > 1)) continue;
          var cover = (ox * oy) / small;
          if (cover > worst) worst = cover;
          if (cover <= limit) continue;
          var dx = (bx + bw / 2) - (ax + aw / 2);
          var dy = (by + bh / 2) - (ay + ah / 2);
          var len = Math.hypot(dx, dy);
          if (len < 1) {
            dx = (j - i) || 1;
            dy = ((i * 5 + j) % 7) - 3;
            if (!dy) dy = 1;
            len = Math.hypot(dx, dy);
          }
          var push = Math.min(ox, oy) * (cover > 0.62 ? 0.55 : 0.34) * 0.5;
          var ux = dx / len;
          var uy = dy / len;
          pts[i].x -= ux * push;
          pts[i].y -= uy * push;
          pts[j].x += ux * push;
          pts[j].y += uy * push;
        }
      }
      if (bounds) {
        for (i = 0; i < n; i++) {
          if (pts[i].x < bounds.minX) pts[i].x = bounds.minX;
          else if (pts[i].x > bounds.maxX) pts[i].x = bounds.maxX;
        }
      }
      if (worst <= limit) break;
    }
  }

  function easeTileCovers(list, bounds) {
    var pts = [];
    list.forEach(function (tile) {
      if (!tile || tile.hidden) return;
      var w = parseFloat(tile.style.getPropertyValue("--fp-tile-w")) || tile.offsetWidth || 80;
      var h = tile.offsetHeight > 20 ? tile.offsetHeight : tileHeight(tile, w);
      pts.push({
        tile: tile,
        x: parseFloat(tile.style.getPropertyValue("--fp-nx")) || 0,
        y: parseFloat(tile.style.getPropertyValue("--fp-ny")) || 0,
        w: w,
        h: h
      });
    });
    easeCovers(pts, function (i) { return pts[i].w; }, function (i) { return pts[i].h; }, bounds);
    pts.forEach(function (p) {
      p.tile.style.setProperty("--fp-nx", p.x.toFixed(1) + "px");
      p.tile.style.setProperty("--fp-ny", p.y.toFixed(1) + "px");
    });
  }

  function fitTableHeight(g) {
    g = g || grid();
    if (!g || g.getAttribute("data-fp-layout") !== "table") return;
    var bottom = 0;
    var any = false;
    tiles().forEach(function (tile) {
      if (tile.hidden || tile.classList.contains("fp-tag-leave")) return;
      var ny = parseFloat(tile.style.getPropertyValue("--fp-ny"));
      if (!isFinite(ny)) return;
      var tw = parseFloat(tile.style.getPropertyValue("--fp-tile-w")) || columnWidth(g);
      var th = tile.offsetHeight > 20 ? tile.offsetHeight : tileHeight(tile, tw);
      var rot = Math.abs(parseFloat(tile.style.getPropertyValue("--fp-rot")) || 0) * Math.PI / 180;
      var overhang = Math.abs(Math.sin(rot)) * tw * 0.5;
      var end = ny + th + overhang;
      if (end > bottom) bottom = end;
      any = true;
    });
    if (!any) return;
    var buffer = (window.innerHeight || 700) * 0.18;
    g.style.setProperty("--fp-table-h", Math.ceil(Math.max(0, bottom) + buffer) + "px");
  }

  function freshTilt(used) {
    var deg = 0;
    var guard = 0;
    do {
      var sign = Math.random() < 0.5 ? -1 : 1;
      deg = Math.round(sign * (2.2 + Math.random() * 3.6) * 10) / 10;
      guard += 1;
    } while (used[String(deg)] && guard < 40);
    used[String(deg)] = true;
    return deg;
  }

  function tableTilt(tile, saved, used) {
    if (tile.getAttribute("data-fp-straight") === "1") return 0;
    var held = parseFloat(tile.getAttribute("data-fp-tilt"));
    if (isFinite(held)) {
      used[String(held)] = true;
      return held;
    }
    if (saved && typeof saved.r === "number") {
      if (saved.r === 0) {
        tile.setAttribute("data-fp-straight", "1");
        tile.setAttribute("data-fp-tilt", "0");
        return 0;
      }
      tile.setAttribute("data-fp-tilt", String(saved.r));
      used[String(saved.r)] = true;
      return saved.r;
    }
    var deg = freshTilt(used);
    tile.setAttribute("data-fp-tilt", String(deg));
    return deg;
  }

  function assignTableSkew() {
    var used = {};
    tiles().forEach(function (tile) {
      tile.removeAttribute("data-fp-straight");
      tile.removeAttribute("data-fp-tilt");
      var deg = freshTilt(used);
      tile.setAttribute("data-fp-tilt", String(deg));
      tile.style.setProperty("--fp-rot", deg.toFixed(1) + "deg");
    });
  }

  function straighten(tile) {
    tile.setAttribute("data-fp-straight", "1");
    tile.setAttribute("data-fp-tilt", "0");
    tile.style.setProperty("--fp-rot", "0deg");
  }

  function topInset(g) {
    var top = g.getBoundingClientRect().top;
    return isFinite(top) ? -top : 0;
  }

  function pageTop(g) {
    var top = g.getBoundingClientRect().top + (window.pageYOffset || 0);
    return isFinite(top) ? -top : 0;
  }

  /* Table prints are positioned on the grid, which already starts under the
     bar. Rotation and scale can still reach back up into the tags. */
  function tableTopFloor(tile, tw, th) {
    var rot = Math.abs(parseFloat(tile.style.getPropertyValue("--fp-rot")) || 0) * Math.PI / 180;
    var sc = parseFloat(tile.style.getPropertyValue("--fp-sc"));
    if (!(sc > 0)) sc = 1;
    if (!(tw > 0)) tw = tile.offsetWidth || 0;
    if (!(th > 0)) th = tile.offsetHeight > 20 ? tile.offsetHeight : tileHeight(tile, tw || 1);
    var boxH = (tw * Math.abs(Math.sin(rot)) + th * Math.abs(Math.cos(rot))) * sc;
    return Math.max(0, boxH / 2 - th / 2);
  }

  function seatTableBelowBar(g, only) {
    g = g || grid();
    if (!g || g.getAttribute("data-fp-layout") !== "table") return 0;
    var list = only || tiles();
    var need = 0;
    var rows = [];
    var i;
    for (i = 0; i < list.length; i++) {
      var tile = list[i];
      if (!tile) continue;
      var ny = parseFloat(tile.style.getPropertyValue("--fp-ny"));
      if (!isFinite(ny)) continue;
      var tw = parseFloat(tile.style.getPropertyValue("--fp-tile-w")) || tile.offsetWidth || columnWidth(g);
      var th = tile.offsetHeight > 20 ? tile.offsetHeight : tileHeight(tile, tw);
      var gap = tableTopFloor(tile, tw, th) - ny;
      if (gap > need) need = gap;
      rows.push(tile);
    }
    if (!(need > 0.5)) return 0;
    need += 1;
    for (i = 0; i < rows.length; i++) {
      var y = parseFloat(rows[i].style.getPropertyValue("--fp-ny"));
      rows[i].style.setProperty("--fp-ny", (y + need).toFixed(1) + "px");
    }
    return need;
  }

  function spreadRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
      return a / 4294967296;
    };
  }

  function spreadClear(x, y, w, h, placed, gap) {
    var i;
    for (i = 0; i < placed.length; i++) {
      var p = placed[i];
      if (x < p.x + p.w + gap && x + w + gap > p.x && y < p.y + p.h + gap && y + h + gap > p.y) return false;
    }
    return true;
  }

  function spreadPoints(items, gw, gh, tw, pad, minY, tablet) {
    var n = items.length;
    var rng = spreadRng(0x51A7B);
    var heights = new Array(n);
    var points = new Array(n);
    var placed = [];
    var i;
    for (i = 0; i < n; i++) heights[i] = tileHeight(items[i], tw);
    for (i = 0; i < n; i++) {
      var h = heights[i];
      var maxX = Math.max(pad, gw - tw - pad);
      var maxY = Math.max(minY, gh - h - pad);
      var spanX = Math.max(1, maxX - pad);
      var spanY = Math.max(1, maxY - minY);
      var gap = 6 + Math.floor(rng() * 8);
      var found = null;
      var tries;
      for (tries = 0; tries < 160 && !found; tries++) {
        var x = pad + rng() * spanX;
        var y = minY + rng() * spanY;
        if (spreadClear(x, y, tw, h, placed, gap)) found = { x: x, y: y };
      }
      if (!found) {
        for (tries = 0; tries < 80 && !found; tries++) {
          var x2 = pad + rng() * spanX;
          var y2 = minY + rng() * spanY;
          if (spreadClear(x2, y2, tw, h, placed, 3)) found = { x: x2, y: y2 };
        }
      }
      if (!found) {
        var best = null;
        var bestD = -Infinity;
        var s;
        for (s = 0; s < 24; s++) {
          var x3 = pad + rng() * spanX;
          var y3 = minY + rng() * spanY;
          var nearest = Infinity;
          var j;
          for (j = 0; j < placed.length; j++) {
            var p = placed[j];
            var dx = Math.abs((x3 + tw / 2) - (p.x + p.w / 2)) - (tw + p.w) / 2;
            var dy = Math.abs((y3 + h / 2) - (p.y + p.h / 2)) - (h + p.h) / 2;
            var sep = Math.min(dx, dy);
            if (sep < nearest) nearest = sep;
          }
          if (nearest > bestD) {
            bestD = nearest;
            best = { x: x3, y: y3 };
          }
        }
        found = best;
      }
      placed.push({ x: found.x, y: found.y, w: tw, h: h });
      points[i] = found;
    }
    var iter;
    var j;
    for (iter = 0; iter < 10; iter++) {
      for (i = 0; i < n; i++) {
        for (j = i + 1; j < n; j++) {
          var a = points[i];
          var b = points[j];
          var ha = heights[i];
          var hb = heights[j];
          var dx = (b.x + tw / 2) - (a.x + tw / 2);
          var dy = (b.y + hb / 2) - (a.y + ha / 2);
          var penX = tw + 4 - Math.abs(dx);
          var penY = (ha + hb) / 2 + 4 - Math.abs(dy);
          if (penX <= 0 || penY <= 0) continue;
          var len = Math.hypot(dx, dy);
          var ux = len > 0.5 ? dx / len : 1;
          var uy = len > 0.5 ? dy / len : 0;
          var push = Math.min(penX, penY) * 0.45;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
      for (i = 0; i < n; i++) {
        var limX = Math.max(pad, gw - tw - pad);
        var limY = Math.max(minY, gh - heights[i] - pad);
        if (points[i].x < pad) points[i].x = pad;
        else if (points[i].x > limX) points[i].x = limX;
        if (points[i].y < minY) points[i].y = minY;
        else if (points[i].y > limY) points[i].y = limY;
      }
    }
    var mx = 0;
    var my = 0;
    for (i = 0; i < n; i++) {
      mx += points[i].x + tw / 2;
      my += points[i].y + heights[i] / 2;
    }
    mx /= n;
    my /= n;
    var pullX = 1;
    var pullY = 0.9;
    for (i = 0; i < n; i++) {
      var cx = points[i].x + tw / 2;
      var cy = points[i].y + heights[i] / 2;
      points[i].x = mx + (cx - mx) * pullX - tw / 2;
      points[i].y = my + (cy - my) * pullY - heights[i] / 2;
    }
    for (iter = 0; iter < 8; iter++) {
      for (i = 0; i < n; i++) {
        for (j = i + 1; j < n; j++) {
          var a2 = points[i];
          var b2 = points[j];
          var ha2 = heights[i];
          var hb2 = heights[j];
          var dx2 = (b2.x + tw / 2) - (a2.x + tw / 2);
          var dy2 = (b2.y + hb2 / 2) - (a2.y + ha2 / 2);
          var penX2 = tw + 6 - Math.abs(dx2);
          var penY2 = (ha2 + hb2) / 2 + 6 - Math.abs(dy2);
          if (penX2 <= 0 || penY2 <= 0) continue;
          var len2 = Math.hypot(dx2, dy2);
          var ux2 = len2 > 0.5 ? dx2 / len2 : 1;
          var uy2 = len2 > 0.5 ? dy2 / len2 : 0;
          var push2 = Math.min(penX2, penY2) * 0.5;
          a2.x -= ux2 * push2;
          a2.y -= uy2 * push2;
          b2.x += ux2 * push2;
          b2.y += uy2 * push2;
        }
      }
    }
    var top = Infinity;
    for (i = 0; i < n; i++) if (points[i].y < top) top = points[i].y;
    var shiftY = top - minY;
    for (i = 0; i < n; i++) points[i].y -= shiftY;
    var bx = 0;
    var by = 0;
    for (i = 0; i < n; i++) {
      bx += points[i].x + tw / 2;
      by += points[i].y + heights[i] / 2;
    }
    bx /= n;
    by /= n;
    var widenX = 1.2;
    var widenY = 1.05;
    for (i = 0; i < n; i++) {
      var sx = points[i].x + tw / 2;
      var sy = points[i].y + heights[i] / 2;
      points[i].x = bx + (sx - bx) * widenX - tw / 2;
      points[i].y = by + (sy - by) * widenY - heights[i] / 2;
    }
    var top2 = Infinity;
    for (i = 0; i < n; i++) if (points[i].y < top2) top2 = points[i].y;
    var shift2 = top2 - minY;
    for (i = 0; i < n; i++) {
      points[i].y -= shift2;
      var limX2 = Math.max(pad, gw - tw - pad);
      if (points[i].x < pad) points[i].x = pad;
      else if (points[i].x > limX2) points[i].x = limX2;
    }
    easeCovers(points, function () { return tw; }, function (idx) { return heights[idx]; }, {
      minX: pad,
      maxX: Math.max(pad, gw - tw - pad)
    });
    /* The pack used to hang from the top of a tall table, so the lower
       page went sparse. Space centres evenly through the full height. */
    evenVertical(points, heights, minY, gh, pad, tw, gw, rng);
    /* Tablet photos were packing against the left. Slide the crowded ones
       sideways into open gaps so the scatter sits in the middle. */
    if (tablet) balanceTabletRows(points, heights, tw, gw, pad);
    return points;
  }

  function balanceTabletRows(points, heights, tw, gw, pad) {
    var n = points.length;
    if (n < 2 || !(gw > 0)) return;
    var lo = pad;
    var hi = Math.max(lo, gw - tw - pad);
    var limit = 0.42;
    function bandOf(x) {
      var cx = x + tw / 2;
      return Math.min(4, Math.max(0, Math.floor((cx / gw) * 5)));
    }
    function worstCover(i, x) {
      var worst = 0;
      var ay = points[i].y;
      var ah = heights[i];
      var j;
      for (j = 0; j < n; j++) {
        if (j === i) continue;
        var ox = Math.min(x + tw, points[j].x + tw) - Math.max(x, points[j].x);
        var oy = Math.min(ay + ah, points[j].y + heights[j]) - Math.max(ay, points[j].y);
        if (ox <= 2 || oy <= 2) continue;
        var cover = (ox * oy) / Math.min(tw * ah, tw * heights[j]);
        if (cover > worst) worst = cover;
      }
      return worst;
    }
    var step;
    for (step = 0; step < 48; step++) {
      var counts = [0, 0, 0, 0, 0];
      var i;
      for (i = 0; i < n; i++) counts[bandOf(points[i].x)]++;
      var full = 0;
      var empty = 0;
      var b;
      for (b = 1; b < 5; b++) {
        if (counts[b] > counts[full]) full = b;
        if (counts[b] < counts[empty]) empty = b;
      }
      if (counts[full] - counts[empty] <= 3) break;
      var moved = false;
      var skipped = {};
      var guard;
      for (guard = 0; guard < n && !moved; guard++) {
        var bestI = -1;
        var bestCover = -1;
        for (i = 0; i < n; i++) {
          if (skipped[i] || bandOf(points[i].x) !== full) continue;
          var here = worstCover(i, points[i].x);
          if (here > bestCover) {
            bestCover = here;
            bestI = i;
          }
        }
        if (bestI < 0) break;
        var destL = (gw * empty) / 5;
        var destR = (gw * (empty + 1)) / 5;
        var mid = (destL + destR) / 2 - tw / 2;
        var cands = [mid, destL - tw * 0.15, destR - tw * 0.85, (destL + mid) / 2, (destR + mid) / 2];
        var bestX = null;
        var bestC = Infinity;
        var c;
        for (c = 0; c < cands.length; c++) {
          var x = cands[c];
          if (x < lo) x = lo;
          if (x > hi) x = hi;
          if (bandOf(x) !== empty) continue;
          var cover = worstCover(bestI, x);
          if (cover > Math.max(limit, bestCover)) continue;
          if (cover < bestC) {
            bestC = cover;
            bestX = x;
          }
        }
        if (bestX == null) {
          skipped[bestI] = 1;
          continue;
        }
        points[bestI].x = bestX;
        moved = true;
      }
      if (!moved) break;
    }
  }

  function evenVertical(points, heights, minY, gh, pad, tw, gw, rng) {
    var n = points.length;
    if (n < 2) return;
    var order = [];
    var i;
    var k;
    for (i = 0; i < n; i++) order.push(i);
    order.sort(function (a, b) {
      return (points[a].y + heights[a] / 2) - (points[b].y + heights[b] / 2);
    });
    for (k = 0; k < n; k++) {
      i = order[k];
      var lo = minY;
      var hi = Math.max(lo, gh - heights[i] - pad);
      var band = (hi - lo) / n;
      var y = lo + band * (k + 0.5) + (rng() - 0.5) * band * 0.65;
      if (y < lo) y = lo;
      if (y > hi) y = hi;
      points[i].y = y;
    }
    var iter;
    var j;
    for (iter = 0; iter < 6; iter++) {
      for (i = 0; i < n; i++) {
        for (j = i + 1; j < n; j++) {
          var ax = points[i].x;
          var ay = points[i].y;
          var ah = heights[i];
          var bx = points[j].x;
          var by = points[j].y;
          var bh = heights[j];
          var ox = Math.min(ax + tw, bx + tw) - Math.max(ax, bx);
          var oy = Math.min(ay + ah, by + bh) - Math.max(ay, by);
          if (!(ox > 2) || !(oy > 2)) continue;
          var cover = (ox * oy) / Math.min(tw * ah, tw * bh);
          if (cover <= 0.36) continue;
          var push = Math.min(ox, tw * 0.28);
          if (bx >= ax) {
            points[i].x -= push * 0.5;
            points[j].x += push * 0.5;
          } else {
            points[i].x += push * 0.5;
            points[j].x -= push * 0.5;
          }
        }
      }
      for (i = 0; i < n; i++) {
        var limX = Math.max(pad, gw - tw - pad);
        if (points[i].x < pad) points[i].x = pad;
        else if (points[i].x > limX) points[i].x = limX;
      }
    }
  }

  function applyScatter(g, force, resetSpread) {
    if (!g) return;
    var filtering = document.documentElement.hasAttribute("data-fp-filter");
    if (filtering && !force && !resetSpread) {
      var placed = false;
      var probe = tiles();
      var pi;
      for (pi = 0; pi < probe.length; pi++) {
        var px = parseFloat(probe[pi].style.getPropertyValue("--fp-nx"));
        var py = parseFloat(probe[pi].style.getPropertyValue("--fp-ny"));
        if (isFinite(px) && isFinite(py)) {
          placed = true;
          break;
        }
      }
      /* Positions were just cleared on the way back from Row. Restore the
         saved spread instead of leaving every print at the corner. */
      if (placed) {
        if (window.fpGallery.tagLayout) window.fpGallery.tagLayout("scale");
        return;
      }
    }
    var map = force || resetSpread ? {} : loadPos();
    if ((force || resetSpread) && !filtering) {
      try {
        localStorage.removeItem(POS_KEY);
        localStorage.removeItem(TIGHT_KEY);
      } catch (e) {}
    }
    var items = tiles();
    var tw = columnWidth(g);
    var gw = g.clientWidth || 800;
    var gh = tableSpreadHeight(g, tw, items);
    g.style.setProperty("--fp-tile-w", tw + "px");
    var pad = 8;
    var minY = pageTop(g);
    /* Desktop Table (no tag) is gathered with the tagged cluster, not this
       full-page scatter. Phone and tablet keep the scatter. */
    var freshDesk = resetSpread && !phoneSlider() && !tabletSlider();
    var points = resetSpread && !freshDesk ? spreadPoints(items, gw, gh, tw, pad, minY, tabletSlider()) : null;
    if (points) {
      var bottom = minY;
      items.forEach(function (tile, i) {
        var end = points[i].y + tileHeight(tile, tw);
        if (end > bottom) bottom = end;
      });
      gh = Math.ceil(bottom + pad);
    } else if (map) {
      var savedBottom = minY;
      items.forEach(function (tile) {
        var rec = map[posKey(tile)];
        if (!rec || typeof rec.y !== "number") return;
        var end = rec.y + tileHeight(tile, tw);
        if (end > savedBottom) savedBottom = end;
      });
      gh = Math.max(gh, Math.ceil(savedBottom + pad));
    }
    g.style.setProperty("--fp-table-h", gh + "px");
    var usedTilts = {};
    items.forEach(function (tile, i) {
      var key = posKey(tile);
      var saved = map[key];
      var th = tileHeight(tile, tw);
      var maxX = Math.max(pad, gw - tw - pad);
      var maxY = Math.max(minY, gh - th - pad);
      var nx;
      var ny;
      var sc;
      var z;
      var oldW = parseFloat(tile.style.getPropertyValue("--fp-tile-w"));
      var oldX = parseFloat(tile.style.getPropertyValue("--fp-nx"));
      var oldY = parseFloat(tile.style.getPropertyValue("--fp-ny"));
      var placed = isFinite(oldX) && isFinite(oldY) && isFinite(oldW) && oldW > 0;
      if (points) {
        nx = points[i].x;
        ny = points[i].y;
        sc = 1;
        z = 1 + (i % 20);
        map[key] = { x: nx, y: ny, s: sc, z: z };
      } else if (!force && placed && Math.abs(oldW - tw) > 0.5) {
        var oldH = aspectHeight(tile, oldW);
        nx = oldX + (oldW - tw) / 2;
        ny = oldY + (oldH - aspectHeight(tile, tw)) / 2;
        var prevSc = parseFloat(tile.style.getPropertyValue("--fp-sc"));
        sc = prevSc > 0 ? clampSc(prevSc) : saved ? clampSc(saved.s) : 1;
        z = parseInt(tile.style.getPropertyValue("--fp-z"), 10);
        if (!(z > 0)) z = saved && typeof saved.z === "number" ? saved.z : 1 + (i % 20);
        if (saved) {
          saved.x = nx;
          saved.y = ny;
          map[key] = saved;
        }
      } else if (!force && placed) {
        nx = oldX;
        ny = oldY;
        var keepSc = parseFloat(tile.style.getPropertyValue("--fp-sc"));
        sc = keepSc > 0 ? clampSc(keepSc) : saved ? clampSc(saved.s) : 1;
        z = parseInt(tile.style.getPropertyValue("--fp-z"), 10);
        if (!(z > 0)) z = saved && typeof saved.z === "number" ? saved.z : 1 + (i % 20);
      } else if (saved && typeof saved.x === "number" && typeof saved.y === "number") {
        nx = saved.x;
        ny = saved.y;
        sc = clampSc(saved.s);
        z = typeof saved.z === "number" ? saved.z : 1 + (i % 20);
        if (nx > gw - tw * 0.3) nx = maxX;
        if (ny > gh - th * 0.3) ny = maxY;
        if (nx < -tw * 0.2) nx = pad;
        if (ny < minY) ny = minY;
      } else {
        nx = pad + Math.random() * Math.max(1, maxX - pad);
        ny = minY + Math.random() * Math.max(1, maxY - minY);
        sc = clampSc(0.97 + Math.random() * 0.06);
        z = 1 + (i % 20);
      }
      if (z > zTop) zTop = z;
      var rot = tableTilt(tile, saved, usedTilts);
      tile.style.setProperty("--fp-nx", nx.toFixed(1) + "px");
      tile.style.setProperty("--fp-ny", ny.toFixed(1) + "px");
      tile.style.setProperty("--fp-sc", sc.toFixed(3));
      tile.style.setProperty("--fp-z", String(z));
      tile.style.setProperty("--fp-rot", rot.toFixed(1) + "deg");
      tile.style.setProperty("--fp-tile-w", tw + "px");
      tile.style.setProperty("--fp-tx", "0px");
      tile.style.setProperty("--fp-ty", "0px");
    });
    zTop += 1;
    if (seatTableBelowBar(g) && map) {
      items.forEach(function (tile) {
        var key = posKey(tile);
        if (!map[key]) return;
        var seatedY = parseFloat(tile.style.getPropertyValue("--fp-ny"));
        if (isFinite(seatedY)) map[key].y = seatedY;
      });
    }
    if (!force && map && !document.documentElement.hasAttribute("data-fp-filter")) savePos(map);
    if (document.documentElement.hasAttribute("data-fp-filter") && window.fpGallery.tagLayout) window.fpGallery.tagLayout("scale");
    fitTableHeight(g);
  }

  function persist(tile) {
    var map = loadPos();
    var straight = tile.getAttribute("data-fp-straight") === "1";
    var tilt = parseFloat(tile.getAttribute("data-fp-tilt"));
    var rec = {
      x: parseFloat(tile.style.getPropertyValue("--fp-nx")) || 0,
      y: parseFloat(tile.style.getPropertyValue("--fp-ny")) || 0,
      s: clampSc(parseFloat(tile.style.getPropertyValue("--fp-sc"))),
      z: parseInt(tile.style.getPropertyValue("--fp-z"), 10) || zTop
    };
    if (straight) rec.r = 0;
    else if (isFinite(tilt)) rec.r = tilt;
    map[posKey(tile)] = rec;
    savePos(map);
  }

  var agRaf = 0;
  var agBodies = [];
  var agRunning = false;
  var agLastTs = 0;
  var agRampT0 = 0;
  var agTick = null;
  var AG_SPEED_MIN = 12;
  var AG_SPEED_MAX = 58;
  var AG_RAMP_MS = 1600;

  function stopAntigravity() {
    agRunning = false;
    if (agRaf) {
      cancelAnimationFrame(agRaf);
      agRaf = 0;
    }
    agBodies = [];
    agLastTs = 0;
    agRampT0 = 0;
    agTick = null;
  }

  function clearAntigravity(g) {
    stopAntigravity();
    g = g || grid();
    if (!g) return;
    g.style.removeProperty("--fp-ag-h");
    g.classList.remove("fp-ag-in");
    clearTimeout(g._agShade);
    tiles().forEach(function (tile) {
      tile.style.removeProperty("--fp-nx");
      tile.style.removeProperty("--fp-ny");
      tile.style.removeProperty("--fp-sc");
      tile.style.removeProperty("--fp-z");
      tile.style.removeProperty("--fp-rot");
      tile.style.removeProperty("--fp-tile-w");
      tile.style.removeProperty("--fp-tx");
      tile.style.removeProperty("--fp-ty");
      tile.classList.remove("fp-dragging");
    });
  }

  function randSpeed() {
    var s = AG_SPEED_MIN + Math.random() * (AG_SPEED_MAX - AG_SPEED_MIN);
    var a = Math.random() * Math.PI * 2;
    return { vx: Math.cos(a) * s, vy: Math.sin(a) * s };
  }

  function captureAgSeeds(g) {
    g = g || grid();
    if (!g) return {};
    var gRect = g.getBoundingClientRect();
    var twFallback = tileWidth(g);
    var seeds = {};
    tiles().forEach(function (tile) {
      var r = tile.getBoundingClientRect();
      if (r.width > 0) {
        var x = r.left - gRect.left + (g.scrollLeft || 0);
        var y = r.top - gRect.top + (g.scrollTop || 0);
        seeds[posKey(tile)] = { x: x, y: y, cx: x + r.width / 2, cy: y + r.height / 2, fromRect: true };
        return;
      }
      var nx = parseFloat(tile.style.getPropertyValue("--fp-nx"));
      var ny = parseFloat(tile.style.getPropertyValue("--fp-ny"));
      var twM = parseFloat(tile.style.getPropertyValue("--fp-tile-w"));
      if (isFinite(nx) && isFinite(ny)) {
        var tw0 = isFinite(twM) && twM > 0 ? twM : twFallback;
        var th0 = tileHeight(tile, tw0);
        seeds[posKey(tile)] = { x: nx, y: ny, cx: nx + tw0 / 2, cy: ny + th0 / 2, fromRect: false };
      }
    });
    return seeds;
  }

  function agSurfaceHeight(g, tw, items) {
    var gw = (g && (g.clientWidth || g.offsetWidth)) || 800;
    var avgH = tw * 1.1;
    var area = items.length * tw * avgH * 0.7;
    var h = Math.ceil(area / Math.max(gw, 1));
    return Math.max(Math.floor((window.innerHeight || 700) * 0.78), h, Math.ceil(avgH * 2.4));
  }

  function agBodyFor(tile) {
    for (var i = 0; i < agBodies.length; i++) {
      if (agBodies[i].tile === tile) return agBodies[i];
    }
    return null;
  }

  function layoutSeed(tile, g) {
    var mode = g.getAttribute("data-fp-layout");
    if (mode === "table" || mode === "antigravity") {
      var nx = parseFloat(tile.style.getPropertyValue("--fp-nx"));
      var ny = parseFloat(tile.style.getPropertyValue("--fp-ny"));
      if (isFinite(nx) && isFinite(ny)) return { x: nx, y: ny, exact: true };
    }
    var gRect = g.getBoundingClientRect();
    var r = tile.getBoundingClientRect();
    if (!(r.width > 0)) return null;
    var x = r.left - gRect.left + (g.scrollLeft || 0);
    var y = r.top - gRect.top + (g.scrollTop || 0);
    return { x: x, y: y, exact: true, vw: r.width, vh: r.height };
  }

  var AG_FADE_MS = 3200;

  function zeroShadowAlpha(cs) {
    if (!cs || cs === "none") return "0 2px 6px rgba(0,0,0,0), 0 1px 1px rgba(0,0,0,0)";
    return cs.replace(/rgba?\(([^)]+)\)/g, function (_, inner) {
      var parts = inner.split(",").map(function (s) { return s.trim(); });
      if (parts.length >= 3) return "rgba(" + parts[0] + ", " + parts[1] + ", " + parts[2] + ", 0)";
      return "rgba(0, 0, 0, 0)";
    });
  }

  function beginShadowFade(g) {
    tiles().forEach(function (tile) {
      tile._fpShade = getComputedStyle(tile).boxShadow;
      tile.style.setProperty("transition", "none", "important");
    });
    g.classList.add("fp-ag-in");
    clearTimeout(g._agShade);
    g._agShade = setTimeout(function () {
      g.classList.remove("fp-ag-in");
      if (g.getAttribute("data-fp-layout") !== "antigravity") return;
      tiles().forEach(function (tile) {
        tile.style.removeProperty("transition");
      });
    }, AG_FADE_MS + FP_TIME.AG_SHADE_TAIL);
  }

  function pinAgShadowFade() {
    tiles().forEach(function (tile) {
      var target = getComputedStyle(tile).boxShadow;
      var prev = tile._fpShade;
      delete tile._fpShade;
      var start = !prev || prev === "none" ? zeroShadowAlpha(target) : prev;
      tile.style.setProperty("box-shadow", start);
    });
  }

  function releaseAgMotion() {
    var list = tiles();
    list.forEach(function (tile) {
      tile.style.setProperty("transition", "box-shadow " + (AG_FADE_MS / 1000) + "s cubic-bezier(0.45, 0.05, 0.55, 0.95)");
    });
    var g = grid();
    if (g) void g.offsetWidth;
    list.forEach(function (tile) {
      tile.style.removeProperty("box-shadow");
    });
  }

  function snapshotTiles(g) {
    var gr = g.getBoundingClientRect();
    return {
      gridTop: gr.top,
      tiles: tiles().map(function (tile) {
        var r = tile.getBoundingClientRect();
        return { tile: tile, left: r.left, top: r.top };
      })
    };
  }

  function restoreSnapshot(g, snap, bodies) {
    if (!snap) return;
    var gr = g.getBoundingClientRect();
    var moved = gr.top - snap.gridTop;
    if (Math.abs(moved) > 0.5) window.scrollBy(0, moved);
    snap.tiles.forEach(function (item) {
      var r = item.tile.getBoundingClientRect();
      var dx = item.left - r.left;
      var dy = item.top - r.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      var nx = (parseFloat(item.tile.style.getPropertyValue("--fp-nx")) || 0) + dx;
      var ny = (parseFloat(item.tile.style.getPropertyValue("--fp-ny")) || 0) + dy;
      item.tile.style.setProperty("--fp-nx", nx.toFixed(1) + "px");
      item.tile.style.setProperty("--fp-ny", ny.toFixed(1) + "px");
      item.tile.style.left = nx.toFixed(1) + "px";
      item.tile.style.top = ny.toFixed(1) + "px";
      for (var i = 0; i < bodies.length; i++) {
        if (bodies[i].tile === item.tile) {
          bodies[i].x = nx;
          bodies[i].y = ny;
          break;
        }
      }
    });
  }

  /* Layout left edge that keeps the painted box inside the board.
     Unrotated, unscaled prints use the same wall as before. A turned or
     scaled print is inset by the extra its corners need. */
  function agXLimits(b, W, pad) {
    var sc = b.sc > 0 ? b.sc : 1;
    var rot = b.rot ? b.rot * Math.PI / 180 : 0;
    var extra = 0;
    if (sc !== 1 || rot) {
      var c = Math.abs(Math.cos(rot));
      var s = Math.abs(Math.sin(rot));
      var vw = (b.w * c + b.h * s) * sc;
      extra = (vw - b.w) / 2;
      if (!(extra > 0)) extra = 0;
    }
    var minX = pad + extra;
    var maxX = Math.max(minX, W - b.w - pad - extra);
    return { minX: minX, maxX: maxX };
  }

  function containAgX(b, W, pad, reflect) {
    var lim = agXLimits(b, W, pad);
    if (b.x < lim.minX) {
      b.x = lim.minX;
      if (!reflect) return;
      b.vx = Math.abs(b.vx);
      if (b.tvx != null) b.tvx = Math.abs(b.tvx);
    } else if (b.x > lim.maxX) {
      b.x = lim.maxX;
      if (!reflect) return;
      b.vx = -Math.abs(b.vx);
      if (b.tvx != null) b.tvx = -Math.abs(b.tvx);
    }
  }

  function applyAntigravity(g, seeds, opts) {
    opts = opts || {};
    var resume = !!opts.resume;
    g = g || grid();
    if (!g) return;
    if (!seeds || !Object.keys(seeds).length) seeds = captureAgSeeds(g);
    var savedRampT0 = resume ? agRampT0 : 0;
    var prevByEl = {};
    agBodies.forEach(function (body) {
      if (body && body.tile) prevByEl[posKey(body.tile)] = body;
    });
    if (agRaf) {
      cancelAnimationFrame(agRaf);
      agRaf = 0;
    }
    agBodies = [];
    agRunning = false;
    agLastTs = 0;
    if (!resume) agRampT0 = 0;
    var items = tiles();
    /* Any enter — row, table, or a slide still in motion — starts from the on-screen spots. */
    var held = !resume ? snapshotTiles(g) : null;
    items.forEach(dropMotion);
    var tw = columnWidth(g);
    var gw = g.clientWidth || g.offsetWidth || 800;
    if (!(gw > 40)) gw = Math.min(document.documentElement.clientWidth || 900, 1200);
    var heldH = g.offsetHeight || 0;
    var pad = 0;
    var bodies = [];
    var maxZ = zTop;
    var planned = [];
    var fit = heldH;
    items.forEach(function (tile, i) {
      var th = tileHeight(tile, tw);
      var laid = layoutSeed(tile, g);
      var seed = laid || (seeds && seeds[posKey(tile)]);
      var prev = prevByEl[posKey(tile)];
      var exact = !!(laid && laid.exact);
      var nx;
      var ny;
      if (seed && typeof seed.x === "number" && typeof seed.y === "number") {
        nx = seed.x;
        ny = seed.y;
      } else if (seed && typeof seed.cx === "number" && typeof seed.cy === "number") {
        nx = seed.cx - tw / 2;
        ny = seed.cy - th / 2;
      } else if (prev && isFinite(prev.x) && isFinite(prev.y)) {
        nx = prev.x;
        ny = prev.y;
        exact = true;
      } else {
        nx = 6 + Math.random() * Math.max(1, gw - tw - 12);
        ny = 6 + Math.random() * Math.max(1, 200);
        exact = false;
      }
      if (!exact) {
        var maxX0 = Math.max(0, gw - tw);
        if (nx < 0) nx = 0;
        else if (nx > maxX0) nx = maxX0;
        if (ny < 0) ny = 0;
      }
      var oldW = parseFloat(tile.style.getPropertyValue("--fp-tile-w"));
      var basisW = laid && laid.vw > 0 ? laid.vw : oldW;
      var basisH = laid && laid.vh > 0 ? laid.vh : 0;
      if (exact && basisW > 0 && Math.abs(basisW - tw) > 0.5) {
        nx += (basisW - tw) / 2;
        var prevH = basisH > 0 ? basisH : aspectHeight(tile, basisW);
        ny += (prevH - aspectHeight(tile, tw)) / 2;
      }
      var bottom = ny + th;
      if (bottom > fit) fit = bottom;
      planned.push({ tile: tile, i: i, th: th, nx: nx, ny: ny, prev: prev });
    });
    var gh = Math.max(agSurfaceHeight(g, tw, items), Math.ceil(fit));
    g.style.setProperty("--fp-ag-h", gh + "px");
    g.style.setProperty("--fp-tile-w", tw + "px");
    if (!resume) beginShadowFade(g);
    planned.forEach(function (p) {
      var tile = p.tile;
      var prev = p.prev;
      var tvx;
      var tvy;
      var vx;
      var vy;
      var held0;
      var driftAt = 0;
      var easeMs = 1;
      var spin = 0;
      var rot = 0;
      var rot0 = 0;
      var spinLim = 0;
      var spinHi = 0;
      var spinLo = 0;
      if (resume && prev && isFinite(prev.vx) && isFinite(prev.vy)) {
        tvx = prev.tvx != null ? prev.tvx : prev.vx;
        tvy = prev.tvy != null ? prev.tvy : prev.vy;
        vx = prev.vx;
        vy = prev.vy;
        held0 = !!prev.held;
        driftAt = prev.driftAt != null ? prev.driftAt : 0;
        easeMs = prev.easeMs > 0 ? prev.easeMs : 1;
        spin = prev.spin || 0;
        rot = isFinite(prev.rot) ? prev.rot : 0;
        rot0 = isFinite(prev.rot0) ? prev.rot0 : rot;
        spinLim = prev.spinLim || 0;
        spinHi = prev.spinHi > 0 ? prev.spinHi : spinLim;
        spinLo = prev.spinLo > 0 ? prev.spinLo : spinLim;
      } else {
        var vel = randSpeed();
        tvx = vel.vx * 0.85;
        tvy = vel.vy * 0.85;
        vx = 0;
        vy = 0;
        held0 = false;
        driftAt = performance.now() + Math.random() * 1400;
        easeMs = 560 + Math.random() * 1640;
        if (!resume && window.fpAgPrev === "table") {
          var base = parseFloat(tile.style.getPropertyValue("--fp-rot"));
          if (!isFinite(base)) base = parseFloat(tile.getAttribute("data-fp-tilt"));
          if (!isFinite(base)) base = 0;
          /* Start on the angle already on screen. The wobble grows from there. */
          rot0 = base;
          rot = base;
          var amp = 1 + Math.random() * 1;
          var skew = 0.75 + Math.random() * 0.25;
          if (Math.random() < 0.5) {
            spinHi = amp;
            spinLo = amp * skew;
          } else {
            spinLo = amp;
            spinHi = amp * skew;
          }
          spinLim = amp;
          var leg = 7 + Math.random() * 9;
          spin = (Math.random() < 0.5 ? -1 : 1) * (((spinHi + spinLo) / 2) / leg);
        }
      }
      var prevSc = parseFloat(tile.style.getPropertyValue("--fp-sc"));
      if (!(prevSc > 0) && prev && prev.sc > 0) prevSc = prev.sc;
      var sc = prevSc > 0 ? clampSc(prevSc) : 1;
      var z = parseInt(tile.style.getPropertyValue("--fp-z"), 10);
      if (!(z > 0)) z = 1 + (p.i % 24);
      if (z > maxZ) maxZ = z;
      tile.style.setProperty("--fp-nx", p.nx.toFixed(1) + "px");
      tile.style.setProperty("--fp-ny", p.ny.toFixed(1) + "px");
      tile.style.setProperty("--fp-sc", sc.toFixed(3));
      tile.style.setProperty("--fp-z", String(z));
      tile.style.setProperty("--fp-tile-w", tw + "px");
      tile.style.setProperty("--fp-tx", "0px");
      tile.style.setProperty("--fp-ty", "0px");
      bodies.push({
        tile: tile,
        x: p.nx,
        y: p.ny,
        vx: vx,
        vy: vy,
        tvx: tvx,
        tvy: tvy,
        w: tw,
        h: p.th,
        sc: sc,
        held: held0,
        driftAt: driftAt,
        easeMs: easeMs,
        spin: spin,
        rot: rot,
        rot0: rot0,
        spinLim: spinLim,
        spinHi: spinHi,
        spinLo: spinLo
      });
    });
    g.setAttribute("data-fp-layout", "antigravity");
    if (!resume) {
      bodies.forEach(function (b) {
        b.tile.style.left = b.x.toFixed(1) + "px";
        b.tile.style.top = b.y.toFixed(1) + "px";
        b.tile.style.translate = "0px 0px";
      });
      void g.offsetWidth;
      restoreSnapshot(g, held, bodies);
      pinAgShadowFade();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          bodies.forEach(function (b) {
            if (!b || !b.tile) return;
            b.tile.style.removeProperty("left");
            b.tile.style.removeProperty("top");
            b.tile.style.removeProperty("translate");
          });
          releaseAgMotion();
        });
      });
    }
    zTop = Math.max(zTop, maxZ + 1);
    agBodies = bodies;
    agRunning = true;
    agLastTs = 0;
    if (resume) {
      agRampT0 = savedRampT0 || performance.now() - AG_RAMP_MS;
    } else {
      agRampT0 = 0;
    }
    agTick = function (ts) {
      if (!agRunning) return;
      if (!agLastTs) agLastTs = ts;
      var dt = Math.min(0.05, (ts - agLastTs) / 1000);
      agLastTs = ts;
      var gg = grid();
      if (!gg || gg.getAttribute("data-fp-layout") !== "antigravity") {
        stopAntigravity();
        return;
      }
      var W = gg.clientWidth || gw;
      var H = parseFloat(gg.style.getPropertyValue("--fp-ag-h")) || gh;
      var minY = pageTop(gg);
      for (var i = 0; i < agBodies.length; i++) {
        var b = agBodies[i];
        if (!b || !b.tile) continue;
        if (b.shufT0 != null) {
          var u = (ts - b.shufT0) / (b.shufMs || 520);
          if (u < 0) continue;
          if (u >= 1) {
            b.x = b.shufX1;
            b.y = b.shufY1;
            b.shufT0 = null;
            b.tile.style.setProperty("--fp-nx", b.x.toFixed(1) + "px");
            b.tile.style.setProperty("--fp-ny", b.y.toFixed(1) + "px");
            if (!(itemDrag && itemDrag.tile === b.tile)) {
              b.held = false;
              b.vx = 0;
              b.vy = 0;
              b.driftAt = 0;
              b.easeMs = 1;
            }
            continue;
          }
          u = u * u * (3 - 2 * u);
          b.x = b.shufX0 + (b.shufX1 - b.shufX0) * u;
          b.y = b.shufY0 + (b.shufY1 - b.shufY0) * u;
          containAgX(b, W, pad, false);
          b.held = true;
          b.vx = 0;
          b.vy = 0;
          b.tile.style.setProperty("--fp-nx", b.x.toFixed(1) + "px");
          b.tile.style.setProperty("--fp-ny", b.y.toFixed(1) + "px");
          continue;
        }
        if (b.held) continue;
        if (b.spin) {
          b.rot += b.spin * dt;
          var origin = isFinite(b.rot0) ? b.rot0 : 0;
          var hi = b.spinHi > 0 ? b.spinHi : (b.spinLim || 2);
          var lo = b.spinLo > 0 ? b.spinLo : hi;
          if (b.rot > origin + hi) {
            b.rot = origin + hi;
            b.spin = -Math.abs(b.spin);
          } else if (b.rot < origin - lo) {
            b.rot = origin - lo;
            b.spin = Math.abs(b.spin);
          }
          b.tile.style.setProperty("--fp-rot", b.rot.toFixed(2) + "deg");
        }
        if (b.driftAt != null && ts < b.driftAt) {
          var xHold = b.x;
          containAgX(b, W, pad, false);
          if (b.x !== xHold) b.tile.style.setProperty("--fp-nx", b.x.toFixed(1) + "px");
          continue;
        }
        var th2 = tileHeight(b.tile, b.w);
        if (Math.abs(th2 - b.h) > 2) b.h = th2;
        var ramp = 1;
        if (b.easeMs > 1 && b.driftAt != null) {
          var eu = (ts - b.driftAt) / b.easeMs;
          if (eu < 1) {
            if (eu < 0) eu = 0;
            ramp = eu * eu * (3 - 2 * eu);
          }
        }
        if (b.tvx != null && b.tvy != null) {
          b.vx = b.tvx * ramp;
          b.vy = b.tvy * ramp;
        }
        var y0 = b.y;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        /* A print that begins a fraction past the wall used to be treated as
           already off the board, so a rightward drift never bounced. Contain
           every print, including those. */
        containAgX(b, W, pad, true);
        var maxYb = Math.max(minY, H - b.h - pad);
        var wasInY = y0 >= minY && y0 <= maxYb;
        if (wasInY && b.y < minY) {
          b.y = minY;
          b.vy = Math.abs(b.vy);
          if (b.tvy != null) b.tvy = Math.abs(b.tvy);
        } else if (wasInY && b.y > maxYb) {
          b.y = maxYb;
          b.vy = -Math.abs(b.vy);
          if (b.tvy != null) b.tvy = -Math.abs(b.tvy);
        }
        b.tile.style.setProperty("--fp-nx", b.x.toFixed(1) + "px");
        b.tile.style.setProperty("--fp-ny", b.y.toFixed(1) + "px");
      }
      agRaf = requestAnimationFrame(agTick);
    };
    agRaf = requestAnimationFrame(agTick);
  }

  function reseedAgShuffle(g) {
    g = g || grid();
    if (!g || g.getAttribute("data-fp-layout") !== "antigravity") return;
    if (!agBodies.length || !agTick) applyAntigravity(g, captureAgSeeds(g), { resume: !!agBodies.length });
    if (!agBodies.length || !agTick) return;
    var tw = columnWidth(g);
    var gw = g.clientWidth || g.offsetWidth || 800;
    if (!(gw > 40)) gw = Math.min(document.documentElement.clientWidth || 900, 1200);
    var gh = parseFloat(g.style.getPropertyValue("--fp-ag-h"));
    if (!(gh > 40)) gh = agSurfaceHeight(g, tw, tiles());
    var pad = 6;
    var minY = topInset(g);
    var now = performance.now();
    var moving = [];
    agBodies.forEach(function (b) {
      if (!b || !b.tile) return;
      (b.tile.getAnimations ? b.tile.getAnimations() : []).forEach(function (a) {
        if (a.id === "fp-flow") a.cancel();
      });
      var curX = parseFloat(b.tile.style.getPropertyValue("--fp-nx"));
      var curY = parseFloat(b.tile.style.getPropertyValue("--fp-ny"));
      if (!isFinite(curX)) curX = b.x;
      if (!isFinite(curY)) curY = b.y;
      if (!isFinite(curX)) curX = pad;
      if (!isFinite(curY)) curY = pad;
      b.x = curX;
      b.y = curY;
      var th = tileHeight(b.tile, b.w || tw);
      if (th > 0) b.h = th;
      var bw = b.w || tw;
      b.w = bw;
      var xLim = agXLimits(b, gw, pad);
      var maxY = Math.max(minY, gh - b.h - pad);
      var xSpan = Math.max(0, xLim.maxX - xLim.minX);
      var tx = xLim.minX + Math.random() * xSpan;
      var ty = minY + Math.random() * Math.max(1, maxY - minY);
      if (Math.abs(tx - b.x) < 12 && Math.abs(ty - b.y) < 12) {
        tx = xLim.minX + Math.random() * xSpan;
        ty = minY + Math.random() * Math.max(1, maxY - minY);
      }
      b.shufX0 = b.x;
      b.shufY0 = b.y;
      b.shufX1 = tx;
      b.shufY1 = ty;
      b.held = true;
      moving.push(b);
      b.vx = 0;
      b.vy = 0;
      var vel = randSpeed();
      b.tvx = vel.vx;
      b.tvy = vel.vy;
    });
    inReadingOrder(moving, function (b) { return b.shufY1 + (b.h || 0) / 2; }, function (b) { return b.shufX1; });
    var timing = staggerDelays(moving, 520);
    moving.forEach(function (b, i) {
      b.shufT0 = now + (timing.delays[i] || 0);
      b.shufMs = timing.move;
    });
    if (!agRunning) {
      agRunning = true;
      agLastTs = 0;
      if (!agRampT0) agRampT0 = now - AG_RAMP_MS;
      if (agRaf) cancelAnimationFrame(agRaf);
      agRaf = requestAnimationFrame(agTick);
    }
  }

  /* One spread per visual row, reused down the page. Neighbours in a row
     start apart, and the latest start still finishes at `total`. */
  function staggerDelays(items, total) {
    total = total > 0 ? total : 480;
    var n = items.length;
    if (n <= 1) return { move: Math.round(total), delays: n === 1 ? [0] : [] };
    var rows = [];
    var longest = 1;
    items.forEach(function (item) {
      var row = item._fpRow || 0;
      if (!rows[row]) rows[row] = [];
      rows[row].push(item);
      if (rows[row].length > longest) longest = rows[row].length;
    });
    var spread = Math.min(total * 0.62, Math.max(0, (longest - 1) * 72));
    var delays = new Array(n);
    var maxDelay = 0;
    var index = new Map();
    items.forEach(function (item, i) {
      index.set(item, i);
      delays[i] = 0;
    });
    rows.forEach(function (row, rIndex) {
      if (!row || row.length <= 1) return;
      var m = row.length;
      var shift = rIndex % m;
      var i;
      for (i = 0; i < m; i++) {
        var slot = (i + shift) % m;
        var d = Math.round((slot * spread) / (m - 1));
        delays[index.get(row[i])] = d;
        if (d > maxDelay) maxDelay = d;
      }
    });
    return { move: Math.max(1, Math.round(total - maxDelay)), delays: delays };
  }

  function glideDelta(tile, from, screen) {
    if (!tile || !from || !(from.width > 0)) return null;
    var b = tile.getBoundingClientRect();
    if (!(b.width > 0)) return null;
    if (screen) {
      var vh = window.innerHeight;
      var fromBottom = from.bottom != null ? from.bottom : from.top + from.height;
      var onScreen = (b.bottom > -40 && b.top < vh + 40) || (fromBottom > -40 && from.top < vh + 40);
      if (!onScreen) return null;
    }
    var dx = from.left + from.width / 2 - (b.left + b.width / 2);
    var dy = from.top + from.height / 2 - (b.top + b.height / 2);
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return null;
    return { dx: dx, dy: dy };
  }

  function clearGlide(tile) {
    tile.style.translate = "";
    tile.style.transform = "";
    tile.style.removeProperty("transition");
    tile.style.removeProperty("transition-property");
    tile.style.removeProperty("transition-duration");
    tile.style.removeProperty("transition-timing-function");
    tile.style.removeProperty("transition-delay");
  }

  function dropMotion(tile) {
    var owned = tile._fpGlide;
    if (owned) tile._fpGlide = null;
    if (owned && owned.timer) clearTimeout(owned.timer);
    if (owned && owned.onEnd) tile.removeEventListener("transitionend", owned.onEnd);
    (tile.getAnimations ? tile.getAnimations() : []).forEach(function (a) {
      if (a.id === "fp-flow" || a.id === "fp-toss") a.cancel();
      else if (a.id === "fp-tag" && !tile.classList.contains("fp-tag-leave")) a.cancel();
    });
    if (owned) clearGlide(tile);
  }

  function holdGlide(tile, from, opts) {
    opts = opts || {};
    var delta = glideDelta(tile, from, !!opts.screen);
    if (!delta) return null;
    var dx = delta.dx;
    var dy = delta.dy;
    var start = dx.toFixed(1) + "px " + dy.toFixed(1) + "px";
    /* Paint the current on-screen spot before any motion. A same-turn
       animation can replace this hold for one frame and flash the destination. */
    tile.style.setProperty("transition", "none", "important");
    tile.style.translate = start;
    var token = {};
    tile._fpGlide = token;
    var dur = opts.dur || 520;
    var delay = opts.delay || 0;
    var easing = opts.easing || "cubic-bezier(.22,.8,.25,1)";
    var finish = function () {
      if (tile._fpGlide !== token) return;
      tile._fpGlide = null;
      if (token.timer) clearTimeout(token.timer);
      if (token.onEnd) tile.removeEventListener("transitionend", token.onEnd);
      clearGlide(tile);
    };
    var onEnd = function (ev) {
      if (ev.propertyName !== "translate") return;
      finish();
    };
    token.onEnd = onEnd;
    requestAnimationFrame(function () {
      if (tile._fpGlide !== token) return;
      requestAnimationFrame(function () {
        if (tile._fpGlide !== token) return;
        tile.addEventListener("transitionend", onEnd);
        tile.style.removeProperty("transition");
        tile.style.setProperty("transition-property", "translate", "important");
        tile.style.setProperty("transition-duration", dur + "ms", "important");
        tile.style.setProperty("transition-timing-function", easing, "important");
        tile.style.setProperty("transition-delay", delay + "ms", "important");
        tile.style.translate = "0px 0px";
        token.timer = setTimeout(finish, delay + dur + FP_TIME.GLIDE_PAD);
      });
    });
    return token;
  }

  /* One throw onto the spot already chosen. Pickup and flight keep the
     angle already on screen. At impact the print starts to turn, and the
     slide carries the arrival speed, coasting a little longer on friction
     until both the skid and the spin settle. */
  function tossAcrossLine(tile, from) {
    var delta = glideDelta(tile, from, false);
    if (!delta) return null;
    var dx = delta.dx;
    var dy = delta.dy;
    var flightRot = parseFloat(tile.style.getPropertyValue("--fp-rot"));
    if (!isFinite(flightRot)) flightRot = 0;
    var flightText = flightRot.toFixed(2) + "deg";
    var spin = 0;
    if (tile.getAttribute("data-fp-straight") !== "1") {
      var mag = 6 + Math.random() * 12;
      var dir = Math.random() < 0.5 ? -1 : 1;
      if (Math.abs(flightRot + dir * mag) > 18) dir = -dir;
      spin = dir * mag;
    }
    var finalRot = flightRot + spin;
    if (finalRot > 18) finalRot = 18;
    if (finalRot < -18) finalRot = -18;
    var finalText = finalRot.toFixed(2) + "deg";
    var up = FP_TIME.TOSS_LAUNCH + Math.random() * FP_TIME.TOSS_LAUNCH_SPAN;
    var side = (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * FP_TIME.TOSS_SIDE);
    if (Math.abs(dx) > 8) side = (dx < 0 ? -1 : 1) * Math.abs(side);
    var dur = Math.round(FP_TIME.TOSS_DUR_MIN + Math.random() * FP_TIME.TOSS_DUR_SPAN);
    var delay = Math.round(Math.random() * FP_TIME.TOSS_DELAY_MAX);
    var away = dy <= 0 ? -1 : 1;
    var peak = dy + away * up;
    var sL = 0.2;
    function yAt(s) {
      if (s <= sL) return dy + away * up * Math.sin(Math.PI * 0.5 * s / sL);
      var v = (s - sL) / (1 - sL);
      var sm = v * v * (3 - 2 * v);
      return peak + (0 - peak) * sm;
    }
    function xAt(s) {
      return dx * (1 - s) + side * Math.sin(Math.PI * s) * (1 - s);
    }
    var steps = 160;
    var pts = [];
    var lens = [0];
    var i;
    for (i = 0; i <= steps; i++) {
      pts.push({ x: xAt(i / steps), y: yAt(i / steps) });
      if (i) lens.push(lens[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    }
    var total = lens[steps] || 1;
    function atLen(dist) {
      var k;
      for (k = 1; k <= steps; k++) {
        if (lens[k] >= dist) {
          var span = lens[k] - lens[k - 1];
          var f = span > 0.0001 ? (dist - lens[k - 1]) / span : 1;
          return {
            x: pts[k - 1].x + (pts[k].x - pts[k - 1].x) * f,
            y: pts[k - 1].y + (pts[k].y - pts[k - 1].y) * f
          };
        }
      }
      return { x: 0, y: 0 };
    }
    var n = 40;
    var samples = [];
    for (i = 0; i <= n; i++) {
      var u = i / n;
      samples.push(atLen((1 - (1 - u) * (1 - u)) * total));
    }
    var apex = 0;
    for (i = 1; i <= n; i++) {
      if (away < 0 ? samples[i].y < samples[apex].y : samples[i].y > samples[apex].y) apex = i;
    }
    /* Impact is the first point on the way down that has reached the table.
       The throw up to here keeps the old clock. */
    var band = Math.max(8, Math.abs(samples[apex].y) * 0.22);
    var hit = n;
    for (i = apex + 1; i <= n; i++) {
      if (Math.abs(samples[i].y) <= band) {
        hit = i;
        break;
      }
    }
    if (hit > n - 3) hit = Math.max(apex + 1, n - 6);
    if (hit < 2) hit = 2;
    var uHit = hit / n;
    var distHit = (1 - (1 - uHit) * (1 - uHit)) * total;
    var remain = Math.max(0, total - distHit);
    var flightMs = uHit * dur;
    /* Exponential friction. Matched to the arrival speed, the skid runs
       about 1.6× the old tail and the last step is a fraction of a pixel. */
    var friction = 3.2;
    var shape = friction / (1 - Math.exp(-friction));
    var arrival = 2 * (1 - uHit) * total / dur;
    var slideMs = remain > 1 && arrival > 0.02 ? (remain * shape / arrival) : (dur - flightMs);
    var oldSlide = Math.max(0, dur - flightMs);
    if (slideMs < oldSlide * 1.2) slideMs = oldSlide * 1.2;
    var totalMs = Math.round(flightMs + slideMs);
    if (totalMs < dur) totalMs = dur;
    slideMs = totalMs - flightMs;
    var slideN = 18;
    var frames = [];
    for (i = 0; i <= hit; i++) {
      frames.push({
        translate: samples[i].x.toFixed(1) + "px " + samples[i].y.toFixed(1) + "px",
        rotate: flightText,
        offset: (i / n) * dur / totalMs
      });
    }
    frames[0].translate = dx.toFixed(1) + "px " + dy.toFixed(1) + "px";
    frames[0].rotate = flightText;
    for (i = 1; i <= slideN; i++) {
      var p = i / slideN;
      var q = (1 - Math.exp(-friction * p)) / (1 - Math.exp(-friction));
      var pos = atLen(distHit + remain * q);
      var ang = flightRot + (finalRot - flightRot) * q;
      frames.push({
        translate: pos.x.toFixed(1) + "px " + pos.y.toFixed(1) + "px",
        rotate: ang.toFixed(2) + "deg",
        offset: (flightMs + p * slideMs) / totalMs
      });
    }
    frames[frames.length - 1].translate = "0px 0px";
    frames[frames.length - 1].rotate = finalText;
    frames[frames.length - 1].offset = 1;
    var token = {};
    tile._fpGlide = token;
    tile.style.setProperty("transition", "none", "important");
    var anim = tile.animate(frames, {
      duration: totalMs,
      delay: delay,
      easing: "linear",
      fill: "both"
    });
    anim.id = "fp-toss";
    tile.style.setProperty("--fp-rot", finalText);
    tile.setAttribute("data-fp-tilt", String(Math.round(finalRot * 100) / 100));
    if (spin !== 0) tile.removeAttribute("data-fp-straight");
    persist(tile);
    var finish = function () {
      if (tile._fpGlide !== token) return;
      tile._fpGlide = null;
      if (token.timer) clearTimeout(token.timer);
      anim.cancel();
      clearGlide(tile);
    };
    token.onEnd = finish;
    anim.onfinish = finish;
    token.timer = setTimeout(finish, delay + totalMs + FP_TIME.GLIDE_PAD);
    return token;
  }

  function inReadingOrder(items, midY, leftOf) {
    items.sort(function (a, b) {
      return midY(a) - midY(b) || leftOf(a) - leftOf(b);
    });
    var rowMid = -1e9;
    var row = -1;
    items.forEach(function (item) {
      var y = midY(item);
      if (y - rowMid > 56) {
        row++;
        rowMid = y;
      }
      item._fpRow = row;
    });
    items.sort(function (a, b) {
      return a._fpRow - b._fpRow || leftOf(a) - leftOf(b);
    });
    return items;
  }

  function runGlides(list, opts) {
    opts = opts || {};
    var plans = [];
    list.forEach(function (item) {
      if (!item || !glideDelta(item.tile, item.from, !!opts.screen)) return;
      plans.push(item);
    });
    inReadingOrder(plans, function (item) {
      var b = item.tile.getBoundingClientRect();
      return b.top + b.height / 2;
    }, function (item) {
      return item.tile.getBoundingClientRect().left;
    });
    var timing = staggerDelays(plans, opts.dur || 520);
    plans.forEach(function (item, i) {
      holdGlide(item.tile, item.from, {
        dur: timing.move,
        delay: timing.delays[i] || 0,
        easing: opts.easing,
        id: opts.id || "fp-flow"
      });
    });
  }

  function flow(mutate, opts) {
    opts = opts || {};
    var g = grid();
    if (!g) {
      mutate();
      return;
    }
    var items = tiles();
    var before = new Map();
    items.forEach(function (tile) {
      var r = tile.getBoundingClientRect();
      if (r.width) before.set(tile, r);
    });
    items.forEach(dropMotion);
    mutate();
    void g.offsetWidth;
    var list = [];
    items.forEach(function (tile) {
      var from = before.get(tile);
      if (from) list.push({ tile: tile, from: from });
    });
    runGlides(list, { dur: opts.dur || 520, screen: true, id: "fp-flow", easing: opts.easing });
  }

  function rowSpanWidth(g, n) {
    var w = (g && g.clientWidth) || Math.min(document.documentElement.clientWidth || 900, 1200);
    var gap = g ? gapPx(g) : 16;
    var colW = n > 0 ? (w - gap * Math.max(0, n - 1)) / n : w;
    if (!(colW > 1)) colW = w;
    return Math.min(PRINT_MAX, colW);
  }

  function hoverScale() {
    var g = grid();
    if (!g) return 1;
    if (isScatter()) {
      g.style.setProperty("--fp-hs", "1");
      return 1;
    }
    /* Linear in the column width the row draws, capped at the print maximum.
       The large end of this screen's slider is 1.03 and the small end is 1.12. */
    var ends = sliderEnds();
    var largeW = rowSpanWidth(g, ends.min);
    var smallW = rowSpanWidth(g, ends.max);
    var cur = rowSpanWidth(g, cols());
    var span = largeW - smallW;
    var t = span > 0.5 ? (largeW - cur) / span : 0;
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    var s = HOVER_AT_LARGE + t * (HOVER_AT_SMALL - HOVER_AT_LARGE);
    g.style.setProperty("--fp-hs", s.toFixed(3));
    return s;
  }

  function layoutSliderDefault(mode) {
    var ends = sliderEnds();
    if (mode === "table") {
      /* Four stops in from the small-photo end. A saved size replaces this. */
      return ends.max - 4;
    }
    /* Phone Row is the large end (3 across). Tablet Row matches tablet Table at 4. */
    if (phoneSlider() || tabletSlider()) return ends.min;
    return ends.min + (ends.max - ends.min) / 3;
  }

  function setCols(n, animate) {
    n = clampSlider(n);
    fillSlider(n);
    var g = grid();
    if (!g) return;
    var apply = function () {
      g.setAttribute("data-columns", String(n));
      g.style.setProperty("--fp-cols", String(n));
      if (isTable()) applyScatter(g, false);
      else if (isAg()) applyAntigravity(g, captureAgSeeds(g), { resume: true });
      else applyRowWidths(g);
      syncThumbSizes();
    };
    if (animate && g.getAttribute("data-columns") !== String(n)) flow(apply, { step: 26, total: 620, dur: 520 });
    else apply();
    if (draggingSlider) packDragRows(g);
    clearTimeout(window.fpHsA);
    window.fpHsA = setTimeout(hoverScale, FP_TIME.HOVER_SOON);
  }

  function packDragRows(g) {
    if (!g) return;
    g.style.minHeight = "";
    g.style.alignContent = "start";
    g.style.gridAutoRows = "max-content";
  }

  function boxCover(a, b) {
    var ox = Math.min(a.left + a.w, b.left + b.w) - Math.max(a.left, b.left);
    var oy = Math.min(a.top + a.h, b.top + b.h) - Math.max(a.top, b.top);
    if (!(ox > 0) || !(oy > 0)) return 0;
    var small = Math.min(a.w * a.h, b.w * b.h);
    if (!(small > 1)) return 0;
    return (ox * oy) / small;
  }

  function dropBox(plan) {
    return { left: plan.left, top: plan.limit + plan.extra, w: plan.w, h: plan.h };
  }

  function worstDropCover(plan, plans, stayed) {
    var box = dropBox(plan);
    var worst = 0;
    var i;
    var c;
    for (i = 0; i < stayed.length; i++) {
      c = boxCover(box, stayed[i]);
      if (c > worst) worst = c;
    }
    for (i = 0; i < plans.length; i++) {
      if (plans[i] === plan) continue;
      c = boxCover(box, dropBox(plans[i]));
      if (c > worst) worst = c;
    }
    return worst;
  }

  /* Extra depth under the bar is random and at most 36% of the print.
     A landing that would cover more than 75% of a smaller print is
     redrawn inside that same range. */
  function varyDropLandings(plans, stayed) {
    var COVER = 0.75;
    var i;
    var pass;
    for (i = 0; i < plans.length; i++) {
      plans[i].extra = Math.random() * plans[i].h * 0.36;
    }
    for (pass = 0; pass < 8; pass++) {
      var hot = false;
      for (i = 0; i < plans.length; i++) {
        var plan = plans[i];
        var cover = worstDropCover(plan, plans, stayed);
        if (cover <= COVER) continue;
        hot = true;
        var cap = plan.h * 0.36;
        var cands = [0, cap, Math.random() * cap, Math.random() * cap, Math.random() * cap];
        var c;
        for (c = 0; c < cands.length; c++) {
          var prev = plan.extra;
          plan.extra = cands[c];
          var next = worstDropCover(plan, plans, stayed);
          if (next < cover) cover = next;
          else plan.extra = prev;
        }
      }
      if (!hot) break;
    }
  }

  function landAsTable(g) {
    var items = tiles();
    items.forEach(function (tile) {
      tile.removeAttribute("data-fp-drop-dur");
      tile.style.setProperty("transition", "none", "important");
    });
    g.setAttribute("data-fp-layout", "table");
    g.style.removeProperty("--fp-ag-h");
    g.classList.remove("fp-ag-in");
    clearTimeout(g._agShade);
    void g.offsetWidth;
    /* Keep the pose. Only a print that overlaps the bar eases down under it. */
    var bar = document.querySelector(".fp-bar");
    var limit = bar ? bar.getBoundingClientRect().bottom + 1 : 0;
    var plans = [];
    var stayed = [];
    items.forEach(function (tile) {
      var rect = tile.getBoundingClientRect();
      if (!(rect.width > 0) || !(rect.height > 0)) return;
      var overlap = limit - rect.top;
      if (!(overlap > 0.5)) {
        stayed.push({ left: rect.left, top: rect.top, w: rect.width, h: rect.height });
        return;
      }
      plans.push({
        tile: tile,
        from: rect,
        ny: parseFloat(tile.style.getPropertyValue("--fp-ny")) || 0,
        overlap: overlap,
        extra: 0,
        limit: limit,
        left: rect.left,
        w: rect.width,
        h: rect.height
      });
    });
    varyDropLandings(plans, stayed);
    plans.forEach(function (plan) {
      plan.tile.style.setProperty("--fp-ny", (plan.ny + plan.overlap + plan.extra).toFixed(1) + "px");
    });
    /* Prints that stay put keep the old tilt. A thrown print keeps the
       angle on screen until it hits, then the toss turns it. */
    var usedTilt = {};
    items.forEach(function (tile) {
      var thrown = false;
      var pi;
      for (pi = 0; pi < plans.length; pi++) {
        if (plans[pi].tile === tile) {
          thrown = true;
          break;
        }
      }
      if (thrown) return;
      var keptStraight = tile.getAttribute("data-fp-straight") === "1";
      var rot = parseFloat(tile.style.getPropertyValue("--fp-rot"));
      if (!isFinite(rot)) rot = 0;
      if (keptStraight) {
        tile.setAttribute("data-fp-tilt", "0");
        tile.style.setProperty("--fp-rot", "0deg");
        return;
      }
      if (rot === 0) rot = freshTilt(usedTilt);
      tile.removeAttribute("data-fp-straight");
      tile.setAttribute("data-fp-tilt", String(rot));
      tile.style.setProperty("--fp-rot", rot.toFixed(1) + "deg");
    });
    items.forEach(function (tile) {
      persist(tile);
    });
    /* Spots and table height are final before the throw. Nothing seats them again. */
    fitTableHeight(g);
    plans.forEach(function (plan) {
      var dur = Math.round(FP_TIME.TOSS_DUR_MIN + Math.random() * FP_TIME.TOSS_DUR_SPAN);
      plan.tile.setAttribute("data-fp-drop-dur", String(dur));
      tossAcrossLine(plan.tile, plan.from);
    });
    requestAnimationFrame(function () {
      items.forEach(function (tile) {
        var i;
        for (i = 0; i < plans.length; i++) {
          if (plans[i].tile === tile) return;
        }
        tile.style.removeProperty("transition");
      });
    });
  }

  function setLayout(mode, animate) {
    var from = layoutMode();
    mode = saveLayout(mode);
    var g = grid();
    if (!g) return;
    if (animate && g.classList.contains("fp-hold")) {
      g.classList.remove("fp-hold");
      g.classList.remove("fp-reveal");
    }
    /* Clicking Table while it is already showing keeps the spread on screen. */
    if (mode === "table" && from === "table" && g.getAttribute("data-fp-layout") === "table") {
      pendingCols = null;
      syncLayoutButtons();
      return;
    }
    stopAntigravity();
    var agSeeds = mode === "antigravity" ? captureAgSeeds(g) : null;
    var agToRow = animate && from === "antigravity" && mode === "row";
    var agFrom = null;
    if (agToRow) {
      agFrom = new Map();
      tiles().forEach(function (tile) {
        var r = tile.getBoundingClientRect();
        if (r.width) agFrom.set(tile, { left: r.left, top: r.top, width: r.width, height: r.height });
      });
    }
    var reuseTable = false;
    var apply = function () {
      if (fpIndex && mode !== "row") mountScatter();
      if (pendingCols != null && mode !== "antigravity") {
        var preset = pendingCols;
        pendingCols = null;
        g.setAttribute("data-columns", String(preset));
        g.style.setProperty("--fp-cols", String(preset));
        fillSlider(preset);
        persistCols(preset);
      }
      if (mode === "table") {
        if (from === "antigravity") landAsTable(g);
        else {
          g.setAttribute("data-fp-layout", mode);
          clearAntigravity(g);
          reuseTable = hasTableArrangement();
          var keepTilt = reuseTable && arrangementHasTilt();
          applyScatter(g, false, !reuseTable);
          if (keepTilt) {
            tiles().forEach(function (tile) {
              var raw = tile.getAttribute("data-fp-tilt");
              var rot = parseFloat(raw);
              if (!isFinite(rot)) return;
              var text = raw.indexOf(".") === -1 ? rot.toFixed(1) : String(rot);
              tile.style.setProperty("--fp-rot", text + "deg");
            });
          } else if (reuseTable) {
            assignTableSkew();
            tiles().forEach(persist);
          } else {
            assignTableSkew();
            if (!phoneSlider() && !tabletSlider() && window.fpGallery.layoutCluster) {
              window.fpGallery.layoutCluster(tiles());
            }
            tiles().forEach(persist);
          }
        }
      } else if (mode === "antigravity") {
        g.style.removeProperty("--fp-table-h");
        applyAntigravity(g, agSeeds);
      } else {
        if (from === "antigravity") {
          tiles().forEach(function (tile) {
            tile.style.setProperty("transition", "none", "important");
          });
          void g.offsetWidth;
        }
        g.setAttribute("data-fp-layout", mode);
        clearScatter(g);
        clearAntigravity(g);
        applyRowWidths(g);
        if (from === "antigravity") {
          requestAnimationFrame(function () {
            tiles().forEach(function (tile) {
              tile.style.removeProperty("transition");
            });
          });
        }
      }
      syncLayoutButtons();
      /* Antigravity keeps the pose it landed on. A tag on the way back from
         Row still gathers into the tagged cluster, after the saved spread
         is restored underneath. */
      var tagOn = document.documentElement.hasAttribute("data-fp-filter");
      if (window.fpGallery.tagLayout && from !== "antigravity" && (!reuseTable || tagOn)) window.fpGallery.tagLayout();
      if (mode === "table") fitTableHeight(g);
      armLazy();
    };
    if (animate && mode !== "antigravity" && from !== "antigravity") flow(apply, { step: 20, total: 480, dur: 480 });
    else apply();
    if (agToRow && agFrom) slideIntoRow(agFrom);
    setTimeout(hoverScale, FP_TIME.HOVER_AFTER_LAYOUT);
  }

  function slideIntoRow(before) {
    var g = grid();
    if (!g) return;
    var items = tiles();
    items.forEach(dropMotion);
    void g.offsetWidth;
    var list = [];
    items.forEach(function (tile) {
      var from = before.get(tile);
      if (from) list.push({ tile: tile, from: from });
    });
    runGlides(list, { dur: 480, id: "fp-flow" });
  }

  function derange(n) {
    var order = [];
    var i;
    for (i = 0; i < n; i++) order.push(i);
    for (i = n - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }
    for (i = 0; i < n; i++) {
      if (order[i] !== i) continue;
      var swapWith = i === n - 1 ? 0 : i + 1;
      var held = order[i];
      order[i] = order[swapWith];
      order[swapWith] = held;
    }
    return order;
  }

  function shuffleTableSpread() {
    var list = tiles();
    if (list.length < 2) return;
    var before = new Map();
    list.forEach(function (tile) {
      var r = tile.getBoundingClientRect();
      if (r.width) before.set(tile, r);
    });
    list.forEach(dropMotion);
    var slots = list.map(function (tile) {
      var w = parseFloat(tile.style.getPropertyValue("--fp-tile-w")) || tile.offsetWidth || 0;
      var h = tile.offsetHeight || tileHeight(tile, w);
      return {
        x: parseFloat(tile.style.getPropertyValue("--fp-nx")) || 0,
        y: parseFloat(tile.style.getPropertyValue("--fp-ny")) || 0,
        w: w,
        h: h
      };
    });
    var alreadyTight = false;
    try { alreadyTight = localStorage.getItem(TIGHT_KEY) === "1"; } catch (e) {}
    if (!alreadyTight) {
      var mx = 0;
      var my = 0;
      var si;
      for (si = 0; si < slots.length; si++) {
        mx += slots[si].x + slots[si].w / 2;
        my += slots[si].y + slots[si].h / 2;
      }
      mx /= slots.length;
      my /= slots.length;
      for (si = 0; si < slots.length; si++) {
        var cx = slots[si].x + slots[si].w / 2;
        var cy = slots[si].y + slots[si].h / 2;
        /* One modest pull-in. Later shuffles only swap these slots. */
        slots[si].x = mx + (cx - mx) * 0.76 - slots[si].w / 2;
        slots[si].y = my + (cy - my) * 0.76 - slots[si].h / 2;
      }
      try { localStorage.setItem(TIGHT_KEY, "1"); } catch (e2) {}
    }
    var perm = derange(slots.length);
    var g = grid();
    list.forEach(function (tile, k) {
      var dest = slots[perm[k]];
      tile.style.setProperty("--fp-nx", dest.x.toFixed(1) + "px");
      tile.style.setProperty("--fp-ny", dest.y.toFixed(1) + "px");
    });
    var coverBound = null;
    if (g) {
      var coverW = parseFloat(list[0].style.getPropertyValue("--fp-tile-w")) || columnWidth(g);
      coverBound = { minX: 8, maxX: Math.max(8, (g.clientWidth || 800) - coverW - 8) };
    }
    easeTileCovers(list, coverBound);
    seatTableBelowBar(g);
    list.forEach(persist);
    fitTableHeight(g);
    if (g) void g.offsetWidth;
    var listGlide = [];
    list.forEach(function (tile) {
      var from = before.get(tile);
      if (from) listGlide.push({ tile: tile, from: from });
    });
    runGlides(listGlide, { dur: 520, id: "fp-flow" });
  }

  function activeFilterTags() {
    var raw = document.documentElement.getAttribute("data-fp-filter");
    if (!raw) return null;
    return raw.split("\u001f");
  }

  function tileHasTags(tile, tags) {
    var owned = tile._fpTags || [];
    var i;
    for (i = 0; i < tags.length; i++) {
      if (owned.indexOf(tags[i]) === -1) return false;
    }
    return true;
  }

  /* A tag already gathered matches into one cluster. Shuffle only swaps
     seats inside that cluster, and swaps the other prints among the seats
     they already hold under it. */
  function shuffleTaggedTable(tags) {
    var list = tiles();
    if (list.length < 2) return;
    var matches = [];
    var rest = [];
    list.forEach(function (tile) {
      if (tileHasTags(tile, tags)) matches.push(tile);
      else rest.push(tile);
    });
    var before = new Map();
    matches.forEach(function (tile) {
      if (tile.hidden || tile.classList.contains("fp-tag-leave")) return;
      var r = tile.getBoundingClientRect();
      if (r.width) before.set(tile, r);
    });
    list.forEach(dropMotion);
    function swapSeats(group) {
      if (group.length < 2) return;
      var slots = group.map(function (tile) {
        return {
          x: parseFloat(tile.style.getPropertyValue("--fp-nx")) || 0,
          y: parseFloat(tile.style.getPropertyValue("--fp-ny")) || 0
        };
      });
      var perm = derange(group.length);
      group.forEach(function (tile, k) {
        var dest = slots[perm[k]];
        tile.style.setProperty("--fp-nx", dest.x.toFixed(1) + "px");
        tile.style.setProperty("--fp-ny", dest.y.toFixed(1) + "px");
      });
    }
    swapSeats(matches);
    swapSeats(rest);
    var g = grid();
    fitTableHeight(g);
    if (g) void g.offsetWidth;
    var listGlide = [];
    matches.forEach(function (tile) {
      var from = before.get(tile);
      if (from) listGlide.push({ tile: tile, from: from });
    });
    runGlides(listGlide, { dur: 520, id: "fp-flow" });
  }

  /* Every print is in this list, loaded or not. Lazy loading only fetches
     whatever the new arrangement puts near the screen. */
  function shuffle() {
    if (draggingSlider || itemDrag) return;
    var g = grid();
    if (!g) return;
    if (fpIndex && isScatter() && fpOrder.length > FP_SCATTER_CAP) {
      fpSample = null;
      fpSampleKey = String((+fpSampleKey || 0) + 1);
      mountScatter();
    }
    if (fpIndex && !isScatter()) {
      if (document.documentElement.hasAttribute("data-fp-filter")) {
        armLazy();
        return;
      }
      /* A search is showing a subset. Shuffle that subset and leave the
         order that clearing the search returns to. */
      if (document.documentElement.hasAttribute("data-fp-q")) {
        fisherYates(fpOrder);
        fpOrderGen++;
        fpWinKey = "";
        flow(function () { renderRowWindow(); }, { step: 18, total: 420, dur: 420 });
        armLazy();
        return;
      }
    fisherYates(fpShuffle);
    fpOrder = fpShuffle.slice();
    fpOrderGen++;
    fpWinKey = "";
      flow(function () { renderRowWindow(); }, { step: 18, total: 420, dur: 420 });
      armLazy();
      return;
    }
    var items = tiles();
    if (items.length < 2) return;
    if (isAg()) {
      reseedAgShuffle(g);
      armLazy();
      return;
    }
    if (isTable()) {
      var tags = activeFilterTags();
      if (tags) shuffleTaggedTable(tags);
      else shuffleTableSpread();
      armLazy();
      return;
    }
    /* A tag filter is showing scan order. Leave that, and leave the
       shuffle that clearing the filter returns to. */
    if (document.documentElement.hasAttribute("data-fp-filter")) {
      armLazy();
      return;
    }
    for (var i = items.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
    flow(function () {
      items.forEach(function (tile) {
        g.appendChild(tile);
      });
      shuffledTiles = items.slice();
    }, { step: 18, total: 420, dur: 420 });
    armLazy();
  }

  function onEnter(e) {
    var tile = e.target && e.target.closest ? e.target.closest(".fp-tile") : null;
    if (!tile || draggingSlider || itemDrag || isScatter()) return;
    if (e.relatedTarget && tile.contains(e.relatedTarget)) return;
    var g = grid();
    if (!g) return;
    var s = parseFloat(g.style.getPropertyValue("--fp-hs")) || hoverScale() || HOVER_AT_LARGE;
    var r = tile.getBoundingClientRect();
    var cs = getComputedStyle(tile);
    var cur = parseFloat(cs.scale);
    if (!(cur > 0)) cur = 1;
    var tr = cs.translate && cs.translate !== "none" ? cs.translate.split(" ").map(parseFloat) : [0, 0];
    var cx = r.left + r.width / 2 - (tr[0] || 0);
    var cy = r.top + r.height / 2 - (tr[1] || 0);
    var bw = r.width / cur;
    var bh = r.height / cur;
    var hw = (bw * s) / 2;
    var hh = (bh * s) / 2;
    var pad = 8;
    var tx = 0;
    var ty = 0;
    var right = document.documentElement.clientWidth - pad;
    if (cx - hw < pad) tx = pad - (cx - hw);
    else if (cx + hw > right) tx = right - (cx + hw);
    if (2 * hh < window.innerHeight - 2 * pad) {
      if (cy - hh < pad) ty = pad - (cy - hh);
      else if (cy + hh > window.innerHeight - pad) ty = window.innerHeight - pad - (cy + hh);
    }
    tile.style.setProperty("--fp-tx", tx.toFixed(1) + "px");
    tile.style.setProperty("--fp-ty", ty.toFixed(1) + "px");
    sharpen(tile, bw * s);
  }

  function sharpen(tile, px) {
    var img = imgOf(tile);
    if (!img) return;
    var shown = img.currentSrc || img.getAttribute("src") || "";
    var have = shown.match(/w_(\d+)/);
    var slot = (px || 0) * (window.devicePixelRatio || 1);
    /* The resting file already covers this tile. Hover stays on it. */
    if (have && slot > 0 && +have[1] >= slot / 1.12) return;
    var src = commaThumb(img.getAttribute("src") || "");
    var next = hiSrc(src, Math.max(800, px || 800));
    if (!next || next === src) return;
    var pre = new Image();
    pre.onload = function () {
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      img.src = next;
    };
    pre.src = next;
  }

  function showFace(tile, url) {
    var img = imgOf(tile);
    if (!img || !url) return;
    var hi = hiSrc(url, Math.max(800, Math.ceil((tile.offsetWidth || 400) * (window.devicePixelRatio || 1)))) || url;
    var fillTile = url === (tile.getAttribute("data-back") || "");
    if ((img.getAttribute("src") || "") === hi) {
      img.style.opacity = "";
      img.style.objectFit = fillTile ? "fill" : "";
      return;
    }
    tile._faceGen = (tile._faceGen || 0) + 1;
    var gen = tile._faceGen;
    img.style.opacity = "";
    var pre = new Image();
    var reveal = function () {
      if (tile._faceGen !== gen) return;
      var current = imgOf(tile);
      if (!current || !current.parentNode) return;
      var next = document.createElement("img");
      next.alt = current.alt || "";
      next.draggable = false;
      next.setAttribute("referrerpolicy", "no-referrer");
      next.setAttribute("decoding", "sync");
      next.style.position = "absolute";
      next.style.left = "0";
      next.style.top = "0";
      next.style.width = "100%";
      next.style.height = "100%";
      next.style.margin = "0";
      next.style.objectFit = fillTile ? "fill" : "contain";
      next.style.opacity = "0";
      next.style.pointerEvents = "none";
      next.src = hi;
      current.parentNode.appendChild(next);
      void next.offsetWidth;
      next.style.opacity = "1";
      setTimeout(function () {
        if (!next.parentNode) return;
        if (tile._faceGen !== gen) {
          next.parentNode.removeChild(next);
          return;
        }
        next.style.position = "";
        next.style.left = "";
        next.style.top = "";
        next.style.width = "";
        next.style.height = "";
        next.style.margin = "";
        next.style.objectFit = fillTile ? "fill" : "";
        next.style.opacity = "";
        next.style.pointerEvents = "";
        if (current.parentNode) current.parentNode.removeChild(current);
      }, FP_TIME.FACE_FADE);
    };
    pre.onload = function () {
      if (pre.decode) pre.decode().then(reveal).catch(reveal);
      else reveal();
    };
    pre.src = hi;
  }

  function flashNoBack() {
    var lb = document.getElementById("fp-lb");
    var host = (lb && lb.querySelector(".fp-lb-frame")) || document.body;
    var n = document.getElementById("fp-noback");
    if (n && n.parentNode !== host) {
      n.parentNode.removeChild(n);
      n = null;
    }
    if (!n) {
      n = document.createElement("div");
      n.id = "fp-noback";
      n.className = "fp-noback";
      n.setAttribute("role", "status");
      n.setAttribute("aria-live", "polite");
      n.textContent = "no back";
      host.appendChild(n);
    }
    n.style.top = "";
    n.style.bottom = "";
    n.style.marginTop = "";
    n.classList.add("fp-noback-on");
    var rect = n.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    if (rect.bottom > vh - 8 || rect.top < 8) {
      n.style.top = "auto";
      n.style.bottom = "14px";
      n.style.marginTop = "0";
    }
    clearTimeout(window._fpNoBackT);
    window._fpNoBackT = setTimeout(function () {
      n.classList.remove("fp-noback-on");
    }, FP_TIME.NO_BACK);
  }

  function showHint(lb, text) {
    var h = lb.querySelector(".fp-hint");
    if (!h) {
      h = document.createElement("div");
      h.className = "fp-hint";
      lb.appendChild(h);
    }
    h.textContent = text;
    h.classList.add("fp-hint-on");
    clearTimeout(lb._hintT);
    lb._hintT = setTimeout(function () {
      h.classList.remove("fp-hint-on");
    }, FP_TIME.HINT);
  }

  function closeLb() {
    var lb = document.getElementById("fp-lb");
    if (!lb || lb._closing) return;
    lb._closing = true;
    var big = lb.querySelector("img");
    var from = lb._from;
    document.body.classList.remove("fp-lb-lock");
    lb.classList.add("fp-lb-closing");
    lb.classList.remove("fp-lb-on");
    if (big && from) {
      var r = big.getBoundingClientRect();
      if (r.width && r.height) {
        var s = Math.min(from.w / r.width, from.h / r.height);
        var dx = from.x + from.w / 2 - (r.left + r.width / 2);
        var dy = from.y + from.h / 2 - (r.top + r.height / 2);
        big.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px) scale(" + s.toFixed(4) + ")";
      }
    }
    setTimeout(function () {
      if (lb.parentNode) lb.parentNode.removeChild(lb);
    }, FP_TIME.LB_CLOSE);
  }


  function svLatLon(src) {
    var m = String(src || "").match(/!1d(-?\d+(?:\.\d+)?)!2d(-?\d+(?:\.\d+)?)/);
    if (!m) return null;
    return { lat: +m[1], lon: +m[2] };
  }

  function fpTileXY(lat, lon, z) {
    var n = Math.pow(2, z);
    var x = ((lon + 180) / 360) * n;
    var rad = (lat * Math.PI) / 180;
    var y = (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * n;
    return { x: x, y: y };
  }

  function fpLocOf(tile) {
    var loc = tile && tile._fpLoc;
    if (loc && isFinite(loc.lat) && isFinite(loc.lon)) return loc;
    var pos = tile ? svLatLon(tile.getAttribute("data-sv")) : null;
    return pos ? { lat: pos.lat, lon: pos.lon, z: 15 } : null;
  }

  function mountStreetMap(lb, loc) {
    var lat = +loc.lat;
    var lon = +loc.lon;
    var z = Math.max(1, Math.min(16, Math.round(+loc.z || 15)));
    var place = String(loc.place || "").trim();
    var href = loc.sv || ("https://www.google.com/maps/search/?api=1&query=" +
      (place ? encodeURIComponent(place) : (lat + "," + lon)));
    var box = document.createElement("div");
    box.className = "vsf-lb-map";
    box.setAttribute("data-href", href);
    box.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      window.open(href, "_blank", "noopener,noreferrer");
    });
    var p = fpTileXY(lat, lon, z);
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
    dot.setAttribute("aria-label", loc.sv ? "click for Street View" : (place ? "open in maps: " + place : "open in maps"));
    box.appendChild(tiles);
    box.appendChild(dot);
    lb.appendChild(box);
  }

  function openLb(tile) {
    if (draggingSlider) return;
    var img = imgOf(tile);
    if (!img) return;
    var front = tile.getAttribute("data-front") || img.currentSrc || img.src;
    var back = tile.getAttribute("data-back") || "";
    var side = tile.getAttribute("data-fp-side") || "a";
    var lo = side === "b" && back ? back : front;
    var src = hiSrc(lo, 2000) || lo;
    var thumb = tile.getBoundingClientRect();
    var existing = document.getElementById("fp-lb");
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var lb = document.createElement("div");
    lb.id = "fp-lb";
    lb.className = "fp-lb";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb._from = { x: thumb.left, y: thumb.top, w: thumb.width, h: thumb.height };
    lb._tile = tile;
    lb._front = front;
    lb._back = back;
    lb._side = side === "b" && back ? "b" : "a";
    lb._cut = tile.hasAttribute("data-fp-cut");
    lb.classList.toggle("fp-lb-cut", lb._cut && lb._side === "a");
    var big = document.createElement("img");
    big.alt = img.alt || "";
    big.draggable = false;
    big.style.opacity = "0";
    var nw = img.naturalWidth;
    var nh = img.naturalHeight;
    var allowUpscale = !!(src && src !== lo);
    if (!(nw > 1) || !(nh > 1)) {
      nw = thumb.width;
      nh = thumb.height;
      allowUpscale = true;
    }
    lockGalleryBox(big, nw, nh, allowUpscale);
    function measureAndZoom() {
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      big.style.transition = "none";
      big.style.transform = reduce ? "none" : "translateY(100vh)";
      big.style.opacity = "0";
      void big.offsetWidth;
      big.style.transition = "";
      requestAnimationFrame(function () {
        if (lb._closing) return;
        lb.classList.add("fp-lb-on");
        big.style.transform = "none";
        big.style.opacity = "1";
      });
      return true;
    }
    function settleOpen() {
      if (lb._opened || lb._closing) return;
      lb._opened = true;
      big.removeEventListener("load", onOpenLoad);
      if (!measureAndZoom()) {
        lb.classList.add("fp-lb-on");
        big.style.opacity = "1";
      }
    }
    function onOpenLoad() {
      if (lb._opened || lb._closing) return;
      requestAnimationFrame(settleOpen);
    }
    big.addEventListener("load", onOpenLoad);
    big.src = lo;
    var frame = document.createElement("div");
    frame.className = "fp-lb-frame";
    frame.appendChild(big);
    if (hasBack(tile)) {
      var cue = document.createElement("div");
      cue.className = "fp-flip-cue";
      cue.textContent = "click to flip";
      cue.setAttribute("aria-hidden", "true");
      frame.appendChild(cue);
    }
    lb.appendChild(frame);
    var loc = fpLocOf(tile);
    if (loc) mountStreetMap(lb, loc);
    document.body.appendChild(lb);
    document.body.classList.add("fp-lb-lock");
    if (big.complete && big.naturalWidth) onOpenLoad();
    if (src && src !== lo) {
      var hi = new Image();
      hi.onload = function () {
        if (!lb._closing) big.src = src;
      };
      hi.src = src;
    }
    if (back) lb.classList.add("fp-can-flip");
    lb.addEventListener("click", function (e) {
      /* The second click of a double-click that opened the gallery. */
      if (e.detail > 1) return;
      if (e.target === lb) closeLb();
    });
    big.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.detail > 1) return;
      if (!lb._back) {
        flashNoBack();
        return;
      }
      var next = lb._side === "a" ? "b" : "a";
      var url = next === "b" ? lb._back : lb._front;
      var pre = new Image();
      var revealLb = function () {
        if (lb._closing) return;
        var src = hiSrc(url, 2000) || url;
        var cover = document.createElement("img");
        cover.alt = big.alt || "";
        cover.draggable = false;
        cover.style.position = "absolute";
        cover.style.left = "50%";
        cover.style.top = "50%";
        cover.style.transform = "translate(-50%, -50%)";
        cover.style.transition = "opacity 0.22s ease";
        cover.style.opacity = "0";
        cover.style.pointerEvents = "none";
        cover.style.margin = "0";
        fillOpenBox(big, cover);
        cover.src = src;
        lb.appendChild(cover);
        void cover.offsetWidth;
        cover.style.opacity = "1";
        lb._side = next;
        lb.classList.toggle("fp-lb-cut", !!lb._cut && next === "a");
        tile.setAttribute("data-fp-side", next);
        showFace(tile, url);
        setTimeout(function () {
          if (lb._closing) return;
          fillOpenBox(big, big);
          big.style.opacity = "";
          big.src = src;
          requestAnimationFrame(function () {
            if (cover.parentNode) cover.parentNode.removeChild(cover);
          });
        }, FP_TIME.FACE_FADE);
      };
      pre.onload = function () {
        if (pre.decode) pre.decode().then(revealLb).catch(revealLb);
        else revealLb();
      };
      pre.onerror = function () {
        big.style.opacity = "";
        flashNoBack();
      };
      pre.src = hiSrc(url, 2000) || url;
    });
  }

  function lockScroll() {
    if (zLock) return;
    var g = grid();
    zLock = Shared.lockScroll({
      className: "fp-sizing",
      grid: g,
      pack: function (el) {
        if (el) packDragRows(el);
      }
    });
  }

  function unlockScroll() {
    if (!zLock) return;
    var g = grid();
    var l = zLock;
    zLock = null;
    Shared.unlockScroll(l, {
      className: "fp-sizing",
      grid: g,
      unpack: function (el, lock) {
        if (!el) return;
        el.style.minHeight = lock.mh;
        el.style.alignContent = "";
        el.style.gridAutoRows = "";
      }
    });
  }

  function pick(v, current) {
    var ends = sliderEnds();
    v = +v;
    if (!(v >= ends.min)) v = ends.min;
    if (v > ends.max) v = ends.max;
    return Math.abs(v - current) < HYST ? current : clampSlider(v);
  }

  /* The row order with no tag selected. A filter shows scan order, then
     clearing it puts this sequence back. */
  var shuffledTiles = null;

  function layTiles(list) {
    var g = grid();
    if (!g || !list) return;
    var i;
    for (i = 0; i < list.length; i++) g.appendChild(list[i]);
  }

  function tilesInScanOrder() {
    var items = Array.prototype.slice.call(grid().querySelectorAll(".fp-tile"));
    items.sort(function (a, b) {
      return (+a.getAttribute("data-order") || 0) - (+b.getAttribute("data-order") || 0);
    });
    return items;
  }

  /* on: index order, the order in the page. off: the shuffle from this load. */
  window.fpGallery.useScanOrder = function (on) {
    if (on) {
      layTiles(tilesInScanOrder());
      return;
    }
    if (shuffledTiles && shuffledTiles.length) layTiles(shuffledTiles);
  };

  /* Row follows document order. Mix that once per page load, before any
     photograph is fetched, so the held grid opens already shuffled.
     data-order stays the scan identity that tiles() reads. */
  function shuffleRowOrder(g) {
    if (!g) return;
    var items = Array.prototype.slice.call(g.querySelectorAll(".fp-tile"));
    var i;
    for (i = items.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var held = items[i];
      items[i] = items[j];
      items[j] = held;
    }
    for (i = 0; i < items.length; i++) g.appendChild(items[i]);
    shuffledTiles = items.slice();
  }

  /* A finished tag-exit animation keeps fill:both, so scale stays 0 after
     the tile is pooled and shown again. That paints an empty cell. */
  function dropTagFill(tile) {
    var anims = tile.getAnimations ? tile.getAnimations() : [];
    var i;
    for (i = 0; i < anims.length; i++) {
      if (anims[i].id === "fp-tag") anims[i].cancel();
    }
  }

  function unleaveTile(tile) {
    dropTagFill(tile);
    if (!tile.classList.contains("fp-tag-leave") && tile.style.position !== "fixed") return;
    tile.classList.remove("fp-tag-leave");
    tile.hidden = false;
    tile.style.position = "";
    tile.style.left = "";
    tile.style.top = "";
    tile.style.width = "";
    tile.style.height = "";
    tile.style.margin = "";
    tile.style.maxWidth = "";
    tile.style.pointerEvents = "";
    tile.style.zIndex = "";
    tile.style.transition = "";
    tile.style.scale = "";
  }

  function makeTile(id) {
    var tile = fpPool.pop();
    if (!tile) {
      tile = document.createElement("figure");
      tile.className = "fp-tile";
      var img = document.createElement("img");
      img.alt = "";
      img.draggable = false;
      img.decoding = "async";
      img.setAttribute("referrerpolicy", "no-referrer");
      tile.appendChild(img);
    } else {
      dropTagFill(tile);
    }
    var photo = fpPhoto(id);
    tile.className = "fp-tile";
    tile.hidden = false;
    tile._fpId = id;
    tile._fpTags = photo.tags.slice();
    tile.setAttribute("data-order", String(id));
    tile.setAttribute("data-front", fpSizedUrl(photo.key, 800, photo.cut));
    if (photo.cut) tile.setAttribute("data-fp-cut", "");
    else tile.removeAttribute("data-fp-cut");
    if (photo.bk) tile.setAttribute("data-back", fpSizedUrl(photo.bk, 800));
    else tile.removeAttribute("data-back");
    if (photo.sv) tile.setAttribute("data-sv", photo.sv);
    else tile.removeAttribute("data-sv");
    tile._fpLoc = photo.loc;
    tile.setAttribute("data-fp-side", "a");
    tile.style.setProperty("--fp-ar", String(photo.ar));
    var face = tile.querySelector("img");
    if (face) face.alt = "Found photograph " + (id + 1);
    fpById.set(id, tile);
    return tile;
  }

  function releaseTile(tile) {
    if (!tile) return;
    dropTagFill(tile);
    if (lazyIo) {
      try { lazyIo.unobserve(tile); } catch (e) {}
    }
    if (tile._fpId != null) fpById.delete(tile._fpId);
    tile._fpId = null;
    tile.hidden = false;
    tile.classList.remove("fp-tag-leave");
    tile.classList.remove("fp-dragging");
    tile.style.position = "";
    tile.style.left = "";
    tile.style.top = "";
    tile.style.width = "";
    tile.style.height = "";
    tile.style.margin = "";
    tile.style.maxWidth = "";
    tile.style.pointerEvents = "";
    tile.style.zIndex = "";
    tile.style.transition = "";
    tile.style.scale = "";
    tile.style.removeProperty("--fp-nx");
    tile.style.removeProperty("--fp-ny");
    tile.style.removeProperty("--fp-sc");
    tile.style.removeProperty("--fp-z");
    tile.style.removeProperty("--fp-rot");
    var img = tile.querySelector("img");
    if (img) {
      img.removeAttribute("src");
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      img._fpSettled = false;
    }
    if (tile.parentNode) tile.parentNode.removeChild(tile);
    fpPool.push(tile);
  }

  function rowGeometry(g, ids) {
    var n = Math.max(1, cols());
    var tw = tileWidth(g);
    var gap = gapPx(g);
    var rows = [];
    var i;
    var j;
    for (i = 0; i < ids.length; i += n) {
      var h = 0;
      var end = Math.min(ids.length, i + n);
      for (j = i; j < end; j++) {
        var ar = (fpIndex.ar[ids[j]] || 8500) / 10000;
        if (!(ar > 0.2 && ar < 5)) ar = 0.85;
        var th = Math.max(80, tw / ar);
        if (th > h) h = th;
      }
      rows.push(h);
    }
    var prefix = new Array(rows.length + 1);
    prefix[0] = 0;
    for (i = 0; i < rows.length; i++) {
      prefix[i + 1] = prefix[i] + rows[i] + (i + 1 < rows.length ? gap : 0);
    }
    return { cols: n, tw: tw, gap: gap, rows: rows, prefix: prefix, total: prefix[rows.length] || 0 };
  }

  function rowsIn(geom, lo, hi) {
    var count = geom.rows.length;
    var a = 0;
    var b;
    if (!count) return { a: 0, b: 0 };
    while (a < count && geom.prefix[a + 1] <= lo) a++;
    b = a;
    while (b < count && geom.prefix[b] < hi) b++;
    return { a: a, b: b };
  }

  function orderGeometry(g) {
    var tw = Math.round(tileWidth(g));
    var key = cols() + ":" + tw + ":" + fpOrderGen + ":" + fpOrder.length;
    if (fpGeom && fpGeomKey === key) return fpGeom;
    fpGeom = rowGeometry(g, fpOrder);
    fpGeomKey = key;
    return fpGeom;
  }

  function renderRowWindow() {
    var g = grid();
    if (!g || !fpIndex || isScatter()) return;
    var geom = orderGeometry(g);
    var vh = window.innerHeight || document.documentElement.clientHeight || 800;
    var borderTop = g.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0);
    var y0 = (window.pageYOffset || document.documentElement.scrollTop || 0) - borderTop;
    var span = rowsIn(geom, y0 - 1.5 * vh, y0 + vh + 2.5 * vh);
    var key = span.a + ":" + span.b + ":" + geom.cols + ":" + Math.round(geom.tw) + ":" + fpOrder.length;
    if (key === fpWinKey) return;
    fpWinKey = key;
    var want = [];
    var wantSet = {};
    var r;
    var c;
    var idx;
    var id;
    for (r = span.a; r < span.b; r++) {
      for (c = 0; c < geom.cols; c++) {
        idx = r * geom.cols + c;
        if (idx >= fpOrder.length) break;
        id = fpOrder[idx];
        want.push(id);
        wantSet[id] = true;
      }
    }
    Array.prototype.slice.call(g.querySelectorAll(".fp-tile")).forEach(function (tile) {
      if (tile.classList.contains("fp-tag-leave")) return;
      if (!wantSet[tile._fpId]) releaseTile(tile);
    });
    var tw = geom.tw + "px";
    g.style.setProperty("--fp-cols", String(geom.cols));
    g.style.setProperty("--fp-tile-w", tw);
    var tailGap = span.b < geom.rows.length ? geom.gap : 0;
    g.style.paddingTop = (geom.prefix[span.a] || 0) + "px";
    g.style.paddingBottom = Math.max(0, geom.total - geom.prefix[span.b] + tailGap) + "px";
    for (r = 0; r < want.length; r++) {
      var tile = fpById.get(want[r]);
      if (!tile) tile = makeTile(want[r]);
      else unleaveTile(tile);
      tile.style.setProperty("--fp-tile-w", tw);
      g.appendChild(tile);
    }
    armLazy();
  }

  function scatterIds() {
    if (fpOrder.length <= FP_SCATTER_CAP) return fpOrder.slice();
    var key = fpSampleKey + ":" + fpOrder.length;
    if (fpSample && fpSample.length === FP_SCATTER_CAP && fpSample._key === key) return fpSample;
    var copy = fpOrder.slice();
    var i;
    for (i = 0; i < FP_SCATTER_CAP; i++) {
      var j = i + Math.floor(Math.random() * (copy.length - i));
      var held = copy[i];
      copy[i] = copy[j];
      copy[j] = held;
    }
    fpSample = copy.slice(0, FP_SCATTER_CAP);
    fpSample._key = key;
    return fpSample;
  }

  function mountScatter() {
    var g = grid();
    if (!g || !fpIndex) return;
    var ids = scatterIds();
    var want = {};
    var i;
    for (i = 0; i < ids.length; i++) want[ids[i]] = true;
    Array.prototype.slice.call(g.querySelectorAll(".fp-tile")).forEach(function (tile) {
      if (tile.classList.contains("fp-tag-leave")) return;
      if (!want[tile._fpId]) releaseTile(tile);
    });
    g.style.paddingTop = "";
    g.style.paddingBottom = "";
    fpWinKey = "";
    var tw = tileWidth(g) + "px";
    for (i = 0; i < ids.length; i++) {
      var tile = fpById.get(ids[i]);
      if (!tile) tile = makeTile(ids[i]);
      else unleaveTile(tile);
      tile.style.setProperty("--fp-tile-w", tw);
      g.appendChild(tile);
    }
  }

  window.fpGallery.showIds = function (ids) {
    if (!fpIndex) return;
    fpOrder = ids ? ids.slice() : fpShuffle.slice();
    fpOrderGen++;
    fpSample = null;
    fpSampleKey = String((+fpSampleKey || 0) + 1);
    fpWinKey = "";
    if (isScatter()) mountScatter();
    else renderRowWindow();
    setCount();
  };

  /* Unfiltered shuffle order, so a search can keep that sequence. */
  window.fpGallery.baseIds = function () {
    return fpShuffle.slice();
  };

  window.fpGallery.releaseTile = releaseTile;

  window.fpGallery.relayoutRow = function () {
    if (!fpIndex || isScatter()) return;
    fpWinKey = "";
    renderRowWindow();
  };

  function startGallery() {
    try {
      shuffleRowOrder(grid());
      tiles().forEach(function (tile) {
        syncAspect(tile);
        if (!tile.getAttribute("data-fp-side")) tile.setAttribute("data-fp-side", "a");
      });
      setCount();
      var startCols = phoneSlider() ? 3 : colsForThisScreen(storedCols());
      if (!phoneSlider() && layoutMode() === "table" && savedCols() == null) startCols = clampSlider(layoutSliderDefault("table"));
      setCols(startCols, false);
      setLayout(layoutMode(), false);
      armLazy();
      settleArrival();
    } finally {
      document.documentElement.style.visibility = "";
    }
  }

  function bootIndex(data) {
    if (!data || !Array.isArray(data.key) || !(data.n > 0)) {
      startGallery();
      return;
    }
    fpIndex = data;
    fpCutSet = null;
    var i;
    fpIds = [];
    for (i = 0; i < data.n; i++) fpIds.push(i);
    fpShuffle = fpIds.slice();
    fisherYates(fpShuffle);
    fpOrder = fpShuffle.slice();
    fpOrderGen++;
    try {
      var startCols = phoneSlider() ? 3 : colsForThisScreen(storedCols());
      if (!phoneSlider() && layoutMode() === "table" && savedCols() == null) startCols = clampSlider(layoutSliderDefault("table"));
      setCols(startCols, false);
      setLayout(layoutMode(), false);
      setCount();
      armLazy();
      settleArrival();
    } finally {
      document.documentElement.style.visibility = "";
    }
  }

  if (window.fpIndexReady && window.fpIndexReady.then) {
    window.fpIndexReady.then(bootIndex).catch(function () { startGallery(); });
  } else {
    startGallery();
  }

  window.addEventListener("scroll", function () {
    if (!fpIndex || isScatter()) return;
    if (fpScrollRaf) return;
    fpScrollRaf = requestAnimationFrame(function () {
      fpScrollRaf = 0;
      renderRowWindow();
    });
  }, { passive: true });

  document.addEventListener("click", function (e) {
    if (draggingSlider || (itemDrag && itemDrag.moved)) return;
    if (window.fpSkipClick) {
      window.fpSkipClick = false;
      return;
    }
    if (document.getElementById("fp-lb")) return;
    var tag = e.target.closest && e.target.closest(".fp-tag");
    if (tag) {
      e.preventDefault();
      var tagOn = !tag.classList.contains("active");
      tag.classList.toggle("active", tagOn);
      tag.setAttribute("aria-pressed", tagOn ? "true" : "false");
      return;
    }
    var lay = e.target.closest && e.target.closest(".fp-laybtn");
    if (lay) {
      e.preventDefault();
      var nextLay = lay.getAttribute("data-fp-lay") || "row";
      if (nextLay === "row" && layoutMode() !== "antigravity") {
        var want = clampSlider(layoutSliderDefault(nextLay));
        var gNow = grid();
        var already = layoutMode() === nextLay && gNow && gNow.getAttribute("data-fp-layout") === nextLay;
        if (already) setCols(want, true);
        else pendingCols = want;
      } else if (nextLay === "table" && layoutMode() !== "antigravity" && savedCols() == null) {
        var wantTable = clampSlider(layoutSliderDefault("table"));
        var gTable = grid();
        var tableOn = layoutMode() === "table" && gTable && gTable.getAttribute("data-fp-layout") === "table";
        if (tableOn) setCols(wantTable, true);
        else pendingCols = wantTable;
      }
      setLayout(nextLay, true);
      return;
    }
    if (e.target.closest && e.target.closest(".fp-ag")) {
      e.preventDefault();
      if (layoutMode() === "antigravity") {
        var back = window.fpAgPrev;
        if (back !== "row" && back !== "table") back = "row";
        setLayout(back, true);
      } else {
        window.fpAgPrev = layoutMode() === "table" ? "table" : "row";
        setLayout("antigravity", true);
      }
      return;
    }
    if (e.target.closest && e.target.closest(".fp-shuffle")) {
      e.preventDefault();
      shuffle();
      return;
    }
    var tile = e.target.closest && e.target.closest(".fp-grid .fp-tile");
    if (!tile) return;
    e.preventDefault();
    if (isScatter()) {
      zTop += 1;
      tile.style.setProperty("--fp-z", String(zTop));
      if (isTable()) persist(tile);
    }
    openLb(tile);
  });

  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.getElementById("fp-lb")) {
      e.preventDefault();
      closeLb();
    }
  });

  document.addEventListener("contextmenu", function (e) {
    if (e.target.closest && (e.target.closest(".fp-tile") || e.target.closest(".fp-lb"))) e.preventDefault();
  });
  document.addEventListener("dragstart", function (e) {
    if (e.target.closest && (e.target.closest(".fp-tile") || e.target.closest(".fp-lb"))) e.preventDefault();
  });

  document.addEventListener("pointerdown", function (e) {
    if ((!isTable() && !isAg()) || draggingSlider) return;
    if (e.button != null && e.button !== 0) return;
    if (e.target.closest && e.target.closest(".fp-bar")) return;
    var tile = e.target.closest && e.target.closest(".fp-grid .fp-tile");
    if (!tile) return;
    var nx0 = parseFloat(tile.style.getPropertyValue("--fp-nx")) || 0;
    var ny0 = parseFloat(tile.style.getPropertyValue("--fp-ny")) || 0;
    if (isScatter()) {
      zTop += 1;
      tile.style.setProperty("--fp-z", String(zTop));
    }
    itemDrag = {
      tile: tile,
      pid: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      nx0: nx0,
      ny0: ny0,
      moved: false,
      samples: [{ x: e.clientX, y: e.clientY, t: performance.now() }]
    };
    if (isAg()) {
      var bodyD = agBodyFor(tile);
      if (bodyD) {
        bodyD.held = true;
        bodyD.vx = 0;
        bodyD.vy = 0;
        bodyD.tvx = 0;
        bodyD.tvy = 0;
        bodyD.x = nx0;
        bodyD.y = ny0;
      }
    }
    try {
      tile.setPointerCapture(e.pointerId);
    } catch (err) {}
  });

  document.addEventListener("pointermove", function (e) {
    if (!itemDrag || itemDrag.pid !== e.pointerId) return;
    var dx = e.clientX - itemDrag.x0;
    var dy = e.clientY - itemDrag.y0;
    if (!itemDrag.moved) {
      if (Math.abs(dx) < DRAG_THRESH && Math.abs(dy) < DRAG_THRESH) return;
      itemDrag.moved = true;
      if (isTable() || isAg()) {
        straighten(itemDrag.tile);
        var spun = agBodyFor(itemDrag.tile);
        if (spun) spun.spin = 0;
      }
      itemDrag.tile.classList.add("fp-dragging");
      document.documentElement.classList.add("fp-item-dragging");
      zTop += 1;
      itemDrag.tile.style.setProperty("--fp-z", String(zTop));
    }
    e.preventDefault();
    var nx = itemDrag.nx0 + dx;
    var ny = itemDrag.ny0 + dy;
    if (isTable()) {
      var dragTw = parseFloat(itemDrag.tile.style.getPropertyValue("--fp-tile-w")) || itemDrag.tile.offsetWidth || 0;
      var dragTh = itemDrag.tile.offsetHeight || 0;
      var dragFloor = tableTopFloor(itemDrag.tile, dragTw, dragTh);
      if (ny < dragFloor) ny = dragFloor;
    }
    itemDrag.tile.style.setProperty("--fp-nx", nx.toFixed(1) + "px");
    itemDrag.tile.style.setProperty("--fp-ny", ny.toFixed(1) + "px");
    if (isAg()) {
      var now = performance.now();
      itemDrag.samples.push({ x: e.clientX, y: e.clientY, t: now });
      while (itemDrag.samples.length > 12 || (itemDrag.samples.length > 2 && now - itemDrag.samples[0].t > 120)) {
        itemDrag.samples.shift();
      }
      var body = agBodyFor(itemDrag.tile);
      if (body) {
        body.x = nx;
        body.y = ny;
        body.held = true;
        body.vx = 0;
        body.vy = 0;
        body.tvx = 0;
        body.tvy = 0;
        body.driftAt = 0;
        body.easeMs = 1;
      }
    }
  });

  function endDrag(e) {
    if (!itemDrag || (e.pointerId != null && itemDrag.pid !== e.pointerId)) return;
    var d = itemDrag;
    itemDrag = null;
    d.tile.classList.remove("fp-dragging");
    document.documentElement.classList.remove("fp-item-dragging");
    if (d.moved) {
      if (isAg()) {
        var bodyU = agBodyFor(d.tile);
        if (bodyU) {
          bodyU.x = parseFloat(d.tile.style.getPropertyValue("--fp-nx")) || bodyU.x;
          bodyU.y = parseFloat(d.tile.style.getPropertyValue("--fp-ny")) || bodyU.y;
          bodyU.held = false;
          var samples = d.samples || [];
          var tvx = 0;
          var tvy = 0;
          var nowU = performance.now();
          var lastS = samples.length ? samples[samples.length - 1] : null;
          if (lastS && nowU - lastS.t < 120 && samples.length >= 2) {
            var a = samples[0];
            var b = samples[samples.length - 1];
            var dt = (b.t - a.t) / 1000;
            if (dt > 0.008) {
              tvx = (b.x - a.x) / dt;
              tvy = (b.y - a.y) / dt;
            }
          }
          var tmag = Math.sqrt(tvx * tvx + tvy * tvy);
          var THROW_MAX = 160;
          if (tmag > THROW_MAX) {
            tvx = (tvx / tmag) * THROW_MAX;
            tvy = (tvy / tmag) * THROW_MAX;
          }
          if (tmag < 1) {
            bodyU.vx = 0;
            bodyU.vy = 0;
            bodyU.tvx = 0;
            bodyU.tvy = 0;
          } else {
            bodyU.vx = tvx;
            bodyU.vy = tvy;
            bodyU.tvx = tvx;
            bodyU.tvy = tvy;
          }
        }
      } else {
        persist(d.tile);
      }
      window.fpSkipClick = true;
      setTimeout(function () {
        window.fpSkipClick = false;
      }, FP_TIME.DRAG_CLICK_GAP);
    } else if (isAg()) {
      var bodyC = agBodyFor(d.tile);
      if (bodyC) {
        bodyC.x = parseFloat(d.tile.style.getPropertyValue("--fp-nx")) || bodyC.x;
        bodyC.y = parseFloat(d.tile.style.getPropertyValue("--fp-ny")) || bodyC.y;
        bodyC.held = false;
        bodyC.vx = 0;
        bodyC.vy = 0;
        bodyC.tvx = 0;
        bodyC.tvy = 0;
      }
    }
  }
  document.addEventListener("pointerup", endDrag);
  document.addEventListener("pointercancel", endDrag);

  function isSlider(t) {
    return t && t.classList && t.classList.contains("fp-zslider");
  }

  function colsFromClientX(s, clientX) {
    var rect = s.getBoundingClientRect();
    var span = rect.width || 1;
    var thumb = 14;
    var usable = Math.max(1, span - thumb);
    var t = (clientX - rect.left - thumb / 2) / usable;
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    var ends = sliderEnds();
    return pick(ends.min + t * (ends.max - ends.min), zVal != null ? zVal : cols());
  }

  function reflowSlider(s, clientX) {
    if (!s) return;
    var n = clientX == null ? pick(s.value, zVal != null ? zVal : cols()) : colsFromClientX(s, clientX);
    if (n !== cols()) {
      zVal = n;
      setCols(n, false);
    } else {
      packDragRows(grid());
    }
  }

  document.addEventListener("pointerdown", function (e) {
    if (!isSlider(e.target)) return;
    draggingSlider = true;
    lockScroll();
    reflowSlider(e.target, e.clientX);
  }, true);

  document.addEventListener("pointermove", function (e) {
    if (!draggingSlider) return;
    var s = isSlider(e.target) ? e.target : document.querySelector(".fp-zslider");
    reflowSlider(s, e.clientX);
  }, true);

  function endSlider() {
    if (!draggingSlider) return;
    var s = document.querySelector(".fp-zslider");
    var n = s ? pick(s.value, zVal != null ? zVal : cols()) : cols();
    zVal = null;
    draggingSlider = false;
    setCols(n, false);
    fillSlider(n);
    persistCols(n);
    requestAnimationFrame(unlockScroll);
  }

  document.addEventListener("pointerup", endSlider, true);
  document.addEventListener("pointercancel", endSlider, true);
  window.addEventListener("blur", endSlider);

  document.addEventListener("input", function (e) {
    if (!isSlider(e.target)) return;
    var s = e.target;
    if (draggingSlider) {
      var ends = sliderEnds();
      fillSlider(+s.value);
      s.style.setProperty("--fp-p", (((+s.value - ends.min) / (ends.max - ends.min)) * 100).toFixed(2) + "%");
      var n = pick(s.value, zVal != null ? zVal : cols());
      if (n !== cols()) {
        zVal = n;
        setCols(n, false);
      }
      return;
    }
    var k = clampSlider(s.value);
    persistCols(k);
    setCols(k, true);
  });

  document.addEventListener("mouseover", onEnter);
  document.addEventListener("mouseout", function (e) {
    var tile = e.target.closest && e.target.closest(".fp-tile");
    if (!tile || isScatter() || (e.relatedTarget && tile.contains(e.relatedTarget))) return;
    tile.setAttribute("data-fp-leaving", "");
    clearTimeout(tile._leave);
    tile._leave = setTimeout(function () {
      tile.removeAttribute("data-fp-leaving");
    }, FP_TIME.TILE_LEAVE);
  });

  var colsBand = sliderBand();
  window.addEventListener("resize", function () {
    if (draggingSlider) return;
    clearTimeout(window.fpResize);
    window.fpResize = setTimeout(function () {
      var nowBand = sliderBand();
      if (nowBand !== colsBand) {
        colsBand = nowBand;
        setCols(nowBand === "phone" ? 3 : colsForThisScreen(storedCols()), false);
      }
      hoverScale();
      if (isTable()) applyScatter(grid(), false);
      else if (isAg()) applyAntigravity(grid(), captureAgSeeds(grid()), { resume: true });
      else applyRowWidths(grid());
      syncThumbSizes();
    }, FP_TIME.RESIZE);
  });

  window.fpGallery.holdGlide = holdGlide;
  window.fpGallery.runGlides = runGlides;
  window.fpGallery.dropMotion = dropMotion;
  window.fpGallery.columnWidth = columnWidth;
  window.fpGallery.aspectHeight = aspectHeight;
  window.fpGallery.tableSpreadHeight = tableSpreadHeight;
  window.fpGallery.fitTableHeight = fitTableHeight;
  window.fpGallery.seatTable = function (only) {
    var n = seatTableBelowBar(grid(), only);
    if (n) fitTableHeight(grid());
    return n;
  };
  window.fpGallery.easeCovers = easeCovers;
})();

/* Photo tags from the compact index: label the matching print and filter the grid. */
(function () {
  var TAGS_KEY = "fpTagsOpen";
  var foldHold = 0;

  function syncTagsFold() {
    var open = document.documentElement.classList.contains("fp-tags-open");
    var btn = document.getElementById("fp-tags-toggle");
    var drop = document.getElementById("fp-tagdrop");
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (drop) drop.setAttribute("aria-hidden", open ? "false" : "true");
  }

  function tagsSaved() {
    try { return localStorage.getItem(TAGS_KEY); } catch (e) { return null; }
  }

  function visibleTableTiles() {
    return Array.prototype.filter.call(document.querySelectorAll(".fp-grid .fp-tile"), function (tile) {
      return !tile.hidden && !tile.classList.contains("fp-tag-leave");
    });
  }

  function shiftTableNy(tiles, dy) {
    tiles.forEach(function (tile) {
      var ny = parseFloat(tile.style.getPropertyValue("--fp-ny"));
      if (!isFinite(ny)) return;
      tile.style.setProperty("--fp-ny", (ny + dy).toFixed(1) + "px");
    });
  }

  /* Tagged table prints are pinned to the viewport, so a collapsing tag row
     can carry them above the page. Ride the row with the untagged spread,
     and stop at the top of the page instead of following it past that edge. */
  function armFoldSlide() {
    var root = document.documentElement;
    root.classList.add("fp-fold-hold");
    void root.offsetWidth;
    clearTimeout(window.fpFoldHoldT);
    window.fpFoldHoldT = setTimeout(function () {
      root.classList.remove("fp-fold-hold");
    }, FP_TIME.FOLD);
  }

  function holdTaggedFold(willOpen) {
    var g = document.querySelector(".fp-grid");
    if (!g || g.getAttribute("data-fp-layout") !== "table") return;
    if (!document.documentElement.hasAttribute("data-fp-filter")) return;
    var drop = document.getElementById("fp-tagdrop");
    if (!drop) return;
    var tiles = visibleTableTiles();
    if (!tiles.length) return;
    if (willOpen) {
      if (!(foldHold > 0)) return;
      armFoldSlide();
      shiftTableNy(tiles, -foldHold);
      foldHold = 0;
      if (window.fpGallery.fitTableHeight) window.fpGallery.fitTableHeight(g);
      return;
    }
    var dropH = drop.getBoundingClientRect().height;
    if (!(dropH > 1)) return;
    var minTop = Infinity;
    var i;
    for (i = 0; i < tiles.length; i++) {
      var top = tiles[i].getBoundingClientRect().top;
      if (top < minTop) minTop = top;
    }
    var ceiling = -(window.pageYOffset || 0);
    var finalMin = minTop - dropH;
    if (finalMin >= ceiling) return;
    var lift = ceiling - finalMin + 1;
    armFoldSlide();
    shiftTableNy(tiles, lift);
    foldHold += lift;
    if (window.fpGallery.fitTableHeight) window.fpGallery.fitTableHeight(g);
  }

  function setTagsFold(open) {
    holdTaggedFold(!!open);
    document.documentElement.classList.add("fp-tags-motion");
    document.documentElement.classList.toggle("fp-tags-open", !!open);
    try { localStorage.setItem(TAGS_KEY, open ? "1" : "0"); } catch (e) {}
    syncTagsFold();
    if (window.fpGallery.relayoutRow) window.fpGallery.relayoutRow();
  }

  window.addEventListener("resize", function () {
    var saved = tagsSaved();
    if (saved === "1" || saved === "0") return;
    var phone = Shared.isPhone();
    document.documentElement.classList.toggle("fp-tags-open", phone);
    syncTagsFold();
  });

  syncTagsFold();
  var tagsToggle = document.getElementById("fp-tags-toggle");
  if (tagsToggle) {
    tagsToggle.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      setTagsFold(!document.documentElement.classList.contains("fp-tags-open"));
    });
  }

  function addId(set, value) {
    var raw = String(value || "").trim();
    if (!raw) return;
    set[raw] = true;
    var path = raw;
    var mark = "/image/upload/";
    var at = raw.indexOf(mark);
    if (at >= 0) {
      var parts = raw.slice(at + mark.length).split("?")[0].split("/");
      if (parts[0] && parts[0].indexOf("found-") !== 0 && parts[0].indexOf("FastFoto") !== 0) parts.shift();
      parts[parts.length - 1] = parts[parts.length - 1].replace(/\.(jpe?g|png|webp|gif)$/i, "");
      path = parts.join("/");
      if (path) set[path] = true;
    }
    var base = path.split("/").pop().replace(/\.(jpe?g|png|webp|gif)$/i, "");
    if (base) set[base] = true;
    if (/_tagged$/i.test(base)) {
      set[base.replace(/_tagged$/i, "")] = true;
      var stripped = path.replace(/_tagged$/i, "");
      if (stripped) set[stripped] = true;
    }
  }

  function idSet(values) {
    var set = {};
    values.forEach(function (value) { addId(set, value); });
    return set;
  }

  function entryMatches(entry, tile) {
    var img = tile.querySelector("img");
    var tileSet = idSet([
      tile.getAttribute("data-front") || "",
      tile.getAttribute("data-back") || "",
      img ? (img.getAttribute("src") || "") : ""
    ]);
    var entrySet = idSet([entry.publicId || "", entry.file || ""]);
    for (var key in entrySet) {
      if (tileSet[key]) return true;
    }
    return false;
  }

  /* One pass over the tiles. Each id string from addId points at the tiles
     that carry it, so a photo finds its print by lookup instead of scanning
     every tile and rebuilding both id sets. */
  function tilesById(tiles) {
    var map = new Map();
    var i;
    var tile;
    var img;
    var set;
    var key;
    var bucket;
    for (i = 0; i < tiles.length; i++) {
      tile = tiles[i];
      img = tile.querySelector("img");
      set = idSet([
        tile.getAttribute("data-front") || "",
        tile.getAttribute("data-back") || "",
        img ? (img.getAttribute("src") || "") : ""
      ]);
      for (key in set) {
        bucket = map.get(key);
        if (!bucket) {
          bucket = [];
          map.set(key, bucket);
        }
        bucket.push(tile);
      }
    }
    return map;
  }

  function tagTiles(entry, byId) {
    var tags = Array.isArray(entry.tags) ? entry.tags : [];
    var entrySet = idSet([entry.publicId || "", entry.file || ""]);
    var key;
    var hits;
    var i;
    for (key in entrySet) {
      hits = byId.get(key);
      if (!hits) continue;
      for (i = 0; i < hits.length; i++) hits[i]._fpTags = tags.slice();
    }
  }

  function tagButton(tag) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fp-tag";
    btn.setAttribute("data-fp-filter", tag);
    btn.setAttribute("aria-pressed", "false");
    btn.textContent = tag;
    return btn;
  }

  function allTiles() {
    return Array.prototype.slice.call(document.querySelectorAll(".fp-grid .fp-tile"));
  }

  function paintCount() {
    var c = document.querySelector(".fp-count");
    if (!c) return;
    var shown;
    if (tagLists && window.fpGallery.showIds) {
      var ids = filteredIds();
      shown = ids ? ids.length : (photoTags.length || allTiles().length);
      var total = photoTags.length || shown;
      c.textContent = shown + " of " + total;
      paintFindCount(shown);
      return;
    }
    var all = allTiles();
    shown = 0;
    all.forEach(function (tile) {
      if (!tile.hidden && !tile.classList.contains("fp-tag-leave")) shown++;
    });
    var narrowed = filteredIds();
    if (narrowed) shown = narrowed.length;
    c.textContent = shown + " of " + all.length;
    paintFindCount(shown);
  }

  var picked = [];
  var photoTags = [];
  var tagLists = null;
  var tableHome = null;
  var searchHay = [];
  var queryWords = [];
  var queryTimer = 0;
  var SEARCH_WAIT = 150;
  var TAG_EASE = "cubic-bezier(.22,.8,.25,1)";
  var TAG_MS = 380;

  function foldText(text) {
    return String(text || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['\u2019\u2018\u02bc]/g, "")
      .toLowerCase();
  }

  function spellingFold(text) {
    return foldText(text).replace(/colour/g, "color");
  }

  function addSearchText(parts, text) {
    var raw = String(text || "").trim();
    if (!raw) return;
    parts.push(raw);
    var spelled = raw.replace(/colour/gi, "color");
    if (spelled.toLowerCase() !== raw.toLowerCase()) parts.push(spelled);
  }

  function addStem(parts, stem) {
    var raw = String(stem || "").trim();
    if (!raw) return;
    var months = ["", "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
    addSearchText(parts, raw);
    addSearchText(parts, raw + ".jpg");
    var m = raw.match(/((?:19|20)\d{2})[_-](\d{2})/);
    if (!m) return;
    addSearchText(parts, m[1]);
    addSearchText(parts, m[2]);
    addSearchText(parts, m[1] + "-" + m[2]);
    var month = parseInt(m[2], 10);
    if (month >= 1 && month <= 12) addSearchText(parts, months[month]);
  }

  /* Tags on the photograph, alias labels from its tag groups, place name,
     file stems, and the date carried in those stems. */
  function buildHayFromIndex(data) {
    var vocab = {};
    (data.tags || []).forEach(function (tag) { if (tag) vocab[tag] = true; });
    var groups = [];
    (data.tagGroups || []).forEach(function (group) {
      if (!group || !group.length) return;
      var members = {};
      var labels = [];
      group.forEach(function (label) {
        if (!label) return;
        if (vocab[label]) members[label] = true;
        else labels.push(label);
      });
      if (labels.length) groups.push({ members: members, labels: labels });
    });
    searchHay = new Array(data.n);
    var i;
    for (i = 0; i < data.n; i++) {
      var parts = [];
      var names = photoTags[i] || [];
      names.forEach(function (name) { addSearchText(parts, name); });
      groups.forEach(function (group) {
        var matched = false;
        var t;
        for (t = 0; t < names.length; t++) {
          if (group.members[names[t]]) { matched = true; break; }
        }
        if (!matched) return;
        group.labels.forEach(function (label) {
          var want = spellingFold(label);
          var ok = false;
          var n;
          for (n = 0; n < names.length; n++) {
            var got = spellingFold(names[n]);
            if (got === want || got.indexOf(want) !== -1) { ok = true; break; }
          }
          if (ok) addSearchText(parts, label);
        });
      });
      addStem(parts, data.key[i]);
      addStem(parts, data.bk[i]);
      var loc = data.loc && data.loc[String(i)];
      if (loc && loc.place) addSearchText(parts, loc.place);
      searchHay[i] = foldText(parts.join("\n"));
    }
  }

  function photoMatchesQuery(id) {
    if (!queryWords.length) return true;
    if (!searchHay.length) return true;
    var hay = searchHay[id] || "";
    var i;
    for (i = 0; i < queryWords.length; i++) {
      if (hay.indexOf(queryWords[i]) === -1) return false;
    }
    return true;
  }

  function readQuery() {
    try {
      return new URLSearchParams(location.search).get("q") || "";
    } catch (e) {
      return "";
    }
  }

  function writeQuery(text) {
    var trimmed = String(text || "").replace(/^\s+|\s+$/g, "");
    var params;
    try { params = new URLSearchParams(location.search); }
    catch (e) { return; }
    if (trimmed) params.set("q", trimmed);
    else params.delete("q");
    var qs = params.toString();
    var next = location.pathname + (qs ? "?" + qs : "") + location.hash;
    var now = location.pathname + location.search + location.hash;
    if (next === now) return;
    history.replaceState(history.state, "", next);
  }

  function syncFindChrome() {
    var input = document.querySelector(".fp-find-input");
    var clear = document.querySelector(".fp-find-clear");
    if (!clear) return;
    var value = input ? String(input.value || "") : "";
    clear.hidden = !value.replace(/^\s+|\s+$/g, "");
  }

  function filtering() {
    return picked.length > 0 || queryWords.length > 0;
  }

  function layoutNow() {
    var g = document.querySelector(".fp-grid");
    return g ? (g.getAttribute("data-fp-layout") || "row") : "row";
  }

  function tileOk(tile) {
    var id = tile._fpId;
    if (id == null || id === "") id = +tile.getAttribute("data-order");
    if (queryWords.length && !photoMatchesQuery(id)) return false;
    var tags = tile._fpTags || [];
    var i;
    for (i = 0; i < picked.length; i++) {
      if (tags.indexOf(picked[i]) === -1) return false;
    }
    return true;
  }

  /* Null when nothing is narrowing the gallery. Otherwise the ids to show,
     in shuffle order, or in tag-list order when tags are selected. */
  function filteredIds() {
    if (!picked.length && !queryWords.length) return null;
    var base;
    var i;
    if (picked.length) base = intersect(picked);
    else if (window.fpGallery.baseIds) base = window.fpGallery.baseIds();
    else {
      base = [];
      var n = searchHay.length || photoTags.length;
      for (i = 0; i < n; i++) base.push(i);
    }
    if (!queryWords.length) return base;
    var out = [];
    for (i = 0; i < base.length; i++) {
      if (photoMatchesQuery(base[i])) out.push(base[i]);
    }
    return out;
  }

  function paintFindCount(shown) {
    var el = document.querySelector(".fp-find-count");
    if (!el) return;
    if (!queryWords.length) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = shown + (shown === 1 ? " photo" : " photos");
  }

  function stopTagAnim(tile) {
    (tile.getAnimations ? tile.getAnimations() : []).forEach(function (a) {
      if (a.id === "fp-tag") a.cancel();
    });
  }

  function clearLeave(tile) {
    stopTagAnim(tile);
    tile.classList.remove("fp-tag-leave");
    tile.style.position = "";
    tile.style.left = "";
    tile.style.top = "";
    tile.style.width = "";
    tile.style.height = "";
    tile.style.margin = "";
    tile.style.maxWidth = "";
    tile.style.pointerEvents = "";
    tile.style.zIndex = "";
    tile.style.transition = "";
    tile.style.scale = "";
  }

  function pinLeave(tile, rect) {
    tile.hidden = false;
    tile.classList.add("fp-tag-leave");
    tile.style.position = "fixed";
    tile.style.left = rect.left + "px";
    tile.style.top = rect.top + "px";
    tile.style.width = rect.width + "px";
    tile.style.height = rect.height + "px";
    tile.style.margin = "0";
    tile.style.maxWidth = "none";
    tile.style.pointerEvents = "none";
    tile.style.zIndex = "0";
    tile.style.transition = "none";
  }

  function saveTableHome() {
    if (tableHome) return;
    var g = document.querySelector(".fp-grid");
    if (!g || g.getAttribute("data-fp-layout") !== "table") return;
    var sample = allTiles()[0];
    if (!sample || !sample.style.getPropertyValue("--fp-nx")) return;
    var map = new Map();
    allTiles().forEach(function (tile) {
      map.set(tile, {
        x: tile.style.getPropertyValue("--fp-nx"),
        y: tile.style.getPropertyValue("--fp-ny"),
        w: tile.style.getPropertyValue("--fp-tile-w")
      });
    });
    tableHome = { h: g.style.getPropertyValue("--fp-table-h"), tiles: map };
  }

  function restoreTableHome() {
    foldHold = 0;
    if (!tableHome) return;
    var g = document.querySelector(".fp-grid");
    if (g && tableHome.h) g.style.setProperty("--fp-table-h", tableHome.h);
    tableHome.tiles.forEach(function (rec, tile) {
      if (rec.x) tile.style.setProperty("--fp-nx", rec.x);
      if (rec.y) tile.style.setProperty("--fp-ny", rec.y);
      if (rec.w) tile.style.setProperty("--fp-tile-w", rec.w);
    });
    tableHome = null;
  }

  function tileSpan(tile, tw) {
    var ar = parseFloat(tile.style.getPropertyValue("--fp-ar"));
    if (!(ar > 0.2 && ar < 5)) ar = 0.85;
    if (!tile.hidden && tile.offsetHeight > 20) return tile.offsetHeight;
    return tw / ar;
  }

  function clusterSpec(tile, tw) {
    var h = tileSpan(tile, tw);
    var rot = parseFloat(tile.style.getPropertyValue("--fp-rot")) || 0;
    var sc = parseFloat(tile.style.getPropertyValue("--fp-sc"));
    if (!(sc > 0)) sc = 1;
    var rad = Math.abs(rot) * Math.PI / 180;
    var c = Math.abs(Math.cos(rad));
    var s = Math.abs(Math.sin(rad));
    var boxW = (tw * c + h * s) * sc;
    var boxH = (tw * s + h * c) * sc;
    return {
      tile: tile,
      h: h,
      padX: Math.max(0, (boxW - tw) / 2),
      padY: Math.max(0, (boxH - h) / 2)
    };
  }

  function clusterScreen() {
    if (Shared.isPhone()) return "phone";
    if (window.matchMedia("(min-width: " + (Shared.TABLET_MAX + 1) + "px)").matches) return "desk";
    return "tablet";
  }

  /* Phone tagged piles are opened downward until overlaps are only slight.
     Horizontal room is used first; the rest grows the page. */
  function spillDown(boxes, loX, hiX) {
    var n = boxes.length;
    var pass;
    var i;
    var j;
    for (pass = 0; pass < 18; pass++) {
      var moved = false;
      for (i = 0; i < n; i++) {
        for (j = i + 1; j < n; j++) {
          var a = boxes[i];
          var b = boxes[j];
          var ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          var oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (!(ox > 0) || !(oy > 0)) continue;
          var cover = (ox * oy) / Math.min(a.w * a.h, b.w * b.h);
          if (cover <= 0.1) continue;
          moved = true;
          var v = (b.y + b.h / 2) >= (a.y + a.h / 2) ? 1 : -1;
          var pushY = Math.max(4, Math.min(oy, a.h, b.h) * 0.42);
          a.y -= v * pushY;
          b.y += v * pushY;
          var dir = (b.x + b.w / 2) >= (a.x + a.w / 2) ? 1 : -1;
          var pushX = Math.min(ox, pushY) * 0.28;
          var nxA = a.x - dir * pushX;
          var nxB = b.x + dir * pushX;
          if (nxA >= loX && nxA <= hiX && nxB >= loX && nxB <= hiX) {
            a.x = nxA;
            b.x = nxB;
          }
        }
      }
      if (!moved) break;
    }
    for (i = 0; i < n; i++) {
      if (boxes[i].x < loX) boxes[i].x = loX;
      else if (boxes[i].x > hiX) boxes[i].x = hiX;
    }
  }

  function layoutCluster(keep) {
    foldHold = 0;
    var g = document.querySelector(".fp-grid");
    if (!g || !keep || !keep.length) return;
    var screen = clusterScreen();
    var phone = screen === "phone";
    var desk = screen === "desk";
    var tw = 0;
    var i;
    var j;
    for (i = 0; i < keep.length; i++) {
      if (!keep[i].hidden && keep[i].offsetWidth > 20) {
        tw = keep[i].offsetWidth;
        break;
      }
    }
    if (!(tw > 0)) tw = parseFloat(g.style.getPropertyValue("--fp-tile-w")) || 160;
    var gr = g.getBoundingClientRect();
    var margin = 8;
    var viewW = document.documentElement.clientWidth || window.innerWidth;
    var viewLeft = margin - gr.left;
    var viewRight = viewW - margin - gr.left;
    var viewTop = margin - gr.top;
    var viewBottom = window.innerHeight - margin - gr.top;
    var n = keep.length;
    var specs = [];
    var widest = 0;
    for (i = 0; i < n; i++) {
      specs.push(clusterSpec(keep[i], tw));
      var need = tw + specs[i].padX * 2;
      if (need > widest) widest = need;
    }
    var availW = viewRight - viewLeft - 4;
    if (widest > availW && widest > 0) {
      tw = Math.max(48, tw * (availW / widest));
      specs = [];
      for (i = 0; i < n; i++) specs.push(clusterSpec(keep[i], tw));
    }
    var avgW = tw;
    var avgH = 0;
    for (i = 0; i < n; i++) avgH += specs[i].h;
    avgH /= n;
    var cx = (viewLeft + viewRight) / 2;
    var cy = (viewTop + viewBottom) / 2;
    var spacing = avgW * (phone ? (0.96 + Math.random() * 0.06) : (0.8 + Math.random() * 0.1));
    var radiusK = phone ? 1.25 : (desk ? 1.12 : 1.05);
    var radius = n === 1 ? 0 : spacing * Math.sqrt(n / Math.PI) * radiusK;
    var pts = [];
    var overlap = [];
    for (i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var dist = Math.sqrt(Math.random()) * radius;
      pts.push({
        x: Math.cos(ang) * dist,
        y: Math.sin(ang) * dist * (avgH / Math.max(avgW, 1))
      });
      overlap.push(phone ? (0.96 + Math.random() * 0.06) : (0.8 + Math.random() * 0.1));
    }
    var pass;
    var passes = phone ? 10 : 6;
    for (pass = 0; pass < passes; pass++) {
      for (i = 0; i < n; i++) {
        for (j = i + 1; j < n; j++) {
          var dx = pts[j].x - pts[i].x;
          var dy = pts[j].y - pts[i].y;
          var d = Math.hypot(dx, dy);
          if (d < 0.01) {
            dx = Math.random() - 0.5;
            dy = Math.random() - 0.5;
            d = Math.hypot(dx, dy) || 0.01;
          }
          var want = avgW * ((overlap[i] + overlap[j]) / 2);
          if (d >= want) continue;
          var push = (want - d) * 0.22;
          var ux = dx / d;
          var uy = dy / d;
          pts[i].x -= ux * push;
          pts[i].y -= uy * push;
          pts[j].x += ux * push;
          pts[j].y += uy * push;
        }
      }
    }
    for (i = 0; i < n; i++) {
      pts[i].x += (Math.random() - 0.5) * avgW * 0.16;
      pts[i].y += (Math.random() - 0.5) * avgH * 0.16;
    }
    var mx = 0;
    var my = 0;
    for (i = 0; i < n; i++) {
      mx += pts[i].x;
      my += pts[i].y;
    }
    mx /= n;
    my /= n;
    var fit = 1;
    for (i = 0; i < n; i++) {
      var spec = specs[i];
      var dxp = pts[i].x - mx;
      var dyp = pts[i].y - my;
      var lo = viewLeft + 2 + spec.padX;
      var hi = viewRight - 2 - spec.padX - tw;
      var top = viewTop + 2 + spec.padY;
      var bot = viewBottom - 2 - spec.padY - spec.h;
      if (hi < lo) hi = lo;
      if (bot < top) bot = top;
      var limL = lo - (cx - tw / 2);
      var limR = hi - (cx - tw / 2);
      var limT = top - (cy - spec.h / 2);
      var limB = bot - (cy - spec.h / 2);
      if (dxp > 0.5 && limR > 0) fit = Math.min(fit, limR / dxp);
      else if (dxp < -0.5 && limL < 0) fit = Math.min(fit, limL / dxp);
      if (phone) continue;
      if (dyp > 0.5 && limB > 0) fit = Math.min(fit, limB / dyp);
      else if (dyp < -0.5 && limT < 0) fit = Math.min(fit, limT / dyp);
    }
    if (!(fit > 0)) fit = 0;
    else if (fit > 1) fit = 1;
    var fitX = fit;
    var fitY = phone ? 1 : fit;
    /* Desktop is a little wider (about 12%) and a touch less tightly gathered.
       Phone keeps its own spacing and is allowed to grow downward. */
    var spreadX = desk ? 1.18 * 1.125 : (phone ? 1 : 1.18);
    var spreadY = phone ? 1 : 1.1;
    var boxes = [];
    for (i = 0; i < n; i++) {
      var spec2 = specs[i];
      var nx = cx + (pts[i].x - mx) * fitX * spreadX - tw / 2;
      var ny = cy + (pts[i].y - my) * fitY * spreadY - spec2.h / 2;
      var lo2 = viewLeft + 2 + spec2.padX;
      var hi2 = viewRight - 2 - spec2.padX - tw;
      var top2 = viewTop + 2 + spec2.padY;
      var bot2 = viewBottom - 2 - spec2.padY - spec2.h;
      if (!(hi2 > lo2)) nx = Math.max(0, (viewLeft + viewRight - tw) / 2);
      else {
        if (nx < lo2) nx = lo2;
        if (nx > hi2) nx = hi2;
      }
      if (!phone) {
        if (!(bot2 > top2)) ny = Math.max(0, (viewTop + viewBottom - spec2.h) / 2);
        else {
          if (ny < top2) ny = top2;
          if (ny > bot2) ny = bot2;
        }
      }
      boxes.push({ x: nx, y: ny, w: tw, h: spec2.h });
    }
    if (phone) spillDown(boxes, Math.max(4, viewLeft), Math.max(Math.max(4, viewLeft), Math.min(g.clientWidth, viewRight) - 4 - tw));
    for (i = 0; i < n; i++) {
      specs[i].tile.style.setProperty("--fp-nx", boxes[i].x.toFixed(1) + "px");
      specs[i].tile.style.setProperty("--fp-ny", boxes[i].y.toFixed(1) + "px");
      specs[i].tile.style.setProperty("--fp-tile-w", tw.toFixed(1) + "px");
    }
    if (window.fpGallery.easeCovers) {
      var eased = [];
      for (i = 0; i < n; i++) {
        eased.push({
          x: parseFloat(specs[i].tile.style.getPropertyValue("--fp-nx")) || 0,
          y: parseFloat(specs[i].tile.style.getPropertyValue("--fp-ny")) || 0,
          w: tw,
          h: specs[i].h,
          tile: specs[i].tile
        });
      }
      window.fpGallery.easeCovers(eased, function (k) { return eased[k].w; }, function (k) { return eased[k].h; }, null, phone ? 0.16 : 0);
      for (i = 0; i < eased.length; i++) {
        var spec3 = specs[i];
        var nx3 = eased[i].x;
        var ny3 = eased[i].y;
        var lo3 = viewLeft + 2 + spec3.padX;
        var hi3 = viewRight - 2 - spec3.padX - tw;
        var top3 = viewTop + 2 + spec3.padY;
        var bot3 = viewBottom - 2 - spec3.padY - spec3.h;
        if (hi3 > lo3) {
          if (nx3 < lo3) nx3 = lo3;
          if (nx3 > hi3) nx3 = hi3;
        }
        if (!phone && bot3 > top3) {
          if (ny3 < top3) ny3 = top3;
          if (ny3 > bot3) ny3 = bot3;
        }
        eased[i].x = nx3;
        eased[i].y = ny3;
      }
      if (phone) spillDown(eased, Math.max(4, viewLeft), Math.max(Math.max(4, viewLeft), Math.min(g.clientWidth, viewRight) - 4 - tw));
      for (i = 0; i < eased.length; i++) {
        specs[i].tile.style.setProperty("--fp-nx", eased[i].x.toFixed(1) + "px");
        specs[i].tile.style.setProperty("--fp-ny", eased[i].y.toFixed(1) + "px");
      }
    }
    if (window.fpGallery.seatTable) window.fpGallery.seatTable(keep);
  }

  function placeCluster() {
    layoutCluster(allTiles().filter(tileOk));
  }

  window.fpGallery.layoutCluster = function (list) {
    layoutCluster(list);
  };

  function rescalePlaced() {
    var g = document.querySelector(".fp-grid");
    if (!g || !window.fpGallery.columnWidth || !window.fpGallery.aspectHeight) return;
    var tw = window.fpGallery.columnWidth(g);
    function shift(tile, x, y, w) {
      if (!isFinite(x) || !isFinite(y) || !(w > 0)) return null;
      if (Math.abs(w - tw) < 0.5) return { x: x, y: y, w: w };
      var oldH = window.fpGallery.aspectHeight(tile, w);
      return {
        x: x + (w - tw) / 2,
        y: y + (oldH - window.fpGallery.aspectHeight(tile, tw)) / 2,
        w: tw
      };
    }
    allTiles().forEach(function (tile) {
      var next = shift(
        tile,
        parseFloat(tile.style.getPropertyValue("--fp-nx")),
        parseFloat(tile.style.getPropertyValue("--fp-ny")),
        parseFloat(tile.style.getPropertyValue("--fp-tile-w"))
      );
      if (!next) {
        tile.style.setProperty("--fp-tile-w", tw + "px");
        return;
      }
      tile.style.setProperty("--fp-nx", next.x.toFixed(1) + "px");
      tile.style.setProperty("--fp-ny", next.y.toFixed(1) + "px");
      tile.style.setProperty("--fp-tile-w", tw + "px");
    });
    if (tableHome && tableHome.tiles) {
      tableHome.tiles.forEach(function (rec, tile) {
        var next = shift(tile, parseFloat(rec.x), parseFloat(rec.y), parseFloat(rec.w));
        if (!next) return;
        rec.x = next.x.toFixed(1) + "px";
        rec.y = next.y.toFixed(1) + "px";
        rec.w = next.w + "px";
      });
    }
    g.style.setProperty("--fp-tile-w", tw + "px");
    if (window.fpGallery.seatTable) window.fpGallery.seatTable();
    else if (window.fpGallery.fitTableHeight) window.fpGallery.fitTableHeight(g);
  }

  window.fpGallery.tagLayout = function (reason) {
    if (!picked.length) return;
    if (layoutNow() !== "table") return;
    saveTableHome();
    if (reason === "scale") {
      rescalePlaced();
      return;
    }
    placeCluster();
  };

  function copyRect(box) {
    return { left: box.left, top: box.top, width: box.width, height: box.height };
  }

  function intersect(names) {
    var lists = [];
    var i;
    for (i = 0; i < names.length; i++) lists.push(tagLists[names[i]] || []);
    lists.sort(function (a, b) { return a.length - b.length; });
    var sets = [];
    for (i = 1; i < lists.length; i++) sets.push(new Set(lists[i]));
    var out = [];
    var base = lists[0] || [];
    for (i = 0; i < base.length; i++) {
      var id = base[i];
      var ok = true;
      var j;
      for (j = 0; j < sets.length; j++) {
        if (!sets[j].has(id)) { ok = false; break; }
      }
      if (ok) out.push(id);
    }
    return out;
  }

  function markFilter(root) {
    if (picked.length) root.setAttribute("data-fp-filter", picked.join("\u001f"));
    else root.removeAttribute("data-fp-filter");
    if (queryWords.length) root.setAttribute("data-fp-q", "1");
    else root.removeAttribute("data-fp-q");
  }

  function runIndexFilter() {
    var mode = layoutNow();
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = document.documentElement;
    var active = filtering();
    markFilter(root);
    if (mode === "table" && active) saveTableHome();
    var before = new Map();
    allTiles().forEach(function (tile) {
      if (tile.hidden || tile.classList.contains("fp-tag-leave")) return;
      var box = tile.getBoundingClientRect();
      if (box.width > 0) before.set(tile, copyRect(box));
    });
    allTiles().forEach(function (tile) {
      if (tile.classList.contains("fp-tag-leave") || tileOk(tile)) return;
      var rect = before.get(tile);
      if (!reduce && rect) pinLeave(tile, rect);
    });
    var ids = filteredIds();
    if (window.fpGallery.showIds) window.fpGallery.showIds(ids);
    if (mode === "table") {
      if (active) placeCluster();
      else restoreTableHome();
      if (window.fpGallery.fitTableHeight) window.fpGallery.fitTableHeight();
    } else if (!active) {
      tableHome = null;
    }
    paintTags();
    paintCount();
    if (reduce) return;
    var g = document.querySelector(".fp-grid");
    if (g) void g.offsetWidth;
    var movers = [];
    allTiles().forEach(function (tile) {
      var rect = before.get(tile);
      if (!rect || !tileOk(tile) || tile.classList.contains("fp-tag-leave")) return;
      if (mode === "row" || mode === "table") movers.push({ tile: tile, from: rect });
    });
    if (movers.length && window.fpGallery.runGlides) {
      window.fpGallery.runGlides(movers, { dur: TAG_MS, easing: TAG_EASE, id: "fp-tag" });
    }
    allTiles().forEach(function (tile) {
      if (!tile.classList.contains("fp-tag-leave")) return;
      var leave = tile.animate([{ scale: "1" }, { scale: "0" }], { duration: TAG_MS, easing: TAG_EASE, fill: "both" });
      leave.id = "fp-tag";
      leave.onfinish = function () {
        if (!tile.classList.contains("fp-tag-leave")) return;
        clearLeave(tile);
        tile.hidden = true;
        releaseTileFromFilter(tile);
      };
    });
  }

  function releaseTileFromFilter(tile) {
    if (window.fpGallery.releaseTile) window.fpGallery.releaseTile(tile);
    else if (tile.parentNode) tile.parentNode.removeChild(tile);
  }

  function runFilter() {
    var scatter = layoutNow() === "table" || layoutNow() === "antigravity";
    var bigScatter = tagLists && scatter && photoTags.length > 700;
    if (tagLists && (layoutNow() === "row" || bigScatter)) {
      runIndexFilter();
      return;
    }
    var mode = layoutNow();
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var root = document.documentElement;
    var active = filtering();
    markFilter(root);
    if (mode === "table" && active) saveTableHome();
    var plan = allTiles().map(function (tile) {
      var show = tileOk(tile);
      var rect = null;
      var leaving = tile.classList.contains("fp-tag-leave");
      if ((!tile.hidden && !leaving) || leaving) {
        var box = tile.getBoundingClientRect();
        if (box.width > 0) rect = copyRect(box);
      }
      return { tile: tile, show: show, rect: rect };
    });
    plan.forEach(function (entry) {
      if (window.fpGallery.dropMotion) window.fpGallery.dropMotion(entry.tile);
    });
    if (mode === "table") {
      if (active) placeCluster();
      else restoreTableHome();
    } else if (!active) {
      tableHome = null;
    }
    /* Row reads document order. Matches line up in scan order; clearing
       the filter puts the load shuffle back. */
    if (window.fpGallery.useScanOrder) window.fpGallery.useScanOrder(active);
    plan.forEach(function (entry) {
      stopTagAnim(entry.tile);
      if (entry.show) {
        clearLeave(entry.tile);
        entry.tile.hidden = false;
      } else if (!reduce && entry.rect) {
        pinLeave(entry.tile, entry.rect);
      } else {
        clearLeave(entry.tile);
        entry.tile.hidden = true;
      }
    });
    paintTags();
    paintCount();
    if (mode === "table" && window.fpGallery.fitTableHeight) window.fpGallery.fitTableHeight();
    if (reduce) return;
    var g = document.querySelector(".fp-grid");
    if (g) void g.offsetWidth;
    var movers = [];
    plan.forEach(function (entry) {
      var tile = entry.tile;
      var reorder = mode === "row" || mode === "table";
      if (entry.show && entry.rect && reorder) {
        movers.push({ tile: tile, from: entry.rect });
      } else if (entry.show && !entry.rect) {
        var enter = tile.animate(
          [{ transform: "scale(0)" }, { transform: "scale(1)" }],
          { duration: TAG_MS, easing: TAG_EASE, fill: "backwards" }
        );
        enter.id = "fp-tag";
      } else if (!entry.show && entry.rect && tile.classList.contains("fp-tag-leave")) {
        var leaveOpts = { duration: TAG_MS, easing: TAG_EASE, fill: "both" };
        if (mode === "table") {
          /* Per-photo shrink from the table stagger: random start, varied length. */
          leaveOpts.delay = Math.round(Math.random() * 160);
          leaveOpts.duration = Math.round(280 + Math.random() * 220);
        } else if (mode === "row") {
          /* Same kind of random start, still finished inside the row exit. */
          var rowDelay = Math.round(Math.random() * 150);
          leaveOpts.delay = rowDelay;
          leaveOpts.duration = Math.max(200, TAG_MS - rowDelay);
        }
        var startScale = window.getComputedStyle(tile).scale;
        if (!startScale || startScale === "none") startScale = "1";
        var leave = tile.animate(
          [{ scale: startScale }, { scale: "0" }],
          leaveOpts
        );
        leave.id = "fp-tag";
        leave.onfinish = function () {
          if (!tile.classList.contains("fp-tag-leave")) return;
          clearLeave(tile);
          tile.hidden = true;
        };
      }
    });
    if (movers.length && window.fpGallery.runGlides) {
      window.fpGallery.runGlides(movers, { dur: TAG_MS, easing: TAG_EASE, id: "fp-tag" });
    }
  }

  /* Tags that share a photo with every picked tag. The picked tags stay. */
  function coTags() {
    var keep = {};
    var i;
    var j;
    var tags;
    var ok;
    if (tagLists && picked.length) {
      var ids = intersect(picked);
      if (queryWords.length) {
        var next = [];
        for (i = 0; i < ids.length; i++) {
          if (photoMatchesQuery(ids[i])) next.push(ids[i]);
        }
        ids = next;
      }
      for (i = 0; i < ids.length; i++) {
        tags = photoTags[ids[i]] || [];
        for (j = 0; j < tags.length; j++) keep[tags[j]] = true;
      }
      for (i = 0; i < picked.length; i++) keep[picked[i]] = true;
      return keep;
    }
    for (i = 0; i < photoTags.length; i++) {
      if (queryWords.length && !photoMatchesQuery(i)) continue;
      tags = photoTags[i];
      ok = true;
      for (j = 0; j < picked.length; j++) {
        if (tags.indexOf(picked[j]) < 0) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (j = 0; j < tags.length; j++) keep[tags[j]] = true;
    }
    for (i = 0; i < picked.length; i++) keep[picked[i]] = true;
    return keep;
  }

  function paintTags() {
    var on = {};
    var keep = picked.length ? coTags() : null;
    picked.forEach(function (name) { on[name] = true; });
    document.querySelectorAll(".fp-tag[data-fp-filter]").forEach(function (btn) {
      var name = btn.getAttribute("data-fp-filter");
      var hit = !!on[name];
      btn.hidden = !!(keep && !keep[name]);
      btn.classList.toggle("active", hit);
      btn.setAttribute("aria-pressed", hit ? "true" : "false");
    });
    var clear = document.querySelector(".fp-tag[data-fp-clear]");
    if (!clear) return;
    clear.hidden = !picked.length;
    clear.classList.remove("active");
    clear.setAttribute("aria-pressed", "false");
  }

  function showAll() {
    picked = [];
    runFilter();
  }

  function applyFilter() {
    runFilter();
  }

  function clusterTagGroups(tags, counts, groups) {
    var out = tags.slice();
    (groups || []).forEach(function (group) {
      if (!group || !group.length) return;
      var present = [];
      group.forEach(function (tag) {
        if (out.indexOf(tag) >= 0 && present.indexOf(tag) < 0) present.push(tag);
      });
      if (present.length < 2) return;
      var best = present[0];
      var bestAt = out.indexOf(best);
      present.forEach(function (tag) {
        var at = out.indexOf(tag);
        var bestCount = counts[best] || 0;
        var count = counts[tag] || 0;
        if (count > bestCount || (count === bestCount && at < bestAt)) {
          best = tag;
          bestAt = at;
        }
      });
      var removedBefore = 0;
      present.forEach(function (tag) {
        if (out.indexOf(tag) < bestAt) removedBefore += 1;
      });
      out = out.filter(function (tag) { return present.indexOf(tag) < 0; });
      var insertAt = bestAt - removedBefore;
      present.forEach(function (tag, i) { out.splice(insertAt + i, 0, tag); });
    });
    return out;
  }

  function renderBar(featured, counts, minTagCount, groups, ordered) {
    var bar = document.querySelector(".fp-tags");
    if (!bar) return;
    while (bar.firstChild) bar.removeChild(bar.firstChild);
    var clear = document.createElement("button");
    clear.type = "button";
    clear.className = "fp-tag";
    clear.setAttribute("data-fp-clear", "");
    clear.setAttribute("aria-label", "Clear");
    clear.setAttribute("aria-pressed", "false");
    clear.title = "Clear";
    clear.hidden = true;
    clear.textContent = "\u00d7";
    bar.appendChild(clear);
    var seen = {};
    var featuredSet = {};
    (featured || []).forEach(function (tag) { if (tag) featuredSet[tag] = true; });
    var source = (ordered && ordered.length) ? ordered : Object.keys(counts);
    source.forEach(function (tag) {
      if (!tag || seen[tag]) return;
      if (!featuredSet[tag] && (!(tag in counts) || counts[tag] < minTagCount)) return;
      seen[tag] = true;
      bar.appendChild(tagButton(tag));
    });
    (featured || []).forEach(function (tag) {
      if (!tag || seen[tag]) return;
      seen[tag] = true;
      bar.appendChild(tagButton(tag));
    });
  }

  function mountFromIndex(data) {
    var counts = {};
    photoTags = [];
    tagLists = {};
    var i;
    var j;
    var names;
    var tg;
    var name;
    for (i = 0; i < data.n; i++) {
      names = [];
      tg = data.tg[i] || [];
      for (j = 0; j < tg.length; j++) {
        name = data.tags[tg[j]];
        if (!name || names.indexOf(name) >= 0) continue;
        names.push(name);
        counts[name] = (counts[name] || 0) + 1;
        if (!tagLists[name]) tagLists[name] = [];
        tagLists[name].push(i);
      }
      photoTags.push(names);
    }
    allTiles().forEach(function (tile) {
      var pid = tile._fpId;
      if (pid == null) pid = +tile.getAttribute("data-order");
      if (photoTags[pid]) tile._fpTags = photoTags[pid].slice();
    });
    renderBar(data.featuredTags || [], counts, data.minTagCount, data.tagGroups, data.tags);
    buildHayFromIndex(data);
    primeSearch();
  }

  function mount(data) {
    if (data && Array.isArray(data.key) && Array.isArray(data.tags)) {
      mountFromIndex(data);
      return;
    }
    var photos = Array.isArray(data.photos) ? data.photos : [];
    var counts = {};
    photoTags = [];
    var byId = tilesById(allTiles());
    photos.forEach(function (entry) {
      var tags = Array.isArray(entry.tags) ? entry.tags : [];
      var seen = {};
      var list = [];
      tags.forEach(function (tag) {
        if (!tag || seen[tag]) return;
        seen[tag] = true;
        list.push(tag);
        counts[tag] = (counts[tag] || 0) + 1;
      });
      photoTags.push(list);
      tagTiles(entry, byId);
    });
    searchHay = [];
    photos.forEach(function (entry, i) {
      var parts = (photoTags[i] || []).slice();
      addSearchText(parts, entry && entry.file);
      addSearchText(parts, entry && entry.publicId);
      addSearchText(parts, entry && entry.caption);
      addSearchText(parts, entry && entry.description);
      addSearchText(parts, entry && entry.place);
      searchHay[i] = foldText(parts.join("\n"));
    });
    renderBar(data.featuredTags || [], counts, data.minTagCount, data.tagGroups, data.tags);
    primeSearch();
  }

  function applyQuery(text, opts) {
    opts = opts || {};
    var trimmed = String(text || "").replace(/^\s+|\s+$/g, "");
    queryWords = foldText(trimmed).split(/\s+/).filter(function (word) { return word; });
    syncFindChrome();
    if (opts.write !== false) writeQuery(trimmed);
    if (searchHay.length || !queryWords.length) runFilter();
  }

  function primeSearch() {
    var initial = readQuery();
    var input = document.querySelector(".fp-find-input");
    if (initial && input && input.value !== initial) input.value = initial;
    if (initial) applyQuery(initial, { write: false });
    else syncFindChrome();
  }

  function wireSearch() {
    var input = document.querySelector(".fp-find-input");
    var clear = document.querySelector(".fp-find-clear");
    if (!input || input._fpWired) return;
    input._fpWired = true;
    input.addEventListener("input", function () {
      syncFindChrome();
      clearTimeout(queryTimer);
      var value = input.value;
      queryTimer = setTimeout(function () {
        applyQuery(value, { write: true });
      }, SEARCH_WAIT);
    });
    if (clear) {
      clear.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        clearTimeout(queryTimer);
        input.value = "";
        applyQuery("", { write: true });
        input.focus();
      });
    }
    window.addEventListener("popstate", function () {
      var text = readQuery();
      if (input.value !== text) input.value = text;
      clearTimeout(queryTimer);
      applyQuery(text, { write: false });
    });
  }

  wireSearch();

  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest && e.target.closest(".fp-tag[data-fp-filter], .fp-tag[data-fp-clear]");
    if (!btn || document.getElementById("fp-lb")) return;
    e.preventDefault();
    e.stopPropagation();
    if (btn.hasAttribute("data-fp-clear")) {
      showAll();
      return;
    }
    var name = btn.getAttribute("data-fp-filter");
    var at = picked.indexOf(name);
    if (at >= 0) picked.splice(at, 1);
    else picked.push(name);
    if (!picked.length) showAll();
    else applyFilter();
  }, true);

  var tagsMounted = false;
  window.fpGallery.mountTags = function (data) {
    if (!data || tagsMounted) return;
    tagsMounted = true;
    mount(data);
  };
  if (!window.fpTagsReady) {
    window.fpTagsReady = window.fpIndexReady && window.fpIndexReady.then
      ? window.fpIndexReady
      : Promise.resolve(null);
  }
  window.fpTagsReady.then(function (data) {
    if (window.fpGallery.holdReleased && window.fpGallery.mountTags) window.fpGallery.mountTags(data);
  });
})();

/* Page title disclosure, same open and close as Car Colours. */
(function () {
  var bar = document.querySelector(".fp-bar");
  var toggle = document.getElementById("fp-about-toggle");
  var panel = document.getElementById("fp-about-panel");
  if (!bar || !toggle || !panel) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hideTimer = 0;
  var flash = panel.querySelector(".fp-flash-video");

  /* The flash video only loads and plays while the panel is open. */
  function flashPlay(on) {
    if (!flash) return;
    if (!on) {
      flash.pause();
      return;
    }
    if (reduce) return;
    var p = flash.play();
    if (p && p.catch) p.catch(function () {});
  }

  function finishClose() {
    if (!bar.classList.contains("fp-about-open")) {
      panel.hidden = true;
      flashPlay(false);
    }
  }

  toggle.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    var open = !bar.classList.contains("fp-about-open");
    window.clearTimeout(hideTimer);
    if (open) {
      panel.hidden = false;
      panel.setAttribute("aria-hidden", "false");
      toggle.setAttribute("aria-expanded", "true");
      if (reduce) {
        bar.classList.add("fp-about-open");
        return;
      }
      panel.getBoundingClientRect();
      bar.classList.add("fp-about-open");
      flashPlay(true);
      return;
    }
    bar.classList.remove("fp-about-open");
    toggle.setAttribute("aria-expanded", "false");
    panel.setAttribute("aria-hidden", "true");
    if (reduce) {
      panel.hidden = true;
      return;
    }
    hideTimer = window.setTimeout(finishClose, FP_TIME.ABOUT_CLOSE);
  });

  panel.addEventListener("transitionend", function (e) {
    if (e.target !== panel || e.propertyName !== "grid-template-rows") return;
    window.clearTimeout(hideTimer);
    finishClose();
  });
})();
