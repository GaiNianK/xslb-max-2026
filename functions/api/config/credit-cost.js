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
      data = await kv.get("creditCostsData", "json");
    } catch (e) {
      const txt = await kv.get("creditCostsData");
      if (txt) {
        try { data = JSON.parse(txt); } catch(err) {}
      }
    }
    
    const defaultData = {
        'xslb-sd': 1,
        'vipCostSd': 1,
        'xslb-2k': 6,
        'vipCost2k': 7,
        'xslb-4k': 6,
        'vipCost4k': 7,
    };
    
    return new Response(JSON.stringify({ ...defaultData, ...(data || {}) }), {
      headers: { "Content-Type": "application/json" }
    });
  }

  if (request.method === "POST") {
    try {
      const body = await request.json();
      await kv.put("creditCostsData", JSON.stringify(body));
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
