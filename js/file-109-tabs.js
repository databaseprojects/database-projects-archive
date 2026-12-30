(function () {
  var list = document.getElementById("file-109-tabs");
  if (!list) return;
  var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
  var panels = tabs.map(function (tab) { return document.getElementById(tab.getAttribute("aria-controls")); });
  var media = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var viewer = document.getElementById("file-109-viewer");
  var current = -1;

  function indexFromHash() {
    var hash = window.location.hash.slice(1);
    if (!hash) return 0;
    try { hash = decodeURIComponent(hash); } catch (e) {}
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].getAttribute("data-slug") === hash) return i;
    }
    return 0;
  }

  function keepTabVisible(tab) {
    if (list.scrollWidth <= list.clientWidth) return;
    var left = tab.offsetLeft;
    var right = left + tab.offsetWidth;
    if (left < list.scrollLeft) list.scrollLeft = Math.max(0, left - 8);
    else if (right > list.scrollLeft + list.clientWidth) list.scrollLeft = right - list.clientWidth + 8;
  }

  function show(index, options) {
    options = options || {};
    if (index < 0 || index >= tabs.length) return;
    var previous = current;
    var animate = previous !== -1 && previous !== index && !(media && media.matches);
    panels.forEach(function (panel, i) {
      panel.classList.remove("file-switch-next", "file-switch-prev");
      panel.hidden = i !== index;
      tabs[i].setAttribute("aria-selected", i === index ? "true" : "false");
      tabs[i].tabIndex = i === index ? 0 : -1;
    });
    current = index;
    if (animate) {
      void panels[index].offsetWidth;
      panels[index].classList.add(index > previous ? "file-switch-next" : "file-switch-prev");
    }
    Array.prototype.forEach.call(document.querySelectorAll(".file-step"), function (button) {
      var dir = Number(button.getAttribute("data-step"));
      var disabled = (dir < 0 && index === 0) || (dir > 0 && index === tabs.length - 1);
      button.setAttribute("aria-disabled", disabled ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll(".file-position"), function (el) {
      el.textContent = (index + 1) + " / " + tabs.length;
    });
    keepTabVisible(tabs[index]);

    if (options.updateHash) {
      var hash = "#" + tabs[index].getAttribute("data-slug");
      if (window.location.hash !== hash) {
        window.history.pushState(null, "", window.location.pathname + window.location.search + hash);
      }
    }
    if (options.focusTab) tabs[index].focus({ preventScroll: true });
    if (options.scroll === "always" || (options.scroll === "auto" && previous !== index)) {
      var top = viewer.getBoundingClientRect().top;
      if (options.scroll === "always" || top < 0) {
        window.scrollTo({ top: window.pageYOffset + top - 12, behavior: "auto" });
      }
    }
  }

  function select(index, options) {
    options = options || {};
    options.updateHash = true;
    if (!options.scroll) options.scroll = "auto";
    show(index, options);
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { select(i); });
  });
  panels.forEach(function (panel) {
    panel.addEventListener("animationend", function (e) {
      if (e.target === panel) panel.classList.remove("file-switch-next", "file-switch-prev");
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".file-step"), function (button) {
    button.addEventListener("click", function () {
      if (button.getAttribute("aria-disabled") === "true") return;
      select(current + Number(button.getAttribute("data-step")));
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var target = e.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    var tabIndex = tabs.indexOf(target);
    var next = null;
    if (e.key === "ArrowRight") next = current + 1;
    else if (e.key === "ArrowLeft") next = current - 1;
    else if (tabIndex !== -1 && e.key === "Home") next = 0;
    else if (tabIndex !== -1 && e.key === "End") next = tabs.length - 1;
    if (next === null) return;
    if (tabIndex !== -1) {
      if (next < 0) next = tabs.length - 1;
      if (next >= tabs.length) next = 0;
    } else if (next < 0 || next >= tabs.length) {
      return;
    }
    e.preventDefault();
    select(next, { focusTab: tabIndex !== -1 });
  });

  function onHash() {
    show(indexFromHash(), { scroll: "auto" });
  }
  window.addEventListener("hashchange", onHash);
  window.addEventListener("popstate", onHash);
  window.addEventListener("resize", function () {
    if (current >= 0) keepTabVisible(tabs[current]);
  });
  if (media && media.addEventListener) {
    media.addEventListener("change", function () {
      if (media.matches) panels.forEach(function (panel) {
        panel.classList.remove("file-switch-next", "file-switch-prev");
      });
    });
  }

  var initial = indexFromHash();
  show(initial);
  if (window.location.hash && tabs[initial].getAttribute("data-slug") === window.location.hash.slice(1)) {
    show(initial, { scroll: "always" });
  }
})();
