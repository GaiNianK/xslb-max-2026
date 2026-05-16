
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, HistoryItem, StylistHistoryItem, AIModelParams, ImageQuality, TryOnViewpoint } from '../types';
import { generateAIModelImage, upscaleImage } from '../services/geminiService';
import { translations } from '../utils/translations';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageModal } from './ImageModal';
import { HistoryPanel } from './HistoryPanel';
import { ImageCropper } from './ImageCropper';
import { ImageEditor } from './ImageEditor';
import { AIModelSidebar } from './AIModelSidebar';
import { AIModelResults } from './AIModelResults';
import { AI_MODEL_DEFAULT_PARAMS } from '../utils/constants';
import { useJobPoller } from '../hooks/useJobPoller';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { DownloadButton } from './DownloadButton';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';

interface CurateViewProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

export const CurateView: React.FC<CurateViewProps> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const t = translations[language];
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('stylist') || {};

  // Concurrency: Store controllers for all running tasks
  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  // Single Garment (Legacy/Default Mode)
  const [uploadedGarment, setUploadedGarment] = useState<string | null>(() => draft.uploadedGarment || null);
  
  // Multi-View Garments (3D Structure Mode)
  const [uploadedGarments, setUploadedGarments] = useState<string[]>(() => draft.uploadedGarments || []);
  const [isMultiViewMode, setIsMultiViewMode] = useState(() => draft.isMultiViewMode || false);

  // Face Reference State
  const [isFaceRefMode, setIsFaceRefMode] = useState(() => draft.isFaceRefMode || false);
  const [uploadedFace, setUploadedFace] = useState<string | null>(() => draft.uploadedFace || null);

  // Pose Reference State
  const [uploadedPose, setUploadedPose] = useState<string | null>(() => draft.uploadedPose || null);

  // Mannequin Mode State
  const [isMannequinMode, setIsMannequinMode] = useState(() => draft.isMannequinMode || false);

  const [params, setParams] = useState<AIModelParams>(() => draft.params || AI_MODEL_DEFAULT_PARAMS);
  const [imageCount, setImageCount] = useState<number>(() => draft.imageCount || 1);
  // Default to HD for Stylist if standard is saved or initial
  const [quality, setQuality] = useState<ImageQuality>(() => {
      const q = draft.quality || 'hd';
      return q === 'standard' ? 'hd' : q;
  });
  const [isVip, setIsVip] = useState(() => draft.isVip || false);
  
  // Output Views (New)
  const [selectedViews, setSelectedViews] = useState<TryOnViewpoint[]>(() => draft.selectedViews || []);

  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [currentResult, setCurrentResult] = useState<StylistHistoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const { latestItem } = useJobPoller(history, activeJobId);

  // Sync ref
  useEffect(() => {
      activeJobIdRef.current = activeJobId;
  }, [activeJobId]);

  const [modalState, setModalState] = useState<{images: string[], index: number} | null>(null);
  const [imageToCrop, setImageToCrop] = useState<{src: string, index?: number} | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  
  // Editing State (Masking/Inpainting on Garment)
  const [isEditing, setIsEditing] = useState(false);
  const [editMode, setEditMode] = useState<'draw' | 'mask'>('draw');

  const stateRef = useRef({ uploadedGarment, uploadedGarments, isMultiViewMode, params, imageCount, quality, isFaceRefMode, uploadedFace, uploadedPose, isMannequinMode, isVip, selectedViews });
  useEffect(() => {
      stateRef.current = { uploadedGarment, uploadedGarments, isMultiViewMode, params, imageCount, quality, isFaceRefMode, uploadedFace, uploadedPose, isMannequinMode, isVip, selectedViews };
  }, [uploadedGarment, uploadedGarments, isMultiViewMode, params, imageCount, quality, isFaceRefMode, uploadedFace, uploadedPose, isMannequinMode, isVip, selectedViews]);

  useEffect(() => {
      return () => saveDraft('stylist', stateRef.current);
  }, [saveDraft]);

  // Listen for draft reload events
  useEffect(() => {
      const handleDraftLoad = (e: Event) => {
          const customEvent = e as CustomEvent;
          if (customEvent.detail?.view === 'stylist') {
              const d = getDraft('stylist');
              if (d) {
                  if (d.uploadedGarment !== undefined) setUploadedGarment(d.uploadedGarment);
                  if (d.uploadedGarments !== undefined) setUploadedGarments(d.uploadedGarments);
                  if (d.isMultiViewMode !== undefined) setIsMultiViewMode(d.isMultiViewMode);
                  if (d.uploadedFace !== undefined) setUploadedFace(d.uploadedFace);
                  if (d.uploadedPose !== undefined) setUploadedPose(d.uploadedPose);
                  if (d.selectedViews !== undefined) setSelectedViews(d.selectedViews);
              }
          }
      };
      window.addEventListener('vogue-load-draft', handleDraftLoad);
      return () => window.removeEventListener('vogue-load-draft', handleDraftLoad);
  }, [getDraft]);

  // Handle Mode Switching Sync
  useEffect(() => {
      if (isMultiViewMode) {
          // Entering Multi View: Sync single -> array[0] if array empty
          if (uploadedGarment && uploadedGarments.length === 0) {
              setUploadedGarments([uploadedGarment]);
          }
          // Do not clear pose ref anymore
      } else {
          // Exiting Multi View: Sync array[0] -> single
          if (uploadedGarments.length > 0 && uploadedGarments[0]) {
              setUploadedGarment(uploadedGarments[0]);
          }
          // Clear selected views when exiting multi mode
          setSelectedViews([]);
      }
  }, [isMultiViewMode]);

  const handleGarmentUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedGarment(reader.result as string);
      setGeneratedImages([]);
      setCurrentResult(null);
      setError(null);
      setActiveJobId(null);
    };
    reader.readAsDataURL(file);
  };

  const handleGarmentUploadMulti = (file: File, index: number) => {
      const reader = new FileReader();
      reader.onloadend = () => {
          const newImage = reader.result as string;
          setUploadedGarments(prev => {
              const copy = [...prev];
              while(copy.length <= index) copy.push(""); 
              copy[index] = newImage;
              return copy;
          });
          setCurrentResult(null);
          setActiveJobId(null);
      };
      reader.readAsDataURL(file);
  };

  const handleRemoveGarmentMulti = (index: number) => {
      setUploadedGarments(prev => {
          const copy = [...prev];
          copy[index] = "";
          return copy;
      });
  };

  const handleFaceUpload = (fileOrUrl: File | string) => {
    if (typeof fileOrUrl === 'string') {
        // Direct URL or Base64 string
        setUploadedFace(fileOrUrl);
        setCurrentResult(null);
        setError(null);
        setActiveJobId(null);
    } else {
        // File Object
        const reader = new FileReader();
        reader.onloadend = () => {
            setUploadedFace(reader.result as string);
            setCurrentResult(null);
            setError(null);
            setActiveJobId(null);
        };
        reader.readAsDataURL(fileOrUrl);
    }
  };

  const handlePoseUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedPose(reader.result as string);
      setCurrentResult(null);
      setError(null);
      setActiveJobId(null);
    };
    reader.readAsDataURL(file);
  };

  const { isDragging, dragHandlers } = useDragAndDrop(handleGarmentUpload);

  const handleCropComplete = (croppedImage: string) => {
    if (isMultiViewMode && imageToCrop && typeof imageToCrop.index === 'number') {
        setUploadedGarments(prev => {
            const newArr = [...prev];
            newArr[imageToCrop.index!] = croppedImage;
            return newArr;
        });
    } else {
        setUploadedGarment(croppedImage);
    }
    setIsCropping(false);
    setImageToCrop(null);
  };

  const handleEditorSave = (composite: string, layer: string) => {
      setUploadedGarment(composite);
      setIsEditing(false);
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
        setCurrentResult(latestItem as StylistHistoryItem);
        if (latestItem.status === 'complete') {
            setGeneratedImages((latestItem as StylistHistoryItem).resultImages || []);
            setActiveJobId(null);
        } else if (latestItem.status === 'failed') {
            setError(latestItem.error || "Failed");
            setActiveJobId(null);
        }
    }
  }, [latestItem]);

  const handleGenerate = useCallback(async () => {
    // Validation
    const hasGarment = isMultiViewMode 
        ? uploadedGarments.some(g => g && g.length > 0)
        : !!uploadedGarment;
    
    if (!hasGarment) return;
    
    // --- Task Limit Check ---
    if (!checkAndReserveSlot('stylist', isVip)) return;

    // Concurrent: Create new controller
    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);

    setError(null);
    setGeneratedImages([]); 
    setCurrentResult(null);

    // Prepare inputs
    const currentGarment = uploadedGarment || "";
    const currentGarments = uploadedGarments;
    const currentQuality = quality;
    const currentVip = isVip;
    const currentViews = selectedViews;
    
    setActiveJobId(id);

    const newItem: StylistHistoryItem = {
        id,
        type: 'stylist',
        mode: 'generator', // Forced to generator
        timestamp: Date.now(),
        garmentImage: currentGarment, // Legacy single field
        garmentImages: isMultiViewMode ? currentGarments : [currentGarment], // New array field
        isMultiViewMode: isMultiViewMode,
        targetViews: isMultiViewMode ? currentViews : undefined, // Save selected views
        faceImage: isFaceRefMode ? uploadedFace || undefined : undefined,
        poseImage: uploadedPose || undefined,
        isMannequinMode: isMannequinMode,
        params: { ...params },
        resultImages: [],
        outfits: [],
        quality: currentQuality,
        status: 'processing'
    };
    onAddHistoryItem(newItem);
    
    startTask('stylist');

    const accumulatedImages: string[] = [];

    // --- Standard Generator Mode Logic ---
    // If MultiView is on and specific views are selected, override imageCount to match number of views
    const currentCount = (isMultiViewMode && currentViews.length > 0) ? currentViews.length : imageCount;
    
    // Pass either single string or array based on mode
    const apiInput = isMultiViewMode ? currentGarments : currentGarment;

    generateAIModelImage(
        apiInput, 
        params, 
        currentCount, 
        currentQuality, 
        controller.signal, 
        isFaceRefMode ? uploadedFace : null, 
        uploadedPose, // Pass actual pose image even in multi-mode
        isMannequinMode,
        currentVip,
        (url) => {
            accumulatedImages.push(url);
            onUpdateHistoryItem(id, { resultImages: [...accumulatedImages] });
        },
        isMultiViewMode, // New Param
        currentViews // Pass views
    )
        .then(results => {
                const duration = Date.now() - newItem.timestamp;
                const isRead = isMounted.current;
                onUpdateHistoryItem(id, {
                    status: 'complete',
                    resultImages: results,
                    duration: duration,
                    isRead
                });
                refreshBalance();
                if (activeJobIdRef.current !== id) {
                    showToast(language === 'zh' ? "后台模特任务已完成！" : "Model task completed!", "success");
                }
        })
        .catch(err => {
                if (err.name === 'AbortError') {
                    onUpdateHistoryItem(id, { status: 'failed', error: 'Cancelled' });
                } else {
                    console.error(err);
                    onUpdateHistoryItem(id, {
                        status: 'failed',
                        error: err instanceof Error ? err.message : 'An unknown error occurred.'
                    });
                    if (activeJobIdRef.current !== id) {
                        showToast(language === 'zh' ? "后台任务失败" : "Task failed", "error");
                    }
                }
        })
        .finally(() => {
            runningTasks.current.delete(id);
            finishTask('stylist');
        });

  }, [uploadedGarment, uploadedGarments, isMultiViewMode, isFaceRefMode, uploadedFace, uploadedPose, isMannequinMode, params, imageCount, quality, isVip, selectedViews, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, language, checkAndReserveSlot, startTask, finishTask]);

  const handleUpscale = useCallback(async (imageSrc: string, targetQuality: 'hd' | 'uhd') => {
      // --- Task Limit Check ---
      if (!checkAndReserveSlot('stylist', isVip)) return;

      // Concurrent Upscale
      const controller = new AbortController();
      const id = crypto.randomUUID();
      runningTasks.current.set(id, controller);

      setActiveJobId(id);
      setError(null);

      const newItem: StylistHistoryItem = {
          id,
          type: 'stylist',
          mode: 'generator', // Upscale usually treated as generic result
          timestamp: Date.now(),
          garmentImage: uploadedGarment || imageSrc,
          faceImage: isFaceRefMode ? (uploadedFace || undefined) : undefined,
          poseImage: uploadedPose || undefined,
          isMannequinMode: isMannequinMode,
          params: params,
          resultImages: [],
          quality: targetQuality,
          status: 'processing'
      };
      
      onAddHistoryItem(newItem);
      setCurrentResult(null);
      
      startTask('stylist');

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
          finishTask('stylist');
      }
  }, [uploadedGarment, isFaceRefMode, uploadedFace, uploadedPose, isMannequinMode, params, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, checkAndReserveSlot, startTask, finishTask, isVip]);

  const handleStop = useCallback(() => {
      if (activeJobId && runningTasks.current.has(activeJobId)) {
          runningTasks.current.get(activeJobId)?.abort();
          runningTasks.current.delete(activeJobId);
          onUpdateHistoryItem(activeJobId, { status: 'failed', error: 'Cancelled' });
      }
  }, [activeJobId, onUpdateHistoryItem]);

  const isProcessing = activeJobId !== null;
  const processingStartTime = activeJobId && latestItem?.id === activeJobId ? latestItem.timestamp : undefined;
  
  const updateParam = (key: keyof AIModelParams, value: string) => {
      setParams(prev => ({ ...prev, [key]: value }));
  };

  const openEditor = (mode: 'draw' | 'mask') => {
      if (uploadedGarment) {
          setEditMode(mode);
          setIsEditing(true);
      }
  };

  return (
    <ViewLayout 
        sidebar={
            <AIModelSidebar
                language={language}
                params={params}
                updateParam={updateParam}
                
                // Single Mode Props
                uploadedGarment={uploadedGarment}
                onGarmentUpload={handleGarmentUpload}
                onRemoveGarment={() => { setUploadedGarment(null); setGeneratedImages([]); setCurrentResult(null); }}
                onCropGarment={() => { if (uploadedGarment) { setImageToCrop({src: uploadedGarment}); setIsCropping(true); } }}
                onEditGarment={openEditor}
                
                // Multi Mode Props
                uploadedGarments={uploadedGarments}
                onGarmentUploadMulti={handleGarmentUploadMulti}
                onRemoveGarmentMulti={handleRemoveGarmentMulti}
                onCropGarmentMulti={(src, index) => { setImageToCrop({src, index}); setIsCropping(true); }}
                onGarmentZoomMulti={(src, index) => setModalState({ images: uploadedGarments.filter(Boolean), index })}
                isMultiViewMode={isMultiViewMode}
                setIsMultiViewMode={setIsMultiViewMode}

                selectedViews={selectedViews}
                toggleView={toggleView}

                isFaceRefMode={isFaceRefMode}
                setIsFaceRefMode={setIsFaceRefMode}
                uploadedFace={uploadedFace}
                onFaceUpload={handleFaceUpload}
                onRemoveFace={() => setUploadedFace(null)}

                uploadedPose={uploadedPose}
                onPoseUpload={handlePoseUpload}
                onRemovePose={() => setUploadedPose(null)}

                isMannequinMode={isMannequinMode}
                setIsMannequinMode={setIsMannequinMode}

                dragHandlers={dragHandlers}
                isDragging={isDragging}
                setModalState={setModalState}
                imageCount={imageCount}
                setImageCount={setImageCount}
                quality={quality}
                setQuality={setQuality}
                isVip={isVip}
                setIsVip={setIsVip}
                isProcessing={isProcessing}
                onGenerate={handleGenerate}
                onStop={handleStop}
                error={error}
            />
        }
        resultTitle={t.stylistTitle}
        resultCountBadge={currentResult && !isProcessing && (currentResult.resultImages || []).length > 0 && (
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-full border border-green-200 dark:border-green-800">
                    {t.imageCountLabel} {(currentResult.resultImages || []).length}
                </span>
                <DownloadButton 
                    images={currentResult.resultImages || []} 
                    prefix="vogue-model" 
                    label={t.downloadAll} 
                />
            </div>
        )}
        resultContent={
            <AIModelResults
                language={language}
                isProcessing={isProcessing}
                generatedImages={generatedImages}
                currentResult={currentResult}
                startTime={processingStartTime}
                imageCount={selectedViews.length > 0 && isMultiViewMode ? selectedViews.length : imageCount}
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
             typeFilter="stylist"
             onSelect={(item) => {
                if(item.type === 'stylist') {
                  const sItem = item as StylistHistoryItem;
                  setUploadedGarment(sItem.garmentImage || null);
                  setUploadedGarments(sItem.garmentImages || (sItem.garmentImage ? [sItem.garmentImage] : []));
                  setIsMultiViewMode(!!sItem.isMultiViewMode);
                  
                  if (sItem.targetViews) setSelectedViews(sItem.targetViews);

                  // Restore Face State
                  if (item.faceImage) {
                      setUploadedFace(item.faceImage);
                      setIsFaceRefMode(true);
                  } else {
                      setUploadedFace(null);
                      setIsFaceRefMode(false);
                  }

                  // Restore Pose State
                  if (item.poseImage) {
                      setUploadedPose(item.poseImage);
                  } else {
                      setUploadedPose(null);
                  }

                  // Restore Mannequin State
                  if (item.isMannequinMode !== undefined) {
                      setIsMannequinMode(item.isMannequinMode);
                  } else {
                      setIsMannequinMode(false);
                  }
                  
                  setGeneratedImages(item.resultImages || []);
                  
                  if (item.params) {
                      setParams({ ...AI_MODEL_DEFAULT_PARAMS, ...item.params });
                  }
                  if (item.quality) setQuality(item.quality);

                  if (item.status === 'processing') {
                      setActiveJobId(item.id);
                      setCurrentResult(item as StylistHistoryItem);
                  } else {
                      setCurrentResult(item as StylistHistoryItem);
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
                        onCancel={() => setIsCropping(false)} 
                        language={language}
                    />
                )}
                {isEditing && uploadedGarment && (
                    <ImageEditor 
                        imageSrc={uploadedGarment} 
                        mode={editMode} 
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
                        originalImage={uploadedGarment}
                        onClose={() => setModalState(null)} 
                    />
                )}
            </>
        }
    />
  );
};
