
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, HistoryItem, AIProductHistoryItem, AIProductMode, ProductReshootParams, ProductPosterParams, TextToImageParams, ImageQuality } from '../types';
import { generateProductExtraction, generateProductReshoot, generateProductPoster, upscaleImage, generateTextToImage } from '../services/geminiService';
import { analyzeProductMedia } from '../services/marketingService'; // Correct import
import { checkCustomApiBalance } from '../services/customApiService';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageModal } from './ImageModal';
import { HistoryPanel } from './HistoryPanel';
import { ImageCropper } from './ImageCropper';
import { AIProductSidebar } from './AIProductSidebar';
import { AIProductResults } from './AIProductResults';
import { useJobPoller } from '../hooks/useJobPoller';
import { translations } from '../utils/translations';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { DownloadButton } from './DownloadButton';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';

interface AIProductViewProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

export const AIProductView: React.FC<AIProductViewProps> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const t = translations[language];
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('ai-product') || {};

  // Concurrency: Store controllers for all running tasks
  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  const [uploadedProduct, setUploadedProduct] = useState<string | null>(() => draft.uploadedProduct || null);
  const [mode, setMode] = useState<AIProductMode>(() => draft.mode || 'extraction');
  
  const [extractionPrompt, setExtractionPrompt] = useState(() => draft.extractionPrompt || '');
  const [reshootParams, setReshootParams] = useState<ProductReshootParams>(() => draft.reshootParams || {
      angle: 'Front',
      composition: 'Centered',
      background: 'White',
      lighting: 'Soft'
  });
  const [posterParams, setPosterParams] = useState<ProductPosterParams>(() => draft.posterParams || {
      headline: '',
      subHeadline: '',
      styleKeywords: '',
      colorTheme: ''
  });
  const [textToImageParams, setTextToImageParams] = useState<TextToImageParams>(() => draft.textToImageParams || {
      prompt: '',
      aspectRatio: '1:1'
  });

  const [visionAnalysis, setVisionAnalysis] = useState<string | null>(() => draft.visionAnalysis || null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [imageCount, setImageCount] = useState<number>(() => draft.imageCount || 1);
  const [quality, setQuality] = useState<ImageQuality>(() => draft.quality || 'standard');
  const [isVip, setIsVip] = useState(() => draft.isVip || false);

  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [currentResult, setCurrentResult] = useState<AIProductHistoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const { latestItem } = useJobPoller(history, activeJobId);

  // Sync ref
  useEffect(() => {
      activeJobIdRef.current = activeJobId;
  }, [activeJobId]);

  const [modalState, setModalState] = useState<{images: string[], index: number} | null>(null);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  const stateRef = useRef({ uploadedProduct, mode, extractionPrompt, reshootParams, posterParams, textToImageParams, visionAnalysis, imageCount, quality, isVip });
  useEffect(() => {
      stateRef.current = { uploadedProduct, mode, extractionPrompt, reshootParams, posterParams, textToImageParams, visionAnalysis, imageCount, quality, isVip };
  }, [uploadedProduct, mode, extractionPrompt, reshootParams, posterParams, textToImageParams, visionAnalysis, imageCount, quality, isVip]);

  useEffect(() => {
      return () => saveDraft('ai-product', stateRef.current);
  }, [saveDraft]);

  // Listen for draft reload events
  useEffect(() => {
      const handleDraftLoad = (e: Event) => {
          const customEvent = e as CustomEvent;
          if (customEvent.detail?.view === 'ai-product') {
              const d = getDraft('ai-product');
              if (d) {
                  if (d.uploadedProduct !== undefined) setUploadedProduct(d.uploadedProduct);
              }
          }
      };
      window.addEventListener('vogue-load-draft', handleDraftLoad);
      return () => window.removeEventListener('vogue-load-draft', handleDraftLoad);
  }, [getDraft]);

  // Force HD Quality when switching to Poster Mode
  useEffect(() => {
      if (mode === 'poster') {
          setQuality('hd');
      }
  }, [mode]);

  const handleProductUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedProduct(reader.result as string);
      setGeneratedImages([]);
      setCurrentResult(null);
      setError(null);
      setActiveJobId(null);
      setVisionAnalysis(null);
    };
    reader.readAsDataURL(file);
  };

  const { dragHandlers } = useDragAndDrop(handleProductUpload);

  const handleCropComplete = (croppedImage: string) => {
    setUploadedProduct(croppedImage);
    setIsCropping(false);
    setImageToCrop(null);
  };

  const handleAnalyze = async () => {
      if (!uploadedProduct) return;
      setIsAnalyzing(true);
      try {
          // Use marketing service to analyze
          const result = await analyzeProductMedia(uploadedProduct, "General", language);
          // Simplified result for poster generation
          const analysisText = result.dimensions.map(d => `${d.name}: ${d.score}`).join(', ') + ". " + result.strengths.join('. ');
          setVisionAnalysis(analysisText);
      } catch (e) {
          console.error("Analysis failed", e);
          setError("Vision analysis failed. Please try again.");
      } finally {
          setIsAnalyzing(false);
      }
  };

  useEffect(() => {
    if (latestItem && latestItem.id === activeJobIdRef.current) {
        setCurrentResult(latestItem as AIProductHistoryItem);
        if (latestItem.status === 'complete') {
            setGeneratedImages((latestItem as AIProductHistoryItem).resultImages || []);
            setActiveJobId(null);
        } else if (latestItem.status === 'failed') {
            setError(latestItem.error || "Failed");
            setActiveJobId(null);
        }
    }
  }, [latestItem]);

  const handleGenerate = useCallback(async () => {
    if (mode !== 'text-to-image' && !uploadedProduct) return;
    if (mode === 'text-to-image' && !textToImageParams.prompt) return;
    
    // --- Task Limit Check ---
    if (!checkAndReserveSlot('ai-product', isVip)) return;

    // Concurrent: Create new controller
    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);

    setError(null);
    setGeneratedImages([]); 
    setCurrentResult(null);

    // Credit check...

    const currentImage = uploadedProduct || ''; // Default to empty string for text-to-image
    const currentMode = mode;
    const currentQuality = quality;
    const currentCount = imageCount;
    const currentVip = isVip;

    setActiveJobId(id);

    const newItem: AIProductHistoryItem = {
        id,
        type: 'ai-product',
        mode: currentMode,
        timestamp: Date.now(),
        inputImage: currentImage,
        extractionPrompt: currentMode === 'extraction' ? extractionPrompt : undefined,
        reshootParams: currentMode === 'reshoot' ? { ...reshootParams } : undefined,
        posterParams: currentMode === 'poster' ? { ...posterParams } : undefined,
        textToImageParams: currentMode === 'text-to-image' ? { ...textToImageParams } : undefined,
        visionAnalysis: currentMode === 'poster' ? (visionAnalysis || undefined) : undefined,
        resultImages: [],
        quality: currentQuality,
        status: 'processing'
    };
    onAddHistoryItem(newItem);
    
    startTask('ai-product');

    const accumulatedImages: string[] = [];
    const updateProgress = (url: string) => {
        accumulatedImages.push(url);
        onUpdateHistoryItem(id, { resultImages: [...accumulatedImages] });
    };

    let promise: Promise<string[]>;

    if (currentMode === 'extraction') {
        // VIP not applicable for extraction as it uses base model usually, or could be added
        promise = generateProductExtraction(currentImage, extractionPrompt, currentQuality, controller.signal);
    } else if (currentMode === 'reshoot') {
        promise = generateProductReshoot(currentImage, reshootParams, currentCount, currentQuality, controller.signal, currentVip, updateProgress);
    } else if (currentMode === 'text-to-image') {
        promise = generateTextToImage(textToImageParams.prompt, textToImageParams.aspectRatio, currentCount, currentQuality, controller.signal, currentVip, updateProgress);
    } else {
        promise = generateProductPoster(currentImage, visionAnalysis || "Product image", posterParams, currentCount, currentQuality, controller.signal, currentVip, updateProgress);
    }

    promise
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
                 showToast(language === 'zh' ? "后台商品任务已完成！" : "Product task completed!", "success");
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
            finishTask('ai-product');
        });

  }, [uploadedProduct, mode, quality, imageCount, extractionPrompt, reshootParams, posterParams, textToImageParams, visionAnalysis, isVip, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, language, checkAndReserveSlot, startTask, finishTask]);

  const handleUpscale = useCallback(async (imageSrc: string, targetQuality: 'hd' | 'uhd') => {
      // --- Task Limit Check ---
      if (!checkAndReserveSlot('ai-product', isVip)) return;

      // Concurrent Upscale
      const controller = new AbortController();
      const id = crypto.randomUUID();
      runningTasks.current.set(id, controller);

      setActiveJobId(id);
      setError(null);

      const newItem: AIProductHistoryItem = {
          id,
          type: 'ai-product',
          mode: mode,
          timestamp: Date.now(),
          inputImage: uploadedProduct || imageSrc,
          extractionPrompt: mode === 'extraction' ? extractionPrompt : undefined,
          reshootParams: mode === 'reshoot' ? { ...reshootParams } : undefined,
          posterParams: mode === 'poster' ? { ...posterParams } : undefined,
          textToImageParams: mode === 'text-to-image' ? { ...textToImageParams } : undefined,
          resultImages: [],
          quality: targetQuality,
          status: 'processing'
      };
      
      onAddHistoryItem(newItem);
      setCurrentResult(null);
      
      startTask('ai-product');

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
          finishTask('ai-product');
      }
  }, [uploadedProduct, mode, extractionPrompt, reshootParams, posterParams, textToImageParams, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, checkAndReserveSlot, startTask, finishTask, isVip]);

  const handleStop = useCallback(() => {
      if (activeJobId && runningTasks.current.has(activeJobId)) {
          runningTasks.current.get(activeJobId)?.abort();
          runningTasks.current.delete(activeJobId);
          onUpdateHistoryItem(activeJobId, { status: 'failed', error: 'Cancelled' });
      }
  }, [activeJobId, onUpdateHistoryItem]);

  const canGenerate = (mode === 'text-to-image' && textToImageParams.prompt.length > 0) || (
      !!uploadedProduct && (
          (mode === 'extraction' && extractionPrompt.length > 0) ||
          (mode === 'reshoot') ||
          (mode === 'poster' && posterParams.headline.length > 0)
      )
  );
  
  const isProcessing = activeJobId !== null;
  const processingStartTime = activeJobId && latestItem?.id === activeJobId ? latestItem.timestamp : undefined;

  return (
    <ViewLayout
        sidebar={
            <AIProductSidebar
                language={language}
                mode={mode}
                setMode={setMode}
                uploadedProduct={uploadedProduct}
                onProductUpload={handleProductUpload}
                onRemoveProduct={() => { setUploadedProduct(null); setGeneratedImages([]); setVisionAnalysis(null); setCurrentResult(null); }}
                onCropProduct={() => { if (uploadedProduct) { setImageToCrop(uploadedProduct); setIsCropping(true); } }}
                dragHandlers={dragHandlers}
                setModalState={setModalState}
                extractionPrompt={extractionPrompt}
                setExtractionPrompt={setExtractionPrompt}
                reshootParams={reshootParams}
                setReshootParams={setReshootParams}
                posterParams={posterParams}
                setPosterParams={setPosterParams}
                visionAnalysis={visionAnalysis}
                isAnalyzing={isAnalyzing}
                onAnalyze={handleAnalyze}
                textToImageParams={textToImageParams}
                setTextToImageParams={setTextToImageParams}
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
            />
        }
        resultTitle={t.aiProductTitle}
        resultCountBadge={currentResult && !isProcessing && (
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-full border border-green-200 dark:border-green-800">
                    {t.imageCountLabel} {(currentResult.resultImages || []).length}
                </span>
                {(currentResult.resultImages || []).length > 0 && (
                    <DownloadButton 
                        images={currentResult.resultImages || []} 
                        prefix="vogue-product" 
                        label={t.downloadAll} 
                    />
                )}
            </div>
        )}
        resultContent={
            <AIProductResults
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
             typeFilter="ai-product"
             onSelect={(item) => {
                if(item.type === 'ai-product') {
                  setUploadedProduct(item.inputImage);
                  setGeneratedImages(item.resultImages || []);
                  setMode(item.mode);
                  if (item.mode === 'extraction' && item.extractionPrompt) setExtractionPrompt(item.extractionPrompt);
                  if (item.mode === 'reshoot' && item.reshootParams) setReshootParams(item.reshootParams);
                  if (item.mode === 'poster' && item.posterParams) {
                      setPosterParams(item.posterParams);
                      if (item.visionAnalysis) setVisionAnalysis(item.visionAnalysis);
                  }
                  if (item.mode === 'text-to-image' && item.textToImageParams) setTextToImageParams(item.textToImageParams);
                  if (item.quality) setQuality(item.quality);
                  
                  if (item.status === 'processing') {
                      setActiveJobId(item.id);
                      setCurrentResult(item as AIProductHistoryItem);
                  } else {
                      setCurrentResult(item as AIProductHistoryItem);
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
                        imageSrc={imageToCrop} 
                        onCropComplete={handleCropComplete} 
                        onCancel={() => setIsCropping(false)} 
                        language={language}
                    />
                )}
                {modalState && (
                    <ImageModal 
                        images={modalState.images} 
                        initialIndex={modalState.index} 
                        altText="Product Result" 
                        originalImage={uploadedProduct}
                        onClose={() => setModalState(null)} 
                    />
                )}
            </>
        }
    />
  );
};
