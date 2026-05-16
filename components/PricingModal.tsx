
import React, { useState, useEffect } from 'react';
import { PricingData, PricingPlanItem } from '../services/customApiService';
import { Spinner } from './Spinner';

interface PricingModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: PricingData;
}

type PaymentMethod = 'wechat' | 'alipay';
type PaymentStep = 'selection' | 'payment' | 'success';
type PlanTab = 'a-plan' | 'b-plan';

interface SelectedPackage {
    price: string;
    credits: string;
    planName: string;
    duration: string;
}

// --- Icons & Assets ---
const CheckIcon = () => (
    <svg className="w-3.5 h-3.5 text-stone-800 dark:text-stone-200 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
);

const CrownIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
    </svg>
);

// --- Sub-Component: Plan Card ---
const PlanCard: React.FC<{
    item: PricingPlanItem;
    index: number;
    type: 'a' | 'b' | 'top-up';
    title: string;
    subTitle?: string;
    onSelect: () => void;
    isBestValue?: boolean;
}> = ({ item, index, type, title, subTitle, onSelect, isBestValue }) => {
    // Parse numeric values for calculation
    const pStr = String(item.price || (item as any).amount || '0');
    const cStr = Array.isArray(item.credits) ? item.credits[0] : String(item.credits || '0');
    const priceNum = parseFloat(pStr.replace(/[^\d.]/g, '')) || 0;
    const creditsNum = parseFloat(cStr.replace(/[^\d.]/g, '')) || 0;
    
    // Calculations
    // Assumption: 2 credits per standard image
    const imageCount = Math.floor(creditsNum / 2);
    // Cost per credit
    const perCreditCost = creditsNum > 0 ? (priceNum / creditsNum).toFixed(3) : '0';

    const features: string[] = [];

    // 1. Image Estimation & Cost (The "Math")
    if (imageCount > 0) {
        features.push(`约可生成 ${imageCount} 张图片`);
        features.push(`折合 ${perCreditCost}元 / 积分`);
    }

    // 2. Concurrency Limits (Specific Request)
    if (type === 'a') {
        features.push("单项功能并发: 3个");
        features.push("可补差价升级B套餐");
    } else if (type === 'b') {
        features.push("单项功能并发: 6个");
    }

    // 3. Standard Benefits
    if (type === 'b') {
        features.push("高速生成通道");
        features.push("授权码永久有效");
        features.push("充值积分优惠");
    }

    return (
        <div className={`relative flex flex-col p-5 bg-white dark:bg-stone-800 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${isBestValue ? 'border-amber-400 dark:border-amber-500 shadow-md ring-1 ring-amber-400/20' : 'border-stone-200 dark:border-stone-700'} h-full w-full sm:w-80`}>
            
            {/* Best Value Badge */}
            {isBestValue && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-sm whitespace-nowrap z-10">
                    最划算 / Best Value
                </div>
            )}

            {/* Header */}
            <div className="flex items-center gap-2 mb-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${type === 'b' ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                    <CrownIcon className="w-5 h-5" />
                </div>
                <div>
                    <h3 className="font-bold text-stone-900 dark:text-stone-100 text-base">{title}</h3>
                    {subTitle && <p className="text-[10px] text-stone-500 dark:text-stone-400">{subTitle}</p>}
                </div>
            </div>

            {/* Price */}
            <div className="mt-2 mb-4 flex items-baseline gap-1">
                <span className="text-sm font-bold text-stone-900 dark:text-stone-100">¥</span>
                <span className="text-4xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">{pStr.replace('元', '')}</span>
                {item.originalPrice && (
                    <span className="ml-2 text-xs text-stone-400 line-through decoration-stone-400 decoration-1">
                        {item.originalPrice}
                    </span>
                )}
            </div>

            {/* Main Action Button */}
            <button
                onClick={onSelect}
                className={`w-full py-2.5 rounded-xl font-bold text-sm transition-all mb-4 ${
                    isBestValue 
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-500/20 hover:opacity-90'
                    : 'bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200'
                }`}
            >
                立即开通
            </button>

            {/* Key Benefits Highlight Box */}
            <div className="bg-stone-50 dark:bg-stone-900/50 rounded-xl p-3 mb-4 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                    <span className="text-stone-500 dark:text-stone-400 font-medium">获得积分</span>
                    <span className="font-bold text-stone-800 dark:text-stone-200">{cStr}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                    <span className="text-stone-500 dark:text-stone-400 font-medium">有效期</span>
                    <span className="font-bold text-stone-800 dark:text-stone-200">{item.duration || (type === "a" ? "1个月" : "永久有效")}</span>
                </div>
            </div>

            {/* Feature List */}
            <div className="space-y-2.5 flex-1">
                {features.map((feat, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
                        <CheckIcon />
                        <span>{feat}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export const PricingModal: React.FC<PricingModalProps> = ({ isOpen, onClose, data }) => {
    const [step, setStep] = useState<PaymentStep>('selection');
    const [selectedPkg, setSelectedPkg] = useState<SelectedPackage | null>(null);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('wechat');
    const [activeTab, setActiveTab] = useState<PlanTab>('a-plan');
    
    // Image Loading State
    const [imageLoading, setImageLoading] = useState(true);
    const [imageError, setImageError] = useState(false);
    const [currentQrSrc, setCurrentQrSrc] = useState("");
    
    useEffect(() => {
        if (isOpen) {
            setStep('selection');
            setSelectedPkg(null);
            // Default tab
            setActiveTab('a-plan');
        }
    }, [isOpen]);

    useEffect(() => {
        setImageLoading(true);
        setImageError(false);
        if (paymentMethod === 'wechat') {
            setCurrentQrSrc("/assets/payment-wechat.jpg");
        } else {
            setCurrentQrSrc("/assets/payment-alipay.jpg");
        }
    }, [paymentMethod]);

    const handleSelectPackage = (item: Partial<PricingPlanItem>, planName: string) => {
        const pkg = {
            price: item.price || (item as any).amount || "0",
            credits: Array.isArray(item.credits) ? item.credits[0] : (item.credits || "0"),
            planName: planName,
            duration: item.duration || "长期有效"
        };
        setSelectedPkg(pkg);
        setStep('payment');
    };

    const handlePaid = () => setStep('success');
    const handleBack = () => {
        setStep('selection');
        setSelectedPkg(null);
    };

    const handleImageError = () => {
        if (currentQrSrc.startsWith('/assets/')) {
            const cdnUrl = paymentMethod === 'wechat' 
                ? "https://cdn.jsdelivr.net/gh/GaiNianK/shoukuanma/payment-wechat.jpg"
                : "https://cdn.jsdelivr.net/gh/GaiNianK/shoukuanma/payment-alipay.jpg";
            setCurrentQrSrc(cdnUrl);
        } else {
            setImageLoading(false);
            setImageError(true);
        }
    };

    const getPlanTitle = (type: string, index: number) => {
        if (type === 'b') {
            const bLevels = ["大师版", "专业大师版", "旗舰版"];
            return bLevels[index] || "高级版";
        }
        const levels = ["基础版", "专业版", "大师版", "旗舰版"];
        return levels[index] || "标准版";
    };

    // Helper to calculate unit cost
    const calculateUnitCost = (priceStr: any, creditStr: any) => {
        const p = String(priceStr || "0");
        const c = Array.isArray(creditStr) ? String(creditStr[0]) : String(creditStr || "0");
        const price = parseFloat(p.replace(/[^\d.]/g, ''));
        const credits = parseFloat(c.replace(/[^\d.]/g, ''));
        if (!price || !credits) return null;
        return (price / credits).toFixed(3);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-stone-950/70 backdrop-blur-md p-4 animate-fade-in" onClick={onClose}>
            <div 
                className={`w-full bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden flex flex-col max-h-[95vh] transition-all duration-300 ease-in-out ${step === 'selection' ? 'max-w-5xl' : 'max-w-xl'}`}
                onClick={e => e.stopPropagation()}
            >
                {/* Header with Tabs */}
                <div className={`pt-6 px-6 pb-2 bg-white dark:bg-stone-900 shrink-0 flex flex-col items-center relative ${step !== 'selection' ? 'border-b border-stone-100 dark:border-stone-800 pb-4' : ''}`}>
                    <button onClick={onClose} className="absolute top-6 right-6 p-2 bg-stone-100 dark:bg-stone-800 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 transition-colors z-10">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>

                    {step === 'selection' ? (
                        <>
                            <h2 className="text-2xl font-serif font-bold text-stone-900 dark:text-stone-100 mb-6">选择您的套餐</h2>
                            
                            {/* Tabs */}
                            <div className="flex p-1.5 bg-stone-100 dark:bg-stone-800 rounded-full mb-2">
                                <button 
                                    onClick={() => setActiveTab('a-plan')}
                                    className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'a-plan' ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-sm' : 'text-stone-500 dark:text-stone-400 hover:text-stone-700'}`}
                                >
                                    {data?.aPlan?.title || "A套餐"} (月付)
                                </button>
                                <button 
                                    onClick={() => setActiveTab('b-plan')}
                                    className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${activeTab === 'b-plan' ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-sm' : 'text-stone-500 dark:text-stone-400 hover:text-stone-700'}`}
                                >
                                    {data?.bPlan?.title || "B套餐"} (永久)
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="w-full flex items-center justify-center">
                            <div className="flex items-center gap-3">
                                <button onClick={handleBack} className="p-2 -ml-2 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500 transition-colors absolute left-6 top-6">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                                        <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                                    </svg>
                                </button>
                                <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">{step === 'success' ? '提交成功' : '扫码支付'}</h2>
                            </div>
                        </div>
                    )}
                </div>

                {/* Content Area */}
                <div className="flex-grow overflow-y-auto custom-scrollbar p-6 bg-stone-50/50 dark:bg-stone-950/30">
                    
                    {step === 'selection' && (
                        <div className="animate-fade-in w-full">
                            {/* A Plan Content */}
                            {activeTab === 'a-plan' && data?.aPlan && (
                                <div className="flex flex-col gap-8 max-w-2xl mx-auto w-full">
                                    <div className="flex flex-wrap justify-center gap-6 w-full">
                                        {(data?.aPlan?.items || []).map((item, i) => (
                                            <div key={i} className="w-full sm:w-80">
                                                <PlanCard 
                                                    item={item} 
                                                    index={i} 
                                                    type="a" 
                                                    title={getPlanTitle('a', i)} 
                                                    subTitle="适合短期/尝鲜用户"
                                                    isBestValue={i === 1}
                                                    onSelect={() => handleSelectPackage(item, `${data?.aPlan?.title || "A套餐"} - ${getPlanTitle('a', i)}`)}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    {/* Top Up Table (A Plan) */}
                                    {data?.aPlan?.topUpItems && data.aPlan.topUpItems.length > 0 && (
                                    <div className="bg-white dark:bg-stone-800 rounded-2xl p-6 border border-stone-200 dark:border-stone-700 shadow-sm w-full">
                                        <div className="flex justify-between items-center mb-4">
                                            <h3 className="font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2">
                                                <span className="w-1.5 h-4 bg-amber-500 rounded-full"></span>
                                                月付积分加油包 
                                                <span className="text-stone-400 font-normal ml-1 text-xs">(需先开通月付授权码)</span>
                                            </h3>
                                            <span className="text-xs text-stone-400">有效期：跟随当前订阅</span>
                                        </div>
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-center text-sm">
                                                <thead className="bg-stone-100 dark:bg-stone-900 text-stone-500 dark:text-stone-400 font-bold uppercase">
                                                    <tr>
                                                        <th className="py-3 px-4 rounded-l-lg">充值金额</th>
                                                        <th className="py-3 px-4">获得积分</th>
                                                        <th className="py-3 px-4 rounded-r-lg">操作</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-stone-100 dark:divide-stone-700/50">
                                                    {(data.aPlan.topUpItems || []).map((item, i) => (
                                                        <tr key={i} className="hover:bg-stone-50 dark:hover:bg-stone-700/30 transition-colors">
                                                            <td className="py-4 px-4 font-bold text-stone-800 dark:text-stone-200">{item.price}</td>
                                                            <td className="py-4 px-4">
                                                                <div className="flex flex-col items-center">
                                                                    <span className="font-bold text-stone-700 dark:text-stone-300 text-base">{item.credits}</span>
                                                                    <span className="text-[10px] text-stone-400 bg-stone-100 dark:bg-stone-800 px-1.5 py-0.5 rounded-full mt-1">
                                                                        折合 {calculateUnitCost(item.price, item.credits)}元/分
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            <td className="py-4 px-4">
                                                                <button
                                                                    onClick={() => handleSelectPackage(item, "积分加油包")}
                                                                    className="px-6 py-2 rounded-lg bg-stone-900 dark:bg-white text-white dark:text-stone-900 font-bold text-xs hover:opacity-90 transition-all shadow-sm"
                                                                >
                                                                    充值
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                    )}
                                </div>
                            )}

                            {/* B Plan Content */}
                            {activeTab === 'b-plan' && data?.bPlan && (
                                <div className="flex flex-col gap-8 max-w-2xl mx-auto w-full">
                                    <div className="flex flex-wrap justify-center gap-6 w-full">
                                        {(data?.bPlan?.items || []).map((item, i) => (
                                            <div key={i} className="w-full sm:w-80">
                                                <PlanCard 
                                                    key={i} 
                                                    item={item} 
                                                    index={i} 
                                                    type="b" 
                                                    title={getPlanTitle('b', i)} 
                                                    subTitle="适合长期/企业用户"
                                                    isBestValue={i === 1}
                                                    onSelect={() => handleSelectPackage(item, `${data?.bPlan?.title || "B套餐"} - ${getPlanTitle('b', i)}`)}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    
                                    {/* B Plan Discount Grid (Horizontal Cards) */}
                                    {data.bPlan.discountRows && data.bPlan.discountRows.length > 0 && data.bPlan.discountColumns && (
                                        <div className="space-y-8 w-full">
                                            {data.bPlan.discountColumns.map((colTitle, colIndex) => (
                                                <div key={colIndex} className="bg-white dark:bg-stone-800 rounded-2xl p-5 border border-stone-200 dark:border-stone-700 shadow-sm">
                                                    <div className="flex items-center gap-2 mb-4">
                                                        <span className={`w-1.5 h-4 rounded-full ${colIndex === 1 ? 'bg-indigo-600' : 'bg-indigo-400'}`}></span>
                                                        <h3 className="font-bold text-stone-800 dark:text-stone-200 text-sm">
                                                            {colTitle} {getPlanTitle('b', colIndex)}专属充值包 <span className="text-stone-400 font-normal ml-1 text-xs">(需先开通对应套餐)</span>
                                                        </h3>
                                                    </div>
                                                    
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                                        {data.bPlan.discountRows.map((row, rowIndex) => {
                                                            const creditVal = row.credits[colIndex];
                                                            const unitCost = calculateUnitCost(row.amount, creditVal);
                                                            
                                                            return (
                                                                <div key={rowIndex} className="flex flex-col p-3 rounded-xl border border-stone-100 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/50 hover:border-indigo-200 dark:hover:border-indigo-800 transition-all group">
                                                                    <div className="text-center mb-2">
                                                                        <div className="text-lg font-bold text-stone-900 dark:text-stone-100">{row.amount}</div>
                                                                        <div className="text-xs text-indigo-600 dark:text-indigo-400 font-bold">{creditVal}</div>
                                                                    </div>
                                                                    
                                                                    {unitCost && (
                                                                        <div className="text-[10px] text-stone-400 text-center mb-3 bg-white dark:bg-stone-800 rounded-full py-0.5">
                                                                            {unitCost}元/分
                                                                        </div>
                                                                    )}
                                                                    
                                                                    <button
                                                                        onClick={() => handleSelectPackage({
                                                                            price: row.amount,
                                                                            credits: creditVal,
                                                                            duration: "长期有效"
                                                                        }, `B套餐充值 (${colTitle} - ${getPlanTitle('b', colIndex)})`)}
                                                                        className="w-full py-1.5 rounded-lg bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 text-xs font-bold hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500 hover:border-indigo-600 dark:hover:border-indigo-500 transition-all shadow-sm"
                                                                    >
                                                                        充值
                                                                    </button>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Disclaimer Footer */}
                            <div className="mt-8 pt-6 border-t border-stone-100 dark:border-stone-800 text-center space-y-2 pb-4">
                                <p className="text-[10px] text-stone-400 dark:text-stone-500 leading-relaxed max-w-3xl mx-auto">
                                    积分使用仅适用于正常的授权码使用场景。自动化脚本、刷单、多人使用、或其他机器等行为不适用。当使用量或并发任务显著高于常规水平时，可能会进入排队等待，以保障平台整体稳定性及其他用户体验。
                                </p>
                                <p className="text-[10px] text-stone-400 dark:text-stone-500 font-medium">
                                    开发票流程：联系管理员 &gt; 提供购买记录 &gt; 提供发票抬头 ，企业合作需求也可直接联系管理员微信：<span className="font-mono font-bold select-all">{data?.footer?.wechatId || "GaiNianKC"}</span>
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Payment Step */}
                    {step === 'payment' && selectedPkg && (
                        <div className="w-full flex flex-col items-center space-y-6 animate-fade-in p-2">
                            {/* 1. Price Card */}
                            <div className="w-full bg-white dark:bg-stone-800 rounded-2xl p-6 shadow-sm border border-stone-100 dark:border-stone-700 text-center relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
                                <p className="text-xs text-stone-500 dark:text-stone-400 font-medium mb-1">需支付金额</p>
                                <div className="flex items-baseline justify-center gap-1">
                                    <span className="text-xl font-bold text-stone-900 dark:text-white">¥</span>
                                    <span className="text-4xl font-extrabold text-stone-900 dark:text-white tracking-tight">{String(selectedPkg.price).replace(/[^\d.]/g, '')}</span>
                                </div>
                                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 bg-stone-100 dark:bg-stone-700/50 rounded-full text-xs text-stone-600 dark:text-stone-300">
                                    <span>{selectedPkg.planName}</span>
                                    <span className="w-1 h-1 bg-stone-400 rounded-full"></span>
                                    <span>{selectedPkg.credits}</span>
                                </div>
                            </div>

                            {/* 2. Payment Method Selector */}
                            <div className="grid grid-cols-2 gap-3 w-full">
                                <button 
                                    onClick={() => setPaymentMethod('wechat')}
                                    className={`relative flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                                        paymentMethod === 'wechat' 
                                        ? 'border-[#07c160] bg-[#07c160]/5 text-[#07c160]' 
                                        : 'border-transparent bg-white dark:bg-stone-800 text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-700'
                                    }`}
                                >
                                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 mb-1"><path d="M8.5,14c-3.6,0-6.5-2.6-6.5-5.8c0-3.2,2.9-5.8,6.5-5.8c3.6,0,6.5,2.6,6.5,5.8c0,0.2,0,0.4-0.1,0.6 c1.5-0.6,2.6-1.9,2.6-3.4c0-2.3-2.2-4.2-5-4.2c-2.7,0-5,1.9-5,4.2c0,2.3,2.2,4.2,5,4.2c0.6,0,1.2-0.1,1.7-0.3 c-0.2,0.5-0.5,1-0.9,1.4C11.8,12.7,10.2,14,8.5,14z M17.5,9c-2.5,0-4.5,1.8-4.5,4c0,2.2,2,4,4.5,4c0.5,0,1-0.1,1.5-0.2l1.1,0.6 l-0.3-1c0.8-0.8,1.2-1.9,1.2-3.1C22,10.8,20,9,17.5,9z M16.4,12.2c-0.2,0-0.4-0.2-0.4-0.4s0.2-0.4,0.4-0.4s0.4,0.2,0.4,0.4 S16.6,12.2,16.4,12.2z M18.6,12.2c-0.2,0-0.4-0.2-0.4-0.4s0.2-0.4,0.4-0.4c0.2,0,0.4,0.2,0.4,0.4S18.8,12.2,18.6,12.2z"/></svg>
                                    <span className="text-xs font-bold">微信支付</span>
                                    {paymentMethod === 'wechat' && <div className="absolute top-1 right-1 w-2 h-2 bg-[#07c160] rounded-full"></div>}
                                </button>
                                <button 
                                    onClick={() => setPaymentMethod('alipay')}
                                    className={`relative flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                                        paymentMethod === 'alipay' 
                                        ? 'border-[#1677ff] bg-[#1677ff]/5 text-[#1677ff]' 
                                        : 'border-transparent bg-white dark:bg-stone-800 text-stone-400 hover:bg-stone-50 dark:hover:bg-stone-700'
                                    }`}
                                >
                                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 mb-1"><path d="M5.5,3h13C19.3,3,20,3.7,20,4.5v15c0,0.8-0.7,1.5-1.5,1.5h-13C4.7,21,4,20.3,4,19.5v-15C4,3.7,4.7,3,5.5,3z M9.5,15.5 c0,1.1,0.9,2,2,2s2-0.9,2-2s-0.9-2-2-2S9.5,14.4,9.5,15.5z M12,7c-1.1,0-2,0.9-2,2s0.9,2,2,2s2-0.9,2-2S13.1,7,12,7z"/></svg>
                                    <span className="text-xs font-bold">支付宝</span>
                                    {paymentMethod === 'alipay' && <div className="absolute top-1 right-1 w-2 h-2 bg-[#1677ff] rounded-full"></div>}
                                </button>
                            </div>

                            {/* 3. QR Code Area */}
                            <div className="w-full bg-white dark:bg-stone-800 rounded-2xl p-6 shadow-sm border border-stone-200 dark:border-stone-700 flex flex-col items-center">
                                <div className={`relative min-h-[200px] rounded-xl overflow-hidden border-4 transition-colors p-1 ${
                                    paymentMethod === 'wechat' ? 'border-[#07c160]/20' : 'border-[#1677ff]/20'
                                }`}>
                                    {imageLoading && <div className="absolute inset-0 flex items-center justify-center bg-stone-50 dark:bg-stone-900 z-10"><Spinner /></div>}
                                    <img 
                                        src={currentQrSrc} 
                                        alt="QR Code" 
                                        className={`max-h-[50vh] w-auto max-w-full object-contain rounded-lg transition-opacity duration-300 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                                        onLoad={() => setImageLoading(false)}
                                        onError={handleImageError}
                                    />
                                </div>
                                <p className="text-xs text-stone-400 mt-4 text-center">
                                    请使用 <span className={`font-bold ${paymentMethod === 'wechat' ? 'text-[#07c160]' : 'text-[#1677ff]'}`}>{paymentMethod === 'wechat' ? '微信' : '支付宝'}</span> 扫一扫
                                </p>
                                <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-1 text-center">
                                    请在备注中添加 <span className="font-bold">称呼+手机号码</span>
                                </p>
                            </div>

                            {/* 4. Action Buttons */}
                            <div className="flex gap-3 w-full">
                                <button 
                                    onClick={handleBack}
                                    className="flex-1 py-3 bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-300 font-bold rounded-xl text-sm border border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-700 transition-colors"
                                >
                                    重新选择
                                </button>
                                <button 
                                    onClick={handlePaid}
                                    className="flex-[2] py-3 bg-stone-900 dark:bg-white text-white dark:text-stone-900 font-bold rounded-xl text-sm hover:opacity-90 transition-opacity shadow-lg"
                                >
                                    我已完成支付
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Success Step */}
                    {step === 'success' && selectedPkg && (
                        <div className="w-full h-full flex flex-col items-center justify-center animate-fade-in max-w-md mx-auto text-center px-4">
                            {/* Success Icon */}
                            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-6 text-[#07c160]">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10"><path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 011.14-.094l3.75-5.25z" clipRule="evenodd" /></svg>
                            </div>
                            
                            <h3 className="text-2xl font-bold text-stone-900 dark:text-white mb-8">支付请求已提交</h3>
                            
                            {/* Instructions Box */}
                            <div className="w-full bg-stone-50 dark:bg-stone-800/50 p-6 rounded-2xl border border-stone-200 dark:border-stone-700/50 mb-8 text-center">
                                <p className="text-sm text-stone-600 dark:text-stone-300 mb-1 font-medium">请添加客服微信核销订单</p>
                                <p className="text-xs text-stone-400 dark:text-stone-500 mb-4">发送“已支付 {selectedPkg.price}”及支付截图</p>
                                
                                <div className="bg-white dark:bg-stone-800 rounded-xl p-3 flex items-center justify-between border border-stone-200 dark:border-stone-700 shadow-sm">
                                    <span className="font-mono font-bold text-lg text-stone-800 dark:text-stone-200 pl-2 select-all">{data?.footer?.wechatId || "GaiNianKC"}</span>
                                    <button 
                                        onClick={() => navigator.clipboard.writeText(data?.footer?.wechatId || "GaiNianKC")}
                                        className="px-4 py-1.5 bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300 text-xs font-bold rounded-lg hover:bg-stone-200 dark:hover:bg-stone-600 transition-colors"
                                    >
                                        复制
                                    </button>
                                </div>
                            </div>
                            
                            <p className="text-xs text-stone-400 dark:text-stone-500 mb-8 px-4">
                                客服核实收款后，将立即为您充值 <span className="font-bold text-stone-600 dark:text-stone-300">{selectedPkg.credits}</span>。
                            </p>
                            
                            <button onClick={onClose} className="w-full py-3.5 bg-stone-900 dark:bg-white text-white dark:text-stone-900 font-bold rounded-xl text-sm shadow-lg hover:opacity-90 transition-opacity">
                                我知道了
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
