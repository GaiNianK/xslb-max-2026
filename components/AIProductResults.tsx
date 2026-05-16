
import React from 'react';
import { Language, AIProductHistoryItem } from '../types';
import { translations } from '../utils/translations';
import { ResultsGallery } from './ResultsGallery';

interface AIProductResultsProps {
  language: Language;
  isProcessing: boolean;
  generatedImages: string[];
  currentResult: AIProductHistoryItem | null;
  elapsedTime?: number;
  startTime?: number;
  imageCount: number;
  setModalState: (state: { images: string[], index: number }) => void;
  onUpscale?: (imageSrc: string, quality: 'hd' | 'uhd') => void;
}

export const AIProductResults: React.FC<AIProductResultsProps> = ({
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
      return (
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
                    {currentResult ? t.productTabs[currentResult.mode] : ""}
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
      );
  };

  const productIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-stone-300 dark:text-stone-600">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 3.75L18 1.5m0 0l2.25 2.25M18 1.5v4.5" className="opacity-50" />
    </svg>
  );

  return (
    <ResultsGallery 
        isLoading={isProcessing}
        results={displayImages}
        imageCount={imageCount}
        startTime={startTime}
        onImageClick={(i) => setModalState({ images: displayImages, index: i })}
        emptyStateTitle={t.aiProductTitle}
        emptyStateSubtitle={isProcessing ? t.loadingSubtitle : t.productResultPlaceholder}
        renderCardFooter={renderFooter}
        emptyStateIcon={productIcon}
        onUpscale={onUpscale}
        guideData={t.productGuide}
        language={language}
    />
  );
};
