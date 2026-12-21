/*
 * Download buttons.
 *
 * Asks the public GitHub API for the releases of profile-palash/LangPlayer
 * and points each platform button at the matching file of the latest release.
 * If there is no release yet (or the API cannot be reached), every button keeps
 * its default link to the releases page, so the page always works.
 */
(function () {
  "use strict";
  var cfg = window.LANGPLAYER_CONFIG || {};
  var repo = cfg.GITHUB_REPO || "profile-palash/LangPlayer";
  var releasesPage = "https://github.com/" + repo + "/releases";

  var platforms = [
    { id: "linux", match: function (n) { return /\.appimage$/i.test(n); } },
    { id: "windows", match: function (n) { return /windows.*setup.*\.exe$/i.test(n); } },
    { id: "windows-zip", match: function (n) { return /windows.*\.zip$/i.test(n); } },
    { id: "macos", match: function (n) { return /macos.*\.dmg$/i.test(n); } }
  ];

  function mb(bytes) {
    if (!bytes) return "";
    return (bytes / (1024 * 1024)).toFixed(0) + " MB";
  }

  function detectOS() {
    var ua = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || "";
    ua = String(ua).toLowerCase();
    if (/android|iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase())) return null;
    if (/win/.test(ua)) return "windows";
    if (/mac/.test(ua)) return "macos";
    if (/linux|x11/.test(ua)) return "linux";
    return null;
  }

  var os = detectOS();
  if (os) {
    var card = document.querySelector('[data-platform-card="' + os + '"]');
    if (card) {
      card.classList.add("detected");
      var tag = card.querySelector(".tag");
      if (tag) tag.hidden = false;
    }
    document.querySelectorAll('[data-hero-os="' + os + '"]').forEach(function (el) { el.hidden = false; });
    var any = document.getElementById("hero-any");
    if (any) any.hidden = true;
  }

  var status = document.getElementById("dl-status");

  function setFallback(msg) {
    if (status) status.textContent = msg;
  }

  // Asks the public GitHub API for the releases of this repository.
  // The list endpoint returns 200 with an empty list when there are no releases
  // yet (unlike /releases/latest, which answers 404), so the page loads without
  // errors. Works on GitHub Pages with no build or workflow.
  fetch("https://api.github.com/repos/" + repo + "/releases?per_page=10", {
    headers: { Accept: "application/vnd.github+json" }
  })
    .then(function (r) {
      if (!r.ok) return null;
      return r.json();
    })
    .then(function (list) {
      var releases = Array.isArray(list) ? list.filter(function (x) { return x && !x.draft; }) : [];
      var latest = releases.filter(function (x) { return !x.prerelease; })[0] || releases[0] || null;
      var data = latest ? {
        release: {
          tag: latest.tag_name,
          published_at: latest.published_at,
          html_url: latest.html_url,
          assets: (latest.assets || []).map(function (a) { return { name: a.name, size: a.size, url: a.browser_download_url }; })
        }
      } : null;

      var rel = data && data.release;
      if (!rel || !Array.isArray(rel.assets)) {
        setFallback("Downloads are published on the GitHub releases page. If a file is not listed there yet, a new build is on its way.");
        return;
      }
      var assets = rel.assets;
      var found = 0;
      platforms.forEach(function (p) {
        var asset = assets.filter(function (a) { return a && typeof a.name === "string" && p.match(a.name); })[0];
        var btn = document.querySelector('[data-download="' + p.id + '"]');
        if (!asset || !btn) return;
        var url = asset.url || "";
        if (url.indexOf("https://github.com/" + repo + "/releases/download/") !== 0) return;
        btn.href = url;
        var label = btn.querySelector("[data-dl-label]");
        if (label && label.dataset.directLabel) label.textContent = label.dataset.directLabel;
        btn.hidden = false;
        var file = document.querySelector('[data-file="' + p.id + '"]');
        if (file) file.textContent = asset.name + (asset.size ? " · " + mb(asset.size) : "");
        found++;
      });

      var version = typeof rel.tag === "string" ? rel.tag : "";
      document.querySelectorAll("[data-version]").forEach(function (el) {
        el.textContent = version;
        el.hidden = !version;
      });
      var date = rel.published_at ? new Date(rel.published_at) : null;
      var dateText = date && !isNaN(date) ? " · released " + date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
      if (status) {
        status.textContent = found
          ? "Latest release: " + version + dateText + ". Files are downloaded from the LangPlayer releases on GitHub."
          : "The latest release (" + version + ") has no matching files yet. See all releases on GitHub.";
      }
      var notes = document.getElementById("release-notes-link");
      if (notes && typeof rel.html_url === "string" && rel.html_url.indexOf("https://github.com/" + repo + "/") === 0) notes.href = rel.html_url;
    })
    .catch(function () {
      setFallback("Downloads are published on the GitHub releases page.");
    });

  // Default links (in the HTML) already point at releasesPage.
  void releasesPage;
})();
