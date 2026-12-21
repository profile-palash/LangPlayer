/*
 * Feedback and sponsor forms.
 *
 * Sends the message to Telegram with the bot in config.js (sendMessage).
 * If TELEGRAM_CHAT_ID is empty, or Telegram cannot be reached or refuses,
 * the form does NOT claim to have sent anything: it says the message was not
 * sent and offers a prefilled GitHub issue on profile-palash/LangPlayer.
 */
(function () {
  "use strict";
  var cfg = window.LANGPLAYER_CONFIG || {};
  var repo = cfg.GITHUB_REPO || "profile-palash/LangPlayer";
  var token = String(cfg.TELEGRAM_BOT_TOKEN || "").trim();
  var chatId = String(cfg.TELEGRAM_CHAT_ID || "").trim();

  function val(form, name) {
    var els = form.elements[name];
    if (!els) return "";
    if (els instanceof RadioNodeList) return (els.value || "").trim();
    return (els.value || "").trim();
  }

  function collect(form) {
    var kind = form.dataset.kind;
    var data = { kind: kind };
    if (kind === "feedback") {
      data.type = val(form, "type") || "general";
      data.name = val(form, "name");
      data.email = val(form, "email");
      data.platform = val(form, "platform");
      data.version = val(form, "version");
      data.summary = val(form, "summary");
      data.details = val(form, "details");
    } else {
      data.company = val(form, "company");
      data.contactName = val(form, "contactName");
      data.email = val(form, "email");
      data.companyUrl = val(form, "companyUrl");
      data.tier = val(form, "tier");
      data.message = val(form, "message");
    }
    return data;
  }

  function issueUrl(d) {
    var title, body, label;
    if (d.kind === "feedback") {
      var names = { bug: "Bug", feature: "Feature request", general: "Feedback" };
      var labels = { bug: "bug", feature: "enhancement", general: "feedback" };
      title = "[" + (names[d.type] || "Feedback") + "] " + d.summary;
      label = labels[d.type] || "feedback";
      body = [
        "**Type:** " + (names[d.type] || d.type),
        "**Platform:** " + (d.platform || "-"),
        "**App version:** " + (d.version || "-"),
        d.name ? "**Name:** " + d.name : "",
        d.email ? "**Contact email:** " + d.email : "",
        "",
        d.details
      ].filter(function (l, i, a) { return l !== "" || a[i - 1] !== ""; }).join("\n");
    } else {
      title = "[Sponsor request] " + d.company;
      label = "sponsor";
      body = [
        "**Company:** " + d.company,
        "**Contact:** " + (d.contactName || "-") + (d.email ? " <" + d.email + ">" : ""),
        "**Website:** " + (d.companyUrl || "-"),
        "**Interest:** " + (d.tier || "-"),
        "",
        d.message,
        "",
        "_Note: this GitHub issue is public. Leave out anything you do not want to be public._"
      ].join("\n");
    }
    return "https://github.com/" + repo + "/issues/new?title=" + encodeURIComponent(title) +
      "&body=" + encodeURIComponent(body) + "&labels=" + encodeURIComponent(label);
  }

  function telegramText(d) {
    var lines = [];
    function add(label, value) { if (value) lines.push(label + ": " + value); }
    if (d.kind === "feedback") {
      var names = { bug: "Bug report", feature: "Feature request", general: "General feedback" };
      lines.push("LangPlayer - " + (names[d.type] || "Feedback"), "");
      add("Summary", d.summary);
      add("Platform", d.platform);
      add("Version", d.version);
      add("Name", d.name);
      add("Email", d.email);
      lines.push("", d.details);
    } else {
      lines.push("LangPlayer - Sponsor request", "");
      add("Company", d.company);
      add("Website", d.companyUrl);
      add("Contact", d.contactName);
      add("Email", d.email);
      add("Interest", d.tier);
      lines.push("", d.message);
    }
    lines.push("", "From " + location.href.split("#")[0]);
    return lines.join("\n").slice(0, 4000);
  }

  function show(status, cls, html) {
    status.className = "form-status " + cls;
    status.innerHTML = html;
    status.hidden = false;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function notSent(status, d, reason) {
    var url = issueUrl(d);
    var pub = d.kind === "sponsor" ? " A GitHub issue is public, so leave out anything you would rather keep private." : "";
    show(status, "warn",
      esc(reason) + " Your message was <strong>not</strong> sent. You can send it as a GitHub issue instead (your text is already filled in): " +
      '<a href="' + esc(url) + '" target="_blank" rel="noopener">Open a prefilled GitHub issue</a>.' + esc(pub));
  }

  document.querySelectorAll("form.lp-form").forEach(function (form) {
    var status = form.querySelector(".form-status");
    var submit = form.querySelector('[type="submit"]');

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var d = collect(form);

      if (!token || !chatId) {
        notSent(status, d, "Messages to the developer are not set up yet.");
        return;
      }

      submit.disabled = true;
      var old = submit.textContent;
      submit.textContent = "Sending…";
      show(status, "warn", "Sending…");

      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 15000) : null;

      fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text: telegramText(d), disable_web_page_preview: true }),
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, body: j }; });
        })
        .then(function (res) {
          if (res.ok && res.body && res.body.ok) {
            show(status, "ok", "Thank you! Your message was sent to the LangPlayer team.");
            form.reset();
          } else if (res.body && res.body.error_code === 429) {
            show(status, "err", "Too many messages right now. Please wait a minute and try again.");
          } else {
            notSent(status, d, "The message could not be delivered right now.");
          }
        })
        .catch(function () {
          notSent(status, d, "The message could not be delivered right now.");
        })
        .then(function () {
          if (timer) clearTimeout(timer);
          submit.disabled = false;
          submit.textContent = old;
        });
    });
  });
})();
