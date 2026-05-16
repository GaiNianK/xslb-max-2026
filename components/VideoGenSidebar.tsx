
import React, { useState } from 'react';
import { Language, ImageQuality } from '../types';
import { translations } from '../utils/translations';
import { Divider } from './Divider';
import { optimizeVideoPrompt } from '../services/geminiService';
import { PromptCopilot } from './PromptCopilot';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { SidebarImageInput } from './SidebarImageInput';
import { usePricing } from '../contexts/PricingContext';
import { PromptTextArea } from './PromptTextArea';

interface VideoGenSidebarProps {
  language: Language;
  
  uploadedImages: string[];
  storyboardImage: string | null;
  onImageUpload: (file: File, index: number) => void;
  onRemoveImage: (index: number) => void;
  
  prompt: string;
  setPrompt: (s: string) => void;
  
  aspectRatio: '16:9' | '9:16';
  setAspectRatio: (r: '16:9' | '9:16') => void;
  
  quality: ImageQuality;
  setQuality: (q: ImageQuality) => void;
  
  isProcessing: boolean;
  onGenerate: () => void;
  onStop?: () => void;
  onOpenScriptModal: () => void;
  
  error: string | null;
}

export const VideoGenSidebar: React.FC<VideoGenSidebarProps> = ({
  language,
  uploadedImages,
  storyboardImage,
  onImageUpload,
  onRemoveImage,
  prompt,
  setPrompt,
  aspectRatio,
  setAspectRatio,
  quality,
  setQuality,
  isProcessing,
  onGenerate,
  onStop,
  onOpenScriptModal,
  error
}) => {
  const t = translations[language];
  const canGenerate = uploadedImages.length > 0 && prompt.trim().length > 0;
  const { getCost } = usePricing();
  
  const isScriptMode = !!storyboardImage;
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Video cost estimation (Standard vs HD)
  // Use generic 'video' type for getCost as this is Product Video (VideoGenView)
  const estimatedCost = getCost('video', quality); 

  const handleOptimizePrompt = async () => {
      if (!prompt.trim()) return;
      
      setIsOptimizing(true);
      try {
          const contextImages = uploadedImages.filter(img => img && img.length > 0);
          const optimized = await optimizeVideoPrompt(prompt, contextImages);
          setPrompt(optimized);
      } catch (e) {
          console.error("Optimization failed", e);
      } finally {
          setIsOptimizing(false);
      }
  };

  return (
    <div className="lg:col-span-2 h-full flex flex-col bg-white dark:bg-stone-900 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 bg-white dark:bg-stone-900">
          <div className="h-14 px-4 flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-stone-900 dark:text-stone-100 tracking-tight">{t.configuration}</h3>
              {canGenerate && (
                <span className="flex h-2 w-2 rounded-full bg-green-500"></span>
              )}
          </div>
          <div className="h-px bg-stone-200 dark:bg-stone-800 mx-4" />
      </div>

      {/* Body */}
      <div className="flex-grow overflow-y-auto p-4 space-y-6 custom-scrollbar">
          
          {/* Image Upload Section */}
          <div className="space-y-2">
            <div className="flex justify-between items-center mb-1">
                <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{t.labelProduct}</h4>
                </div>
            </div>

            {isScriptMode ? (
                <div className="space-y-2">
                    <div className="flex gap-2 h-40">
                        <div className="w-1/2 relative rounded-lg overflow-hidden border border-blue-500 dark:border-blue-600 shadow-sm">
                            <div className="absolute top-0 left-0 bg-blue-600 text-white text-[9px] px-2 py-0.5 font-bold rounded-br">PRODUCT</div>
                            <img src={uploadedImages[0]} alt="Product" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex flex-col justify-center text-stone-300 dark:text-stone-600">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
                            </svg>
                        </div>
                        <div className="w-1/2 relative rounded-lg overflow-hidden border border-purple-500 dark:border-purple-600 shadow-sm">
                            <div className="absolute top-0 left-0 bg-purple-600 text-white text-[9px] px-2 py-0.5 font-bold rounded-br">STORYBOARD</div>
                            <img src={storyboardImage!} alt="Storyboard" className="w-full h-full object-cover" />
                        </div>
                    </div>
                    <p className="text-[10px] text-stone-500 dark:text-stone-400 bg-stone-100 dark:bg-stone-800 p-2 rounded text-center">
                        Generating Product Video from Script...
                    </p>
                </div>
            ) : (
                <SidebarImageInput
                    label=""
                    image={(uploadedImages.length > 0 && uploadedImages[0]) ? uploadedImages[0] : null}
                    onUpload={(f) => onImageUpload(f, 0)}
                    onRemove={() => onRemoveImage(0)}
                    heightClass="h-48"
                    uploadLabel={t.uploadProduct}
                    warning={t.videoUploadWarning}
                />
            )}
          </div>

          <Divider />

          {/* Prompt Input */}
          <div className="space-y-1">
            <PromptTextArea
                label={t.videoPromptLabel}
                value={prompt}
                onChange={(val) => setPrompt(val)}
                placeholder={t.videoPromptPlaceholder}
                className="h-56"
            />
            {/* Optimized Prompt Button */}
            <button
                onClick={handleOptimizePrompt}
                disabled={isOptimizing || !prompt.trim()}
                className={`w-full py-2.5 mt-2 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all border ${
                    isOptimizing || !prompt.trim()
                    ? 'text-stone-400 bg-stone-100 dark:bg-stone-800 border-transparent cursor-not-allowed opacity-50'
                    : 'text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700 hover:bg-white dark:hover:bg-stone-700 hover:shadow-sm hover:text-blue-600 dark:hover:text-blue-400'
                }`}
            >
                {isOptimizing ? (
                    <>
                        <svg className="animate-spin h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Optimizing...
                    </>
                ) : (
                    <>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                            <path fillRule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l.813-2.846A.75.75 0 0119.5 3z" clipRule="evenodd" />
                        </svg>
                        {t.videoOptimizeBtn}
                    </>
                )}
            </button>
          </div>

          <PromptCopilot 
             language={language}
             currentPrompt={prompt}
             onUpdatePrompt={setPrompt}
             images={uploadedImages}
          />

          {/* Script Copilot Banner (Moved to Bottom) */}
          <div 
            onClick={onOpenScriptModal}
            className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-600 p-4 text-white cursor-pointer shadow-md group transition-all hover:scale-[1.02]"
          >
              <div className="relative z-10 flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm w-fit">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                      </svg>
                  </div>
                  <div>
                      <h4 className="font-bold text-sm">{t.videoScriptBtn}</h4>
                      <p className="text-[10px] text-white/80 opacity-90">{t.videoScriptDesc}</p>
                  </div>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 ml-auto opacity-70 group-hover:translate-x-1 transition-transform">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
              </div>
          </div>

      </div>

      <SidebarConfigFooter
        language={language}
        quality={quality}
        setQuality={setQuality}
        aspectRatio={aspectRatio}
        setAspectRatio={setAspectRatio}
        isProcessing={isProcessing}
        canGenerate={canGenerate}
        onGenerate={onGenerate}
        onStop={onStop}
        actionText={t.btnVideoGen}
        processingText={t.videoGenerating}
        error={error}
        qualityLabels={{ standard: t.videoQualityStandard, hd: t.videoQualityHD }}
        estimatedCost={estimatedCost}
        disableHDStyle={true}
        showUhd={false}
      />
    </div>
  );
};
