/* Shared behaviour: mobile menu, sponsor list. */
(function () {
  "use strict";
  var cfg = window.LANGPLAYER_CONFIG || {};

  // Buy Me a Coffee links use the configured URL.
  if (cfg.COFFEE_URL) {
    document.querySelectorAll("[data-coffee]").forEach(function (a) { a.href = cfg.COFFEE_URL; });
  }

  // Mobile menu
  var toggle = document.querySelector(".menu-toggle");
  var links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { links.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
    });
  }

  // Footer year
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  // Sponsors: read assets/data/sponsors.json and render; empty state otherwise.
  var host = document.getElementById("sponsors-list");
  if (host) {
    var empty = document.getElementById("sponsors-empty");
    fetch("assets/data/sponsors.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) {
        var list = (data && Array.isArray(data.sponsors)) ? data.sponsors : [];
        list = list.filter(function (s) { return s && typeof s.name === "string" && s.name.trim(); });
        if (!list.length) { if (empty) empty.hidden = false; return; }
        list.forEach(function (s) {
          var url = typeof s.url === "string" && /^https?:\/\//i.test(s.url) ? s.url : null;
          var el = document.createElement(url ? "a" : "div");
          el.className = "sponsor";
          if (url) { el.href = url; el.target = "_blank"; el.rel = "noopener sponsored"; }
          if (typeof s.logo === "string" && s.logo && !/^(javascript|data):/i.test(s.logo)) {
            var img = document.createElement("img");
            img.src = s.logo; img.alt = s.name + " logo"; img.loading = "lazy";
            el.appendChild(img);
          }
          var name = document.createElement("strong");
          name.textContent = s.name;
          el.appendChild(name);
          if (s.tagline) { var t = document.createElement("small"); t.textContent = s.tagline; el.appendChild(t); }
          host.appendChild(el);
        });
        if (empty) empty.hidden = true;
      })
      .catch(function () { if (empty) empty.hidden = false; });
  }
})();
