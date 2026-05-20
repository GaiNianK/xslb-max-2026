import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

// --- Robust Patches for "undefined" JSON Parsing Errors ---
const originalJsonParse = JSON.parse;
JSON.parse = function (text, reviver) {
  if (text === undefined || text === 'undefined') {
    return undefined;
  }
  if (text === null || typeof text === 'string' && text.trim() === '') {
    return null;
  }
  return originalJsonParse.call(this, text, reviver);
};
// -----------------------------------------------------------

const DATA_FILE = path.join(process.cwd(), "admin_data.json");

// Local simulation of EdgeOne Pages KV
class SimulatedEdgeOneKV {
    private data: Record<string, any> = {};

    constructor(private filePath: string) {
        if (fs.existsSync(filePath)) {
            try {
                const content = fs.readFileSync(filePath, "utf-8").trim();
                this.data = (content && content !== 'undefined') ? JSON.parse(content) : {};
            } catch (e) {
                console.error("Failed to parse local KV file, starting fresh.");
                this.data = {};
            }
        }
    }

    async get(key: string, type?: string | { type: string }): Promise<any> {
        let val = this.data[key];
        if (val === undefined) return null;

        const typeStr = typeof type === 'object' ? type.type : type;
        if (typeStr === 'json') {
            try {
                return (typeof val === 'string' && val !== 'undefined') ? JSON.parse(val) : val;
            } catch (e) {
                return null;
            }
        }
        return typeof val === 'string' ? val : JSON.stringify(val);
    }

    async put(key: string, value: any): Promise<void> {
        this.data[key] = value;
        fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), "utf-8");
    }

    async delete(key: string): Promise<void> {
        delete this.data[key];
        fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), "utf-8");
    }
}

// Global simulated KV instance mapping to local file for dev preview
// In EdgeOne Pages, 'my_kv' would be injected in 'env'
const my_kv = new SimulatedEdgeOneKV(DATA_FILE);

// Default Initial Data based on the app's current defaults
let defaultSystemStatus = {
  version: "1.0.0",
  notices: [
    {
      date: new Date().toISOString().split('T')[0],
      title: "系统更新",
      content: "欢迎使用管理控制台！您可以从这里管理公告。"
    }
  ],
  footer_html: ""
};

let defaultScrollingNotice = "🎉 欢迎使用全新的 Admin 控制面板！可以在这里随时修改滚动通知。";

let defaultPricingData = {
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

let defaultCreditCostsData = {
    'xslb-sd': 1,
    'vipCostSd': 1,
    'xslb-2k': 6,
    'vipCost2k': 7,
    'xslb-4k': 6,
    'vipCost4k': 7,
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // --- API Routes for Admin Management ---
  // These use the simulated my_kv to match EdgeOne Pages KV semantics

  // 1. System Status (Announcement)
  app.get("/api/config/system-status", async (req, res) => {
    let data = await my_kv.get("systemStatus", { type: "json" });
    res.json(data || defaultSystemStatus);
  });
  app.post("/api/config/system-status", async (req, res) => {
    await my_kv.put("systemStatus", req.body);
    res.json({ success: true });
  });

  // 2. Scrolling Notice
  app.get("/api/config/scrolling-notice", async (req, res) => {
    let data = await my_kv.get("scrollingNotice");
    res.send(data !== null ? data : defaultScrollingNotice);
  });
  app.post("/api/config/scrolling-notice", async (req, res) => {
    await my_kv.put("scrollingNotice", req.body.notice);
    res.json({ success: true });
  });

  // 3. Pricing Data
  app.get("/api/config/pricing", async (req, res) => {
    let data = await my_kv.get("pricingData", { type: "json" });
    res.json(data || defaultPricingData);
  });
  app.post("/api/config/pricing", async (req, res) => {
    await my_kv.put("pricingData", req.body);
    res.json({ success: true });
  });

  // 4. Credit Costs
  app.get("/api/config/credit-cost", async (req, res) => {
    let data = await my_kv.get("creditCostsData", { type: "json" });
    res.json({ ...defaultCreditCostsData, ...(data || {}) });
  });
  app.post("/api/config/credit-cost", async (req, res) => {
    await my_kv.put("creditCostsData", req.body);
    res.json({ success: true });
  });

  // 5. API Settings
  app.get("/api/config/api-settings", async (req, res) => {
    let data = await my_kv.get("apiSettings", { type: "json" });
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
    res.json({ ...defaultData, ...(data || {}) });
  });
  app.post("/api/config/api-settings", async (req, res) => {
    await my_kv.put("apiSettings", req.body);
    res.json({ success: true });
  });

  // 6. Admin Authentication
  app.post("/api/auth/admin", async (req, res) => {
    const { password } = req.body;
    let storedPassword = await my_kv.get("adminPassword");
    if (storedPassword === null) {
      // Initialize default password if not set
      storedPassword = "gnk888"; 
      await my_kv.put("adminPassword", storedPassword);
    }
    
    if (password === storedPassword) {
      res.json({ success: true });
    } else {
      res.status(401).json({ success: false, message: "Invalid password" });
    }
  });

  // 6. User Action Logging
  app.post("/api/log", async (req, res) => {
    // Mock the EdgeOne log behavior locally
    console.log("=== USER_ACTION_LOG (LOCAL MOCK) ===", JSON.stringify({
      ...req.body,
      timestamp: new Date().toISOString(),
      url: req.url,
      userAgent: req.headers["user-agent"] || "unknown",
      clientIp: req.ip || "unknown"
    }, null, 2));
    res.json({ success: true });
  });

  // --- External API CORS Proxy ---
  app.post("/api/proxy", async (req, res) => {
    const { targetUrl, method = "POST", headers = {}, body } = req.body;
    
    if (!targetUrl) {
      return res.status(400).json({ error: "Missing targetUrl" });
    }

    try {
      // Remove restricted headers instead of setting to undefined
      const cleanHeaders = { ...headers };
      delete cleanHeaders.host;
      delete cleanHeaders.origin;
      delete cleanHeaders.referer;

      const response = await fetch(targetUrl, {
        method,
        headers: cleanHeaders,
        body: body ? JSON.stringify(body) : undefined
      });

      // Stream the response back to the client
      res.status(response.status);
      response.headers.forEach((value, name) => {
        // Forward safe headers
        if (!['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(name.toLowerCase())) {
          res.setHeader(name, value);
        }
      });

      const contentType = response.headers.get("content-type") || "";
      const isEventStream = contentType.includes("text/event-stream");

      if (response.body && isEventStream) {
        // Node 18+ Web Streams to Express Node Streams (Stream only for true Server-Sent Events)
        const reader = response.body.getReader();
        const sendChunks = async () => {
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              res.write(Buffer.from(value));
            }
            res.end();
          } catch (e) {
            console.error("Error streaming to client", e);
            res.end();
          }
        };
        sendChunks();
      } else {
        // For non-stream responses (JSON configs, large base64 image data, etc.), 
        // read the full buffer directly and send it in one piece. This prevents 
        // incomplete response truncation resulting in SyntaxError: "unexpected end of JSON input"
        const buffer = await response.arrayBuffer();
        res.send(Buffer.from(buffer));
      }
    } catch (e) {
      console.error("Proxy error:", e);
      res.status(500).json({ error: e instanceof Error ? e.message : "Proxy failed" });
    }
  });

  // --- Vite Middleware for Development ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production statically served files
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
