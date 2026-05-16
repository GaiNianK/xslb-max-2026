
import React from 'react';
import { Language, StylistHistoryItem } from '../types';
import { translations } from '../utils/translations';
import { ResultsGallery } from './ResultsGallery';

interface AIModelResultsProps {
  language: Language;
  isProcessing: boolean;
  generatedImages: string[];
  currentResult: StylistHistoryItem | null;
  elapsedTime?: number;
  startTime?: number;
  imageCount: number;
  setModalState: (state: { images: string[], index: number }) => void;
  onUpscale?: (imageSrc: string, quality: 'hd' | 'uhd') => void;
}

export const AIModelResults: React.FC<AIModelResultsProps> = ({
  language,
  isProcessing,
  generatedImages,
  currentResult,
  startTime,
  imageCount,
  setModalState,
  onUpscale
}) => {
  const t = translations[language];
  const displayImages = currentResult?.resultImages || generatedImages;

  const renderFooter = (index: number) => {
      // Determine label: Pose or View + Pose
      let label = currentResult?.params?.pose && currentResult.params.pose !== 'Unspecified' 
        ? (t.modelOptions.pose[currentResult.params.pose] || currentResult.params.pose)
        : t.stylistTitle;

      if (currentResult?.targetViews && currentResult.targetViews[index]) {
          const viewKey = currentResult.targetViews[index];
          const capitalizedKey = viewKey.charAt(0).toUpperCase() + viewKey.slice(1);
          const viewLabel = t[`view${capitalizedKey}` as keyof typeof t];
          if (viewLabel) {
              label = `${viewLabel} - ${label}`;
          }
      }

      return (
        <>
            <div className="mt-2 relative flex items-center justify-center px-1 h-6">
                    {currentResult && currentResult.duration && (
                        <div className="absolute left-0 flex items-center gap-1 text-[9px] text-stone-400 dark:text-stone-500 font-mono bg-stone-100 dark:bg-stone-800/50 px-1.5 py-0.5 rounded border border-stone-200 dark:border-stone-700/50">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3 opacity-70">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                            </svg>
                            <span>{Math.round(currentResult.duration / 1000)}s</span>
                        </div>
                    )}
                    <h3 className="text-sm font-serif font-bold text-stone-800 dark:text-stone-100 tracking-wide truncate max-w-[50%] text-center">
                        {label}
                    </h3>
                    <span className={`absolute right-0 text-[9px] font-bold px-1 rounded border whitespace-nowrap ${
                      currentResult && currentResult.quality === 'uhd' 
                        ? 'text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800/50 bg-purple-50 dark:bg-purple-900/20'
                        : currentResult && currentResult.quality === 'hd'
                            ? 'text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/20'
                            : 'text-stone-500 dark:text-stone-400 border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800'
                    }`}>
                      {currentResult ? (currentResult.quality === 'uhd' ? t.qualityUHD : (currentResult.quality === 'hd' ? t.qualityHD : t.qualityStandard)) : ''}
                    </span>
            </div>
            {currentResult?.params?.lighting && currentResult.params.lighting !== 'Natural' && (
                <div className="text-center mt-1">
                    <span className="text-[9px] text-stone-400 dark:text-stone-500">
                        {t.modelOptions.lighting[currentResult.params.lighting] || currentResult.params.lighting}
                    </span>
                </div>
            )}
        </>
      );
  };

  const modelIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-stone-300 dark:text-stone-600">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  );

  return (
    <ResultsGallery 
        isLoading={isProcessing}
        results={displayImages}
        imageCount={imageCount}
        startTime={startTime}
        onImageClick={(i) => setModalState({ images: displayImages, index: i })}
        emptyStateTitle={t.readyToStyle}
        emptyStateSubtitle={isProcessing ? t.loadingSubtitle : t.resultPlaceholder}
        renderCardFooter={renderFooter}
        emptyStateIcon={modelIcon}
        onUpscale={onUpscale}
        guideData={t.stylistGuide}
        language={language}
    />
  );
};
