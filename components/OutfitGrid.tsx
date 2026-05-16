
import React, { useState } from 'react';
import { Outfit, Language } from '../types';
import { Spinner } from './Spinner';
import { translations } from '../utils/translations';
import { ImageModal } from './ImageModal';

interface OutfitGridProps {
  outfits: Outfit[];
  isLoading: boolean;
  language: Language;
  originalImage?: string | null;
}

const OutfitCard: React.FC<{ outfit: Outfit; language: Language; onClick: () => void }> = ({ outfit, language, onClick }) => {
  const displayName = translations[language].styles[outfit.style];

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
        const response = await fetch(outfit.imageUrl);
        const blob = await response.blob();
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = `vogue-ai-${outfit.style.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
        console.warn("Download failed via fetch, using fallback", err);
        const link = document.createElement('a');
        link.href = outfit.imageUrl;
        link.download = `vogue-ai-${outfit.style.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
  };

  return (
    <div 
      className="group bg-stone-50 dark:bg-stone-800 p-3 pb-4 shadow-lg rounded-xl border border-stone-100 dark:border-stone-700 transition-all duration-500 ease-out hover:-translate-y-1 cursor-zoom-in"
      onClick={onClick}
    >
      <div className="overflow-hidden bg-white dark:bg-stone-900 mb-3 relative aspect-[3/4] rounded-lg">
        <img 
          src={outfit.imageUrl} 
          alt={`${displayName} outfit`} 
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-500" />
        
        {/* Actions Overlay */}
        <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-4 group-hover:translate-y-0 flex gap-2">
          <button
            onClick={handleDownload}
            className="bg-white/90 dark:bg-stone-800/90 backdrop-blur-sm text-stone-800 dark:text-stone-200 p-2 rounded-full shadow-lg hover:bg-white dark:hover:bg-stone-700 transition-colors"
            title="Download"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 3v13.5m0 0l-3.75-3.75M12 16.5l3.75-3.75" />
            </svg>
          </button>
          <div className="bg-white/90 dark:bg-stone-800/90 backdrop-blur-sm text-stone-800 dark:text-stone-200 p-2 rounded-full shadow-lg">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM10.5 7.5v6m3-3h-6" />
            </svg>
          </div>
        </div>
      </div>
      <div className="text-center">
        <h3 className="text-lg font-serif font-bold text-stone-800 dark:text-stone-100 mb-1">{displayName}</h3>
        <div className="h-0.5 w-6 bg-stone-200 dark:bg-stone-600 mx-auto group-hover:w-12 transition-all duration-500 ease-out" />
      </div>
    </div>
  );
};

const LoadingSkeleton: React.FC<{ title: string; delay: number }> = ({ title, delay }) => (
  <div 
    className="bg-stone-50 dark:bg-stone-800 p-3 pb-4 border border-stone-100 dark:border-stone-700 rounded-xl animate-pulse shadow-sm"
    style={{ animationDelay: `${delay}ms` }}
  >
    <div className="w-full aspect-[3/4] bg-white dark:bg-stone-900 mb-3 flex items-center justify-center relative overflow-hidden rounded-lg">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 dark:via-white/10 to-transparent animate-shimmer" />
      <Spinner />
    </div>
    <div className="text-center space-y-2">
      <div className="h-5 w-24 bg-white dark:bg-stone-900 mx-auto rounded" />
      <div className="h-0.5 w-6 bg-white dark:bg-stone-900 mx-auto" />
    </div>
  </div>
);

export const OutfitGrid: React.FC<OutfitGridProps> = ({ outfits, isLoading, language, originalImage }) => {
  const t = translations[language];
  const [selectedOutfitIndex, setSelectedOutfitIndex] = useState<number | null>(null);

  if (isLoading) {
    return (
      <div className="w-full max-w-5xl mx-auto p-8 z-10 animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <LoadingSkeleton title="Casual" delay={0} />
          <LoadingSkeleton title="Business" delay={150} />
          <LoadingSkeleton title="Night Out" delay={300} />
        </div>
      </div>
    );
  }

  if (outfits.length === 0) {
    return null;
  }

  return (
    <div className="w-full max-w-5xl mx-auto p-8 z-10 animate-fade-in-up">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {outfits.map((outfit, index) => (
          <OutfitCard 
            key={outfit.style} 
            outfit={outfit} 
            language={language} 
            onClick={() => setSelectedOutfitIndex(index)}
          />
        ))}
      </div>

      {selectedOutfitIndex !== null && (
        <ImageModal 
          images={outfits.map(o => o.imageUrl)}
          initialIndex={selectedOutfitIndex}
          altText={translations[language].styles[outfits[selectedOutfitIndex].style]}
          originalImage={originalImage}
          onClose={() => setSelectedOutfitIndex(null)}
        />
      )}
    </div>
  );
};
