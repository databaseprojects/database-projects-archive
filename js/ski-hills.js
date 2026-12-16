/* Ski Hills. Drawings are local. The map loads only after Map is opened. */
(function () {
  var R2_BASE = "https://ski-hills.databaseprojects.workers.dev/";
  var SHOP_PRODUCT_URLS = {
    "alta-ski-area": "https://i0rg0r-v3.myshopify.com/products/alta-ski-area",
    "angel-fire-resort": "https://i0rg0r-v3.myshopify.com/products/angel-fire-resort",
    "arapahoe-basin": "https://i0rg0r-v3.myshopify.com/products/arapahoe-basin",
    "aspen-highlands": "https://i0rg0r-v3.myshopify.com/products/aspen-highlands",
    "aspen-mountain": "https://i0rg0r-v3.myshopify.com/products/aspen-mountain",
    "aspen-snowmass": "https://i0rg0r-v3.myshopify.com/products/aspen-snowmass",
    "attitash-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/attitash-mountain-resort",
    "banff-sunshine-village": "https://i0rg0r-v3.myshopify.com/products/banff-sunshine-village",
    "bear-valley": "https://i0rg0r-v3.myshopify.com/products/bear-valley",
    "beaver-creek": "https://i0rg0r-v3.myshopify.com/products/beaver-creek",
    "big-sky-resort": "https://i0rg0r-v3.myshopify.com/products/big-sky-resort",
    "big-white-ski-resort": "https://i0rg0r-v3.myshopify.com/products/big-white-ski-resort",
    "black-mountain": "https://i0rg0r-v3.myshopify.com/products/black-mountain",
    "black-mountain-of-maine": "https://i0rg0r-v3.myshopify.com/products/black-mountain-of-maine",
    "blue-mountain-ski-resort": "https://i0rg0r-v3.myshopify.com/products/blue-mountain-ski-resort",
    "bogus-basin-mountain-recreation-area": "https://i0rg0r-v3.myshopify.com/products/bogus-basin-mountain-recreation-area",
    "boyne-mountain": "https://i0rg0r-v3.myshopify.com/products/boyne-mountain",
    "breckenridge": "https://i0rg0r-v3.myshopify.com/products/breckenridge",
    "bretton-woods-ski-area": "https://i0rg0r-v3.myshopify.com/products/bretton-woods-ski-area",
    "brighton-resort": "https://i0rg0r-v3.myshopify.com/products/brighton-resort",
    "bristol-mountain-ski-resort": "https://i0rg0r-v3.myshopify.com/products/bristol-mountain-ski-resort",
    "bromont-montagne-d-experience": "https://i0rg0r-v3.myshopify.com/products/bromont-montagne-d-experience",
    "brundage-mountain": "https://i0rg0r-v3.myshopify.com/products/brundage-mountain",
    "burke-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/burke-mountain-resort",
    "buttermilk": "https://i0rg0r-v3.myshopify.com/products/buttermilk",
    "camelback-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/camelback-mountain-resort",
    "cannon-mountain": "https://i0rg0r-v3.myshopify.com/products/cannon-mountain",
    "castle-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/castle-mountain-resort",
    "copper-mountain": "https://i0rg0r-v3.myshopify.com/products/copper-mountain",
    "cranmore-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/cranmore-mountain-resort",
    "crested-butte-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/crested-butte-mountain-resort",
    "crystal-mountain-washington": "https://i0rg0r-v3.myshopify.com/products/crystal-mountain-washington",
    "cypress-mountain": "https://i0rg0r-v3.myshopify.com/products/cypress-mountain",
    "deer-valley-resort": "https://i0rg0r-v3.myshopify.com/products/deer-valley-resort",
    "eldora": "https://i0rg0r-v3.myshopify.com/products/eldora",
    "fernie-alpine-resort": "https://i0rg0r-v3.myshopify.com/products/fernie-alpine-resort",
    "gore-mountain": "https://i0rg0r-v3.myshopify.com/products/gore-mountain",
    "great-divide-ski-area": "https://i0rg0r-v3.myshopify.com/products/great-divide-ski-area",
    "grouse-mountain": "https://i0rg0r-v3.myshopify.com/products/grouse-mountain",
    "heavenly-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/heavenly-mountain-resort",
    "holiday-valley": "https://i0rg0r-v3.myshopify.com/products/holiday-valley",
    "hunter-mountain": "https://i0rg0r-v3.myshopify.com/products/hunter-mountain",
    "jackson-hole-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/jackson-hole",
    "jay-peak-resort": "https://i0rg0r-v3.myshopify.com/products/jay-peak-resort",
    "keystone": "https://i0rg0r-v3.myshopify.com/products/keystone",
    "kicking-horse-resort": "https://i0rg0r-v3.myshopify.com/products/kicking-horse-resort",
    "killington-resort": "https://i0rg0r-v3.myshopify.com/products/killington",
    "kimberley-alpine-resort": "https://i0rg0r-v3.myshopify.com/products/kimberley-alpine-resort",
    "kirkwood-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/kirkwood-mountain-resort",
    "lake-louise-ski-area": "https://i0rg0r-v3.myshopify.com/products/lake-louise",
    "le-massif": "https://i0rg0r-v3.myshopify.com/products/le-massif",
    "loon-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/loon-mountain-resort",
    "lost-trail": "https://i0rg0r-v3.myshopify.com/products/lost-trail",
    "loveland-basin-ski-area": "https://i0rg0r-v3.myshopify.com/products/loveland-basin-ski-area",
    "lutsen-mountains": "https://i0rg0r-v3.myshopify.com/products/lutsen-mountains",
    "mammoth-mountain": "https://i0rg0r-v3.myshopify.com/products/mammoth-mountain",
    "marmot-basin": "https://i0rg0r-v3.myshopify.com/products/marmot-basin",
    "mission-ridge-2": "https://i0rg0r-v3.myshopify.com/products/mission-ridge-2",
    "monarch-mountain": "https://i0rg0r-v3.myshopify.com/products/monarch-mountain",
    "mont-sainte-anne": "https://i0rg0r-v3.myshopify.com/products/mont-sainte-anne",
    "mont-tremblant-resort-station-mont-tremblant": "https://i0rg0r-v3.myshopify.com/products/mont-tremblant-resort-station-mont-tremblant",
    "montana-snowbowl": "https://i0rg0r-v3.myshopify.com/products/montana-snowbowl",
    "mount-rose-ski-tahoe": "https://i0rg0r-v3.myshopify.com/products/mount-rose-ski-tahoe",
    "mount-snow": "https://i0rg0r-v3.myshopify.com/products/mount-snow",
    "mount-sunapee": "https://i0rg0r-v3.myshopify.com/products/mount-sunapee",
    "mount-washington-alpine-resort": "https://i0rg0r-v3.myshopify.com/products/mount-washington-alpine-resort",
    "mountain-high": "https://i0rg0r-v3.myshopify.com/products/mountain-high",
    "mt-bachelor": "https://i0rg0r-v3.myshopify.com/products/mt-bachelor",
    "mt-baker": "https://i0rg0r-v3.myshopify.com/products/mt-baker",
    "mt-hood-meadows-ski-resort": "https://i0rg0r-v3.myshopify.com/products/mt-hood-meadows-ski-resort",
    "mt-norquay": "https://i0rg0r-v3.myshopify.com/products/mt-norquay",
    "nakiska": "https://i0rg0r-v3.myshopify.com/products/nakiska",
    "northstar-at-tahoe-resort": "https://i0rg0r-v3.myshopify.com/products/northstar-at-tahoe-resort",
    "okemo-mountain": "https://i0rg0r-v3.myshopify.com/products/okemo-mountain",
    "pajarito-mountain": "https://i0rg0r-v3.myshopify.com/products/pajarito-mountain",
    "palisades-tahoe-olympic-valley": "https://i0rg0r-v3.myshopify.com/products/palisades-tahoe-olympic-valley",
    "panorama-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/panorama-mountain-resort",
    "park-city-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/park-city-mountain-resort",
    "powder-mountain-ski-resort": "https://i0rg0r-v3.myshopify.com/products/powder-mountain-ski-resort",
    "powderhorn": "https://i0rg0r-v3.myshopify.com/products/powderhorn",
    "purgatory-resort": "https://i0rg0r-v3.myshopify.com/products/purgatory-resort",
    "red-lodge-mountain": "https://i0rg0r-v3.myshopify.com/products/red-lodge-mountain",
    "red-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/red-mountain",
    "revelstoke-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/revelstoke-mountain-resort",
    "schweitzer-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/schweitzer-mountain-resort",
    "sierra-at-tahoe-ski-resort": "https://i0rg0r-v3.myshopify.com/products/sierra-at-tahoe-ski-resort",
    "silver-star-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/silver-star-mountain-resort",
    "snowbasin-resort": "https://i0rg0r-v3.myshopify.com/products/snowbasin-resort",
    "snowbird": "https://i0rg0r-v3.myshopify.com/products/snowbird",
    "solitude-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/solitude-mountain-resort",
    "spirit-mountain": "https://i0rg0r-v3.myshopify.com/products/spirit-mountain",
    "steamboat-ski-resort": "https://i0rg0r-v3.myshopify.com/products/steamboat-ski-resort",
    "stevens-pass": "https://i0rg0r-v3.myshopify.com/products/stevens-pass",
    "stowe-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/stowe-mountain-resort",
    "stratton-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/stratton-mountain-resort",
    "sugar-bowl-resort": "https://i0rg0r-v3.myshopify.com/products/sugar-bowl-resort",
    "sugarbush-resort": "https://i0rg0r-v3.myshopify.com/products/sugarbush-resort",
    "sugarloaf": "https://i0rg0r-v3.myshopify.com/products/sugarloaf",
    "sun-peaks-resort": "https://i0rg0r-v3.myshopify.com/products/sun-peaks-resort",
    "sun-valley-bald-mountain": "https://i0rg0r-v3.myshopify.com/products/sun-valley-bald-mountain",
    "sundance-resort": "https://i0rg0r-v3.myshopify.com/products/sundance-resort",
    "sunday-river": "https://i0rg0r-v3.myshopify.com/products/sunday-river",
    "taos-ski-valley": "https://i0rg0r-v3.myshopify.com/products/taos-ski-valley",
    "telluride-ski-area": "https://i0rg0r-v3.myshopify.com/products/telluride-ski-area",
    "timberline-lodge-ski-area": "https://i0rg0r-v3.myshopify.com/products/timberline-lodge-ski-area",
    "vail": "https://i0rg0r-v3.myshopify.com/products/vail",
    "wachusett-mountain-ski-area": "https://i0rg0r-v3.myshopify.com/products/wachusett-mountain-ski-area",
    "whistler-blackcomb": "https://i0rg0r-v3.myshopify.com/products/whistler-blackcomb",
    "whiteface-mountain-ski-center": "https://i0rg0r-v3.myshopify.com/products/whiteface-mountain-ski-center",
    "whitefish-mountain-resort": "https://i0rg0r-v3.myshopify.com/products/whitefish-mountain-resort",
    "whitewater-ski-resort": "https://i0rg0r-v3.myshopify.com/products/whitewater-ski-resort",
    "winter-park-resort": "https://i0rg0r-v3.myshopify.com/products/winter-park-resort",
    "wolf-creek-ski-area": "https://i0rg0r-v3.myshopify.com/products/wolf-creek-ski-area"
  };
  var grid = document.getElementById("sh-grid");
  var count = document.querySelector(".sh-count");
  var tags = document.querySelector(".sh-tags");
  var hills = [];
  var byId = Object.create(null);
  var bySlug = Object.create(null);
  var province = "all";
  var region = "all";
  var kind = "all";
  var popular = false;
  var query = "";
  var shownIds = null;
  var watch = null;
  var catalogs = {
    bc: {

      file: "hills.json?v=20261123cyz89",
      names: "names.json?v=20261105cmt",
      index: R2_BASE + "contours/index.json?v=20261123cyz89",
      label: "British Columbia"
    },
    ab: {
      file: "alberta.json?v=20261118mb45",
      names: "alberta-names.json?v=20261105cmt",
      index: R2_BASE + "contours/alberta-index.json?v=20261118mb45",
      label: "Alberta"
    },
    qc: {
      file: "quebec.json?v=20261206mtpl35",
      names: "quebec-names.json?v=20261105cmt",
      index: R2_BASE + "contours/quebec-index.json?v=20261206mtpl35",
      label: "Quebec"
    },
    on: {
      file: "ontario.json?v=20261105cmt",
      names: "ontario-names.json?v=20261105cmt",
      index: R2_BASE + "contours/ontario-index.json?v=20261105cmt",
      label: "Ontario"
    },
    sk: {
      file: "saskatchewan.json?v=20261105cmt",
      names: "saskatchewan-names.json?v=20261105cmt",
      index: R2_BASE + "contours/saskatchewan-index.json?v=20261105cmt",
      label: "Saskatchewan"
    },
    mb: {
      file: "manitoba.json?v=20261105cmt",
      names: "manitoba-names.json?v=20261105cmt",
      index: R2_BASE + "contours/manitoba-index.json?v=20261105cmt",
      label: "Manitoba"
    },
    nb: {
      file: "new-brunswick.json?v=20261105cmt",
      names: "new-brunswick-names.json?v=20261105cmt",
      index: R2_BASE + "contours/new-brunswick-index.json?v=20261105cmt",
      label: "New Brunswick"
    },
    nl: {
      file: "newfoundland.json?v=20261105cmt",
      names: "newfoundland-names.json?v=20261105cmt",
      index: R2_BASE + "contours/newfoundland-index.json?v=20261105cmt",
      label: "Newfoundland"
    },
    ns: {
      file: "nova-scotia.json?v=20261105cmt",
      names: "nova-scotia-names.json?v=20261105cmt",
      index: R2_BASE + "contours/nova-scotia-index.json?v=20261105cmt",
      label: "Nova Scotia"
    },
    pe: {
      file: "prince-edward-island.json?v=20261105cmt",
      names: "prince-edward-island-names.json?v=20261105cmt",
      index: R2_BASE + "contours/prince-edward-island-index.json?v=20261105cmt",
      label: "Prince Edward Island"
    },
    yt: {
      file: "yukon.json?v=20261105cmt",
      names: "yukon-names.json?v=20261105cmt",
      index: R2_BASE + "contours/yukon-index.json?v=20261105cmt",
      label: "Yukon"
    },
    nt: {
      file: "northwest-territories.json?v=20261105cmt",
      names: "northwest-territories-names.json?v=20261105cmt",
      index: R2_BASE + "contours/northwest-territories-index.json?v=20261105cmt",
      label: "Northwest Territories"
    }
  };
  var US_STATES = ["wa", "or", "ca", "nv", "id", "mt", "wy", "ut", "co", "az", "nm", "sd", "me", "nh", "vt", "ma", "ny", "pa", "nj", "md", "wv", "mn", "wi", "mi", "ct", "ri", "va", "oh", "il", "in", "ia", "nd", "mo", "nc", "al", "tn"];
  var US_STATE_NAMES = {
    wa: "Washington",
    or: "Oregon",
    ca: "California",
    nv: "Nevada",
    id: "Idaho",
    mt: "Montana",
    wy: "Wyoming",
    ut: "Utah",
    co: "Colorado",
    az: "Arizona",
    nm: "New Mexico",
    sd: "South Dakota",
    me: "Maine",
    nh: "New Hampshire",
    vt: "Vermont",
    ma: "Massachusetts",
    ny: "New York",
    pa: "Pennsylvania",
    nj: "New Jersey",
    md: "Maryland",
    wv: "West Virginia",
    mn: "Minnesota",
    wi: "Wisconsin",
    mi: "Michigan",
    ct: "Connecticut",
    ri: "Rhode Island",
    va: "Virginia",
    oh: "Ohio",
    il: "Illinois",
    in: "Indiana",
    ia: "Iowa",
    nd: "North Dakota",
    mo: "Missouri",
    nc: "North Carolina",
    al: "Alabama",
    tn: "Tennessee"
  };
  var US_FILE_VERSION = {

    ca: "20261213sat20",
    co: "20261127asmpad",
    id: "20261105g50",
    ma: "20261105g50",
    md: "20261105g50",
    me: "20261105g50",
    mi: "20261105g50",
    mt: "20261213msbw30",
    nh: "20261105g50",
    nj: "20261105g50",
    nm: "20261116t65",
    ny: "20261213gore40",
    or: "20261105g50",
    pa: "20261105g50",
    vt: "20261213smugrot25",
    wa: "20261118sp45",
    wi: "20261110wcp",
    wv: "20261105g50",
    wy: "20261105g50",
    mn: "20261209maps",
    az: "20261105g50",
    nv: "20261105g50",
    sd: "20261105g50",
    ut: "20261206br30",
    ct: "20261105g50",
    ri: "20261105g50",
    va: "20261105g50",
    oh: "20261105g50",
    il: "20261105g50",
    in: "20261105g50",
    ia: "20261105g50",
    nd: "20261105g50",
    mo: "20261105g50",
    nc: "20261105g50",
    al: "20261105g50",
    tn: "20261105g50"
  };
  US_STATES.forEach(function (id) {
    catalogs["us-" + id] = {
      file: "usa/" + id + ".json?v=" + (US_FILE_VERSION[id] || "20261105g50"),
      index: R2_BASE + "contours/usa-index.json?v=20261213smugrot25",
      label: US_STATE_NAMES[id]
    };
  });
  var EU_COUNTRIES = ["fr", "ch", "at", "it", "no", "se", "fi", "es", "ad", "rs", "ua", "sk", "bg", "de", "cz"];
  var EU_COUNTRY_NAMES = {
    fr: "France",
    ch: "Switzerland",
    at: "Austria",
    it: "Italy",
    no: "Norway",
    se: "Sweden",
    fi: "Finland",
    is: "Iceland",
    dk: "Denmark",
    es: "Spain",
    ad: "Andorra",
    de: "Germany",
    si: "Slovenia",
    sk: "Slovakia",
    cz: "Czechia",
    pl: "Poland",
    bg: "Bulgaria",
    ro: "Romania",
    gb: "United Kingdom",
    rs: "Serbia",
    ua: "Ukraine"
  };
  var EU_FILE_VERSION = {

    fr: "20261105g50",
    ch: "20261105g50",
    at: "20261105g50",
    it: "20261105g50",
    no: "20261105g50",
    se: "20261105g50",
    fi: "20261105g50",
    es: "20261105g50",
    ad: "20261105g50",
    rs: "20261105g50",
    ua: "20261105g50",
    sk: "20261105g50",
    bg: "20261105g50",
    de: "20261105g50",
    cz: "20261105g50"
  };
  EU_COUNTRIES.forEach(function (id) {
    catalogs["eu-" + id] = {
      file: "europe/" + id + ".json?v=" + (EU_FILE_VERSION[id] || "20261105g50"),
      index: R2_BASE + "contours/europe-index.json?v=20261105cmt",
      label: EU_COUNTRY_NAMES[id]
    };
  });
  var PLACE_PROVINCES = ["bc", "ab", "qc", "on", "sk", "mb", "nb", "nl", "ns", "pe", "yt", "nt", "us"];
  var CANADA_PROVINCES = ["bc", "ab", "qc", "on", "sk", "mb", "nb", "nl", "ns", "pe", "yt", "nt"];
  var canadaProvince = "ca";
  var canadaRegion = "all";
  var usaRegion = "all";
  var euRegion = "all";
  var catalogReady = {};
  var catalogPromise = {};
  var SQUARE = 1000;

  // Shared with ski-hills/layout_spec.py. On-screen frame is 8 mm on a
  // 10×10 in trim (8 mm / 254 mm = 3.1496%). No bleed and no trim lines.
  // Applied as CSS padding on .sh-print — artwork fills the 0..1000 viewBox;
  // redraws must not inset by this in coordinates. PLAN_ART_PAD and
  // FIT_ART_PAD are fit pads, not this margin, so trees still meet the frame edge.
  var SH_LAYOUT = {
    PRINT_MARGIN_MM: 8,
    PRINT_MARGIN_PCT: 3.1496,
    FRAME: 1000,
    PLAN_ART_PAD: 48,
    FIT_ART_PAD: 40
  };

  var BAND = 120;
  var DRAW = SQUARE - BAND;
  var view = "grid";
  var pendingFrom = null;
  var scrollHold = null;
  var mapField = null;
  var shBasemap = null;
  var boundaries = null;
  var boundariesPromise = null;
  var mapLibrePromise = null;
  var positronStyle = null;
  var pinsHeld = false;
  var pinToken = 0;
  var boundsByKey = {};
  var ringsByKey = {};
  var placeKey = "";
  var didFit = false;
  var lastPan = "";
  var mapAimed = "";
  var mapToken = 0;
  var mapZoomLock = 0;
  var mapZoomTarget = null;
  var mapFadeTimer = 0;
  var outlineWait = false;
  var mapResizeBound = false;
  var mapTip = null;

  function slugFromHash() {
    return decodeURIComponent((location.hash || "").replace(/^#/, "")).trim();
  }

  function countryNow() {
    if (province === "all") return "all";
    if (province === "us") return "us";
    if (province === "eu") return "eu";
    return "ca";
  }

  function rememberPlace() {
    if (province === "us") usaRegion = region;
    else if (province === "eu") euRegion = region;
    else if (province === "ca") canadaProvince = "ca";
    else if (province !== "all") {
      canadaProvince = province;
      canadaRegion = region;
    }
  }

  function canadaHill(hill) {
    var code = hill.province || "bc";
    return code !== "us" && code !== "eu";
  }

  function placeCatalogs() {
    if (province === "all") return Object.keys(catalogs);
    if (province === "ca") {
      return CANADA_PROVINCES.filter(function (id) { return catalogs[id]; });
    }
    if (province === "us") {
      if (region === "all") return US_STATES.map(function (id) { return "us-" + id; });
      return catalogs["us-" + region] ? ["us-" + region] : [];
    }
    if (province === "eu") {
      if (region === "all") return EU_COUNTRIES.map(function (id) { return "eu-" + id; });
      return catalogs["eu-" + region] ? ["eu-" + region] : [];
    }
    return catalogs[province] ? [province] : [];
  }

  function tagOverflow(row) {
    return Math.max(0, row.scrollWidth - row.clientWidth);
  }

  function paintTagFade(row) {
    if (!row) return;
    if (row.hidden) {
      row.classList.remove("sh-fade-left");
      row.classList.remove("sh-fade-right");
      return;
    }
    var max = tagOverflow(row);
    var left = row.scrollLeft;
    row.classList.toggle("sh-fade-left", left > 2);
    row.classList.toggle("sh-fade-right", max > 2 && left < max - 2);
  }

  function scrollPressedTag(row) {
    if (!row || row.hidden) return;
    var on = row.querySelector(".sh-on");
    if (!on) return;
    var rowRect = row.getBoundingClientRect();
    var btnRect = on.getBoundingClientRect();
    if (!(rowRect.width > 0) || !(btnRect.width > 0)) return;
    if (btnRect.left >= rowRect.left - 1 && btnRect.right <= rowRect.right + 1) return;
    var delta = (btnRect.left + btnRect.width / 2) - (rowRect.left + rowRect.width / 2);
    var left = row.scrollLeft + delta;
    if (left < 0) left = 0;
    var max = tagOverflow(row);
    if (left > max) left = max;
    if (Math.abs(left - row.scrollLeft) < 2) return;
    row.scrollLeft = left;
  }

  var tagScrollTimer = 0;

  function syncTagScrollers() {
    if (!tags) return;
    Array.prototype.forEach.call(tags.querySelectorAll(".sh-scroll"), function (row) {
      scrollPressedTag(row);
      paintTagFade(row);
    });
  }

  function scheduleTagScroll() {
    syncTagScrollers();
    if (tagScrollTimer) window.clearTimeout(tagScrollTimer);
    tagScrollTimer = window.setTimeout(syncTagScrollers, 340);
  }

  function bindTagScrollers() {
    if (!tags || tags._shScroll) return;
    tags._shScroll = true;
    Array.prototype.forEach.call(tags.querySelectorAll(".sh-scroll"), function (row) {
      row.addEventListener("scroll", function () { paintTagFade(row); }, { passive: true });
    });
    window.addEventListener("resize", function () {
      Array.prototype.forEach.call(tags.querySelectorAll(".sh-scroll"), paintTagFade);
    });
  }

  // France, Austria, Switzerland, and Italy are one file per hill.
  // A selected country still filters the list; each visible card fetches its own file.
  var SPLIT_EU = { fr: true, at: true, ch: true, it: true };

  // One province or one state. All, Canada, USA-wide, and Europe-wide stay
  // on the index until a card actually needs its drawing.
  function selectedCatalogs() {
    if (province === "all" || province === "ca") return [];
    if (province === "us") {
      if (region === "all") return [];
      return catalogs["us-" + region] ? ["us-" + region] : [];
    }
    if (province === "eu") {
      if (region === "all" || SPLIT_EU[region]) return [];
      return catalogs["eu-" + region] ? ["eu-" + region] : [];
    }
    return catalogs[province] ? [province] : [];
  }

  function loadPlace(done) {
    var need = selectedCatalogs().filter(function (code) { return !catalogReady[code]; });
    if (!need.length) {
      if (done) done();
      return;
    }
    if (count && !/\d/.test(count.textContent || "")) {
      count.textContent = need.length === 1 ? ("Loading " + catalogs[need[0]].label + "…") : "Loading…";
    }
    ensureCatalogs(need).then(function () {
      if (done) done();
    });
  }

  function setPressed() {
    if (!tags) return;
    var country = countryNow();
    tags.setAttribute("data-country", country);
    Array.prototype.forEach.call(tags.querySelectorAll("[data-sh-country]"), function (btn) {
      var on = btn.getAttribute("data-sh-country") === country;
      btn.classList.toggle("sh-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    Array.prototype.forEach.call(tags.querySelectorAll("[data-sh-province]"), function (btn) {
      if (btn.hasAttribute("data-sh-country")) return;
      var on = btn.getAttribute("data-sh-province") === province;
      btn.classList.toggle("sh-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var displaced = {};
    var switching = province !== "all";
    if (switching && window.Shared && Shared.syncSubtags) {
      Array.prototype.forEach.call(tags.querySelectorAll("[data-sh-for]"), function (group) {
        var id = group.getAttribute("data-sh-for");
        if (id === province || group.hidden) return;
        var parent = tags.querySelector('[data-sh-province="' + id + '"]');
        Shared.syncSubtags(group, parent, false, "push");
        displaced[id] = true;
      });
    }
    Array.prototype.forEach.call(tags.querySelectorAll("[data-sh-for]"), function (group) {
      var id = group.getAttribute("data-sh-for");
      var mine = id === province;
      var parent = tags.querySelector('[data-sh-province="' + id + '"]');
      if (!displaced[id]) {
        if (window.Shared && Shared.syncSubtags) Shared.syncSubtags(group, parent, mine);
        else group.hidden = !mine;
      }
      Array.prototype.forEach.call(group.querySelectorAll("[data-sh-region]"), function (btn) {
        var on = mine && btn.getAttribute("data-sh-region") === region;
        btn.classList.toggle("sh-on", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
    });
    Array.prototype.forEach.call(tags.querySelectorAll("[data-sh-type]"), function (btn) {
      var on = btn.getAttribute("data-sh-type") === kind;
      btn.classList.toggle("sh-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var pop = document.getElementById("sh-popular-btn");
    if (pop) {
      pop.classList.toggle("sh-on", popular);
      pop.setAttribute("aria-pressed", popular ? "true" : "false");
    }
    bindTagScrollers();
    scheduleTagScroll();
  }

  function fold(text) {
    return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function searchHay(hill) {
    var parts = [hill.name || ""];
    if (hill.province === "eu") {
      if (hill.admin) parts.push(hill.admin);
      if (hill.region && EU_COUNTRY_NAMES[hill.region]) parts.push(EU_COUNTRY_NAMES[hill.region]);
    } else if (hill.province === "us") {
      if (hill.range) parts.push(hill.range);
      parts.push("USA");
      parts.push("United States");
    }
    return fold(parts.join("\n"));
  }

  function matches(hill) {
    if (!query) {
      if (province === "ca") {
        if (!canadaHill(hill)) return false;
      } else if (province !== "all" && (hill.province || "bc") !== province) return false;
      if (province !== "all" && province !== "ca" && region !== "all" && hill.region !== region) return false;
    }
    if (kind !== "all" && hill.type !== kind) return false;
    if (query && searchHay(hill).indexOf(query) === -1) return false;
    return true;
  }

  function runTotal(hill) {
    if (hill.runs && hill.runs.length) return hill.runs.length;
    return hill._runCount || 0;
  }

  function liftTotal(hill) {
    if (hill.lifts && hill.lifts.length) return hill.lifts.length;
    var n = Number(hill.lift_count);
    if (!isFinite(n)) n = Number(hill._liftCount);
    return isFinite(n) ? n : 0;
  }

  function kmTotal(hill) {
    var km = Number(hill.total_km);
    if (!isFinite(km)) km = Number(hill.km);
    return isFinite(km) ? km : 0;
  }

  // Run count plus three times the lift count. Kilometres, then name,
  // break the ties. Captions still count runs on their own.
  function popularMetric(hill) {
    return runTotal(hill) + liftTotal(hill) * 3;
  }

  // Most popular will be driven by actual sales per item once sales
  // tracking is wired up. Until then this priority list leads the catalog.
  var TARGET_20_POPULAR_ORDER = [
    "whistler-blackcomb",
    "lake-louise-ski-area",
    "big-white-ski-resort",
    "banff-sunshine-village",
    "sun-peaks-resort",
    "revelstoke-mountain-resort",
    "fernie-alpine-resort",
    "silver-star-mountain-resort",
    "kicking-horse-resort",
    "red-mountain-resort",
    "panorama-mountain-resort",
    "cypress-mountain",
    "grouse-mountain",
    "whitewater-ski-resort",
    "marmot-basin",
    "kimberley-alpine-resort",
    "mt-norquay",
    "nakiska",
    "apex-mountain-resort",
    "mount-washington-alpine-resort",
    "castle-mountain-resort"
  ];
  var TARGET_20_RANK = {};
  TARGET_20_POPULAR_ORDER.forEach(function (slug, i) { TARGET_20_RANK[slug] = i; });

  function visibleHills() {
    var list = hills.filter(matches);
    if (!popular) return list;
    return list.slice().sort(function (a, b) {
      var ar = TARGET_20_RANK[a.slug];
      var br = TARGET_20_RANK[b.slug];
      var aSet = ar != null;
      var bSet = br != null;
      if (aSet || bSet) {
        if (!aSet) return 1;
        if (!bSet) return -1;
        return ar - br;
      }
      var score = popularMetric(b) - popularMetric(a);
      if (score) return score;
      var km = kmTotal(b) - kmTotal(a);
      if (km) return km;
      var name = (a.name || "").localeCompare(b.name || "");
      if (name) return name;
      return a._ord - b._ord;
    });
  }

  function isShown(hill) {
    if (!shownIds) return matches(hill);
    return !!shownIds[hill.id];
  }

  function inPlace(hill) {
    if (province === "all") return true;
    if (province === "ca") return canadaHill(hill);
    if ((hill.province || "bc") !== province) return false;
    if (region !== "all" && hill.region !== region) return false;
    return true;
  }

  // Kind, search, and Most popular still choose which dots are on the map.
  // Province and region only dim the ones outside the selected place.
  function onMap(hill) {
    if (typeof hill.lat !== "number" || typeof hill.lon !== "number") return false;
    if (kind !== "all" && hill.type !== kind) return false;
    if (query && searchHay(hill).indexOf(query) === -1) return false;
    if (popular) return isShown(hill);
    return true;
  }

  function dotFade(hill) {
    return inPlace(hill) ? "1" : "0.2";
  }

  function apply(scroll) {
    var slug = slugFromHash();
    var list = visibleHills();
    var on = {};
    shownIds = on;
    list.forEach(function (hill) { on[hill.id] = true; });
    var shown = 0;
    var total = 0;
    hills.forEach(function (hill) {
      var card = hill.el;
      if (!card) return;
      var inProv = province === "all" || (province === "ca" ? canadaHill(hill) : (hill.province || "bc") === province);
      var show = !!on[hill.id];
      card.hidden = !show;
      var marked = show && hill.slug === slug;
      card.classList.toggle("sh-on", marked);
      if (inProv) total += 1;
      if (show) shown += 1;
      if (marked && scroll && !card.hidden && view !== "map") card.scrollIntoView({ block: "center" });
    });
    if (popular) {
      list.forEach(function (hill) { if (hill.el) grid.appendChild(hill.el); });
    } else {
      hills.slice().sort(function (a, b) { return a._ord - b._ord; }).forEach(function (hill) {
        if (hill.el) grid.appendChild(hill.el);
      });
    }
    if (count) count.textContent = (query && !shown) ? "No hills match" : (shown + " of " + total);
    if (view === "map") syncMap();
  }

  function runClass(d) {
    if (d === "novice" || d === "easy") return "sh-run sh-easy";
    if (d === "intermediate") return "sh-run sh-intermediate";
    if (d === "advanced" || d === "expert" || d === "freeride" || d === "extreme") return "sh-run sh-advanced";
    return "sh-run sh-unrated";
  }

  function runRank(d) {
    if (d === "novice" || d === "easy") return 1;
    if (d === "intermediate") return 2;
    if (d === "advanced" || d === "expert" || d === "freeride" || d === "extreme") return 3;
    return 0;
  }

  function drawingSvg(hill) {
    var runs = (hill.runs || []).slice().sort(function (a, b) {
      return runRank(a && a.d) - runRank(b && b.d);
    }).map(function (run) {
      var pts = run && run.p ? run.p : run;
      if (!pts) return "";
      return '<polyline class="' + runClass(run && run.d) + (run && run.b ? " sh-bowl" : "") + '" points="' + pts + '"></polyline>';
    }).join("");
    var bowlLifts = hill.bowlLifts || [];
    var lifts = (hill.lifts || []).map(function (pts, i) {
      return '<polyline class="sh-lift' + (bowlLifts.indexOf(i) >= 0 ? " sh-bowl" : "") + '" points="' + pts + '"></polyline>';
    }).join("");
    var holder = document.createElement("div");
    holder.innerHTML = '<svg class="sh-print" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + runs + lifts + "</svg>";
    return holder.querySelector("svg");
  }

  function shell(hill) {
    var card = document.createElement("a");
    card.className = "sh-hill";
    card.id = hill.slug;
    card.href = "#" + hill.slug;
    card.setAttribute("data-sh-id", hill.id);
    card.setAttribute("data-sh-region", hill.region || "");
    card.setAttribute("aria-label", hill.name || "Unnamed hill");
    var art = document.createElement("span");
    art.className = "sh-hill-art";
    var holder = document.createElementNS(NS, "svg");
    holder.setAttribute("class", "sh-print");
    holder.setAttribute("viewBox", "0 0 1000 1000");
    holder.setAttribute("preserveAspectRatio", "xMidYMid slice");
    holder.setAttribute("aria-hidden", "true");
    art.appendChild(holder);
    var name = document.createElement("span");
    name.className = "sh-hill-name";
    name.textContent = hill.name || "Unnamed hill";
    art.appendChild(name);
    card.appendChild(art);
    var caption = document.createElement("span");
    caption.className = "sh-hill-caption";
    caption.textContent = hill.name || "Unnamed hill";
    card.appendChild(caption);
    card._hill = hill;
    card.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "touch") return;
      // Row of cards. The name is the caption under the card.
      if (view === "grid") return;
      card.classList.add("sh-name-on");
    });
    card.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "touch") return;
      card.classList.remove("sh-name-on");
    });
    hill.el = card;
    card.hidden = !matches(hill);
    grid.appendChild(card);
    if (watch) watch.observe(card);
  }

  function catalogCode(hill) {
    if (hill.catalog) return hill.catalog;
    if ((hill.province || "bc") === "us") return "us-" + (hill.region || "");
    if ((hill.province || "bc") === "eu") return "eu-" + (hill.region || "");
    return hill.province || "bc";
  }

  function splitEurope(hill) {
    return !!(hill && hill.province === "eu" && SPLIT_EU[hill.region]);
  }

  function ensureHillFile(hill) {
    if (hill._geom) return Promise.resolve();
    if (hill._filePromise) return hill._filePromise;
    var spec = catalogs[catalogCode(hill)];
    hill._filePromise = Promise.all([

      fetch("europe/" + hill.region + "/" + hill.slug + ".json?v=20261105cmt").then(function (res) {
        if (!res.ok) throw new Error(hill.slug);
        return res.json();
      }),
      ensureIndex(spec && spec.index)
    ]).then(function (pair) {
      var data = pair[0];
      if (!data || !data.runs) throw new Error(hill.slug);
      adopt({ hills: [data] }, {}, (pair[1] && pair[1].hills) || {});
      if (!hill._geom) throw new Error(hill.slug);
    }).catch(function (err) {
      hill._filePromise = null;
      throw err;
    });
    return hill._filePromise;
  }

  function bowlForcedOn(hill) {
    return !!(hill && (hill.slug === "arapahoe-basin" || hill.slug === "stevens-pass"));
  }

  function ensureDrawn(hill) {
    if (!hill || hill._drawn) return Promise.resolve(hill);
    if (hill._drawPromise) return hill._drawPromise;
    var ready = splitEurope(hill) ? ensureHillFile(hill) : ensureCatalog(catalogCode(hill));
    hill._drawPromise = ready.then(function () {
      if (!hill._geom || !hill.el || hill._drawn) return hill;
      var svg = drawingSvg(hill);
      if (bowlForcedOn(hill)) hill._bowlOn = true;
      else if (hill._bowlOn == null) hill._bowlOn = false;
      if (hill._bowlOn) svg.classList.add("sh-bowl-on");
      var holder = hill.el.querySelector("svg");
      if (holder && holder.parentNode) holder.parentNode.replaceChild(svg, holder);
      else {
        var art = hill.el.querySelector(".sh-hill-art");
        if (art) art.insertBefore(svg, art.firstChild);
        else hill.el.insertBefore(svg, hill.el.firstChild);
      }
      hill.el._shift = fitArt(svg, SQUARE, hill._bounds, hill);
      ensurePlanFrame(svg, hill.el._shift);
      writeMapCredit(svg, hill, SQUARE);
      hill._drawn = true;
      loadContour(hill.el);
      requestAnimationFrame(syncStroke);
      return hill;
    }).catch(function () {
      hill._drawPromise = null;
    });
    return hill._drawPromise;
  }

  function boundsOf(svg) {
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;
    Array.prototype.forEach.call(svg.querySelectorAll("polyline.sh-run, polyline.sh-lift"), function (node) {
      (node.getAttribute("points") || "").trim().split(/\s+/).forEach(function (pair) {
        if (!pair) return;
        var xy = pair.split(",");
        var x = parseFloat(xy[0]);
        var y = parseFloat(xy[1]);
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      });
    });
    if (minX === Infinity) return null;
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
  }

  function mapPoints(points, shift) {
    var s = shift.s == null ? 1 : shift.s;
    var dx = shift.dx || 0;
    var dy = shift.dy || 0;
    return (points || "").trim().split(/\s+/).map(function (pair) {
      var xy = pair.split(",");
      return (parseFloat(xy[0]) * s + dx).toFixed(1) + "," + (parseFloat(xy[1]) * s + dy).toFixed(1);
    }).join(" ");
  }

  function fitArt(svg, limitY, box, hill) {
    if (!box) box = boundsOf(svg);
    var pad = SH_LAYOUT.FIT_ART_PAD;
    var limit = limitY == null ? DRAW : limitY;
    // Big Sky only. Centre the stored plan above the banner. Do not enlarge
    // it past that scale, and do not let it cross into the caption band.
    // Other hills keep the fit they already have.
    var holdScale = hill && hill.slug === "big-sky-resort";
    if (holdScale && limit > DRAW) limit = DRAW;
    if (!box) return { s: 1, dx: 0, dy: 0, clip: limit };
    var bw = Math.max(box.maxX - box.minX, 1);
    var bh = Math.max(box.maxY - box.minY, 1);
    var s = Math.min((SQUARE - pad * 2) / bw, (limit - pad * 2) / bh);
    if (holdScale && s > 1) s = 1;
    var dx = SQUARE / 2 - ((box.minX + box.maxX) / 2) * s;
    var dy = pad + (limit - pad * 2) / 2 - ((box.minY + box.maxY) / 2) * s;
    var shift = { s: s, dx: dx, dy: dy, clip: limit };
    Array.prototype.forEach.call(svg.querySelectorAll("polyline.sh-run, polyline.sh-lift"), function (node) {
      node.setAttribute("points", mapPoints(node.getAttribute("points"), shift));
    });
    return shift;
  }

  var clipSerial = 0;

  // Plan art (runs, lifts, contours, trees) is clipped to the plan frame
  // so a cropped plan cannot draw over the banner. Grid cards use the
  // full square (no banner). The lightbox and print mock use DRAW, the
  // top of the banner. Caption, credit and bird's-eye art stay outside
  // this group. Same clip every cropped plan uses, including Wolf Creek.
  function planClipHeight(shift) {
    return !shift || shift.clip == null ? SQUARE : shift.clip;
  }

  function ensurePlanFrame(svg, shift) {
    if (!svg) return null;
    var defs = svg.querySelector("defs");
    if (!defs) {
      defs = document.createElementNS(NS, "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    var clip = svg.querySelector("clipPath.sh-frame");
    var id;
    if (!clip) {
      id = "sh-frame-" + (++clipSerial);
      clip = document.createElementNS(NS, "clipPath");
      clip.setAttribute("id", id);
      clip.setAttribute("class", "sh-frame");
      clip.appendChild(document.createElementNS(NS, "rect"));
      defs.appendChild(clip);
    } else {
      id = clip.getAttribute("id");
      if (clip.parentNode !== defs) defs.appendChild(clip);
    }
    var rect = clip.querySelector("rect");
    var frame = planClipHeight(shift);
    rect.setAttribute("x", "0");
    rect.setAttribute("y", "0");
    rect.setAttribute("width", String(SQUARE));
    rect.setAttribute("height", String(frame));
    var g = svg.querySelector("g.sh-plan-art");
    if (!g) {
      g = document.createElementNS(NS, "g");
      g.setAttribute("class", "sh-plan-art");
      svg.insertBefore(g, defs.nextSibling);
    }
    g.setAttribute("clip-path", "url(#" + id + ")");
    Array.prototype.forEach.call(Array.prototype.slice.call(svg.childNodes), function (node) {
      if (node === g || node === defs || !node.getAttribute) return;
      var cls = node.getAttribute("class") || "";
      if (/\bsh-run\b/.test(cls) || /\bsh-lift\b/.test(cls) ||
          /\bsh-contours\b/.test(cls) || /\bsh-plan-tree-wash\b/.test(cls) ||
          /\bsh-plan-tree-fade\b/.test(cls)) {
        g.appendChild(node);
      }
    });
    return g;
  }

  function stackWanted(hill) {
    return !!(hill && hill.stacked && hill._stackOn);
  }

  // A second bird's-eye facing. Front is first and is the default.
  // Another hill gets the same toggle once its slug is listed here and
  // frontal/{slug}-front.svg and frontal/{slug}-back.svg exist.
  var SIDE_VIEWS = {
    "mount-washington-alpine-resort": ["front", "back"],
    "lake-louise-ski-area": ["front", "back"],
    "mt-spokane": ["front", "back"],
    "bear-valley": ["front", "back"]
  };

  function sideViews(hill) {
    var list = hill && SIDE_VIEWS[hill.slug];
    return list && list.length > 1 ? list : null;
  }

  function sideName(hill) {
    var list = sideViews(hill);
    if (!list) return "";
    var side = hill._side || list[0];
    return list.indexOf(side) < 0 ? list[0] : side;
  }


  var ASSET_V = "20261116bvc";
  // Bird's-eye contour sheets only. Plan contours, washes and every other
  // asset stay on FRONTAL_V or ASSET_V. This follows the clipped sheets
  // uploaded from main 3939c67.
  var FRONTAL_SHEET_V = "20261214clip";
  // Mt. Bachelor frontal only. Upper-left contours were restored.
  var FRONTAL_V = {
    "mt-bachelor": "20261110bach",
    "big-white-ski-resort": "20261116bw",
    "apex-mountain-resort": "20261116be",
    "sundance-resort": "20261116sky",
    "mt-baldy": "20261116fh",
    "courmayeur": "20261116fh",
    "skigebiet-diedamskopf": "20261116fh",
    "arapahoe-basin": "20261123ab10z",
    "silver-mountain-resort": "20261116fh",
    "vail": "20261122rst6",
    "sun-peaks-resort": "20261123sp25",
    "silverton-mountain": "20261116b1",
    "taos-ski-valley": "20261116t65",
    "snowbasin-resort": "20261116sky",
    "wolf-creek-ski-area": "20261116b1",
    "alpental": "20261116alp",
    "pajarito-mountain": "20261116b1",
    "sipapu-ski-and-summer-resort": "20261116b1",
    "mount-rose-ski-tahoe": "20261116b1",
    "red-lodge-mountain": "20261116rlz",
    "mountain-high": "20261116b1",
    "ski-apache": "20261116apa",
    "snow-valley-mountain-resort": "20261116b1",
    "mount-cain-alpine-park": "20261116b1",
    "sasquatch-mountain-resort": "20261116sq",
    "sierra-at-tahoe-ski-resort": "20261213sat20",
    "nipika": "20261116sky",
    "snowbird": "20261130sbz",
    "stevens-pass": "20261206spt10",
    "mad-river-glen": "20261116b1",
    "brighton-resort": "20261206brtilt",
    "park-city-mountain-resort": "20261123pc15r",
    "breckenridge": "20261116brk",
    "lake-louise-ski-area": "20261116ll30",
    "mammoth-mountain": "20261116pct",
    "steamboat-ski-resort": "20261122rst6",
    "palisades-tahoe-olympic-valley": "20261116pal",
    "killington-resort": "20261123kp10",
    "keystone": "20261116ky12",
    "beaver-creek": "20261116bvz",
    "banff-sunshine-village": "20261124lift",
    "big-sky-resort": "20261122rst6",
    "winter-park-resort": "20261123wpz10",
    "deer-valley-resort": "20261120dvrc",
    "jackson-hole-mountain-resort": "20261116jh",
    "copper-mountain": "20261123cu45",
    "heavenly-mountain-resort": "20261116hvy",
    "aspen-snowmass": "20261116asp",
    "telluride-ski-area": "20261116tel",
    "loveland-basin-ski-area": "20261126lv10",
    "stowe-mountain-resort": "20261116sto",
    "revelstoke-mountain-resort": "20261122rvs",
    "fernie-alpine-resort": "20261116fer",
    "sugarloaf": "20261116sgl",
    "aspen-mountain": "20261127asmpad",
    "okemo-mountain": "20261118okp",
    "marmot-basin": "20261118mb45",
    "whitefish-mountain-resort": "20261209maps",
    "timberline-lodge-ski-area": "20261118tbl",
    "powder-mountain-ski-resort": "20261209maps",
    "whitewater-ski-resort": "20261118wwrc",
    "purgatory-resort": "20261118pg180",
    "bridger-bowl": "20261118bbr",
    "grouse-mountain": "20261120gro",
    "mount-washington-alpine-resort": "20261120mw10",
    "alta-ski-area": "20261122rst6",
    "cypress-mountain": "20261123cyz89",
    "mont-tremblant-resort-station-mont-tremblant": "20261206mtpl35",
    "silver-star-mountain-resort": "20261124ss",
    "northstar-at-tahoe-resort": "20261126nsz10",
    "bromont-montagne-d-experience": "20261127broz12",
    "aspen-highlands": "20261127ahl10cw",
    "loon-mountain-resort": "20261206lntg",
    "hunter-mountain": "20261206hunterbe",
    "lutsen-mountains": "20261213lutilt10",
    "sugarbush-resort": "20261209sbt",
    "mount-snow": "20261209maps",
    "big-bear-ski-resort": "20261209bbpa",
    "gore-mountain": "20261213gore40",
    "boyne-mountain": "20261213bmwash",
    "le-massif": "20261213lm",
    "attitash-mountain-resort": "20261213atx",
    "lost-trail": "20261213ltse",
    "bear-valley": "20261213bvr",
    "crystal-mountain-washington": "20261213cmwtop2",
    "solitude-mountain-resort": "20261213solr",
    "montana-snowbowl": "20261213msbrot30",
    "mission-ridge-2": "20261213mr2seam",
    "mont-sainte-anne": "20261213msaplanfix",
    "smugglers-notch-resort": "20261214smugsouth",
    "jay-peak-resort": "20261213jayplanfix"
  };

  // Gore Mountain's plan sheet (job 20261213gore40) was turned 40 degrees clockwise.
  // Its contour and tree-wash files sit under new R2 keys, so the older objects
  // stay as they were and the switch happens with this file.
  // Crystal Mountain, Washington (job 20261213cmw): plan tree wash and bird's-eye
  // sheet sit under new keys for the same reason. The bird's-eye wash was
  // extended above the old canvas edge (job 20261213cmwtop). A one-pixel
  // gap at paper y=-19.2 to -19.0 is filled (job 20261213cmwtop2). The plan key stays.
  // Montana Snowbowl's plan sheet (job 20261213msbw30) was turned 30 degrees clockwise.
  // Contours sit under that job's key. The published tree wash was moved with the
  // same turn (job 20261213msbw30b) and sits under its own key.
  // The bird's-eye sheet (job 20261213msbrot30) is turned 30 degrees clockwise
  // from the published heading and sits under that key. The plan sheet is
  // unchanged. The bird's-eye tree wash (job 20261213msbrot30b) is sampled at
  // facing 9.2775, the same camera as the sheet, so the trees move with the
  // terrain. Band opacities stay 0.06/0.09/0.11/0.12 and the fill stays #336641.
  // Boyne Mountain's plan (job 20261213bmfl) adds intermediate contours in the
  // wide gaps, including the flat base that left a blank strip on the 16x16
  // print. The tree wash stays on the published key (job 20261213bmwash), so
  // the existing sheet is not copied or rebaked.
  // Smugglers' Notch plan and bird's-eye (job 20261213smugrot25) are each turned
  // 25 degrees clockwise. The bird's-eye sheet and its wash share one key.
  // Job 20261214smugsouth extends the plan contour window 25 units past the
  // south edge, about 0.33 in on the 16×16 print, so the lines continue
  // through the blank band above the caption. Vertices inside the previous
  // window are unchanged. The plan wash stays on the turned sheet. The tree
  // paths are not rebuilt. Band opacities stay as published and the fill
  // stays #336641.
  var CONTOUR_KEY = {
    "gore-mountain": "gore-mountain-20261213gore40",
    "crystal-mountain-washington": "crystal-mountain-washington-20261213cmw",
    "montana-snowbowl": "montana-snowbowl-20261213msbw30",
    "boyne-mountain": "boyne-mountain-20261213bmfl",
    "smugglers-notch-resort": "smugglers-notch-resort-20261214smugsouth"
  };

  // Mont-Sainte-Anne's bird's-eye sheet (job 20261213msatilt) was tilted 10
  // degrees steeper. Job 20261213msaseam extends that same tree wash past the
  // clipped top so the 16x16 frame is covered. The sheet is unchanged and
  // sits under the new key with the wash, so the older objects stay as they
  // were. Band opacities stay 0.06/0.09/0.11/0.12 and the fill stays #336641.
  // Smugglers' Notch bird's-eye (job 20261213snr) clips contours at the peak
  // crests. Job 20261213smugrot25 turns that clipped sheet 25 degrees
  // clockwise. The sheet and the tree wash sit under the new key, so the
  // older objects stay as they were. The 12 m crest clip stays.
  // Lutsen Mountains' bird's-eye (job 20261213lutilt10) is tilted 10 degrees
  // higher (elevation 15 to 25, pitch 75 to 65). Facing stays 294.1 and
  // frame_scale stays 1.0. The sheet and its tree wash were regenerated
  // with that camera and sit under the new key, so the older objects stay
  // as they were. The plan sheet is unchanged. Band opacities stay
  // 0.03/0.05/0.08/0.11 and the fill stays #336641.
  var FRONTAL_KEY = {
    "crystal-mountain-washington": "crystal-mountain-washington-20261213cmwtop2",
    "mont-sainte-anne": "mont-sainte-anne-20261213msaseam",
    "montana-snowbowl": "montana-snowbowl-20261213msbrot30",
    "smugglers-notch-resort": "smugglers-notch-resort-20261213smugrot25",
    "lutsen-mountains": "lutsen-mountains-20261213lutilt10"
  };

  function contourKey(id) {
    return CONTOUR_KEY[id] || id;
  }

  function washKey(id) {
    if (id === "boyne-mountain") return "boyne-mountain";
    if (id === "montana-snowbowl") return "montana-snowbowl-20261213msbseam2";
    // Mont-Sainte-Anne's plan wash (job 20261213msaplanfix) is sampled in the
    // baked plan frame. Coverage still reaches the 16x16 frame edges. The
    // contour file and the bird's-eye sheet stay on their earlier keys.
    if (id === "mont-sainte-anne") return "mont-sainte-anne-20261213msaplanfix";
    // Jay Peak's plan wash (job 20261213jayplanfix) is sampled in the baked
    // plan frame. The contour file and the bird's-eye sheet stay on their
    // earlier keys. Band opacities stay 0.05/0.07/0.09/0.12 and the fill
    // stays #336641.
    if (id === "jay-peak-resort") return "jay-peak-resort-20261213jayplanfix";
    // Snowbird's plan wash (job 20261214sbtree) is sampled in the baked
    // plan frame. The contour file and the bird's-eye sheet stay on their
    // earlier keys. Band opacities stay 0.03/0.05/0.08/0.11 and the fill
    // stays #336641.
    if (id === "snowbird") return "snowbird-20261214sbtree";
    // Smugglers' Notch plan contours (job 20261214smugsouth) extend past the
    // south edge. The plan wash stays on the turned sheet.
    if (id === "smugglers-notch-resort") return "smugglers-notch-resort-20261213smugrot25";
    return contourKey(id);
  }

  function assetV(slug) {
    return (slug && FRONTAL_V[slug]) || ASSET_V;
  }

  function frontalUrl(hill) {
    var side = stackWanted(hill) ? sideName(hill) : "";
    var file = side ? hill.slug + "-" + side : ((FRONTAL_KEY && FRONTAL_KEY[hill.slug]) || hill.slug);
    return R2_BASE + "frontal/" + file + ".svg?v=" + FRONTAL_SHEET_V;
  }

  function frontalArt(hill) {
    var url = frontalUrl(hill);
    return (hill._frontalCache && hill._frontalCache[url]) || "";
  }

  function compactPath(d) {
    return typeof d === "string" && d.charAt(0) === "M" && d.indexOf(".") < 0;
  }

  function planShift(shift) {
    var s = !shift || shift.s == null ? 1 : shift.s;
    var dx = (shift && shift.dx) || 0;
    var dy = (shift && shift.dy) || 0;
    return "translate(" + dx + " " + dy + ") scale(" + s + ") scale(.1)";
  }

  // Lowest density to densest. Applied when the bands are painted so the
  // steps stay these values wherever the contour JSON was served from.
  // tree-opacity:start
  var TREE_STEP = {
    1: ["0.08"],
    2: ["0.05", "0.08"],
    3: ["0.03", "0.07", "0.11"],
    4: ["0.03", "0.05", "0.08", "0.11"]
  };
  var TREE_STEP_MULTIPLIER = {
    "big-white-ski-resort": 1.2,
    "heavenly-mountain-resort": 1.2,
    "silver-star-mountain-resort": 1.15
  };
  var TREE_STEP_BE_MULTIPLIER = {
    "cypress-mountain": 0.8,
    "mont-tremblant-resort-station-mont-tremblant": 0.9
  };
  // tree-opacity:end


  function formatTreeOpacity(value) {
    var n = Math.round(Number(value) * 1000) / 1000;
    var t = String(n);
    if (t.indexOf(".") < 0) t += ".0";
    if (t.split(".")[1].length < 2) t = n.toFixed(2);
    return t;
  }

  function treeSlugFromContext(svg, hill) {
    if (hill && hill.slug) return hill.slug;
    if (svg && svg.closest) {
      var card = svg.closest(".sh-hill");
      if (card && card.id) return card.id;
    }
    var lb = document.getElementById("sh-lb");
    if (lb && lb._card && (!svg || lb._svg === svg)) return lb._card.id;
    return "";
  }

  function treeStepOpacity(count, index, fallback, slug, view) {
    var row = TREE_STEP[count];
    var value = row && row[index] != null ? row[index] : fallback;
    var m = (slug && TREE_STEP_MULTIPLIER && TREE_STEP_MULTIPLIER[slug]) || 1;
    if (view === "be" && slug && TREE_STEP_BE_MULTIPLIER && TREE_STEP_BE_MULTIPLIER[slug]) {
      m *= TREE_STEP_BE_MULTIPLIER[slug];
    }
    if (m !== 1 && value != null && value !== "") {
      var n = parseFloat(value);
      if (!isNaN(n)) return formatTreeOpacity(n * m);
    }
    return value;
  }

  function applyFrontalTreeMultiplier(root, slug) {
    var hasAll = TREE_STEP_MULTIPLIER && TREE_STEP_MULTIPLIER[slug] != null;
    var hasBe = TREE_STEP_BE_MULTIPLIER && TREE_STEP_BE_MULTIPLIER[slug] != null;
    if (!root || !slug || (!hasAll && !hasBe)) return;
    var bands = root.querySelectorAll ? root.querySelectorAll(".sh-frontal-tree-band") : [];
    var count = bands.length;
    for (var i = 0; i < count; i++) {
      var wash = bands[i].querySelector(".sh-frontal-tree-wash") || bands[i].querySelector("path");
      if (!wash) continue;
      var fallback = wash.getAttribute("fill-opacity");
      wash.style.fillOpacity = treeStepOpacity(count, i, fallback, slug, "be");
    }
  }

  function appendTreeWash(parent, shift, treeWash, treeBands) {
    var slug = treeSlugFromContext(parent && parent.ownerSVGElement, null);
    var bands = treeBands && treeBands.length ? treeBands : null;
    var flat = !bands && typeof treeWash === "string" && treeWash.charAt(0) === "M";
    if (!bands && !flat) return;
    var wash = document.createElementNS(NS, "g");
    wash.setAttribute("class", "sh-plan-tree-wash");
    var scaleTo = shift.s == null ? 1 : shift.s;
    var dx = shift.dx || 0;
    var dy = shift.dy || 0;
    var base = "translate(" + dx + " " + dy + ") scale(" + scaleTo + ")";
    var list = bands || [{ d: treeWash, opacity: 0.12 }];
    list.forEach(function (band, index) {
      if (!band || !band.d) return;
      var path = document.createElementNS(NS, "path");
      path.setAttribute("d", band.d);
      path.setAttribute("transform", compactPath(band.d) ? base + " scale(.1)" : base);
      path.setAttribute("fill", "#336641");
      var opacity = bands ? treeStepOpacity(list.length, index, String(band.opacity), slug) : "0.12";
      path.setAttribute("fill-opacity", opacity);
      // Stylesheet fill-opacity overrides the attribute. Inline style is what
      // makes this hill's factor show on the plan, as it does on the bird's-eye.
      if (bands && slug === "silver-star-mountain-resort") path.style.fillOpacity = opacity;
      path.setAttribute("fill-rule", "evenodd");
      path.setAttribute("stroke", "none");
      if (bands) {
        var holder = document.createElementNS(NS, "g");
        holder.setAttribute("class", "sh-plan-tree-band");
        holder.appendChild(path);
        wash.appendChild(holder);
      } else {
        wash.appendChild(path);
      }
    });
    parent.appendChild(wash);
  }

  function paintContours(svg, lines, shift, stack, treeWash, treeBands) {
    if (!svg) return;
    var old = svg.querySelector(".sh-contours");
    if (old) old.parentNode.removeChild(old);
    Array.prototype.forEach.call(svg.querySelectorAll(".sh-plan-tree-fade"), function (node) {
      if (node.parentNode) node.parentNode.removeChild(node);
    });
    var frameG = ensurePlanFrame(svg, shift);
    var g = document.createElementNS(NS, "g");
    g.setAttribute("class", "sh-contours");
    appendTreeWash(g, shift, treeWash, treeBands);
    var scale = 1;
    if (stack) {
      var laid = svg.getBoundingClientRect && svg.getBoundingClientRect().width;
      if (!(laid > 8) && svg.parentNode && svg.parentNode.getBoundingClientRect) laid = svg.parentNode.getBoundingClientRect().width;
      scale = (laid > 8 ? laid : SQUARE * 0.8) / SQUARE;
    }
    var stepX = 0.6 / scale;
    var stepY = 1.5 / scale;
    (lines || []).forEach(function (pts) {
      if (compactPath(pts)) {
        var placed = planShift(shift);
        if (stack) {
          var depthC;
          for (depthC = 4; depthC >= 1; depthC--) {
            var shadeC = document.createElementNS(NS, "path");
            shadeC.setAttribute("class", "sh-contour sh-contour-shade");
            shadeC.setAttribute("data-depth", String(depthC));
            shadeC.setAttribute("d", pts);
            shadeC.setAttribute("transform", "translate(" + (depthC * stepX).toFixed(2) + " " + (depthC * stepY).toFixed(2) + ") " + placed);
            g.appendChild(shadeC);
          }
        }
        var pathLine = document.createElementNS(NS, "path");
        pathLine.setAttribute("class", "sh-contour");
        pathLine.setAttribute("d", pts);
        pathLine.setAttribute("transform", placed);
        g.appendChild(pathLine);
        return;
      }
      var mapped = mapPoints(pts, shift);
      if (mapped.split(/\s+/).length < 2) return;
      if (stack) {
        var depth;
        for (depth = 4; depth >= 1; depth--) {
          var shade = document.createElementNS(NS, "polyline");
          shade.setAttribute("class", "sh-contour sh-contour-shade");
          shade.setAttribute("data-depth", String(depth));
          shade.setAttribute("points", mapped);
          shade.setAttribute("transform", "translate(" + (depth * stepX).toFixed(2) + " " + (depth * stepY).toFixed(2) + ")");
          g.appendChild(shade);
        }
      }
      var line = document.createElementNS(NS, "polyline");
      line.setAttribute("class", "sh-contour");
      line.setAttribute("points", mapped);
      g.appendChild(line);
    });
    if (frameG) frameG.insertBefore(g, frameG.firstChild);
    else svg.insertBefore(g, svg.firstChild);
  }

  var contourIndex = {};

  function loadContour(card) {
    if (!card || card._contourState) return;
    if (card._hill && !card._hill._geom) return;
    var meta = contourIndex[card.id];
    if (!meta) {
      card._contourState = "none";
      return;
    }
    card._contourState = "loading";
    fetch(R2_BASE + "contours/" + contourKey(card.id) + ".json?v=" + assetV(card.id)).then(function (res) {
      if (!res.ok) throw new Error("contour");
      return res.json();
    }).then(function (data) {
      card._contourState = "in";
      card._contourLines = data.lines || [];
      card._treeBands = data.treeBands && data.treeBands.length ? data.treeBands : null;
      card._treeWash = data.treeWash || (card._treeBands ? "bands" : "");
      paintContours(card.querySelector("svg"), card._contourLines, card._shift || { dx: 0, dy: 0, clip: SQUARE }, false, card._treeWash, card._treeBands);
      var cardSvg = card.querySelector("svg");
      if (cardSvg && card._hill) cardSvg.classList.toggle("sh-trees-on", !!card._hill._treesOn);
      var lb = document.getElementById("sh-lb");
      if (lb && lb._card === card && lb._shift && lb._svg) {
        if (stackWanted(card._hill)) applyStack(card._hill);
        else paintContours(lb._svg, card._contourLines, lb._shift, false, card._treeWash, card._treeBands);
      }
      if (card._hill && card._hill._treesOn) ensureTreeWash(card._hill);
      refreshMockArt(card);
    }).catch(function () {
      card._contourState = "err";
    });
  }

  function syncTreesLoading(hill) {
    var lb = document.getElementById("sh-lb");
    if (!lb || !hill || lb._card !== hill.el) return;
    var sw = lb.querySelector(".sh-tree-switch");
    if (!sw) return;
    sw.classList.toggle("sh-trees-loading", !!(hill._treesOn && hill._washPend));
  }

  function sliceTreesGroup(markup) {
    var key = '<g class="sh-frontal-trees"';
    var i = markup.indexOf(key);
    if (i < 0) return "";
    var depth = 0;
    var j = i;
    var n = markup.length;
    while (j < n) {
      if (markup.substr(j, 4) === "</g>") {
        depth -= 1;
        j += 4;
        if (depth === 0) return markup.slice(i, j);
        continue;
      }
      if (markup.substr(j, 2) === "<g" && (j + 2 >= n || " \t>".indexOf(markup.charAt(j + 2)) >= 0)) {
        depth += 1;
        j += 2;
        continue;
      }
      j += 1;
    }
    return "";
  }

  // Bird's-eye trees are drawn 20 units outside the viewBox and down through
  // the banner. WebKit does not clip that bleed to the SVG viewport, so this
  // wrapper keeps them on the sheet. Full width, and one unit short of the
  // banner (y = 879) so the pale tree row just above it does not print.
  // One id per SVG: the lightbox and the framed copy are both in the document.
  function clipFrontalTrees(svg, trees) {
    if (!svg || !trees) return;
    var parent = trees.parentNode;
    if (parent && parent.getAttribute("class") === "sh-tree-clip") return;
    var defs = null;
    var child = svg.firstChild;
    while (child) {
      if (child.nodeType === 1 && child.localName === "defs" && child.parentNode === svg) {
        defs = child;
        break;
      }
      child = child.nextSibling;
    }
    if (!defs) {
      defs = document.createElementNS(NS, "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    var id = "sh-tree-clip-" + (++clipSerial);
    var clip = document.createElementNS(NS, "clipPath");
    clip.setAttribute("id", id);
    clip.setAttribute("class", "sh-tree-clip-path");
    clip.setAttribute("clipPathUnits", "userSpaceOnUse");
    var rect = document.createElementNS(NS, "rect");
    rect.setAttribute("x", "0");
    rect.setAttribute("y", "0");
    rect.setAttribute("width", String(SQUARE));
    rect.setAttribute("height", String(DRAW - 1));
    clip.appendChild(rect);
    defs.appendChild(clip);
    var wrap = document.createElementNS(NS, "g");
    wrap.setAttribute("class", "sh-tree-clip");
    wrap.setAttribute("clip-path", "url(#" + id + ")");
    parent.insertBefore(wrap, trees);
    wrap.appendChild(trees);
  }

  // Bird's-eye contours are kept 220 units past the viewBox (build-frontal.py)
  // so they can meet the card edge. WebKit does not clip that bleed to the
  // SVG viewport, so topo lines painted past the top of the sheet. Clip the
  // whole bird's-eye group to the same rect as the trees: full width, one
  // unit short of the banner. Caption, credit and the banner plate stay
  // outside this group. Does not change tree, run or lift geometry.
  function clipFrontalSheet(svg, g) {
    if (!svg || !g) return;
    if (g.getAttribute("clip-path")) return;
    var defs = null;
    var child = svg.firstChild;
    while (child) {
      if (child.nodeType === 1 && child.localName === "defs" && child.parentNode === svg) {
        defs = child;
        break;
      }
      child = child.nextSibling;
    }
    if (!defs) {
      defs = document.createElementNS(NS, "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    var id = "sh-frontal-clip-" + (++clipSerial);
    var clip = document.createElementNS(NS, "clipPath");
    clip.setAttribute("id", id);
    clip.setAttribute("class", "sh-frontal-clip-path");
    clip.setAttribute("clipPathUnits", "userSpaceOnUse");
    var rect = document.createElementNS(NS, "rect");
    rect.setAttribute("x", "0");
    rect.setAttribute("y", "0");
    rect.setAttribute("width", String(SQUARE));
    rect.setAttribute("height", String(DRAW - 1));
    clip.appendChild(rect);
    defs.appendChild(clip);
    g.setAttribute("clip-path", "url(#" + id + ")");
  }

  function mountLiveTrees(hill, group) {
    var lb = document.getElementById("sh-lb");
    if (!group || !lb || !hill || lb._card !== hill.el || !lb._svg) return;
    var host = lb._svg.querySelector(".sh-frontal");
    if (!host || host.querySelector(".sh-frontal-trees")) return;
    var doc = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">' + group + "</svg>", "image/svg+xml");
    var node = doc.querySelector(".sh-frontal-trees");
    if (!node) return;
    var imported = document.importNode(node, true);
    if (hill) applyFrontalTreeMultiplier(imported, hill.slug);
    var mask = host.querySelector('g[mask*="sh-contour-fade-"]');
    if (mask) host.insertBefore(imported, mask);
    else host.appendChild(imported);
    clipFrontalTrees(lb._svg, imported);
  }

  function applyPlanWash(card, data) {
    if (!card || !data || !data.treeBands || !data.treeBands.length) return;
    card._treeBands = data.treeBands;
    card._treeWash = "bands";
    var hill = card._hill;
    paintContours(card.querySelector("svg"), card._contourLines, card._shift || { dx: 0, dy: 0, clip: SQUARE }, false, card._treeWash, card._treeBands);
    var cardSvg = card.querySelector("svg");
    if (cardSvg && hill) cardSvg.classList.toggle("sh-trees-on", !!hill._treesOn);
    var lb = document.getElementById("sh-lb");
    if (lb && lb._card === card && lb._shift && lb._svg && !(hill && stackWanted(hill))) {
      paintContours(lb._svg, card._contourLines, lb._shift, false, card._treeWash, card._treeBands);
    }
    refreshMockArt(card);
  }

  function spliceFrontalWash(hill, url, frag) {
    if (!hill._frontalCache) return;
    var text = hill._frontalCache[url] || "";
    if (text.indexOf("sh-frontal-trees") >= 0) {
      mountLiveTrees(hill, sliceTreesGroup(text));
      return;
    }
    var group = sliceTreesGroup(frag);
    if (!group) return;
    var at = text.indexOf('<g mask="url(#sh-contour-fade-');
    if (at < 0) at = text.indexOf('<path class="sh-frontal-contour"');
    if (at < 0) at = text.indexOf('<polyline class="sh-frontal-contour"');
    if (at < 0) return;
    hill._frontalCache[url] = text.slice(0, at) + group + text.slice(at);
    mountLiveTrees(hill, group);
    refreshMockArt(hill.el);
  }

  function ensureTreeWash(hill) {
    if (!hill || !hill._treesOn || !hill.el) return;
    if (hill._washPend) syncTreesLoading(hill);
    var card = hill.el;
    function begin() {
      hill._washPend = (hill._washPend || 0) + 1;
      syncTreesLoading(hill);
    }
    function end() {
      hill._washPend = Math.max(0, (hill._washPend || 1) - 1);
      syncTreesLoading(hill);
    }
    if (card._treeWash === "lazy" && !(card._treeBands && card._treeBands.length)) {
      if (card._washJson) applyPlanWash(card, card._washJson);
      else if (!card._washJsonLoading) {
        card._washJsonLoading = true;
        begin();
        fetch(R2_BASE + "contours/" + washKey(card.id) + ".wash.json?v=" + assetV(card.id)).then(function (res) {
          if (!res.ok) throw new Error("wash");
          return res.json();
        }).then(function (data) {
          card._washJson = data;
          card._washJsonLoading = false;
          applyPlanWash(card, data);
        }).catch(function () {
          card._washJsonLoading = false;
        }).then(end);
      }
    }
    var url = frontalUrl(hill);
    var text = hill._frontalCache && hill._frontalCache[url];
    if (!text || text.indexOf('data-sh-wash="lazy"') < 0 || text.indexOf("sh-frontal-trees") >= 0) return;
    hill._washSvg = hill._washSvg || {};
    hill._washSvgLoading = hill._washSvgLoading || {};
    if (hill._washSvg[url]) {
      spliceFrontalWash(hill, url, hill._washSvg[url]);
      return;
    }
    if (hill._washSvgLoading[url]) return;
    hill._washSvgLoading[url] = true;
    begin();
    var washV = (hill && FRONTAL_V[hill.slug]) || ASSET_V;
    var washFileV = hill && (
      hill.slug === "sun-peaks-resort" ||
      hill.slug === "alpental" ||
      hill.slug === "taos-ski-valley" ||
      hill.slug === "sundance-resort" ||
      hill.slug === "snowbasin-resort" ||
      hill.slug === "nipika" ||
      hill.slug === "brighton-resort" ||
      hill.slug === "snowbird" ||
      hill.slug === "steamboat-ski-resort" ||
      hill.slug === "palisades-tahoe-olympic-valley" ||
      hill.slug === "killington-resort" ||
      hill.slug === "keystone" ||
      hill.slug === "beaver-creek" ||
      hill.slug === "banff-sunshine-village" ||
      hill.slug === "big-sky-resort" ||
      hill.slug === "winter-park-resort" ||
      hill.slug === "deer-valley-resort" ||
      hill.slug === "jackson-hole-mountain-resort" ||
      hill.slug === "copper-mountain" ||
      hill.slug === "heavenly-mountain-resort" ||
      hill.slug === "big-white-ski-resort" ||
      hill.slug === "aspen-snowmass" ||
      hill.slug === "telluride-ski-area" ||
      hill.slug === "loveland-basin-ski-area" ||
      hill.slug === "arapahoe-basin" ||
      hill.slug === "stowe-mountain-resort" ||
      hill.slug === "revelstoke-mountain-resort" ||
      hill.slug === "fernie-alpine-resort" ||
      hill.slug === "sugarloaf" ||
      hill.slug === "vail" ||
      hill.slug === "aspen-mountain" ||
      hill.slug === "okemo-mountain" ||
      hill.slug === "marmot-basin" ||
      hill.slug === "whitefish-mountain-resort" ||
      hill.slug === "timberline-lodge-ski-area" ||
      hill.slug === "powder-mountain-ski-resort" ||
      hill.slug === "stevens-pass" ||
      hill.slug === "whitewater-ski-resort" ||
      hill.slug === "purgatory-resort" ||
      hill.slug === "bridger-bowl" ||
      hill.slug === "grouse-mountain" ||
      hill.slug === "mount-washington-alpine-resort" ||
      hill.slug === "cypress-mountain" ||
      hill.slug === "park-city-mountain-resort" ||
      hill.slug === "mont-tremblant-resort-station-mont-tremblant" ||
      hill.slug === "northstar-at-tahoe-resort" ||
      hill.slug === "bromont-montagne-d-experience" ||
      hill.slug === "aspen-highlands" ||
      hill.slug === "loon-mountain-resort" ||
      hill.slug === "hunter-mountain" ||
      hill.slug === "lutsen-mountains" ||
      hill.slug === "mount-snow" ||
      hill.slug === "big-bear-ski-resort" ||
      hill.slug === "sugarbush-resort" ||
      hill.slug === "gore-mountain" ||
      hill.slug === "boyne-mountain" ||
      hill.slug === "attitash-mountain-resort" ||
      hill.slug === "lost-trail" ||
      hill.slug === "bear-valley" ||
      hill.slug === "crystal-mountain-washington" ||
      hill.slug === "montana-snowbowl" ||
      hill.slug === "mont-sainte-anne" ||
      hill.slug === "mission-ridge-2" ||
      hill.slug === "smugglers-notch-resort"
    ) ? washV : ASSET_V;
    var washUrl = url.replace(".svg?v=" + FRONTAL_SHEET_V, ".wash.svg?v=" + washFileV);
    if (hill.slug === "montana-snowbowl") {
      // Sampled in the locked bird's-eye camera. Not a turn of the previous wash.
      washUrl = R2_BASE + "frontal/montana-snowbowl-20261213msbrot30b.wash.svg?v=" + washFileV;
    }
    // Smugglers' Notch bird's-eye wash moves with the turned sheet. The
    // frontal key already names that file; this keeps the wash on the
    // same object as the contours and runs.
    if (hill.slug === "smugglers-notch-resort") {
      washUrl = R2_BASE + "frontal/smugglers-notch-resort-20261213smugrot25.wash.svg?v=" + washFileV;
    }
    // Snowbird's bird's-eye wash moves with the published camera. The sheet
    // stays on its earlier key. Band opacities stay 0.03/0.05/0.08/0.11 and
    // the fill stays #336641.
    if (hill.slug === "snowbird") {
      washUrl = R2_BASE + "frontal/snowbird-20261214sbtree.wash.svg?v=" + washFileV;
    }
    fetch(washUrl).then(function (res) {
      if (!res.ok) throw new Error("wash");
      return res.text();
    }).then(function (frag) {
      hill._washSvg[url] = frag;
      hill._washSvgLoading[url] = false;
      spliceFrontalWash(hill, url, frag);
    }).catch(function () {
      hill._washSvgLoading[url] = false;
    }).then(end);
  }

  function frameLimit() {
    var viewW = document.documentElement.clientWidth || window.innerWidth;
    return Math.min(viewW * 0.92, Math.max(viewW - 48, 0), 1100);
  }

  function syncStroke() {
    var g = document.getElementById("sh-grid");
    var svg = g && (g.querySelector(".sh-hill:not([hidden]) svg") || g.querySelector(".sh-hill svg"));
    if (!g || !svg) return;
    var w = svg.getBoundingClientRect().width;
    if (w < 2) return;
    var maxW = frameLimit();
    var maxH = window.innerHeight * 0.88;
    var gw = Math.min(maxW, maxH);
    if (gw < 1) return;
    var scale = w / gw;
    g.style.setProperty("--sh-stroke", (1.3166 * scale).toFixed(3) + "px");
    var cols = parseInt(g.getAttribute("data-columns") || "6", 10);
    // Shade offsets keep the previous contour weight (0.7058px at the open view).
    var shade = 0.7058 * scale;
    // Visible contours are 0.5pt. CSS pt is 1/72 in; non-scaling-stroke paints
    // that length (0.5 × 96/72 = 2/3 px). Cards keep the same scale as before.
    var contour = 0.5 * scale;
    // Largest four sizes are 5–8 columns. From 9 columns down, thicken
    // gently to 1.5x the scaled width at 20 columns.
    if (cols >= 9) {
      var t = (cols - 8) / 12;
      if (t < 0) t = 0;
      if (t > 1) t = 1;
      var thicken = 1 + 0.5 * Math.sqrt(t);
      shade *= thicken;
      contour *= thicken;
    }
    g.style.setProperty("--sh-shade", shade.toFixed(3) + "px");
    g.style.setProperty("--sh-contour", contour.toFixed(4) + "pt");
    g.style.setProperty("--sh-key", (1.6 * scale).toFixed(3) + "px");
  }

  window.shSyncStroke = syncStroke;

  var REGIONS = {
    "vancouver-island": "Vancouver Island",
    "vancouver-coast-and-mountains": "Vancouver, Coast and Mountains",
    "thompson-okanagan": "Thompson Okanagan",
    "kootenay-rockies": "Kootenay Rockies",
    "cariboo-chilcotin-coast": "Cariboo Chilcotin Coast",
    "northern-british-columbia": "Northern British Columbia",
    "canadian-rockies": "Canadian Rockies",
    "alberta-south": "Alberta South",
    "calgary-area": "Calgary & Area",
    "alberta-central": "Alberta Central",
    "edmonton-area": "Edmonton & Area",
    "alberta-north": "Alberta North",
    "outaouais": "Outaouais",
    "laurentides": "Laurentides",
    "mauricie": "Mauricie",
    "cantons-de-lest": "Cantons-de-l'Est",
    "quebec": "Québec",
    "saguenay": "Saguenay–Lac-Saint-Jean",
    "bas-saint-laurent-gaspesie": "Bas-Saint-Laurent & Gaspésie",
    "georgian-bay": "Georgian Bay",
    "golden-horseshoe": "Golden Horseshoe",
    "ontario-highlands": "Ontario Highlands",
    "northern-ontario": "Northern Ontario",
    "regina": "Regina",
    "eastern-saskatchewan": "Eastern Saskatchewan",
    "northern-saskatchewan": "Northern Saskatchewan",
    "western-saskatchewan": "Western Saskatchewan",
    "pembina-valley": "Pembina Valley",
    "westman": "Westman",
    "parkland": "Parkland",
    "northern-manitoba": "Northern Manitoba",
    "fredericton": "Fredericton",
    "southeast": "Southeast",
    "north": "North",
    "west-coast": "West Coast",
    "east-coast": "East Coast",
    "labrador": "Labrador",
    "mainland": "Mainland",
    "cape-breton": "Cape Breton",
    "central": "Central",
    "eastern": "Eastern",
    "whitehorse": "Whitehorse",
    "dawson": "Dawson",
    "watson-lake": "Watson Lake",
    "yellowknife": "Yellowknife"
  };

  // These two BC hills have no stored region. Canadian Rockies is the caption only.
  var REGION_GAP = {
    "unnamed-hill": "Canadian Rockies",
    "unnamed-hill-12": "Canadian Rockies"
  };

  var TYPES = {
    "downhill": "Downhill",
    "cross-country": "Cross-country"
  };

  function locationText(hill) {
    if (hill.province === "eu") return hill.admin || "";
    if (hill.province === "us") return hill.range || "";
    var named = hill.region && REGIONS[hill.region];
    if (named) return named;
    return REGION_GAP[hill.slug] || "";
  }

  function gpsText(hill) {
    if (typeof hill.lat !== "number" || typeof hill.lon !== "number") return "";
    var ns = hill.lat >= 0 ? "N" : "S";
    var ew = hill.lon >= 0 ? "E" : "W";
    return Math.abs(hill.lat).toFixed(4) + "\u00b0 " + ns + ", " + Math.abs(hill.lon).toFixed(4) + "\u00b0 " + ew;
  }

  var NS = "http://www.w3.org/2000/svg";

  function diffCounts(hill) {
    var green = 0;
    var blue = 0;
    var black = 0;
    var rated = 0;
    (hill.runs || []).forEach(function (run) {
      var d = run && run.d;
      if (d === "novice" || d === "easy") {
        green += 1;
        rated += 1;
      } else if (d === "intermediate") {
        blue += 1;
        rated += 1;
      } else if (d === "advanced" || d === "expert" || d === "freeride" || d === "extreme" ||
        (typeof d === "string" && /black|expert|freeride|extreme/.test(d))) {
        black += 1;
        rated += 1;
      }
    });
    if (!rated) return null;
    return { green: green, blue: blue, black: black };
  }

  function textWidth(text, size, bold) {
    var canvas = textWidth.canvas || (textWidth.canvas = document.createElement("canvas"));
    var ctx = canvas.getContext("2d");
    ctx.font = (bold ? "700 " : "") + size + "px 'Courier New', Courier, monospace";
    return ctx.measureText(text).width;
  }

  function textPart(str, size, bold) {
    var text = document.createElementNS(NS, "text");
    text.setAttribute("fill", "#111");
    text.setAttribute("font-family", "Courier New, Courier, monospace");
    text.setAttribute("font-size", String(size));
    if (bold) text.setAttribute("font-weight", "700");
    text.textContent = str;
    return { node: text, w: textWidth(str, size, bold) };
  }

  function keyPart(cls, count, size) {
    var g = document.createElementNS(NS, "g");
    var len = size * 1.25;
    var mid = (-size * 0.32).toFixed(1);
    var line = document.createElementNS(NS, "line");
    line.setAttribute("class", "sh-run " + cls);
    line.setAttribute("x1", "0");
    line.setAttribute("x2", len.toFixed(1));
    line.setAttribute("y1", mid);
    line.setAttribute("y2", mid);
    var gap = size * 0.55;
    var text = document.createElementNS(NS, "text");
    text.setAttribute("x", (len + gap).toFixed(1));
    text.setAttribute("y", "0");
    text.setAttribute("fill", "#111");
    text.setAttribute("font-family", "Courier New, Courier, monospace");
    text.setAttribute("font-size", String(size));
    text.textContent = String(count);
    g.appendChild(line);
    g.appendChild(text);
    return { node: g, w: len + gap + textWidth(String(count), size) };
  }

  function layoutRow(svg, y, parts, startSize) {
    var pad = 36;
    var inner = 1000 - pad * 2;
    var size = startSize;
    var built = [];
    while (size >= 12) {
      built = parts.map(function (part) {
        return part.key ? keyPart(part.key, part.n, size) : textPart(part.text, size, part.bold);
      });
      var total = built.reduce(function (sum, part) { return sum + part.w; }, 0);
      var minGaps = Math.max(parts.length - 1, 0) * 14;
      if (total + minGaps <= inner || size === 12) break;
      size -= 1;
    }
    var totalW = built.reduce(function (sum, part) { return sum + part.w; }, 0);
    var gap = built.length > 1 ? (inner - totalW) / (built.length - 1) : 0;
    var x = pad;
    built.forEach(function (part) {
      part.node.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")");
      svg.appendChild(part.node);
      x += part.w + gap;
    });
  }

  function groupWidth(parts, gap) {
    return parts.reduce(function (sum, part) { return sum + part.w; }, 0) + Math.max(parts.length - 1, 0) * gap;
  }

  function layoutEnds(svg, y, leftDesc, rightDesc, startSize) {
    var pad = 36;
    var inner = 1000 - pad * 2;
    var size = startSize;
    var left = [];
    var right = [];
    var gap = 22;
    function build(desc, sz) {
      return desc.map(function (part) {
        return part.key ? keyPart(part.key, part.n, sz) : textPart(part.text, sz);
      });
    }
    while (size >= 12) {
      left = build(leftDesc, size);
      right = build(rightDesc, size);
      gap = Math.max(16, size * 0.9);
      var used = groupWidth(left, gap) + groupWidth(right, gap);
      var between = left.length && right.length ? gap * 2 : 0;
      if (used + between <= inner || size === 12) break;
      size -= 1;
    }
    var x = pad;
    left.forEach(function (part) {
      part.node.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")");
      svg.appendChild(part.node);
      x += part.w + gap;
    });
    var rx = 1000 - pad - groupWidth(right, gap);
    right.forEach(function (part) {
      part.node.setAttribute("transform", "translate(" + rx.toFixed(1) + " " + y.toFixed(1) + ")");
      svg.appendChild(part.node);
      rx += part.w + gap;
    });
  }

  function hairline(parent, x1, y1, x2, y2) {
    var line = document.createElementNS(NS, "polyline");
    line.setAttribute("class", "sh-rule");
    line.setAttribute("points", x1.toFixed(1) + "," + y1.toFixed(1) + " " + x2.toFixed(1) + "," + y2.toFixed(1));
    line.setAttribute("style", "stroke:rgba(0,0,0,0.1);stroke-width:0.5;stroke-linecap:butt;fill:none");
    parent.appendChild(line);
  }

  // Banner values, including the hill name.
  // 10 pt on the 8×8 in print: 1000 units = 8 in, 0.575 pt per unit → 17.39 units.
  var BANNER_PT = 10;
  var BANNER_VALUE_SIZE = Math.round((BANNER_PT / 0.575) * 100) / 100;
  // Small uppercase headings above each value
  // (NAME, REGION, COUNTRY, GPS, RUNS, TYPE, DROP, BASE).
  // 7 pt on the same sheet → 12.17 units.
  var HEADING_PT = 7;
  var FIELD_LABEL_SIZE = Math.round((HEADING_PT / 0.575) * 100) / 100;

  function fieldLabel(str, x, y) {
    var text = document.createElementNS(NS, "text");
    text.setAttribute("class", "sh-field-label");
    text.setAttribute("x", x.toFixed(1));
    text.setAttribute("y", y.toFixed(1));
    text.setAttribute("font-family", "Courier New, Courier, monospace");
    text.setAttribute("font-size", String(FIELD_LABEL_SIZE));
    text.setAttribute("style", "fill:rgba(0,0,0,0.55);letter-spacing:0.16em");
    text.textContent = str;
    return text;
  }

  function labelWidth(str) {
    var size = FIELD_LABEL_SIZE;
    return textWidth(str, size) + Math.max(str.length - 1, 0) * size * 0.16;
  }

  function keysWidth(keys, size) {
    var between = Math.max(14, size * 0.8);
    return keys.reduce(function (sum, key, i) {
      var len = size * 1.25;
      var gap = size * 0.55;
      return sum + (i ? between : 0) + len + gap + textWidth(String(key.n), size);
    }, 0);
  }

  function placeRow(parent, fields, y, startSize, alignRight) {
    var rowH = BAND / 2;
    var inset = 18;
    var sizes = fields.map(function (field) { return field.size || startSize; });
    var widths = [];
    function measure() {
      return fields.map(function (field, i) {
        var sz = sizes[i];
        var valueW = field.keys ? keysWidth(field.keys, sz) : textWidth(field.text, sz);
        // Extra room on the right of COUNTRY so the label stays off the divider beside it.
        var countryPad = field.label === "COUNTRY" ? 16 : 0;
        return Math.max(labelWidth(field.label), valueW) + inset * 2 + countryPad;
      });
    }
    widths = measure();
    function usedWidth() {
      return widths.reduce(function (sum, w) { return sum + w; }, 0);
    }
    // 10 pt is the size. A row wider than the sheet steps down, and stops at
    // 12 units, so a very long name stays on the row instead of running off it.
    while (usedWidth() > SQUARE) {
      var max = 0;
      sizes.forEach(function (sz) { if (sz > max) max = sz; });
      if (max <= 12) break;
      sizes = sizes.map(function (sz) { return sz === max ? Math.max(12, sz - 1) : sz; });
      widths = measure();
    }
    var extra = SQUARE - usedWidth();
    var lead = 0;
    if (extra > 0) {
      if (alignRight) lead = extra;
      else if (widths.length) widths[0] += extra;
    }
    var x = lead;
    var valueY = y + rowH - 16;
    fields.forEach(function (field, i) {
      var size = sizes[i];
      if (i && field.label !== "RUNS" && field.label !== "COUNTRY") hairline(parent, x, y + 8, x, y + rowH - 8);
      var inner = x + inset;
      parent.appendChild(fieldLabel(field.label, inner, y + 20));
      if (field.keys) {
        var cursor = inner;
        var between = Math.max(14, size * 0.8);
        field.keys.forEach(function (key, ki) {
          if (ki) cursor += between;
          var part = keyPart(key.key, key.n, size);
          part.node.setAttribute("transform", "translate(" + cursor.toFixed(1) + " " + valueY.toFixed(1) + ")");
          parent.appendChild(part.node);
          cursor += part.w;
        });
      } else {
        var text = textPart(field.text, size);
        text.node.setAttribute("x", inner.toFixed(1));
        text.node.setAttribute("y", valueY.toFixed(1));
        parent.appendChild(text.node);
      }
      x += widths[i];
    });
  }

  function writeCaption(svg, hill) {
    var cap = document.createElementNS(NS, "g");
    cap.setAttribute("class", "sh-caption");
    var top = [];
    var counts = diffCounts(hill);
    if (counts) {
      var keys = [];
      if (counts.green) keys.push({ key: "sh-easy", n: counts.green });
      if (counts.blue) keys.push({ key: "sh-intermediate", n: counts.blue });
      if (counts.black) keys.push({ key: "sh-advanced", n: counts.black });
      if (keys.length) top.push({ label: "RUNS", keys: keys });
    }
    if (hill.type && TYPES[hill.type]) top.push({ label: "TYPE", text: TYPES[hill.type] });
    if (typeof hill.drop === "number") top.push({ label: "DROP", text: hill.drop + " m" });
    if (typeof hill.base === "number") top.push({ label: "BASE", text: hill.base + " m" });
    var loc = locationText(hill);
    var gps = gpsText(hill);
    hairline(cap, 0, DRAW, SQUARE, DRAW);
    hairline(cap, 0, DRAW + BAND / 2, SQUARE, DRAW + BAND / 2);
    placeRow(cap, [{ label: "NAME", text: hill.name || "Unnamed hill", size: BANNER_VALUE_SIZE }].concat(top), DRAW, BANNER_VALUE_SIZE);
    var second = [];
    if (loc) second.push({ label: "REGION", text: loc, size: BANNER_VALUE_SIZE });
    var country = hill.province === "us" ? "USA" : hill.province === "eu" ? ((hill.region && EU_COUNTRY_NAMES[hill.region]) || "") : "Canada";
    if (country) second.push({ label: "COUNTRY", text: country, size: BANNER_VALUE_SIZE });
    if (gps) second.push({ label: "GPS", text: gps, size: BANNER_VALUE_SIZE });
    if (second.length) placeRow(cap, second, DRAW + BAND / 2, BANNER_VALUE_SIZE);
    svg.appendChild(cap);
    svg.setAttribute("viewBox", "0 0 " + SQUARE + " " + SQUARE);
    return SQUARE;
  }

  // 6 pt on the 5 in print. The sheet is 1000 units, so this scales with
  // the gallery card, the open print, and the framed copy.
  var PRINT_INCHES = 5;
  var CREDIT_PT = 6;

  function writeMapCredit(svg, hill, limitY) {
    if (!svg) return;
    var old = svg.querySelector(".sh-map-credit");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var line = hill && hill.mapCredit;
    if (!line) return;
    var limit = limitY == null ? DRAW : limitY;
    var size = CREDIT_PT * (SQUARE / (PRINT_INCHES * 72));
    var edge = 16;
    var base = limit - 12;
    var w = textWidth(line, size);
    var ascent = size * 0.8;
    var descent = size * 0.22;
    var pad = 3;
    var x = SQUARE - edge - w;
    var y = base - ascent;
    var g = document.createElementNS(NS, "g");
    g.setAttribute("class", "sh-map-credit");
    var plate = document.createElementNS(NS, "rect");
    plate.setAttribute("x", (x - pad).toFixed(2));
    plate.setAttribute("y", (y - pad).toFixed(2));
    plate.setAttribute("width", (w + pad * 2).toFixed(2));
    plate.setAttribute("height", (ascent + descent + pad * 2).toFixed(2));
    plate.setAttribute("fill", "#fff");
    var text = document.createElementNS(NS, "text");
    text.setAttribute("x", (SQUARE - edge).toFixed(2));
    text.setAttribute("y", base.toFixed(2));
    text.setAttribute("text-anchor", "end");
    text.setAttribute("fill", "#111");
    text.setAttribute("fill-opacity", "0.7");
    text.setAttribute("font-family", "Courier New, Courier, monospace");
    text.setAttribute("font-size", size.toFixed(2));
    text.textContent = line;
    g.appendChild(plate);
    g.appendChild(text);
    svg.appendChild(g);
  }

  window.addEventListener("scroll", function () {
    if (scrollHold == null) return;
    if (window.scrollY !== scrollHold) window.scrollTo(window.scrollX, scrollHold);
  }, { passive: true });

  function hideLb() {
    var lb = document.getElementById("sh-lb");
    if (!lb || lb._closing) return;
    lb._closing = true;
    var big = lb._svg;
    if (big) big.style.transform = "none";
    lb.classList.add("sh-lb-closing");
    lb.classList.remove("sh-lb-on");
    setTimeout(function () {
      if (lb.parentNode) lb.parentNode.removeChild(lb);
      if (!document.getElementById("sh-lb")) {
        document.documentElement.classList.remove("sh-lb-open");
        scrollHold = null;
      }
      syncMock();
    }, 340);
    syncMock();
  }

  function closeLb() {
    hideLb();
    if (slugFromHash()) {
      history.pushState(null, "", location.pathname + location.search);
      apply(false);
    }
  }

  function rectBox(box) {
    if (!box) return null;
    var x = box.x != null ? box.x : box.left;
    var y = box.y != null ? box.y : box.top;
    var w = box.w != null ? box.w : box.width;
    var h = box.h != null ? box.h : box.height;
    if (!(w > 0) || !(h > 0)) return null;
    return { x: x, y: y, w: w, h: h };
  }

  function openLb(card, origin) {
    if (!card) return;
    var existing = document.getElementById("sh-lb");
    if (existing && existing._card === card && !existing._closing) return;
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var src = card.querySelector("svg");
    if (!src) return;
    var name = card.querySelector(".sh-hill-name");
    var lb = document.createElement("div");
    lb.id = "sh-lb";
    lb.className = "sh-lb";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", name ? name.textContent : "Ski hill");
    lb._card = card;
    if (card._hill && card._hill.slug) lb.setAttribute("data-sh-hill", card._hill.slug);
    loadContour(card);
    var big = drawingSvg(card._hill);
    big.removeAttribute("aria-hidden");
    var shift = fitArt(big, DRAW, card._hill && card._hill._bounds, card._hill);
    ensurePlanFrame(big, shift);
    writeCaption(big, card._hill);
    writeMapCredit(big, card._hill, DRAW);
    lb._shift = shift;
    if (card._contourLines) paintContours(big, card._contourLines, shift, false, card._treeWash, card._treeBands);
    var maxW = frameLimit();
    var maxH = window.innerHeight * 0.86 - (sideViews(card._hill) ? 112 : 72);
    var scale = Math.min(maxW / SQUARE, maxH / SQUARE);
    var px = (SQUARE * scale).toFixed(1) + "px";
    big.style.width = "100%";
    big.style.height = "100%";
    big.setAttribute("draggable", "false");
    if (scrollHold == null) scrollHold = window.scrollY;
    mountGallery(lb, big, card, px);
    document.body.appendChild(lb);
    document.documentElement.classList.add("sh-lb-open");
    if (lb._svg && card._hill && card._hill._treesOn) lb._svg.classList.add("sh-trees-on");
    if (lb._svg && card._hill && card._hill._bowlOn) lb._svg.classList.add("sh-bowl-on");
    var cardSvg = card.querySelector("svg");
    if (cardSvg && card._hill) cardSvg.classList.toggle("sh-trees-on", !!card._hill._treesOn);
    if (card._hill && card._hill._treesOn) ensureTreeWash(card._hill);
    if (card._hill && card._hill.stacked && card._hill._stackOn) applyStack(card._hill);
    refreshMockArt(card);
    fitFrameArt(lb);
    big.style.transform = "none";
    requestAnimationFrame(function () {
      if (lb._closing) return;
      window.scrollTo(window.scrollX, scrollHold);
      lb.classList.add("sh-lb-on");
      big.style.transform = "none";
    });
    lb.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".sh-stage, .sh-edge, .sh-stack, .sh-stack-btn, .sh-labels-toggle, .sh-tree-switch, .sh-cart-add, .sh-cart-btn, .sh-cart-panel, .sh-shop-link")) return;
      closeLb();
    });
  }

  function finishHash(scroll) {
    var slug = slugFromHash();
    apply(scroll);
    var from = pendingFrom;
    pendingFrom = null;
    var card = slug ? document.getElementById(slug) : null;
    if (card && card.classList.contains("sh-hill") && card.querySelector("svg")) openLb(card, from);
    else hideLb();
  }

  function syncFromHash(scroll) {
    var slug = slugFromHash();
    var match = slug ? bySlug[slug] : null;
    if (match && match.province && match.province !== province) {
      rememberPlace();
      province = match.province;
      region = "all";
      if (province === "us") usaRegion = "all";
      else if (province === "eu") euRegion = "all";
      else if (province !== "all") {
        canadaProvince = province;
        canadaRegion = "all";
      }
      setPressed();
    }
    if (match && (!match._geom || !match._drawn)) {
      ensureDrawn(match).then(function () {
        if (slugFromHash() !== slug) return;
        finishHash(scroll);
      });
      apply(false);
      return;
    }
    finishHash(scroll);
  }

  function remember(hill) {
    if (byId[hill.id]) return byId[hill.id];
    hill._ord = hills.length;
    hills.push(hill);
    byId[hill.id] = hill;
    if (hill.slug) bySlug[hill.slug] = hill;
    return hill;
  }

  function adoptIndex(rows) {
    (rows || []).forEach(function (row) {
      if (!row || !row.id || byId[row.id]) return;
      var box = row.bounds;
      var hill = {
        id: row.id,
        slug: row.slug,
        name: row.name,
        region: row.region || null,
        admin: row.admin || "",
        range: row.range || "",
        province: row.province || "bc",
        lat: row.lat,
        lon: row.lon,
        type: row.type,
        catalog: row.catalog,
        _runCount: row.runs || 0,
        _bounds: box && box.length === 4 ? { minX: box[0], minY: box[1], maxX: box[2], maxY: box[3] } : null
      };
      if (row.popularBoost) hill.popularBoost = row.popularBoost;
      remember(hill);
      shell(hill);
    });
  }

  function adopt(data, overrides, index) {
    (data.hills || []).forEach(function (full) {
      if (!full.runs || !full.runs.length) return;
      if (!full.province) full.province = "bc";
      var hill = byId[full.id];
      if (hill && hill._geom) return;
      if (!hill) {
        hill = {
          id: full.id,
          slug: full.slug,
          name: full.name,
          region: full.region,
          province: full.province,
          lat: full.lat,
          lon: full.lon,
          type: full.type,
          _runCount: full.runs.length
        };
        remember(hill);
        shell(hill);
      }
      var bounds = hill._bounds;
      var ord = hill._ord;
      var el = hill.el;
      var catalog = hill.catalog;
      Object.keys(full).forEach(function (key) {
        hill[key] = full[key];
      });
      hill._bounds = bounds;
      hill._ord = ord;
      hill.el = el;
      if (catalog) hill.catalog = catalog;
      hill._runCount = full.runs.length;
      hill._geom = true;
      var row = overrides[full.id];
      if (row && row.name) hill.name = row.name;
      if (!hill.el) return;
      hill.el.setAttribute("aria-label", hill.name || "Unnamed hill");
      var label = hill.name || "Unnamed hill";
      var nameEl = hill.el.querySelector(".sh-hill-name");
      if (nameEl) nameEl.textContent = label;
      var captionEl = hill.el.querySelector(".sh-hill-caption");
      if (captionEl) captionEl.textContent = label;
    });
    Object.keys(index || {}).forEach(function (slug) {
      contourIndex[slug] = index[slug];
    });
  }

  var indexReady = {};

  function ensureIndex(url) {
    if (!url) return Promise.resolve({ hills: {} });
    if (indexReady[url]) return indexReady[url];
    indexReady[url] = fetch(url).then(function (res) {
      return res.ok ? res.json() : { hills: {} };
    }).catch(function () { return { hills: {} }; });
    return indexReady[url];
  }

  function ensureCatalog(code) {
    if (catalogReady[code]) return Promise.resolve();
    if (catalogPromise[code]) return catalogPromise[code];
    var spec = catalogs[code];
    if (!spec) return Promise.resolve();
    var namesFetch = spec.names
      ? fetch(spec.names).then(function (res) {
          return res.ok ? res.json() : {};
        }).catch(function () { return {}; })
      : Promise.resolve({});
    catalogPromise[code] = Promise.all([
      fetch(spec.file).then(function (res) {
        if (!res.ok) throw new Error(code);
        return res.json();
      }),
      namesFetch,
      ensureIndex(spec.index)
    ]).then(function (pair) {
      adopt(pair[0], pair[1] || {}, (pair[2] && pair[2].hills) || {});
      catalogReady[code] = true;
    }).catch(function () {
      catalogPromise[code] = null;
      if (count) count.textContent = "The " + spec.label + " drawings did not load.";
    });
    return catalogPromise[code];
  }

  function ensureCatalogs(codes) {
    return Promise.all(codes.map(function (code) { return ensureCatalog(code); }));
  }

  function syncMapButton() {
    var btn = document.getElementById("sh-map-btn");
    if (!btn) return;
    var on = view === "map";
    btn.classList.toggle("sh-icon-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function ensureTip() {
    if (mapTip) return mapTip;
    mapTip = document.createElement("p");
    mapTip.className = "sh-map-tip";
    mapTip.hidden = true;
    document.body.appendChild(mapTip);
    return mapTip;
  }

  function showTip(dot) {
    var tip = ensureTip();
    if (!dot || document.getElementById("sh-lb")) {
      tip.hidden = true;
      if (mapField) mapField.style.cursor = "";
      return;
    }
    tip.hidden = false;
    tip.textContent = dot.name || (dot.dataset && dot.dataset.name) || "";
    var r = dot.getBoundingClientRect ? dot.getBoundingClientRect() : {
      left: dot.x,
      top: dot.y,
      right: dot.x + (dot.w || 8),
      width: dot.w || 8,
      height: dot.h || 8
    };
    var tw = tip.offsetWidth || 80;
    var left = r.right + 8;
    var top = r.top + r.height / 2 - 10;
    if (left + tw > window.innerWidth - 8) left = Math.max(8, r.left - tw - 8);
    if (top < 8) top = 8;
    tip.style.left = left + "px";
    tip.style.top = top + "px";
    if (mapField) mapField.style.cursor = "pointer";
  }

  function dotUnder(x, y) {
    if (!shBasemap || !mapField || !(shBasemap.getLayer && shBasemap.getLayer("sh-dots"))) return null;
    var canvas = shBasemap.getCanvas && shBasemap.getCanvas();
    if (!canvas) return null;
    var rect = canvas.getBoundingClientRect();
    var px = x - rect.left;
    var py = y - rect.top;
    var hits = [];
    try {
      hits = shBasemap.queryRenderedFeatures([[px - 8, py - 8], [px + 8, py + 8]], { layers: ["sh-dots"] });
    } catch (err) {
      return null;
    }
    if (!hits.length) return null;
    var feature = hits[0];
    var coords = feature.geometry && feature.geometry.coordinates;
    var point = coords ? shBasemap.project(coords) : { x: px, y: py };
    return {
      slug: feature.properties.slug,
      name: feature.properties.name,
      x: rect.left + point.x - 4,
      y: rect.top + point.y - 4,
      w: 8,
      h: 8
    };
  }

  function ensureMapLibre() {
    if (window.maplibregl) return Promise.resolve();
    if (mapLibrePromise) return mapLibrePromise;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/maplibre-gl@5.6.1/dist/maplibre-gl.css";
    document.head.appendChild(link);
    mapLibrePromise = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://unpkg.com/maplibre-gl@5.6.1/dist/maplibre-gl.js";
      script.async = true;
      script.onload = function () { resolve(); };
      script.onerror = function () {
        mapLibrePromise = null;
        reject(new Error("map"));
      };
      document.head.appendChild(script);
    });
    return mapLibrePromise;
  }

  function ensureBoundaries() {
    if (boundaries) return Promise.resolve(boundaries);
    if (boundariesPromise) return boundariesPromise;

    boundariesPromise = fetch("boundaries.json?v=20261105cmt").then(function (res) {
      if (!res.ok) throw new Error("boundaries");
      return res.json();
    }).then(function (data) {
      boundaries = data;
      warmBoundaryCache();
      return data;
    }).catch(function (err) {
      boundariesPromise = null;
      throw err;
    });
    return boundariesPromise;
  }

  function tintStyle(style) {
    delete style.sprite;
    delete style.glyphs;
    style.layers = style.layers.filter(function (layer) {
      return layer.type !== "symbol";
    });
    style.layers.forEach(function (layer) {
      var paint = layer.paint || (layer.paint = {});
      if (layer.id === "water") paint["fill-color"] = "#c3d3de";
      if (layer.id === "waterway") paint["line-color"] = "#a9c0ce";
      if (layer.id === "park") paint["fill-color"] = "#d3e0d2";
      if (layer.id === "landcover_wood") paint["fill-color"] = "#c5d4c4";
    });
    return style;
  }

  function loadPositron() {
    if (!positronStyle) {
      positronStyle = fetch("https://tiles.openfreemap.org/styles/positron")
        .then(function (res) { return res.json(); })
        .then(tintStyle)
        .catch(function (err) {
          positronStyle = null;
          throw err;
        });
    }
    return positronStyle;
  }

  function ringsFrom(prov, reg) {
    var bag = boundaries && boundaries[prov];
    if (!bag) return [];
    var ids = !reg || reg === "all" ? Object.keys(bag) : [reg];
    var rings = [];
    ids.forEach(function (id) {
      (bag[id] || []).forEach(function (ring) {
        if (ring && ring.length) rings.push(ring);
      });
    });
    return rings;
  }

  function canadaRings() {
    return CANADA_PROVINCES.reduce(function (rings, prov) {
      return rings.concat(ringsFrom(prov, "all"));
    }, []);
  }

  function selectedRings() {
    if (!boundaries) return [];
    if (province === "ca") return canadaRings();
    if (province === "all") {
      return PLACE_PROVINCES.reduce(function (rings, prov) {
        return rings.concat(ringsFrom(prov, "all"));
      }, []);
    }
    return ringsFrom(province, region);
  }

  function placeId() {
    if (province === "all") return "all|all";
    if (province === "ca") return "ca|all";
    return province + "|" + region;
  }

  function warmBoundaryCache() {
    if (!boundaries) return;
    function put(key, rings) {
      if (!rings.length || ringsByKey[key]) return;
      ringsByKey[key] = rings;
      boundsByKey[key] = boundsOfRings(rings);
    }
    PLACE_PROVINCES.forEach(function (prov) {
      var bag = boundaries[prov] || {};
      var all = [];
      Object.keys(bag).forEach(function (id) {
        var rings = bag[id] || [];
        all = all.concat(rings);
        put(prov + "|" + id, rings);
      });
      put(prov + "|all", all);
    });
    put("all|all", PLACE_PROVINCES.reduce(function (rings, prov) {
      return rings.concat(ringsFrom(prov, "all"));
    }, []));
    put("ca|all", canadaRings());
  }

  function boundsOfRings(rings) {
    var west = Infinity;
    var south = Infinity;
    var east = -Infinity;
    var north = -Infinity;
    rings.forEach(function (ring) {
      ring.forEach(function (p) {
        if (p[0] < west) west = p[0];
        if (p[0] > east) east = p[0];
        if (p[1] < south) south = p[1];
        if (p[1] > north) north = p[1];
      });
    });
    if (!isFinite(west)) return null;
    return [[west, south], [east, north]];
  }

  function paintOutline() {
    if (!shBasemap || !boundaries) return false;
    if (!(shBasemap.isStyleLoaded && shBasemap.isStyleLoaded())) {
      waitOutline();
      return false;
    }
    var key = placeId();
    // Country-wide Canada, a Canadian province or region, and every
    // United States view match Europe: hill dots on the basemap, no hard
    // boundary line. The fit still uses the rings; they are not drawn.
    var rings = (
      key === "all|all" || key === "ca|all" || province === "us" ||
      CANADA_PROVINCES.indexOf(province) !== -1
    ) ? [] : (ringsByKey[key] || selectedRings());
    var data = {
      type: "FeatureCollection",
      features: rings.length ? [{
        type: "Feature",
        properties: {},
        geometry: { type: "MultiLineString", coordinates: rings }
      }] : []
    };
    var src = shBasemap.getSource("sh-outline");
    if (!src) {
      shBasemap.addSource("sh-outline", { type: "geojson", data: data });
      shBasemap.addLayer({
        id: "sh-outline",
        type: "line",
        source: "sh-outline",
        paint: {
          "line-color": "#1a1a1a",
          "line-width": 1.15,
          "line-opacity": 0.8
        }
      });
    } else {
      src.setData(data);
    }
    ensureDotLayer();
    return true;
  }

  function waitOutline() {
    if (outlineWait || !shBasemap || !shBasemap.once) return;
    outlineWait = true;
    shBasemap.once("idle", function () {
      outlineWait = false;
      if (view === "map") paintOutline();
    });
  }

  function europeBounds() {
    var west = Infinity;
    var south = Infinity;
    var east = -Infinity;
    var north = -Infinity;
    var n = 0;
    hills.forEach(function (hill) {
      if ((hill.province || "") !== "eu") return;
      if (region !== "all" && hill.region !== region) return;
      if (typeof hill.lat !== "number" || typeof hill.lon !== "number") return;
      n += 1;
      if (hill.lon < west) west = hill.lon;
      if (hill.lat < south) south = hill.lat;
      if (hill.lon > east) east = hill.lon;
      if (hill.lat > north) north = hill.lat;
    });
    if (!n) return [[-5.5, 43.2], [17.2, 47.6]];
    var padLon = Math.max((east - west) * 0.12, 0.45);
    var padLat = Math.max((north - south) * 0.12, 0.35);
    return [[west - padLon, south - padLat], [east + padLon, north + padLat]];
  }

  function openingBounds() {
    var box = boundsByKey[placeId()] || boundsOfRings(selectedRings());
    if (box) return box;
    if (province === "ca") return [[-141.0, 41.7], [-52.6, 83.2]];
    if (province === "all") return [[-141.2, 24.4], [-52.6, 65.6]];
    if (province === "us") return [[-125.0, 24.4], [-66.9, 49.5]];
    if (province === "eu") return europeBounds();
    if (province === "ab") return [[-120.1, 48.95], [-109.95, 60]];
    return [[-139.1, 48.2], [-114, 60.05]];
  }

  function fitPlace() {
    if (!shBasemap || !boundaries) return;
    var key = placeId();
    paintOutline();
    if (key === placeKey) return;
    var box = boundsByKey[key] || boundsOfRings(selectedRings());
    if (!box && province === "eu") box = openingBounds();
    if (!box) return;
    placeKey = key;
    var animate = didFit;
    didFit = true;
    mapZoomLock += 1;
    shBasemap.fitBounds(box, { padding: 36, animate: animate, duration: animate ? 700 : 0 });
    mapZoomLock -= 1;
    mapZoomTarget = null;
  }

  function panTo(hill) {
    if (!shBasemap || typeof hill.lon !== "number" || typeof hill.lat !== "number") return;
    var z = shBasemap.getZoom();
    if (z < 8.5) z = 8.5;
    mapZoomLock += 1;
    if (shBasemap.easeTo) shBasemap.easeTo({ center: [hill.lon, hill.lat], zoom: z, duration: 700 });
    mapZoomLock -= 1;
    mapZoomTarget = null;
  }

  function stepMapZoom(dir) {
    if (!shBasemap) return;
    var current = mapZoomTarget == null ? shBasemap.getZoom() : mapZoomTarget;
    var next = current + dir;
    var minZ = shBasemap.getMinZoom();
    var maxZ = shBasemap.getMaxZoom();
    if (next < minZ) next = minZ;
    if (next > maxZ) next = maxZ;
    mapZoomTarget = next;
    mapZoomLock += 1;
    if (shBasemap.easeTo) shBasemap.easeTo({ zoom: next, duration: 200 });
    else shBasemap.setZoom(next);
    mapZoomLock -= 1;
  }

  function cancelMapFade() {
    if (!mapFadeTimer) return;
    window.clearTimeout(mapFadeTimer);
    mapFadeTimer = 0;
  }

  function revealMap() {
    cancelMapFade();
    if (!mapField || !mapField.isConnected) return;
    mapField.classList.add("sh-map-in");
    ensureDotLayer();
  }

  function dotColor(type) {
    if (type === "downhill") return "#1a4f9c";
    if (type === "cross-country") return "#1b7a32";
    return "#111111";
  }

  function dotCollection() {
    var features = [];
    hills.forEach(function (hill) {
      if (typeof hill.lat !== "number" || typeof hill.lon !== "number") return;
      if (!onMap(hill)) return;
      features.push({
        type: "Feature",
        properties: {
          slug: hill.slug,
          name: hill.name || "Unnamed hill",
          fade: Number(dotFade(hill)),
          color: dotColor(hill.type)
        },
        geometry: { type: "Point", coordinates: [hill.lon, hill.lat] }
      });
    });
    return { type: "FeatureCollection", features: features };
  }

  function ensureDotLayer() {
    if (!shBasemap || !(shBasemap.isStyleLoaded && shBasemap.isStyleLoaded())) return;
    var data = dotCollection();
    var src = shBasemap.getSource("sh-dots");
    if (!src) {
      shBasemap.addSource("sh-dots", { type: "geojson", data: data });
      shBasemap.addLayer({
        id: "sh-dot-shadow",
        type: "circle",
        source: "sh-dots",
        paint: {
          "circle-radius": 5,
          "circle-color": "rgba(0, 0, 0, 0.35)",
          "circle-blur": 0.7,
          "circle-opacity": ["get", "fade"],
          "circle-translate": [0, 0.5]
        }
      });
      shBasemap.addLayer({
        id: "sh-dots",
        type: "circle",
        source: "sh-dots",
        paint: {
          "circle-radius": 4,
          "circle-color": ["get", "color"],
          "circle-opacity": ["get", "fade"],
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-opacity": ["get", "fade"]
        }
      });
    } else {
      src.setData(data);
    }
    if (shBasemap.getLayer("sh-dot-shadow")) shBasemap.moveLayer("sh-dot-shadow");
    if (shBasemap.getLayer("sh-dots")) shBasemap.moveLayer("sh-dots");
  }

  function fadeCards(outward) {
    if (!grid) return;
    Array.prototype.forEach.call(grid.querySelectorAll(".sh-hill"), function (card) {
      if (card.hidden) return;
      (card.getAnimations ? card.getAnimations() : []).forEach(function (an) {
        if (an.id === "sh-card") an.cancel();
      });
      var anim = card.animate(
        outward
          ? [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.84)" }]
          : [{ opacity: 0, transform: "scale(0.84)" }, { opacity: 1, transform: "none" }],
        { duration: outward ? 220 : 280, easing: outward ? "ease-in" : "ease-out", fill: "both" }
      );
      anim.id = "sh-card";
    });
  }

  function sizeMap() {
    if (!mapField) return;
    var width = mapField.clientWidth;
    if (width < 40) {
      var main = document.querySelector("main");
      width = (main && main.clientWidth) || 640;
    }
    var full = Math.max(640, Math.round(Math.max(280, width) * 100 / 120));
    var height = Math.round(full / 2);
    var phone = window.Shared && Shared.isPhone();
    var tablet = window.Shared && Shared.isTablet();
    if (phone) height = Math.round(height * 1.35);
    else if (!tablet) height = Math.round(height * 1.1);
    mapField.style.height = height + "px";
  }

  function onMapResize() {
    if (view !== "map" || !mapField) return;
    sizeMap();
    if (shBasemap) shBasemap.resize();
  }

  function syncMap() {
    if (view !== "map" || !mapField) return;
    ensureDotLayer();
    var matched = [];
    hills.forEach(function (hill) {
      if (typeof hill.lat !== "number" || typeof hill.lon !== "number") return;
      if (onMap(hill) && isShown(hill)) matched.push(hill);
    });
    var one = query && matched.length === 1 ? matched[0] : null;
    if (!one) {
      lastPan = "";
      mapAimed = "";
    } else {
      lastPan = one.slug;
      if (shBasemap && mapAimed !== one.slug) {
        mapAimed = one.slug;
        panTo(one);
      }
    }
    if (!boundaries) {
      ensureBoundaries().then(function () {
        if (view === "map") syncMap();
      }).catch(function () {});
      syncMock();
      return;
    }
    if (one) {
      paintOutline();
      if (!shBasemap) {
        syncMock();
        return;
      }
      placeKey = placeId();
      didFit = true;
      syncMock();
      return;
    }
    fitPlace();
    syncMock();
  }

  function tearDownMap() {
    cancelMapFade();
    showTip(null);
    outlineWait = false;
    if (shBasemap) {
      shBasemap.remove();
      shBasemap = null;
    }
    if (mapField && mapField.parentNode) mapField.parentNode.removeChild(mapField);
    mapField = null;
    placeKey = "";
    didFit = false;
    lastPan = "";
    mapAimed = "";
    mapZoomTarget = null;
    pinsHeld = false;
  }

  function buildMapField() {
    if (mapField || !grid || !grid.parentNode) return;
    var field = document.createElement("div");
    field.className = "sh-map";
    var zoom = document.createElement("div");
    zoom.className = "sh-map-zoom";
    zoom.setAttribute("role", "group");
    zoom.setAttribute("aria-label", "Map zoom");
    var zin = document.createElement("button");
    zin.type = "button";
    zin.className = "sh-map-zoom-btn";
    zin.setAttribute("aria-label", "Zoom in");
    zin.textContent = "+";
    var zout = document.createElement("button");
    zout.type = "button";
    zout.className = "sh-map-zoom-btn";
    zout.setAttribute("aria-label", "Zoom out");
    zout.textContent = "\u2212";
    zoom.appendChild(zin);
    zoom.appendChild(zout);
    zin.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      stepMapZoom(1);
    });
    zout.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      stepMapZoom(-1);
    });
    var credit = document.createElement("p");
    credit.className = "sh-map-credit";
    credit.textContent = "\u00a9 OpenStreetMap";
    field.appendChild(zoom);
    field.appendChild(credit);
    grid.parentNode.insertBefore(field, grid.nextSibling);
    mapField = field;
    sizeMap();
    var pressX = 0;
    var pressY = 0;
    var pressMoved = false;
    field.addEventListener("pointerdown", function (e) {
      if (e.target.closest && e.target.closest(".sh-map-zoom")) return;
      pressX = e.clientX;
      pressY = e.clientY;
      pressMoved = false;
    });
    field.addEventListener("pointermove", function (e) {
      if (Math.hypot(e.clientX - pressX, e.clientY - pressY) > 8) pressMoved = true;
      if (e.pointerType === "touch") return;
      showTip(dotUnder(e.clientX, e.clientY));
    });
    field.addEventListener("pointerleave", function () { showTip(null); });
    field.addEventListener("click", function (e) {
      if (pressMoved) return;
      if (e.target.closest && e.target.closest(".sh-map-zoom")) return;
      var dot = dotUnder(e.clientX, e.clientY);
      if (!dot) return;
      e.preventDefault();
      showTip(null);
      var box = dot.getBoundingClientRect ? dot.getBoundingClientRect() : { left: dot.x, top: dot.y, width: dot.w || 8, height: dot.h || 8 };
      showHill(dot.slug || (dot.dataset && dot.dataset.slug), rectBox(box));
    });
    if (!mapResizeBound) {
      mapResizeBound = true;
      window.addEventListener("resize", onMapResize);
    }
  }

  function mountBasemap() {
    if (!mapField || shBasemap || !window.maplibregl) return;
    var field = mapField;
    var el = document.createElement("div");
    el.className = "sh-map-tiles";
    el.setAttribute("aria-hidden", "true");
    field.insertBefore(el, field.firstChild);
    var token = {};
    field._shToken = token;
    loadPositron().then(function (style) {
      if (field._shToken !== token || !field.isConnected) return;
      var map = new maplibregl.Map({
        container: el,
        style: JSON.parse(JSON.stringify(style)),
        bounds: openingBounds(),
        fitBoundsOptions: { padding: 36, animate: false },
        interactive: true,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        fadeDuration: 0,
        preserveDrawingBuffer: true,
        failIfMajorPerformanceCaveat: false
      });
      if (map.touchZoomRotate) map.touchZoomRotate.disableRotation();
      if (map.dragRotate) map.dragRotate.disable();
      if (map.keyboard) map.keyboard.disable();
      shBasemap = map;
      map.on("load", function () {
        if (field._shToken !== token) return;
        map.resize();
        syncMap();
        revealMap();
      });
      map.on("move", function () {
        showTip(null);
      });
      map.on("moveend", syncMock);
    }).catch(function () {
      if (field._shToken === token) revealMap();
    });
  }

  function enterMap() {
    if (view === "map") return;
    view = "map";
    placeKey = "";
    didFit = false;
    lastPan = "";
    mapAimed = "";
    fadeCards(true);
    syncMapButton();
    syncMock();
    var token = ++mapToken;
    window.setTimeout(function () {
      if (token !== mapToken || view !== "map" || !grid) return;
      grid.classList.add("sh-held");
    }, 220);
    buildMapField();
    Promise.all([
      ensureMapLibre(),
      ensureBoundaries().catch(function () { return null; })
    ]).then(function () {
      if (token !== mapToken || view !== "map" || !mapField) return;
      mountBasemap();
    }).catch(function () {
      if (token !== mapToken || view !== "map") return;
      leaveMap(false);
    });
  }

  function leaveMap(animate) {
    if (view !== "map" && !mapField) return;
    pinToken += 1;
    pinsHeld = false;
    view = "grid";
    mapToken += 1;
    var finish = function () {
      tearDownMap();
      if (grid) grid.classList.remove("sh-held");
      syncMapButton();
      if (animate !== false) fadeCards(false);
      syncMock();
    };
    if (animate !== false && mapField) window.setTimeout(finish, 180);
    else finish();
  }

  var mapBtn = document.getElementById("sh-map-btn");
  if (mapBtn) {
    mapBtn.addEventListener("click", function () {
      if (view === "map") leaveMap(true);
      else enterMap();
    });
  }

  function useAllRegions() {
    if (province === "all" && region === "all") return;
    rememberPlace();
    province = "all";
    region = "all";
    setPressed();
  }

  var find = document.querySelector(".sh-find");
  if (find) {
    find.addEventListener("focus", function () {
      useAllRegions();
      apply(false);
    });
    find.addEventListener("click", function () {
      useAllRegions();
      apply(false);
    });
    find.addEventListener("input", function () {
      useAllRegions();
      query = fold(find.value).trim();
      apply(false);
    });
  }

  if (tags) {
    tags.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest(".sh-tag") : null;
      if (!btn) return;
      if (btn.id === "sh-popular-btn") {
        popular = !popular;
        setPressed();
        apply(false);
        return;
      }
      var nextCountry = btn.getAttribute("data-sh-country");
      if (nextCountry) {
        if (nextCountry !== countryNow()) {
          rememberPlace();
          if (nextCountry === "all") {
            province = "all";
            region = "all";
          } else if (nextCountry === "us") {
            province = "us";
            region = usaRegion || "all";
          } else if (nextCountry === "eu") {
            province = "eu";
            region = euRegion || "all";
          } else {
            province = canadaProvince || "ca";
            region = province === "ca" ? "all" : (canadaRegion || "all");
          }
        }
        setPressed();
        loadPlace(function () {
          apply(false);
          requestAnimationFrame(syncStroke);
        });
        return;
      }
      var nextProvince = btn.getAttribute("data-sh-province");
      if (nextProvince) {
        province = nextProvince;
        region = "all";
        if (province !== "all" && province !== "us" && province !== "eu") {
          canadaProvince = province;
          canadaRegion = "all";
        }
        setPressed();
        loadPlace(function () {
          apply(false);
          requestAnimationFrame(syncStroke);
        });
        return;
      }
      var nextType = btn.getAttribute("data-sh-type");
      if (nextType) {
        kind = nextType === kind ? "all" : nextType;
        setPressed();
        apply(false);
        return;
      }
      var id = btn.getAttribute("data-sh-region") || "all";
      region = (id === region && id !== "all") ? "all" : id;
      if (province === "us") usaRegion = region;
      else if (province === "eu") euRegion = region;
      else if (province !== "all") canadaRegion = region;
      setPressed();
      loadPlace(function () {
        apply(false);
        requestAnimationFrame(syncStroke);
      });
    });
  }

  if (grid) {
    grid.addEventListener("click", function (e) {
      var card = e.target.closest ? e.target.closest(".sh-hill") : null;
      if (!card) return;
      e.preventDefault();
      var svg = card.querySelector("svg");
      showHill(card.id, rectBox(svg ? svg.getBoundingClientRect() : card.getBoundingClientRect()));
    });
  }

  function showHill(slug, origin) {
    var y = window.scrollY;
    scrollHold = y;
    pendingFrom = origin || null;
    var want = "#" + slug;
    if (location.hash !== want) history.pushState(null, "", location.pathname + location.search + want);
    window.scrollTo(window.scrollX, y);
    syncFromHash(false);
  }

  window.addEventListener("hashchange", function () { syncFromHash(view !== "map"); });
  window.addEventListener("popstate", function () {
    scrollHold = window.scrollY;
    syncFromHash(false);
  });
  var CART_KEY = "shDemoCart";
  var SIZES = [
    { kind: "5x5", label: "5 x 5 in" },
    { kind: "10x10", label: "10 x 10 in" },
    { kind: "12x12", label: "12 x 12 in" },
    { kind: "20x20", label: "20 x 20 in" }
  ];

  function priceFor(kind) {
    var prices = window.SH_PRINTS && window.SH_PRINTS.prices;
    if (!prices || !Object.prototype.hasOwnProperty.call(prices, kind)) return null;
    return typeof prices[kind] === "number" ? prices[kind] : null;
  }

  function money(amount) {
    if (typeof amount !== "number") return "Price TBD";
    var cur = (window.SH_PRINTS && window.SH_PRINTS.currency) || "CAD";
    var num = amount % 1 === 0 ? String(amount) : amount.toFixed(2);
    return "$" + num + " " + cur;
  }

  function readCart() {
    try {
      var raw = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (item) { return item && item.kind && item.slug; });
    } catch (e) {
      return [];
    }
  }

  function writeCart(items) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (e) {}
    renderCart();
  }

  function bumpCart() {
    Array.prototype.forEach.call(document.querySelectorAll(".sh-cart-n"), function (node) {
      node.classList.remove("sh-bump");
      void node.offsetWidth;
      node.classList.add("sh-bump");
    });
  }

  function addHill(hill) {
    if (!hill) return;
    var items = readCart();
    var found = null;
    items.forEach(function (item) { if (item.slug === hill.slug) found = item; });
    if (found) found.qty = (found.qty || 1) + 1;
    else items.push({ key: hill.slug, slug: hill.slug, name: hill.name || "Unnamed hill", kind: "5x5", label: "5 x 5 in", qty: 1 });
    writeCart(items);
    bumpCart();
  }

  function renderCart() {
    var items = readCart();
    var n = items.reduce(function (sum, item) { return sum + (item.qty || 1); }, 0);
    Array.prototype.forEach.call(document.querySelectorAll(".sh-cart-n"), function (node) {
      node.textContent = String(n);
    });
    var panel = document.getElementById("sh-cart-panel");
    if (!panel) return;
    panel.textContent = "";
    var title = document.createElement("h2");
    title.textContent = "Cart";
    panel.appendChild(title);
    if (!items.length) {
      var empty = document.createElement("p");
      empty.className = "sh-cart-empty";
      empty.textContent = "Cart is empty";
      panel.appendChild(empty);
      return;
    }
    var list = document.createElement("ul");
    list.className = "sh-cart-list";
    var sum = 0;
    items.forEach(function (item) {
      var li = document.createElement("li");
      var info = document.createElement("div");
      var name = document.createElement("div");
      name.textContent = item.name + (item.qty > 1 ? " × " + item.qty : "");
      var select = document.createElement("select");
      select.className = "sh-cart-size";
      select.setAttribute("aria-label", "Size for " + item.name);
      SIZES.forEach(function (size) {
        var opt = document.createElement("option");
        opt.value = size.kind;
        opt.textContent = size.label + " — Price TBD";
        select.appendChild(opt);
      });
      var digital = document.createElement("option");
      digital.value = "digital";
      digital.textContent = "Digital download — " + money(priceFor("digital"));
      select.appendChild(digital);
      if (select.querySelector("option[value='" + item.kind + "']")) select.value = item.kind;
      select.addEventListener("change", function (e) {
        e.stopPropagation();
        var next = select.value;
        var rows = readCart();
        rows.forEach(function (row) {
          if (row.key !== item.key) return;
          row.kind = next;
          if (next === "digital") row.label = "Digital download";
          else {
            var size = SIZES.filter(function (s) { return s.kind === next; })[0];
            row.label = size ? size.label : next;
          }
        });
        writeCart(rows);
      });
      var amount = priceFor(item.kind);
      var price = document.createElement("div");
      price.textContent = money(amount);
      if (typeof amount === "number") sum += amount * (item.qty || 1);
      info.appendChild(name);
      info.appendChild(select);
      info.appendChild(price);
      var remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.addEventListener("click", function (e) {
        e.stopPropagation();
        writeCart(readCart().filter(function (row) { return row.key !== item.key; }));
      });
      li.appendChild(info);
      li.appendChild(remove);
      list.appendChild(li);
    });
    panel.appendChild(list);
    var sub = document.createElement("p");
    sub.className = "sh-cart-sub";
    sub.textContent = "Subtotal " + money(sum);
    panel.appendChild(sub);
  }

  function toggleCart(force) {
    var panel = document.getElementById("sh-cart-panel");
    if (!panel) return;
    var open = force == null ? panel.hidden : !!force;
    panel.hidden = !open;
    Array.prototype.forEach.call(document.querySelectorAll(".sh-cart-btn"), function (btn) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  function printsOn() {
    return !!(window.SH_PRINTS && window.SH_PRINTS.enabled === true);
  }

  function ensureCart() {
    if (!printsOn()) return;
    if (!document.getElementById("sh-cart-panel")) {
      var panel = document.createElement("div");
      panel.id = "sh-cart-panel";
      panel.className = "sh-cart-panel";
      panel.hidden = true;
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-label", "Cart");
      document.body.appendChild(panel);
      document.addEventListener("click", function (e) {
        var btn = e.target.closest && e.target.closest(".sh-cart-btn");
        if (btn) {
          e.preventDefault();
          e.stopPropagation();
          toggleCart();
          return;
        }
        if (e.target.closest && e.target.closest("#sh-cart-panel")) return;
        toggleCart(false);
      });
    }
    renderCart();
  }

  function mockCardSvg(hill) {
    var card = hill && hill.el;
    var svg = drawingSvg(hill);
    svg.setAttribute("class", "sh-card sh-print");
    var shift = fitArt(svg, DRAW, hill && hill._bounds, hill);
    ensurePlanFrame(svg, shift);
    writeCaption(svg, hill);
    var raised = stackWanted(hill);
    var art = raised ? frontalArt(hill) : "";
    if (card && card._contourLines) paintContours(svg, card._contourLines, shift, raised && !art, card._treeWash, card._treeBands);
    if (raised && art) {
      mountFrontal(svg, art, hill);
      setPlanHidden(svg, true, hill);
    }
    writeMapCredit(svg, hill, DRAW);
    return svg;
  }

  function setFramed(lb, on) {
    if (!lb) return;
    var track = lb.querySelector(".sh-track");
    lb.classList.toggle("sh-framed", !!on);
    var mock = lb.querySelector(".sh-mock");
    if (mock) {
      mock.classList.toggle("sh-on", !!on);
      mock.setAttribute("aria-pressed", on ? "true" : "false");
    }
    if (!track) return;
    track.style.transition = "transform 400ms ease-out";
    track.style.transform = on ? "translateX(-50%)" : "translateX(0)";
  }

  function mountShopLink(hill) {
    var url = hill && hill.slug && SHOP_PRODUCT_URLS[hill.slug];
    if (!url) return null;
    var a = document.createElement("a");
    a.className = "sh-tag sh-shop-link";
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "Buy a print";
    a.addEventListener("click", function (e) {
      e.stopPropagation();
    });
    return a;
  }

  function mountCartAdd(hill) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sh-cart-add";
    btn.setAttribute("aria-label", "Add to cart");
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1.2 8H8.2L6 7z"/><path d="M6 7 4.6 4H2"/><circle cx="9" cy="18.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="18.5" r="1.1" fill="currentColor" stroke="none"/><path d="M17.2 5.2h3.6M19 3.4v3.6"/></svg>';
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      addHill(hill);
    });
    return btn;
  }

  function mountEdges(lb, stage) {
    function arrow(cls, label, framed) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sh-edge " + cls;
      btn.setAttribute("aria-label", label);
      btn.innerHTML = framed
        ? '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M9 2 L3 10 L9 18" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        : '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="M3 2 L9 10 L3 18" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      btn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        e.stopPropagation();
      });
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        setFramed(lb, framed);
      });
      return btn;
    }
    stage.appendChild(arrow("sh-edge-next", "Show framed print", true));
    stage.appendChild(arrow("sh-edge-prev", "Show print", false));
    var coarse = window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches;
    if (coarse) {
      stage.classList.add("sh-touch-hint");
      window.setTimeout(function () { stage.classList.remove("sh-touch-hint"); }, 1000);
    }
  }

  function fitFrameArt(lb) {
    if (!lb) return;
    var art = lb.querySelector(".sh-frame-art");
    if (!art) return;
    var w = art.clientWidth;
    if (!(w > 8)) return;
    art.style.height = w.toFixed(1) + "px";
    var svg = art.querySelector("svg");
    if (!svg) return;
    svg.style.width = "100%";
    svg.style.height = "100%";
    svg.setAttribute("width", String(Math.round(w)));
    svg.setAttribute("height", String(Math.round(w)));
    var plain = lb.querySelector(".sh-slide-plain svg");
    var fw = svg.clientWidth;
    var pw = plain ? plain.clientWidth : 0;
    if (fw > 8 && pw > 8) svg.style.setProperty("--sh-frame-scale", (fw / pw).toFixed(4));
  }

  function bindDrag(lb, stage) {
    var drag = null;
    stage.addEventListener("dragstart", function (e) { e.preventDefault(); });
    stage.addEventListener("pointerdown", function (e) {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      var w = stage.clientWidth || 1;
      drag = {
        id: e.pointerId,
        x0: e.clientX,
        y0: e.clientY,
        lastX: e.clientX,
        lastT: performance.now(),
        vx: 0,
        w: w,
        base: lb.classList.contains("sh-framed") ? -w : 0,
        active: false
      };
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    });
    stage.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0;
      var dy = e.clientY - drag.y0;
      var now = performance.now();
      var dt = now - drag.lastT;
      if (dt >= 16) {
        drag.vx = (e.clientX - drag.lastX) / dt;
        drag.lastX = e.clientX;
        drag.lastT = now;
      }
      if (!drag.active) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        }
        drag.active = true;
        stage.classList.add("sh-dragging");
      }
      e.preventDefault();
      var x = Math.max(-drag.w, Math.min(0, drag.base + dx));
      var track = stage.querySelector(".sh-track");
      if (!track) return;
      track.style.transition = "none";
      track.style.transform = "translateX(" + x.toFixed(1) + "px)";
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var info = drag;
      drag = null;
      stage.classList.remove("sh-dragging");
      if (!info.active) return;
      var dx = e.clientX - info.x0;
      var towardFrame = info.base === 0;
      var progress = towardFrame ? -dx / info.w : dx / info.w;
      var flick = Math.abs(dx) > 18 && (towardFrame ? info.vx < -0.45 : info.vx > 0.45);
      var snap = progress > 0.25 || flick;
      setFramed(lb, towardFrame ? snap : !snap);
    }
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);
  }

  function setPlanHidden(svg, hidden, hill) {
    if (!svg) return;
    var forcedBowl = bowlForcedOn(hill);
    Array.prototype.forEach.call(svg.querySelectorAll(".sh-contours, .sh-run, .sh-lift"), function (node) {
      // The caption key uses the same run and lift classes as the plan drawing.
      // Hiding those would blank the coloured swatches in bird's eye view.
      if (node.closest && node.closest(".sh-caption")) return;
      if (hidden) {
        node.setAttribute("display", "none");
        // Forced-on bowls (Arapahoe Back Side, Stevens Pass Mill Valley):
        // .sh-bowl-on .sh-bowl { display: inline } overrides the presentation
        // attribute, so the plan bowl layer would show in bird's-eye.
        if (forcedBowl && node.classList && node.classList.contains("sh-bowl")) {
          node.style.setProperty("display", "none", "important");
        }
      } else {
        node.removeAttribute("display");
        if (forcedBowl && node.style) node.style.removeProperty("display");
      }
    });
  }

  function clearFrontal(svg) {
    if (!svg) return;
    var old = svg.querySelector(".sh-frontal");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var plate = svg.querySelector(".sh-frontal-plate");
    if (plate && plate.parentNode) plate.parentNode.removeChild(plate);
    Array.prototype.forEach.call(svg.querySelectorAll("clipPath.sh-tree-clip-path, clipPath.sh-frontal-clip-path"), function (node) {
      if (node.parentNode) node.parentNode.removeChild(node);
    });
  }

  function mountFrontal(svg, markup, hill) {
    clearFrontal(svg);
    if (!svg || !markup) return;
    var doc = new DOMParser().parseFromString(markup, "image/svg+xml");
    var art = doc.querySelector(".sh-frontal-art");
    if (!art) return;
    var g = document.createElementNS(NS, "g");
    g.setAttribute("class", "sh-frontal");
    // The frontal file is already fitted to the caption band. Mounting it
    // 1:1 lets the topo meet the card edge; the old 0.88 scale left a white
    // gutter between the drawing and the dark lightbox.
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    Array.prototype.forEach.call(art.childNodes, function (node) {
      if (node.nodeType === 1) g.appendChild(document.importNode(node, true));
    });
    var trees = g.querySelector(".sh-frontal-trees");
    if (trees) clipFrontalTrees(svg, trees);
    if (trees && hill) applyFrontalTreeMultiplier(g, hill.slug);
    var cap = svg.querySelector(".sh-caption");
    if (cap) {
      svg.insertBefore(g, cap);
      var plate = document.createElementNS(NS, "rect");
      plate.setAttribute("class", "sh-frontal-plate");
      plate.setAttribute("x", "0");
      plate.setAttribute("y", String(DRAW));
      plate.setAttribute("width", String(SQUARE));
      plate.setAttribute("height", String(BAND));
      plate.setAttribute("fill", "#fff");
      cap.insertBefore(plate, cap.firstChild);
    } else svg.appendChild(g);
    clipFrontalSheet(svg, g);
    if (hill && hill._treesOn) ensureTreeWash(hill);
    var credit = svg.querySelector(".sh-map-credit");
    if (credit) svg.appendChild(credit);
  }

  function paintPlan(svg, hill, lines, shift) {
    clearFrontal(svg);
    setPlanHidden(svg, false, hill);
    if (lines && shift) paintContours(svg, lines, shift, false, hill && hill.el && hill.el._treeWash, hill && hill.el && hill.el._treeBands);
    if (svg && hill) svg.classList.toggle("sh-trees-on", !!hill._treesOn);
    if (svg && hill) svg.classList.toggle("sh-bowl-on", !!hill._bowlOn);
  }

  function paintRaised(svg, hill, lines, shift) {
    if (lines && shift) paintContours(svg, lines, shift, false, hill && hill.el && hill.el._treeWash, hill && hill.el && hill.el._treeBands);
    mountFrontal(svg, frontalArt(hill), hill);
    setPlanHidden(svg, true, hill);
    if (svg && hill) svg.classList.toggle("sh-trees-on", !!hill._treesOn);
    if (svg && hill) svg.classList.toggle("sh-bowl-on", !!hill._bowlOn);
  }

  function ensureFrontal(hill, done) {
    if (!hill) {
      done();
      return;
    }
    var url = frontalUrl(hill);
    hill._frontalCache = hill._frontalCache || {};
    hill._frontalFail = hill._frontalFail || {};
    if (hill._frontalCache[url] || hill._frontalFail[url]) {
      done();
      return;
    }
    if (hill._frontalLoadingUrl === url) {
      (hill._frontalWait = hill._frontalWait || []).push(done);
      return;
    }
    hill._frontalLoadingUrl = url;
    fetch(url).then(function (res) {
      if (!res.ok) throw new Error("frontal");
      return res.text();
    }).then(function (text) {
      if (text.indexOf("sh-frontal-art") < 0) throw new Error("frontal");
      hill._frontalCache[url] = text;
    }).catch(function () {
      hill._frontalFail[url] = true;
    }).then(function () {
      if (hill._frontalLoadingUrl === url) hill._frontalLoadingUrl = "";
      done();
      (hill._frontalWait || []).splice(0).forEach(function (fn) { fn(); });
    });
  }

  function applyStack(hill) {
    var card = hill && hill.el;
    var lb = document.getElementById("sh-lb");
    function paint() {
      var on = stackWanted(hill);
      var url = frontalUrl(hill);
      var art = on ? frontalArt(hill) : "";
      var failed = on && hill._frontalFail && hill._frontalFail[url];
      if (lb && card && lb._card === card && lb._svg && lb._shift) {
        if (on && art) paintRaised(lb._svg, hill, card._contourLines, lb._shift);
        else if (failed && card._contourLines) {
          clearFrontal(lb._svg);
          setPlanHidden(lb._svg, false, hill);
          paintContours(lb._svg, card._contourLines, lb._shift, true, card._treeWash, card._treeBands);
        } else if (!on) paintPlan(lb._svg, hill, card._contourLines, lb._shift);
      }
      if (card) refreshMockArt(card);
      if (lb && card && lb._card === card && lb._syncSide) lb._syncSide();
    }
    if (stackWanted(hill) && !frontalArt(hill) && !(hill._frontalFail && hill._frontalFail[frontalUrl(hill)])) {
      ensureFrontal(hill, paint);
    } else paint();
  }

  var TREE_SLUGS = {
    "whistler-blackcomb": 1,
    "lake-louise-ski-area": 1,
    "big-white-ski-resort": 1,
    "banff-sunshine-village": 1,
    "sun-peaks-resort": 1,
    "revelstoke-mountain-resort": 1,
    "fernie-alpine-resort": 1,
    "silver-star-mountain-resort": 1,
    "kicking-horse-resort": 1,
    "red-mountain-resort": 1,
    "panorama-mountain-resort": 1,
    "cypress-mountain": 1,
    "grouse-mountain": 1,
    "whitewater-ski-resort": 1,
    "marmot-basin": 1,
    "mount-washington-alpine-resort": 1,
    "nakiska": 1,
    "kimberley-alpine-resort": 1,
    "castle-mountain-resort": 1,
    "apex-mountain-resort": 1,
    "mt-bachelor": 1
  };

  var TREE_OVERLAY_SLUGS = {
    "3-zinnen-dolomites-dobbiaco-san-candido-braies-sesto-alta-pusteria": 1,
    "4-vallees-verbier-la-tzoumaz-nendaz-veysonnaz-thyon": 1,
    "49-north-mountain-resort": 1,
    "99-mile-recreation-trails": 1,
    "adelboden-lenk": 1,
    "afton-alps": 1,
    "aletsch-arena": 1,
    "allison-chinook-cross-country-ski-trails-crowsnest-pass": 1,
    "alpe-d-huez-grand-domaine": 1,
    "alpine-ski-club": 1,
    "alpine-valley": 1,
    "alpine-valley-resort": 1,
    "alpine-valley-ski-area": 1,
    "alta-badia": 1,
    "alta-sierra-ski-resort": 1,
    "andermatt-disentis-sedrun": 1,
    "angel-fire-resort": 1,
    "antelope-butte": 1,
    "anthony-lakes-mountain-resort": 1,
    "antoine-mountain": 1,
    "anzere": 1,
    "apex-mountain-resort": 1,
    "appalachian-mountain-ski-area": 1,
    "aprica": 1,
    "arabba": 1,
    "aramon-cerler": 1,
    "arapahoe-basin": 1,
    "are": 1,
    "areches-beaufort": 1,
    "argyll-park": 1,
    "arizona-snowbowl": 1,
    "arosa-lenzerheide": 1,
    "artesina": 1,
    "ascutney-outdoors": 1,
    "asessippi-ski-area-and-resort": 1,
    "aspen-heights": 1,
    "aspen-highlands": 1,
    "aspen-mountain": 1,
    "aspen-snowmass": 1,
    "attitash-mountain-resort": 1,
    "auron": 1,
    "ausblick-ski-hill": 1,
    "avoriaz": 1,
    "ax-3-domaines": 1,
    "axamer-lizum-muttereralm": 1,
    "bad-kleinkirchheim": 1,
    "badger-mountain-ski-area": 1,
    "badger-pass-ski-area": 1,
    "baker-mountain-ski-area": 1,
    "bald-mountain-ski-area": 1,
    "banff-sunshine-village": 1,
    "bansko": 1,
    "bear-canyon": 1,
    "bear-creek-mountain-resort-ski-slopes": 1,
    "bear-mountain": 1,
    "bear-mountain-nordic-ski-trails": 1,
    "bear-mountain-ski-hill": 1,
    "bear-paw-ski-bowl": 1,
    "bear-valley": 1,
    "beartown-ski-area": 1,
    "beaver-creek": 1,
    "beaver-mountain": 1,
    "beaver-valley": 1,
    "beech-mountain-resort": 1,
    "belalp": 1,
    "belle-neige": 1,
    "belleayre-mountain-ski-center": 1,
    "bellows-falls-ski-tow": 1,
    "belvedere-col-rodella-passo-pordoi": 1,
    "ben-eoin": 1,
    "berkshire-east-ski-resort": 1,
    "big-bam": 1,
    "big-bar-cross-country-ski-trails-2": 1,
    "big-bear-ski-resort": 1,
    "big-boulder-ski-resort-area": 1,
    "big-creek-ski-area": 1,
    "big-moose-mountain-ski-area": 1,
    "big-powderhorn-mountain-resort": 1,
    "big-rock-mountain": 1,
    "big-sky-resort": 1,
    "big-white-ski-resort": 1,
    "birchwood-trail-system": 1,
    "bittersweet": 1,
    "black-jack-ski-club": 1,
    "black-mountain": 1,
    "black-mountain-of-maine": 1,
    "black-river-basin": 1,
    "blacktail-mountain-ski-area": 1,
    "blizzard-mountain": 1,
    "blue-hills-ski-area": 1,
    "blue-knob": 1,
    "blue-mountain-resort": 1,
    "blue-mountain-ski-resort": 1,
    "bluewood": 1,
    "bogus-basin-mountain-recreation-area": 1,
    "bolton-valley-resort": 1,
    "boreal-mountain-resort": 1,
    "bormio-ski": 1,
    "borovets": 1,
    "boston-mills-ski-resort": 1,
    "bottineau-winter-park": 1,
    "bousquet-mountain": 1,
    "boyce-park-ski-area": 1,
    "boyne-highlands-resort": 1,
    "boyne-mountain": 1,
    "brandnertal-brand-burserberg": 1,
    "brandywine-ski-resort": 1,
    "brantling-ski-slopes": 1,
    "brattleboro-ski-hill": 1,
    "breckenridge": 1,
    "bretton-woods-ski-area": 1,
    "brevent-flegere-chamonix": 1,
    "brian-head-resort": 1,
    "bridger-bowl": 1,
    "brighton-resort": 1,
    "brimacombe": 1,
    "bristol-mountain-ski-resort": 1,
    "bromley-mountain-ski-resort": 1,
    "bromont-montagne-d-experience": 1,
    "bruce-mound-winter-sports-area": 1,
    "brundage-mountain": 1,
    "bryce-resort": 1,
    "buck-hill": 1,
    "buena-vista-ski-area": 1,
    "buffalo-ski-club": 1,
    "bukowina": 1,
    "bulkley-valley-nordic-centre": 1,
    "bull-mountain-ski-trail-recreation-site": 1,
    "burke-mountain-resort": 1,
    "buttermilk": 1,
    "bydalsfjallen": 1,
    "caberfae-peaks": 1,
    "calabogie-peaks": 1,
    "caledon-ski-club": 1,
    "caledonia-nordic-ski-center": 1,
    "camden-snow-bowl": 1,
    "camelback-mountain-resort": 1,
    "camp-10": 1,
    "camp-ethan-allen": 1,
    "camp-fortune": 1,
    "camp-mercier": 1,
    "campgaw-mountain-ski-area": 1,
    "campiglio-dolomiti-di-brenta": 1,
    "campton-mountain": 1,
    "camrose-nordic-centre": 1,
    "canaan-valley-ski-resort": 1,
    "candy-mountain-ski-area": 1,
    "canmore-nordic-centre": 1,
    "cannon-mountain": 1,
    "cannonsburg-ski-area": 1,
    "canyon-ski-resort-ski-red-deer": 1,
    "cascade-mountain": 1,
    "castle-mountain-resort": 1,
    "cataloochee-ski-area": 1,
    "catamount-mountain-resort": 1,
    "cazenovia-ski-club": 1,
    "cedar-pass": 1,
    "centre-de-ski-le-relais": 1,
    "centre-de-ski-mont-bechervaise": 1,
    "centre-dexcellence-acrobatique-de-val-saint-come": 1,
    "champery-les-crosets-champoussin-morgins": 1,
    "chamrousse": 1,
    "chapman-hill-recreation-area": 1,
    "chaserrugg-alt-st-johann": 1,
    "cherry-peak-ski-area": 1,
    "chestnut-mountain-resort": 1,
    "china-peak-mountain-resort": 1,
    "china-ridge-trails": 1,
    "chipmunk-ski-hill": 1,
    "christie-mountain-ski-area": 1,
    "christmas-mountain": 1,
    "claviere": 1,
    "clearwater-demonstration-forest-recreation-site": 1,
    "clearwater-ski-hill": 1,
    "cloudmont-ski-hill": 1,
    "cochran-s-ski-area": 1,
    "cockaigne-ski-resort": 1,
    "coffee-mill": 1,
    "cooper-spur-ski-area": 1,
    "copper-mountain": 1,
    "coppervale": 1,
    "cortina-d-ampezzo": 1,
    "cortina-tofane": 1,
    "corviglia": 1,
    "cottonwood-butte-ski-hill": 1,
    "courchevel": 1,
    "courmayeur": 1,
    "crabbe-mountain": 1,
    "craigleith-ski-club": 1,
    "cranmore-mountain-resort": 1,
    "cranor-hill-municipal-ski-hill": 1,
    "crans-montana": 1,
    "crescent-hill": 1,
    "crested-butte-mountain-resort": 1,
    "crotched-mountain-ski-ride": 1,
    "crystal-mountain-michigan": 1,
    "crystal-mountain-washington": 1,
    "crystal-ridge-rock-snowpark": 1,
    "crystella-ski-hill": 1,
    "cuchara-mountain-resort": 1,
    "cypress-mountain": 1,
    "dakota-ridge-recreation-site": 1,
    "damuls": 1,
    "dartmouth-skiway": 1,
    "dawn-mountain-nordic": 1,
    "deer-mountain-village": 1,
    "deer-valley-resort": 1,
    "detroit-mountain": 1,
    "devil-s-elbow": 1,
    "devil-s-glen-country-club": 1,
    "devil-s-head-ski-area": 1,
    "devoluy": 1,
    "devon": 1,
    "diamond-peak": 1,
    "discovery-ski-area": 1,
    "disentis-muster": 1,
    "dodge-ridge-ski-area": 1,
    "domaine-skiable-chamrousse": 1,
    "domaine-skiable-valberg": 1,
    "donner-ski-ranch": 1,
    "double-h-ranch-hidden-valley": 1,
    "drayton-valley": 1,
    "drei-zinnen-tre-cime-drei-zinnen-tre-cime": 1,
    "dry-hill-ski-area": 1,
    "duck-mountain-provincial-park-cross-country-ski-trails": 1,
    "dutch-henry-ski-hill": 1,
    "eagle-point": 1,
    "eagle-rock-ski-resort": 1,
    "eastlink-park": 1,
    "echo-mountain": 1,
    "echo-valley-ski-area": 1,
    "edmonton-ski-club": 1,
    "eldora": 1,
    "elk-mountain-ski-resort": 1,
    "emery-park": 1,
    "espace-diamant": 1,
    "espace-haute-maurienne-vanoise": 1,
    "espace-liberte": 1,
    "espace-lumiere": 1,
    "estacio-d-esqui-baqueira-beret": 1,
    "estacion-de-esqui-y-montana-de-sierra-nevada": 1,
    "evasion-mont-blanc": 1,
    "fairmont-hot-springs": 1,
    "fairview-ski-hill": 1,
    "ferguson-ridge-ski-area": 1,
    "fernie-alpine-resort": 1,
    "fernie-golf-course": 1,
    "flachau": 1,
    "flumserberg": 1,
    "folgaria-area-sciistica-folgaria": 1,
    "folgarida-marilleva": 1,
    "foothills-cross-country-ski-trails": 1,
    "foret-blanche-vars-risoul": 1,
    "formigal": 1,
    "fort-nelson-demonstration-forest-recreation-site": 1,
    "fortress-mountain-resort": 1,
    "four-lakes-village": 1,
    "fox-hill-ski-area": 1,
    "freesports-arena-dachstein-krippenstein": 1,
    "frost-fire-park": 1,
    "galibier-thabor": 1,
    "georgian-peaks-club": 1,
    "giants-ridge-resort": 1,
    "goldbar-park-including-goldstick-park-riverside-golf-course-and-capilano-park": 1,
    "gore-mountain": 1,
    "granby-ranch": 1,
    "grand-targhee-resort": 1,
    "grand-tourmalet": 1,
    "grandvalira": 1,
    "granite-gorge-ski-area": 1,
    "granite-peak-ski-area": 1,
    "great-bear-recreation-park": 1,
    "great-divide-ski-area": 1,
    "greek-peak-mountain-resort": 1,
    "green-mountain": 1,
    "grindelwald-first": 1,
    "grindelwald-wengen-kleine-scheidegg-mannlichen": 1,
    "groarltal-dorfgastein": 1,
    "grouse-mountain": 1,
    "gstaad-saanen-rougemont": 1,
    "gunstock-recreation-area": 1,
    "gwynne-valley": 1,
    "hallis-lake-ski-trails": 1,
    "harper-mountain": 1,
    "hart-highlands": 1,
    "hatley-pointe": 1,
    "heavenly-mountain-resort": 1,
    "heiliger-huegel-ski-club": 1,
    "hemsedal-skisenter": 1,
    "hermon-mountain": 1,
    "hesperus-ski-area": 1,
    "hickory-hills": 1,
    "hickory-ski-center": 1,
    "hidden-valley": 1,
    "hidden-valley-resort": 1,
    "hidden-valley-ski-resort": 1,
    "hinterstoder": 1,
    "hintertuxer-gletscher": 1,
    "hinton-nordic-centre": 1,
    "hochkonig": 1,
    "hochoetz-kuhtai": 1,
    "hochzillertal-hochfugen": 1,
    "hogadon-basin-ski-area": 1,
    "holiday-mountain": 1,
    "holiday-mountain-ny": 1,
    "holiday-valley": 1,
    "holimont": 1,
    "homewood-ski-area": 1,
    "hoodoo-ski-area": 1,
    "horseshoe-valley-resort": 1,
    "hudson-bay-mountain": 1,
    "hudson-s-hope-portage-mountain": 1,
    "huff-hills-ski-resort": 1,
    "hunt-hollow-ski-club": 1,
    "hunter-mountain": 1,
    "hurricane-ridge": 1,
    "hyland-hills-ski-area": 1,
    "isola-2000": 1,
    "jack-frost-mountain-resort": 1,
    "jackson-hole-mountain-resort": 1,
    "jasna-low-tatras": 1,
    "jay-peak-resort": 1,
    "jiminy-peak-resort": 1,
    "june-mountain": 1,
    "kals-matrei": 1,
    "kamiskotia": 1,
    "kananaskis-lakes-cross-country-ski-trails": 1,
    "kanc-recreation-area": 1,
    "kane-valley-cross-country-ski-trails": 1,
    "kaprun-kitzsteinhorn-maiskogel": 1,
    "katschberg-aineck": 1,
    "kelly-canyon-ski-resort": 1,
    "kettlebowl": 1,
    "kewaunee-county-winter-park": 1,
    "keyes-peak-ski-area": 1,
    "keystone": 1,
    "kicking-horse-resort": 1,
    "killington-resort": 1,
    "kimberley-alpine-resort": 1,
    "kinosoo-ridge": 1,
    "kinsmen-park": 1,
    "kirkwood-mountain-resort": 1,
    "kissing-bridge": 1,
    "kitzski": 1,
    "klausberg-skiarena": 1,
    "kleinwalsertal-oberstdorf": 1,
    "kopaonik": 1,
    "kreischberg": 1,
    "kronplatz-plan-de-corones-kronplatz-plan-de-corones": 1,
    "la-clusaz": 1,
    "la-molina": 1,
    "la-plagne": 1,
    "la-rosiere": 1,
    "la-thuile-ski": 1,
    "laax": 1,
    "labrador-mountain": 1,
    "lake-city-ski-hill": 1,
    "lake-louise-ski-area": 1,
    "larch-hills-nordic-ski-trails": 1,
    "latemar-dolomites": 1,
    "laurel-mountain-ski-resort": 1,
    "le-grand-bornand": 1,
    "le-grand-domaine": 1,
    "le-grand-massif": 1,
    "le-lioran": 1,
    "le-massif": 1,
    "le-sauze-1400-le-super-sauze-1700": 1,
    "le-valinouet": 1,
    "leavenworth-ski-hill": 1,
    "lech-zurs": 1,
    "lee-canyon": 1,
    "les-7-laux": 1,
    "les-arcs": 1,
    "les-contamines": 1,
    "les-deux-alpes": 1,
    "les-gets-morzine": 1,
    "les-grands-montets": 1,
    "les-karellis": 1,
    "les-menuires": 1,
    "les-orres": 1,
    "les-portes-du-mont-blanc": 1,
    "les-portes-du-soleil": 1,
    "les-sybelles": 1,
    "les-trois-vallees": 1,
    "levin-hiihtokeskus-levi-ski-resort": 1,
    "liberty-mountain-resort": 1,
    "little-mac": 1,
    "little-prairie-community-forest-ski-trails": 1,
    "little-ski-hill": 1,
    "little-smoky-ski-area": 1,
    "little-switzerland": 1,
    "livigno": 1,
    "loch-lomond": 1,
    "locust-lake-village-ski-hill": 1,
    "log-cabin-cross-country-ski-trails": 1,
    "logan-lake-trails": 1,
    "lonesome-pine-trails": 1,
    "long-lake": 1,
    "lookout-pass": 1,
    "loon-mountain-resort": 1,
    "lost-trail": 1,
    "loup-loup-ski-bowl": 1,
    "loveland-basin-ski-area": 1,
    "loveland-valley-ski-area": 1,
    "lutsen-mountains": 1,
    "lyndon-outing-club": 1,
    "mad-river-glen": 1,
    "mad-river-mountain": 1,
    "madawaska-mountain": 1,
    "magic-mountain-resort": 1,
    "magic-mountain-ski-area": 1,
    "mammoth-mountain": 1,
    "manning-park-resort": 1,
    "manning-ski-hill": 1,
    "mansfield-ski-club": 1,
    "maple-ski-ridge": 1,
    "marble-mountain": 1,
    "mark-arendz-provincial-ski-park-at-brookvale": 1,
    "marmot-basin": 1,
    "marquette-mountain": 1,
    "masella": 1,
    "massanutten-resort": 1,
    "maverick-mountain-ski-area": 1,
    "mayrhofen-hippach": 1,
    "mccauley-mountain-ski-area": 1,
    "mcculloch-cross-country-ski-trails-recreation-site": 1,
    "mcintyre-ski-area": 1,
    "mckinney-nordic-ski-club": 1,
    "meadowlark-ski-area": 1,
    "meany-lodge": 1,
    "medicine-lodge-ski-area": 1,
    "megeve": 1,
    "meiringen-hasliberg": 1,
    "meribel": 1,
    "middlebury-college-snow-bowl": 1,
    "minnedosa-ski-valley": 1,
    "misery-mountain-ski-hill": 1,
    "missaukee-mountain": 1,
    "mission-ridge": 1,
    "mission-ridge-2": 1,
    "mistahiya": 1,
    "misty-ridge": 1,
    "mohawk-mountain-ski-area": 1,
    "monarch-mountain": 1,
    "mont-adstock": 1,
    "mont-belu": 1,
    "mont-cascades-ski": 1,
    "mont-castor": 1,
    "mont-du-lac": 1,
    "mont-edouard": 1,
    "mont-farlagne": 1,
    "mont-gleason": 1,
    "mont-grand-fonds": 1,
    "mont-habitant": 1,
    "mont-kanasuta": 1,
    "mont-lac-vert": 1,
    "mont-orford": 1,
    "mont-orignal": 1,
    "mont-ripley-ski-area": 1,
    "mont-sainte-anne": 1,
    "mont-ste-marie": 1,
    "mont-sutton": 1,
    "mont-tremblant-resort-station-mont-tremblant": 1,
    "montage-mountain-ski-area": 1,
    "montana-snowbowl": 1,
    "monterosa-ski": 1,
    "montgenevre": 1,
    "moose-mountain": 1,
    "morrice-mountain-nordic-ski-area": 1,
    "mount-abram": 1,
    "mount-ashland": 1,
    "mount-bohemia": 1,
    "mount-cain-alpine-park": 1,
    "mount-greylock-ski-club": 1,
    "mount-jefferson-ski-area": 1,
    "mount-joy": 1,
    "mount-kato-ski-area": 1,
    "mount-lemmon-ski-valley": 1,
    "mount-maichen-watson-lake": 1,
    "mount-peter": 1,
    "mount-pisgah-ski-center": 1,
    "mount-pleasant-of-edinboro": 1,
    "mount-prospect-ski-tow": 1,
    "mount-rose-ski-tahoe": 1,
    "mount-sima": 1,
    "mount-ski-gull": 1,
    "mount-snow": 1,
    "mount-southington-ski-area": 1,
    "mount-st-louis-moonstone": 1,
    "mount-sunapee": 1,
    "mount-timothy": 1,
    "mount-washington-alpine-resort": 1,
    "mount-waterman": 1,
    "mount-zion-ski-area": 1,
    "mountain-creek": 1,
    "mountain-green": 1,
    "mountain-high": 1,
    "mt-ashwabay": 1,
    "mt-bachelor": 1,
    "mt-baker": 1,
    "mt-baldy": 1,
    "mt-baldy-family-ski-area": 1,
    "mt-brighton": 1,
    "mt-eustis": 1,
    "mt-holiday": 1,
    "mt-holly-ski-snowboard-resort": 1,
    "mt-hood-meadows-ski-resort": 1,
    "mt-hood-skibowl": 1,
    "mt-la-crosse": 1,
    "mt-mcsauba": 1,
    "mt-norquay": 1,
    "mt-seymour": 1,
    "mt-shark": 1,
    "mt-shasta-ski-park": 1,
    "mt-spokane": 1,
    "mulligan-s-hollow": 1,
    "murray-ridge": 1,
    "murren-schilthorn": 1,
    "mystery-mountain": 1,
    "mystic-mountain-ski-area": 1,
    "nakiska": 1,
    "nashoba-valley-ski-area": 1,
    "nassfeld-mokrine": 1,
    "nauders-bergkastel": 1,
    "nechako-valley-sporting-association-trail-system": 1,
    "nelson-nordic": 1,
    "newcomb-ski-slope": 1,
    "nickel-plate-cross-country-ski-trails-recreation-site": 1,
    "nipika": 1,
    "nitehawk": 1,
    "nordic-mountain": 1,
    "nordic-valley-resort-wolf-mountain": 1,
    "north-south-ski-bowl": 1,
    "northeast-slopes": 1,
    "northern-lights-ski-club": 1,
    "northstar-at-tahoe-resort": 1,
    "norway-mountain-ski-resort": 1,
    "nub-s-nob": 1,
    "nutt-hill": 1,
    "oak-mountain-ski-center": 1,
    "ober-mountain": 1,
    "obergurgl-hochgurgl": 1,
    "obersaxen": 1,
    "obertauern": 1,
    "oglebay-ski-and-snowboard-area": 1,
    "okemo-mountain": 1,
    "omnecia-ski-club": 1,
    "onion-lake-snow-valley-nordic": 1,
    "orcieres-merlette": 1,
    "osler-bluff-ski-club": 1,
    "otis-ridge": 1,
    "otsego-club": 1,
    "owl-s-head": 1,
    "pajarito-mountain": 1,
    "pal-arinsal": 1,
    "palisades-tahoe-alpine-meadows": 1,
    "palisades-tahoe-olympic-valley": 1,
    "panorama-mountain-resort": 1,
    "paoli-peaks": 1,
    "paradiski": 1,
    "parc-du-mont-comi": 1,
    "park-city-mountain-resort": 1,
    "parsenn": 1,
    "pass-powderkeg-ski": 1,
    "pats-peak": 1,
    "paul-bunyan": 1,
    "paulson-x-c-castlegar-nordic": 1,
    "pebble-creek": 1,
    "peek-n-peak-ski-area": 1,
    "perfect-north-slopes": 1,
    "peyragudes": 1,
    "phoenix-mountain": 1,
    "phoenix-nordic-marshall-lake": 1,
    "pico-mountain-resort": 1,
    "pila-ski": 1,
    "pin-rouge": 1,
    "pine-creek-ski-area": 1,
    "pine-knob-ski-snowboard-resort": 1,
    "pine-mountain-ski-hill": 1,
    "pinnacle-ski-club": 1,
    "pitztaler-gletscher": 1,
    "pizol": 1,
    "planai-hochwurzen": 1,
    "plattekill-mountain-ski-area": 1,
    "pleasant-mountain": 1,
    "pocono-ranch-lands-ski-mountain": 1,
    "poley-mountain-ski-area": 1,
    "pomerelle-mountain-resort": 1,
    "ponte-di-legno-passo-tonale": 1,
    "porcupine-mountains-winter-sports-complex": 1,
    "powder-king-mountain-resort": 1,
    "powder-mills-park": 1,
    "powder-mountain-ski-resort": 1,
    "powder-ridge": 1,
    "powder-ridge-ski-area": 1,
    "powderhorn": 1,
    "powderhouse-hill-ski-area": 1,
    "powers-bluff": 1,
    "pra-loup-1600": 1,
    "praz-de-lys-sommand": 1,
    "purden-ski-village": 1,
    "purgatory-resort": 1,
    "puy-saint-vincent": 1,
    "rabbit-hill-snow-resort": 1,
    "ragged-mountain-resort": 1,
    "red-hill-outing-club": 1,
    "red-lodge-mountain": 1,
    "red-mountain-resort": 1,
    "red-river-ski-area": 1,
    "revelstoke-mountain-resort": 1,
    "revelstoke-nordic-mount-macpherson": 1,
    "ribbon-creek": 1,
    "ridin-hy": 1,
    "riserva-bianca": 1,
    "roccaraso-rivisondoli": 1,
    "rotarun-ski-area": 1,
    "rotary-pembina-nordic-community-trails-north-trail-system": 1,
    "roundtop-mountain-resort": 1,
    "royal-mountain": 1,
    "saas-fee": 1,
    "saddleback-mountain": 1,
    "saint-lary": 1,
    "saint-luc-chandolin": 1,
    "salen": 1,
    "salmo-ski-area": 1,
    "san-martino-di-castrozza-passo-rolle": 1,
    "sandia-peak-ski-area": 1,
    "sapphire-valley-ski-resort": 1,
    "saskadena-six": 1,
    "sasquatch-mountain-resort": 1,
    "sauze-d-oulx": 1,
    "savognin": 1,
    "saw-creek-estates-ski-area": 1,
    "schladming-dachstein": 1,
    "schmittenhohe-zell-am-see": 1,
    "schonried-saanenmoser-zweisimmen-st-stephan": 1,
    "schuss-mountain": 1,
    "schweitzer-mountain-resort": 1,
    "scuol-motta-naluns": 1,
    "sea-to-sky-gondola": 1,
    "see": 1,
    "seiser-alm-mont-de-seuc-alpe-di-siusi-seiser-alm-alpe-di-siusi-mont-de-seuc": 1,
    "serfaus-fiss-ladis": 1,
    "serre-chevalier": 1,
    "sestriere": 1,
    "seven-oaks": 1,
    "seven-springs-mountain-resort": 1,
    "shames-mountain": 1,
    "shawnee-mountain": 1,
    "showdown": 1,
    "sierra-at-tahoe-ski-resort": 1,
    "silver-mountain-resort": 1,
    "silver-star-mountain-resort": 1,
    "silver-summit": 1,
    "silverton-mountain": 1,
    "silvretta-arena-ischgl-samnaun": 1,
    "silvretta-montafon": 1,
    "sipapu-ski-and-summer-resort": 1,
    "sir-sam-s": 1,
    "sitzmark-ski-hill": 1,
    "skaneateles-ski-club": 1,
    "ski-apache": 1,
    "ski-area-san-pellegrino-falcade": 1,
    "ski-arlberg": 1,
    "ski-bradford": 1,
    "ski-brule": 1,
    "ski-butternut": 1,
    "ski-callaghan": 1,
    "ski-chantecler": 1,
    "ski-civetta": 1,
    "ski-cloudcroft": 1,
    "ski-cooper": 1,
    "ski-de-fond-mont-tremblant": 1,
    "ski-garceau": 1,
    "ski-gastein-schlossalm-angertal-stubnerkogel": 1,
    "ski-juwel-alpbachtal-wildschonau": 1,
    "ski-la-reserve": 1,
    "ski-lakeridge": 1,
    "ski-martock": 1,
    "ski-mont-blanc": 1,
    "ski-montcalm": 1,
    "ski-morin-heights": 1,
    "ski-quechee": 1,
    "ski-santa-fe": 1,
    "ski-sawmill-family-resort": 1,
    "ski-sundown": 1,
    "ski-ward": 1,
    "ski-wentworth": 1,
    "skiarea-valchiavenna-madesimo-campodolcino": 1,
    "skicircus-saalbach-hinterglemm-leogang-fieberbrunn": 1,
    "skigebiet-damuls-mellau": 1,
    "skigebiet-damuls-mellau-faschina": 1,
    "skigebiet-diedamskopf": 1,
    "skigebiet-garmisch-classic": 1,
    "skipisten-titlis-bergbahnen": 1,
    "skiresort-cerna-hora-pec": 1,
    "skiwelt-wilder-kaiser-brixental": 1,
    "sky-tavern": 1,
    "skytops-ski-hill": 1,
    "sleeping-giant-winter-sports-area": 1,
    "sleepy-hollow-sports-park": 1,
    "smokey-mountain-ski-club": 1,
    "smugglers-notch-resort": 1,
    "snow-creek": 1,
    "snow-king-mountain": 1,
    "snow-ridge": 1,
    "snow-snake-ski-resort": 1,
    "snow-space-salzburg": 1,
    "snow-summit": 1,
    "snow-trails": 1,
    "snow-valley-mountain-resort": 1,
    "snow-valley-ski-club": 1,
    "snow-valley-ski-resort": 1,
    "snowbasin-resort": 1,
    "snowbird": 1,
    "snowhaven": 1,
    "snowshoe-mountain": 1,
    "snowy-range": 1,
    "soda-springs": 1,
    "solden": 1,
    "soldier-mountain-ski-area": 1,
    "solitude-mountain-resort": 1,
    "sommet-edelweiss": 1,
    "sommet-olympia": 1,
    "sommet-saint-sauveur": 1,
    "song-mountain-resort": 1,
    "sorenberg": 1,
    "souris-strider-ski-club": 1,
    "sovereign-lake-nordic-club": 1,
    "spirit-mountain": 1,
    "spring-lake": 1,
    "spring-mountain-ski-area": 1,
    "spruce-mountain-ski-slope": 1,
    "st-anton-st-christoph-stuben": 1,
    "stake-lake-trails": 1,
    "station-de-ski-mont-miller": 1,
    "station-touristique-du-massif-du-sud": 1,
    "station-touristique-stoneham": 1,
    "station-touristique-val-saint-come": 1,
    "steamboat-ski-resort": 1,
    "steeplechase-ski-snowboard": 1,
    "stevens-pass": 1,
    "stokely-creek-lodge": 1,
    "storrs-hill-ski-area": 1,
    "stowe-mountain-resort": 1,
    "strathcona-wilderness-centre": 1,
    "stratton-mountain-resort": 1,
    "stubai": 1,
    "stubaier-gletscher": 1,
    "sugar-bowl-resort": 1,
    "sugar-mountain-resort": 1,
    "sugarbush-resort": 1,
    "sugarloaf": 1,
    "sugarloaf-provincial-park": 1,
    "sulden": 1,
    "summit-lake-ski-snowboard-area": 1,
    "summit-mountain": 1,
    "summit-west": 1,
    "sun-peaks-resort": 1,
    "sun-valley-bald-mountain": 1,
    "sun-valley-dollar-mountain": 1,
    "sunburst-ski-area": 1,
    "sundance-resort": 1,
    "sunday-river": 1,
    "sundown-mountain-resort": 1,
    "sunlight-mountain-resort": 1,
    "sunridge-ski-area": 1,
    "sunrise-park-resort": 1,
    "super-besse": 1,
    "swain-ski-snowboard-resort": 1,
    "swiss-valley-ski-lodge": 1,
    "table-mountain-regional-park": 1,
    "tabor-mountain": 1,
    "tahoe-donner-downhill-ski-area": 1,
    "tamarack-resort": 1,
    "taos-ski-valley": 1,
    "tawaitnaw-cross-country-ski-trails": 1,
    "telemark-cross-country-ski-trails-recreation-site": 1,
    "telluride-ski-area": 1,
    "tenney-mountain-resort": 1,
    "terry-peak-ski-area": 1,
    "teton-pass-ski-resort": 1,
    "the-duck": 1,
    "the-heights-ski-country-club": 1,
    "the-hideout": 1,
    "the-homestead": 1,
    "the-homestead-ski-area": 1,
    "the-mountain-top-at-grand-geneva-resort-spa": 1,
    "three-summits": 1,
    "thrill-hills": 1,
    "thunder-ridge": 1,
    "thunderhill-ski-area": 1,
    "tignes-val-d-isere": 1,
    "timber-ridge": 1,
    "timber-ridge-ski-area": 1,
    "timberline-lodge-ski-area": 1,
    "timberline-mountain": 1,
    "titcomb-mountain": 1,
    "titus-mountain": 1,
    "treetops-sylvan-resort": 1,
    "tri-town-ski-and-snowboard-village": 1,
    "troll-resort": 1,
    "trollhaugen-ski-area": 1,
    "trysil": 1,
    "turner-mountain": 1,
    "tussey-mountain": 1,
    "twin-farms-ski-hill": 1,
    "tyrol-basin-ski-and-snowboard-area": 1,
    "unterbach-eischoll": 1,
    "utah-olympic-park": 1,
    "vail": 1,
    "val-bialas-ski-center": 1,
    "val-cenis": 1,
    "val-d-allos-la-foux": 1,
    "val-d-irene": 1,
    "val-di-fassa": 1,
    "val-neigette": 1,
    "val-thorens": 1,
    "val-thorens-orelle": 1,
    "valfrejus": 1,
    "vallee-bleue": 1,
    "valley-ski-hill": 1,
    "valmorel": 1,
    "veterans-memorial-ski-area": 1,
    "victor-constant-ski-area": 1,
    "victoria-park": 1,
    "villa-olivia": 1,
    "villa-roma-ski-area": 1,
    "villard-de-lans-correncon": 1,
    "villars-gryon-les-diablerets": 1,
    "vista-ridge": 1,
    "wachusett-mountain-ski-area": 1,
    "wagrain": 1,
    "wapiti": 1,
    "wapiti-nordic-ski-trails": 1,
    "wapiti-valley": 1,
    "warner-canyon-ski-area": 1,
    "warth-schrocken": 1,
    "waterlily-lake-trails": 1,
    "waterville-valley-resort": 1,
    "welch-village": 1,
    "west-bragg-creek-cross-country-ski-and-snowshoe-trails": 1,
    "west-mountain-ski-resort": 1,
    "whaleback-mountain": 1,
    "whispering-pines": 1,
    "whistler-blackcomb": 1,
    "whistler-cross-country-connection": 1,
    "white-butte-cross-country-ski-trails": 1,
    "white-hills": 1,
    "white-pass-ski-area": 1,
    "white-pine-resort": 1,
    "whitecap-mountain": 1,
    "whiteface-mountain-ski-center": 1,
    "whitefish-mountain-resort": 1,
    "whitetail-resort": 1,
    "whitewater-ski-resort": 1,
    "wild-mountain": 1,
    "wildcat-mountain": 1,
    "wildhaus": 1,
    "wildkogel": 1,
    "willamette-pass": 1,
    "willard-mountain": 1,
    "wilmot-mountain": 1,
    "winsport-canada-olympic-park": 1,
    "winter-park-resort": 1,
    "wintergreen": 1,
    "wintergreen-ski-resort": 1,
    "winterplace-ski-resort": 1,
    "wisp-resort": 1,
    "wolf-creek-ski-area": 1,
    "wolverine-ski-trails": 1,
    "woods-valley": 1,
    "woodward": 1,
    "woodwind-park": 1,
    "wostawea-killarney-lake-park-nordic-pulse": 1,
    "yawgoo-valley-ski-area": 1,
    "yellowknife-ski-club": 1,
    "zauchensee-flachauwinkl": 1,
    "zermatt-breuil-cervinia-breuil-cervinia-ski-paradise": 1,
    "zillertal-arena": 1,
    "zinal-grimentz": 1
  };

  function hasTreeOverlay(hill) {
    if (!hill || !hill.slug) return false;
    if (TREE_OVERLAY_SLUGS[hill.slug]) return true;
    return !!(hill.el && hill.el._treeWash);
  }

  function mountStackButton(hill) {
    var wrap = document.createElement("div");
    wrap.className = "sh-stack-btn";
    var group = document.createElement("div");
    group.className = "sh-stack";
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "View");
    function viewToggle(label) {
      var wrap = document.createElement("label");
      wrap.className = "sh-view-toggle";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.className = "sh-view-check";
      var text = document.createElement("span");
      text.textContent = label;
      wrap.appendChild(box);
      wrap.appendChild(text);
      wrap.addEventListener("click", function (e) {
        e.stopPropagation();
      });
      return { wrap: wrap, box: box };
    }
    var plan = viewToggle("Plan view");
    var bird = viewToggle("Bird's eye view");
    plan.box.addEventListener("change", function () {
      if (!plan.box.checked) {
        plan.box.checked = true;
        return;
      }
      if (!hill._stackOn) return;
      hill._stackOn = false;
      sync();
      applyStack(hill);
    });
    bird.box.addEventListener("change", function () {
      if (!bird.box.checked) {
        bird.box.checked = true;
        return;
      }
      if (hill._stackOn) return;
      hill._stackOn = true;
      sync();
      applyStack(hill);
    });
    var trees = null;
    if (hasTreeOverlay(hill)) {
      if (hill._treesOn == null) hill._treesOn = true;
      trees = document.createElement("label");
      trees.className = "sh-tree-switch";
      var treesBox = document.createElement("input");
      treesBox.type = "checkbox";
      treesBox.className = "sh-tree-switch-input";
      treesBox.setAttribute("role", "switch");
      treesBox.setAttribute("aria-label", "Trees");
      treesBox.checked = !!hill._treesOn;
      var track = document.createElement("span");
      track.className = "sh-tree-switch-track";
      track.setAttribute("aria-hidden", "true");
      var knob = document.createElement("span");
      knob.className = "sh-tree-switch-knob";
      track.appendChild(knob);
      var treesText = document.createElement("span");
      treesText.className = "sh-tree-switch-label";
      treesText.textContent = "Trees";
      trees.appendChild(treesBox);
      trees.appendChild(track);
      trees.appendChild(treesText);
      trees.addEventListener("click", function (e) {
        e.stopPropagation();
      });
      treesBox.addEventListener("change", function () {
        hill._treesOn = !!treesBox.checked;
        var lb = document.getElementById("sh-lb");
        if (lb && lb._svg) lb._svg.classList.toggle("sh-trees-on", !!hill._treesOn);
        var cardSvg = hill.el && hill.el.querySelector("svg"); if (cardSvg) cardSvg.classList.toggle("sh-trees-on", !!hill._treesOn);
        if (hill._treesOn) ensureTreeWash(hill);
        else syncTreesLoading(hill);
        refreshMockArt(hill.el);
      });
    }
    var bowl = null;
    if (bowlForcedOn(hill)) {
      // Arapahoe Back Side and Stevens Pass Mill Valley are always visible;
      // no toggle in plan, bird's-eye, or the grid card.
      hill._bowlOn = true;
    } else if (hill.bowl) {
      if (hill._bowlOn == null) hill._bowlOn = false;
      bowl = document.createElement("label");
      bowl.className = "sh-tree-switch sh-bowl-switch";
      var bowlBox = document.createElement("input");
      bowlBox.type = "checkbox";
      bowlBox.className = "sh-tree-switch-input";
      bowlBox.setAttribute("role", "switch");
      bowlBox.setAttribute("aria-label", hill.bowl);
      bowlBox.checked = !!hill._bowlOn;
      var bowlTrack = document.createElement("span");
      bowlTrack.className = "sh-tree-switch-track";
      bowlTrack.setAttribute("aria-hidden", "true");
      var bowlKnob = document.createElement("span");
      bowlKnob.className = "sh-tree-switch-knob";
      bowlTrack.appendChild(bowlKnob);
      var bowlText = document.createElement("span");
      bowlText.className = "sh-tree-switch-label";
      bowlText.textContent = hill.bowl;
      bowl.appendChild(bowlBox);
      bowl.appendChild(bowlTrack);
      bowl.appendChild(bowlText);
      bowl.addEventListener("click", function (e) {
        e.stopPropagation();
      });
      bowlBox.addEventListener("change", function () {
        hill._bowlOn = !!bowlBox.checked;
        var lb = document.getElementById("sh-lb");
        if (lb && lb._svg) lb._svg.classList.toggle("sh-bowl-on", !!hill._bowlOn);
        refreshMockArt(hill.el);
      });
    }
    var views = sideViews(hill);
    var sideRow = null;
    var sideBtns = [];
    if (views) {
      sideRow = document.createElement("div");
      sideRow.className = "sh-stack sh-side-btn";
      sideRow.setAttribute("role", "group");
      sideRow.setAttribute("aria-label", "Side");
      views.forEach(function (name) {
        var sideToggle = viewToggle(name.charAt(0).toUpperCase() + name.slice(1));
        sideToggle.box.addEventListener("change", function () {
          if (!sideToggle.box.checked) {
            sideToggle.box.checked = true;
            return;
          }
          if (sideName(hill) === name && hill._stackOn) return;
          hill._side = name;
          if (!hill._stackOn) hill._stackOn = true;
          sync();
          applyStack(hill);
        });
        sideBtns.push(sideToggle.box);
        sideRow.appendChild(sideToggle.wrap);
      });
    }
    function sync() {
      var on = !!hill._stackOn;
      plan.box.checked = !on;
      bird.box.checked = on;
      if (sideRow) {
        var show = on;
        sideRow.hidden = !show;
        sideRow.classList.toggle("sh-side-on", show);
        var current = sideName(hill);
        sideBtns.forEach(function (box, i) {
          box.checked = views[i] === current;
        });
      }
    }
    sync();
    group.appendChild(plan.wrap);
    group.appendChild(bird.wrap);
    wrap.appendChild(group);
    if (sideRow) wrap.appendChild(sideRow);
    if (trees) wrap.appendChild(trees);
    if (bowl) wrap.appendChild(bowl);
    wrap._sync = sync;
    return wrap;
  }

  function mountGallery(lb, big, card, px) {
    var hill = card._hill;
    lb._svg = big;
    var stage = document.createElement("div");
    stage.className = "sh-stage";
    stage.style.width = px;
    var track = document.createElement("div");
    track.className = "sh-track";
    var plain = document.createElement("div");
    plain.className = "sh-slide sh-slide-plain";
    var plainArt = document.createElement("div");
    plainArt.className = "sh-slide-art";
    plainArt.style.height = px;
    plainArt.appendChild(big);
    plain.appendChild(plainArt);
    var framed = document.createElement("div");
    framed.className = "sh-slide sh-slide-frame";
    var wall = document.createElement("div");
    wall.className = "sh-wall";
    wall.style.height = px;
    wall.innerHTML = '<div class="sh-hang"><div class="sh-mould"><div class="sh-mat"><div class="sh-frame-art"></div></div></div></div>';
    framed.appendChild(wall);
    track.appendChild(plain);
    track.appendChild(framed);
    stage.appendChild(track);
    mountEdges(lb, stage);
    var row = document.createElement("div");
    row.className = "sh-print-row";
    row.appendChild(stage);
    if (printsOn()) row.appendChild(mountCartAdd(hill));
    var shopLink = mountShopLink(hill);
    if (shopLink) row.appendChild(shopLink);
    var view = document.createElement("div");
    view.className = "sh-view";
    view.appendChild(row);
    if (hill && hill.stacked) {
      var controls = mountStackButton(hill);
      lb._syncSide = controls._sync;
      view.appendChild(controls);
    }
    lb.appendChild(view);
    bindDrag(lb, stage);
    if (printsOn()) renderCart();
  }

  function refreshMockArt(card) {
    var lb = document.getElementById("sh-lb");
    if (!lb || lb._closing || !card || lb._card !== card || !card._hill) return;
    var slot = lb.querySelector(".sh-frame-art");
    if (!slot) return;
    var svg = mockCardSvg(card._hill);
    if (!svg) return;
    if (card._hill && card._hill._treesOn) svg.classList.add("sh-trees-on");
    if (card._hill && card._hill._bowlOn) svg.classList.add("sh-bowl-on");
    svg.setAttribute("draggable", "false");
    svg.style.width = "100%";
    svg.style.height = "100%";
    slot.replaceChildren(svg);
    fitFrameArt(lb);
  }

  function syncMock() {
    renderCart();
  }

  window.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var panel = document.getElementById("sh-cart-panel");
    if (panel && !panel.hidden) {
      e.preventDefault();
      toggleCart(false);
      return;
    }
    var lb = document.getElementById("sh-lb");
    if (!lb) return;
    e.preventDefault();
    if (lb.classList.contains("sh-framed")) setFramed(lb, false);
    else closeLb();
  });

  function onIdle(fn) {
    if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 1500 });
    else window.setTimeout(fn, 400);
  }

  ensureCart();
  onIdle(function () { ensureBoundaries().catch(function () {}); });


  fetch("hill-index.json?v=20261213smugrot25").then(function (res) {
    if (!res.ok) throw new Error("index");
    return res.json();
  }).then(function (index) {
    watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var hill = entry.target._hill;
        if (!hill) return;
        if (hill._drawn) loadContour(entry.target);
        else ensureDrawn(hill);
      });
    }, { rootMargin: "120px" });
    adoptIndex(index.hills || []);
    setPressed();
    apply(false);
    loadPlace(function () {
      syncFromHash(true);
      requestAnimationFrame(syncStroke);
    });
  }).catch(function () {
    if (count) count.textContent = "The hill drawings did not load.";
  });
})();

/* Column sizer. Same ends, hysteresis, and scroll lock as Vacant. */
(function () {
  var COL_KEY = "shZoomCols";
  var MIN = 5;
  // Column count. 5 is the largest card; 7 is the smallest allowed.
  var MAX = 7;
  var DEF = 6;
  var HYST = 0.72;
  var dragging = false;
  var zLock = null;
  var zRaf = 0;
  var zVal = null;

  function grid() {
    return document.getElementById("sh-grid");
  }

  function phoneSlider() {
    return window.Shared && Shared.isPhone();
  }

  function sliderEnds() {
    return phoneSlider() ? { min: 4, max: 7 } : { min: MIN, max: MAX };
  }

  function clampCols(n) {
    n = Math.round(+n);
    if (n > MAX) return MAX;
    return n >= MIN ? n : DEF;
  }

  function clampSlider(n) {
    var ends = sliderEnds();
    n = Math.round(+n);
    if (n < ends.min) return ends.min;
    if (n > ends.max) return ends.max;
    return n;
  }

  function cols() {
    var g = grid();
    var raw = g ? g.getAttribute("data-columns") || DEF : DEF;
    return phoneSlider() ? clampSlider(raw) : clampCols(raw);
  }

  function storedCols() {
    var n = DEF;
    try {
      var raw = localStorage.getItem(COL_KEY);
      if (raw) n = parseInt(raw, 10);
    } catch (e) {}
    return clampCols(n || DEF);
  }

  function saveCols(n) {
    try {
      localStorage.setItem(COL_KEY, String(n));
    } catch (e) {}
  }

  function fillSlider(v) {
    var s = document.querySelector(".sh-zslider");
    if (!s) return;
    var ends = sliderEnds();
    var shown = dragging ? +s.value : v;
    s.min = String(ends.min);
    s.max = String(ends.max);
    s.style.setProperty("--sh-p", (((shown - ends.min) / (ends.max - ends.min)) * 100).toFixed(2) + "%");
    if (!dragging && +s.value !== v) s.value = v;
  }

  function setCols(n) {
    n = clampSlider(n);
    fillSlider(n);
    var g = grid();
    if (!g) return;
    g.setAttribute("data-columns", String(n));
    g.style.setProperty("--sh-cols", String(n));
    requestAnimationFrame(function () {
      if (window.shSyncStroke) window.shSyncStroke();
    });
  }

  function lockScroll() {
    if (zLock || !window.Shared) return;
    zLock = Shared.lockScroll({ className: "sh-sizing", grid: grid() });
  }

  function unlockScroll() {
    if (!zLock || !window.Shared) return;
    Shared.unlockScroll(zLock, { className: "sh-sizing", grid: grid() });
    zLock = null;
  }

  function pick(v, current) {
    var ends = sliderEnds();
    v = +v;
    if (!(v >= ends.min)) v = ends.min;
    if (v > ends.max) v = ends.max;
    return Math.abs(v - current) < HYST ? current : clampSlider(v);
  }

  function isSlider(t) {
    return t && t.classList && t.classList.contains("sh-zslider");
  }

  setCols(phoneSlider() ? 4 : storedCols());

  document.addEventListener("pointerdown", function (e) {
    if (!isSlider(e.target)) return;
    dragging = true;
    lockScroll();
  }, true);

  function endSlider() {
    if (!dragging) return;
    var s = document.querySelector(".sh-zslider");
    var n = s ? pick(s.value, zVal != null ? zVal : cols()) : cols();
    zVal = null;
    dragging = false;
    setCols(n);
    if (!phoneSlider()) saveCols(n);
    requestAnimationFrame(unlockScroll);
  }

  document.addEventListener("pointerup", endSlider, true);
  document.addEventListener("pointercancel", endSlider, true);
  window.addEventListener("blur", endSlider);

  document.addEventListener("input", function (e) {
    if (!isSlider(e.target)) return;
    var s = e.target;
    if (dragging) {
      var ends = sliderEnds();
      s.style.setProperty("--sh-p", (((+s.value - ends.min) / (ends.max - ends.min)) * 100).toFixed(2) + "%");
      var n = pick(s.value, zVal != null ? zVal : cols());
      if (n !== (zVal != null ? zVal : cols())) {
        zVal = n;
        if (!zRaf) {
          zRaf = requestAnimationFrame(function () {
            zRaf = 0;
            if (zVal == null) return;
            var v = zVal;
            setCols(v);
            zVal = v;
          });
        }
      }
      return;
    }
    var k = clampSlider(s.value);
    if (!phoneSlider()) saveCols(k);
    setCols(k);
  });

  var phoneCols = phoneSlider();
  window.addEventListener("resize", function () {
    if (dragging) return;
    clearTimeout(window.shResize);
    window.shResize = setTimeout(function () {
      var nowPhone = phoneSlider();
      if (nowPhone !== phoneCols) {
        phoneCols = nowPhone;
        setCols(nowPhone ? 4 : storedCols());
      } else if (window.shSyncStroke) window.shSyncStroke();
    }, 150);
  });
})();
