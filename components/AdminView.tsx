import React, { useState, useEffect } from 'react';
import { Language } from '../types';

interface AdminViewProps {
  language: Language;
}

export const AdminView: React.FC<AdminViewProps> = ({ language }) => {
  // Parsing states
  const [systemStatus, setSystemStatus] = useState<any>({});
  const [pricingData, setPricingData] = useState<any>({});
  const [scrollingNoticeStr, setScrollingNoticeStr] = useState("");
  const [creditCostData, setCreditCostData] = useState<any>({});

  const [isLoading, setIsLoading] = useState(true);

  // Tab State
  const [activeTab, setActiveTab] = useState<'system'|'notice'|'pricing'|'costs'>('system');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [statusRes, noticeRes, pricingRes, costRes] = await Promise.all([
        fetch("/api/config/system-status"),
        fetch("/api/config/scrolling-notice"),
        fetch("/api/config/pricing"),
        fetch("/api/config/credit-cost")
      ]);

      if (statusRes.ok) setSystemStatus(await statusRes.json());
      if (noticeRes.ok) setScrollingNoticeStr(await noticeRes.text());
      if (pricingRes.ok) setPricingData(await pricingRes.json());
      if (costRes.ok) setCreditCostData(await costRes.json());
    } catch (e) {
      console.error(e);
    }
    setIsLoading(false);
  };

  const handleSaveSystemStatus = async () => {
    try {
      const res = await fetch("/api/config/system-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(systemStatus)
      });
      if (!res.ok) throw new Error("Failed");
      alert(language === 'zh' ? "公告配置已保存" : "System Status saved");
    } catch (e) {
      alert("Failed to save");
    }
  };

  const handleSaveScrollingNotice = async () => {
    try {
      const res = await fetch("/api/config/scrolling-notice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notice: scrollingNoticeStr })
      });
      if (!res.ok) throw new Error("Failed");
      alert(language === 'zh' ? "滚动通知已保存" : "Scrolling Notice saved");
    } catch (e) {
      alert("Failed to save");
    }
  };

  const handleSavePricingData = async () => {
    try {
      const res = await fetch("/api/config/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pricingData)
      });
      if (!res.ok) throw new Error("Failed");
      alert(language === 'zh' ? "计费配置已保存" : "Pricing Data saved");
    } catch (e) {
      alert("Failed to save");
    }
  };

  const handleSaveCreditCost = async () => {
    try {
      // Ensure values are numbers before saving
      const numCarededData: any = {};
      Object.keys(creditCostData).forEach(key => {
        numCarededData[key] = Number(creditCostData[key]);
      });
      const res = await fetch("/api/config/credit-cost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(numCarededData)
      });
      if (!res.ok) throw new Error("Failed");
      alert(language === 'zh' ? "消耗配置已保存" : "Credit Costs saved");
    } catch (e) {
      alert("Failed to save");
    }
  };

  if (isLoading) {
    return <div className="p-8 flex items-center justify-center h-full">Loading...</div>;
  }

  // Helper for array updates
  const updateNotice = (index: number, key: string, value: string) => {
    const newNotices = [...(systemStatus.notices || [])];
    newNotices[index] = { ...newNotices[index], [key]: value };
    setSystemStatus({ ...systemStatus, notices: newNotices });
  };
  const addNotice = () => {
    const newNotices = [...(systemStatus.notices || []), { date: new Date().toISOString().split('T')[0], title: '', content: '' }];
    setSystemStatus({ ...systemStatus, notices: newNotices });
  };
  const removeNotice = (index: number) => {
    const newNotices = [...(systemStatus.notices || [])];
    newNotices.splice(index, 1);
    setSystemStatus({ ...systemStatus, notices: newNotices });
  };

  // Helper for pricing array updates
  const updatePricingArray = (plan: string, arrayName: string, index: number, key: string, value: any) => {
    const newPlan = { ...pricingData[plan] };
    newPlan[arrayName] = [...(newPlan[arrayName] || [])];
    newPlan[arrayName][index] = { ...newPlan[arrayName][index], [key]: value };
    setPricingData({ ...pricingData, [plan]: newPlan });
  };

  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-white dark:bg-stone-900">
      <div className="shrink-0 z-10 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800">
        <div className="h-14 px-6 flex items-center gap-6">
            <h2 className="font-display font-bold text-xl text-stone-900 dark:text-stone-100 tracking-tight mr-4">
               {language === 'zh' ? '管理控制台' : 'Admin Panel'}
            </h2>
            <button 
                className={`text-sm font-medium ${activeTab === 'system' ? 'text-blue-600 dark:text-blue-400' : 'text-stone-500 dark:text-stone-400'}`}
                onClick={() => setActiveTab('system')}
            >
                {language === 'zh' ? '系统公告' : 'System Announcements'}
            </button>
            <button 
                className={`text-sm font-medium ${activeTab === 'notice' ? 'text-blue-600 dark:text-blue-400' : 'text-stone-500 dark:text-stone-400'}`}
                onClick={() => setActiveTab('notice')}
            >
                {language === 'zh' ? '滚动通知' : 'Scrolling Notice'}
            </button>
            <button 
                className={`text-sm font-medium ${activeTab === 'pricing' ? 'text-blue-600 dark:text-blue-400' : 'text-stone-500 dark:text-stone-400'}`}
                onClick={() => setActiveTab('pricing')}
            >
                {language === 'zh' ? '套餐计费' : 'Pricing & Credits'}
            </button>
            <button 
                className={`text-sm font-medium ${activeTab === 'costs' ? 'text-blue-600 dark:text-blue-400' : 'text-stone-500 dark:text-stone-400'}`}
                onClick={() => setActiveTab('costs')}
            >
                {language === 'zh' ? '积分消耗' : 'Credit Costs'}
            </button>
        </div>
      </div>

      <div className="flex-grow overflow-y-auto custom-scrollbar p-8">
        <div className="max-w-4xl mx-auto flex flex-col gap-8 pb-12">

          {activeTab === 'system' && (
            <section className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">系统公告记录</h3>
                    <button onClick={addNotice} className="px-3 py-1.5 bg-stone-100 dark:bg-stone-700 text-sm font-medium rounded-lg">
                        + 添加公告
                    </button>
                </div>
                
                <div className="space-y-6">
                    {(systemStatus.notices || []).map((notice: any, idx: number) => (
                        <div key={idx} className="p-4 border border-stone-200 dark:border-stone-700 rounded-xl relative">
                            <button onClick={() => removeNotice(idx)} className="absolute top-4 right-4 text-red-500 text-sm">删除</button>
                            <div className="grid grid-cols-2 gap-4 mb-4 pr-12">
                                <div>
                                    <label className="block text-xs font-medium text-stone-500 mb-1">日期 (YYYY-MM-DD)</label>
                                    <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                        value={notice.date || ''} onChange={e => updateNotice(idx, 'date', e.target.value)} />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-stone-500 mb-1">标签 (可选如 New, Fix)</label>
                                    <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                        value={notice.tag || ''} onChange={e => updateNotice(idx, 'tag', e.target.value)} />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-medium text-stone-500 mb-1">标题</label>
                                    <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                        value={notice.title || ''} onChange={e => updateNotice(idx, 'title', e.target.value)} />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-medium text-stone-500 mb-1">内容详情</label>
                                    <textarea className="w-full h-24 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                        value={notice.content || ''} onChange={e => updateNotice(idx, 'content', e.target.value)} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-6 pt-6 border-t border-stone-200 dark:border-stone-700">
                    <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">页脚附加HTML (可选)</label>
                    <textarea className="w-full h-16 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                        value={systemStatus.footer_html || ''} onChange={e => setSystemStatus({...systemStatus, footer_html: e.target.value})} />
                </div>

                <button
                    onClick={handleSaveSystemStatus}
                    className="mt-6 w-full py-3 bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 font-medium rounded-xl transition-colors"
                >
                保存系统公告
                </button>
            </section>
          )}

          {activeTab === 'notice' && (
            <section className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                <h3 className="text-lg font-semibold mb-4 text-stone-900 dark:text-stone-100">页面顶部滚动通知</h3>
                <textarea
                className="w-full h-32 p-4 font-sans text-sm bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-stone-900 dark:text-stone-100 resize-none"
                value={scrollingNoticeStr}
                onChange={(e) => setScrollingNoticeStr(e.target.value)}
                placeholder="在此输入滚动通知，留空则不显示..."
                />
                <button
                onClick={handleSaveScrollingNotice}
                className="mt-6 w-full py-3 bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 font-medium rounded-xl transition-colors"
                >
                保存滚动通知
                </button>
            </section>
          )}

          {activeTab === 'pricing' && pricingData && (
            <section className="space-y-6">
                <div className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                    <h3 className="text-lg font-semibold mb-4 text-stone-900 dark:text-stone-100">A套餐配置</h3>
                    <div className="mb-4">
                        <label className="block text-xs font-medium text-stone-500 mb-1">主标题</label>
                        <input className="w-full max-w-sm bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                            value={pricingData.aPlan?.title || ''} onChange={e => setPricingData({...pricingData, aPlan: {...pricingData.aPlan, title: e.target.value}})} />
                    </div>
                    
                    <h4 className="text-sm font-medium mt-6 mb-2">主要档位</h4>
                    <div className="space-y-3">
                        {pricingData.aPlan?.items?.map((item: any, idx: number) => (
                            <div key={idx} className="flex gap-2 items-center">
                                <input className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" placeholder="原价 (如: 200元)" value={item.originalPrice || ''} onChange={e => updatePricingArray('aPlan', 'items', idx, 'originalPrice', e.target.value)} />
                                <input className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" placeholder="现价 (如: 119元)" value={item.price || ''} onChange={e => updatePricingArray('aPlan', 'items', idx, 'price', e.target.value)} />
                                <input className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" placeholder="积分 (如: 1000积分)" value={item.credits || ''} onChange={e => updatePricingArray('aPlan', 'items', idx, 'credits', e.target.value)} />
                                <input className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" placeholder="时长 (如: 1个月)" value={item.duration || ''} onChange={e => updatePricingArray('aPlan', 'items', idx, 'duration', e.target.value)} />
                            </div>
                        ))}
                    </div>

                    <h4 className="text-sm font-medium mt-6 mb-2">充值加包</h4>
                    <div className="space-y-3">
                        {pricingData.aPlan?.topUpItems?.map((item: any, idx: number) => (
                            <div key={idx} className="flex gap-2 items-center">
                                <input className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" placeholder="充值金额" value={item.price || ''} onChange={e => updatePricingArray('aPlan', 'topUpItems', idx, 'price', e.target.value)} />
                                <input className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" placeholder="获得积分" value={item.credits || ''} onChange={e => updatePricingArray('aPlan', 'topUpItems', idx, 'credits', e.target.value)} />
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                    <h3 className="text-lg font-semibold mb-4 text-stone-900 dark:text-stone-100">B套餐配置</h3>
                    <div className="flex gap-4 mb-4">
                        <div className="flex-1">
                            <label className="block text-xs font-medium text-stone-500 mb-1">主标题</label>
                            <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                value={pricingData.bPlan?.title || ''} onChange={e => setPricingData({...pricingData, bPlan: {...pricingData.bPlan, title: e.target.value}})} />
                        </div>
                        <div className="flex-[2]">
                            <label className="block text-xs font-medium text-stone-500 mb-1">横幅标语</label>
                            <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                value={pricingData.bPlan?.banner || ''} onChange={e => setPricingData({...pricingData, bPlan: {...pricingData.bPlan, banner: e.target.value}})} />
                        </div>
                    </div>
                    
                    <h4 className="text-sm font-medium mt-6 mb-2">主要档位</h4>
                    <div className="space-y-3">
                        {pricingData.bPlan?.items?.map((item: any, idx: number) => (
                            <div key={idx} className="flex gap-2 items-center">
                                <input className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" placeholder="现价 (如: 659元)" value={item.price || ''} onChange={e => updatePricingArray('bPlan', 'items', idx, 'price', e.target.value)} />
                                <input className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" placeholder="积分 (如: 6000积分)" value={item.credits || ''} onChange={e => updatePricingArray('bPlan', 'items', idx, 'credits', e.target.value)} />
                                <input className="flex-1 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" placeholder="时长 (如: 永久有效)" value={item.duration || ''} onChange={e => updatePricingArray('bPlan', 'items', idx, 'duration', e.target.value)} />
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                    <h3 className="text-lg font-semibold mb-4 text-stone-900 dark:text-stone-100">配置备注与提示</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-stone-500 mb-1">页面底部提示</label>
                            <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                value={pricingData.footer?.tip || ''} onChange={e => setPricingData({...pricingData, footer: {...pricingData.footer, tip: e.target.value}})} />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-500 mb-1">微信联系号 (ID)</label>
                            <input className="w-max max-w-sm bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                value={pricingData.footer?.wechatId || ''} onChange={e => setPricingData({...pricingData, footer: {...pricingData.footer, wechatId: e.target.value}})} />
                        </div>
                    </div>
                </div>

                <button
                onClick={handleSavePricingData}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-colors shadow-sm"
                >
                保存所有计费配置
                </button>
            </section>
          )}

          {activeTab === 'costs' && creditCostData && (
            <section className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                <h3 className="text-lg font-semibold mb-4 text-stone-900 dark:text-stone-100">生成积分消耗设置</h3>
                <p className="text-sm text-stone-500 mb-6">数值为每次生成消耗的积分数量，不填则使用默认值。对于画质要求，VIP享有额外优惠。</p>
                
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-stone-500 mb-1">图片生成 - 标清 (SD)</label>
                            <div className="flex items-center gap-2">
                                <input type="number" className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    value={creditCostData['xslb-sd'] ?? ''} onChange={e => setCreditCostData({...creditCostData, 'xslb-sd': e.target.value})} />
                                <span className="text-sm text-stone-500 shrink-0">积分/次</span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-500 mb-1">图片生成 - 高清 (HD/2K)</label>
                            <div className="flex items-center gap-2">
                                <input type="number" className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    value={creditCostData['xslb-2k'] ?? ''} onChange={e => setCreditCostData({...creditCostData, 'xslb-2k': e.target.value})} />
                                <span className="text-sm text-stone-500 shrink-0">积分/次</span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-stone-500 mb-1">图片生成 - 超清 (UHD/4K)</label>
                            <div className="flex items-center gap-2">
                                <input type="number" className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    value={creditCostData['xslb-4k'] ?? ''} onChange={e => setCreditCostData({...creditCostData, 'xslb-4k': e.target.value})} />
                                <span className="text-sm text-stone-500 shrink-0">积分/次</span>
                            </div>
                        </div>
                    </div>
                </div>

                <button
                    onClick={handleSaveCreditCost}
                    className="mt-6 w-full py-4 bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 font-medium rounded-xl transition-colors shadow-sm"
                >
                    保存消耗配置
                </button>
            </section>
          )}

        </div>
      </div>
    </div>
  );
};

