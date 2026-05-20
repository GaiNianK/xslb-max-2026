export async function onRequest({ request, env }) {
  // Handle cross-origin preflight requests (OPTIONS)
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    });
  }

  // Only allow POST request for actual proxying
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { targetUrl, method = "POST", headers = {}, body } = await request.json();

    if (!targetUrl) {
      return new Response(JSON.stringify({ error: "Missing targetUrl" }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
      });
    }

    // Strip out standard forbidden headers that we shouldn't send forward
    const cleanHeaders = { ...headers };
    delete cleanHeaders.host;
    delete cleanHeaders.origin;
    delete cleanHeaders.referer;

    // Send backend-to-backend fetch request to the real api provider
    const response = await fetch(targetUrl, {
      method,
      headers: cleanHeaders,
      body: body ? JSON.stringify(body) : undefined
    });

    // Clone and sanitize headers to comply with edge environment standards
    const responseHeaders = new Headers(response.headers);
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");
    responseHeaders.delete("transfer-encoding");
    responseHeaders.delete("connection");

    // Enforce CORS and fallback content type
    responseHeaders.set("Access-Control-Allow-Origin", "*");
    if (!responseHeaders.has("Content-Type")) {
      responseHeaders.set("Content-Type", "application/json");
    }

    // Buffer output to avoid Node/CDN stream piping bugs
    const data = await response.arrayBuffer();

    // Stream and pipe Web Standard body back to client
    return new Response(data, {
      status: response.status,
      headers: responseHeaders
    });

  } catch (e) {
    console.error("Edge proxy error:", e);
    return new Response(JSON.stringify({ error: e.message || "Proxy failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
    });
  }
}
