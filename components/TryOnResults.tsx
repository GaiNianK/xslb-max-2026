
import React from 'react';
import { Language, TryOnHistoryItem } from '../types';
import { translations } from '../utils/translations';
import { ResultsGallery } from './ResultsGallery';

interface TryOnResultsProps {
    language: Language;
    isProcessing: boolean;
    currentResult: TryOnHistoryItem | null;
    elapsedTime?: number; 
    startTime?: number; 
    imageCount: number;
    setModalState: (state: { images: string[], index: number }) => void;
    onUpscale?: (imageSrc: string, quality: 'hd' | 'uhd') => void;
}

export const TryOnResults: React.FC<TryOnResultsProps> = ({
    language,
    isProcessing,
    currentResult,
    startTime,
    imageCount,
    setModalState,
    onUpscale
}) => {
    const t = translations[language];
    const results = currentResult?.resultImages || [];

    const renderFooter = (index: number) => {
        if (!currentResult) return null;
        
        let title = t.categories[currentResult.category || 'auto'];
        if (currentResult.targetViews && currentResult.targetViews[index]) {
            const viewKey = currentResult.targetViews[index];
            const capitalizedKey = viewKey.charAt(0).toUpperCase() + viewKey.slice(1);
            const viewLabel = t[`view${capitalizedKey}` as keyof typeof t];
            if (viewLabel) {
                title = `${viewLabel} - ${title}`;
            }
        }

        return (
            <>
                <div className="mt-2 relative flex items-center justify-center px-1 h-6">
                    {currentResult.duration && (
                        <div className="absolute left-0 flex items-center gap-1 text-[9px] text-stone-400 dark:text-stone-500 font-mono bg-stone-100 dark:bg-stone-800/50 px-1.5 py-0.5 rounded border border-stone-200 dark:border-stone-700/50">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3 opacity-70">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                            </svg>
                            <span>{Math.round(currentResult.duration / 1000)}s</span>
                        </div>
                    )}
                    <h3 className="text-sm font-serif font-bold text-stone-800 dark:text-stone-100 tracking-wide truncate max-w-[50%] text-center">
                        {title}
                    </h3>
                    <span className={`absolute right-0 text-[9px] font-bold px-1 rounded border whitespace-nowrap ${
                      currentResult.quality === 'uhd' 
                        ? 'text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800/50 bg-purple-50 dark:bg-purple-900/20'
                        : currentResult.quality === 'hd'
                            ? 'text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/20'
                            : 'text-stone-500 dark:text-stone-400 border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800'
                    }`}>
                      {currentResult.quality === 'uhd' ? t.qualityUHD : (currentResult.quality === 'hd' ? t.qualityHD : t.qualityStandard)}
                    </span>
                </div>
                {currentResult.lighting && (
                    <div className="text-center mt-1">
                        <span className="text-[9px] text-stone-400 dark:text-stone-500">
                            {t.tryOnLighting[currentResult.lighting]}
                        </span>
                    </div>
                )}
            </>
        );
    };

    const tryOnIcon = (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-stone-300 dark:text-stone-600">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0a2.25 2.25 0 103 0M3.75 6H7.5m3 12h6.075" />
        </svg>
    );

    return (
        <ResultsGallery 
            isLoading={isProcessing}
            results={results}
            imageCount={imageCount}
            startTime={startTime}
            onImageClick={(i) => setModalState({ images: results, index: i })}
            emptyStateTitle={t.tryOnTitle}
            emptyStateSubtitle={isProcessing ? t.loadingSubtitle : t.resultPlaceholder}
            renderCardFooter={renderFooter}
            emptyStateIcon={tryOnIcon}
            onUpscale={onUpscale}
            guideData={t.tryOnGuide}
            language={language}
        />
    );
}
