import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const DATA_FILE = path.join(process.cwd(), "admin_data.json");

// Default Initial Data based on the app's current defaults
let systemStatus = {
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

let scrollingNotice = "🎉 欢迎使用全新的 Admin 控制面板！可以在这里随时修改滚动通知。";

let pricingData = {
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

let creditCostsData = {
    'xslb-sd': 1,
    'xslb-2k': 6,
    'xslb-4k': 6,
};

// Load data from file if it exists
if (fs.existsSync(DATA_FILE)) {
    try {
        const fileContent = fs.readFileSync(DATA_FILE, "utf-8");
        const parsed = JSON.parse(fileContent);
        if (parsed.systemStatus) systemStatus = parsed.systemStatus;
        if (parsed.scrollingNotice) scrollingNotice = parsed.scrollingNotice;
        if (parsed.pricingData) pricingData = parsed.pricingData;
        if (parsed.creditCostsData) creditCostsData = parsed.creditCostsData;
    } catch (e) {
        console.error("Failed to parse admin_data.json, using defaults.");
    }
}

// Function to save data to file
function saveData() {
    try {
        const dataToSave = {
            systemStatus,
            scrollingNotice,
            pricingData,
            creditCostsData
        };
        fs.writeFileSync(DATA_FILE, JSON.stringify(dataToSave, null, 2), "utf-8");
    } catch (e) {
        console.error("Failed to save data to admin_data.json");
    }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API Routes for Admin Management ---
  
  // 1. System Status (Announcement)
  app.get("/api/config/system-status", (req, res) => {
    res.json(systemStatus);
  });
  app.post("/api/config/system-status", (req, res) => {
    systemStatus = req.body;
    saveData();
    res.json({ success: true });
  });

  // 2. Scrolling Notice
  app.get("/api/config/scrolling-notice", (req, res) => {
    res.send(scrollingNotice);
  });
  app.post("/api/config/scrolling-notice", (req, res) => {
    scrollingNotice = req.body.notice;
    saveData();
    res.json({ success: true });
  });

  // 3. Pricing Data
  app.get("/api/config/pricing", (req, res) => {
    res.json(pricingData);
  });
  app.post("/api/config/pricing", (req, res) => {
    pricingData = req.body;
    saveData();
    res.json({ success: true });
  });


  // 4. Credit Costs
  app.get("/api/config/credit-cost", (req, res) => {
    res.json(creditCostsData);
  });
  app.post("/api/config/credit-cost", (req, res) => {
    creditCostsData = req.body;
    saveData();
    res.json({ success: true });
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
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
