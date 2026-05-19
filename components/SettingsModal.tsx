
import React, { useState, useEffect } from 'react';
import { translations } from '../utils/translations';
import { Language, ViewMode } from '../types';
import { checkCustomApiBalance } from '../services/customApiService';
import { usePricing } from '../contexts/PricingContext';
import { getDatabaseUsage, clearDatabaseStore } from '../utils/db'; // Import added

import { fetchGlobalApiSettings } from '../services/apiClient';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    language: Language;
    onNavigate?: (view: ViewMode) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, language, onNavigate }) => {
    const t = translations[language];
    const { refreshBalance, balance: globalBalance, expiresAt: globalExpiresAt } = usePricing();
    
    const [useCustom, setUseCustom] = useState(true);
    const [baseUrl, setBaseUrl] = useState('');
    const [apiKey, setApiKey] = useState('');
    const [showKey, setShowKey] = useState(false); // State for key visibility
    
    // Developer Mode State
    const [isDev, setIsDev] = useState(false);

    // Balance State (Local check for verification)
    const [balance, setBalance] = useState<string | null>(null);
    const [expiresAt, setExpiresAt] = useState<number | null | undefined>(undefined);
    const [isChecking, setIsChecking] = useState(false);
    const [checkStatus, setCheckStatus] = useState<'none' | 'success' | 'error'>('none');

    // UI State
    const [isNoticeOpen, setIsNoticeOpen] = useState(false);
    const [isStorageOpen, setIsStorageOpen] = useState(false); // Storage Accordion
    const [dbUsage, setDbUsage] = useState<{ totalBytes: number, formatBytes: string, stores: Record<string, number> } | null>(null);
    const [showAdminAuth, setShowAdminAuth] = useState(false);
    const [adminPass, setAdminPass] = useState('');
    const [authError, setAuthError] = useState(false);
    const [isVerifying, setIsVerifying] = useState(false);

    useEffect(() => {
        if (isStorageOpen && !dbUsage) {
            getDatabaseUsage().then(setDbUsage);
        }
    }, [isStorageOpen, dbUsage]);

    const handleClearStore = async (storeName: string) => {
        if (window.confirm(language === 'zh' ? `确认清理【${storeName}】数据吗？该操作不可逆转！` : `Confirm to clear [${storeName}]? This action is irreversible!`)) {
             await clearDatabaseStore(storeName);
             getDatabaseUsage().then(setDbUsage); // Refresh usage after clearing
        }
    };

    // Admin Auth Logic
    const handleAuth = async (pass: string) => {
        if (!pass) return;
        setIsVerifying(true);
        try {
            const response = await fetch('/api/auth/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: pass })
            });
            if (response.ok) {
                if (onNavigate) {
                    onNavigate('admin');
                    onClose();
                }
            } else {
                setAuthError(true);
            }
        } catch (e) {
            console.error(e);
            setAuthError(true);
        } finally {
            setIsVerifying(false);
        }
    };

    // Initialization Logic
    useEffect(() => {
        if (isOpen) {
            const storedUseCustom = localStorage.getItem('vogue_use_custom');
            setUseCustom(storedUseCustom === null ? true : storedUseCustom === 'true');
            setApiKey(localStorage.getItem('vogue_custom_key') || '');
            setShowKey(false);
            
            // Check Dev Mode
            setIsDev(localStorage.getItem('vogue_dev_mode') === 'true');

            // Fetch base url
            const localUrl = localStorage.getItem('vogue_custom_url');
            if (localUrl) {
                 setBaseUrl(localUrl);
            } else {
                 fetchGlobalApiSettings().then(cfg => {
                     setBaseUrl(cfg.baseUrl || '');
                 });
            }
            
            // Initialize with global balance if available
            setBalance(globalBalance); 
            setExpiresAt(globalExpiresAt);
            setCheckStatus('none');
            setIsNoticeOpen(false); // Reset accordion state
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]); 

    const handleSave = async () => {
        localStorage.setItem('vogue_use_custom', String(useCustom));
        localStorage.setItem('vogue_custom_url', baseUrl.trim());
        localStorage.setItem('vogue_custom_key', apiKey.trim());
        // Update global pricing context balance
        await refreshBalance();
        onClose();
    };

    const handleCheckBalance = async () => {
        if (!apiKey) return;
        
        if (!baseUrl) {
            setBalance("接口未配置"); // "API Not Configured"
            setCheckStatus('error');
            return;
        }

        setIsChecking(true);
        setBalance(null);
        setExpiresAt(undefined);
        setCheckStatus('none');

        // Use the check function locally to verify inputs before saving
        const result = await checkCustomApiBalance(baseUrl.trim(), apiKey.trim());
        
        setBalance(result.balance);
        setExpiresAt(result.expiresAt);
        setCheckStatus(result.status);
        setIsChecking(false);
    };

    const handleClearAllData = () => {
        if (window.confirm(t.confirmClear)) {
            // 1. Clear Local Storage
            localStorage.clear();
            // 2. Clear Session Storage
            sessionStorage.clear();
            // 3. Clear Cookies (Attempt)
            document.cookie.split(";").forEach((c) => {
                document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
            });
            
            // 4. Delete IndexedDB (History)
            const req = indexedDB.deleteDatabase('VogueAI_DB');
            req.onsuccess = () => window.location.reload();
            req.onerror = () => window.location.reload();
            req.onblocked = () => window.location.reload();
            
            // Fallback reload if DB callbacks hang
            setTimeout(() => window.location.reload(), 500);
        }
    };

    const formatExpiration = (timestamp: number | null | undefined) => {
        if (timestamp === undefined) return '';
        if (timestamp === null) return t.neverExpires;
        return new Date(timestamp * 1000).toLocaleDateString(language === 'en' ? 'en-US' : 'zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/80 backdrop-blur-sm animate-fade-in" onClick={onClose}>
            <div className="w-full max-w-md bg-white dark:bg-stone-900 rounded-xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden text-stone-800 dark:text-stone-200 relative flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="px-6 py-4 border-b border-stone-100 dark:border-stone-800 flex justify-between items-center bg-stone-50 dark:bg-stone-950/50 shrink-0">
                    <h2 className="text-lg font-serif font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                        {t.settingsTitle}
                    </h2>
                    <button onClick={onClose} className="text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                
                {/* Body */}
                <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar">
                    {/* Inputs - Always Visible */}
                    <div className="space-y-4 animate-fade-in">
                        
                        {/* API Base URL - Only visible in Dev Mode */}
                        {isDev && (
                            <div className="space-y-2">
                                <label className="block text-sm font-medium text-stone-600 dark:text-stone-400 flex justify-between">
                                    {t.apiBaseUrl}
                                    <span className="text-[10px] text-stone-400 bg-stone-100 dark:bg-stone-800 px-1 rounded">DEV MODE</span>
                                </label>
                                <input 
                                    type="text" 
                                    value={baseUrl}
                                    onChange={(e) => setBaseUrl(e.target.value)}
                                    className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-700 rounded-lg px-4 py-2.5 text-sm text-stone-900 dark:text-white focus:outline-none focus:border-stone-400 dark:focus:border-stone-500 transition-colors font-mono"
                                    placeholder="https://..."
                                />
                            </div>
                        )}

                        {/* API Key with Security Badge */}
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <label className="block text-sm font-medium text-stone-600 dark:text-stone-400 flex items-center gap-2">
                                    {t.apiKey}
                                    {/* Security Badge */}
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200 dark:border-green-800 cursor-help" title={language === 'zh' ? '密钥仅保存在您的浏览器本地存储中' : 'Key is stored in your browser LocalStorage only'}>
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                                            <path fillRule="evenodd" d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z" clipRule="evenodd" />
                                        </svg>
                                        {language === 'zh' ? '本地安全存储' : 'Local Safe'}
                                    </span>
                                </label>
                            </div>
                            <div className="flex gap-2">
                                <div className="relative flex-1 group">
                                    <input 
                                        type={showKey ? "text" : "password"}
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        placeholder={t.apiKeyPlaceholder}
                                        className="w-full bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-700 rounded-lg pl-10 pr-10 py-2.5 text-sm text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:border-green-500/50 focus:ring-2 focus:ring-green-500/20 transition-all font-mono tracking-tight"
                                    />
                                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-5.5-2.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM10 12a5.99 5.99 0 00-4.793 2.39A9.948 9.948 0 0010 18a9.948 9.948 0 004.793-1.61A5.99 5.99 0 0010 12z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                    <button 
                                        type="button"
                                        onClick={() => setShowKey(!showKey)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 transition-colors"
                                    >
                                        {showKey ? (
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                <path fillRule="evenodd" d="M3.28 2.22a.75.75 0 00-1.06 1.06l14.5 14.5a.75.75 0 101.06-1.06l-1.745-1.745a10.029 10.029 0 003.3-4.38 1.651 1.651 0 000-1.185A10.004 10.004 0 009.999 3a9.956 9.956 0 00-4.744 1.194L3.28 2.22zM7.752 6.69l1.092 1.092a2.5 2.5 0 013.374 3.373l1.091 1.092a4 4 0 00-5.557-5.557z" clipRule="evenodd" />
                                                <path d="M10.748 13.93l2.523 2.523a9.987 9.987 0 01-3.27.547c-4.258 0-7.894-2.66-9.337-6.41a1.651 1.651 0 010-1.186A10.007 10.007 0 012.839 6.02L6.07 9.252a4 4 0 004.678 4.678z" />
                                            </svg>
                                        ) : (
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                <path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
                                                <path fillRule="evenodd" d="M.664 10.59a1.651 1.651 0 010-1.186A10.004 10.004 0 0110 3c4.257 0 7.893 2.66 9.336 6.41.147.381.146.804 0 1.186A10.004 10.004 0 0110 17c-4.257 0-7.893-2.66-9.336-6.41zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                                <button 
                                    onClick={handleCheckBalance}
                                    disabled={!apiKey || !baseUrl || isChecking}
                                    className={`px-4 rounded-lg font-medium text-sm transition-colors whitespace-nowrap border
                                        ${isChecking 
                                            ? 'bg-stone-100 dark:bg-stone-800 text-stone-400 border-stone-200 dark:border-stone-700 cursor-wait' 
                                            : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700 hover:border-stone-300'}`}
                                >
                                    {isChecking ? t.checking : t.verifyKey}
                                </button>
                            </div>
                        </div>

                        {/* Enhanced Security Note */}
                        <div className="p-3 bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-900/30 rounded-lg flex gap-3 items-start">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0 mt-0.5">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                            </svg>
                            <div className="space-y-1">
                                <p className="text-xs font-bold text-green-800 dark:text-green-300">
                                    {language === 'zh' ? '安全承诺：数据仅本地存储' : 'Security Guarantee: Local Storage Only'}
                                </p>
                                <p className="text-xs text-green-700/80 dark:text-green-400/80 leading-relaxed">
                                    {t.customApiNote}
                                </p>
                            </div>
                        </div>

                        {/* Account & Stats Section - Always Visible */}
                        <div className="mt-4 border-t border-stone-100 dark:border-stone-800 pt-4 animate-fade-in">
                            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-200 mb-3">{t.accountSection}</h3>
                            <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-4 border border-stone-200 dark:border-stone-700/50 space-y-3">
                                {/* Balance Row */}
                                <div className="flex justify-between items-center">
                                    <span className="text-sm text-stone-500 dark:text-stone-400">{t.remainingCredits}</span>
                                    <div className="flex items-center gap-2">
                                        <span className={`text-xl font-mono font-bold ${checkStatus === 'error' ? 'text-red-500 dark:text-red-400 text-base' : 'text-stone-900 dark:text-white'}`}>
                                            {balance || '0.0'}
                                        </span>
                                        <button 
                                            onClick={handleCheckBalance} 
                                            disabled={isChecking}
                                            className="p-1 text-stone-400 hover:text-stone-900 dark:hover:text-white transition-colors"
                                            title="Refresh"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                                {/* Expiration Row */}
                                <div className="flex justify-between items-center pt-2 border-t border-stone-100 dark:border-stone-700/50">
                                    <span className="text-sm text-stone-500 dark:text-stone-400">{t.expiresAt}</span>
                                    <span className="text-sm font-mono font-medium text-stone-700 dark:text-stone-300">
                                        {formatExpiration(expiresAt)}
                                    </span>
                                </div>
                                {checkStatus === 'error' && (
                                    <p className="text-[10px] text-red-500 dark:text-red-400 mt-1 text-right">{t.invalid}</p>
                                )}
                            </div>
                        </div>

                        {/* User Notice Section - Collapsible */}
                        <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 animate-fade-in">
                            <button 
                                onClick={() => setIsNoticeOpen(!isNoticeOpen)}
                                className="w-full flex justify-between items-center text-sm font-bold text-stone-800 dark:text-stone-200 mb-3 group focus:outline-none"
                            >
                                <span className="flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-blue-500">
                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                    </svg>
                                    {t.userNoticeTitle}
                                </span>
                                <svg 
                                    xmlns="http://www.w3.org/2000/svg" 
                                    fill="none" 
                                    viewBox="0 0 24 24" 
                                    strokeWidth={2} 
                                    stroke="currentColor" 
                                    className={`w-4 h-4 text-stone-400 group-hover:text-stone-600 dark:group-hover:text-stone-300 transition-transform duration-200 ${isNoticeOpen ? 'rotate-180' : ''}`}
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                </svg>
                            </button>
                            
                            {isNoticeOpen && (
                                <div className="bg-stone-50 dark:bg-stone-950/30 rounded-lg border border-stone-200 dark:border-stone-800 p-4 text-xs text-stone-600 dark:text-stone-400 space-y-3 leading-relaxed animate-fade-in">
                                    <div>
                                        <p className="font-bold text-stone-700 dark:text-stone-300 mb-1">{t.userNoticeRule1Title}</p>
                                        <p>{t.userNoticeRule1Content}</p>
                                    </div>
                                    <div>
                                        <p className="font-bold text-stone-700 dark:text-stone-300 mb-1">{t.userNoticeRule2Title}</p>
                                        <p>{t.userNoticeRule2Content}</p>
                                    </div>
                                    <div>
                                        <p className="font-bold text-stone-700 dark:text-stone-300 mb-1">{t.userNoticeRule3Title}</p>
                                        <p>{t.userNoticeRule3Content}</p>
                                    </div>
                                    <p className="italic border-t border-stone-200 dark:border-stone-800 pt-2 mt-2">{t.userNoticeContact}</p>
                                </div>
                            )}
                        </div>

                        {/* Local Storage Management - Collapsible */}
                        <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 animate-fade-in">
                            <button 
                                onClick={() => setIsStorageOpen(!isStorageOpen)}
                                className="w-full flex justify-between items-center text-sm font-bold text-stone-800 dark:text-stone-200 mb-3 group focus:outline-none"
                            >
                                <span className="flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-green-500">
                                        <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                                        <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                                    </svg>
                                    {language === 'zh' ? '存储空间管理' : 'Storage Management'}
                                </span>
                                <div className="flex items-center gap-2">
                                    {dbUsage && <span className="text-xs text-stone-500 bg-stone-100 dark:bg-stone-800 px-1.5 py-0.5 rounded uppercase">{dbUsage.formatBytes}</span>}
                                    <svg 
                                        xmlns="http://www.w3.org/2000/svg" 
                                        fill="none" 
                                        viewBox="0 0 24 24" 
                                        strokeWidth={2} 
                                        stroke="currentColor" 
                                        className={`w-4 h-4 text-stone-400 group-hover:text-stone-600 dark:group-hover:text-stone-300 transition-transform duration-200 ${isStorageOpen ? 'rotate-180' : ''}`}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                    </svg>
                                </div>
                            </button>
                            
                            {isStorageOpen && (
                                <div className="bg-stone-50 dark:bg-stone-950/30 rounded-lg border border-stone-200 dark:border-stone-800 p-2 text-xs text-stone-600 dark:text-stone-400 animate-fade-in divide-y divide-stone-200 dark:divide-stone-800">
                                    {dbUsage ? (
                                        Object.entries(dbUsage.stores).map(([storeName, size]) => {
                                            const formatSize = (bytes: number) => {
                                                if (bytes === 0) return '0 B';
                                                const k = 1024;
                                                const dm = 2;
                                                const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
                                                const i = Math.floor(Math.log(bytes) / Math.log(k));
                                                return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
                                            };
                                            return (
                                                <div key={storeName} className="flex justify-between items-center py-2 px-2 hover:bg-stone-100 dark:hover:bg-stone-900/50 rounded transition-colors">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-stone-700 dark:text-stone-300 capitalize">{storeName}</span>
                                                        <span className="text-[10px] text-stone-500">{formatSize(size)}</span>
                                                    </div>
                                                    <button 
                                                        onClick={() => handleClearStore(storeName)}
                                                        className="text-[10px] px-2 py-1 bg-stone-200 hover:bg-red-100 hover:text-red-600 dark:bg-stone-800 dark:hover:bg-red-900/30 dark:hover:text-red-400 text-stone-600 dark:text-stone-400 rounded transition-colors"
                                                    >
                                                        {language === 'zh' ? '清理' : 'Clear'}
                                                    </button>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="px-2 py-4 text-center text-stone-400">
                                            {language === 'zh' ? '正在计算空间占用...' : 'Calculating storage size...'}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Danger Zone */}
                        <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 animate-fade-in">
                            <h3 className="text-sm font-bold text-red-600 dark:text-red-400 mb-3 uppercase tracking-wider flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                    <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                                </svg>
                                {t.dangerZone}
                            </h3>
                            <div className="bg-stone-50 dark:bg-stone-950/30 rounded-lg border border-red-100 dark:border-red-900/30 p-4">
                                <button
                                    onClick={handleClearAllData}
                                    className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-colors shadow-sm mb-3"
                                >
                                    {t.clearAllData}
                                </button>
                                <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                                    {t.clearWarning}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-stone-50 dark:bg-stone-950/50 border-t border-stone-100 dark:border-stone-800 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-2">
                        {!showAdminAuth ? (
                            <button
                                onClick={() => {
                                    setShowAdminAuth(true);
                                    setAdminPass('');
                                    setAuthError(false);
                                }}
                                className="p-2 text-stone-200 dark:text-stone-700 hover:text-stone-400 dark:hover:text-stone-400 transition-colors rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
                                title={language === 'zh' ? '管理后台' : 'Admin Panel'}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535m0 0A23.74 23.74 0 0018.795 3m.38 1.125a23.91 23.91 0 011.014 5.395m-1.014-8.81c-2.288 1.227-4.674 3.49-4.674 3.49m0 0l-5.694-5.694M14.545 10.518L6.444 2.417" /></svg>
                            </button>
                        ) : (
                            <div className="flex items-center gap-1.5 animate-in fade-in slide-in-from-left-2 duration-300">
                                <input 
                                    type="password"
                                    autoFocus
                                    value={adminPass}
                                    disabled={isVerifying}
                                    onChange={(e) => {
                                        setAdminPass(e.target.value);
                                        setAuthError(false);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            handleAuth(adminPass);
                                        }
                                    }}
                                    placeholder={isVerifying ? "..." : "••••••"}
                                    className={`w-24 bg-white dark:bg-stone-900 border ${authError ? 'border-red-500' : 'border-stone-200 dark:border-stone-700'} rounded px-2 py-1 text-[10px] focus:outline-none focus:border-stone-400 transition-colors uppercase`}
                                />
                                <button 
                                    onClick={() => handleAuth(adminPass)}
                                    disabled={isVerifying}
                                    className="p-1 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 disabled:opacity-50"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>
                                </button>
                                <button 
                                    onClick={() => setShowAdminAuth(false)}
                                    className="p-1 text-stone-400 hover:text-stone-600"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                            </div>
                        )}
                    </div>
                    <button 
                        onClick={handleSave}
                        className="px-6 py-2 bg-stone-700 dark:bg-stone-50 hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 font-bold rounded-lg transition-colors text-sm shadow-sm"
                    >
                        {t.saveConfig}
                    </button>
                </div>
            </div>
        </div>
    );
};
