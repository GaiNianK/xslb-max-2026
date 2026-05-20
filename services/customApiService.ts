
export interface BalanceResult {
    balance: string;
    status: 'success' | 'error';
    expiresAt?: number | null;
}

export interface NoticeItem {
    date: string;
    title?: string;
    content: string;
    tag?: string; // e.g. "New", "Fix", "Promo"
}

export interface SystemStatus {
    version?: string;
    system_name?: string;
    notice?: string; // Legacy support for single string
    notices?: NoticeItem[]; // New support for timeline
    footer_html?: string;
}

// --- Pricing Types ---
export interface PricingPlanItem {
    price: string;
    originalPrice?: string;
    credits: string;
    duration: string;
    highlight?: boolean;
    extraLarge?: boolean; // New property for visual emphasis
    features?: string[]; // New property for custom features
}

export interface DiscountGridRow {
    amount: string;
    credits: string[]; // Credits for each column
}

export interface PricingData {
    aPlan: {
        title: string;
        items: PricingPlanItem[];
        topUpItems: PricingPlanItem[];
    };
    bPlan: {
        title: string;
        banner: string;
        items: PricingPlanItem[];
        discountColumns: string[]; // Headers like "399档"
        discountRows: DiscountGridRow[];
    };
    footer: {
        tip: string;
        wechatId: string;
    };
}

// --- Payment Simulation Types ---
export interface PaymentOrderResponse {
    orderId: string;
    qrCodeUrl: string;
    amount: string;
    expireTime: number;
}

// -------------------------------------------------------------------------
// Configuration
// -------------------------------------------------------------------------
const SYSTEM_NOTICE_URL = "https://gist.githubusercontent.com/GaiNianK/7f114991eb513076ebaaefd7aa75404a/raw/notice.json"; 
const PRICING_URL = "https://gist.githubusercontent.com/GaiNianK/2b9302b92a1022ad00cd2b7d25b4483b/raw/pricing.json";
export const SCROLLING_NOTICE_URL = "https://gist.githubusercontent.com/GaiNianK/bd3d7156bb23c196e4b5ec1388d24bcc/raw/scrolling_notice.txt";

// Default Pricing Data (Hardcoded from user image)
export const DEFAULT_PRICING_DATA: PricingData = {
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
        // Updated 599 to 659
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

/**
 * Smart Parser for Changelog-style text
 */
function parseSmartChangelog(text: string): NoticeItem[] {
    const notices: NoticeItem[] = [];
    const entries = text.split(/\n\s*---\s*\n/);

    for (const entry of entries) {
        const trimmed = entry.trim();
        if (!trimmed) continue;

        const lines = trimmed.split('\n');
        const firstLine = lines[0].trim();
        
        let date = new Date().toISOString().split('T')[0];
        let title = "Update";
        let tag = undefined;
        let content = trimmed;

        if (firstLine.startsWith('#')) {
            const header = firstLine.replace(/^#+\s*/, '');
            const tagMatch = header.match(/\[(.*?)\]/);
            if (tagMatch) tag = tagMatch[1];

            const dateMatch = header.match(/(\d{4}[-./]\d{2}[-./]\d{2})/);
            if (dateMatch) date = dateMatch[1].replace(/\./g, '-').replace(/\//g, '-');

            let cleanTitle = header;
            if (dateMatch) cleanTitle = cleanTitle.replace(dateMatch[0], '');
            if (tagMatch) cleanTitle = cleanTitle.replace(tagMatch[0], '');
            cleanTitle = cleanTitle.replace(/^[:\-\|\s]+|[:\-\|\s]+$/g, '');
            
            if (cleanTitle) title = cleanTitle;
            content = lines.slice(1).join('\n').trim();
        }

        if (!content && trimmed) content = trimmed;

        notices.push({ date, title, tag, content });
    }

    if (notices.length === 0 && text.trim()) {
        notices.push({
            date: new Date().toISOString().split('T')[0],
            title: "System Notice",
            content: text.trim()
        });
    }

    return notices;
}

export const getSystemStatus = async (): Promise<SystemStatus | null> => {
    try {
        const res = await fetch("/api/config/system-status");
        if (res.ok) {
            return await res.json();
        }
    } catch (e) {
        console.warn("Failed to fetch system status from backend:", e);
    }
    return null;
};

export const getScrollingNotice = async (): Promise<string | null> => {
    try {
        const res = await fetch("/api/config/scrolling-notice");
        if (res.ok) {
            const text = await res.text();
            return text.trim() || null;
        }
    } catch (e) {
        console.warn("Failed to fetch scrolling notice", e);
    }
    return null;
};

export const getPricingData = async (): Promise<PricingData> => {
    try {
        const res = await fetch("/api/config/pricing");
        if (res.ok) {
            return await res.json();
        }
    } catch (e) {
        console.warn("Failed to fetch pricing data", e);
    }
    return DEFAULT_PRICING_DATA;
};

export const checkCustomApiBalance = async (baseUrl: string, apiKey: string): Promise<BalanceResult> => {
    if (!apiKey || !baseUrl) return { balance: "接口未配置", status: 'error' };

    let cleanKey = apiKey.trim();
    if (cleanKey.toLowerCase().startsWith('bearer ')) {
        cleanKey = cleanKey.slice(7).trim();
    }

    let rootUrl = baseUrl.trim();
    if (rootUrl.endsWith('/')) rootUrl = rootUrl.slice(0, -1);
    rootUrl = rootUrl.replace(/\/chat\/completions$/, '').replace(/\/v1$/, '').replace(/\/v1beta$/, '');

    try {
        // 1. Model Permission Check (Fail fast if auth invalid)
        try {
            const modelsUrl = `${rootUrl}/v1/models`;
            const modelsRes = await fetch('/api/proxy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    targetUrl: modelsUrl,
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${cleanKey}` }
                })
            });

            if (!modelsRes.ok) return { balance: "Auth Failed", status: 'error' };

            const modelsData = await modelsRes.json();
            const availableModels = Array.isArray(modelsData.data) ? modelsData.data : [];
            const hasPermission = availableModels.some((m: any) => m.id === 'chen-xslb');

            if (!hasPermission) return { balance: "No chen-xslb", status: 'error' };

        } catch (e) {
            console.warn("Model verification failed:", e);
        }

        // 2. Credit Grants Check (The one causing 404 in screenshots)
        // Wrapped in its own try/catch so it doesn't kill the whole function
        try {
            const grantsUrl = `${rootUrl}/v1/dashboard/billing/credit_grants`;
            const res = await fetch('/api/proxy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    targetUrl: grantsUrl,
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${cleanKey}` }
                })
            });

            if (res.ok) {
                const data = await res.json();
                if (data && typeof data.total_available === 'number') {
                    const expiresAt = data.grants?.data?.[0]?.expires_at || null;
                    return { 
                        balance: Math.floor(data.total_available).toString(), 
                        status: 'success',
                        expiresAt: expiresAt
                    };
                }
            }
        } catch (e) {
            // Silently fail for credit_grants to allow fallback to subscription or generic error without crashing UI
            console.warn("Credit grants check skipped or failed:", e);
        }

        // 3. Subscription Check (Fallback)
        try {
            const subUrl = `${rootUrl}/v1/dashboard/billing/subscription`;
            const subRes = await fetch('/api/proxy', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    targetUrl: subUrl,
                    method: 'GET',
                    headers: { 'Authorization': `Bearer ${cleanKey}` }
                })
            });

            if (subRes.ok) {
                const subData = await subRes.json();
                const limitUSD = subData.hard_limit_usd;
                const accessUntil = subData.access_until || null;

                if (typeof limitUSD === 'number') {
                    const startDate = '2020-01-01';
                    const endDate = new Date();
                    endDate.setDate(endDate.getDate() + 1);
                    const endDateStr = endDate.toISOString().split('T')[0];

                    const usageUrl = `${rootUrl}/v1/dashboard/billing/usage?start_date=${startDate}&end_date=${endDateStr}`;
                    const usageRes = await fetch('/api/proxy', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            targetUrl: usageUrl,
                            method: 'GET',
                            headers: { 'Authorization': `Bearer ${cleanKey}` }
                        })
                    });

                    if (usageRes.ok) {
                        const usageData = await usageRes.json();
                        const totalUsageCents = usageData.total_usage || 0;
                        const limitPoints = limitUSD * 100;
                        const usagePoints = totalUsageCents;
                        const remaining = Math.max(0, Math.floor(limitPoints - usagePoints));

                        return { 
                            balance: remaining.toString(), 
                            status: 'success',
                            expiresAt: accessUntil
                        };
                    }
                }
            }
        } catch (e) {}

        // If we got here, models worked but billing failed. Return "Unknown" but not "Error"
        return { balance: "Unknown", status: 'error' };

    } catch (error) {
        return { balance: "Net Error", status: 'error' };
    }
};

export const checkVipModelPermission = async (baseUrl: string, apiKey: string): Promise<boolean> => {
    if (!apiKey || !baseUrl) return false;

    let cleanKey = apiKey.trim();
    if (cleanKey.toLowerCase().startsWith('bearer ')) {
        cleanKey = cleanKey.slice(7).trim();
    }

    let rootUrl = baseUrl.trim();
    if (rootUrl.endsWith('/')) rootUrl = rootUrl.slice(0, -1);
    rootUrl = rootUrl.replace(/\/chat\/completions$/, '').replace(/\/v1$/, '').replace(/\/v1beta$/, '');

    try {
        const modelsUrl = `${rootUrl}/v1/models`;
        const modelsRes = await fetch('/api/proxy', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                targetUrl: modelsUrl,
                method: 'GET',
                headers: { 'Authorization': `Bearer ${cleanKey}` }
            })
        });

        if (!modelsRes.ok) return false;

        const modelsData = await modelsRes.json();
        const availableModels = Array.isArray(modelsData.data) ? modelsData.data : [];
        return availableModels.some((m: any) => m.id === 'xslb-vip');
    } catch (e) {
        console.warn("VIP permission check failed:", e);
        return false;
    }
};

// --- Mock Payment Backend (In-Memory) ---
// This simulates a server-side database for demonstration purposes.
const mockOrderDatabase = new Map<string, 'pending' | 'paid' | 'expired'>();

export const createPaymentOrder = async (
    plan: PricingPlanItem, 
    method: 'wechat' | 'alipay'
): Promise<PaymentOrderResponse> => {
    // Simulate Network Delay
    await new Promise(resolve => setTimeout(resolve, 800));

    const orderId = `ORD_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    
    // Initialize Order State
    mockOrderDatabase.set(orderId, 'pending');

    // SIMULATION: Automatically mark as PAID after 5 seconds to show the flow working
    setTimeout(() => {
        mockOrderDatabase.set(orderId, 'paid');
        console.log(`[Mock Backend] Payment Order ${orderId} confirmed as PAID.`);
    }, 5000);

    // Return a dummy protocol link. In a real app, this comes from WeChat/Alipay API.
    // These specific links won't actually work, they are placeholders for the QR code.
    const mockQrUrl = method === 'wechat' 
        ? `weixin://wxpay/bizpayurl?pr=${Math.random().toString(36).substring(2, 12)}`
        : `https://qr.alipay.com/bax${Math.random().toString(36).substring(2, 12)}`;

    return {
        orderId,
        qrCodeUrl: mockQrUrl,
        amount: plan.price,
        expireTime: Date.now() + 300 * 1000 // 5 mins
    };
};

export const checkPaymentStatus = async (orderId: string): Promise<'pending' | 'paid' | 'expired'> => {
    // Simulate Network Delay
    await new Promise(resolve => setTimeout(resolve, 300));
    
    return mockOrderDatabase.get(orderId) || 'expired';
};
