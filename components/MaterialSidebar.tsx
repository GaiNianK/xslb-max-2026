
import React from 'react';
import { Language, ImageQuality } from '../types';
import { translations } from '../utils/translations';
import { SidebarImageInput } from './SidebarImageInput';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { Divider } from './Divider';
import { usePricing } from '../contexts/PricingContext';

interface MaterialSidebarProps {
  language: Language;
  
  uploadedBase: string | null;
  onBaseUpload: (file: File) => void;
  onRemoveBase: () => void;
  onCropBase: () => void;
  onBaseZoom: () => void;
  
  // Editor props for base image
  onEditBase: (mode: 'draw' | 'mask') => void;
  maskImage: string | null;

  uploadedMaterial: string | null;
  onMaterialUpload: (file: File) => void;
  onRemoveMaterial: () => void;
  onCropMaterial: () => void;
  onMaterialZoom: () => void;

  scale: 'small' | 'medium' | 'large';
  setScale: (s: 'small' | 'medium' | 'large') => void;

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

export const MaterialSidebar: React.FC<MaterialSidebarProps> = ({
  language,
  uploadedBase,
  onBaseUpload,
  onRemoveBase,
  onCropBase,
  onBaseZoom,
  onEditBase,
  maskImage,
  uploadedMaterial,
  onMaterialUpload,
  onRemoveMaterial,
  onCropMaterial,
  onMaterialZoom,
  scale,
  setScale,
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
  const estimatedCost = getCost('image', quality, isVip) * imageCount;
  const canGenerate = !!uploadedBase && !!uploadedMaterial;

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
              label={t.material.baseLabel}
              image={uploadedBase}
              onUpload={onBaseUpload}
              onRemove={onRemoveBase}
              onCrop={onCropBase}
              onZoom={onBaseZoom}
              heightClass="h-48"
              uploadLabel={t.material.uploadBase}
              onEdit={onEditBase}
              editLabels={{ draw: t.editDraw, mask: t.editMask }}
              maskImage={maskImage}
              maskLabel={t.maskActive}
          />

          <Divider />

          {/* Material Image */}
          <SidebarImageInput
              label={t.material.materialLabel}
              image={uploadedMaterial}
              onUpload={onMaterialUpload}
              onRemove={onRemoveMaterial}
              onCrop={onCropMaterial}
              onZoom={onMaterialZoom}
              heightClass="h-32"
              uploadLabel={t.material.uploadMaterial}
          />

          <Divider label={t.configuration} />

          {/* Scale Config */}
          <div className="space-y-1">
              <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                  {t.material.scaleLabel}
              </label>
              <div className="flex bg-stone-100 dark:bg-stone-800 p-1 rounded-lg">
                  {['small', 'medium', 'large'].map((s) => (
                      <button
                          key={s}
                          onClick={() => setScale(s as any)}
                          className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${
                              scale === s 
                              ? 'bg-white dark:bg-stone-700 shadow text-stone-900 dark:text-white' 
                              : 'text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300'
                          }`}
                      >
                          {t.material.scales[s]}
                      </button>
                  ))}
              </div>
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
        actionText={t.material.btnGenerate}
        processingText={t.btnGenerating}
        error={error}
        estimatedCost={estimatedCost}
        isVip={isVip}
        setIsVip={setIsVip}
      />
    </div>
  );
};
