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
      data = await kv.get("pricingData", "json");
    } catch (e) {
      const txt = await kv.get("pricingData");
      if (txt) {
        try { data = JSON.parse(txt); } catch(err) {}
      }
    }
    
    const defaultData = {
      aPlan: {
          title: "A套餐",
          items: [
              { amount: "10元", credits: ["100积分", "120积分"] },
              { amount: "50元", credits: ["500积分", "600积分"] },
              { amount: "100元", credits: ["1000积分", "1200积分"] },
          ]
      },
      bPlan: {
          title: "B套餐(性价比首选)",
          items: [
              { amount: "10元", credits: ["100+10积分", "120+20积分", "+当月VIP(130积分)"] },
              { amount: "50元", credits: ["500+100积分", "600+150积分", "+当月VIP(650积分)"] },
              { amount: "100元", credits: ["1000+250积分", "1200+350积分", "+双月VIP(1350积分)"] },
              { amount: "500元", credits: ["5000+1500积分", "6000+2000积分", "+年度VIP(7000积分)"] },
              { amount: "1000元", credits: ["10000积分", "12000积分"] },
          ]
      },
      footer: {
          tip: "不确定需求/短期使用选A套餐，确定长期使用/追求性价比选B套餐",
          wechatId: "GaiNianKC"
      }
    };
    
    return new Response(JSON.stringify(data || defaultData), {
      headers: { "Content-Type": "application/json" }
    });
  }

  if (request.method === "POST") {
    try {
      const body = await request.json();
      await kv.put("pricingData", JSON.stringify(body));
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
