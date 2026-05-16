
import React, { useState } from 'react';
import { Language, VideoHistoryItem } from '../types';
import { translations } from '../utils/translations';
import { Spinner } from './Spinner';
import { FeatureGuide } from './FeatureGuide';
import { VideoModal } from './VideoModal';
import { Timer } from './Timer';

interface VideoGenResultsProps {
  language: Language;
  isProcessing: boolean;
  currentResult: VideoHistoryItem | null;
  elapsedTime?: number;
  startTime?: number;
}

export const VideoGenResults: React.FC<VideoGenResultsProps> = ({
  language,
  isProcessing,
  currentResult,
  startTime
}) => {
  const t = translations[language];
  const ratio = currentResult?.aspectRatio || '16:9';
  const [modalUrl, setModalUrl] = useState<string | null>(null);
  
  const cardMaxWidth = ratio === '16:9' ? 'max-w-3xl w-full' : 'max-w-[380px] w-full mx-auto';
  const videoAspectRatioClass = ratio === '16:9' ? 'aspect-video' : 'aspect-[9/16]';

  // Icon: Film Strip / Clapperboard
  const videoIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-stone-300 dark:text-stone-600">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-3.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-1.5A1.125 1.125 0 0118 18.375M20.625 4.5H3.375m17.25 0c.621 0 1.125.504 1.125 1.125M20.625 4.5h-1.5C18.504 4.5 18 5.004 18 5.625m3.75 0v1.5c0 .621-.504 1.125-1.125 1.125M3.375 4.5c-.621 0-1.125.504-1.125 1.125M3.375 4.5h1.5C5.496 4.5 6 5.004 6 5.625m-3.75 0v1.5c0 .621.504 1.125 1.125 1.125m0 0h1.5m-1.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m1.5-3.75C5.496 8.25 6 7.746 6 7.125v-1.5M4.875 8.25C5.496 8.25 6 8.754 6 9.375v1.5m0-5.25v5.25m0-5.25C6 5.004 6.504 4.5 7.125 4.5h9.75c.621 0 1.125.504 1.125 1.125m1.125 2.625h1.5m-1.5 0l-2.25-2.25m2.25 2.25c.621 0 1.125.504 1.125 1.125v1.5m0-2.625c0-.621-.504-1.125-1.125-1.125M18 7.125v5.25m0-5.25C18 7.746 18.504 8.25 19.125 8.25M18 12.375v1.5c0 .621-.504 1.125-1.125 1.125m1.125-2.625c-.621 0-1.125-.504-1.125-1.125" />
    </svg>
  );

  const handleDownload = async (url: string) => {
      try {
          const response = await fetch(url);
          if (!response.ok) throw new Error("Fetch failed");
          const blob = await response.blob();
          const blobUrl = window.URL.createObjectURL(blob);
          
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = `vogue-ai-video-${Date.now()}.mp4`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(blobUrl);
      } catch (e) {
          console.warn("Fetch download failed, falling back to direct link", e);
          const link = document.createElement('a');
          link.href = url;
          link.target = '_blank'; 
          link.download = `vogue-ai-video-${Date.now()}.mp4`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      }
  };

  if (isProcessing) {
      let percentage = 0;
      let statusText = t.videoGeneratingFrames;
      
      if (currentResult?.progress) {
          const text = currentResult.progress;
          const percentMatches = text.match(/(\d+(?:\.\d+)?)%/g);
          if (percentMatches && percentMatches.length > 0) {
              const lastMatch = percentMatches[percentMatches.length - 1];
              const p = parseFloat(lastMatch.replace('%', ''));
              if (!isNaN(p)) percentage = Math.min(100, Math.max(0, p));
          } 
          const lines = text.trim().split('\n');
          const lastLine = lines.reverse().find(l => l.trim().length > 0);
          if (lastLine && lastLine.length < 100) {
              statusText = `> ${lastLine}`;
          }
      }

      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 overflow-y-auto custom-scrollbar">
            <div className={`bg-stone-50 dark:bg-stone-800 p-6 rounded-2xl border border-stone-100 dark:border-stone-700 shadow-lg transition-all duration-300 ${cardMaxWidth}`}>
                 <div className={`relative bg-stone-200 dark:bg-stone-900 rounded-xl mb-6 overflow-hidden flex flex-col items-center justify-center w-full ${videoAspectRatioClass}`}>
                     <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/5 to-transparent animate-shimmer" />
                     <div className="z-10 flex flex-col items-center gap-3">
                        <div className="p-3 rounded-full bg-white/80 dark:bg-stone-800/80 backdrop-blur-md shadow-sm">
                            <Spinner />
                        </div>
                        <Timer startTime={startTime} className="font-mono text-sm font-bold text-stone-500 dark:text-stone-400 tracking-widest" />
                     </div>
                 </div>

                 <div className="space-y-2">
                    <div className="flex justify-between items-end px-1 gap-4">
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider shrink-0">
                            {language === 'zh' ? '生成进度' : 'Progress'}
                        </span>
                        <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400 truncate text-right flex-1">
                            {statusText}
                        </span>
                    </div>
                    
                    <div className="h-2 w-full bg-stone-200 dark:bg-stone-700 rounded-full overflow-hidden relative">
                        {percentage > 0 ? (
                            <div 
                                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300 ease-out rounded-full"
                                style={{ width: `${percentage}%` }}
                            >
                                <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]" />
                            </div>
                        ) : (
                            <div className="h-full bg-stone-300 dark:bg-stone-600 w-1/3 animate-shimmer-fast rounded-full opacity-50" />
                        )}
                    </div>
                 </div>
            </div>
        </div>
      );
  }

  if (currentResult && currentResult.videoUrl) {
      return (
        <div className="w-full h-full flex items-center justify-center p-6 overflow-y-auto custom-scrollbar">
             <div className={`bg-stone-50 dark:bg-stone-800 p-6 rounded-2xl border border-stone-100 dark:border-stone-700 shadow-lg transition-all duration-300 ${cardMaxWidth}`}>
                 <div 
                    className={`relative bg-stone-900 rounded-xl overflow-hidden shadow-inner border border-stone-800 w-full ${videoAspectRatioClass} cursor-pointer group`}
                    onClick={() => setModalUrl(currentResult.videoUrl || null)}
                 >
                     <video 
                        src={currentResult.videoUrl} 
                        autoPlay 
                        loop 
                        muted 
                        playsInline
                        className="w-full h-full object-contain"
                        onError={(e) => console.error("Video playback error", e)}
                     />
                     <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="p-3 bg-white/20 backdrop-blur-md rounded-full">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-white">
                                <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                            </svg>
                        </div>
                     </div>
                     <div className="absolute bottom-2 right-2 text-white/80 text-xs bg-black/50 px-2 py-1 rounded backdrop-blur-sm pointer-events-none">
                        点击放大播放
                     </div>
                 </div>
                 
                 <div className="mt-6 flex justify-between items-start gap-4">
                     <div className="min-w-0">
                         <h3 className="text-lg font-bold text-stone-900 dark:text-white truncate">
                             {currentResult.scriptData?.title || t.videoDefaultTitle}
                         </h3>
                         <p className="text-sm text-stone-500 dark:text-stone-400 mt-1 line-clamp-2 text-left">
                             {currentResult.prompt}
                         </p>
                     </div>
                     <button
                        onClick={() => handleDownload(currentResult.videoUrl!)}
                        className="px-4 py-2.5 bg-white dark:bg-stone-700 hover:bg-stone-100 dark:hover:bg-stone-600 text-stone-900 dark:text-white rounded-xl font-bold text-sm transition-colors shadow-sm border border-stone-200 dark:border-stone-600 flex items-center gap-2 shrink-0"
                     >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 3v13.5m0 0l-3.75-3.75M12 16.5l3.75-3.75" />
                        </svg>
                        {t.download}
                     </button>
                 </div>
             </div>
             
             {modalUrl && (
                <VideoModal videoUrl={modalUrl} onClose={() => setModalUrl(null)} />
             )}
        </div>
      );
  }

  // Use the FeatureGuide for empty state
  return (
      <div className="h-full overflow-y-auto custom-scrollbar">
          <div className="min-h-full flex flex-col justify-end pb-6">
              <FeatureGuide data={t.videoGuide} icon={videoIcon} />
          </div>
      </div>
  );
};
