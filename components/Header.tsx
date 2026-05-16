
import React, { useState } from 'react';
import { Language, ViewMode } from '../types';
import { translations } from '../utils/translations';
import { usePricing } from '../contexts/PricingContext';
import { useTask } from '../contexts/TaskContext';

interface HeaderProps {
  language: Language;
  onToggleLanguage: () => void;
  onNavigate: (view: ViewMode) => void;
  onMenuClick?: () => void;
  
  // New Props for Desktop Header Actions
  onOpenPricing?: () => void;
  onOpenContact?: () => void;
  onOpenSettings?: () => void;
  onOpenAnnouncement?: () => void;
  hasAnnouncement?: boolean;
  onToggleTheme?: () => void;
  isDarkMode?: boolean;
  
  // Unread count
  unreadCount?: number;
  // New: Scrolling Notice
  scrollingNotice?: string | null;
}

export const Header: React.FC<HeaderProps> = ({ 
  language,
  onToggleLanguage,
  onNavigate,
  onMenuClick,
  onOpenPricing,
  onOpenContact,
  onOpenSettings,
  onOpenAnnouncement,
  hasAnnouncement,
  onToggleTheme,
  isDarkMode,
  unreadCount = 0,
  scrollingNotice
}) => {
  const t = translations[language];
  const { balance, refreshBalance } = usePricing();
  const { globalRunning } = useTask(); // Use Task Context
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshBalance = async () => {
      setIsRefreshing(true);
      await refreshBalance();
      setTimeout(() => setIsRefreshing(false), 500);
  };

  const HeaderActionButton: React.FC<{ onClick?: () => void; icon: React.ReactNode; label?: string; active?: boolean, className?: string }> = ({ onClick, icon, label, active, className = "" }) => (
    <button 
      onClick={onClick} 
      className={`relative p-2 rounded-lg text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200 transition-all group ${className}`}
      title={label}
    >
      {icon}
      {active && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-stone-950"></span>
      )}
    </button>
  );

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 shadow-sm transition-colors duration-300">
      <div className="container-fluid px-4 lg:px-6 h-16 flex items-center justify-between">
          
          {/* Left: Mobile Menu & Mobile Logo & Desktop Task Status */}
          <div className="flex items-center gap-3">
              {/* Hamburger Menu (Mobile Only) */}
              <button 
                  onClick={onMenuClick}
                  className="lg:hidden p-2 -ml-2 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors"
              >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                  </svg>
              </button>

              {/* Mobile Logo (Hidden on LG since sidebar is visible) */}
              <div className="lg:hidden flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('try-on')}>
                <div className="w-7 h-7 bg-stone-900 dark:bg-stone-50 rounded-lg flex flex-col items-center justify-center text-white dark:text-stone-900 font-serif font-bold leading-none shrink-0">
                   <span className="text-[8px] leading-[0.8]">CH</span>
                   <span className="text-[8px] leading-[0.8]">EN</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                    <h1 className="text-lg font-serif font-bold text-stone-900 dark:text-stone-50 tracking-wide">
                    像素裂变
                    </h1>
                    <span className="text-base font-serif text-stone-400 dark:text-stone-500 font-medium">Max</span>
                </div>
              </div>

              {/* Task Status Capsule (Desktop Left) */}
              <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-stone-100 dark:bg-stone-950 rounded-full border border-stone-200 dark:border-stone-800 text-xs font-bold">
                 <div className="flex items-center gap-1.5 pr-2 border-r border-stone-200 dark:border-stone-700">
                     <span className={`w-1.5 h-1.5 rounded-full ${globalRunning > 0 ? 'bg-green-500 animate-pulse' : 'bg-stone-300'}`}></span>
                     <span className="text-stone-500 dark:text-stone-400">{language === 'zh' ? '运行中' : 'Running'} {globalRunning}</span>
                 </div>
                 <div className="flex items-center gap-1.5 pl-2">
                     <span className={`${unreadCount > 0 ? 'text-green-500' : 'text-stone-400'}`}>✓</span>
                     <span className={`${unreadCount > 0 ? 'text-stone-800 dark:text-white' : 'text-stone-500 dark:text-stone-400'}`}>
                        {language === 'zh' ? '已完成' : 'Done'} {unreadCount > 0 ? unreadCount : ''}
                     </span>
                 </div>
             </div>
          </div>

          {/* Center: Scrolling Notice (Desktop Only) */}
          {scrollingNotice && (
            <div className="hidden lg:flex flex-1 mx-8 overflow-hidden items-center relative h-full max-w-xl">
               <div className="whitespace-nowrap animate-marquee text-xs font-medium text-stone-600 dark:text-stone-300">
                  {scrollingNotice}
               </div>
               {/* Fading Edges */}
               <div className="absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white dark:from-stone-900 to-transparent z-10 pointer-events-none"></div>
               <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white dark:from-stone-900 to-transparent z-10 pointer-events-none"></div>
            </div>
          )}

          {/* Right: Desktop Actions (Hidden on Mobile) */}
          <div className="hidden lg:flex items-center gap-2">
             
             {/* Balance Display */}
             <div className="flex items-center gap-2 px-3 py-1.5 bg-stone-100 dark:bg-stone-950 rounded-full border border-stone-200 dark:border-stone-800 mr-2">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">{t.points}</span>
                <span className={`text-sm font-mono font-bold ${balance ? 'text-stone-700 dark:text-stone-200' : 'text-stone-400'}`}>
                    {balance !== null ? balance : '--'}
                </span>
                <button 
                    onClick={handleRefreshBalance} 
                    disabled={isRefreshing}
                    className="ml-1 text-stone-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors disabled:opacity-50"
                    title="Refresh"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                    </svg>
                </button>
             </div>

             <div className="h-6 w-px bg-stone-200 dark:bg-stone-800 mx-1"></div>

             {/* Action Icons */}
             <HeaderActionButton 
                onClick={onOpenSettings}
                label={language === 'zh' ? '设置' : 'Settings'}
                icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.581-.495.644-.869l.214-1.281z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
             />

             <HeaderActionButton 
                onClick={onOpenAnnouncement}
                label={language === 'zh' ? '系统公告' : 'Announcements'}
                active={hasAnnouncement}
                icon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>}
             />

             <HeaderActionButton 
                onClick={onToggleTheme}
                label={language === 'zh' ? '切换主题' : 'Switch Theme'}
                icon={isDarkMode 
                    ? <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                    : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" /></svg>
                }
             />

             <HeaderActionButton 
                onClick={onToggleLanguage}
                label={language === 'zh' ? '切换语言' : 'Language'}
                icon={
                    <div className="flex items-center justify-center w-5 h-5 border border-current rounded font-bold text-[10px]">
                        {language === 'en' ? 'CN' : 'EN'}
                    </div>
                }
             />

             {/* Pricing Button */}
             <button
              onClick={onOpenPricing}
              className="ml-2 flex items-center justify-center gap-1.5 bg-stone-900 dark:bg-white text-white dark:text-stone-900 py-2 px-4 rounded-lg shadow-sm hover:opacity-90 transition-all text-xs font-bold"
            >
               <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-yellow-400 dark:text-stone-900">
                  <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 9a.75.75 0 00-1.5 0v2.25H9a.75.75 0 000 1.5h2.25V15a.75.75 0 001.5 0v-2.25H15a.75.75 0 000-1.5h-2.25V9z" clipRule="evenodd" />
               </svg>
               {language === 'zh' ? '购买套餐' : 'Upgrade'}
            </button>

            {/* Contact Author Button */}
            <button
                onClick={onOpenContact}
                className="flex items-center justify-center gap-1.5 bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 py-2 px-4 rounded-lg transition-all text-xs font-bold"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                </svg>
                {language === 'zh' ? '联系作者' : 'Contact'}
            </button>
          </div>
      </div>
    </header>
  );
};
