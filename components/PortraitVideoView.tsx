
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, HistoryItem, PortraitVideoHistoryItem, ImageQuality } from '../types';
import { generatePortraitVideo, generateExtensionPrompt } from '../services/geminiService';
import { createVisualPrompt } from '../utils/canvasUtils';
import { HistoryPanel } from './HistoryPanel';
import { PortraitVideoSidebar } from './PortraitVideoSidebar';
import { PortraitVideoResults } from './PortraitVideoResults';
import { VideoScriptModal } from './VideoScriptModal';
import { translations } from '../utils/translations';
import { useJobPoller } from '../hooks/useJobPoller';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';

interface PortraitVideoViewProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

export const PortraitVideoView: React.FC<PortraitVideoViewProps> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const t = translations[language];
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('portrait-video') || {};

  // Concurrency: Store controllers for all running tasks
  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  const [uploadedImages, setUploadedImages] = useState<string[]>(() => draft.uploadedImages || []);
  const [prompt, setPrompt] = useState(() => draft.prompt || '');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>(() => draft.aspectRatio || '16:9');
  const [quality, setQuality] = useState<ImageQuality>(() => draft.quality || 'standard');
  
  const [isScriptModalOpen, setIsScriptModalOpen] = useState(false);
  const [storyboardImage, setStoryboardImage] = useState<string | null>(() => draft.storyboardImage || null);

  const [currentResult, setCurrentResult] = useState<PortraitVideoHistoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const { latestItem } = useJobPoller(history, activeJobId);

  // Sync ref
  useEffect(() => {
      activeJobIdRef.current = activeJobId;
  }, [activeJobId]);

  const stateRef = useRef({ uploadedImages, prompt, aspectRatio, quality, storyboardImage });
  useEffect(() => {
      stateRef.current = { uploadedImages, prompt, aspectRatio, quality, storyboardImage };
  }, [uploadedImages, prompt, aspectRatio, quality, storyboardImage]);

  useEffect(() => {
      return () => saveDraft('portrait-video', stateRef.current);
  }, [saveDraft]);

  // Listen for draft reload events
  useEffect(() => {
      const handleDraftLoad = (e: Event) => {
          const customEvent = e as CustomEvent;
          if (customEvent.detail?.view === 'portrait-video') {
              const d = getDraft('portrait-video');
              if (d) {
                  if (d.uploadedImages !== undefined) setUploadedImages(d.uploadedImages);
              }
          }
      };
      window.addEventListener('vogue-load-draft', handleDraftLoad);
      return () => window.removeEventListener('vogue-load-draft', handleDraftLoad);
  }, [getDraft]);

  const handleImageUpload = (file: File, index: number) => {
    const reader = new FileReader();
    reader.onloadend = () => {
        setUploadedImages(prev => {
            const newArr = [...prev];
            // Ensure array has enough capacity to preserve index mapping
            while(newArr.length <= index) newArr.push("");
            newArr[index] = reader.result as string;
            return newArr; // DO NOT filter(Boolean) here to keep indexes intact
        });
        setStoryboardImage(null);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = (index: number) => {
      setUploadedImages(prev => {
          const newArr = [...prev];
          newArr[index] = "";
          return newArr;
      });
      setStoryboardImage(null);
  };

  const handleApplyScript = (generatedPrompt: string, productImage: string, storyboardImg: string | null) => {
      setPrompt(generatedPrompt);
      setUploadedImages([productImage]);
      setStoryboardImage(storyboardImg);
  };

  const handleExtendVideo = async (lastFrameImage: string, prevPrompt: string) => {
      setUploadedImages([lastFrameImage]);
      setStoryboardImage(null); 
      
      setPrompt(language === 'zh' 
        ? "正在提取上个视频的[人物特征]以保持面部一致性..." 
        : "Analyzing context & extracting character features for consistency...");
      
      setCurrentResult(null); 

      try {
          const newPrompt = await generateExtensionPrompt(prevPrompt, lastFrameImage, language);
          setPrompt(newPrompt);
      } catch (e) {
          console.error("Extension prompt generation failed", e);
          setPrompt(prevPrompt); 
      }
  };

  useEffect(() => {
    if (latestItem) {
        if (latestItem.type === 'portrait-video' && latestItem.status === 'processing' && latestItem.progress) {
            if (currentResult && currentResult.id === activeJobId) {
                setCurrentResult(prev => prev ? ({ ...prev, progress: latestItem.progress }) : null);
            } else if (!currentResult) {
                setCurrentResult(latestItem as PortraitVideoHistoryItem);
            }
        }

        if (latestItem.status === 'complete' && latestItem.type === 'portrait-video') {
            setCurrentResult(latestItem as PortraitVideoHistoryItem);
            setActiveJobId(null);
        } else if (latestItem.status === 'failed') {
            setError(latestItem.error || "Failed");
            setActiveJobId(null);
        }
    }
  }, [latestItem]);

  const handleGenerate = useCallback(async () => {
    const validImages = uploadedImages.filter(img => img && img.length > 0);
    if (validImages.length === 0) return;
    if (!prompt) return;
    
    // --- Task Limit Check ---
    if (!checkAndReserveSlot('portrait-video', false)) return;

    // Concurrent: Create new controller
    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);

    setError(null);
    setCurrentResult(null);

    setActiveJobId(id);

    let finalInputImage: string;
    let finalPrompt = prompt;
    
    try {
        if (storyboardImage && validImages[0]) {
            finalInputImage = await createVisualPrompt(validImages[0], storyboardImage);
            finalPrompt = `${prompt} (System Note: The input image is a composite. LEFT HALF: Reference Portrait. RIGHT HALF: Storyboard/Visual Guide. Generate a video of the person in the LEFT image performing the action described.)`;
        } else {
            finalInputImage = validImages[0];
        }
    } catch (e) {
        console.error("Image composition failed", e);
        setError("Failed to prepare image input");
        setActiveJobId(null);
        runningTasks.current.delete(id);
        return;
    }

    const newItem: PortraitVideoHistoryItem = {
        id,
        type: 'portrait-video',
        timestamp: Date.now(),
        prompt: prompt,
        inputImages: validImages,
        collagedImage: finalInputImage,
        aspectRatio: aspectRatio,
        quality: quality,
        status: 'processing',
        progress: 'Initializing...',
        isScriptMode: !!storyboardImage,
        storyboardImage: storyboardImage || undefined
    };
    onAddHistoryItem(newItem);
    setCurrentResult(newItem);
    
    startTask('portrait-video');

    generatePortraitVideo(
        finalPrompt, 
        finalInputImage, 
        aspectRatio, 
        quality,
        (progress) => {
            onUpdateHistoryItem(id, { progress });
            if (activeJobIdRef.current === id) {
                setCurrentResult(prev => prev ? ({ ...prev, progress }) : null);
            }
        },
        controller.signal
    )
        .then(videoUrl => {
             const duration = Date.now() - newItem.timestamp;
             const isRead = isMounted.current;
             onUpdateHistoryItem(id, {
                 status: 'complete',
                 videoUrl: videoUrl,
                 duration: duration,
                 progress: '100%',
                 isRead
             });
             refreshBalance();
             if (activeJobIdRef.current !== id) {
                 showToast(language === 'zh' ? "后台人像视频任务已完成！" : "Portrait video task completed!", "success");
             }
        })
        .catch(err => {
             if (err.name === 'AbortError') {
                 onUpdateHistoryItem(id, { status: 'failed', error: 'Cancelled' });
             } else {
                 console.error(err);
                 onUpdateHistoryItem(id, {
                     status: 'failed',
                     error: err instanceof Error ? err.message : 'Unknown error'
                 });
                 if (activeJobIdRef.current !== id) {
                     showToast(language === 'zh' ? "后台任务失败" : "Task failed", "error");
                 }
             }
        })
        .finally(() => {
            runningTasks.current.delete(id);
            finishTask('portrait-video');
        });

  }, [uploadedImages, storyboardImage, prompt, aspectRatio, quality, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, language, checkAndReserveSlot, startTask, finishTask]);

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
            <PortraitVideoSidebar
                language={language}
                uploadedImages={uploadedImages}
                storyboardImage={storyboardImage}
                onImageUpload={handleImageUpload}
                onRemoveImage={handleRemoveImage}
                prompt={prompt}
                setPrompt={setPrompt}
                aspectRatio={aspectRatio}
                setAspectRatio={setAspectRatio}
                quality={quality}
                setQuality={setQuality}
                isProcessing={isProcessing}
                onGenerate={handleGenerate}
                onStop={handleStop}
                onOpenScriptModal={() => setIsScriptModalOpen(true)}
                error={error}
            />
        }
        resultTitle={translations[language].navPortraitVideo}
        resultContent={
            <PortraitVideoResults
                language={language}
                isProcessing={isProcessing}
                currentResult={currentResult}
                startTime={processingStartTime}
                onExtendVideo={handleExtendVideo}
            />
        }
        historyPanel={
            <HistoryPanel 
                history={history} 
                onDelete={onDeleteHistory} 
                onUpdateHistoryItem={onUpdateHistoryItem}
                language={language} 
                typeFilter="portrait-video"
                onSelect={(item) => {
                    if (item.type === 'portrait-video') {
                        setUploadedImages(item.inputImages);
                        setPrompt(item.prompt);
                        setAspectRatio(item.aspectRatio);
                        if(item.quality) setQuality(item.quality);
                        
                        if (item.isScriptMode && item.storyboardImage) {
                            setStoryboardImage(item.storyboardImage);
                        } else {
                            setStoryboardImage(null);
                        }

                        if (item.status === 'processing') {
                            setActiveJobId(item.id);
                            setCurrentResult(item as PortraitVideoHistoryItem);
                        } else {
                            setCurrentResult(item as PortraitVideoHistoryItem);
                            setActiveJobId(null);
                        }
                    }
                }}
            />
        }
        modals={
            <>
                <VideoScriptModal 
                    isOpen={isScriptModalOpen}
                    onClose={() => setIsScriptModalOpen(false)}
                    language={language}
                    productImage={uploadedImages.find(img => img && img.length > 0) || null}
                    onApply={handleApplyScript}
                    mode="portrait"
                />
            </>
        }
    />
  );
};
