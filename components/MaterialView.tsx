
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, HistoryItem, MaterialHistoryItem, ImageQuality } from '../types';
import { generateMaterialTransfer, upscaleImage } from '../services/imageService';
import { checkCustomApiBalance } from '../services/customApiService';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageCropper } from './ImageCropper';
import { ImageModal } from './ImageModal';
import { ImageEditor } from './ImageEditor';
import { HistoryPanel } from './HistoryPanel';
import { MaterialSidebar } from './MaterialSidebar';
import { MaterialResults } from './MaterialResults';
import { useJobPoller } from '../hooks/useJobPoller';
import { translations } from '../utils/translations';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { DownloadButton } from './DownloadButton';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';

interface MaterialViewProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

export const MaterialView: React.FC<MaterialViewProps> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const t = translations[language];
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('material-lab') || {};

  // Concurrency: Store controllers for all running tasks
  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  const [uploadedBase, setUploadedBase] = useState<string | null>(() => draft.uploadedBase || null);
  const [uploadedMaterial, setUploadedMaterial] = useState<string | null>(() => draft.uploadedMaterial || null);
  
  // Editor State
  const [drawingLayer, setDrawingLayer] = useState<string | null>(() => draft.drawingLayer || null);
  const [maskImage, setMaskImage] = useState<string | null>(() => draft.maskImage || null);
  const [maskLayer, setMaskLayer] = useState<string | null>(() => draft.maskLayer || null);
  const [isEditing, setIsEditing] = useState(false);
  const [editMode, setEditMode] = useState<'draw' | 'mask'>('draw');
  
  const [scale, setScale] = useState<'small' | 'medium' | 'large'>(() => draft.scale || 'medium');
  const [imageCount, setImageCount] = useState<number>(() => draft.imageCount || 1);
  const [quality, setQuality] = useState<ImageQuality>(() => draft.quality || 'hd'); // Default to HD for textures
  const [isVip, setIsVip] = useState(() => draft.isVip || false);

  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [currentResult, setCurrentResult] = useState<MaterialHistoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const { latestItem } = useJobPoller(history, activeJobId);

  // Sync ref
  useEffect(() => {
      activeJobIdRef.current = activeJobId;
  }, [activeJobId]);

  const [modalState, setModalState] = useState<{images: string[], index: number} | null>(null);
  const [imageToCrop, setImageToCrop] = useState<{src: string, type: 'base' | 'material'} | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  const stateRef = useRef({ 
      uploadedBase, uploadedMaterial, scale, imageCount, quality, isVip,
      drawingLayer, maskImage, maskLayer
  });
  useEffect(() => {
      stateRef.current = { 
          uploadedBase, uploadedMaterial, scale, imageCount, quality, isVip,
          drawingLayer, maskImage, maskLayer
      };
  }, [uploadedBase, uploadedMaterial, scale, imageCount, quality, isVip, drawingLayer, maskImage, maskLayer]);

  useEffect(() => {
      return () => saveDraft('material-lab', stateRef.current);
  }, [saveDraft]);

  // Draft listener
  useEffect(() => {
      const handleDraftLoad = (e: Event) => {
          const customEvent = e as CustomEvent;
          if (customEvent.detail?.view === 'material-lab') {
              const d = getDraft('material-lab');
              if (d) {
                  if (d.uploadedBase !== undefined) setUploadedBase(d.uploadedBase);
                  if (d.uploadedMaterial !== undefined) setUploadedMaterial(d.uploadedMaterial);
                  if (d.maskImage !== undefined) setMaskImage(d.maskImage);
              }
          }
      };
      window.addEventListener('vogue-load-draft', handleDraftLoad);
      return () => window.removeEventListener('vogue-load-draft', handleDraftLoad);
  }, [getDraft]);

  const handleBaseUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedBase(reader.result as string);
      setGeneratedImages([]);
      setCurrentResult(null);
      setError(null);
      setActiveJobId(null);
      // Reset editor state on new upload
      setDrawingLayer(null);
      setMaskImage(null);
      setMaskLayer(null);
    };
    reader.readAsDataURL(file);
  };

  const handleMaterialUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedMaterial(reader.result as string);
      setGeneratedImages([]);
      setCurrentResult(null);
      setError(null);
      setActiveJobId(null);
    };
    reader.readAsDataURL(file);
  };

  // No specific drag handlers needed for view, handled inside Sidebar via SidebarImageInput

  const handleCropComplete = (croppedImage: string) => {
    if (imageToCrop?.type === 'base') {
        setUploadedBase(croppedImage);
        // Clear mask/drawings on crop as positions would be invalid
        setDrawingLayer(null);
        setMaskImage(null);
        setMaskLayer(null);
    }
    if (imageToCrop?.type === 'material') setUploadedMaterial(croppedImage);
    setIsCropping(false);
    setImageToCrop(null);
  };

  // Editor Handlers
  const openEditor = (mode: 'draw' | 'mask') => {
      if (uploadedBase) {
          setEditMode(mode);
          setIsEditing(true);
      }
  };

  const handleEditorSave = (composite: string, layer: string) => {
      if (editMode === 'draw') {
          // Drawing modifies the base image appearance (inpainting source)
          setUploadedBase(composite);
          setDrawingLayer(layer);
          // Drawing usually invalidates previous masks if they overlap, but we keep them for now unless conflict logic added
      } else {
          // Masking creates a separate mask image
          setMaskImage(composite);
          setMaskLayer(layer);
      }
      setIsEditing(false);
  };

  const handleRemoveBase = () => {
      setUploadedBase(null);
      setDrawingLayer(null);
      setMaskImage(null);
      setMaskLayer(null);
  };

  useEffect(() => {
    if (latestItem && latestItem.id === activeJobIdRef.current) {
        setCurrentResult(latestItem as MaterialHistoryItem);
        if (latestItem.status === 'complete') {
            setGeneratedImages((latestItem as MaterialHistoryItem).resultImages || []);
            setActiveJobId(null);
        } else if (latestItem.status === 'failed') {
            setError(latestItem.error || "Failed");
            setActiveJobId(null);
        }
    }
  }, [latestItem]);

  const handleGenerate = useCallback(async () => {
    if (!uploadedBase || !uploadedMaterial) return;
    
    // --- Task Limit Check ---
    if (!checkAndReserveSlot('material-lab', isVip)) return;

    // Concurrent: Create new controller
    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);

    setError(null);
    setGeneratedImages([]); 
    setCurrentResult(null);

    setActiveJobId(id);

    const newItem: MaterialHistoryItem = {
        id,
        type: 'material-lab',
        timestamp: Date.now(),
        baseImage: uploadedBase,
        materialImage: uploadedMaterial,
        maskImage: maskImage || undefined,
        scale,
        resultImages: [],
        quality,
        status: 'processing'
    };
    onAddHistoryItem(newItem);
    
    startTask('material-lab');

    const accumulatedImages: string[] = [];

    generateMaterialTransfer(
        uploadedBase,
        uploadedMaterial,
        scale,
        imageCount,
        quality,
        maskImage,
        controller.signal,
        isVip,
        (url) => {
            accumulatedImages.push(url);
            onUpdateHistoryItem(id, { resultImages: [...accumulatedImages] });
        }
    )
        .then(results => {
             const duration = Date.now() - newItem.timestamp;
             const isRead = isMounted.current;
             onUpdateHistoryItem(id, {
                 status: 'complete',
                 resultImages: results,
                 duration,
                 isRead
             });
             refreshBalance();
             if (activeJobIdRef.current !== id) {
                 showToast(language === 'zh' ? "后台材质任务已完成！" : "Material task completed!", "success");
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
            finishTask('material-lab');
        });

  }, [uploadedBase, uploadedMaterial, scale, imageCount, quality, isVip, maskImage, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, language, checkAndReserveSlot, startTask, finishTask]);

  const handleUpscale = useCallback(async (imageSrc: string, targetQuality: 'hd' | 'uhd') => {
      // --- Task Limit Check ---
      if (!checkAndReserveSlot('material-lab', isVip)) return;

      // Concurrent Upscale
      const controller = new AbortController();
      const id = crypto.randomUUID();
      runningTasks.current.set(id, controller);

      setActiveJobId(id);
      setError(null);

      const newItem: MaterialHistoryItem = {
          id,
          type: 'material-lab',
          timestamp: Date.now(),
          baseImage: uploadedBase || imageSrc,
          materialImage: uploadedMaterial || imageSrc,
          maskImage: maskImage || undefined,
          scale: scale,
          resultImages: [],
          quality: targetQuality,
          status: 'processing'
      };
      
      onAddHistoryItem(newItem);
      setCurrentResult(null);
      
      startTask('material-lab');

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
          finishTask('material-lab');
      }
  }, [uploadedBase, uploadedMaterial, scale, maskImage, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, checkAndReserveSlot, startTask, finishTask, isVip]);

  const handleStop = useCallback(() => {
      if (activeJobId && runningTasks.current.has(activeJobId)) {
          runningTasks.current.get(activeJobId)?.abort();
          runningTasks.current.delete(activeJobId);
          onUpdateHistoryItem(activeJobId, { status: 'failed', error: 'Cancelled' });
      }
  }, [activeJobId, onUpdateHistoryItem]);

  const isProcessing = activeJobId !== null;
  const processingStartTime = activeJobId && latestItem?.id === activeJobId ? latestItem.timestamp : undefined;

  return (
    <ViewLayout
        sidebar={
            <MaterialSidebar
                language={language}
                uploadedBase={uploadedBase}
                onBaseUpload={handleBaseUpload}
                onRemoveBase={handleRemoveBase}
                onCropBase={() => { if(uploadedBase) { setImageToCrop({src: uploadedBase, type: 'base'}); setIsCropping(true); } }}
                onBaseZoom={() => uploadedBase && setModalState({ images: [uploadedBase], index: 0 })}
                
                onEditBase={openEditor}
                maskImage={maskImage}

                uploadedMaterial={uploadedMaterial}
                onMaterialUpload={handleMaterialUpload}
                onRemoveMaterial={() => setUploadedMaterial(null)}
                onCropMaterial={() => { if(uploadedMaterial) { setImageToCrop({src: uploadedMaterial, type: 'material'}); setIsCropping(true); } }}
                onMaterialZoom={() => uploadedMaterial && setModalState({ images: [uploadedMaterial], index: 0 })}
                
                scale={scale}
                setScale={setScale}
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
        resultTitle={t.material.title}
        resultCountBadge={currentResult && !isProcessing && (
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-full border border-green-200 dark:border-green-800">
                    {t.imageCountLabel} {(currentResult.resultImages || []).length}
                </span>
                {(currentResult.resultImages || []).length > 0 && (
                    <DownloadButton 
                        images={currentResult.resultImages || []} 
                        prefix="vogue-material" 
                        label={t.downloadAll} 
                    />
                )}
            </div>
        )}
        resultContent={
            <MaterialResults
                language={language}
                isProcessing={isProcessing}
                generatedImages={generatedImages}
                currentResult={currentResult}
                startTime={processingStartTime}
                imageCount={imageCount}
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
             typeFilter="material-lab"
             onSelect={(item) => {
                if(item.type === 'material-lab') {
                  setUploadedBase(item.baseImage);
                  setUploadedMaterial(item.materialImage);
                  // Restore mask
                  setMaskImage(item.maskImage || null);
                  // Clear active edit layers since we don't store them in history history items, just the composite result used
                  setDrawingLayer(null);
                  setMaskLayer(null);

                  setGeneratedImages(item.resultImages || []);
                  if (item.scale) setScale(item.scale);
                  if (item.quality) setQuality(item.quality);
                  
                  if (item.status === 'processing') {
                      setActiveJobId(item.id);
                      setCurrentResult(item as MaterialHistoryItem);
                  } else {
                      setCurrentResult(item as MaterialHistoryItem);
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
                {isEditing && uploadedBase && (
                    <ImageEditor 
                        imageSrc={uploadedBase} 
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
                        altText="Material Result" 
                        originalImage={uploadedBase}
                        onClose={() => setModalState(null)} 
                    />
                )}
            </>
        }
    />
  );
};
