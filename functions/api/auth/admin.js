export async function onRequest({ request, env }) {
  const kv = typeof my_kv !== "undefined" ? my_kv : (env && env.my_kv);
  
  if (!kv) {
    console.error(JSON.stringify({ 
      event: "admin_auth_error", 
      message: "KV namespace my_kv not found",
      url: request.url 
    }));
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
        console.log(JSON.stringify({
          event: "admin_password_init",
          message: "Default admin password initialized."
        }));
      }
      
      if (password === storedPassword) {
        console.log(JSON.stringify({
          event: "admin_login_success",
          url: request.url,
          timestamp: new Date().toISOString()
        }));
        return new Response(JSON.stringify({ success: true }), {
          headers: { "Content-Type": "application/json" }
        });
      } else {
        console.warn(JSON.stringify({
          event: "admin_login_failed",
          url: request.url,
          reason: "Invalid password",
          timestamp: new Date().toISOString()
        }));
        return new Response(JSON.stringify({ success: false, message: "Invalid password" }), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        });
      }
    } catch (e) {
      console.error(JSON.stringify({
        event: "admin_auth_exception",
        error: e.message,
        stack: e.stack,
        url: request.url
      }));
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }

  return new Response("Method not allowed", { status: 405 });
}
