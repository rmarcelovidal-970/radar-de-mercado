/**
 * Radar de Mercado 1.4 — Cloudflare Worker API + static assets.
 * All third-party requests run server-side to avoid browser CORS restrictions.
 */
const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store, max-age=0",
  "x-content-type-options": "nosniff",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

async function upstream(url, headers = {}, timeoutMs = 15000) {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; RadarDeMercado/1.4; +https://developers.cloudflare.com/workers/)",
      "Accept": "application/json,text/plain,text/html,*/*",
      ...headers,
    },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: "follow",
  });
  if (!response.ok) throw new Error(`Proveedor respondió HTTP ${response.status}`);
  return response;
}

async function handleApi(request) {
  const url = new URL(request.url);
  if (request.method !== "GET") return json({ error: "Método no permitido" }, 405);

  if (url.pathname === "/api/health") {
    return json({ ok: true, app: "Radar de Mercado", version: "1.4", serverTime: new Date().toISOString() });
  }

  if (url.pathname === "/api/senta") {
    try {
      const r = await upstream("https://r.jina.ai/https://sentadata.com/herramientas/cotizaciones", { "Accept": "text/plain" }, 20000);
      const body = await r.text();
      if (!body || body.length < 100) throw new Error("Senta devolvió una respuesta vacía o incompleta");
      return new Response(body, {
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "no-store, max-age=0",
          "x-radar-source": "Senta / lector público",
        },
      });
    } catch (e) {
      return json({ error: `No se pudo consultar Senta: ${e.message}` }, 502);
    }
  }

  if (url.pathname === "/api/crypto") {
    try {
      const r = await upstream("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true");
      return new Response(await r.text(), { headers: JSON_HEADERS });
    } catch (e) {
      return json({ error: `CoinGecko: ${e.message}` }, 502);
    }
  }

  if (url.pathname === "/api/crypto/history") {
    const days = url.searchParams.get("days");
    if (!["5", "30", "90"].includes(days)) return json({ error: "Período no válido" }, 400);
    try {
      const r = await upstream(`https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=${days}`);
      return new Response(await r.text(), { headers: JSON_HEADERS });
    } catch (e) {
      return json({ error: `Histórico CoinGecko: ${e.message}` }, 502);
    }
  }

  if (url.pathname === "/api/chart") {
    const symbol = url.searchParams.get("symbol") || "";
    const range = url.searchParams.get("range") || "5d";
    if (!/^[A-Z0-9^.-]{1,24}$/.test(symbol) || !["5d", "1mo", "3mo"].includes(range)) {
      return json({ error: "Símbolo o período no válido" }, 400);
    }
    try {
      const endpoint = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=1d`;
      const r = await upstream(endpoint, { "Accept": "application/json" }, 20000);
      const payload = await r.json();
      if (payload?.chart?.error) throw new Error(payload.chart.error.description || "Yahoo Finance no dispone del histórico");
      if (!payload?.chart?.result?.[0]?.timestamp?.length) throw new Error("Yahoo Finance no devolvió cierres para este símbolo");
      return json(payload);
    } catch (e) {
      return json({ error: `Histórico ${symbol}: ${e.message}` }, 502);
    }
  }

  return json({ error: "Ruta API inexistente" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return handleApi(request);
    return env.ASSETS.fetch(request);
  },
};
