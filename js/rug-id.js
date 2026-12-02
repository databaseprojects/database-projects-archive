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
