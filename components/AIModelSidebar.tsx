
import React, { useEffect, useState } from 'react';
import { AIModelParams, ImageQuality, Language, TryOnViewpoint } from '../types';
import { translations } from '../utils/translations';
import { Divider } from './Divider';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { SidebarImageInput } from './SidebarImageInput';
import { usePricing } from '../contexts/PricingContext';
import { PresetFaceModal } from './PresetFaceModal';
import { PromptTextArea } from './PromptTextArea';
import { GarmentSlot } from './GarmentSlot'; // Import GarmentSlot

interface AIModelSidebarProps {
  language: Language;
  
  params: AIModelParams;
  updateParam: (key: keyof AIModelParams, value: string) => void;
  
  // Single Garment Props
  uploadedGarment: string | null;
  onGarmentUpload: (file: File) => void;
  onRemoveGarment: () => void;
  onCropGarment: () => void;
  onEditGarment: (mode: 'draw' | 'mask') => void;
  
  // Multi Garment Props (New)
  uploadedGarments?: string[];
  onGarmentUploadMulti?: (file: File, index: number) => void;
  onRemoveGarmentMulti?: (index: number) => void;
  onCropGarmentMulti?: (src: string, index: number) => void;
  onGarmentZoomMulti?: (src: string, index: number) => void;
  isMultiViewMode?: boolean;
  setIsMultiViewMode?: (v: boolean) => void;

  // New Output Views
  selectedViews?: TryOnViewpoint[];
  toggleView?: (view: TryOnViewpoint) => void;

  // Face Reference Props
  isFaceRefMode: boolean;
  setIsFaceRefMode: (v: boolean) => void;
  uploadedFace: string | null;
  onFaceUpload: (file: File | string) => void;
  onRemoveFace: () => void;

  // Pose Reference Props
  uploadedPose: string | null;
  onPoseUpload: (file: File) => void;
  onRemovePose: () => void;

  // Mannequin Mode
  isMannequinMode: boolean;
  setIsMannequinMode: (v: boolean) => void;

  dragHandlers: any;
  isDragging: boolean;
  setModalState: (state: { images: string[], index: number }) => void;
  imageCount: number;
  setImageCount: (count: number) => void;
  quality: ImageQuality;
  setQuality: (q: ImageQuality) => void;
  isProcessing: boolean;
  onGenerate: () => void;
  onStop?: () => void;
  error: string | null;

  // VIP
  isVip?: boolean;
  setIsVip?: (v: boolean) => void;
}

export const AIModelSidebar: React.FC<AIModelSidebarProps> = ({
  language,
  params,
  updateParam,
  uploadedGarment,
  onGarmentUpload,
  onRemoveGarment,
  onCropGarment,
  onEditGarment,
  uploadedGarments = [],
  onGarmentUploadMulti,
  onRemoveGarmentMulti,
  onCropGarmentMulti,
  onGarmentZoomMulti,
  isMultiViewMode,
  setIsMultiViewMode,
  selectedViews = [],
  toggleView,
  isFaceRefMode,
  setIsFaceRefMode,
  uploadedFace,
  onFaceUpload,
  onRemoveFace,
  uploadedPose,
  onPoseUpload,
  onRemovePose,
  isMannequinMode,
  setIsMannequinMode,
  dragHandlers,
  isDragging,
  setModalState,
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
  
  // Cost calculation
  // If specific views are selected, count is views length, otherwise slider count
  const actualCount = (isMultiViewMode && selectedViews.length > 0) ? selectedViews.length : imageCount;
  const estimatedCost = getCost('image', quality, isVip) * actualCount;

  const [isPoseRefMode, setIsPoseRefMode] = useState(!!uploadedPose);
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);

  useEffect(() => {
      if (uploadedPose) setIsPoseRefMode(true);
  }, [uploadedPose]);

  const handlePoseToggle = () => {
      if (isPoseRefMode) {
          setIsPoseRefMode(false);
          onRemovePose();
      } else {
          setIsPoseRefMode(true);
      }
  };

  const isPoseLocked = !!uploadedPose;

  // useEffect(() => {
  //     // Auto upgrade quality if ref mode or multi-view active
  //     if ((isFaceRefMode || isMultiViewMode) && quality === 'standard') {
  //         setQuality('hd');
  //     }
  // }, [quality, setQuality, isFaceRefMode, isMultiViewMode]);

  const getSlotLabel = (index: number) => {
      switch(index) {
          case 0: return t.slotFront;
          case 1: return t.slotBack;
          case 2: return t.slotDetail;
          case 3: return t.slotTexture;
          default: return "";
      }
  };

  // Expanded views list with new turning angles
  const views: TryOnViewpoint[] = [
      'front', 'side', 'back', 'detail',
      'threeQuarter', 'backSide', 'turning', 'walking',
      'upperBody', 'lowerBody', 'portrait'
  ];
  
  const getViewLabel = (v: TryOnViewpoint) => {
      switch(v) {
          case 'front': return t.viewFront;
          case 'side': return t.viewSide;
          case 'back': return t.viewBack;
          case 'detail': return t.viewDetail;
          case 'threeQuarter': return t.viewThreeQuarter;
          case 'backSide': return t.viewBackSide;
          case 'turning': return t.viewTurning;
          case 'portrait': return t.viewPortrait;
          case 'upperBody': return t.viewUpperBody;
          case 'lowerBody': return t.viewLowerBody;
          case 'walking': return t.viewWalking;
          default: return v;
      }
  };
  
  const handleToggleView = (view: TryOnViewpoint) => {
      if (toggleView) {
          // Check limit before toggling ON
          if (!selectedViews.includes(view) && selectedViews.length >= 4) {
              return; // Max 4 views
          }
          toggleView(view);
      }
  };

  const renderSelect = (key: keyof AIModelParams, options: Record<string, string>, disabled: boolean = false) => (
    <div className={`space-y-1 ${disabled ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}>
        <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
            {t.modelConfig[key as keyof typeof t.modelConfig]}
        </label>
        <div className="relative">
          <select
              value={params[key]}
              onChange={(e) => updateParam(key, e.target.value)}
              disabled={disabled}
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

  const canGenerate = isMultiViewMode 
      ? uploadedGarments.some(g => g && g.length > 0) 
      : !!uploadedGarment;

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
          
          {/* Garment Upload Section */}
          <div className="space-y-2">
              <div className="flex justify-between items-center mb-1">
                  <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{t.labelGarment}</h4>
                  </div>
                  
                  <div className="flex items-center gap-3">
                      {/* 3D Structure Toggle */}
                      <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-medium transition-colors ${isMultiViewMode ? 'text-stone-800 dark:text-stone-200' : 'text-stone-400 dark:text-stone-600'}`}>
                              {t.multiViewToggle}
                          </span>
                          <button 
                              onClick={() => setIsMultiViewMode && setIsMultiViewMode(!isMultiViewMode)}
                              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors focus:outline-none ${isMultiViewMode ? 'bg-indigo-600' : 'bg-stone-300 dark:bg-stone-600'}`}
                          >
                              <span className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white dark:bg-stone-900 transition-transform ${isMultiViewMode ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
                          </button>
                      </div>

                      {/* Mannequin Mode Toggle */}
                      <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-medium transition-colors ${isMannequinMode ? 'text-stone-800 dark:text-stone-200' : 'text-stone-400 dark:text-stone-600'}`}>
                              {t.mannequinMode || "Mannequin Mode"}
                          </span>
                          <button 
                              onClick={() => setIsMannequinMode(!isMannequinMode)}
                              className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors focus:outline-none ${isMannequinMode ? 'bg-stone-700 dark:bg-stone-50' : 'bg-stone-300 dark:bg-stone-600'}`}
                          >
                              <span className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white dark:bg-stone-900 transition-transform ${isMannequinMode ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
                          </button>
                      </div>
                  </div>
              </div>

              {!isMultiViewMode ? (
                  <SidebarImageInput
                      label="" 
                      image={uploadedGarment}
                      onUpload={onGarmentUpload}
                      onRemove={onRemoveGarment}
                      onCrop={onCropGarment}
                      onZoom={() => uploadedGarment && setModalState({ images: [uploadedGarment], index: 0 })}
                      heightClass="h-64"
                      uploadLabel={t.uploadGarment}
                      onEdit={onEditGarment}
                      editLabels={{ draw: t.editDraw, mask: t.editMask }}
                      statusBadge={isMannequinMode ? (
                          <div className="mb-2 flex items-center justify-between text-xs text-amber-600 dark:text-amber-400 font-medium bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded">
                              <span>{t.mannequinActive || "Mannequin -> Model Active"}</span>
                          </div>
                      ) : null}
                  />
              ) : (
                  // Multi-View Grid
                  <div className="grid grid-cols-2 gap-2 animate-fade-in">
                      {[0, 1, 2, 3].map((index) => (
                          <GarmentSlot
                              key={index}
                              index={index}
                              image={uploadedGarments[index]}
                              onUpload={(f) => onGarmentUploadMulti && onGarmentUploadMulti(f, index)}
                              onRemove={() => onRemoveGarmentMulti && onRemoveGarmentMulti(index)}
                              onSelect={() => onGarmentZoomMulti && onGarmentZoomMulti(uploadedGarments[index], index)}
                              onCrop={() => onCropGarmentMulti && onCropGarmentMulti(uploadedGarments[index], index)}
                              label={getSlotLabel(index)}
                              heightClass="h-32"
                          />
                      ))}
                  </div>
              )}
          </div>

          {/* Output Views Selection - Only show when MultiView is enabled */}
          {isMultiViewMode && toggleView && (
              <div className="space-y-4 animate-fade-in">
                  <Divider label={t.outputViewsLabel} />
                  <div className="grid grid-cols-3 gap-2">
                      {views.map((view) => {
                          const isSelected = selectedViews.includes(view);
                          const isDisabled = !isSelected && selectedViews.length >= 4;
                          
                          return (
                            <button
                                key={view}
                                onClick={() => handleToggleView(view)}
                                disabled={isDisabled}
                                className={`py-2 px-1 text-[10px] font-bold rounded-md border transition-all relative
                                    ${isSelected
                                        ? 'bg-stone-700 text-white border-stone-700 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md'
                                        : isDisabled 
                                            ? 'bg-stone-100 text-stone-300 border-stone-100 dark:bg-stone-800 dark:text-stone-600 dark:border-stone-800 cursor-not-allowed'
                                            : 'bg-white text-stone-500 border-stone-200 dark:bg-stone-800/40 dark:text-stone-400 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
                                    }`}
                            >
                                {getViewLabel(view)}
                                {isSelected && (
                                    <span className="absolute top-0 right-0 w-2 h-2 bg-green-500 rounded-full border border-white dark:border-stone-900 -mt-0.5 -mr-0.5"></span>
                                )}
                            </button>
                        );
                      })}
                  </div>
              </div>
          )}

          <Divider label={t.referenceImages || "References"} />

          {/* References Grid */}
          <div className="grid grid-cols-2 gap-4 animate-fade-in">
              
              {/* Face Reference */}
              <div className="space-y-2">
                  <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{t.faceRefToggle}</span>
                          <button 
                              onClick={() => setIsFaceRefMode(!isFaceRefMode)}
                              className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors focus:outline-none ${isFaceRefMode ? 'bg-blue-600' : 'bg-stone-300 dark:bg-stone-600'}`}
                          >
                              <span className={`inline-block h-2 w-2 transform rounded-full bg-white transition-transform ${isFaceRefMode ? 'translate-x-3' : 'translate-x-0.5'}`} />
                          </button>
                      </div>
                  </div>
                  
                  {isFaceRefMode ? (
                      <SidebarImageInput
                          label=""
                          image={uploadedFace}
                          onUpload={onFaceUpload}
                          onRemove={onRemoveFace}
                          onZoom={() => uploadedFace && setModalState({ images: [uploadedFace], index: 0 })}
                          heightClass="h-32"
                          uploadLabel={t.uploadFace}
                      />
                  ) : (
                      <div className="h-32 rounded-xl border-[1.5px] border-dashed border-stone-200 dark:border-stone-700 flex items-center justify-center bg-stone-50 dark:bg-stone-900">
                          <span className="text-[10px] text-stone-400">Disabled</span>
                      </div>
                  )}
              </div>

              {/* Pose Reference */}
              <div className="space-y-2">
                  <div className="flex justify-start items-center gap-2 mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{t.poseRefToggle || "Pose Reference"}</span>
                        <button 
                            onClick={handlePoseToggle}
                            className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors focus:outline-none ${isPoseRefMode ? 'bg-blue-600' : 'bg-stone-300 dark:bg-stone-600'}`}
                        >
                            <span className={`inline-block h-2 w-2 transform rounded-full bg-white transition-transform ${isPoseRefMode ? 'translate-x-3' : 'translate-x-0.5'}`} />
                        </button>
                  </div>
                  
                  {isPoseRefMode ? (
                      <SidebarImageInput
                          label=""
                          image={uploadedPose}
                          onUpload={onPoseUpload}
                          onRemove={onRemovePose}
                          onZoom={() => uploadedPose && setModalState({ images: [uploadedPose], index: 0 })}
                          heightClass="h-32"
                          uploadLabel={t.uploadPose || "Upload Pose"}
                          statusBadge={uploadedPose ? (
                              <div className="absolute top-2 left-2 bg-green-500/90 text-white text-[9px] px-1.5 py-0.5 rounded shadow-sm z-20 font-bold">
                                  ACTIVE
                              </div>
                          ) : null}
                      />
                  ) : (
                      <div className="h-32 rounded-xl border-[1.5px] border-dashed border-stone-200 dark:border-stone-700 flex items-center justify-center bg-stone-50 dark:bg-stone-900 relative">
                          <span className="text-[10px] text-stone-400">Disabled</span>
                      </div>
                  )}
              </div>
          </div>

          {/* Prominent Fixed Preset Button - Full Width below grid */}
          <div className="animate-fade-in">
              <button
                  onClick={async () => {
                      const allowed = await validateVipAccess(language, 'facelab');
                      if (allowed) {
                          setIsPresetModalOpen(true);
                          if (!isFaceRefMode) setIsFaceRefMode(true);
                      }
                  }}
                  className="w-full py-2.5 flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-100 dark:border-indigo-800/50 rounded-lg text-xs font-bold text-indigo-600 dark:text-indigo-300 hover:shadow-sm hover:border-indigo-200 dark:hover:border-indigo-700 transition-all group"
              >
                  <div className="p-1 bg-white dark:bg-indigo-900/50 rounded-full group-hover:scale-110 transition-transform">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                        <path fillRule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813a3.75 3.75 0 002.576-2.576l.813-2.846A.75.75 0 019 4.5zM19.5 3a.75.75 0 01.721.544l.322 1.126a1.5 1.5 0 001.056 1.056l1.126.322a.75.75 0 010 1.442l-1.126.322a1.5 1.5 0 00-1.056 1.056l-.322 1.126a.75.75 0 01-1.442 0l-.322-1.126a1.5 1.5 0 00-1.056-1.056l-1.126-.322a.75.75 0 010-1.442l1.126-.322a1.5 1.5 0 001.056-1.056l.322-1.126A.75.75 0 0119.5 3z" clipRule="evenodd" />
                    </svg>
                  </div>
                  {language === 'zh' ? 'AI 捏脸系统（脸型仓库）' : 'Face Lab (Presets)'}
              </button>
          </div>

          <Divider label={t.curatePrompt} />
          
          {/* Configuration Grid */}
          <div className="grid grid-cols-2 gap-3">
              {renderSelect('ethnicity', t.modelOptions.ethnicity, isFaceRefMode)}
              {renderSelect('gender', t.modelOptions.gender, isFaceRefMode)}
              {renderSelect('age', t.modelOptions.age, isFaceRefMode)}
              {renderSelect('bodyType', t.modelOptions.bodyType)}
              {renderSelect('height', t.modelOptions.height)}
              
              {renderSelect('aspectRatio', t.modelOptions.aspectRatios)}
              {renderSelect('pose', t.modelOptions.pose, isPoseLocked)}
              
              {renderSelect('hairstyle', t.modelOptions.hairstyle)}
              {renderSelect('hairColor', t.modelOptions.hairColor)}
              
              {renderSelect('camera', t.modelOptions.camera)}
              {renderSelect('shotType', t.modelOptions.shotType)}
              {renderSelect('expression', t.modelOptions.expression)}
              {renderSelect('lighting', t.modelOptions.lighting)}
              {renderSelect('background', t.modelOptions.background)}
          </div>

          <PromptTextArea
              label={t.modelConfig.customPrompt}
              value={params.customPrompt}
              onChange={(val) => updateParam('customPrompt', val)}
              placeholder={t.modelConfig.customPromptPlaceholder}
              className="h-20"
          />
      </div>

      <SidebarConfigFooter
        language={language}
        quality={quality}
        setQuality={setQuality}
        allowedQualities={['standard', 'hd', 'uhd']}
        imageCount={imageCount}
        setImageCount={setImageCount}
        // Disable count slider if output views are selected AND multi-view is active (handled by logic)
        isFixedMode={isMultiViewMode && selectedViews.length > 0}
        isProcessing={isProcessing}
        canGenerate={canGenerate}
        onGenerate={onGenerate}
        onStop={onStop}
        actionText={t.btnCurate}
        processingText={t.btnCurating}
        error={error}
        estimatedCost={estimatedCost}
        isVip={isVip}
        setIsVip={setIsVip}
      />

      <PresetFaceModal 
        isOpen={isPresetModalOpen} 
        onClose={() => setIsPresetModalOpen(false)}
        onSelect={onFaceUpload}
        language={language}
      />
    </div>
  );
};
