
import React, { useState, useEffect } from 'react';
import { Language, TryOnCategory, TryOnLightingType, ImageQuality, TryOnViewpoint } from '../types';
import { translations } from '../utils/translations';
import { ImageUploader } from './ImageUploader';
import { Divider } from './Divider';
import { TRY_ON_CATEGORIES, TRY_ON_LIGHTING_OPTIONS } from '../utils/constants';
import { GarmentSlot } from './GarmentSlot';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { SidebarImageInput } from './SidebarImageInput';
import { usePricing } from '../contexts/PricingContext';

interface TryOnSidebarProps {
  language: Language;
  uploadedPerson: string | null;
  onPersonUpload: (file: File) => void;
  onRemovePerson: () => void;
  onEditPerson: (mode: 'draw' | 'mask') => void;
  onPersonZoom: () => void;
  maskImage: string | null;
  
  uploadedGarments: string[];
  isMultiRefMode: boolean; // New Prop
  setIsMultiRefMode: (v: boolean) => void; // New Prop
  isMultiViewMode: boolean;
  setIsMultiViewMode: (v: boolean) => void;
  onGarmentUpload: (file: File, indexOverride?: number) => void;
  onRemoveGarment: (index?: number) => void;
  onCropGarment: (src: string, index: number) => void;
  onGarmentZoom: (src: string, index: number) => void;
  
  selectedCategory: TryOnCategory;
  setSelectedCategory: (c: TryOnCategory) => void;
  selectedLighting: TryOnLightingType | null;
  setSelectedLighting: (l: TryOnLightingType | null) => void;
  
  // New Output Views
  selectedViews: TryOnViewpoint[];
  toggleView: (view: TryOnViewpoint) => void;

  imageCount: number;
  setImageCount: (n: number) => void;
  quality: ImageQuality;
  setQuality: (q: ImageQuality) => void;
  
  isProcessing: boolean;
  canGenerate: boolean;
  onGenerate: () => void;
  onStop?: () => void; // New Prop
  error: string | null;
  
  personDragHandlers: any;

  // VIP
  isVip?: boolean;
  setIsVip?: (v: boolean) => void;
}

export const TryOnSidebar: React.FC<TryOnSidebarProps> = (props) => {
    const { language, uploadedPerson, maskImage, uploadedGarments, isMultiRefMode, isMultiViewMode, selectedCategory, selectedLighting, selectedViews, imageCount, quality, isProcessing, canGenerate, error, isVip, setIsVip } = props;
    const t = translations[language];
    const [lightingPage, setLightingPage] = useState(1);
    const LIGHTING_ITEMS_PER_PAGE = 12;
    const { getCost } = usePricing();

    // No longer auto-upgrade quality
    // useEffect(() => {
    //     if ((isMultiViewMode || isMultiRefMode) && quality === 'standard') {
    //         props.setQuality('hd');
    //     }
    // }, [isMultiViewMode, isMultiRefMode, quality, props.setQuality]);

    const actualCount = selectedViews.length > 0 ? selectedViews.length : imageCount;
    const estimatedCost = getCost('image', quality, isVip) * actualCount;

    const getSlotLabel = (index: number) => {
        // Priority 1: 3D Structure Mode (Specific semantics)
        if (isMultiViewMode) {
            switch(index) {
                case 0: return t.slotFront;   // Front
                case 1: return t.slotBack;    // Back
                case 2: return t.slotDetail;  // Garment Detail
                case 3: return t.slotTexture; // Texture
                default: return "";
            }
        }
        // Priority 2: Generic Multi-Ref Mode (Generic labels)
        else if (isMultiRefMode) {
             switch(index) {
                case 0: return t.slotRef1;
                case 1: return t.slotRef2;
                case 2: return t.slotRef3;
                case 3: return t.slotRef4;
                default: return "";
            }
        }
        // Default (Should not be reached in grid view, but safe fallback)
        return t.slotMain;
    };

    const views: TryOnViewpoint[] = ['front', 'side', 'back', 'detail'];
    const getViewLabel = (v: TryOnViewpoint) => {
        switch(v) {
            case 'front': return t.viewFront;
            case 'side': return t.viewSide;
            case 'back': return t.viewBack;
            case 'detail': return t.viewDetail;
            default: return v;
        }
    };

    // Toggle Handlers to ensure mutual exclusivity or preferred behavior if needed
    // Currently allowing both ON technically, but logic prioritizes MultiView visuals if both active.
    // Ideally, UI should treat them as distinct modes.
    const handleMultiRefToggle = () => {
        const newValue = !isMultiRefMode;
        props.setIsMultiRefMode(newValue);
        if (newValue && isMultiViewMode) {
            props.setIsMultiViewMode(false); // Disable 3D mode if enabling generic Multi-Ref
        }
    };

    const handleMultiViewToggle = () => {
        const newValue = !isMultiViewMode;
        props.setIsMultiViewMode(newValue);
        if (newValue && isMultiRefMode) {
            props.setIsMultiRefMode(false); // Disable generic Multi-Ref if enabling 3D mode
        }
        // Also enable multi-ref UI container effectively
        if (newValue) {
            props.setIsMultiRefMode(true); // Ensure grid is visible when enabling 3D mode
        } else {
            // When closing 3D mode, also close multi-ref mode
            props.setIsMultiRefMode(false);
        }
    };

    // Derived state for showing grid: either mode enables the 4-slot grid
    const showGrid = isMultiRefMode || isMultiViewMode;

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

           <div className="flex-grow overflow-y-auto p-4 custom-scrollbar">
              {/* Input 1: Model */}
              <SidebarImageInput
                  label={t.labelModel}
                  image={uploadedPerson}
                  onUpload={props.onPersonUpload}
                  onRemove={props.onRemovePerson}
                  onZoom={props.onPersonZoom}
                  heightClass="h-48"
                  uploadLabel={t.uploadPerson}
                  maskImage={maskImage}
                  maskLabel={t.maskActive}
                  onEdit={props.onEditPerson}
                  editLabels={{ draw: t.editDraw, mask: t.editMask }}
              />

              <Divider />

              {/* Input 2: Garments */}
              <div className="space-y-2">
                <div className="flex justify-between items-center mb-1">
                    <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{t.labelGarment}</h4>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Multi-Ref Toggle */}
                        <div className="flex items-center gap-2">
                            <span className={`text-[9px] font-medium transition-colors ${isMultiRefMode && !isMultiViewMode ? 'text-stone-800 dark:text-stone-200' : 'text-stone-400 dark:text-stone-600'}`}>
                                {t.multiRefToggle}
                            </span>
                            <button 
                                onClick={() => {
                                    if (isMultiRefMode && !isMultiViewMode) {
                                        props.setIsMultiRefMode(false);
                                    } else {
                                        props.setIsMultiRefMode(true);
                                        props.setIsMultiViewMode(false);
                                    }
                                }}
                                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors focus:outline-none ${isMultiRefMode && !isMultiViewMode ? 'bg-indigo-600' : 'bg-stone-300 dark:bg-stone-600'}`}
                            >
                                <span className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white dark:bg-stone-900 transition-transform ${isMultiRefMode && !isMultiViewMode ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
                            </button>
                        </div>

                        {/* 3D Structure Toggle */}
                        <div className="flex items-center gap-2">
                            <span className={`text-[9px] font-medium transition-colors ${isMultiViewMode ? 'text-stone-800 dark:text-stone-200' : 'text-stone-400 dark:text-stone-600'}`}>
                                {t.multiViewToggle}
                            </span>
                            <button 
                                onClick={handleMultiViewToggle}
                                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors focus:outline-none ${isMultiViewMode ? 'bg-stone-700 dark:bg-stone-50' : 'bg-stone-300 dark:bg-stone-600'}`}
                            >
                                <span className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white dark:bg-stone-900 transition-transform ${isMultiViewMode ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
                            </button>
                        </div>
                    </div>
                </div>

                {!showGrid ? (
                    <SidebarImageInput
                        label="" // Label handled in header above for toggle
                        image={(uploadedGarments.length > 0 && uploadedGarments[0]) ? uploadedGarments[0] : null}
                        onUpload={(f) => props.onGarmentUpload(f, 0)}
                        onRemove={() => props.onRemoveGarment()}
                        onCrop={() => props.onCropGarment(uploadedGarments[0], 0)}
                        onZoom={() => props.onGarmentZoom(uploadedGarments[0], 0)}
                        heightClass="h-48"
                        uploadLabel={t.uploadGarment}
                    />
                ) : (
                    <div className="grid grid-cols-2 gap-2 animate-fade-in">
                        {[0, 1, 2, 3].map((index) => (
                            <GarmentSlot
                                key={index}
                                index={index}
                                image={uploadedGarments[index]}
                                onUpload={props.onGarmentUpload}
                                onRemove={props.onRemoveGarment}
                                onSelect={() => props.onGarmentZoom(uploadedGarments[index], index)}
                                onCrop={() => props.onCropGarment(uploadedGarments[index], index)}
                                label={getSlotLabel(index)}
                                heightClass="h-32"
                            />
                        ))}
                    </div>
                )}
              </div>

              {/* Output Views Selection - Only show when MultiView is enabled */}
              {isMultiViewMode && (
                  <div className="space-y-4 animate-fade-in">
                      <Divider label={t.outputViewsLabel} />
                      <div className="grid grid-cols-4 gap-2">
                          {views.map((view) => (
                              <button
                                  key={view}
                                  onClick={() => props.toggleView(view)}
                                  className={`py-2 px-1 text-[10px] font-bold rounded-md border transition-all relative
                                      ${selectedViews.includes(view)
                                          ? 'bg-stone-700 text-white border-stone-700 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md'
                                          : 'bg-white text-stone-500 border-stone-200 dark:bg-stone-800/40 dark:text-stone-400 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
                                      }`}
                              >
                                  {getViewLabel(view)}
                                  {selectedViews.includes(view) && (
                                      <span className="absolute top-0 right-0 w-2 h-2 bg-green-500 rounded-full border border-white dark:border-stone-900 -mt-0.5 -mr-0.5"></span>
                                  )}
                              </button>
                          ))}
                      </div>
                  </div>
              )}

              {/* Categories */}
              <div className="space-y-4">
                 <Divider label={t.categoryLabel} />
                 <div className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-2">
                    {TRY_ON_CATEGORIES.map((cat) => (
                        <button
                        key={cat}
                        onClick={() => props.setSelectedCategory(cat)}
                        className={`py-2 px-2 text-[10px] font-medium rounded-md border truncate transition-all duration-200
                            ${selectedCategory === cat 
                            ? 'bg-stone-500 text-white border-stone-500 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md'
                            : 'bg-white text-stone-500 border-stone-200 dark:bg-stone-800/40 dark:text-stone-400 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200'
                            }`}
                        title={t.categories[cat]}
                        >
                        {t.categories[cat]}
                        </button>
                    ))}
                </div>
              </div>

               {/* Lighting */}
               <div className="space-y-4">
                   <Divider label={t.tryOnLightingLabel} />
                   <div className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-2">
                       {TRY_ON_LIGHTING_OPTIONS.slice((lightingPage - 1) * LIGHTING_ITEMS_PER_PAGE, lightingPage * LIGHTING_ITEMS_PER_PAGE).map((light) => (
                           <button
                               key={light}
                               onClick={() => props.setSelectedLighting(selectedLighting === light ? null : light)}
                               className={`py-2 px-2 text-[10px] font-medium rounded-md border truncate transition-all duration-200
                                   ${selectedLighting === light
                                       ? 'bg-stone-500 text-white border-stone-500 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md'
                                       : 'bg-white text-stone-500 border-stone-200 dark:bg-stone-800/40 dark:text-stone-400 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200'
                                   }`}
                               title={t.tryOnLighting[light]}
                           >
                               {t.tryOnLighting[light]}
                           </button>
                       ))}
                   </div>
                   
                   {TRY_ON_LIGHTING_OPTIONS.length > LIGHTING_ITEMS_PER_PAGE && (
                        <div className="flex items-center justify-between mt-2 px-1">
                            <button 
                                onClick={() => setLightingPage(p => Math.max(1, p - 1))}
                                disabled={lightingPage === 1}
                                className="p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:hover:bg-transparent text-stone-500 transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
                            </button>
                            <span className="text-[10px] font-mono text-stone-400 select-none">
                                {lightingPage} / {Math.ceil(TRY_ON_LIGHTING_OPTIONS.length / LIGHTING_ITEMS_PER_PAGE)}
                            </span>
                            <button 
                                onClick={() => setLightingPage(p => Math.min(Math.ceil(TRY_ON_LIGHTING_OPTIONS.length / LIGHTING_ITEMS_PER_PAGE), p + 1))}
                                disabled={lightingPage === Math.ceil(TRY_ON_LIGHTING_OPTIONS.length / LIGHTING_ITEMS_PER_PAGE)}
                                className="p-1.5 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:hover:bg-transparent text-stone-500 transition-colors"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                            </button>
                        </div>
                   )}
               </div>
           </div>

           <SidebarConfigFooter
              language={language}
              quality={quality}
              setQuality={props.setQuality}
              allowedQualities={['standard', 'hd', 'uhd']}
              imageCount={imageCount}
              setImageCount={props.setImageCount}
              // Disable count slider if output views are selected AND multi-view is active
              isFixedMode={selectedViews.length > 0 && isMultiViewMode} 
              isProcessing={isProcessing}
              canGenerate={canGenerate}
              onGenerate={props.onGenerate}
              onStop={props.onStop}
              actionText={t.btnTryOnAction}
              processingText={t.btnGenerating}
              error={error}
              estimatedCost={estimatedCost}
              isVip={isVip}
              setIsVip={setIsVip}
           />
        </div>
    );
};
