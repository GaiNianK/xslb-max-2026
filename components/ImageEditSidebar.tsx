
import React, { useState } from 'react';
import { Language, ImageQuality } from '../types';
import { translations } from '../utils/translations';
import { SidebarImageInput } from './SidebarImageInput';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { Divider } from './Divider';
import { usePricing } from '../contexts/PricingContext';
import { GarmentSlot } from './GarmentSlot';
import { PromptTextArea } from './PromptTextArea';

interface ImageEditSidebarProps {
  language: Language;
  
  // Base Image with Mask
  uploadedBase: string | null;
  onBaseUpload: (file: File) => void;
  onRemoveBase: () => void;
  onCropBase: () => void;
  onBaseZoom: () => void;
  
  onEditBase: (mode: 'draw' | 'mask') => void;
  maskImage: string | null;

  // Reference Images
  referenceImages: string[];
  onRefUpload: (file: File, index: number) => void;
  onRemoveRef: (index: number) => void;
  onRefCrop: (src: string, index: number) => void;
  onRefZoom: (src: string, index: number) => void;

  prompt: string;
  setPrompt: (s: string) => void;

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

export const ImageEditSidebar: React.FC<ImageEditSidebarProps> = ({
  language,
  uploadedBase,
  onBaseUpload,
  onRemoveBase,
  onCropBase,
  onBaseZoom,
  onEditBase,
  maskImage,
  referenceImages,
  onRefUpload,
  onRemoveRef,
  onRefCrop,
  onRefZoom,
  prompt,
  setPrompt,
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
  const { getCost } = usePricing();
  
  // Extra reference images accordion state
  const [isExtraRefOpen, setIsExtraRefOpen] = useState(false);
  
  // Edit logic usually requires higher quality/cost
  const estimatedCost = getCost('image', quality, isVip) * imageCount;
  
  const canGenerate = !!uploadedBase && prompt.trim().length > 0;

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
          
          {/* Base Image */}
          <SidebarImageInput
              label={t.editLabel || "Base Image"}
              image={uploadedBase}
              onUpload={onBaseUpload}
              onRemove={onRemoveBase}
              onCrop={onCropBase}
              onZoom={onBaseZoom}
              heightClass="h-48"
              uploadLabel={t.uploadBase}
              onEdit={onEditBase}
              editLabels={{ draw: t.editDraw, mask: t.editMask }}
              maskImage={maskImage}
              maskLabel={t.maskActive}
          />
          {maskImage && (
              <p className="text-[10px] text-stone-400 bg-stone-50 dark:bg-stone-800 p-2 rounded-lg -mt-1">
                  {t.maskHint || "Mask Active: Only masked area will be edited."}
              </p>
          )}

          <Divider />

          {/* Reference Images */}
          <div className="space-y-2">
              <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                  {t.refImagesLabel || "Reference Images"}
              </label>
              <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((index) => (
                      <GarmentSlot
                          key={index}
                          index={index}
                          image={referenceImages[index]}
                          onUpload={onRefUpload}
                          onRemove={onRemoveRef}
                          onSelect={() => onRefZoom(referenceImages[index], index)}
                          onCrop={() => onRefCrop(referenceImages[index], index)}
                          label={`图${index + 1}`}
                          heightClass="h-20"
                      />
                  ))}
              </div>
          </div>

          {/* Extra Reference Images - Collapsible */}
          <div className="space-y-2">
              <button
                  onClick={() => setIsExtraRefOpen(!isExtraRefOpen)}
                  className="w-full flex justify-center items-center gap-2 text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider group focus:outline-none"
              >
                  <span>{language === 'zh' ? '上传更多参考素材' : 'Extra References'}</span>
                  <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                      className={`w-3 h-3 transition-transform duration-200 ${isExtraRefOpen ? 'rotate-180' : ''}`}
                  >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                  </svg>
              </button>
              {isExtraRefOpen && (
                  <div className="grid grid-cols-4 gap-2 animate-fade-in">
                      {[4, 5, 6, 7].map((index) => (
                          <GarmentSlot
                              key={index}
                              index={index}
                              image={referenceImages[index]}
                              onUpload={onRefUpload}
                              onRemove={onRemoveRef}
                              onSelect={() => onRefZoom(referenceImages[index], index)}
                              onCrop={() => onRefCrop(referenceImages[index], index)}
                              label={`图${index + 1}`}
                              heightClass="h-20"
                          />
                      ))}
                  </div>
              )}
          </div>

          <Divider />

          {/* Prompt */}
          <div className="space-y-2">
              <PromptTextArea
                  label={t.promptLabel || "Instructions"}
                  value={prompt}
                  onChange={(val) => setPrompt(val)}
                  placeholder={t.promptPlaceholder || "Describe changes..."}
                  className="h-40"
              />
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
        actionText={t.btnImageEdit || "Edit"}
        processingText={t.btnGenerating}
        error={error}
        estimatedCost={estimatedCost}
        isVip={isVip}
        setIsVip={setIsVip}
      />
    </div>
  );
};
