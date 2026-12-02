/* Group tags. The selected state uses the site tag style. */
(function () {
  var nav = document.getElementById("rk-jump");
  if (!nav) return;
  var links = nav.querySelectorAll("a[href^='#']");
  if (!links.length) return;

  function select(hash) {
    for (var i = 0; i < links.length; i++) {
      var on = links[i].getAttribute("href") === hash;
      links[i].classList.toggle("active", on);
      if (on) links[i].setAttribute("aria-current", "true");
      else links[i].removeAttribute("aria-current");
    }
  }

  for (var j = 0; j < links.length; j++) {
    links[j].addEventListener("click", function () {
      select(this.getAttribute("href"));
    });
  }
})();

/* Map tiles only. Adapted from js/vacant.js tileXY / mountMap.
   Zoom 5 frames the eastern Iran / Afghanistan border inside the 148px box.
   The latitude and longitude below are the frame centre, not a cited weaving point,
   and they are not printed. No location dot: no source gives a precise centre. */
(function () {
  var box = document.getElementById("br-map");
  if (!box) return;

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
})();
