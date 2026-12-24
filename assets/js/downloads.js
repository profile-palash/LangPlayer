/*
 * Download buttons.
 *
 * Reads assets/data/latest-release.json, which the desktop release workflow
 * updates whenever a new release is mirrored to profile-palash/LangPlayer, and
 * points each platform button at the matching file of the latest release.
 * If that file is missing it asks the public GitHub API instead.
 * If neither is available, every button keeps its default link to the releases
 * page, so the page always works.
 */
(function () {
  "use strict";
  var cfg = window.LANGPLAYER_CONFIG || {};
  var repo = cfg.GITHUB_REPO || "profile-palash/LangPlayer";
  var releasesPage = "https://github.com/" + repo + "/releases";

  var platforms = [
    { id: "linux", match: function (n) { return /\.appimage$/i.test(n); } },
    { id: "linux-deb", match: function (n) { return /\.deb$/i.test(n); } },
    { id: "linux-rpm", match: function (n) { return /\.rpm$/i.test(n); } },
    { id: "linux-pacman", match: function (n) { return /\.pkg\.tar\.zst$/i.test(n); } },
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

  // Where the latest-release data comes from.
  // 1. assets/data/latest-release.json in this site. The desktop release workflow
  //    updates it in this repository whenever it mirrors a new release to
  //    profile-palash/LangPlayer, so it always names the latest release and does
  //    not depend on the GitHub API.
  // 2. The public GitHub API, used only if that file is missing. The API allows
  //    60 unauthenticated requests per hour per address; when that runs out it
  //    answers 403 and the buttons would otherwise keep their fallback link to
  //    the releases page.
  function fromApiList(list) {
    var releases = Array.isArray(list) ? list.filter(function (x) { return x && !x.draft; }) : [];
    var latest = releases.filter(function (x) { return !x.prerelease; })[0] || releases[0] || null;
    if (!latest) return null;
    return {
      tag: latest.tag_name,
      published_at: latest.published_at,
      html_url: latest.html_url,
      assets: (latest.assets || []).map(function (a) { return { name: a.name, size: a.size, url: a.browser_download_url }; })
    };
  }

  function getJson(url, headers) {
    return fetch(url, { headers: headers || {}, cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function loadRelease() {
    return getJson("assets/data/latest-release.json").then(function (data) {
      if (data && typeof data.tag === "string" && Array.isArray(data.assets)) return data;
      return getJson("https://api.github.com/repos/" + repo + "/releases?per_page=10", {
        Accept: "application/vnd.github+json"
      }).then(fromApiList);
    });
  }

  loadRelease()
    .then(function (rel) {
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
