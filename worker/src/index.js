// LangPlayer form middleman: website form -> this Worker -> Telegram.
// Secrets (set in Cloudflare, never in GitHub): TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID.
const ALLOWED_ORIGINS = new Set([
  "https://langplayer.palashh.com.bd",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);
const MAX = { summary: 200, details: 3000, message: 3000, name: 100, email: 200,
  company: 200, contactName: 100, companyUrl: 500, platform: 100, version: 50, tier: 100 };

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}
function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status, headers: { "Content-Type": "application/json", ...cors(origin) },
  });
}
function clean(v, max) {
  return String(v ?? "").trim().slice(0, max);
}
function text(d) {
  const lines = [];
  const add = (label, value) => { if (value) lines.push(`${label}: ${value}`); };
  if (d.kind === "feedback") {
    const names = { bug: "Bug report", feature: "Feature request", general: "General feedback" };
    lines.push(`LangPlayer - ${names[d.type] || "Feedback"}`, "");
    add("Summary", d.summary); add("Platform", d.platform); add("Version", d.version);
    add("Name", d.name); add("Email", d.email);
    lines.push("", d.details);
  } else {
    lines.push("LangPlayer - Sponsor request", "");
    add("Company", d.company); add("Website", d.companyUrl);
    add("Contact", d.contactName); add("Email", d.email); add("Interest", d.tier);
    lines.push("", d.message);
  }
  if (d.page) lines.push("", `From ${d.page}`);
  return lines.join("\n").slice(0, 4000);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (!ALLOWED_ORIGINS.has(origin)) return json({ ok: false, error: "origin" }, 403, origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/submit")
      return json({ ok: false, error: "not_found" }, 404, origin);
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID)
      return json({ ok: false, error: "not_configured" }, 503, origin);

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (env.RATE_LIMITER) {
      const { success } = await env.RATE_LIMITER.limit({ key: ip });
      if (!success) return json({ ok: false, error: "rate_limited" }, 429, origin);
    }

    let raw;
    try { raw = await request.json(); } catch { return json({ ok: false, error: "bad_json" }, 400, origin); }
    if (raw.website_hp) return json({ ok: true }, 200, origin); // honeypot: silently drop bots
    if (raw.kind !== "feedback" && raw.kind !== "sponsor")
      return json({ ok: false, error: "bad_kind" }, 400, origin);

    const d = { kind: raw.kind, type: clean(raw.type, 20), page: clean(raw.page, 500) };
    for (const [k, max] of Object.entries(MAX)) d[k] = clean(raw[k], max);
    if (d.kind === "feedback" && (!d.summary || !d.details))
      return json({ ok: false, error: "missing" }, 400, origin);
    if (d.kind === "sponsor" && (!d.company || !d.message))
      return json({ ok: false, error: "missing" }, 400, origin);

    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: text(d), disable_web_page_preview: true }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.ok) return json({ ok: true }, 200, origin);
    if (body.error_code === 429) return json({ ok: false, error: "rate_limited" }, 429, origin);
    return json({ ok: false, error: "delivery_failed" }, 502, origin);
  },
};
