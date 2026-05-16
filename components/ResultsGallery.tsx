
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Spinner } from './Spinner';
import { useNavigation } from '../contexts/NavigationContext';
import { useDraft } from '../contexts/DraftContext';
import { ViewMode, Language } from '../types';
import { common } from '../utils/locales/common';
import { FeatureGuide, FeatureGuideData } from './FeatureGuide';
import { Timer } from './Timer';
import { useToast } from '../contexts/ToastContext';

interface ResultsGalleryProps {
    isLoading: boolean;
    results: string[];
    onImageClick: (i: number) => void;
    imageCount?: number;
    startTime?: number;
    emptyStateTitle?: string | null;
    emptyStateSubtitle?: string;
    renderCardFooter?: (i: number) => React.ReactNode;
    emptyStateIcon?: React.ReactNode;
    onUpscale?: (s: string, q: any) => void;
    guideData?: FeatureGuideData;
    language: Language;
}

export const ResultsGallery: React.FC<ResultsGalleryProps> = ({
  isLoading, results, onImageClick, imageCount = 1, startTime, emptyStateTitle, emptyStateSubtitle, renderCardFooter, emptyStateIcon, onUpscale, guideData, language
}) => {
  const displayCount = isLoading ? imageCount : results.length;
  // If we have some results but are still loading, show remaining skeletons
  const skeletonsCount = isLoading ? Math.max(0, imageCount - results.length) : 0;
  const showSkeletons = skeletonsCount > 0;
  
  // Use displayCount to determine grid size, but ensure at least 1 if loading to show skeleton
  const effectiveCount = Math.max(1, results.length + skeletonsCount);
  const isSingle = effectiveCount === 1;
  const gridClass = isSingle ? 'max-w-xl w-full mx-auto' : 'grid grid-cols-2 gap-4 w-full max-w-2xl mx-auto';

  const { navigateTo } = useNavigation();
  const { getDraft, saveDraft } = useDraft();
  const { showToast } = useToast();
  
  const [activeMenu, setActiveMenu] = useState<{ index: number, type: 'send' | 'upscale' } | null>(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const menuRef = useRef<HTMLDivElement>(null);

  const t = common[language];

  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(event.target as Node)) setActiveMenu(null); };
      const handleScroll = () => { if (activeMenu !== null) setActiveMenu(null); };
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('scroll', handleScroll, true); 
      return () => { document.removeEventListener('mousedown', handleClickOutside); window.removeEventListener('scroll', handleScroll, true); };
  }, [activeMenu]);

  const handleSendTo = (image: string, targetView: ViewMode, field: string) => {
      const currentDraft = getDraft(targetView) || {};
      const newData = { ...currentDraft };
      if (field === 'uploadedImages') newData[field] = [image]; else newData[field] = image;
      saveDraft(targetView, newData);
      navigateTo(targetView);
      window.dispatchEvent(new CustomEvent('vogue-load-draft', { detail: { view: targetView } }));
      showToast(language === 'zh' ? `已发送` : `Sent`, 'success');
      setActiveMenu(null);
  };

  const handleDownload = async (e: React.MouseEvent, url: string, index: number) => {
      e.stopPropagation();
      try {
          const response = await fetch(url);
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = `vogue-ai-${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
      } catch (err) {
          const link = document.createElement('a');
          link.href = url;
          link.download = `vogue-ai-${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      }
  };

  if (results.length > 0 || isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6 overflow-y-auto custom-scrollbar relative">
        <div className={gridClass}>
          {/* Render Generated Results */}
          {results.map((res, i) => (
            <div key={i} className={`group bg-stone-50 dark:bg-stone-800 p-4 rounded-2xl border border-stone-100 dark:border-stone-700 shadow-lg transition-all duration-500 hover:shadow-xl cursor-zoom-in relative animate-fade-in`} onClick={() => onImageClick(i)}>
              <div className={`relative w-full ${isSingle ? 'h-auto' : 'aspect-[3/4]'} bg-white dark:bg-stone-900 rounded-xl mb-3 lg:mb-4 overflow-hidden shadow-inner ring-1 ring-black/5 dark:ring-white/5`}>
                <img src={res} alt={`Result ${i}`} className={`w-full ${isSingle ? 'h-auto object-contain' : 'h-full object-cover'} transition-transform duration-700 group-hover:scale-105`} />
                <div className="hidden lg:flex absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors duration-300 items-center justify-center opacity-0 hover:opacity-100 gap-3">
                   <button onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setMenuPos({ top: r.top, left: r.left + r.width/2 }); setActiveMenu({ index: i, type: 'send' }); }} className="bg-white/90 dark:bg-stone-800/90 text-stone-800 dark:text-stone-200 p-2 rounded-full shadow-lg hover:bg-white dark:hover:bg-stone-700 w-9 h-9 flex items-center justify-center">
                       <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" /></svg>
                   </button>
                   {onUpscale && <button onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setMenuPos({ top: r.top, left: r.left + r.width/2 }); setActiveMenu({ index: i, type: 'upscale' }); }} className="bg-white/90 dark:bg-stone-800/90 text-stone-800 dark:text-stone-200 p-2 rounded-full shadow-lg hover:bg-white dark:hover:bg-stone-700 w-9 h-9 flex items-center justify-center text-[10px] font-bold">HD</button>}
                   <button onClick={(e) => handleDownload(e, res, i)} className="bg-white/90 dark:bg-stone-800/90 text-stone-800 dark:text-stone-200 p-2 rounded-full shadow-lg hover:bg-white dark:hover:bg-stone-700 w-9 h-9 flex items-center justify-center"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 3v13.5m0 0l-3.75-3.75M12 16.5l3.75-3.75" /></svg></button>
                </div>
              </div>
              {renderCardFooter && renderCardFooter(i)}
            </div>
          ))}

          {/* Render Skeletons for Loading Items */}
          {showSkeletons && Array.from({ length: skeletonsCount }).map((_, i) => (
            <div key={`skeleton-${i}`} className="bg-stone-50 dark:bg-stone-800 p-4 rounded-2xl border border-stone-100 dark:border-stone-700 shadow-lg animate-pulse">
              <div className={`relative w-full ${isSingle ? 'aspect-[3/4]' : 'aspect-[3/4]'} bg-stone-200 dark:bg-stone-900 rounded-xl mb-4 overflow-hidden flex flex-col items-center justify-center`}>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/5 to-transparent animate-shimmer" />
                <div className="z-10 flex flex-col items-center gap-3">
                  <div className="p-3 rounded-full bg-white/80 dark:bg-stone-800/80 backdrop-blur-md shadow-sm"><Spinner /></div>
                  <Timer startTime={startTime} className="text-sm font-bold text-stone-500 dark:text-stone-400 tracking-widest" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {activeMenu !== null && createPortal(
            <div className="fixed z-[9999] pointer-events-none" style={{ top: menuPos.top, left: menuPos.left }}>
                <div ref={menuRef} className="absolute bottom-2 left-0 -translate-x-1/2 w-52 bg-white dark:bg-stone-800 rounded-xl shadow-2xl border border-stone-200 dark:border-stone-700 py-1.5 overflow-hidden flex flex-col animate-fade-in pointer-events-auto">
                    {activeMenu.type === 'send' ? (
                        <>
                            <div className="px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-stone-400 bg-stone-50 dark:bg-stone-900/50">{t.sendTo}</div>
                            <button onClick={() => handleSendTo(results[activeMenu.index], 'try-on', 'uploadedPerson')} className="flex items-center gap-3 px-4 py-2 text-xs hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 w-full text-left">{t.sendToTryOn}</button>
                            <button onClick={() => handleSendTo(results[activeMenu.index], 'pose-change', 'uploadedPerson')} className="flex items-center gap-3 px-4 py-2 text-xs hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 w-full text-left">{t.sendToPose}</button>
                            <button onClick={() => handleSendTo(results[activeMenu.index], 'background-change', 'uploadedPerson')} className="flex items-center gap-3 px-4 py-2 text-xs hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 w-full text-left">{t.sendToBg}</button>
                            <button onClick={() => handleSendTo(results[activeMenu.index], 'marketing', 'uploadedImage')} className="flex items-center gap-3 px-4 py-2 text-xs hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 w-full text-left">{t.sendToMarketing}</button>
                        </>
                    ) : (
                        <>
                            <div className="px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-stone-400 bg-stone-50 dark:bg-stone-900/50">{language === 'zh' ? '画质增强' : 'Quality Upscale'}</div>
                            <button onClick={() => { onUpscale?.(results[activeMenu.index], 'hd'); setActiveMenu(null); }} className="text-left px-4 py-3 text-xs hover:bg-stone-100 dark:hover:bg-stone-700 text-amber-600 font-bold">2K HD (-5 Pts)</button>
                            <button onClick={() => { onUpscale?.(results[activeMenu.index], 'uhd'); setActiveMenu(null); }} className="text-left px-4 py-3 text-xs hover:bg-stone-100 dark:hover:bg-stone-700 text-purple-600 font-bold">4K UHD (-5 Pts)</button>
                        </>
                    )}
                </div>
            </div>, document.body
        )}
      </div>
    );
  }

  if (guideData) return <div className="h-full overflow-y-auto custom-scrollbar"><div className="min-h-full flex flex-col justify-end pb-6"><FeatureGuide data={guideData} icon={emptyStateIcon} language={language} /></div></div>;
  return <div className="flex flex-col items-center justify-center h-full text-center max-w-sm mx-auto p-8"><div className="w-24 h-24 mx-auto bg-stone-50 dark:bg-stone-800 rounded-full flex items-center justify-center mb-6 border border-dashed border-stone-200 dark:border-stone-700">{emptyStateIcon}</div><p className="text-stone-300 dark:text-stone-600 text-sm">{emptyStateSubtitle}</p></div>;
};
