(function () {
  var H = 3600e3;
  var upStart = Date.UTC(1958, 8, 2, 15, 0);
  var silStart = Date.UTC(1963, 10, 21, 0, 3);
  function bars(n) {
    var s = "";
    for (var i = 0; i < n; i++) s += '<span class="r r1" aria-hidden="true"></span>';
    return s;
  }
  function grp(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function tick() {
    var now = Date.now();
    var uh = Math.floor((now - upStart) / H);
    var us = grp(uh);
    var up = us.slice(0, 2) + '<span class="r r1" aria-hidden="true"></span>,' + bars(3) + ":" + bars(2) + ":" + bars(2);
    var sd = Math.floor((now - silStart) / 86400e3);
    var ss = grp(sd);
    var sil = ss.slice(0, ss.length - 2) + bars(2) + " DAYS " + bars(2) + ":" + bars(2) + ":" + bars(2);
    document.querySelectorAll("[data-live=uptime]").forEach(function (e) { e.innerHTML = up; });
    document.querySelectorAll("[data-live=silence]").forEach(function (e) { e.innerHTML = sil; });
  }
  tick();
  setInterval(tick, 1000);
})();
