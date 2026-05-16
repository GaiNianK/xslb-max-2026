export async function onRequestPost({ request }) {
    try {
        const body = await request.json();
        
        // Log to EdgeOne Log Analytics
        console.log("=== USER_ACTION_LOG ===", JSON.stringify({
            ...body,
            timestamp: new Date().toISOString(),
            url: request.url,
            userAgent: request.headers.get("user-agent") || "unknown",
            clientIp: request.headers.get("cf-connecting-ip") || "unknown"
        }));

        return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
        });
    } catch (e) {
        console.error("Log Analytics Parse Error:", e);
        return new Response(JSON.stringify({ error: "Invalid log payload" }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
        });
    }
}
