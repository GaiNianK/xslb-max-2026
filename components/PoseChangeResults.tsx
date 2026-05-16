
import React from 'react';
import { Language, PoseChangeHistoryItem, PoseType } from '../types';
import { translations } from '../utils/translations';
import { ResultsGallery } from './ResultsGallery';
import { initDB, savePose } from '../utils/db';
import { useToast } from '../contexts/ToastContext';

interface PoseChangeResultsProps {
  language: Language;
  isProcessing: boolean;
  currentResult: PoseChangeHistoryItem | null;
  elapsedTime?: number;
  startTime?: number;
  imageCount: number;
  isFixedMode: boolean;
  selectedFixedPosesCount: number;
  setModalState: (state: { images: string[], index: number }) => void;
  onUpscale?: (imageSrc: string, quality: 'hd' | 'uhd') => void;
}

export const PoseChangeResults: React.FC<PoseChangeResultsProps> = ({
  language,
  isProcessing,
  currentResult,
  startTime,
  imageCount,
  isFixedMode,
  selectedFixedPosesCount,
  setModalState,
  onUpscale
}) => {
  const t = translations[language];
  const { showToast } = useToast();
  const results = currentResult?.resultImages || [];
  const displayCount = isFixedMode ? selectedFixedPosesCount : imageCount;

  const handleSaveToLibrary = async (e: React.MouseEvent, imageSrc: string) => {
      e.stopPropagation();
      try {
          await initDB();
          await savePose({
              id: crypto.randomUUID(),
              base64: imageSrc,
              timestamp: Date.now()
          });
          showToast(language === 'zh' ? "已收藏到姿势库" : "Saved to Pose Library", "success");
      } catch (err) {
          console.error("Failed to save pose", err);
          showToast(language === 'zh' ? "收藏失败" : "Failed to save", "error");
      }
  };

  const renderFooter = (index: number) => {
      if (!currentResult) return null;
      return (
        <div className="mt-2 relative flex items-center justify-center px-1 h-6">
            {currentResult.duration && (
                <div className="absolute left-0 flex items-center gap-1 text-[9px] text-stone-400 dark:text-stone-500 font-mono bg-stone-100 dark:bg-stone-800/50 px-1.5 py-0.5 rounded border border-stone-200 dark:border-stone-700/50">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3 opacity-70">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                    </svg>
                    <span>{Math.round(currentResult.duration / 1000)}s</span>
                </div>
            )}
            <h3 className="text-sm font-serif font-bold text-stone-800 dark:text-stone-100 truncate max-w-[50%] text-center">
                {currentResult.targetPose === 'Multi-Select' 
                ? `Pose #${index + 1}` 
                : (currentResult.targetPose.includes(' ') 
                    ? `"${currentResult.targetPose}"`
                    : translations[language].poses[currentResult.targetPose as PoseType] || currentResult.targetPose)
                }
            </h3>
            
            <div className="absolute right-0 flex items-center gap-1">
                <button
                    onClick={(e) => handleSaveToLibrary(e, results[index])}
                    className="p-1 hover:bg-stone-100 dark:hover:bg-stone-700 rounded text-stone-400 hover:text-indigo-500 transition-colors"
                    title={language === 'zh' ? "收藏姿势" : "Save Pose"}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
                    </svg>
                </button>

                <span className={`text-[9px] font-bold px-1 rounded border whitespace-nowrap ${
                currentResult.quality === 'uhd' 
                    ? 'text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800/50 bg-purple-50 dark:bg-purple-900/20'
                    : currentResult.quality === 'hd'
                        ? 'text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/20'
                        : 'text-stone-500 dark:text-stone-400 border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800'
                }`}>
                {currentResult.quality === 'uhd' ? t.qualityUHD : (currentResult.quality === 'hd' ? t.qualityHD : t.qualityStandard)}
                </span>
            </div>
        </div>
      );
  };

  const poseIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-stone-300 dark:text-stone-600">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3l-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3l-3 3" />
    </svg>
  );

  return (
    <ResultsGallery 
        isLoading={isProcessing}
        results={results}
        imageCount={displayCount}
        startTime={startTime}
        onImageClick={(i) => setModalState({ images: results, index: i })}
        emptyStateTitle={t.poseChangeTitle}
        emptyStateSubtitle={isProcessing ? t.loadingSubtitle : t.poseResultPlaceholder}
        renderCardFooter={renderFooter}
        emptyStateIcon={poseIcon}
        onUpscale={onUpscale}
        guideData={t.poseGuide}
        language={language}
    />
  );
};
