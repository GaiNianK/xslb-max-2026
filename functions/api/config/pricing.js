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
                { originalPrice: "200元", price: "119元", credits: "1000积分", duration: "1个月", highlight: true },
                { originalPrice: "500元", price: "219元", credits: "2200积分", duration: "1个月", highlight: true },
            ],
            topUpItems: [
                { price: "100元", credits: "500积分", duration: "有效期不变" },
                { price: "200元", credits: "1000积分", duration: "有效期不变" },
                { price: "500元", credits: "2500积分", duration: "有效期不变" },
                { price: "1000元", credits: "5000积分", duration: "有效期不变" },
            ]
        },
        bPlan: {
            title: "B套餐",
            banner: "开通授权码永久有效，充值积分最低打45折",
            items: [
                { price: "659元", credits: "6000积分", duration: "永久有效", highlight: true },
                { price: "1199元", credits: "12000积分", duration: "永久有效", highlight: true },
            ],
            discountColumns: ["659元档", "1199元档"],
            discountRows: [
                { amount: "100元", credits: ["1000积分", "1200积分"] },
                { amount: "200元", credits: ["2000积分", "2400积分"] },
                { amount: "500元", credits: ["5000积分", "6000积分"] },
                { amount: "1000元", credits: ["10000积分", "12000积分"] },
            ]
        },
        footer: {
            tip: "不确定需求/短期使用选A套餐，确定长期使用/追求性价比选B套餐",
            wechatId: "GaiNianKC"
        }
    };

    // Fix corrupted data from previous versions
    if (data && (!data.aPlan || !data.aPlan.items || !data.aPlan.items[0] || data.aPlan.items[0].price === undefined)) {
        data = null;
    }
    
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
