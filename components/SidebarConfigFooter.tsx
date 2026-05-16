
import React from 'react';
import { Language, ImageQuality } from '../types';
import { translations } from '../utils/translations';
import { Spinner } from './Spinner';
import { ErrorDisplay } from './ErrorDisplay';
import { usePricing } from '../contexts/PricingContext';

interface SidebarConfigFooterProps {
  language: Language;
  isProcessing: boolean;
  canGenerate: boolean;
  onGenerate: () => void;
  onStop?: () => void;
  actionText: string;
  processingText: string;
  error?: string | null;
  
  // Quality Settings
  quality: ImageQuality;
  setQuality: (q: ImageQuality) => void;
  qualityLabels?: { standard: string; hd: string; uhd?: string }; 
  allowedQualities?: ImageQuality[]; // New: Restrict quality options
  qualityLocked?: boolean;
  showQuality?: boolean; // New prop to hide quality controls
  
  // Count Settings
  imageCount?: number;
  setImageCount?: (n: number) => void;
  
  // Aspect Ratio Settings
  aspectRatio?: '16:9' | '9:16';
  setAspectRatio?: (r: '16:9' | '9:16') => void;
  aspectRatioMessage?: string; 
  
  // Disabling specific controls
  isFixedMode?: boolean;
  
  // Pricing
  estimatedCost?: number;

  // Style Overrides
  disableHDStyle?: boolean;
  
  // Show UHD Option (Default true, pass false for video)
  showUhd?: boolean;

  // VIP Speed Toggle
  isVip?: boolean;
  setIsVip?: (v: boolean) => void;
}

const SidebarConfigFooterComponent: React.FC<SidebarConfigFooterProps> = ({
  language,
  isProcessing,
  canGenerate,
  onGenerate,
  onStop,
  actionText,
  processingText,
  error,
  quality,
  setQuality,
  qualityLabels,
  allowedQualities = ['standard', 'hd', 'uhd'],
  qualityLocked = false,
  showQuality = true,
  imageCount,
  setImageCount,
  aspectRatio,
  setAspectRatio,
  aspectRatioMessage,
  isFixedMode = false,
  estimatedCost,
  disableHDStyle = false,
  showUhd = true,
  isVip,
  setIsVip
}) => {
  const t = translations[language];
  const { validateVipAccess } = usePricing();
  const labels = qualityLabels || { 
      standard: t.qualityStandard, 
      hd: t.qualityHD,
      uhd: t.qualityUHD
  };

  const showStandard = allowedQualities.includes('standard');
  const showHd = allowedQualities.includes('hd');
  const showUhdOption = showUhd && allowedQualities.includes('uhd');
  
  // Calculate grid columns dynamically
  const gridCols = [showStandard, showHd, showUhdOption].filter(Boolean).length;

  return (
    <div className="p-4 border-t border-stone-100 dark:border-stone-800 bg-white dark:bg-stone-900 space-y-4 z-10">
      
      {/* Aspect Ratio (Video Only) */}
      {aspectRatio && (setAspectRatio || aspectRatioMessage) && (
          <div className="flex items-center justify-between gap-3">
             <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 shrink-0">
                {t.videoAspectRatio}:
            </span>
            {aspectRatioMessage ? (
                <div className="flex-1 text-[10px] text-stone-500 dark:text-stone-400 text-right font-medium italic">
                    {aspectRatioMessage}
                </div>
            ) : setAspectRatio && (
                <div className="flex-1 grid grid-cols-2 gap-1 bg-stone-200 dark:bg-stone-800 p-1 rounded-lg">
                     <button 
                        onClick={() => setAspectRatio('16:9')}
                        className={`py-1.5 rounded-md text-xs font-bold transition-all duration-200 ${aspectRatio === '16:9' ? 'bg-stone-500 text-white dark:bg-stone-200 dark:text-stone-900 shadow-sm' : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-300'}`}
                     >
                        {t.aspectRatioLandscape}
                     </button>
                     <button 
                        onClick={() => setAspectRatio('9:16')}
                        className={`py-1.5 rounded-md text-xs font-bold transition-all duration-200 ${aspectRatio === '9:16' ? 'bg-stone-500 text-white dark:bg-stone-200 dark:text-stone-900 shadow-sm' : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-300'}`}
                     >
                        {t.aspectRatioPortrait}
                     </button>
                </div>
            )}
          </div>
      )}

      {/* Image Quality */}
      {showQuality && (
          <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 shrink-0">{t.imageQualityLabel}</span>
              <div className="flex-1 flex gap-2 h-9">
                  <div className={`flex-1 grid grid-cols-${gridCols} gap-1 bg-stone-200 dark:bg-stone-800 p-1 rounded-lg h-full ${qualityLocked ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}`}>
                      {showStandard && (
                          <button 
                              onClick={() => setQuality('standard')}
                              disabled={qualityLocked}
                              className={`flex items-center justify-center h-full rounded-md text-[10px] font-bold transition-all duration-200 ${quality === 'standard' ? 'bg-stone-500 text-white dark:bg-stone-200 dark:text-stone-900 shadow-sm' : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-300'}`}
                          >
                              <span className="flex items-center justify-center gap-1">
                                  {labels.standard}
                              </span>
                          </button>
                      )}
                      {showHd && (
                          <button 
                              onClick={() => setQuality('hd')}
                              disabled={qualityLocked}
                              className={`flex items-center justify-center h-full rounded-md text-[10px] font-bold transition-all duration-200 ${
                                  quality === 'hd' 
                                    ? (disableHDStyle 
                                        ? 'bg-stone-500 text-white dark:bg-stone-200 dark:text-stone-900 shadow-sm' 
                                        : 'bg-gradient-to-br from-amber-100 to-white dark:from-amber-900/40 dark:to-stone-700 text-amber-700 dark:text-amber-400 shadow-sm ring-1 ring-amber-200 dark:ring-amber-800/50'
                                      )
                                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-300'
                              }`}
                          >
                              <span className="flex items-center justify-center gap-1">
                                  {labels.hd} 
                                  {!disableHDStyle && quality === 'hd' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>}
                              </span>
                          </button>
                      )}
                      {showUhdOption && (
                          <button 
                              onClick={() => setQuality('uhd')}
                              disabled={qualityLocked}
                              className={`flex items-center justify-center h-full rounded-md text-[10px] font-bold transition-all duration-200 ${
                                  quality === 'uhd' 
                                    ? 'bg-gradient-to-br from-purple-100 to-white dark:from-purple-900/40 dark:to-stone-700 text-purple-700 dark:text-purple-400 shadow-sm ring-1 ring-purple-200 dark:ring-purple-800/50'
                                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-300'
                              }`}
                          >
                              <span className="flex items-center justify-center gap-1">
                                  {labels.uhd} 
                                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse"></span>
                              </span>
                          </button>
                      )}
                  </div>
                  
                  {/* VIP Toggle (Only if quality is HD/UHD and setter provided) */}
                  {setIsVip && (quality === 'hd' || quality === 'uhd') && (
                      <button
                          onClick={async () => {
                              if (isVip) {
                                  setIsVip(false);
                              } else {
                                  const allowed = await validateVipAccess(language);
                                  if (allowed) setIsVip(true);
                              }
                          }}
                          className={`px-3 py-0.5 rounded-lg border transition-all flex flex-col items-center justify-center shrink-0 w-16 h-full
                              ${isVip 
                                  ? 'bg-gradient-to-br from-rose-50 to-white dark:from-rose-900/40 dark:to-stone-800 border-rose-200 dark:border-rose-800 shadow-sm' 
                                  : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-400'
                              }`}
                      >
                          <span className={`text-[9px] font-bold uppercase ${isVip ? 'text-rose-600 dark:text-rose-400' : ''}`}>VIP</span>
                          <div className={`w-8 h-4 rounded-full p-0.5 transition-colors mt-0.5 ${isVip ? 'bg-rose-500' : 'bg-stone-300 dark:bg-stone-600'}`}>
                              <div className={`w-3 h-3 bg-white rounded-full shadow-sm transform transition-transform ${isVip ? 'translate-x-4' : 'translate-x-0'}`}></div>
                          </div>
                      </button>
                  )}
              </div>
          </div>
      )}

      {/* Image Count (Image Gen Only) */}
      {imageCount && setImageCount && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 shrink-0">{t.imageCountLabel}</span>
          <div className="flex-1 grid grid-cols-4 gap-1">
            {[1, 2, 3, 4].map(num => (
              <button 
                key={num} 
                onClick={() => !isFixedMode && setImageCount(num)} 
                disabled={isFixedMode}
                className={`py-2 rounded-md text-sm font-bold transition-colors border
                    ${imageCount === num 
                        ? 'bg-stone-500 text-white border-stone-500 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md' 
                        : 'bg-white text-stone-500 border-stone-200 dark:bg-stone-800/40 dark:text-stone-400 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200'}
                    ${isFixedMode ? 'opacity-50 cursor-not-allowed' : ''}
                `}
              >
                {num}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Actions: Generate + Optional Stop */}
      <div className="flex gap-2 w-full">
          <button
            onClick={onGenerate}
            disabled={!canGenerate}
            className={`flex-1 py-3.5 rounded-lg font-bold text-sm tracking-wide shadow-lg transform active:scale-[0.98] transition-all flex items-center justify-center gap-2
              ${!canGenerate
                ? 'bg-stone-200 dark:bg-stone-800 text-stone-400 dark:text-stone-600 cursor-not-allowed shadow-none' 
                : 'bg-stone-700 dark:bg-stone-200 text-white dark:text-stone-900 hover:opacity-90 hover:shadow-xl'}`}
          >
             {/* If current view is processing, we show a spinner inside the button too, but text remains Action Text to imply queuing/new task */}
             {actionText} {estimatedCost ? ` (-${estimatedCost} ${t.points})` : ''}
          </button>

          {isProcessing && onStop && (
              <button
                onClick={onStop}
                className="w-12 flex items-center justify-center rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-800 transition-colors shadow-md"
                title={language === 'zh' ? "停止当前任务" : "Stop current task"}
              >
                 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                   <path fillRule="evenodd" d="M4.5 7.5a3 3 0 013-3h9a3 3 0 013 3v9a3 3 0 01-3 3h-9a3 3 0 01-3-3v-9z" clipRule="evenodd" />
                 </svg>
              </button>
          )}
      </div>
      
      {error && <ErrorDisplay message={error} language={language} />}
    </div>
  );
};

export const SidebarConfigFooter = React.memo(SidebarConfigFooterComponent);
