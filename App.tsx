
import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Header } from './components/Header';
import { GlobalSidebar } from './components/GlobalSidebar';
import { SettingsModal } from './components/SettingsModal';
import { AnnouncementModal } from './components/AnnouncementModal';
import { PricingModal } from './components/PricingModal';
import { Spinner } from './components/Spinner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Language } from './types';
import { useHistoryState } from './hooks/useHistoryState';
import { PricingProvider } from './contexts/PricingContext';
import { DraftProvider } from './contexts/DraftContext';
import { NavigationProvider, useNavigation } from './contexts/NavigationContext';
import { TaskProvider } from './contexts/TaskContext'; // Import
import { getSystemStatus, SystemStatus, getPricingData, PricingData, DEFAULT_PRICING_DATA, getScrollingNotice } from './services/customApiService';

// Lazy Load Views
const TryOnView = lazy(() => import('./components/TryOnView').then(module => ({ default: module.TryOnView })));
const PoseChangeView = lazy(() => import('./components/PoseChangeView').then(module => ({ default: module.PoseChangeView })));
const BackgroundChangeView = lazy(() => import('./components/BackgroundChangeView').then(module => ({ default: module.BackgroundChangeView })));
const CurateView = lazy(() => import('./components/CurateView').then(module => ({ default: module.CurateView })));
const ImageEditView = lazy(() => import('./components/ImageEditView').then(module => ({ default: module.ImageEditView })));
const AIProductView = lazy(() => import('./components/AIProductView').then(module => ({ default: module.AIProductView })));
const VideoGenView = lazy(() => import('./components/VideoGenView').then(module => ({ default: module.VideoGenView })));
const PortraitVideoView = lazy(() => import('./components/PortraitVideoView').then(module => ({ default: module.PortraitVideoView })));
const MarketingView = lazy(() => import('./components/MarketingView').then(module => ({ default: module.MarketingView })));
const MaterialView = lazy(() => import('./components/MaterialView').then(module => ({ default: module.MaterialView })));
const FaceSwapView = lazy(() => import('./components/FaceSwapView').then(module => ({ default: module.FaceSwapView })));
const BatchWorkbench = lazy(() => import('./components/BatchWorkbench').then(module => ({ default: module.BatchWorkbench })));

const LoadingFallback = () => (
    <div className="flex items-center justify-center w-full h-full min-h-[400px]">
        <Spinner />
    </div>
);

const AppContent: React.FC = () => {
  const [language, setLanguage] = useState<Language>('zh');
  const { currentView, navigateTo } = useNavigation();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Sidebar State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Announcement State
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [hasUnreadNotice, setHasUnreadNotice] = useState(false);
  const [scrollingNotice, setScrollingNotice] = useState<string | null>(null);

  // Pricing State
  const [isPricingOpen, setIsPricingOpen] = useState(false);
  const [pricingData, setPricingData] = useState<PricingData>(DEFAULT_PRICING_DATA);

  // Contact Author State
  const [isContactOpen, setIsContactOpen] = useState(false);
  // Changed to Local First
  const [contactQrSrc, setContactQrSrc] = useState("/assets/weixinghaoyou.png");
  
  // History State Hook
  const { history, addHistoryItem, updateHistoryItem, deleteHistoryItem } = useHistoryState();
  
  // Calculate unread count for completed items
  const unreadCount = history.filter(item => item.status === 'complete' && !item.isRead).length;

  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('vogue_theme');
        if (saved) return saved === 'dark';
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('vogue_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('vogue_theme', 'light');
    }
  }, [isDarkMode]);

  // Helper: Generate a unique ID for the latest notice
  const getLatestNoticeId = (status: SystemStatus): string => {
      if (status.notices && status.notices.length > 0) {
          // Sort by date descending to find the latest
          const sorted = [...status.notices].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          const latest = sorted[0];
          // ID = Date + Title (sufficiently unique for changelogs)
          return `${latest.date}-${latest.title || 'update'}-${latest.content?.slice(0, 10)}`;
      } else if (status.notice) {
          // Legacy single string: use length + snippet as hash
          return `legacy-${status.notice.length}-${status.notice.slice(0, 20)}`;
      }
      return '';
  };

  // Fetch Data (Announcement + Pricing)
  const fetchStatus = async (isPolling = false) => {
      try {
          const status = await getSystemStatus();
          
          if (status) {
              setSystemStatus(status);
              
              const latestContentId = getLatestNoticeId(status);
              const lastReadId = localStorage.getItem('vogue_last_notice_id');
              
              // If we have content AND it is different from the last read ID -> UNREAD
              if (latestContentId && latestContentId !== lastReadId) {
                  setHasUnreadNotice(true);
                  
                  if (!isPolling && !sessionStorage.getItem('vogue_notice_seen_session')) {
                      setIsAnnouncementOpen(true);
                      sessionStorage.setItem('vogue_notice_seen_session', 'true');
                  }
              } else {
                  setHasUnreadNotice(false);
              }
          }
      } catch (e) {
          console.error("Failed to fetch announcement status", e);
      }
  };

  const fetchPricing = async () => {
      const data = await getPricingData();
      setPricingData(data);
  };

  const fetchScrollingNotice = async () => {
      const notice = await getScrollingNotice();
      setScrollingNotice(notice);
  };

  useEffect(() => {
      // Initial Fetch
      fetchStatus(false);
      fetchPricing();
      fetchScrollingNotice();

      // Auto-update: Poll every 5 minutes (silent check)
      const intervalId = setInterval(() => {
          fetchStatus(true);
          fetchScrollingNotice();
      }, 5 * 60 * 1000);

      return () => clearInterval(intervalId);
  }, []);

  const handleCloseAnnouncement = () => {
      if (systemStatus) {
          // When user closes, mark the CURRENT latest ID as read
          const currentId = getLatestNoticeId(systemStatus);
          if (currentId) {
              localStorage.setItem('vogue_last_notice_id', currentId);
              setHasUnreadNotice(false); // Immediately clear the red dot
          }
      }
      setIsAnnouncementOpen(false);
  };

  const toggleTheme = () => setIsDarkMode(!isDarkMode);
  const toggleLanguage = () => setLanguage(prev => prev === 'en' ? 'zh' : 'en');

  // Contact QR Fallback Handler: Local -> CDN
  const handleContactQrError = () => {
      // Check if current source IS local asset
      if (contactQrSrc.startsWith('/assets/')) {
          console.log("Local asset load failed for WeChat Contact, switching to CDN...");
          setContactQrSrc("https://cdn.jsdelivr.net/gh/GaiNianK/shoukuanma/weixinghaoyou.png");
      }
  };

  return (
    <div className="h-[100dvh] flex font-sans text-stone-800 dark:text-stone-100 bg-white dark:bg-stone-900 transition-colors duration-300 overflow-hidden tracking-wide">
      
      {/* 1. Global Sidebar (Left) */}
      <GlobalSidebar 
        language={language}
        onToggleLanguage={toggleLanguage}
        currentView={currentView}
        onNavigate={navigateTo}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        
        onOpenPricing={() => setIsPricingOpen(true)}
        
        // Footer Actions - All consolidated here
        onOpenContact={() => setIsContactOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAnnouncement={() => setIsAnnouncementOpen(true)}
        hasAnnouncement={hasUnreadNotice}
        onToggleTheme={toggleTheme}
        isDarkMode={isDarkMode}
      />

      {/* 2. Main Content Area (Right) */}
      <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-stone-900">
          <Header 
            language={language} 
            onToggleLanguage={toggleLanguage}
            onNavigate={navigateTo}
            onMenuClick={() => setIsSidebarOpen(true)}
            
            // Pass Actions to Header for Desktop View
            onOpenPricing={() => setIsPricingOpen(true)}
            onOpenContact={() => setIsContactOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenAnnouncement={() => setIsAnnouncementOpen(true)}
            hasAnnouncement={hasUnreadNotice}
            onToggleTheme={toggleTheme}
            isDarkMode={isDarkMode}
            unreadCount={unreadCount}
            scrollingNotice={scrollingNotice}
          />
          
          {/* Full-Screen Workbench: No Padding, No Max-Width */}
          <main className="flex-grow w-full h-full overflow-hidden flex flex-col relative">
            <ErrorBoundary>
                <Suspense fallback={<LoadingFallback />}>
                    {currentView === 'try-on' ? (
                      <TryOnView 
                        language={language} 
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem}
                      />
                    ) : currentView === 'pose-change' ? (
                      <PoseChangeView 
                        language={language} 
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem} 
                      />
                    ) : currentView === 'background-change' ? (
                      <BackgroundChangeView 
                        language={language} 
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem} 
                      />
                    ) : currentView === 'stylist' ? (
                      <CurateView 
                        language={language} 
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem} 
                      />
                    ) : currentView === 'image-edit' ? (
                      <ImageEditView 
                        language={language} 
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem} 
                      />
                    ) : currentView === 'ai-product' ? (
                      <AIProductView 
                        language={language}
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem}
                      />
                    ) : currentView === 'marketing' ? (
                      <MarketingView
                        language={language}
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem}
                      />
                    ) : currentView === 'video-gen' ? (
                      <VideoGenView 
                        language={language}
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem}
                      />
                    ) : currentView === 'material-lab' ? (
                      <MaterialView
                        language={language}
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem}
                      />
                    ) : currentView === 'face-swap' ? (
                      <FaceSwapView
                        language={language}
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem}
                      />
                    ) : currentView === 'batch' ? (
                      <BatchWorkbench
                        language={language}
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem}
                      />
                    ) : (
                      <PortraitVideoView 
                        language={language}
                        onAddHistoryItem={addHistoryItem}
                        onUpdateHistoryItem={updateHistoryItem}
                        history={history}
                        onDeleteHistory={deleteHistoryItem}
                      />
                    )}
                </Suspense>
            </ErrorBoundary>
          </main>
      </div>
      
      {/* Modals */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        language={language} 
      />

      <AnnouncementModal
        isOpen={isAnnouncementOpen}
        onClose={handleCloseAnnouncement}
        systemStatus={systemStatus}
        language={language}
        onRefresh={async () => { await fetchStatus(true); }}
      />

      <PricingModal 
        isOpen={isPricingOpen}
        onClose={() => setIsPricingOpen(false)}
        data={pricingData}
      />

      {/* Contact Author Modal */}
      {isContactOpen && (
        <div 
            className="fixed inset-0 z-[130] flex items-center justify-center bg-stone-950/60 backdrop-blur-sm animate-fade-in p-4"
            onClick={() => setIsContactOpen(false)}
        >
            <div 
                className="bg-white dark:bg-stone-900 p-6 rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 max-w-sm w-full flex flex-col items-center gap-4 relative" 
                onClick={e => e.stopPropagation()}
            >
                <button 
                    onClick={() => setIsContactOpen(false)} 
                    className="absolute top-3 right-3 text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 p-1 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                
                <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100 mt-2">联系作者</h3>
                
                <div className="w-56 h-56 bg-stone-100 dark:bg-stone-800 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700 p-2">
                    <img 
                        src={contactQrSrc} 
                        onError={handleContactQrError}
                        alt="WeChat QR" 
                        className="w-full h-full object-cover rounded-lg" 
                    />
                </div>
                
                <div className="text-center space-y-1">
                    <p className="text-sm font-bold text-stone-700 dark:text-stone-300">扫一扫添加微信</p>
                    <p className="text-sm font-mono font-medium text-stone-600 dark:text-stone-400 select-all">微信号：GaiNianKC</p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">获取更多帮助与技术支持</p>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

const App: React.FC = () => {
  return (
    <PricingProvider>
      <DraftProvider>
        <NavigationProvider>
          <TaskProvider>
            <AppContent />
          </TaskProvider>
        </NavigationProvider>
      </DraftProvider>
    </PricingProvider>
  );
};

export default App;
