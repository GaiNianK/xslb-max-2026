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
      data = await kv.get("scrollingNotice");
    } catch (e) {
    }
    
    const defaultData = "🎉 欢迎使用全新的 Admin 控制面板！可以在这里随时修改滚动通知。";
    
    return new Response(data !== null ? data : defaultData, {
      headers: { "Content-Type": "text/plain" }
    });
  }

  if (request.method === "POST") {
    try {
      const body = await request.json();
      await kv.put("scrollingNotice", body.notice || "");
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
