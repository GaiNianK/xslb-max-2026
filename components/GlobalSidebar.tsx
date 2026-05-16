
import React, { useState } from 'react';
import { ViewMode, Language } from '../types';
import { translations } from '../utils/translations';
import { usePricing } from '../contexts/PricingContext';

interface GlobalSidebarProps {
  language: Language;
  onToggleLanguage: () => void;
  currentView: ViewMode;
  onNavigate: (view: ViewMode) => void;
  isOpen: boolean;
  onClose: () => void;
  
  // Footer Actions
  onOpenPricing: () => void;
  onOpenContact: () => void;
  onOpenSettings: () => void;
  onOpenAnnouncement: () => void;
  hasAnnouncement: boolean;
  onToggleTheme: () => void;
  isDarkMode: boolean;
}

export const GlobalSidebar: React.FC<GlobalSidebarProps> = ({
  language,
  onToggleLanguage,
  currentView,
  onNavigate,
  isOpen,
  onClose,
  onOpenPricing,
  onOpenContact,
  onOpenSettings,
  onOpenAnnouncement,
  hasAnnouncement,
  onToggleTheme,
  isDarkMode
}) => {
  const t = translations[language];
  const { balance, refreshBalance } = usePricing();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshBalance = async (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsRefreshing(true);
      await refreshBalance();
      setTimeout(() => setIsRefreshing(false), 500);
  };

  // Navigation Groups
  const navGroups = [
    {
      title: language === 'zh' ? 'AI 视觉创作' : 'Visual Creation',
      items: [
        { 
          id: 'try-on' as ViewMode, 
          label: t.navTryOn, 
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>
        },
        { 
          id: 'pose-change' as ViewMode, 
          label: t.navPoseChange, 
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3l-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3l-3 3" /></svg>
        },
        { 
          id: 'background-change' as ViewMode, 
          label: t.navBackground, 
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>
        },
        { 
          id: 'stylist' as ViewMode, 
          label: t.navStylist, 
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>
        },
        {
          id: 'image-edit' as ViewMode,
          label: t.navImageEdit,
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" /></svg>
        }
      ]
    },
    {
      title: language === 'zh' ? 'AI 视频中心' : 'Video Generation',
      items: [
        { 
          id: 'video-gen' as ViewMode, 
          label: t.navVideo, 
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" /></svg>
        },
        { 
          id: 'portrait-video' as ViewMode, 
          label: t.navPortraitVideo, 
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72" /></svg>
        }
      ]
    },
    {
      title: language === 'zh' ? '电商与营销' : 'Commerce & Marketing',
      items: [
        { 
          id: 'batch' as ViewMode, 
          label: t.navBatch, 
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 6.878V6a2.25 2.25 0 012.25-2.25h7.5A2.25 2.25 0 0118 6v.878m-12 0c.235-.083.487-.128.75-.128h10.5c.263 0 .515.045.75.128m-12 0A2.25 2.25 0 004.5 9v.878m13.5-3A2.25 2.25 0 0119.5 9v.878m0 0a2.246 2.246 0 00-.75-.128H5.25c-.263 0-.515.045-.75.128m15 0A2.25 2.25 0 0121 12v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6c0-.98.626-1.813 1.5-2.122" /></svg>
        },
        { 
          id: 'ai-product' as ViewMode, 
          label: t.navAIProduct, 
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" /></svg>
        },
        { 
          id: 'marketing' as ViewMode, 
          label: language === 'zh' ? '产品分析' : 'Analysis', 
          icon: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>
        }
      ]
    }
  ];

  const handleLinkClick = (view: ViewMode) => {
    onNavigate(view);
    if (window.innerWidth < 1024) {
      onClose(); // Close drawer on mobile after click
    }
  };

  const ActionButton: React.FC<{ onClick: () => void; icon: React.ReactNode; label: string; active?: boolean }> = ({ onClick, icon, label, active }) => (
    <button 
      onClick={onClick} 
      className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl bg-white dark:bg-stone-800 text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition-all group relative border border-stone-200 dark:border-stone-700 hover:border-stone-300 dark:hover:border-stone-600 shadow-sm" 
      title={label}
    >
      <div className="transform group-hover:-translate-y-0.5 transition-transform duration-200">
        {icon}
      </div>
      {active && (
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-stone-100 dark:border-stone-900"></span>
      )}
    </button>
  );

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-52 bg-stone-50 dark:bg-stone-900 border-r border-stone-200 dark:border-stone-800
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex flex-col shadow-xl lg:shadow-none
      `}>
        {/* Logo Header */}
        <div className="h-16 flex items-center pl-5 pr-6 border-b border-stone-200 dark:border-stone-800 shrink-0 bg-stone-50 dark:bg-stone-900">
          <div className="flex items-center gap-2 group cursor-pointer" onClick={() => onNavigate('try-on')}>
            <div className="w-7 h-7 bg-stone-900 dark:bg-stone-50 rounded-lg flex flex-col items-center justify-center text-white dark:text-stone-900 font-serif font-bold leading-none shadow-sm transition-transform group-hover:scale-105 shrink-0">
               <span className="text-[8px] leading-[0.8]">CH</span>
               <span className="text-[8px] leading-[0.8]">EN</span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <h1 className="text-lg font-serif font-bold text-stone-900 dark:text-stone-50 tracking-wide leading-none">
                像素裂变
              </h1>
              <span className="text-base font-serif text-stone-400 dark:text-stone-500 font-medium">Max</span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto py-6 px-3 space-y-8 custom-scrollbar">
          {navGroups.map((group, groupIdx) => (
            <div key={groupIdx} className="animate-fade-in" style={{ animationDelay: `${groupIdx * 100}ms` }}>
              <h3 className="px-3 mb-2 text-[10px] font-bold text-stone-400 dark:text-stone-500 uppercase tracking-widest">
                {group.title}
              </h3>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = currentView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleLinkClick(item.id)}
                      className={`
                        w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group
                        ${isActive 
                          ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-white shadow-sm ring-1 ring-stone-200 dark:ring-stone-700' 
                          : 'text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800/50 hover:text-stone-900 dark:hover:text-stone-200'
                        }
                      `}
                    >
                      <span className={`transition-transform duration-200 ${isActive ? 'text-stone-900 dark:text-white scale-110' : 'text-stone-400 dark:text-stone-500 group-hover:scale-110'}`}>
                        {item.icon}
                      </span>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer Actions (MOBILE ONLY) - Hidden on LG+ */}
        <div className="lg:hidden p-4 border-t border-stone-200 dark:border-stone-800 bg-stone-100/50 dark:bg-stone-900/50 space-y-3 shrink-0 backdrop-blur-sm">
            
            {/* 1. Status Row */}
            <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-row items-center justify-between px-3 py-2 bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 shadow-sm group h-12 relative">
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">{t.points}</span>
                        <span className={`text-sm font-mono font-bold ${balance ? 'text-stone-700 dark:text-stone-200' : 'text-stone-400'}`}>
                            {balance !== null ? balance : '--'}
                        </span>
                    </div>
                    <button 
                        onClick={handleRefreshBalance} 
                        disabled={isRefreshing}
                        className="text-stone-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors disabled:opacity-50"
                        title="Refresh"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                        </svg>
                    </button>
                </div>

                <button 
                    onClick={onOpenContact}
                    className="flex items-center justify-center bg-white dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700 shadow-sm hover:border-stone-300 dark:hover:border-stone-600 hover:bg-stone-50 dark:hover:bg-stone-700 transition-all h-12 group"
                >
                    <span className="text-xs font-bold text-stone-500 dark:text-stone-400 group-hover:text-stone-900 dark:group-hover:text-white transition-colors">
                        {language === 'zh' ? '联系作者' : 'Contact'}
                    </span>
                </button>
            </div>

            {/* 2. Tools Row */}
            <div className="grid grid-cols-4 gap-2">
                <ActionButton 
                    onClick={onOpenSettings}
                    label={language === 'zh' ? '设置' : 'Settings'}
                    icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.581-.495.644-.869l.214-1.281z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
                />
                <ActionButton 
                    onClick={onOpenAnnouncement}
                    label={language === 'zh' ? '系统公告' : 'Announcements'}
                    active={hasAnnouncement}
                    icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>}
                />
                <ActionButton 
                    onClick={onToggleTheme}
                    label={language === 'zh' ? '切换主题' : 'Switch Theme'}
                    icon={isDarkMode 
                        ? <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                        : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" /></svg>
                    }
                />
                <ActionButton 
                    onClick={onToggleLanguage}
                    label={language === 'zh' ? '切换语言' : 'Language'}
                    icon={
                        <div className="flex items-center justify-center w-5 h-5 border border-current rounded font-bold text-[10px]">
                            {language === 'en' ? 'CN' : 'EN'}
                        </div>
                    }
                />
            </div>

            {/* 3. Pricing Button */}
            <button
              onClick={onOpenPricing}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-stone-800 to-stone-900 dark:from-stone-100 dark:to-stone-300 hover:from-black hover:to-stone-800 dark:hover:from-white dark:hover:to-stone-200 text-white dark:text-stone-900 py-3 rounded-xl shadow-lg transition-all text-sm font-bold transform hover:scale-[1.02] active:scale-[0.98] group"
            >
               <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-yellow-400 dark:text-stone-900 group-hover:rotate-12 transition-transform">
                  <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 9a.75.75 0 00-1.5 0v2.25H9a.75.75 0 000 1.5h2.25V15a.75.75 0 001.5 0v-2.25H15a.75.75 0 000-1.5h-2.25V9z" clipRule="evenodd" />
               </svg>
               {language === 'zh' ? '购买套餐' : 'Upgrade Plan'}
            </button>
        </div>
      </aside>
    </>
  );
};
