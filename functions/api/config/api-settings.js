export async function onRequest({ request, env }) {
  const kv = typeof my_kv !== "undefined" ? my_kv : (env && env.my_kv);
  
  if (!kv) {
    return new Response(JSON.stringify({ error: "KV namespace my_kv not found" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }

  if (request.method === "GET") {
    let data;
    try {
      data = await kv.get("apiSettings", "json");
    } catch (e) {
      const txt = await kv.get("apiSettings");
      if (txt) {
        try { data = JSON.parse(txt); } catch(err) {}
      }
    }
    
    const defaultData = {
        baseUrl: "",
        modelSd: "xslb-sd",
        model2k: "xslb-2k",
        model4k: "xslb-4k",
        vipSuffixSd: "-vip",
        vipSuffix2k: "-vip",
        vipSuffix4k: "-vip",
        modelVideo: "gemini-3-flash-preview"
    };
    
    return new Response(JSON.stringify({ ...defaultData, ...(data || {}) }), {
      headers: { "Content-Type": "application/json" }
    });
  }

  if (request.method === "POST") {
    try {
      const body = await request.json();
      await kv.put("apiSettings", JSON.stringify(body));
      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }

  return new Response("Method not allowed", { status: 405 });
}
