
import React, { useState } from 'react';
import { Language, LightingType, ImageQuality } from '../types';
import { translations } from '../utils/translations';
import { Divider } from './Divider';
import { LIFESTYLE_PRESETS, ECOM_PRESETS, PresetBackground } from '../utils/presets';
import { BG_LIGHTING_OPTIONS } from '../utils/constants';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { SidebarImageInput } from './SidebarImageInput';
import { usePricing } from '../contexts/PricingContext';

interface BackgroundChangeSidebarProps {
  language: Language;
  uploadedPerson: string | null;
  onPersonUpload: (file: File) => void;
  onRemovePerson: () => void;
  onCropPerson: () => void;
  onPersonZoom: () => void;
  
  uploadedBackground: string | null;
  onBackgroundUpload: (file: File) => void;
  onRemoveBackground: () => void;
  onCropBackground: () => void;
  onBackgroundZoom: () => void;
  
  selectedPresetPrompt: string | null;
  onPresetSelect: (prompt: string) => void;
  
  selectedLighting: LightingType;
  setSelectedLighting: (l: LightingType) => void;
  
  imageCount: number;
  setImageCount: (n: number) => void;
  quality: ImageQuality;
  setQuality: (q: ImageQuality) => void;
  
  isProcessing: boolean;
  canGenerate: boolean;
  onGenerate: () => void;
  onStop?: () => void;
  error: string | null;
  
  personDragHandlers: any;
  bgDragHandlers: any;

  // VIP
  isVip?: boolean;
  setIsVip?: (v: boolean) => void;
}

export const BackgroundChangeSidebar: React.FC<BackgroundChangeSidebarProps> = (props) => {
  const { language, uploadedPerson, uploadedBackground, selectedPresetPrompt, selectedLighting, imageCount, quality, isProcessing, canGenerate, error, isVip, setIsVip } = props;
  const t = translations[language];
  const { getCost } = usePricing();
  
  // Internal State for Presets
  const [presetCategory, setPresetCategory] = useState<'lifestyle' | 'ecom'>('lifestyle');
  const [presetPage, setPresetPage] = useState(1);
  const PRESET_ITEMS_PER_PAGE = 12;

  const currentPresets = presetCategory === 'lifestyle' ? LIFESTYLE_PRESETS : ECOM_PRESETS;
  const paginatedPresets = currentPresets.slice((presetPage - 1) * PRESET_ITEMS_PER_PAGE, presetPage * PRESET_ITEMS_PER_PAGE);
  const isPresetsLocked = !!uploadedBackground;

  const estimatedCost = getCost('image', quality, isVip) * imageCount;

  const getPresetDisplayName = (preset: PresetBackground) => {
      const translatedName = t.bgPresetNames?.[preset.id];
      return translatedName || preset.name;
  };

  return (
    <div className="lg:col-span-2 h-full flex flex-col bg-white dark:bg-stone-900 overflow-hidden">
         <div className="shrink-0 bg-white dark:bg-stone-900">
            <div className="h-14 px-4 flex items-center justify-between">
                <h3 className="font-display font-bold text-xl text-stone-900 dark:text-stone-100 tracking-tight">{t.configuration}</h3>
                {canGenerate && (
                    <span className="flex h-2 w-2 rounded-full bg-green-500"></span>
                )}
            </div>
            <div className="h-px bg-stone-200 dark:bg-stone-800 mx-4" />
         </div>

         <div className="flex-grow overflow-y-auto p-4 space-y-6 custom-scrollbar">
             {/* 1. Upload Person */}
             <SidebarImageInput
                label={t.labelModel}
                image={uploadedPerson}
                onUpload={props.onPersonUpload}
                onRemove={props.onRemovePerson}
                onCrop={props.onCropPerson}
                onZoom={props.onPersonZoom}
                heightClass="h-48"
                uploadLabel={t.uploadPerson}
             />

             {/* 2. Background (Upload or Preset) */}
             <div className="space-y-4">
                 <Divider label={t.labelBackground} />
                 
                 {/* Upload Area */}
                 <SidebarImageInput
                    label="" // No extra label needed inside the section
                    image={uploadedBackground}
                    onUpload={props.onBackgroundUpload}
                    onRemove={props.onRemoveBackground}
                    onCrop={props.onCropBackground}
                    onZoom={props.onBackgroundZoom}
                    heightClass="h-32"
                    uploadLabel={t.uploadBackground}
                    uploadIcon={<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>}
                    statusBadge={uploadedBackground ? (
                        <div className="mb-2 flex items-center justify-between text-xs text-blue-600 dark:text-blue-400 font-medium bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded">
                             <span>Custom Background Active</span>
                        </div>
                    ) : null}
                 />

                 {/* Presets */}
                 <div className={`space-y-2 transition-opacity ${isPresetsLocked ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                     <div className="flex items-center justify-between">
                         <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{t.presetsLabel}</h4>
                     </div>
                     
                     {/* Tabs */}
                     <div className="flex p-1 bg-stone-100 dark:bg-stone-800 rounded-lg">
                         <button 
                            onClick={() => { setPresetCategory('lifestyle'); setPresetPage(1); }}
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded-md transition-all ${presetCategory === 'lifestyle' ? 'bg-stone-500 text-white dark:bg-stone-200 dark:text-stone-900 shadow' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900'}`}
                         >
                            {t.lifestyleTheme}
                         </button>
                         <button 
                            onClick={() => { setPresetCategory('ecom'); setPresetPage(1); }}
                            className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded-md transition-all ${presetCategory === 'ecom' ? 'bg-stone-500 text-white dark:bg-stone-200 dark:text-stone-900 shadow' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900'}`}
                         >
                            {t.ecomTheme}
                         </button>
                     </div>

                     {/* Grid */}
                     <div className="grid grid-cols-3 gap-2">
                         {paginatedPresets.map(preset => (
                             <button
                                key={preset.id}
                                onClick={() => props.onPresetSelect(preset.prompt)}
                                className={`py-2 px-1 rounded-md border transition-all text-[10px] font-medium truncate
                                    ${selectedPresetPrompt === preset.prompt 
                                        ? 'bg-stone-500 text-white border-stone-500 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md' 
                                        : 'bg-white text-stone-500 border-stone-200 dark:bg-stone-800/40 dark:text-stone-400 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200'
                                    }`}
                                title={getPresetDisplayName(preset)}
                             >
                                {getPresetDisplayName(preset)}
                             </button>
                         ))}
                     </div>

                     {/* Pagination */}
                     {currentPresets.length > PRESET_ITEMS_PER_PAGE && (
                        <div className="flex items-center justify-between px-1">
                            <button 
                                onClick={() => setPresetPage(p => Math.max(1, p - 1))}
                                disabled={presetPage === 1}
                                className="p-1 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full disabled:opacity-30 text-stone-500"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
                            </button>
                            <span className="text-[10px] font-mono text-stone-400 select-none">{presetPage} / {Math.ceil(currentPresets.length / PRESET_ITEMS_PER_PAGE)}</span>
                            <button 
                                onClick={() => setPresetPage(p => Math.min(Math.ceil(currentPresets.length / PRESET_ITEMS_PER_PAGE), p + 1))}
                                disabled={presetPage === Math.ceil(currentPresets.length / PRESET_ITEMS_PER_PAGE)}
                                className="p-1 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full disabled:opacity-30 text-stone-500"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                            </button>
                        </div>
                     )}
                 </div>
             </div>

             {/* 3. Lighting */}
             <div className="space-y-3">
                 <Divider label={t.lightingLabel} />
                 <div className="grid grid-cols-2 gap-2">
                    {BG_LIGHTING_OPTIONS.map((light) => (
                        <button
                            key={light}
                            onClick={() => props.setSelectedLighting(light)}
                            className={`py-2 px-3 text-[10px] font-medium rounded-md border transition-all
                                ${selectedLighting === light
                                ? 'bg-stone-500 text-white border-stone-500 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md'
                                : 'bg-white text-stone-500 border-stone-200 dark:bg-stone-800/40 dark:text-stone-400 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200'
                                }`}
                        >
                            {t.lighting[light]}
                        </button>
                    ))}
                </div>
             </div>

         </div>

         <SidebarConfigFooter
            language={language}
            quality={quality}
            setQuality={props.setQuality}
            imageCount={imageCount}
            setImageCount={props.setImageCount}
            isProcessing={isProcessing}
            canGenerate={canGenerate}
            onGenerate={props.onGenerate}
            onStop={props.onStop}
            actionText={t.btnBackground}
            processingText={t.btnGenerating}
            error={error}
            estimatedCost={estimatedCost}
            isVip={isVip}
            setIsVip={setIsVip}
         />
     </div>
  );
};
