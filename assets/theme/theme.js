/* Light and dark mode. Loaded in <head> without defer, so a saved choice applies before
   the first paint. With no saved choice the page follows the system theme (theme.css).
   Picking the theme the system already uses forgets the choice, so it follows the system again. */
(function () {
  "use strict";

  var KEY = "theme";
  var root = document.documentElement;
  var system = window.matchMedia("(prefers-color-scheme: dark)");
  var BG = { light: "#ffffff", dark: "#141311" };

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(value) {
    try {
      if (value) localStorage.setItem(KEY, value);
      else localStorage.removeItem(KEY);
    } catch (e) {}
  }
  function current() {
    return root.getAttribute("data-theme") || (system.matches ? "dark" : "light");
  }

  function apply(choice) {
    if (choice === "light" || choice === "dark") root.setAttribute("data-theme", choice);
    else root.removeAttribute("data-theme");
    sync();
  }

  // Button label and the browser's own chrome colour follow the theme in use.
  function sync() {
    var theme = current();
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      if (root.hasAttribute("data-theme")) metas[i].setAttribute("content", BG[theme]);
      else metas[i].setAttribute("content", BG[metas[i].media.indexOf("dark") > -1 ? "dark" : "light"]);
    }
    var buttons = document.querySelectorAll(".theme-toggle");
    for (var j = 0; j < buttons.length; j++) {
      buttons[j].setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    }
  }

  apply(saved());

  document.addEventListener("click", function (event) {
    if (!event.target.closest || !event.target.closest(".theme-toggle")) return;
    var next = current() === "dark" ? "light" : "dark";
    var matchesSystem = next === (system.matches ? "dark" : "light");
    save(matchesSystem ? null : next);
    apply(matchesSystem ? null : next);
  });

  if (system.addEventListener) system.addEventListener("change", sync);
  document.addEventListener("DOMContentLoaded", sync);
})();
