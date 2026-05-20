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
  const [activeTab, setActiveTab] = useState<'system'|'notice'|'pricing'|'costs'|'api'>('system');

  const [apiSettings, setApiSettings] = useState<any>({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [statusRes, noticeRes, pricingRes, costRes, apiRes] = await Promise.all([
        fetch("/api/config/system-status"),
        fetch("/api/config/scrolling-notice"),
        fetch("/api/config/pricing"),
        fetch("/api/config/credit-cost"),
        fetch("/api/config/api-settings")
      ]);

      if (statusRes.ok) {
        const text = await statusRes.text();
        try { setSystemStatus(text && text !== 'undefined' ? JSON.parse(text) : {}); } catch(e) {}
      }
      if (noticeRes.ok) setScrollingNoticeStr(await noticeRes.text());
      if (pricingRes.ok) {
        const text = await pricingRes.text();
        try { setPricingData(text && text !== 'undefined' ? JSON.parse(text) : {}); } catch(e) {}
      }
      if (costRes.ok) {
        const text = await costRes.text();
        try { setCreditCostData(text && text !== 'undefined' ? JSON.parse(text) : {}); } catch(e) {}
      }
      if (apiRes.ok) {
        const text = await apiRes.text();
        try { setApiSettings(text && text !== 'undefined' ? JSON.parse(text) : {}); } catch(e) {}
      }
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

  const handleSaveApiSettings = async () => {
    try {
      const res = await fetch("/api/config/api-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(apiSettings)
      });
      if (!res.ok) throw new Error("Failed");

      // Save credit costs along side
      const numCarededData: any = {};
      Object.keys(creditCostData).forEach(key => {
        numCarededData[key] = Number(creditCostData[key]);
      });
      await fetch("/api/config/credit-cost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(numCarededData)
      });

      alert(language === 'zh' ? "模型与积分配置已保存" : "Models & API Settings saved");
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
                className={`text-sm font-medium ${activeTab === 'api' ? 'text-blue-600 dark:text-blue-400' : 'text-stone-500 dark:text-stone-400'}`}
                onClick={() => setActiveTab('api')}
            >
                {language === 'zh' ? '模型与积分配置' : 'API & Models'}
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
                <div className="bg-white dark:bg-stone-800 p-8 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                    <h3 className="text-xl font-bold mb-6 text-stone-900 dark:text-stone-100 flex items-center gap-2">
                        <span className="w-1.5 h-5 bg-amber-500 rounded-full"></span> 
                        A套餐配置
                    </h3>
                    
                    <div className="mb-6 bg-stone-50 dark:bg-stone-900/50 p-4 rounded-xl border border-stone-100 dark:border-stone-700/50">
                        <label className="block text-sm font-bold text-stone-700 dark:text-stone-300 mb-2">主标题</label>
                        <input className="w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2.5 text-sm text-stone-900 dark:text-stone-100 focus:ring-2 focus:ring-blue-500 transition-all outline-none" 
                            value={pricingData.aPlan?.title || ''} onChange={e => setPricingData({...pricingData, aPlan: {...pricingData.aPlan, title: e.target.value}})} />
                    </div>
                    
                    <div className="mb-8">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-base font-bold text-stone-800 dark:text-stone-200">主要档位</h4>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-stone-500">如：1个月体验包</span>
                                <button onClick={() => setPricingData({...pricingData, aPlan: {...pricingData.aPlan, items: [...(pricingData.aPlan?.items || []), {price: '', credits: '', duration: '', originalPrice: ''}]}})} className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors">+ 增加项</button>
                            </div>
                        </div>
                        <div className="space-y-3">
                            {pricingData.aPlan?.items?.map((item: any, idx: number) => (
                                <div key={idx} className="flex flex-wrap gap-3 items-center bg-stone-50 dark:bg-stone-800/80 p-3 rounded-xl border border-stone-100 dark:border-stone-700 relative pl-10">
                                    <button onClick={() => {
                                        const newItems = [...pricingData.aPlan.items]; newItems.splice(idx, 1); setPricingData({...pricingData, aPlan: {...pricingData.aPlan, items: newItems}});
                                    }} className="absolute left-2.5 text-stone-400 hover:text-red-500 hover:bg-white dark:hover:bg-stone-700 p-1 rounded-md transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                    </button>
                                    <div className="flex-1 min-w-[120px]">
                                        <label className="text-[10px] text-stone-500 block mb-1">原价</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-amber-400" placeholder="如: 200元" value={item.originalPrice || ''} onChange={e => updatePricingArray('aPlan', 'items', idx, 'originalPrice', e.target.value)} />
                                    </div>
                                    <div className="flex-1 min-w-[120px]">
                                        <label className="text-[10px] text-stone-500 block mb-1">现价</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-amber-400" placeholder="如: 119元" value={item.price || ''} onChange={e => updatePricingArray('aPlan', 'items', idx, 'price', e.target.value)} />
                                    </div>
                                    <div className="flex-1 min-w-[120px]">
                                        <label className="text-[10px] text-stone-500 block mb-1">包含积分</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-amber-400" placeholder="如: 1000积分" value={item.credits || ''} onChange={e => updatePricingArray('aPlan', 'items', idx, 'credits', e.target.value)} />
                                    </div>
                                    <div className="flex-1 min-w-[120px]">
                                        <label className="text-[10px] text-stone-500 block mb-1">有效期</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-amber-400" placeholder="如: 1个月" value={item.duration || ''} onChange={e => updatePricingArray('aPlan', 'items', idx, 'duration', e.target.value)} />
                                    </div>
                                    <div className="w-full mt-2">
                                        <label className="text-[10px] text-stone-500 block mb-1">包含内容 (每行一条) (可选)</label>
                                        <textarea className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-amber-400 h-20 resize-none" placeholder="约可生成 500 张图片&#10;高速生成通道" value={(item.features || []).join('\n')} onChange={e => updatePricingArray('aPlan', 'items', idx, 'features', e.target.value.split('\n'))} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-base font-bold text-stone-800 dark:text-stone-200">充值加油包</h4>
                            <button onClick={() => setPricingData({...pricingData, aPlan: {...pricingData.aPlan, topUpItems: [...(pricingData.aPlan?.topUpItems || []), {price: '', credits: ''}]}})} className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors">+ 增加项</button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {pricingData.aPlan?.topUpItems?.map((item: any, idx: number) => (
                                <div key={idx} className="flex gap-2 items-center relative bg-stone-50 dark:bg-stone-800/80 p-3 rounded-xl border border-stone-100 dark:border-stone-700 pl-10">
                                    <button onClick={() => {
                                        const newItems = [...pricingData.aPlan.topUpItems]; newItems.splice(idx, 1); setPricingData({...pricingData, aPlan: {...pricingData.aPlan, topUpItems: newItems}});
                                    }} className="absolute left-2.5 text-stone-400 hover:text-red-500 hover:bg-white dark:hover:bg-stone-700 p-1 rounded-md transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                    </button>
                                    <div className="w-1/2">
                                        <label className="text-[10px] text-stone-500 block mb-1">充值额</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none" placeholder="100元" value={item.price || ''} onChange={e => updatePricingArray('aPlan', 'topUpItems', idx, 'price', e.target.value)} />
                                    </div>
                                    <div className="w-1/2">
                                        <label className="text-[10px] text-stone-500 block mb-1">获得积分</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none" placeholder="500积分" value={item.credits || ''} onChange={e => updatePricingArray('aPlan', 'topUpItems', idx, 'credits', e.target.value)} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-stone-800 p-8 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                    <h3 className="text-xl font-bold mb-6 text-stone-900 dark:text-stone-100 flex items-center gap-2">
                        <span className="w-1.5 h-5 bg-indigo-500 rounded-full"></span> 
                        B套餐配置
                    </h3>
                    
                    <div className="flex flex-col md:flex-row gap-4 mb-8 bg-stone-50 dark:bg-stone-900/50 p-4 rounded-xl border border-stone-100 dark:border-stone-700/50">
                        <div className="flex-1">
                            <label className="block text-sm font-bold text-stone-700 dark:text-stone-300 mb-2">主标题</label>
                            <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all" 
                                value={pricingData.bPlan?.title || ''} onChange={e => setPricingData({...pricingData, bPlan: {...pricingData.bPlan, title: e.target.value}})} />
                        </div>
                        <div className="flex-[2]">
                            <label className="block text-sm font-bold text-stone-700 dark:text-stone-300 mb-2">横幅标语</label>
                            <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all" 
                                value={pricingData.bPlan?.banner || ''} onChange={e => setPricingData({...pricingData, bPlan: {...pricingData.bPlan, banner: e.target.value}})} />
                        </div>
                    </div>
                    
                    <div className="mb-8">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="text-base font-bold text-stone-800 dark:text-stone-200">主要档位</h4>
                            <button onClick={() => setPricingData({...pricingData, bPlan: {...pricingData.bPlan, items: [...(pricingData.bPlan?.items || []), {price: '', credits: '', duration: '', originalPrice: ''}]}})} className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors">+ 增加项</button>
                        </div>
                        <div className="space-y-3">
                            {pricingData.bPlan?.items?.map((item: any, idx: number) => (
                                <div key={idx} className="flex flex-wrap gap-3 items-center bg-stone-50 dark:bg-stone-800/80 p-3 rounded-xl border border-stone-100 dark:border-stone-700 relative pl-10">
                                    <button onClick={() => {
                                        const newItems = [...pricingData.bPlan.items]; newItems.splice(idx, 1); setPricingData({...pricingData, bPlan: {...pricingData.bPlan, items: newItems}});
                                    }} className="absolute left-2.5 text-stone-400 hover:text-red-500 hover:bg-white dark:hover:bg-stone-700 p-1 rounded-md transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                    </button>
                                    <div className="flex-[0.5] min-w-[80px]">
                                        <label className="text-[10px] text-stone-500 block mb-1">原价(如有)</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-indigo-400" placeholder="原价" value={item.originalPrice || ''} onChange={e => updatePricingArray('bPlan', 'items', idx, 'originalPrice', e.target.value)} />
                                    </div>
                                    <div className="flex-1 min-w-[120px]">
                                        <label className="text-[10px] text-stone-500 block mb-1">现价</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-indigo-400" placeholder="如: 659元" value={item.price || ''} onChange={e => updatePricingArray('bPlan', 'items', idx, 'price', e.target.value)} />
                                    </div>
                                    <div className="flex-1 min-w-[120px]">
                                        <label className="text-[10px] text-stone-500 block mb-1">包含积分</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-indigo-400" placeholder="如: 6000积分" value={item.credits || ''} onChange={e => updatePricingArray('bPlan', 'items', idx, 'credits', e.target.value)} />
                                    </div>
                                    <div className="flex-1 min-w-[120px]">
                                        <label className="text-[10px] text-stone-500 block mb-1">有效期</label>
                                        <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-indigo-400" placeholder="如: 1年有效" value={item.duration || ''} onChange={e => updatePricingArray('bPlan', 'items', idx, 'duration', e.target.value)} />
                                    </div>
                                    <div className="w-full mt-2">
                                        <label className="text-[10px] text-stone-500 block mb-1">包含内容 (每行一条) (可选)</label>
                                        <textarea className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2 text-sm outline-none focus:border-indigo-400 h-20 resize-none" placeholder="约可生成 500 张图片&#10;高速生成通道" value={(item.features || []).join('\n')} onChange={e => updatePricingArray('bPlan', 'items', idx, 'features', e.target.value.split('\n'))} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h4 className="text-base font-bold mb-3 text-stone-800 dark:text-stone-200">专属折扣矩阵配置</h4>
                        <div className="bg-stone-50 dark:bg-stone-800/80 p-5 rounded-xl border border-stone-100 dark:border-stone-700">
                            <div className="mb-6">
                                <label className="block text-xs font-bold text-stone-600 dark:text-stone-400 mb-2">定义列 (代表不同的用户档位级别，需与上方主档位对应)</label>
                                <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2.5 text-sm outline-none font-mono" 
                                    placeholder="以逗号分隔，如: 659元档,1199元档"
                                    value={(pricingData.bPlan?.discountColumns || []).join(',')} 
                                    onChange={e => setPricingData({
                                        ...pricingData, 
                                        bPlan: {
                                            ...pricingData.bPlan, 
                                            discountColumns: e.target.value.split(',').map(s => s.trim())
                                        }
                                    })} />
                            </div>
                            
                            <div>
                                <div className="flex justify-between items-center mb-3">
                                    <label className="block text-xs font-bold text-stone-600 dark:text-stone-400">定义充值行 (左边填金额，右边填各级别对应获取的积分)</label>
                                    <button onClick={() => setPricingData({...pricingData, bPlan: {...pricingData.bPlan, discountRows: [...(pricingData.bPlan?.discountRows || []), {amount: '', credits: Array((pricingData.bPlan?.discountColumns || []).length).fill('')}]}})} className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors">+ 增加一行</button>
                                </div>
                                <div className="space-y-3">
                                    {pricingData.bPlan?.discountRows?.map((row: any, idx: number) => (
                                        <div key={idx} className="flex gap-2 items-center relative pl-10">
                                            <button onClick={() => {
                                                const newRows = [...pricingData.bPlan.discountRows]; newRows.splice(idx, 1); setPricingData({...pricingData, bPlan: {...pricingData.bPlan, discountRows: newRows}});
                                            }} className="absolute left-2 text-stone-400 hover:text-red-500 hover:bg-white dark:hover:bg-stone-700 p-1.5 rounded-md transition-colors">
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                            </button>
                                            <input className="w-1/3 max-w-[200px] bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2.5 text-sm outline-none focus:border-indigo-400 font-bold" placeholder="充值: 100元" value={row.amount || ''} onChange={e => {
                                                const newRows = [...pricingData.bPlan.discountRows]; newRows[idx].amount = e.target.value; setPricingData({...pricingData, bPlan: {...pricingData.bPlan, discountRows: newRows}});
                                            }} />
                                            <span className="text-stone-400">&rarr;</span>
                                            <input className="flex-1 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-2.5 text-sm outline-none focus:border-indigo-400 font-mono" placeholder="积分如: 1000, 1200" value={(row.credits || []).join(', ')} onChange={e => {
                                                const newRows = [...pricingData.bPlan.discountRows]; newRows[idx].credits = e.target.value.split(',').map(s => s.trim()); setPricingData({...pricingData, bPlan: {...pricingData.bPlan, discountRows: newRows}});
                                            }} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-stone-800 p-8 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                    <h3 className="text-xl font-bold mb-6 text-stone-900 dark:text-stone-100 flex items-center gap-2">
                        <span className="w-1.5 h-5 bg-stone-300 rounded-full"></span> 
                        配置备注与提示
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-stone-50 dark:bg-stone-900/50 p-6 rounded-xl border border-stone-100 dark:border-stone-700/50">
                        <div>
                            <label className="block text-sm font-bold text-stone-700 dark:text-stone-300 mb-2">页面底部提示文案</label>
                            <textarea className="w-full h-24 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-3 text-sm outline-none resize-none focus:ring-2 focus:ring-stone-400" 
                                value={pricingData.footer?.tip || ''} onChange={e => setPricingData({...pricingData, footer: {...pricingData.footer, tip: e.target.value}})} />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-stone-700 dark:text-stone-300 mb-2">管理员微信 (客服凭证)</label>
                            <input className="w-full bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg p-3 text-sm outline-none font-mono focus:ring-2 focus:ring-stone-400" 
                                value={pricingData.footer?.wechatId || ''} onChange={e => setPricingData({...pricingData, footer: {...pricingData.footer, wechatId: e.target.value}})} />
                        </div>
                    </div>
                </div>

                <button
                    onClick={handleSavePricingData}
                    className="w-full py-4 bg-stone-900 dark:bg-white hover:bg-stone-800 dark:hover:bg-stone-200 text-white dark:text-stone-900 font-bold rounded-2xl transition-transform transform active:scale-[0.98] shadow-xl hover:shadow-2xl text-lg flex items-center justify-center gap-2"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6"><path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.739a.75.75 0 011.04-.208z" clipRule="evenodd" /></svg>
                    发布到线上环境
                </button>
            </section>
          )}

          {activeTab === 'api' && apiSettings && creditCostData && (
            <section className="bg-white dark:bg-stone-800 p-6 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700">
                <h3 className="text-lg font-semibold mb-4 text-stone-900 dark:text-stone-100">模型与积分消耗配置</h3>
                <p className="text-sm text-stone-500 mb-6">配置各档位使用的API模型及其对应的VIP后缀，同时配置普通调用和VIP调用（即极速通道/高清晰度通道）对应消耗的积分数。如果不填写VIP后缀将默认使用普通模型。</p>

                <div className="space-y-6 mb-6">
                    <div>
                        <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">默认API调用地址 (Base URL)</label>
                        <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                            placeholder="如: https://gnk.chen-xslb.cn"
                            value={apiSettings.baseUrl || ''} onChange={e => setApiSettings({...apiSettings, baseUrl: e.target.value})} />
                    </div>

                    <div className="border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden">
                        <div className="bg-stone-50 dark:bg-stone-900/50 px-4 py-3 border-b border-stone-200 dark:border-stone-700 font-medium text-sm text-stone-700 dark:text-stone-300">标清模型 (1K/SD)</div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-4">
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">模型名称</label>
                                <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    placeholder="xslb-sd" value={apiSettings.modelSd || ''} onChange={e => setApiSettings({...apiSettings, modelSd: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">默认积分消耗</label>
                                <input type="number" className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    value={creditCostData['xslb-sd'] ?? ''} onChange={e => setCreditCostData({...creditCostData, 'xslb-sd': e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">VIP模型后缀</label>
                                <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    placeholder="-vip" value={apiSettings.vipSuffixSd || ''} onChange={e => setApiSettings({...apiSettings, vipSuffixSd: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">VIP专属积分消耗</label>
                                <input type="number" className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    value={creditCostData['vipCostSd'] ?? ''} onChange={e => setCreditCostData({...creditCostData, 'vipCostSd': e.target.value})} />
                            </div>
                        </div>
                    </div>

                    <div className="border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden">
                        <div className="bg-stone-50 dark:bg-stone-900/50 px-4 py-3 border-b border-stone-200 dark:border-stone-700 font-medium text-sm text-stone-700 dark:text-stone-300">高清模型 (2K/HD)</div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-4">
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">模型名称</label>
                                <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    placeholder="xslb-2k" value={apiSettings.model2k || ''} onChange={e => setApiSettings({...apiSettings, model2k: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">默认积分消耗</label>
                                <input type="number" className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    value={creditCostData['xslb-2k'] ?? ''} onChange={e => setCreditCostData({...creditCostData, 'xslb-2k': e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">VIP模型后缀</label>
                                <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    placeholder="-vip" value={apiSettings.vipSuffix2k || ''} onChange={e => setApiSettings({...apiSettings, vipSuffix2k: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">VIP专属积分消耗</label>
                                <input type="number" className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    value={creditCostData['vipCost2k'] ?? ''} onChange={e => setCreditCostData({...creditCostData, 'vipCost2k': e.target.value})} />
                            </div>
                        </div>
                    </div>

                    <div className="border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden">
                        <div className="bg-stone-50 dark:bg-stone-900/50 px-4 py-3 border-b border-stone-200 dark:border-stone-700 font-medium text-sm text-stone-700 dark:text-stone-300">超清模型 (4K/UHD)</div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-4">
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">模型名称</label>
                                <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    placeholder="xslb-4k" value={apiSettings.model4k || ''} onChange={e => setApiSettings({...apiSettings, model4k: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">默认积分消耗</label>
                                <input type="number" className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    value={creditCostData['xslb-4k'] ?? ''} onChange={e => setCreditCostData({...creditCostData, 'xslb-4k': e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">VIP模型后缀</label>
                                <input className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    placeholder="-vip" value={apiSettings.vipSuffix4k || ''} onChange={e => setApiSettings({...apiSettings, vipSuffix4k: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-stone-500 mb-1">VIP专属积分消耗</label>
                                <input type="number" className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                                    value={creditCostData['vipCost4k'] ?? ''} onChange={e => setCreditCostData({...creditCostData, 'vipCost4k': e.target.value})} />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">视频生成模型 (Video)</label>
                        <input className="w-full md:w-1/2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded p-2 text-sm text-stone-900 dark:text-stone-100" 
                            placeholder="gemini-3-flash-preview" value={apiSettings.modelVideo || ''} onChange={e => setApiSettings({...apiSettings, modelVideo: e.target.value})} />
                    </div>
                </div>

                <button
                    onClick={handleSaveApiSettings}
                    className="mt-6 w-full py-4 bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 font-medium rounded-xl transition-colors shadow-sm"
                >
                    保存模型与积分配置
                </button>
            </section>
          )}

        </div>
      </div>
    </div>
  );
};

