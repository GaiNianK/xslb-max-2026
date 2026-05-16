
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, LightingType, HistoryItem, BackgroundChangeHistoryItem, ImageQuality } from '../types';
import { generateBackgroundChange, upscaleImage } from '../services/geminiService';
import { checkCustomApiBalance } from '../services/customApiService';
import { ImageCropper } from './ImageCropper';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageModal } from './ImageModal';
import { HistoryPanel } from './HistoryPanel';
import { BackgroundChangeSidebar } from './BackgroundChangeSidebar';
import { BackgroundChangeResults } from './BackgroundChangeResults';
import { translations } from '../utils/translations';
import { useJobPoller } from '../hooks/useJobPoller';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { DownloadButton } from './DownloadButton';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';

interface BackgroundChangeViewProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

export const BackgroundChangeView: React.FC<BackgroundChangeViewProps> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('background-change') || {};

  // Concurrency: Store controllers for all running tasks
  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  const [uploadedPerson, setUploadedPerson] = useState<string | null>(() => draft.uploadedPerson || null);
  const [uploadedBackground, setUploadedBackground] = useState<string | null>(() => draft.uploadedBackground || null);
  const [selectedLighting, setSelectedLighting] = useState<LightingType>(() => draft.selectedLighting || 'Natural');
  const [selectedPresetPrompt, setSelectedPresetPrompt] = useState<string | null>(() => draft.selectedPresetPrompt || null);
  const [imageCount, setImageCount] = useState<number>(() => draft.imageCount || 1);
  const [quality, setQuality] = useState<ImageQuality>(() => draft.quality || 'standard');
  const [isVip, setIsVip] = useState(() => draft.isVip || false);
  
  const [currentResult, setCurrentResult] = useState<BackgroundChangeHistoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const { latestItem } = useJobPoller(history, activeJobId);
  
  // Sync ref
  useEffect(() => {
      activeJobIdRef.current = activeJobId;
  }, [activeJobId]);

  const [modalState, setModalState] = useState<{images: string[], index: number} | null>(null);
  const [imageToCrop, setImageToCrop] = useState<{src: string, type: 'person' | 'bg'} | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  const stateRef = useRef({ uploadedPerson, uploadedBackground, selectedLighting, selectedPresetPrompt, imageCount, quality, isVip });
  useEffect(() => {
      stateRef.current = { uploadedPerson, uploadedBackground, selectedLighting, selectedPresetPrompt, imageCount, quality, isVip };
  }, [uploadedPerson, uploadedBackground, selectedLighting, selectedPresetPrompt, imageCount, quality, isVip]);

  useEffect(() => {
      return () => saveDraft('background-change', stateRef.current);
  }, [saveDraft]);

  // Listen for draft reload events
  useEffect(() => {
      const handleDraftLoad = (e: Event) => {
          const customEvent = e as CustomEvent;
          if (customEvent.detail?.view === 'background-change') {
              const d = getDraft('background-change');
              if (d) {
                  if (d.uploadedPerson !== undefined) setUploadedPerson(d.uploadedPerson);
                  if (d.uploadedBackground !== undefined) setUploadedBackground(d.uploadedBackground);
              }
          }
      };
      window.addEventListener('vogue-load-draft', handleDraftLoad);
      return () => window.removeEventListener('vogue-load-draft', handleDraftLoad);
  }, [getDraft]);

  const handlePersonUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedPerson(reader.result as string);
      setCurrentResult(null);
      setActiveJobId(null);
    };
    reader.readAsDataURL(file);
  };

  const handleBackgroundUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedBackground(reader.result as string);
      setSelectedPresetPrompt(null);
      setCurrentResult(null);
      setActiveJobId(null);
    };
    reader.readAsDataURL(file);
  };

  const handlePresetSelect = (prompt: string) => {
      if (uploadedBackground) return;
      setSelectedPresetPrompt(prompt);
      setUploadedBackground(null);
  };

  const { dragHandlers: personDragHandlers } = useDragAndDrop(handlePersonUpload);
  const { dragHandlers: bgDragHandlers } = useDragAndDrop(handleBackgroundUpload);

  const handleCropComplete = (croppedImage: string) => {
    if (imageToCrop?.type === 'person') {
        setUploadedPerson(croppedImage);
    } else if (imageToCrop?.type === 'bg') {
        setUploadedBackground(croppedImage);
    }
    setIsCropping(false);
    setImageToCrop(null);
  };

  useEffect(() => {
    if (latestItem && latestItem.id === activeJobIdRef.current) {
        setCurrentResult(latestItem as BackgroundChangeHistoryItem);
        if (latestItem.status === 'complete') {
            setActiveJobId(null);
        } else if (latestItem.status === 'failed') {
            setError(latestItem.error || "Failed");
            setActiveJobId(null);
        }
    }
  }, [latestItem]);

  const handleGenerate = useCallback(async () => {
    if (!uploadedPerson || (!uploadedBackground && !selectedPresetPrompt)) return;
    
    // --- Task Limit Check ---
    if (!checkAndReserveSlot('background-change', isVip)) return;

    // Concurrent: Create new controller
    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);

    setError(null);
    setCurrentResult(null);
    
    // Credit check...

    const currentPerson = uploadedPerson;
    const isPreset = !!selectedPresetPrompt;
    const bgInput = isPreset ? selectedPresetPrompt! : uploadedBackground!;
    
    const currentLighting = selectedLighting;
    const currentCount = imageCount;
    const currentQuality = quality;
    const currentVip = isVip;

    setActiveJobId(id);

    const newItem: BackgroundChangeHistoryItem = {
        id,
        type: 'background-change',
        timestamp: Date.now(),
        personImage: currentPerson,
        backgroundImage: !isPreset ? bgInput : undefined,
        backgroundPrompt: isPreset ? bgInput : undefined,
        lighting: currentLighting,
        resultImages: [],
        quality: currentQuality,
        status: 'processing'
    };
    onAddHistoryItem(newItem);
    
    startTask('background-change');

    const accumulatedImages: string[] = [];

    generateBackgroundChange(currentPerson, bgInput, isPreset, currentLighting, currentCount, currentQuality, controller.signal, currentVip, (url) => {
        accumulatedImages.push(url);
        onUpdateHistoryItem(id, { resultImages: [...accumulatedImages] });
    })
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
                 showToast(language === 'zh' ? "后台场景任务已完成！" : "Background task completed!", "success");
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
                     showToast(language === 'zh' ? "后台任务失败" : "Task failed", "error");
                 }
             }
        })
        .finally(() => {
            runningTasks.current.delete(id);
            finishTask('background-change');
        });

  }, [uploadedPerson, uploadedBackground, selectedPresetPrompt, selectedLighting, imageCount, quality, isVip, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, language, checkAndReserveSlot, startTask, finishTask]);

  const handleUpscale = useCallback(async (imageSrc: string, targetQuality: 'hd' | 'uhd') => {
      // --- Task Limit Check ---
      if (!checkAndReserveSlot('background-change', isVip)) return;

      // Concurrent Upscale
      const controller = new AbortController();
      const id = crypto.randomUUID();
      runningTasks.current.set(id, controller);

      setActiveJobId(id);
      setError(null);

      const newItem: BackgroundChangeHistoryItem = {
          id,
          type: 'background-change',
          timestamp: Date.now(),
          personImage: uploadedPerson || imageSrc,
          backgroundImage: uploadedBackground || undefined,
          backgroundPrompt: selectedPresetPrompt || undefined,
          lighting: selectedLighting,
          resultImages: [],
          quality: targetQuality,
          status: 'processing'
      };
      
      onAddHistoryItem(newItem);
      setCurrentResult(null);
      
      startTask('background-change');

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
          finishTask('background-change');
      }
  }, [uploadedPerson, uploadedBackground, selectedPresetPrompt, selectedLighting, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, checkAndReserveSlot, startTask, finishTask, isVip]);

  const handleStop = useCallback(() => {
      if (activeJobId && runningTasks.current.has(activeJobId)) {
          runningTasks.current.get(activeJobId)?.abort();
          runningTasks.current.delete(activeJobId);
          onUpdateHistoryItem(activeJobId, { status: 'failed', error: 'Cancelled' });
      }
  }, [activeJobId, onUpdateHistoryItem]);

  const canGenerate = !!uploadedPerson && (!!uploadedBackground || !!selectedPresetPrompt);
  const isProcessing = activeJobId !== null;
  const processingStartTime = activeJobId && latestItem?.id === activeJobId ? latestItem.timestamp : undefined;

  return (
    <ViewLayout 
        sidebar={
            <BackgroundChangeSidebar 
                language={language}
                uploadedPerson={uploadedPerson}
                onPersonUpload={handlePersonUpload}
                onRemovePerson={() => setUploadedPerson(null)}
                onCropPerson={() => { if(uploadedPerson) { setImageToCrop({src: uploadedPerson, type: 'person'}); setIsCropping(true); } }}
                onPersonZoom={() => { if(uploadedPerson) setModalState({ images: [uploadedPerson], index: 0 }); }}
                
                uploadedBackground={uploadedBackground}
                onBackgroundUpload={handleBackgroundUpload}
                onRemoveBackground={() => { setUploadedBackground(null); setSelectedPresetPrompt(null); }}
                onCropBackground={() => { if(uploadedBackground) { setImageToCrop({src: uploadedBackground, type: 'bg'}); setIsCropping(true); } }}
                onBackgroundZoom={() => { if(uploadedBackground) setModalState({ images: [uploadedBackground], index: 0 }); }}
                
                selectedPresetPrompt={selectedPresetPrompt}
                onPresetSelect={handlePresetSelect}
                
                selectedLighting={selectedLighting}
                setSelectedLighting={setSelectedLighting}
                
                imageCount={imageCount}
                setImageCount={setImageCount}
                quality={quality}
                setQuality={setQuality}
                isVip={isVip}
                setIsVip={setIsVip}
                
                isProcessing={isProcessing}
                canGenerate={canGenerate}
                onGenerate={handleGenerate}
                onStop={handleStop}
                error={error}
                
                personDragHandlers={personDragHandlers}
                bgDragHandlers={bgDragHandlers}
            />
        }
        resultTitle={translations[language].bgChangeTitle}
        resultCountBadge={currentResult && !isProcessing && (
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-full border border-green-200 dark:border-green-800">
                    {translations[language].imageCountLabel} {(currentResult.resultImages || []).length}
                </span>
                {(currentResult.resultImages || []).length > 0 && (
                    <DownloadButton 
                        images={currentResult.resultImages || []} 
                        prefix="vogue-bg" 
                        label={translations[language].downloadAll} 
                    />
                )}
            </div>
        )}
        resultContent={
            <BackgroundChangeResults
                language={language}
                isProcessing={isProcessing}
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
              typeFilter="background-change"
              onSelect={(item) => {
                  if (item.type === 'background-change') {
                      setUploadedPerson(item.personImage);
                      if (item.backgroundImage) {
                          setUploadedBackground(item.backgroundImage);
                          setSelectedPresetPrompt(null);
                      } else if (item.backgroundPrompt) {
                          setSelectedPresetPrompt(item.backgroundPrompt);
                          setUploadedBackground(null);
                      }
                      setSelectedLighting(item.lighting);
                      if (item.quality) setQuality(item.quality);
                      
                      if (item.status === 'processing') {
                          setActiveJobId(item.id);
                          setCurrentResult(item as BackgroundChangeHistoryItem);
                      } else if (item.status === 'complete') {
                          setCurrentResult(item as BackgroundChangeHistoryItem);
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
