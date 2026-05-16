
import React, { useState } from 'react';
import { Language, ImageQuality } from '../types';
import { translations } from '../utils/translations';
import { SidebarImageInput } from './SidebarImageInput';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { Divider } from './Divider';
import { usePricing } from '../contexts/PricingContext';
import { PresetFaceModal } from './PresetFaceModal';

interface FaceSwapSidebarProps {
  language: Language;
  
  targetBodyImage: string | null;
  onBodyUpload: (file: File) => void;
  onRemoveBody: () => void;
  onCropBody: () => void;
  onBodyZoom: () => void;
  
  // Editor props for body image
  onEditBody: (mode: 'draw' | 'mask') => void;
  maskImage: string | null;

  sourceFaceImage: string | null;
  onFaceUpload: (file: File | string) => void;
  onRemoveFace: () => void;
  onCropFace: () => void;
  onFaceZoom: () => void;

  // Aspect Ratio
  aspectRatio: string;
  setAspectRatio: (ratio: string) => void;

  imageCount: number;
  setImageCount: (n: number) => void;
  quality: ImageQuality;
  setQuality: (q: ImageQuality) => void;
  
  isProcessing: boolean;
  onGenerate: () => void;
  onStop: () => void;
  error: string | null;
  
  // VIP
  isVip?: boolean;
  setIsVip?: (v: boolean) => void;
}

export const FaceSwapSidebar: React.FC<FaceSwapSidebarProps> = ({
  language,
  targetBodyImage,
  onBodyUpload,
  onRemoveBody,
  onCropBody,
  onBodyZoom,
  onEditBody,
  maskImage,
  sourceFaceImage,
  onFaceUpload,
  onRemoveFace,
  onCropFace,
  onFaceZoom,
  aspectRatio,
  setAspectRatio,
  imageCount,
  setImageCount,
  quality,
  setQuality,
  isProcessing,
  onGenerate,
  onStop,
  error,
  isVip,
  setIsVip
}) => {
  const t = translations[language];
  const { getCost, validateVipAccess } = usePricing();
  const estimatedCost = getCost('image', quality, isVip) * imageCount;
  const canGenerate = !!targetBodyImage && !!sourceFaceImage;
  
  const [isFaceLabOpen, setIsFaceLabOpen] = useState(false);

  // Aspect Ratio Options
  const aspectRatios = {
      'Auto': language === 'zh' ? '原图比例 (Auto)' : 'Original (Auto)',
      '1:1': '1:1',
      '3:4': '3:4',
      '4:3': '4:3',
      '9:16': '9:16',
      '16:9': '16:9'
  };

  const renderSelect = (
      label: string, 
      value: string, 
      onChange: (val: string) => void, 
      options: Record<string, string>
  ) => (
    <div className="space-y-1">
        <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
            {label}
        </label>
        <div className="relative">
          <select
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 text-sm rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-500 focus:border-stone-500 block p-2.5 appearance-none"
          >
              {Object.entries(options).map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
              ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-stone-500">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
          </div>
        </div>
    </div>
  );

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
          
          {/* Target Body Image */}
          <SidebarImageInput
              label={t.faceSwap.bodyLabel}
              image={targetBodyImage}
              onUpload={onBodyUpload}
              onRemove={onRemoveBody}
              onCrop={onCropBody}
              onZoom={onBodyZoom}
              heightClass="h-48"
              uploadLabel={t.faceSwap.uploadBody}
              // Editor Props
              onEdit={onEditBody}
              editLabels={{ draw: t.editDraw, mask: t.editMask }}
              maskImage={maskImage}
              maskLabel={t.maskActive}
          />

          <Divider />

          {/* Source Face Image */}
          <div className="space-y-3">
              <SidebarImageInput
                  label={t.faceSwap.faceLabel}
                  image={sourceFaceImage}
                  onUpload={onFaceUpload}
                  onRemove={onRemoveFace}
                  onCrop={onCropFace}
                  onZoom={onFaceZoom}
                  heightClass="h-32"
                  uploadLabel={t.faceSwap.uploadFace}
              />
              
              {/* Face Lab Button */}
              <button
                  onClick={async () => {
                      const allowed = await validateVipAccess(language, 'facelab');
                      if (allowed) {
                          setIsFaceLabOpen(true);
                      }
                  }}
                  className="w-full py-2.5 flex items-center justify-center gap-2 bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-900/20 dark:to-pink-900/20 border border-rose-100 dark:border-rose-800/50 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-300 hover:shadow-sm hover:border-rose-200 dark:hover:border-rose-700 transition-all group"
              >
                  <div className="p-1 bg-white dark:bg-rose-900/50 rounded-full group-hover:scale-110 transition-transform">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5"><path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" /></svg>
                  </div>
                  {t.faceSwap.openFaceLab}
              </button>
          </div>

          <Divider label={t.configuration} />
          
          {/* Aspect Ratio Selector */}
          <div className="space-y-4">
              {renderSelect(t.modelConfig?.aspectRatio || "Aspect Ratio", aspectRatio, setAspectRatio, aspectRatios)}
          </div>

          {/* Mask Hint */}
          <div className="bg-stone-50 dark:bg-stone-800/50 rounded-lg p-3 border border-stone-200 dark:border-stone-700 mt-4">
              <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-stone-600 dark:text-stone-300">
                      {maskImage ? (language === 'zh' ? '自定义遮罩模式' : 'Custom Mask Mode') : t.faceSwap.autoSegment}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${maskImage ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800' : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800'}`}>
                      Active
                  </span>
              </div>
              <p className="text-[10px] text-stone-400 leading-relaxed">
                  {maskImage 
                    ? (language === 'zh' ? "AI 将优先使用您绘制的遮罩区域进行换脸。" : "AI will prioritize your custom mask for face replacement.")
                    : (language === 'zh' ? "AI 将自动识别并替换面部区域，无需手动绘制遮罩。" : "AI automatically identifies and replaces the face region without manual masking.")
                  }
              </p>
          </div>
      </div>

      <SidebarConfigFooter
        language={language}
        quality={quality}
        setQuality={setQuality}
        imageCount={imageCount}
        setImageCount={setImageCount}
        isProcessing={isProcessing}
        canGenerate={canGenerate}
        onGenerate={onGenerate}
        onStop={onStop}
        actionText={t.btnFaceSwap}
        processingText={t.btnGenerating}
        error={error}
        estimatedCost={estimatedCost}
        isVip={isVip}
        setIsVip={setIsVip}
      />

      <PresetFaceModal 
        isOpen={isFaceLabOpen} 
        onClose={() => setIsFaceLabOpen(false)}
        onSelect={onFaceUpload}
        language={language}
      />
    </div>
  );
};
