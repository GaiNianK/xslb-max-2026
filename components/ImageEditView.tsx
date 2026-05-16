
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, HistoryItem, ImageEditHistoryItem, ImageQuality } from '../types';
import { generateImageEdit, upscaleImage } from '../services/imageService';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageCropper } from './ImageCropper';
import { ImageModal } from './ImageModal';
import { ImageEditor } from './ImageEditor';
import { HistoryPanel } from './HistoryPanel';
import { ImageEditSidebar } from './ImageEditSidebar';
import { ImageEditResults } from './ImageEditResults';
import { useJobPoller } from '../hooks/useJobPoller';
import { translations } from '../utils/translations';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';
import { DownloadButton } from './DownloadButton';

interface ImageEditViewProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

export const ImageEditView: React.FC<ImageEditViewProps> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const t = translations[language];
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('image-edit') || {};

  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  const [uploadedBase, setUploadedBase] = useState<string | null>(() => draft.uploadedBase || null);
  const [referenceImages, setReferenceImages] = useState<string[]>(() => draft.referenceImages || []);
  const [prompt, setPrompt] = useState<string>(() => draft.prompt || '');
  
  // Editor State
  const [drawingLayer, setDrawingLayer] = useState<string | null>(() => draft.drawingLayer || null);
  const [maskImage, setMaskImage] = useState<string | null>(() => draft.maskImage || null);
  const [maskLayer, setMaskLayer] = useState<string | null>(() => draft.maskLayer || null);
  const [isEditing, setIsEditing] = useState(false);
  const [editMode, setEditMode] = useState<'draw' | 'mask'>('draw');
  
  const [imageCount, setImageCount] = useState<number>(() => draft.imageCount || 1);
  const [quality, setQuality] = useState<ImageQuality>(() => draft.quality || 'hd');
  const [isVip, setIsVip] = useState(() => draft.isVip || false);

  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [currentResult, setCurrentResult] = useState<ImageEditHistoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const { latestItem } = useJobPoller(history, activeJobId);

  useEffect(() => { activeJobIdRef.current = activeJobId; }, [activeJobId]);

  const [modalState, setModalState] = useState<{images: string[], index: number} | null>(null);
  const [imageToCrop, setImageToCrop] = useState<{src: string, type: 'base' | 'ref', index?: number} | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  const stateRef = useRef({ 
      uploadedBase, referenceImages, prompt, imageCount, quality, isVip,
      drawingLayer, maskImage, maskLayer
  });
  
  useEffect(() => {
      stateRef.current = { 
          uploadedBase, referenceImages, prompt, imageCount, quality, isVip,
          drawingLayer, maskImage, maskLayer
      };
  }, [uploadedBase, referenceImages, prompt, imageCount, quality, isVip, drawingLayer, maskImage, maskLayer]);

  useEffect(() => {
      return () => saveDraft('image-edit', stateRef.current);
  }, [saveDraft]);

  // Draft listener
  useEffect(() => {
      const handleDraftLoad = (e: Event) => {
          const customEvent = e as CustomEvent;
          if (customEvent.detail?.view === 'image-edit') {
              const d = getDraft('image-edit');
              if (d) {
                  if (d.uploadedBase !== undefined) setUploadedBase(d.uploadedBase);
                  if (d.referenceImages !== undefined) setReferenceImages(d.referenceImages);
                  if (d.maskImage !== undefined) setMaskImage(d.maskImage);
                  if (d.prompt !== undefined) setPrompt(d.prompt);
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
      setDrawingLayer(null);
      setMaskImage(null);
      setMaskLayer(null);
    };
    reader.readAsDataURL(file);
  };

  const handleRefUpload = (file: File, index: number) => {
    const reader = new FileReader();
    reader.onloadend = () => {
        setReferenceImages(prev => {
            const newArr = [...prev];
            while(newArr.length <= index) newArr.push("");
            newArr[index] = reader.result as string;
            return newArr;
        });
    };
    reader.readAsDataURL(file);
  };

  const handleRefRemove = (index: number) => {
      setReferenceImages(prev => {
          const newArr = [...prev];
          newArr[index] = "";
          return newArr;
      });
  };

  const handleCropComplete = (croppedImage: string) => {
    if (imageToCrop?.type === 'base') {
        setUploadedBase(croppedImage);
        setDrawingLayer(null);
        setMaskImage(null);
        setMaskLayer(null);
    }
    if (imageToCrop?.type === 'ref' && typeof imageToCrop.index === 'number') {
        setReferenceImages(prev => {
            const newArr = [...prev];
            newArr[imageToCrop.index!] = croppedImage;
            return newArr;
        });
    }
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
          setUploadedBase(composite);
          setDrawingLayer(layer);
      } else {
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
        setCurrentResult(latestItem as ImageEditHistoryItem);
        if (latestItem.status === 'complete') {
            setGeneratedImages((latestItem as ImageEditHistoryItem).resultImages || []);
            setActiveJobId(null);
        } else if (latestItem.status === 'failed') {
            setError(latestItem.error || "Failed");
            setActiveJobId(null);
        }
    }
  }, [latestItem]);

  const handleGenerate = useCallback(async () => {
    if (!uploadedBase || !prompt.trim()) return;
    
    if (!checkAndReserveSlot('image-edit', isVip)) return;

    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);

    setError(null);
    setGeneratedImages([]); 
    setCurrentResult(null);

    setActiveJobId(id);

    const validRefs = referenceImages.filter(img => img && img.length > 0);

    const newItem: ImageEditHistoryItem = {
        id,
        type: 'image-edit',
        timestamp: Date.now(),
        originalImage: uploadedBase,
        maskImage: maskImage || undefined,
        referenceImages: validRefs,
        prompt: prompt,
        resultImages: [],
        quality,
        status: 'processing'
    };
    onAddHistoryItem(newItem);
    
    startTask('image-edit');

    const accumulatedImages: string[] = [];

    generateImageEdit(
        uploadedBase,
        maskImage,
        validRefs,
        prompt,
        imageCount,
        quality,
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
                 showToast(language === 'zh' ? "修图任务已完成！" : "Edit task completed!", "success");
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
                     showToast(language === 'zh' ? "修图任务失败" : "Edit task failed", "error");
                 }
             }
        })
        .finally(() => {
            runningTasks.current.delete(id);
            finishTask('image-edit');
        });

  }, [uploadedBase, maskImage, referenceImages, prompt, imageCount, quality, isVip, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, language, checkAndReserveSlot, startTask, finishTask]);

  const handleUpscale = useCallback(async (imageSrc: string, targetQuality: 'hd' | 'uhd') => {
      if (!checkAndReserveSlot('image-edit', isVip)) return;

      const controller = new AbortController();
      const id = crypto.randomUUID();
      runningTasks.current.set(id, controller);

      setActiveJobId(id);
      setError(null);

      const validRefs = referenceImages.filter(img => img && img.length > 0);

      const newItem: ImageEditHistoryItem = {
          id,
          type: 'image-edit',
          timestamp: Date.now(),
          originalImage: uploadedBase || imageSrc,
          maskImage: maskImage || undefined,
          referenceImages: validRefs,
          prompt: prompt,
          resultImages: [],
          quality: targetQuality,
          status: 'processing'
      };
      
      onAddHistoryItem(newItem);
      setCurrentResult(null);
      
      startTask('image-edit');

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
          finishTask('image-edit');
      }
  }, [uploadedBase, maskImage, referenceImages, prompt, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, checkAndReserveSlot, startTask, finishTask, isVip]);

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
            <ImageEditSidebar
                language={language}
                uploadedBase={uploadedBase}
                onBaseUpload={handleBaseUpload}
                onRemoveBase={handleRemoveBase}
                onCropBase={() => { if(uploadedBase) { setImageToCrop({src: uploadedBase, type: 'base'}); setIsCropping(true); } }}
                onBaseZoom={() => uploadedBase && setModalState({ images: [uploadedBase], index: 0 })}
                
                onEditBase={openEditor}
                maskImage={maskImage}

                referenceImages={referenceImages}
                onRefUpload={handleRefUpload}
                onRemoveRef={handleRefRemove}
                onRefCrop={(src, idx) => { setImageToCrop({src, type: 'ref', index: idx}); setIsCropping(true); }}
                onRefZoom={(src, idx) => setModalState({ images: referenceImages.filter(Boolean), index: idx })}
                
                prompt={prompt}
                setPrompt={setPrompt}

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
        resultTitle={t.imageEditTitle}
        resultCountBadge={currentResult && !isProcessing && (
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-full border border-green-200 dark:border-green-800">
                    {t.imageCountLabel} {(currentResult.resultImages || []).length}
                </span>
                {(currentResult.resultImages || []).length > 0 && (
                    <DownloadButton 
                        images={currentResult.resultImages || []} 
                        prefix="vogue-edit" 
                        label={t.downloadAll} 
                    />
                )}
            </div>
        )}
        resultContent={
            <ImageEditResults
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
             typeFilter="image-edit"
             onSelect={(item) => {
                if(item.type === 'image-edit') {
                  setUploadedBase(item.originalImage);
                  setMaskImage(item.maskImage || null);
                  // Clear active edit layers since we don't store them in history
                  setDrawingLayer(null);
                  setMaskLayer(null);
                  
                  if (item.referenceImages) setReferenceImages(item.referenceImages);
                  setPrompt(item.prompt);

                  setGeneratedImages(item.resultImages || []);
                  if (item.quality) setQuality(item.quality);
                  
                  if (item.status === 'processing') {
                      setActiveJobId(item.id);
                      setCurrentResult(item as ImageEditHistoryItem);
                  } else {
                      setCurrentResult(item as ImageEditHistoryItem);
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
                        altText="Edit Result" 
                        originalImage={uploadedBase}
                        onClose={() => setModalState(null)} 
                    />
                )}
            </>
        }
    />
  );
};
