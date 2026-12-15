// coingecko-proxy: tiny allowlisted proxy so no CoinGecko key ships in the Uplift Seeker APK.
// Data provided by CoinGecko (https://www.coingecko.com/en/api).
const ALLOWED: Record<string, string[]> = {
  "simple/price": ["ids", "vs_currencies", "include_24hr_change", "include_last_updated_at", "precision"],
  "simple/supported_vs_currencies": [],
  "coins/markets": ["vs_currency", "ids", "per_page", "page", "price_change_percentage", "sparkline", "order"],
  "coins/{id}/market_chart": ["vs_currency", "days", "interval"],
  "onchain/simple/networks/solana/token_price/{addresses}": ["include_24hr_price_change"],
};
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "*" };
const cache = new Map<string, { at: number; body: string; status: number }>();
function matchRoute(path: string): string | null {
  for (const pattern of Object.keys(ALLOWED)) {
    const re = new RegExp("^" + pattern.replace(/\{[a-z]+\}/g, "[A-Za-z0-9,_-]{1,400}") + "$");
    if (re.test(path)) return pattern;
  }
  return null;
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "GET") return new Response("method not allowed", { status: 405, headers: CORS });
  const url = new URL(req.url);
  const path = (url.searchParams.get("path") ?? "").replace(/^\/+/, "");
  if (path === "" || path === "health") {
    return Response.json({ ok: true, source: "CoinGecko", attribution: "Data provided by CoinGecko" }, { headers: CORS });
  }
  const route = matchRoute(path);
  if (!route) return Response.json({ error: "path not allowed" }, { status: 400, headers: CORS });
  const out = new URLSearchParams();
  for (const k of ALLOWED[route]) { const v = url.searchParams.get(k); if (v) out.set(k, v.slice(0, 500)); }
  const key = Deno.env.get("COINGECKO_API_KEY") ?? "";
  const pro = (Deno.env.get("COINGECKO_PLAN") ?? "") === "pro";
  const isOnchain = route.startsWith("onchain/");
  if (isOnchain && !key) return Response.json({ error: "onchain endpoints need a server key" }, { status: 501, headers: CORS });
  const base = pro ? "https://pro-api.coingecko.com/api/v3/" : "https://api.coingecko.com/api/v3/";
  const target = base + path + (out.toString() ? "?" + out.toString() : "");
  const hit = cache.get(target);
  if (hit && Date.now() - hit.at < 60_000) {
    return new Response(hit.body, { status: hit.status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "public, max-age=60", "X-Cache": "HIT", "X-Data-Source": "CoinGecko" } });
  }
  const headers: Record<string, string> = { accept: "application/json" };
  if (key) headers[pro ? "x-cg-pro-api-key" : "x-cg-demo-api-key"] = key;
  try {
    const r = await fetch(target, { headers });
    const body = await r.text();
    if (r.ok) cache.set(target, { at: Date.now(), body, status: r.status });
    else if (hit) return new Response(hit.body, { status: 200, headers: { ...CORS, "Content-Type": "application/json", "X-Cache": "STALE", "X-Data-Source": "CoinGecko" } });
    return new Response(body, { status: r.status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "public, max-age=60", "X-Cache": "MISS", "X-Data-Source": "CoinGecko" } });
  } catch (e) {
    if (hit) return new Response(hit.body, { status: 200, headers: { ...CORS, "Content-Type": "application/json", "X-Cache": "STALE" } });
    return Response.json({ error: "upstream unavailable" }, { status: 502, headers: CORS });
  }
});
