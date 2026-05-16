
import React, { useState, useEffect } from 'react';
import { Language, PoseType, ImageQuality } from '../types';
import { translations } from '../utils/translations';
import { Divider } from './Divider';
import { AI_POSES, FIXED_POSES_SELFIE, FIXED_POSES_DAILY, FIXED_POSES_ECOM } from '../utils/constants';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { SidebarImageInput } from './SidebarImageInput';
import { usePricing } from '../contexts/PricingContext';
import { initDB, savePose } from '../utils/db';
import { useToast } from '../contexts/ToastContext';
import { PoseCollectionModal } from './PoseCollectionModal';
import { PresetFaceModal } from './PresetFaceModal'; // Import Face Lab
import { PromptTextArea } from './PromptTextArea';

interface PoseChangeSidebarProps {
  language: Language;
  uploadedPerson: string | null;
  onPersonUpload: (file: File) => void;
  onRemovePerson: () => void;
  onCropPerson: () => void;
  onPersonZoom: () => void;
  
  // Reference Pose Props
  isPoseRefMode: boolean;
  setIsPoseRefMode: (v: boolean) => void;
  
  // Composition Ref Prop
  isCompositionRefMode: boolean;
  setIsCompositionRefMode: (v: boolean) => void;

  // Face Ref Prop (New)
  isFaceRefMode: boolean;
  setIsFaceRefMode: (v: boolean) => void;

  uploadedPoseRef: string | null;
  onPoseRefUpload: (file: File | string) => void;
  onRemovePoseRef: () => void;

  uploadedFaceRef: string | null; // New
  onFaceRefUpload: (file: File | string) => void; // New
  onRemoveFaceRef: () => void; // New

  selectedGenericPose: PoseType;
  onGenericPoseClick: (pose: PoseType) => void;
  
  selectedFixedPoses: PoseType[];
  onFixedPoseToggle: (pose: PoseType) => void;
  onResetFixedPoses: (e: React.MouseEvent) => void;
  
  customPrompt: string;
  setCustomPrompt: (s: string) => void;
  
  imageCount: number;
  setImageCount: (n: number) => void;
  quality: ImageQuality;
  setQuality: (q: ImageQuality) => void;
  
  isProcessing: boolean;
  canGenerate: boolean;
  onGenerate: () => void;
  onStop?: () => void;
  error: string | null;
  
  dragHandlers: any;

  // VIP
  isVip?: boolean;
  setIsVip?: (v: boolean) => void;
}

export const PoseChangeSidebar: React.FC<PoseChangeSidebarProps> = (props) => {
  const { language, uploadedPerson, uploadedPoseRef, uploadedFaceRef, isPoseRefMode, setIsPoseRefMode, isCompositionRefMode, setIsCompositionRefMode, isFaceRefMode, setIsFaceRefMode, selectedGenericPose, selectedFixedPoses, customPrompt, imageCount, quality, isProcessing, canGenerate, error, isVip, setIsVip } = props;
  const t = translations[language];
  const isCustomActive = customPrompt.trim().length > 0;
  const isFixedMode = selectedFixedPoses.length > 0;
  const { getCost, validateVipAccess } = usePricing();
  const { showToast } = useToast();

  // Accordion State
  const [openSection, setOpenSection] = useState<'daily' | 'ecom' | 'selfie' | null>(null);
  
  // Pagination State
  const [selfiePage, setSelfiePage] = useState(1);
  const [dailyPage, setDailyPage] = useState(1);
  const [ecomPage, setEcomPage] = useState(1);
  const ITEMS_PER_PAGE = 12;

  // Modal State
  const [isPoseCollectionOpen, setIsPoseCollectionOpen] = useState(false);
  const [isFaceLabOpen, setIsFaceLabOpen] = useState(false);

  const estimatedCost = getCost('image', quality, isVip) * imageCount;

  // Auto-upgrade quality when Ref Mode is active
  useEffect(() => {
      if ((isPoseRefMode || isFaceRefMode) && quality === 'standard') {
          props.setQuality('hd');
      }
  }, [isPoseRefMode, isFaceRefMode, quality, props.setQuality]);

  const renderPagination = (page: number, setPage: (p: number) => void, totalItems: number) => {
      const maxPage = Math.ceil(totalItems / ITEMS_PER_PAGE);
      if (maxPage <= 1) return null;
      return (
          <div className="flex items-center justify-between mt-2 px-1">
            <button 
                onClick={(e) => { e.stopPropagation(); setPage(Math.max(1, page - 1)); }}
                disabled={page === 1}
                className="p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 text-stone-500"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
            </button>
            <span className="text-[10px] font-mono text-stone-400 select-none">{page} / {maxPage}</span>
            <button 
                onClick={(e) => { e.stopPropagation(); setPage(Math.min(maxPage, page + 1)); }}
                disabled={page === maxPage}
                className="p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 text-stone-500"
            >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
            </button>
          </div>
      );
  };

  const renderPoseGrid = (poses: PoseType[], page: number) => {
      const start = (page - 1) * ITEMS_PER_PAGE;
      const items = poses.slice(start, start + ITEMS_PER_PAGE);
      
      return (
          <div className="grid grid-cols-3 gap-2">
              {items.map((pose) => {
                  const isSelected = selectedFixedPoses.includes(pose);
                  return (
                    <button
                        key={pose}
                        onClick={() => props.onFixedPoseToggle(pose)}
                        disabled={isPoseRefMode} // Disable if pose ref mode is on
                        className={`py-2 px-1 text-[10px] font-medium rounded-md border truncate transition-all duration-200 relative
                            ${isSelected
                            ? 'bg-stone-500 text-white border-stone-500 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md'
                            : 'bg-white text-stone-500 border-stone-200 dark:bg-stone-800/40 dark:text-stone-400 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200 disabled:opacity-40 disabled:cursor-not-allowed'
                            }`}
                        title={t.poses[pose]}
                    >
                        {t.poses[pose]}
                        {isSelected && (
                            <span className="absolute top-0 right-0 w-2 h-2 bg-green-500 rounded-full border border-white dark:border-stone-900 -mt-0.5 -mr-0.5"></span>
                        )}
                    </button>
                  );
              })}
          </div>
      );
  };

  const handlePromptChange = (val: string) => {
      props.setCustomPrompt(val);
      if(val) { 
          props.onResetFixedPoses({ stopPropagation: () => {} } as any);
      }
  };

  const handleSavePoseToDB = async () => {
      if (!uploadedPoseRef) return;
      try {
          await initDB();
          await savePose({
              id: crypto.randomUUID(),
              base64: uploadedPoseRef,
              timestamp: Date.now()
          });
          showToast(t.poseSaved || "Pose Saved!", "success");
      } catch (e) {
          console.error("Save pose failed", e);
          showToast("Failed to save", "error");
      }
  };

  const handlePoseRefUpload = (fileOrStr: File | string) => {
      // Clear fixed poses when uploading reference
      props.onResetFixedPoses({ stopPropagation: () => {} } as any);
      props.onPoseRefUpload(fileOrStr);
      // Auto enable ref mode
      if (!isPoseRefMode) setIsPoseRefMode(true);
  };

  // Logic to auto-clear fixed poses when enabling Pose Ref Mode
  useEffect(() => {
      if (isPoseRefMode) {
          props.onResetFixedPoses({ stopPropagation: () => {} } as any);
      } else {
          setIsCompositionRefMode(false);
      }
  }, [isPoseRefMode]);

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
            {/* 1. Upload */}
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

            <Divider label="Control Settings" />

            {/* 2. Pose Reference Toggle & Upload */}
            <div className="space-y-3">
                <div className="flex justify-between items-center">
                    <div className="flex flex-wrap items-center gap-4">
                        {/* Pose Ref Toggle */}
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{t.poseRefToggle}</span>
                            <button 
                                onClick={() => setIsPoseRefMode(!isPoseRefMode)}
                                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors focus:outline-none ${isPoseRefMode ? 'bg-indigo-600' : 'bg-stone-300 dark:bg-stone-600'}`}
                            >
                                <span className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-transform ${isPoseRefMode ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
                            </button>
                        </div>

                        {/* Composition Ref Toggle - Only visible when Pose Ref is ON */}
                        {isPoseRefMode && (
                             <div className="flex items-center gap-2 animate-fade-in">
                                <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{t.compositionRefToggle}</span>
                                <button
                                    onClick={() => setIsCompositionRefMode(!isCompositionRefMode)}
                                    className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors focus:outline-none ${isCompositionRefMode ? 'bg-purple-600' : 'bg-stone-300 dark:bg-stone-600'}`}
                                >
                                    <span className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-transform ${isCompositionRefMode ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Library Button */}
                    <div className="flex gap-2">
                        <button 
                            onClick={() => setIsPoseCollectionOpen(true)}
                            className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-medium bg-indigo-50 dark:bg-indigo-900/30 px-2 py-1 rounded-full transition-colors"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3"><path d="M1 10.5a1.5 1.5 0 001.5 1.5h15a1.5 1.5 0 001.5-1.5v-7A1.5 1.5 0 0017.5 2h-15A1.5 1.5 0 001 3.5v7zM14 5a1 1 0 112 0 1 1 0 01-2 0zM2 10a1 1 0 011-1h14a1 1 0 011 1v1a1 1 0 01-1 1H3a1 1 0 01-1-1v-1z" /></svg>
                            {t.myPoseCollection}
                        </button>
                    </div>
                </div>

                {isPoseRefMode && (
                    <div className="animate-fade-in space-y-2">
                        <SidebarImageInput
                            label=""
                            image={uploadedPoseRef}
                            onUpload={handlePoseRefUpload}
                            onRemove={props.onRemovePoseRef}
                            heightClass="h-32"
                            uploadLabel={t.uploadPoseRef}
                        />
                        {uploadedPoseRef && (
                            <button
                                onClick={handleSavePoseToDB}
                                className="w-full py-1.5 text-[10px] font-bold text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 rounded-lg flex items-center justify-center gap-1 transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3"><path fillRule="evenodd" d="M10 2a.75.75 0 01.75.75v12.59l1.95-2.1a.75.75 0 111.1 1.02l-3.25 3.5a.75.75 0 01-1.1 0l-3.25-3.5a.75.75 0 111.1-1.02l1.95 2.1V2.75A.75.75 0 0110 2z" clipRule="evenodd" /></svg>
                                {t.saveToCollection}
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* 3. Face Reference (Parallel to Pose Ref) */}
            <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{t.faceRefToggle}</span>
                        <button
                            onClick={() => setIsFaceRefMode(!isFaceRefMode)}
                            className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors focus:outline-none ${isFaceRefMode ? 'bg-rose-600' : 'bg-stone-300 dark:bg-stone-600'}`}
                        >
                            <span className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-transform ${isFaceRefMode ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
                        </button>
                    </div>
                </div>

                {isFaceRefMode && (
                    <div className="animate-fade-in space-y-2">
                        <SidebarImageInput
                            label=""
                            image={uploadedFaceRef}
                            onUpload={props.onFaceRefUpload}
                            onRemove={props.onRemoveFaceRef}
                            heightClass="h-32"
                            uploadLabel={t.uploadFace}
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
                            {language === 'zh' ? 'AI 捏脸系统（脸型仓库）' : 'Face Lab (Presets)'}
                        </button>
                    </div>
                )}
            </div>
            
            <div className={`transition-opacity duration-300 ${isPoseRefMode ? 'opacity-50 pointer-events-none grayscale' : 'opacity-100'}`}>
                {/* 4. Generic Poses */}
                <div className="space-y-3 mt-4">
                    <Divider label={t.poseLabel} />
                    <div className="grid grid-cols-2 gap-2">
                        {AI_POSES.map((pose) => (
                            <button
                                key={pose}
                                onClick={() => props.onGenericPoseClick(pose)}
                                disabled={isFixedMode || isCustomActive || isPoseRefMode}
                                className={`py-2 px-3 text-[10px] font-medium rounded-md border transition-all
                                    ${selectedGenericPose === pose && !isFixedMode && !isCustomActive
                                    ? 'bg-stone-500 text-white border-stone-500 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md'
                                    : 'bg-white text-stone-500 border-stone-200 dark:bg-stone-800/40 dark:text-stone-400 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200 disabled:opacity-40 disabled:cursor-not-allowed'
                                    }`}
                            >
                                {t.poses[pose]}
                            </button>
                        ))}
                    </div>
                </div>
                
                {/* 5. Fixed Poses Accordion */}
                <div className="space-y-2 mt-4">
                    <div className="flex items-center justify-between">
                        <Divider label={t.fixedPosesSection} className="flex-1" />
                        {selectedFixedPoses.length > 0 && (
                            <button onClick={props.onResetFixedPoses} className="ml-2 text-[9px] text-red-500 hover:underline">
                                Reset ({selectedFixedPoses.length})
                            </button>
                        )}
                    </div>
                    
                    {/* Accordions... (Selfie, Daily, Ecom) */}
                    <div className="border border-stone-200 dark:border-stone-700 rounded-lg overflow-hidden bg-stone-50/50 dark:bg-stone-800/30">
                        <button 
                            className="w-full px-3 py-2 text-left text-xs font-bold flex justify-between items-center hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                            onClick={() => setOpenSection(openSection === 'selfie' ? null : 'selfie')}
                        >
                            {t.selfiePosesTitle}
                            <svg className={`w-3 h-3 transform transition-transform ${openSection === 'selfie' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                        </button>
                        {openSection === 'selfie' && (
                            <div className="p-2 border-t border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900">
                                {renderPoseGrid(FIXED_POSES_SELFIE, selfiePage)}
                                {renderPagination(selfiePage, setSelfiePage, FIXED_POSES_SELFIE.length)}
                            </div>
                        )}
                    </div>

                    <div className="border border-stone-200 dark:border-stone-700 rounded-lg overflow-hidden bg-stone-50/50 dark:bg-stone-800/30">
                        <button 
                            className="w-full px-3 py-2 text-left text-xs font-bold flex justify-between items-center hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                            onClick={() => setOpenSection(openSection === 'daily' ? null : 'daily')}
                        >
                            {t.dailyPosesTitle}
                            <svg className={`w-3 h-3 transform transition-transform ${openSection === 'daily' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                        </button>
                        {openSection === 'daily' && (
                            <div className="p-2 border-t border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900">
                                {renderPoseGrid(FIXED_POSES_DAILY, dailyPage)}
                                {renderPagination(dailyPage, setDailyPage, FIXED_POSES_DAILY.length)}
                            </div>
                        )}
                    </div>

                    <div className="border border-stone-200 dark:border-stone-700 rounded-lg overflow-hidden bg-stone-50/50 dark:bg-stone-800/30">
                        <button 
                            className="w-full px-3 py-2 text-left text-xs font-bold flex justify-between items-center hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                            onClick={() => setOpenSection(openSection === 'ecom' ? null : 'ecom')}
                        >
                            {t.ecomPosesTitle}
                            <svg className={`w-3 h-3 transform transition-transform ${openSection === 'ecom' ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                        </button>
                        {openSection === 'ecom' && (
                            <div className="p-2 border-t border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900">
                                {renderPoseGrid(FIXED_POSES_ECOM, ecomPage)}
                                {renderPagination(ecomPage, setEcomPage, FIXED_POSES_ECOM.length)}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 6. Custom Prompt */}
            <div className="space-y-2">
                <PromptTextArea
                    label={t.customPoseLabel}
                    value={customPrompt}
                    onChange={handlePromptChange}
                    placeholder={t.customPosePlaceholder}
                    className="h-20"
                />

                {isPoseRefMode && (
                    <p className="text-[10px] text-stone-400 italic text-right">{t.presetsLocked}</p>
                )}
            </div>
         </div>

         <SidebarConfigFooter
            language={language}
            quality={quality}
            setQuality={props.setQuality}
            allowedQualities={(isPoseRefMode || isFaceRefMode) ? ['hd', 'uhd'] : ['standard', 'hd', 'uhd']}
            imageCount={imageCount}
            setImageCount={props.setImageCount}
            isProcessing={isProcessing}
            canGenerate={canGenerate}
            onGenerate={props.onGenerate}
            onStop={props.onStop}
            actionText={t.btnPoseChange}
            processingText={t.btnGenerating}
            error={error}
            isFixedMode={isFixedMode}
            estimatedCost={estimatedCost}
            isVip={isVip}
            setIsVip={setIsVip}
         />

         {/* Collection Modal */}
         <PoseCollectionModal 
            isOpen={isPoseCollectionOpen}
            onClose={() => setIsPoseCollectionOpen(false)}
            onSelect={handlePoseRefUpload}
            language={language}
         />

         {/* Face Lab Modal */}
         <PresetFaceModal 
            isOpen={isFaceLabOpen}
            onClose={() => setIsFaceLabOpen(false)}
            onSelect={props.onFaceRefUpload}
            language={language}
         />
     </div>
  );
};
