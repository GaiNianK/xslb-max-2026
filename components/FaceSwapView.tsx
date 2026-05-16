
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, HistoryItem, FaceSwapHistoryItem, ImageQuality } from '../types';
import { generateFaceSwap, upscaleImage } from '../services/imageService';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageCropper } from './ImageCropper';
import { ImageModal } from './ImageModal';
import { ImageEditor } from './ImageEditor';
import { HistoryPanel } from './HistoryPanel';
import { FaceSwapSidebar } from './FaceSwapSidebar';
import { FaceSwapResults } from './FaceSwapResults';
import { useJobPoller } from '../hooks/useJobPoller';
import { translations } from '../utils/translations';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { DownloadButton } from './DownloadButton';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';

interface FaceSwapViewProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

export const FaceSwapView: React.FC<FaceSwapViewProps> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const t = translations[language];
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('face-swap') || {};

  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  const [targetBodyImage, setTargetBodyImage] = useState<string | null>(() => draft.targetBodyImage || null);
  const [sourceFaceImage, setSourceFaceImage] = useState<string | null>(() => draft.sourceFaceImage || null);
  
  // Masking State
  const [maskImage, setMaskImage] = useState<string | null>(() => draft.maskImage || null);
  const [maskLayer, setMaskLayer] = useState<string | null>(() => draft.maskLayer || null);
  const [drawingLayer, setDrawingLayer] = useState<string | null>(() => draft.drawingLayer || null);
  const [isEditing, setIsEditing] = useState(false);
  const [editMode, setEditMode] = useState<'draw' | 'mask'>('mask');

  const [imageCount, setImageCount] = useState<number>(() => draft.imageCount || 1);
  const [quality, setQuality] = useState<ImageQuality>(() => draft.quality || 'standard');
  const [aspectRatio, setAspectRatio] = useState<string>(() => draft.aspectRatio || 'Auto'); // Default to Auto (Original)
  const [isVip, setIsVip] = useState(() => draft.isVip || false);

  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [currentResult, setCurrentResult] = useState<FaceSwapHistoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const { latestItem } = useJobPoller(history, activeJobId);

  useEffect(() => {
      activeJobIdRef.current = activeJobId;
  }, [activeJobId]);

  const [modalState, setModalState] = useState<{images: string[], index: number} | null>(null);
  const [imageToCrop, setImageToCrop] = useState<{src: string, type: 'body' | 'face'} | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  const stateRef = useRef({ targetBodyImage, sourceFaceImage, imageCount, quality, isVip, maskImage, maskLayer, drawingLayer, aspectRatio });
  useEffect(() => {
      stateRef.current = { targetBodyImage, sourceFaceImage, imageCount, quality, isVip, maskImage, maskLayer, drawingLayer, aspectRatio };
  }, [targetBodyImage, sourceFaceImage, imageCount, quality, isVip, maskImage, maskLayer, drawingLayer, aspectRatio]);

  useEffect(() => {
      return () => saveDraft('face-swap', stateRef.current);
  }, [saveDraft]);

  useEffect(() => {
      const handleDraftLoad = (e: Event) => {
          const customEvent = e as CustomEvent;
          if (customEvent.detail?.view === 'face-swap') {
              const d = getDraft('face-swap');
              if (d) {
                  if (d.targetBodyImage !== undefined) setTargetBodyImage(d.targetBodyImage);
                  if (d.sourceFaceImage !== undefined) setSourceFaceImage(d.sourceFaceImage);
                  if (d.maskImage !== undefined) setMaskImage(d.maskImage);
                  if (d.aspectRatio !== undefined) setAspectRatio(d.aspectRatio);
              }
          }
      };
      window.addEventListener('vogue-load-draft', handleDraftLoad);
      return () => window.removeEventListener('vogue-load-draft', handleDraftLoad);
  }, [getDraft]);

  const handleBodyUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setTargetBodyImage(reader.result as string);
      setGeneratedImages([]);
      setCurrentResult(null);
      setError(null);
      setActiveJobId(null);
      // Reset mask on new upload
      setMaskImage(null);
      setMaskLayer(null);
      setDrawingLayer(null);
    };
    reader.readAsDataURL(file);
  };

  const handleFaceUpload = (fileOrStr: File | string) => {
    if (typeof fileOrStr === 'string') {
        setSourceFaceImage(fileOrStr);
        setGeneratedImages([]);
        setCurrentResult(null);
        setError(null);
        setActiveJobId(null);
        return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setSourceFaceImage(reader.result as string);
      setGeneratedImages([]);
      setCurrentResult(null);
      setError(null);
      setActiveJobId(null);
    };
    reader.readAsDataURL(fileOrStr);
  };

  const handleCropComplete = (croppedImage: string) => {
    if (imageToCrop?.type === 'body') {
        setTargetBodyImage(croppedImage);
        // Clear masks on crop
        setMaskImage(null);
        setMaskLayer(null);
        setDrawingLayer(null);
    }
    if (imageToCrop?.type === 'face') setSourceFaceImage(croppedImage);
    setIsCropping(false);
    setImageToCrop(null);
  };

  // Editor Handlers
  const openEditor = (mode: 'draw' | 'mask') => {
      if (targetBodyImage) {
          setEditMode(mode);
          setIsEditing(true);
      }
  };

  const handleEditorSave = (composite: string, layer: string) => {
      if (editMode === 'draw') {
          setTargetBodyImage(composite);
          setDrawingLayer(layer);
      } else {
          setMaskImage(composite);
          setMaskLayer(layer);
      }
      setIsEditing(false);
  };

  useEffect(() => {
    if (latestItem && latestItem.id === activeJobIdRef.current) {
        setCurrentResult(latestItem as FaceSwapHistoryItem);
        if (latestItem.status === 'complete') {
            setGeneratedImages((latestItem as FaceSwapHistoryItem).resultImages || []);
            setActiveJobId(null);
        } else if (latestItem.status === 'failed') {
            setError(latestItem.error || "Failed");
            setActiveJobId(null);
        }
    }
  }, [latestItem]);

  const handleGenerate = useCallback(async () => {
    if (!targetBodyImage || !sourceFaceImage) return;
    
    if (!checkAndReserveSlot('face-swap', isVip)) return;

    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);

    setError(null);
    setGeneratedImages([]); 
    setCurrentResult(null);

    setActiveJobId(id);

    const newItem: FaceSwapHistoryItem = {
        id,
        type: 'face-swap',
        timestamp: Date.now(),
        targetBodyImage,
        sourceFaceImage,
        quality,
        aspectRatio, // Save selected ratio
        resultImages: [],
        status: 'processing'
    };
    onAddHistoryItem(newItem);
    
    startTask('face-swap');

    const accumulatedImages: string[] = [];

    generateFaceSwap(
        targetBodyImage,
        sourceFaceImage,
        imageCount,
        quality,
        maskImage,
        controller.signal,
        isVip,
        aspectRatio, // Pass to service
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
                 showToast(language === 'zh' ? "后台换脸任务已完成！" : "Face swap task completed!", "success");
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
            finishTask('face-swap');
        });

  }, [targetBodyImage, sourceFaceImage, imageCount, quality, isVip, maskImage, aspectRatio, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, language, checkAndReserveSlot, startTask, finishTask]);

  const handleUpscale = useCallback(async (imageSrc: string, targetQuality: 'hd' | 'uhd') => {
      if (!checkAndReserveSlot('face-swap', isVip)) return;

      const controller = new AbortController();
      const id = crypto.randomUUID();
      runningTasks.current.set(id, controller);

      setActiveJobId(id);
      setError(null);

      const newItem: FaceSwapHistoryItem = {
          id,
          type: 'face-swap',
          timestamp: Date.now(),
          targetBodyImage: targetBodyImage || imageSrc,
          sourceFaceImage: sourceFaceImage || imageSrc,
          resultImages: [],
          quality: targetQuality,
          aspectRatio, // Keep existing ratio for upscale context
          status: 'processing'
      };
      
      onAddHistoryItem(newItem);
      setCurrentResult(null);
      
      startTask('face-swap');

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
          finishTask('face-swap');
      }
  }, [targetBodyImage, sourceFaceImage, aspectRatio, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, checkAndReserveSlot, startTask, finishTask, isVip]);

  const handleStop = useCallback(() => {
      if (activeJobId && runningTasks.current.has(activeJobId)) {
          runningTasks.current.get(activeJobId)?.abort();
          runningTasks.current.delete(activeJobId);
          onUpdateHistoryItem(activeJobId, { status: 'failed', error: 'Cancelled' });
      }
  }, [activeJobId, onUpdateHistoryItem]);

  const isProcessing = activeJobId !== null;
  const processingStartTime = activeJobId && latestItem?.id === activeJobId ? latestItem.timestamp : undefined;

  // Guide data structure manual construction or rely on translations if updated
  const guideData = t.faceSwap?.guideTitle ? {
      title: t.faceSwap.guideTitle,
      subtitle: t.faceSwap.guideSubtitle,
      introductionTitle: t.faceSwap.guideIntroTitle,
      introduction: t.faceSwap.guideIntro,
      benefitsTitle: t.faceSwap.guideBenefitsTitle,
      benefits: t.faceSwap.guideBenefits,
      stepsTitle: t.faceSwap.guideStepsTitle,
      steps: t.faceSwap.guideSteps
  } : undefined;

  return (
    <ViewLayout
        sidebar={
            <FaceSwapSidebar
                language={language}
                targetBodyImage={targetBodyImage}
                onBodyUpload={handleBodyUpload}
                onRemoveBody={() => { setTargetBodyImage(null); setMaskImage(null); setMaskLayer(null); }}
                onCropBody={() => { if(targetBodyImage) { setImageToCrop({src: targetBodyImage, type: 'body'}); setIsCropping(true); } }}
                onBodyZoom={() => targetBodyImage && setModalState({ images: [targetBodyImage], index: 0 })}
                
                onEditBody={openEditor}
                maskImage={maskImage}

                sourceFaceImage={sourceFaceImage}
                onFaceUpload={handleFaceUpload}
                onRemoveFace={() => setSourceFaceImage(null)}
                onCropFace={() => { if(sourceFaceImage) { setImageToCrop({src: sourceFaceImage, type: 'face'}); setIsCropping(true); } }}
                onFaceZoom={() => sourceFaceImage && setModalState({ images: [sourceFaceImage], index: 0 })}
                
                aspectRatio={aspectRatio}
                setAspectRatio={setAspectRatio}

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
        resultTitle={t.faceSwapTitle}
        resultCountBadge={currentResult && !isProcessing && (
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-full border border-green-200 dark:border-green-800">
                    {t.imageCountLabel} {(currentResult.resultImages || []).length}
                </span>
                {(currentResult.resultImages || []).length > 0 && (
                    <DownloadButton 
                        images={currentResult.resultImages || []} 
                        prefix="vogue-face" 
                        label={t.downloadAll} 
                    />
                )}
            </div>
        )}
        resultContent={
            <FaceSwapResults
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
             typeFilter="face-swap"
             onSelect={(item) => {
                if(item.type === 'face-swap') {
                  setTargetBodyImage(item.targetBodyImage);
                  setSourceFaceImage(item.sourceFaceImage);
                  setGeneratedImages(item.resultImages || []);
                  if (item.quality) setQuality(item.quality);
                  if (item.aspectRatio) setAspectRatio(item.aspectRatio);
                  
                  // Restore mask logic
                  setMaskImage(null);
                  setMaskLayer(null);
                  
                  if (item.status === 'processing') {
                      setActiveJobId(item.id);
                      setCurrentResult(item as FaceSwapHistoryItem);
                  } else {
                      setCurrentResult(item as FaceSwapHistoryItem);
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
                {isEditing && targetBodyImage && (
                    <ImageEditor 
                        imageSrc={targetBodyImage} 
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
                        altText="Face Swap Result" 
                        originalImage={targetBodyImage}
                        onClose={() => setModalState(null)} 
                    />
                )}
            </>
        }
    />
  );
};
