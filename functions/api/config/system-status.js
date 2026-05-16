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
      data = await kv.get("systemStatus", "json");
    } catch (e) {
      const txt = await kv.get("systemStatus");
      if (txt) {
        try { data = JSON.parse(txt); } catch(err) {}
      }
    }
    
    const defaultData = {
      version: "1.0.0",
      notices: [
        {
          id: "1",
          date: "2024-04-20",
          title: "v1.0 版本上线",
          label: "New",
          content: "全新 AI 写实写真功能上线！支持自定义提示词，高保真还原人物特征。"
        }
      ],
      footer_html: ""
    };
    
    return new Response(JSON.stringify(data || defaultData), {
      headers: { "Content-Type": "application/json" }
    });
  }

  if (request.method === "POST") {
    try {
      const body = await request.json();
      await kv.put("systemStatus", JSON.stringify(body));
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
