
import React, { useState } from 'react';
import { Language, PortraitVideoHistoryItem } from '../types';
import { translations } from '../utils/translations';
import { Spinner } from './Spinner';
import { getVideoLastFrame } from '../utils/canvasUtils';
import { FeatureGuide } from './FeatureGuide';
import { VideoModal } from './VideoModal';
import { Timer } from './Timer';

interface PortraitVideoResultsProps {
  language: Language;
  isProcessing: boolean;
  currentResult: PortraitVideoHistoryItem | null;
  elapsedTime?: number;
  startTime?: number;
  onExtendVideo?: (image: string, prevPrompt: string) => void;
}

export const PortraitVideoResults: React.FC<PortraitVideoResultsProps> = ({
  language,
  isProcessing,
  currentResult,
  startTime,
  onExtendVideo
}) => {
  const t = translations[language];
  const ratio = currentResult?.aspectRatio || '16:9';
  const [isExtending, setIsExtending] = useState(false);
  const [modalUrl, setModalUrl] = useState<string | null>(null);
  
  const cardMaxWidth = ratio === '16:9' ? 'max-w-3xl w-full' : 'max-w-[380px] w-full mx-auto';
  const videoAspectRatioClass = ratio === '16:9' ? 'aspect-video' : 'aspect-[9/16]';

  // Icon: Speaking Head / Portrait
  const portraitIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-12 h-12 text-stone-300 dark:text-stone-600">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" className="opacity-20" />
        <circle cx="18" cy="7" r="2" className="fill-stone-300 dark:fill-stone-600" />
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
          link.download = `vogue-ai-portrait-video-${Date.now()}.mp4`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(blobUrl);
      } catch (e) {
          console.warn("Fetch download failed, falling back to direct link", e);
          const link = document.createElement('a');
          link.href = url;
          link.target = '_blank';
          link.download = `vogue-ai-portrait-video-${Date.now()}.mp4`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      }
  };

  const handleExtendClick = async () => {
      if (!currentResult?.videoUrl || !onExtendVideo) return;
      setIsExtending(true);
      try {
          const lastFrame = await getVideoLastFrame(currentResult.videoUrl);
          onExtendVideo(lastFrame, currentResult.prompt);
      } catch (e) {
          console.error("Failed to extract frame", e);
          alert(language === 'zh' ? "无法截取最后一帧，可能是浏览器跨域限制。" : "Failed to extract last frame.");
      } finally {
          setIsExtending(false);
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
                                className="h-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-300 ease-out rounded-full"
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
                        crossOrigin="anonymous"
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
                 
                 <div className="mt-6 flex flex-col gap-4">
                     <div className="flex justify-between items-start gap-4">
                        <div className="min-w-0">
                            <h3 className="text-lg font-bold text-stone-900 dark:text-white truncate">
                                {currentResult.scriptData?.title || t.navPortraitVideo}
                            </h3>
                            <p className="text-sm text-stone-500 dark:text-stone-400 mt-1 line-clamp-2 text-left">
                                {currentResult.prompt}
                            </p>
                        </div>
                     </div>

                     <div className="flex gap-2 pt-2 border-t border-stone-200 dark:border-stone-700">
                        {/* Extend Button */}
                        <button 
                            onClick={handleExtendClick}
                            disabled={isExtending}
                            className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white rounded-xl font-bold text-sm transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {isExtending ? <Spinner /> : (
                                <>
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                        <path fillRule="evenodd" d="M2 10a8 8 0 1116 0 8 8 0 01-16 0zm6.39-2.9a.75.75 0 011.12-.098l2.96 2.533a.75.75 0 010 1.13l-2.96 2.533a.75.75 0 01-1.022-1.03l2.35-2.012H5a.75.75 0 010-1.5h5.838l-2.35-2.012a.75.75 0 01-.098-1.12z" clipRule="evenodd" />
                                    </svg>
                                    {language === 'zh' ? '以此续写 (+6s)' : 'Extend Video'}
                                </>
                            )}
                        </button>

                        {/* Download Button */}
                        <button
                            onClick={() => handleDownload(currentResult.videoUrl!)}
                            className="px-4 py-2.5 bg-white dark:bg-stone-700 hover:bg-stone-100 dark:hover:bg-stone-600 text-stone-900 dark:text-white rounded-xl font-bold text-sm transition-colors shadow-sm border border-stone-200 dark:border-stone-600 flex items-center gap-2 shrink-0"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 3v13.5m0 0l-3.75-3.75M12 16.5l3.75-3.75" />
                            </svg>
                        </button>
                     </div>
                 </div>
             </div>

             {modalUrl && (
                <VideoModal videoUrl={modalUrl} onClose={() => setModalUrl(null)} />
             )}
        </div>
      );
  }

  return (
      <div className="h-full overflow-y-auto custom-scrollbar">
          <div className="min-h-full flex flex-col justify-end pb-6">
              <FeatureGuide data={t.portraitGuide} icon={portraitIcon} />
          </div>
      </div>
  );
};
