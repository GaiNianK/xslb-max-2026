
import React from 'react';
import { Language, ImageEditHistoryItem } from '../types';
import { translations } from '../utils/translations';
import { ResultsGallery } from './ResultsGallery';

interface ImageEditResultsProps {
  language: Language;
  isProcessing: boolean;
  generatedImages: string[];
  currentResult: ImageEditHistoryItem | null;
  elapsedTime?: number;
  startTime?: number;
  imageCount: number;
  setModalState: (state: { images: string[], index: number }) => void;
  onUpscale?: (imageSrc: string, quality: 'hd' | 'uhd') => void;
}

export const ImageEditResults: React.FC<ImageEditResultsProps> = ({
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
                {t.imageEditTitle}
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

  const editIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-stone-300 dark:text-stone-600">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
  );

  return (
    <ResultsGallery 
        isLoading={isProcessing}
        results={displayImages}
        imageCount={imageCount}
        startTime={startTime}
        onImageClick={(i) => setModalState({ images: displayImages, index: i })}
        emptyStateTitle={t.imageEditTitle}
        emptyStateSubtitle={isProcessing ? t.loadingSubtitle : t.imageEditResultPlaceholder}
        renderCardFooter={renderFooter}
        emptyStateIcon={editIcon}
        onUpscale={onUpscale}
        guideData={t.guide} // Use the guide from imageEdit locale
        language={language}
    />
  );
};
