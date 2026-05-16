
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, TryOnCategory, HistoryItem, TryOnHistoryItem, TryOnLightingType, ImageQuality, TryOnViewpoint } from '../types';
import { generateTryOn, upscaleImage } from '../services/geminiService';
import { checkCustomApiBalance } from '../services/customApiService';
import { ImageCropper } from './ImageCropper';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageModal } from './ImageModal';
import { ImageEditor } from './ImageEditor';
import { HistoryPanel } from './HistoryPanel';
import { TryOnSidebar } from './TryOnSidebar';
import { TryOnResults } from './TryOnResults';
import { useJobPoller } from '../hooks/useJobPoller';
import { translations } from '../utils/translations';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { DownloadButton } from './DownloadButton';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';

interface TryOnViewProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

export const TryOnView: React.FC<TryOnViewProps> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const t = translations[language];
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('try-on') || {};

  // Concurrency: Store controllers for all running tasks
  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  // Image States
  const [originalPerson, setOriginalPerson] = useState<string | null>(() => draft.originalPerson || null);
  const [uploadedPerson, setUploadedPerson] = useState<string | null>(() => draft.uploadedPerson || null);
  const [drawingLayer, setDrawingLayer] = useState<string | null>(() => draft.drawingLayer || null);
  
  // Garments
  const [uploadedGarments, setUploadedGarments] = useState<string[]>(() => draft.uploadedGarments || []);
  const [isMultiRefMode, setIsMultiRefMode] = useState(() => draft.isMultiRefMode || false); // New Input Mode
  const [isMultiViewMode, setIsMultiViewMode] = useState(() => draft.isMultiViewMode || false); // Output Mode (3D Structure)
  
  // Result State
  const [currentResult, setCurrentResult] = useState<TryOnHistoryItem | null>(null);
  
  // Config States
  const [selectedCategory, setSelectedCategory] = useState<TryOnCategory>(() => draft.selectedCategory || 'auto');
  const [selectedLighting, setSelectedLighting] = useState<TryOnLightingType | null>(() => draft.selectedLighting || null);
  const [imageCount, setImageCount] = useState<number>(() => draft.imageCount || 1);
  const [quality, setQuality] = useState<ImageQuality>(() => draft.quality || 'standard');
  const [selectedViews, setSelectedViews] = useState<TryOnViewpoint[]>(() => draft.selectedViews || []); 
  const [isVip, setIsVip] = useState(() => draft.isVip || false);
  
  // Job State
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null); // Ref to track active job inside callbacks
  const { latestItem } = useJobPoller(history, activeJobId);

  // Sync ref
  useEffect(() => {
      activeJobIdRef.current = activeJobId;
  }, [activeJobId]);

  // UI State
  const [error, setError] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{images: string[], index: number} | null>(null);
  const [imageToCrop, setImageToCrop] = useState<{src: string, index?: number} | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editMode, setEditMode] = useState<'draw' | 'mask'>('draw');
  
  // Mask State
  const [maskImage, setMaskImage] = useState<string | null>(() => draft.maskImage || null);
  const [maskLayer, setMaskLayer] = useState<string | null>(() => draft.maskLayer || null);

  const stateRef = useRef({
      originalPerson, uploadedPerson, drawingLayer, uploadedGarments, isMultiRefMode, isMultiViewMode,
      selectedCategory, selectedLighting, imageCount, quality, maskImage, maskLayer, selectedViews, isVip
  });

  useEffect(() => {
      stateRef.current = {
          originalPerson, uploadedPerson, drawingLayer, uploadedGarments, isMultiRefMode, isMultiViewMode,
          selectedCategory, selectedLighting, imageCount, quality, maskImage, maskLayer, selectedViews, isVip
      };
  }, [originalPerson, uploadedPerson, drawingLayer, uploadedGarments, isMultiRefMode, isMultiViewMode, selectedCategory, selectedLighting, imageCount, quality, maskImage, maskLayer, selectedViews, isVip]);

  useEffect(() => {
      return () => saveDraft('try-on', stateRef.current);
  }, [saveDraft]);

  // Listen for draft reload events
  useEffect(() => {
      const handleDraftLoad = (e: Event) => {
          const customEvent = e as CustomEvent;
          if (customEvent.detail?.view === 'try-on') {
              const d = getDraft('try-on');
              if (d) {
                  if (d.uploadedPerson !== undefined) setUploadedPerson(d.uploadedPerson);
                  if (d.originalPerson !== undefined) setOriginalPerson(d.originalPerson);
                  if (d.uploadedGarments !== undefined) setUploadedGarments(d.uploadedGarments);
              }
          }
      };
      window.addEventListener('vogue-load-draft', handleDraftLoad);
      return () => window.removeEventListener('vogue-load-draft', handleDraftLoad);
  }, [getDraft]);

  const handlePersonUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = reader.result as string;
      setOriginalPerson(res);
      setUploadedPerson(res);
      setDrawingLayer(null);
      setMaskLayer(null);
      setMaskImage(null);
      setCurrentResult(null);
      setActiveJobId(null);
    };
    reader.readAsDataURL(file);
  };

  const handleGarmentUpload = (file: File, indexOverride?: number) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const newImage = reader.result as string;
      setUploadedGarments(prev => {
         if (typeof indexOverride === 'number') {
             const copy = [...prev];
             while(copy.length <= indexOverride) copy.push(""); // Ensure size
             copy[indexOverride] = newImage;
             return copy; // Allow sparse arrays for slots
         }
         if (prev.length >= 4) return prev;
         return [...prev, newImage];
      });
      setCurrentResult(null);
      setActiveJobId(null);
    };
    reader.readAsDataURL(file);
  };

  const removeGarment = (index?: number) => {
      if (typeof index === 'number') {
          setUploadedGarments(prev => {
              const copy = [...prev];
              copy[index] = ""; // Clear slot
              return copy;
          });
      } else {
          setUploadedGarments([]);
      }
  };

  const { dragHandlers: personDragHandlers } = useDragAndDrop(handlePersonUpload);
  
  const handleCropComplete = (croppedImage: string) => {
    if (imageToCrop && typeof imageToCrop.index === 'number') {
        setUploadedGarments(prev => {
            const newArr = [...prev];
            newArr[imageToCrop.index!] = croppedImage;
            return newArr;
        });
    } else if (imageToCrop) {
        if (uploadedGarments.length > 0 && imageToCrop.src === uploadedGarments[0]) {
             setUploadedGarments([croppedImage]);
        } else {
             setUploadedPerson(croppedImage);
        }
    }
    setIsCropping(false);
    setImageToCrop(null);
  };

  const handleEditorSave = (composite: string, layer: string) => {
    if (editMode === 'draw') {
      setUploadedPerson(composite);
      setDrawingLayer(layer);
      setMaskImage(null);
      setMaskLayer(null);
    } else {
      setMaskImage(composite);
      setMaskLayer(layer);
    }
    setIsEditing(false);
  };

  const openEditor = (mode: 'draw' | 'mask') => {
    if (uploadedPerson) {
      setEditMode(mode);
      setIsEditing(true);
    }
  };

  // Toggle Multi-View Mode (Output)
  const handleMultiViewToggle = (enabled: boolean) => {
      setIsMultiViewMode(enabled);
      // When enabling 3D mode, ensure general multi-ref is off
      if (enabled) setIsMultiRefMode(true); 
      if (!enabled) {
          setSelectedViews([]);
      }
  };

  const toggleView = (view: TryOnViewpoint) => {
      setSelectedViews(prev => {
          if (prev.includes(view)) {
              return prev.filter(v => v !== view);
          } else {
              return [...prev, view];
          }
      });
  };

  useEffect(() => {
    if (latestItem && latestItem.id === activeJobIdRef.current) {
       // Always update current result for streaming updates (images appearing one by one)
       setCurrentResult(latestItem as TryOnHistoryItem);

       if (latestItem.status === 'complete') {
          setActiveJobId(null);
       } else if (latestItem.status === 'failed') {
          setError(latestItem.error || 'Generation failed');
          setActiveJobId(null);
       }
    }
  }, [latestItem]);

  const handleGenerateTryOn = useCallback(async () => {
    if (!uploadedPerson) return;

    // Filter valid garments to check if at least one exists
    const hasAnyGarment = uploadedGarments.some(img => img && img.length > 0);
    if (!hasAnyGarment) return;

    // --- Task Limit Check ---
    if (!checkAndReserveSlot('try-on', isVip)) return;

    // NO auto-abort. Start concurrent task.
    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);

    setError(null);
    setCurrentResult(null);
    
    const currentPerson = uploadedPerson;
    // CRITICAL UPDATE: Use isMultiRefMode for input garments decision
    // Note: isMultiViewMode implies isMultiRefMode is true in UI logic, so checking either is fine
    const currentGarments = (isMultiRefMode || isMultiViewMode) ? uploadedGarments : [uploadedGarments[0]];
    const currentCategory = selectedCategory;
    // CRITICAL: If MultiView is on and specific views are selected, override imageCount to match number of views
    const currentCount = (isMultiViewMode && selectedViews.length > 0) ? selectedViews.length : imageCount;
    const currentMask = maskImage;
    const currentLighting = selectedLighting;
    const currentQuality = quality;
    const currentViews = selectedViews; 
    const currentVip = isVip;

    // Determine Input Structure
    let inputStructure: 'single' | 'general' | 'structured' = 'single';
    if (isMultiViewMode) {
        inputStructure = 'structured';
    } else if (isMultiRefMode) {
        inputStructure = 'general';
    }

    setActiveJobId(id); // Immediately focus on the new task

    const newItem: TryOnHistoryItem = {
        id,
        type: 'try-on',
        timestamp: Date.now(),
        personImage: currentPerson,
        garmentImage: currentGarments[0] || "",
        garmentImages: currentGarments,
        resultImages: [], 
        category: currentCategory,
        lighting: currentLighting,
        quality: currentQuality,
        targetViews: currentViews,
        status: 'processing'
    };
    onAddHistoryItem(newItem);
    
    // Increment running count
    startTask('try-on');

    const accumulatedImages: string[] = [];

    generateTryOn(
        currentPerson, 
        currentGarments, 
        currentCategory, 
        currentCount, 
        currentMask, 
        currentLighting, 
        currentQuality, 
        currentViews, // Pass views!
        controller.signal,
        currentVip,
        undefined, // aspectRatio param
        (url) => {
            // Callback for streaming: Update history item with new image
            accumulatedImages.push(url);
            onUpdateHistoryItem(id, { resultImages: [...accumulatedImages] });
        },
        inputStructure // Pass the derived structure
    )
        .then(results => {
             const duration = Date.now() - newItem.timestamp;
             // Check if mounted to determine read status
             const isRead = isMounted.current;
             onUpdateHistoryItem(id, { 
                 status: 'complete', 
                 resultImages: results,
                 duration,
                 isRead // Auto-read if user is still here
             });
             refreshBalance();
             
             // If user moved away to another task, show toast
             if (activeJobIdRef.current !== id) {
                 showToast(language === 'zh' ? "后台试穿任务已完成！" : "Background task completed!", "success");
             }
        })
        .catch(err => {
             if (err.name === 'AbortError') {
                 onUpdateHistoryItem(id, { status: 'failed', error: 'Cancelled' });
             } else {
                 console.error(err);
                 onUpdateHistoryItem(id, { 
                     status: 'failed', 
                     error: err instanceof Error ? err.message : 'Generation failed' 
                 });
                 if (activeJobIdRef.current !== id) {
                     showToast(language === 'zh' ? "后台任务生成失败" : "Task failed", "error");
                 }
             }
        })
        .finally(() => {
            runningTasks.current.delete(id);
            finishTask('try-on');
        });

  }, [uploadedGarments, uploadedPerson, selectedCategory, selectedLighting, imageCount, maskImage, quality, selectedViews, isVip, onAddHistoryItem, onUpdateHistoryItem, isMultiRefMode, isMultiViewMode, refreshBalance, language, checkAndReserveSlot, startTask, finishTask]);

  const handleUpscale = useCallback(async (imageSrc: string, targetQuality: 'hd' | 'uhd') => {
      // --- Task Limit Check ---
      if (!checkAndReserveSlot('try-on', isVip)) return;

      // Concurrent Upscale
      const controller = new AbortController();
      const id = crypto.randomUUID();
      runningTasks.current.set(id, controller);
      
      setActiveJobId(id);
      setError(null);
      
      const newItem: TryOnHistoryItem = {
          id,
          type: 'try-on',
          timestamp: Date.now(),
          personImage: uploadedPerson || imageSrc,
          garmentImage: uploadedGarments[0] || imageSrc,
          garmentImages: uploadedGarments,
          resultImages: [],
          category: selectedCategory,
          lighting: selectedLighting,
          quality: targetQuality, 
          status: 'processing'
      };
      
      onAddHistoryItem(newItem);
      setCurrentResult(null);
      
      startTask('try-on');

      try {
          const hdImage = await upscaleImage(imageSrc, targetQuality, controller.signal);
          const isRead = isMounted.current;
          onUpdateHistoryItem(id, {
              status: 'complete',
              resultImages: [hdImage],
              duration: Date.now() - newItem.timestamp,
              isRead
          });
          refreshBalance();
      } catch (e) {
          if (e instanceof Error && e.name === 'AbortError') {
              onUpdateHistoryItem(id, { status: 'failed', error: 'Cancelled' });
          } else {
              console.error(e);
              onUpdateHistoryItem(id, {
                  status: 'failed',
                  error: e instanceof Error ? e.message : "Upscale Failed"
              });
          }
      } finally {
          runningTasks.current.delete(id);
          finishTask('try-on');
      }
  }, [uploadedPerson, uploadedGarments, selectedCategory, selectedLighting, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, checkAndReserveSlot, startTask, finishTask, isVip]);

  const handleStop = useCallback(() => {
      // Stop ONLY the currently viewed task
      if (activeJobId && runningTasks.current.has(activeJobId)) {
          runningTasks.current.get(activeJobId)?.abort();
          runningTasks.current.delete(activeJobId);
          onUpdateHistoryItem(activeJobId, { status: 'failed', error: 'Cancelled' });
      }
  }, [activeJobId, onUpdateHistoryItem]);

  const canGenerate = uploadedGarments.some(img => img && img.length > 0) && !!uploadedPerson;
  const isProcessing = activeJobId !== null;

  // Determine the timestamp to pass for the timer
  const processingStartTime = activeJobId && latestItem?.id === activeJobId ? latestItem.timestamp : undefined;

  return (
    <ViewLayout
      sidebar={
        <TryOnSidebar 
            language={language}
            uploadedPerson={uploadedPerson}
            onPersonUpload={handlePersonUpload}
            onRemovePerson={() => {
                setUploadedPerson(null);
                setOriginalPerson(null);
                setDrawingLayer(null);
                setMaskImage(null);
                setMaskLayer(null);
            }}
            onEditPerson={openEditor}
            onPersonZoom={() => setModalState({ images: [uploadedPerson!], index: 0 })}
            maskImage={maskImage}
            
            uploadedGarments={uploadedGarments}
            isMultiRefMode={isMultiRefMode}
            setIsMultiRefMode={setIsMultiRefMode}
            isMultiViewMode={isMultiViewMode}
            setIsMultiViewMode={handleMultiViewToggle} 
            onGarmentUpload={handleGarmentUpload}
            onRemoveGarment={removeGarment}
            onCropGarment={(src, index) => { setImageToCrop({ src, index }); setIsCropping(true); }}
            onGarmentZoom={(src, index) => setModalState({ images: uploadedGarments.filter(Boolean), index })}
            
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedLighting={selectedLighting}
            setSelectedLighting={setSelectedLighting}
            
            selectedViews={selectedViews}
            toggleView={toggleView}

            imageCount={imageCount}
            setImageCount={setImageCount}
            quality={quality}
            setQuality={setQuality}
            isVip={isVip}
            setIsVip={setIsVip}
            
            isProcessing={isProcessing}
            canGenerate={canGenerate}
            onGenerate={handleGenerateTryOn}
            onStop={handleStop} 
            error={error}
            personDragHandlers={personDragHandlers}
        />
      }
      resultTitle={t.tryOnTitle}
      resultCountBadge={currentResult && !isProcessing && (
        <div className="flex items-center gap-2">
           <span className="text-[10px] font-medium px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-full border border-green-200 dark:border-green-800">
              {t.imageCountLabel} {(currentResult.resultImages || []).length}
           </span>
           {(currentResult.resultImages || []).length > 0 && (
                <DownloadButton 
                    images={currentResult.resultImages || []} 
                    prefix="vogue-tryon" 
                    label={t.downloadAll} 
                />
           )}
        </div>
      )}
      resultContent={
        <TryOnResults
            language={language}
            isProcessing={isProcessing}
            currentResult={currentResult}
            startTime={processingStartTime}
            imageCount={selectedViews.length > 0 ? selectedViews.length : imageCount} 
            setModalState={setModalState}
            onUpscale={handleUpscale}
        />
      }
      historyPanel={
        <HistoryPanel 
             history={history} 
             onDelete={onDeleteHistory} 
             onUpdateHistoryItem={onUpdateHistoryItem}
             language={language} 
             typeFilter="try-on"
             onSelect={(item) => { 
               if(item.type === 'try-on') {
                 // Restore Config
                 setUploadedPerson(item.personImage);
                 const garments = item.garmentImages || (item.garmentImage ? [item.garmentImage] : []);
                 setUploadedGarments(garments);
                 
                 // Restore Multi-Ref mode based on garment count
                 setIsMultiRefMode(garments.length > 1);
                 
                 // Restore Multi-View mode based on output views
                 // If targetViews exist, assume it was structured input mode or multi-view output
                 if (item.targetViews && item.targetViews.length > 0) {
                     setIsMultiViewMode(true);
                     setIsMultiRefMode(true); // Implied by structure
                 } else {
                     setIsMultiViewMode(false);
                     setIsMultiRefMode(garments.length > 1);
                 }
                 
                 setOriginalPerson(item.personImage); 
                 setDrawingLayer(null);
                 setMaskLayer(null);
                 setMaskImage(null);
                 setSelectedCategory(item.category);
                 if(item.lighting) setSelectedLighting(item.lighting);
                 if(item.quality) setQuality(item.quality);
                 if(item.targetViews) setSelectedViews(item.targetViews);
                 
                 // Handle View State
                 if (item.status === 'processing') {
                     setActiveJobId(item.id);
                     setCurrentResult(item as TryOnHistoryItem);
                 } else {
                     setCurrentResult(item as TryOnHistoryItem);
                     setActiveJobId(null);
                 }
               }
             }}
           />
      }
      modals={
        <>
          {isCropping && imageToCrop && (
            <ImageCropper 
                imageSrc={imageToCrop.src} 
                onCropComplete={handleCropComplete} 
                onCancel={() => { setIsCropping(false); setImageToCrop(null); }} 
                language={language}
            />
          )}
          {isEditing && uploadedPerson && (
            <ImageEditor 
              imageSrc={editMode === 'draw' ? (originalPerson || uploadedPerson) : uploadedPerson} 
              mode={editMode} 
              initialImage={editMode === 'draw' ? drawingLayer : maskLayer}
              onSave={handleEditorSave} 
              onCancel={() => setIsEditing(false)}
              language={language}
            />
          )}
          {modalState && (
            <ImageModal 
                images={modalState.images} 
                initialIndex={modalState.index} 
                altText="Result"
                originalImage={uploadedPerson}
                onClose={() => setModalState(null)} 
            />
          )}
        </>
      }
    />
  );
};
