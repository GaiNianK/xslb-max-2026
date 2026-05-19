
import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { CREDIT_COSTS } from '../utils/constants';
import { checkCustomApiBalance, checkVipModelPermission } from '../services/customApiService';
import { fetchGlobalApiSettings } from '../services/apiClient';
import { Language } from '../types';

// Define the structure of our pricing JSON
interface PricingMap {
    'xslb-sd': number;
    'xslb-2k': number; // Was 4k, now HD is 2K
    'xslb-4k': number; // Now UHD is 4K
    [key: string]: number; // Allow flexibility
}

interface PricingContextType {
    prices: PricingMap;
    isLoading: boolean;
    getCost: (type: 'image' | 'video', quality: 'standard' | 'hd' | 'uhd', isVip?: boolean) => number;
    balance: string | null;
    expiresAt: number | null | undefined; // Timestamp in seconds
    isVipUser: boolean; // New: Global VIP status
    refreshBalance: () => Promise<void>;
    validateVipAccess: (language: Language, featureName?: string) => Promise<boolean>;
}

const defaultPrices: PricingMap = {
    'xslb-sd': CREDIT_COSTS.IMAGE_SD,
    'vipCostSd': CREDIT_COSTS.IMAGE_SD,
    'xslb-2k': CREDIT_COSTS.IMAGE_HD, // HD Cost (6)
    'vipCost2k': 7,
    'xslb-4k': CREDIT_COSTS.IMAGE_UHD, // UHD Cost (6)
    'vipCost4k': 7,
};

const PricingContext = createContext<PricingContextType>({
    prices: defaultPrices,
    isLoading: false,
    getCost: () => 0,
    balance: null,
    expiresAt: undefined,
    isVipUser: false,
    refreshBalance: async () => {},
    validateVipAccess: async () => false,
});

export const PricingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [prices, setPrices] = useState<PricingMap>(defaultPrices);
    const [isLoading, setIsLoading] = useState(true);
    const [balance, setBalance] = useState<string | null>(null);
    const [expiresAt, setExpiresAt] = useState<number | null | undefined>(undefined);
    const [isVipUser, setIsVipUser] = useState(false);
    
    // Modal Alert State
    const [alertState, setAlertState] = useState<{ isOpen: boolean; title: string; message: string; confirmText: string } | null>(null);

    const refreshBalance = useCallback(async () => {
        const stored = localStorage.getItem('vogue_use_custom');
        // Default to true (use custom) if not explicitly set to 'false'
        const useCustom = stored === null ? true : stored === 'true';
        const isDev = localStorage.getItem('vogue_dev_mode') === 'true';
        let baseUrl = isDev ? localStorage.getItem('vogue_custom_url') : null;
        const apiKey = localStorage.getItem('vogue_custom_key');
        
        if (!baseUrl) {
            const globalCfg = await fetchGlobalApiSettings();
            baseUrl = globalCfg.baseUrl;
        }

        if (useCustom && baseUrl && apiKey) {
            try {
                // Run checks in parallel for speed
                const [balanceRes, vipRes] = await Promise.all([
                    checkCustomApiBalance(baseUrl, apiKey),
                    checkVipModelPermission(baseUrl, apiKey)
                ]);

                if (balanceRes.status === 'success') {
                    setBalance(balanceRes.balance);
                    setExpiresAt(balanceRes.expiresAt);
                } else {
                    setBalance(balanceRes.balance);
                    setExpiresAt(undefined);
                }
                
                setIsVipUser(vipRes); // Update global VIP status based on token
            } catch (e) {
                console.error("Failed to refresh balance/vip status", e);
            }
        } else {
            setBalance(null);
            setExpiresAt(undefined);
            setIsVipUser(false);
        }
    }, []);

    const validateVipAccess = useCallback(async (language: Language, featureName?: string): Promise<boolean> => {
        const stored = localStorage.getItem('vogue_use_custom');
        const useCustom = stored === null ? true : stored === 'true';
        const isDev = localStorage.getItem('vogue_dev_mode') === 'true';
        let baseUrl = isDev ? localStorage.getItem('vogue_custom_url') : null;
        const apiKey = localStorage.getItem('vogue_custom_key');
        
        if (!baseUrl) {
            const globalCfg = await fetchGlobalApiSettings();
            baseUrl = globalCfg.baseUrl;
        }

        let deniedMsgZh = "您的授权码没有 VIP 极速通道权限。\n请联系管理员开通企业专属通道。";
        let deniedMsgEn = "Your auth code does not have VIP access.\nPlease contact administrator.";

        if (featureName === 'facelab') {
            deniedMsgZh = "您的授权码没有捏脸系统使用权限。\n请联系管理员开通企业专属捏脸系统权限。";
            deniedMsgEn = "Your auth code does not have Face Lab permission.\nPlease contact administrator to enable it.";
        }

        // Localized Texts
        const t = language === 'zh' ? {
            missingTitle: "配置缺失",
            missingMsg: "VIP 极速模式仅限企业用户使用。\n请先在设置中配置企业授权码或联系管理员开通企业授权码。",
            deniedTitle: "无权访问",
            deniedMsg: deniedMsgZh,
            errorTitle: "验证失败",
            errorMsg: "网络连接失败或配置无效，无法验证 VIP 权限。\n请检查您的网络设置。",
            confirm: "确认"
        } : {
            missingTitle: "Missing Config",
            missingMsg: "VIP Speed Mode is for enterprise users only.\nPlease configure a valid auth code in settings or contact administrator.",
            deniedTitle: "Access Denied",
            deniedMsg: deniedMsgEn,
            errorTitle: "Validation Error",
            errorMsg: "Network error or invalid config.\nPlease check your connection.",
            confirm: "Confirm"
        };

        if (!useCustom || !baseUrl || !apiKey) {
            setAlertState({
                isOpen: true,
                title: t.missingTitle,
                message: t.missingMsg,
                confirmText: t.confirm
            });
            return false;
        }

        try {
            const hasPermission = await checkVipModelPermission(baseUrl, apiKey);
            if (!hasPermission) {
                setAlertState({
                    isOpen: true,
                    title: t.deniedTitle,
                    message: t.deniedMsg,
                    confirmText: t.confirm
                });
            }
            // Sync local state if check was manual
            setIsVipUser(hasPermission); 
            return hasPermission;
        } catch (e) {
            console.error("VIP check error", e);
            setAlertState({
                isOpen: true,
                title: t.errorTitle,
                message: t.errorMsg,
                confirmText: t.confirm
            });
            return false;
        }
    }, []);

    useEffect(() => {
        const fetchPricing = async () => {
            try {
                // Attempt to fetch custom credit costs from backend
                const res = await fetch('/api/config/credit-cost');
                const contentType = res.headers.get('content-type');
                if (res.ok && contentType && contentType.includes('application/json')) {
                    const data = await res.json();
                    setPrices(prev => ({ ...prev, ...data }));
                    console.log("Loaded dynamic pricing:", data);
                } else if (res.ok) {
                    console.warn("credit cost config returned non-JSON content. Using default prices.");
                }
            } catch (e) {
                console.warn("Could not load credit costs, using default prices.", e);
            } finally {
                setIsLoading(false);
            }
        };

        fetchPricing();
        refreshBalance();
    }, [refreshBalance]);

    const getCost = useCallback((type: 'image' | 'video', quality: 'standard' | 'hd' | 'uhd', isVip?: boolean) => {
        if (type === 'image') {
            // VIP Override for High Quality Images
            if (isVip) {
                if (quality === 'uhd') return prices['vipCost4k'] || prices['xslb-4k'] || 7;
                if (quality === 'hd') return prices['vipCost2k'] || prices['xslb-2k'] || 7;
                return prices['vipCostSd'] || prices['xslb-sd'] || 1;
            }
            if (quality === 'uhd') return prices['xslb-4k'] || 6;
            return quality === 'hd' ? prices['xslb-2k'] : prices['xslb-sd'];
        } else {
            // For generic video type usage (Product Video)
            return quality === 'hd' ? prices['xslb-so15'] : prices['xslb-so10'];
        }
    }, [prices]);

    const value = useMemo(() => ({
        prices,
        isLoading,
        getCost,
        balance,
        expiresAt,
        isVipUser,
        refreshBalance,
        validateVipAccess
    }), [prices, isLoading, getCost, balance, expiresAt, isVipUser, refreshBalance, validateVipAccess]);

    return (
        <PricingContext.Provider value={value}>
            {children}
            
            {/* Global Alert Modal for VIP Validation */}
            {alertState && alertState.isOpen && (
                <div 
                    className="fixed inset-0 z-[999] flex items-center justify-center bg-stone-950/70 backdrop-blur-sm p-4 animate-fade-in"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-2xl max-w-sm w-full p-6 text-center border border-stone-200 dark:border-stone-800 transform transition-all scale-100">
                        <div className="mx-auto w-14 h-14 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-4 text-red-500 shadow-sm">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-7 h-7">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                            </svg>
                        </div>
                        <h3 className="text-xl font-bold text-stone-900 dark:text-white mb-2">{alertState.title}</h3>
                        <p className="text-sm text-stone-500 dark:text-stone-400 mb-6 leading-relaxed whitespace-pre-line">
                            {alertState.message}
                        </p>
                        <button 
                            onClick={() => setAlertState(null)}
                            className="w-full py-3.5 bg-stone-900 dark:bg-white text-white dark:text-stone-900 rounded-xl font-bold text-sm hover:opacity-90 transition-opacity shadow-lg"
                        >
                            {alertState.confirmText || "Confirm"}
                        </button>
                    </div>
                </div>
            )}
        </PricingContext.Provider>
    );
};

export const usePricing = () => useContext(PricingContext);
