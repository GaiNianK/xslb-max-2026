
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, HistoryItem, MarketingHistoryItem } from '../types';
import { analyzeProductMedia } from '../services/marketingService';
import { checkCustomApiBalance } from '../services/customApiService'; 
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageCropper } from './ImageCropper';
import { ImageModal } from './ImageModal';
import { HistoryPanel } from './HistoryPanel';
import { MarketingSidebar } from './MarketingSidebar';
import { MarketingResults } from './MarketingResults';
import { useJobPoller } from '../hooks/useJobPoller';
import { translations } from '../utils/translations';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';

export const MarketingView: React.FC<{ language: Language, onAddHistoryItem: (i: HistoryItem) => void, onUpdateHistoryItem: (id: string, u: any) => void, history: HistoryItem[], onDeleteHistory: (id: string) => void }> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const t = translations[language];
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('marketing') || {};
  
  // Use refs for task control
  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  const [uploadedImage, setUploadedImage] = useState<string | null>(() => draft.uploadedImage || null);
  const [targetRegion, setTargetRegion] = useState(() => draft.targetRegion || (language === 'zh' ? '中国' : 'USA'));
  const [analyst, setAnalyst] = useState<'A' | 'B'>(() => draft.analyst || 'A'); 
  
  const [currentResult, setCurrentResult] = useState<MarketingHistoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const { latestItem } = useJobPoller(history, activeJobId);

  useEffect(() => { activeJobIdRef.current = activeJobId; }, [activeJobId]);

  const [modalState, setModalState] = useState<{images: string[], index: number} | null>(null);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  useEffect(() => {
      return () => saveDraft('marketing', { uploadedImage, targetRegion, analyst });
  }, [uploadedImage, targetRegion, analyst, saveDraft]);

  useEffect(() => {
      const handleDraftLoad = (e: any) => {
          if (e.detail?.view === 'marketing') {
              const d = getDraft('marketing');
              if (d?.uploadedImage) setUploadedImage(d.uploadedImage);
          }
      };
      window.addEventListener('vogue-load-draft', handleDraftLoad);
      return () => window.removeEventListener('vogue-load-draft', handleDraftLoad);
  }, [getDraft]);

  const handleUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedImage(reader.result as string);
      setCurrentResult(null); setError(null); setActiveJobId(null);
    };
    reader.readAsDataURL(file);
  };

  const { dragHandlers } = useDragAndDrop(handleUpload);

  useEffect(() => {
    if (latestItem) {
        if (latestItem.status === 'complete' && latestItem.type === 'marketing') {
            setCurrentResult(latestItem as MarketingHistoryItem);
            setActiveJobId(null);
        } else if (latestItem.status === 'failed') {
            setError(latestItem.error || "Failed");
            setActiveJobId(null);
        }
    }
  }, [latestItem]);

  const handleGenerate = useCallback(async () => {
    if (!uploadedImage) return;
    if (!checkAndReserveSlot('marketing', false)) return;

    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);
    setActiveJobId(id);
    setError(null);
    setCurrentResult(null);

    const newItem: MarketingHistoryItem = {
        id, type: 'marketing', timestamp: Date.now(), inputImage: uploadedImage,
        targetRegion, analyst, status: 'processing'
    };
    onAddHistoryItem(newItem);
    startTask('marketing');

    try {
        const analysis = await analyzeProductMedia(uploadedImage, targetRegion, language, analyst, controller.signal);
        const isRead = isMounted.current;
        onUpdateHistoryItem(id, {
            status: 'complete',
            analysisResult: analysis,
            duration: Date.now() - newItem.timestamp,
            isRead
        });
        refreshBalance();
        if (activeJobIdRef.current !== id) showToast(language === 'zh' ? "分析已完成！" : "Analysis completed!", "success");
    } catch (e: any) {
        if (e.name === 'AbortError') {
            onUpdateHistoryItem(id, { status: 'failed', error: 'Cancelled' });
        } else {
            onUpdateHistoryItem(id, { status: 'failed', error: e.message || "Failed" });
            if (activeJobIdRef.current !== id) showToast(language === 'zh' ? "分析失败" : "Analysis failed", "error");
        }
    } finally {
        runningTasks.current.delete(id);
        finishTask('marketing');
    }
  }, [uploadedImage, targetRegion, language, analyst, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, checkAndReserveSlot, startTask, finishTask, showToast]);

  const handleStop = () => {
      if (activeJobId && runningTasks.current.has(activeJobId)) {
          runningTasks.current.get(activeJobId)?.abort();
      }
  };

  const processingStartTime = activeJobId && latestItem?.id === activeJobId ? latestItem.timestamp : undefined;

  return (
    <ViewLayout
        sidebar={
            <MarketingSidebar
                language={language} uploadedImage={uploadedImage} onUpload={handleUpload}
                onRemove={() => { setUploadedImage(null); setCurrentResult(null); }}
                onCrop={() => { if(uploadedImage) { setImageToCrop(uploadedImage); setIsCropping(true); } }}
                dragHandlers={dragHandlers} setModalState={setModalState}
                targetRegion={targetRegion} setTargetRegion={setTargetRegion}
                analyst={analyst} setAnalyst={setAnalyst}
                isProcessing={activeJobId !== null} onGenerate={handleGenerate} onStop={handleStop}
                error={error} analysisResult={currentResult?.analysisResult}
            />
        }
        resultTitle={t.marketing.resultTitle}
        resultContent={<MarketingResults language={language} isProcessing={activeJobId !== null} currentResult={currentResult} startTime={processingStartTime} />}
        historyPanel={
            <HistoryPanel
                history={history} onDelete={onDeleteHistory} onUpdateHistoryItem={onUpdateHistoryItem}
                language={language} typeFilter="marketing"
                onSelect={(item) => {
                    if (item.type === 'marketing') {
                        setUploadedImage(item.inputImage); setTargetRegion(item.targetRegion); setAnalyst(item.analyst || 'A');
                        if (item.status === 'processing') { setActiveJobId(item.id); setCurrentResult(item as MarketingHistoryItem); }
                        else { setCurrentResult(item as MarketingHistoryItem); setActiveJobId(null); }
                    }
                }}
            />
        }
        modals={
            <>
                {isCropping && imageToCrop && <ImageCropper imageSrc={imageToCrop} onCropComplete={(c) => { setUploadedImage(c); setIsCropping(false); }} onCancel={() => setIsCropping(false)} language={language} />}
                {modalState && <ImageModal images={modalState.images} initialIndex={modalState.index} altText="Preview" onClose={() => setModalState(null)} />}
            </>
        }
    />
  );
};
