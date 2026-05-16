export async function onRequest({ request, env }) {
  const kv = typeof my_kv !== "undefined" ? my_kv : (env && env.my_kv);
  
  if (!kv) {
    return new Response(JSON.stringify({ error: "KV namespace my_kv not found" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }

  if (request.method === "POST") {
    try {
      const { password } = await request.json();
      let storedPassword = await kv.get("adminPassword");
      
      if (storedPassword === null) {
        // Initialize default password if not set
        storedPassword = "gnk888"; 
        await kv.put("adminPassword", storedPassword);
      }
      
      if (password === storedPassword) {
        return new Response(JSON.stringify({ success: true }), {
          headers: { "Content-Type": "application/json" }
        });
      } else {
        return new Response(JSON.stringify({ success: false, message: "Invalid password" }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }

  return new Response("Method not allowed", { status: 405 });
}
