
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Language, PoseType, HistoryItem, PoseChangeHistoryItem, ImageQuality } from '../types';
import { generatePoseChange, upscaleImage } from '../services/imageService';
import { checkCustomApiBalance } from '../services/customApiService';
import { ImageCropper } from './ImageCropper';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageModal } from './ImageModal';
import { HistoryPanel } from './HistoryPanel';
import { PoseChangeSidebar } from './PoseChangeSidebar';
import { PoseChangeResults } from './PoseChangeResults';
import { FIXED_POSES_SELFIE, FIXED_POSES_DAILY, FIXED_POSES_ECOM } from '../utils/constants';
import { translations } from '../utils/translations';
import { useJobPoller } from '../hooks/useJobPoller';
import { ViewLayout } from './ViewLayout';
import { usePricing } from '../contexts/PricingContext';
import { useDraft } from '../contexts/DraftContext';
import { DownloadButton } from './DownloadButton';
import { useToast } from '../contexts/ToastContext';
import { useTask } from '../contexts/TaskContext';

interface PoseChangeViewProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

export const PoseChangeView: React.FC<PoseChangeViewProps> = ({ language, onAddHistoryItem, onUpdateHistoryItem, history, onDeleteHistory }) => {
  const { refreshBalance } = usePricing();
  const { saveDraft, getDraft } = useDraft();
  const { showToast } = useToast();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const draft = getDraft('pose-change') || {};

  // Concurrency: Store controllers for all running tasks
  const runningTasks = useRef(new Map<string, AbortController>());
  const isMounted = useRef(true);

  useEffect(() => {
      isMounted.current = true;
      return () => { isMounted.current = false; };
  }, []);
  
  const [uploadedPerson, setUploadedPerson] = useState<string | null>(() => draft.uploadedPerson || null);
  
  // Reference Mode
  const [isPoseRefMode, setIsPoseRefMode] = useState(() => draft.isPoseRefMode || false);
  const [isCompositionRefMode, setIsCompositionRefMode] = useState(() => draft.isCompositionRefMode || false);
  const [isFaceRefMode, setIsFaceRefMode] = useState(() => draft.isFaceRefMode || false);
  
  const [uploadedPoseRef, setUploadedPoseRef] = useState<string | null>(() => draft.uploadedPoseRef || null);
  const [uploadedFaceRef, setUploadedFaceRef] = useState<string | null>(() => draft.uploadedFaceRef || null);

  const [selectedGenericPose, setSelectedGenericPose] = useState<PoseType>(() => draft.selectedGenericPose || 'Auto');
  const [selectedFixedPoses, setSelectedFixedPoses] = useState<PoseType[]>(() => draft.selectedFixedPoses || []);
  const [customPrompt, setCustomPrompt] = useState<string>(() => draft.customPrompt || '');
  const [imageCount, setImageCount] = useState<number>(() => draft.imageCount || 1);
  const [quality, setQuality] = useState<ImageQuality>(() => draft.quality || 'standard');
  const [isVip, setIsVip] = useState(() => draft.isVip || false);
  
  const [currentResult, setCurrentResult] = useState<PoseChangeHistoryItem | null>(null);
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

  const stateRef = useRef({ uploadedPerson, isPoseRefMode, isCompositionRefMode, isFaceRefMode, uploadedPoseRef, uploadedFaceRef, selectedGenericPose, selectedFixedPoses, customPrompt, imageCount, quality, isVip });
  useEffect(() => {
      stateRef.current = { uploadedPerson, isPoseRefMode, isCompositionRefMode, isFaceRefMode, uploadedPoseRef, uploadedFaceRef, selectedGenericPose, selectedFixedPoses, customPrompt, imageCount, quality, isVip };
  }, [uploadedPerson, isPoseRefMode, isCompositionRefMode, isFaceRefMode, uploadedPoseRef, uploadedFaceRef, selectedGenericPose, selectedFixedPoses, customPrompt, imageCount, quality, isVip]);

  useEffect(() => {
      return () => saveDraft('pose-change', stateRef.current);
  }, [saveDraft]);

  // Listen for draft reload events
  useEffect(() => {
      const handleDraftLoad = (e: Event) => {
          const customEvent = e as CustomEvent;
          if (customEvent.detail?.view === 'pose-change') {
              const d = getDraft('pose-change');
              if (d) {
                  if (d.uploadedPerson !== undefined) setUploadedPerson(d.uploadedPerson);
                  if (d.uploadedPoseRef !== undefined) setUploadedPoseRef(d.uploadedPoseRef);
                  if (d.uploadedFaceRef !== undefined) setUploadedFaceRef(d.uploadedFaceRef);
              }
          }
      };
      window.addEventListener('vogue-load-draft', handleDraftLoad);
      return () => window.removeEventListener('vogue-load-draft', handleDraftLoad);
  }, [getDraft]);

  const isCustomActive = customPrompt.trim().length > 0;
  const isFixedMode = selectedFixedPoses.length > 0;

  const handlePersonUpload = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedPerson(reader.result as string);
      setCurrentResult(null);
      setActiveJobId(null);
    };
    reader.readAsDataURL(file);
  };

  const handlePoseRefUpload = (fileOrStr: File | string) => {
      if (typeof fileOrStr === 'string') {
          setUploadedPoseRef(fileOrStr);
          setCurrentResult(null);
          setActiveJobId(null);
          return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
          setUploadedPoseRef(reader.result as string);
          setCurrentResult(null);
          setActiveJobId(null);
      };
      reader.readAsDataURL(fileOrStr);
  };

  const handleFaceRefUpload = (fileOrStr: File | string) => {
      if (typeof fileOrStr === 'string') {
          setUploadedFaceRef(fileOrStr);
          setCurrentResult(null);
          setActiveJobId(null);
          return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
          setUploadedFaceRef(reader.result as string);
          setCurrentResult(null);
          setActiveJobId(null);
      };
      reader.readAsDataURL(fileOrStr);
  };

  const { dragHandlers } = useDragAndDrop(handlePersonUpload);

  const handleCropComplete = (croppedImage: string) => {
    setUploadedPerson(croppedImage);
    setIsCropping(false);
    setImageToCrop(null);
  };

  const handleGenericPoseClick = (pose: PoseType) => {
      setSelectedGenericPose(pose);
      setSelectedFixedPoses([]);
      setCustomPrompt('');
      setImageCount(1);
  };

  const handleFixedPoseToggle = (pose: PoseType) => {
      setCustomPrompt('');
      setSelectedFixedPoses(prev => {
          const exists = prev.includes(pose);
          let newPoses;
          if (exists) {
              newPoses = prev.filter(p => p !== pose);
          } else {
              if (prev.length >= 4) return prev;
              newPoses = [...prev, pose];
          }
          if (newPoses.length > 0) {
              setImageCount(newPoses.length);
          } else {
              setImageCount(1);
          }
          return newPoses;
      });
  };

  const handleResetFixedPoses = (e: React.MouseEvent) => {
      e.stopPropagation();
      setSelectedFixedPoses([]);
      setImageCount(1);
  };

  useEffect(() => {
    if (latestItem && latestItem.id === activeJobIdRef.current) {
        setCurrentResult(latestItem as PoseChangeHistoryItem);
        if (latestItem.status === 'complete') {
            setActiveJobId(null);
        } else if (latestItem.status === 'failed') {
            setError(latestItem.error || "Failed");
            setActiveJobId(null);
        }
    }
  }, [latestItem]);

  const handleGeneratePose = useCallback(async () => {
    if (!uploadedPerson) return;
    if (isPoseRefMode && !uploadedPoseRef) return;
    if (isFaceRefMode && !uploadedFaceRef) return;
    
    // --- Task Limit Check ---
    if (!checkAndReserveSlot('pose-change', isVip)) return;

    // Concurrent: Create new controller
    const controller = new AbortController();
    const id = crypto.randomUUID();
    runningTasks.current.set(id, controller);

    setError(null);
    setCurrentResult(null);
    
    const currentPerson = uploadedPerson;
    
    // 1. Determine Count
    let currentCount = imageCount;
    if (selectedFixedPoses.length > 0 && !isCustomActive && !isPoseRefMode) {
        currentCount = selectedFixedPoses.length;
    }

    // 2. Determine Target Pose
    let targetPose: PoseType | PoseType[] = selectedGenericPose;
    let savedPoseLabel: string | PoseType = selectedGenericPose;

    if (isPoseRefMode && uploadedPoseRef) {
        targetPose = "Auto"; // Placeholder type
        savedPoseLabel = "Reference Pose";
    } else if (isCustomActive) {
        targetPose = customPrompt as PoseType;
        savedPoseLabel = customPrompt;
    } else if (selectedFixedPoses.length > 0) {
        targetPose = selectedFixedPoses.length === 1 ? selectedFixedPoses[0] : selectedFixedPoses;
        savedPoseLabel = selectedFixedPoses.length === 1 ? selectedFixedPoses[0] : "Multi-Select";
    } else {
        // Generic/Random Logic
        const pickRandom = (source: PoseType[]) => {
            const shuffled = [...source].sort(() => 0.5 - Math.random());
            const result: PoseType[] = [];
            for(let i=0; i<currentCount; i++) result.push(shuffled[i % shuffled.length]);
            return result;
        };

        if (selectedGenericPose === 'Auto') {
            const allPoses = [...FIXED_POSES_SELFIE, ...FIXED_POSES_DAILY, ...FIXED_POSES_ECOM];
            targetPose = pickRandom(allPoses);
        } else if (selectedGenericPose === 'Selfie') {
            targetPose = pickRandom(FIXED_POSES_SELFIE);
        } else if (selectedGenericPose === 'Lifestyle') {
            targetPose = pickRandom(FIXED_POSES_DAILY);
        } else if (selectedGenericPose === 'Ecommerce') {
            targetPose = pickRandom(FIXED_POSES_ECOM);
        } else if (['Influencer', 'Supermodel', 'Master', 'Motion', 'KidsPhoto'].includes(selectedGenericPose)) {
            if (currentCount > 1) {
                const styleVariations = [
                    "trending street style", "luxury lifestyle vibe", "casual candid shot", 
                    "high fashion editorial", "dynamic walking shot", "relaxed cafe vibe",
                    "confident full body", "artistic angle", "golden hour mood", "urban chic"
                ];
                const shuffledStyles = styleVariations.sort(() => 0.5 - Math.random());
                const variedPoses: any[] = [];
                for(let i=0; i<currentCount; i++) {
                    const style = shuffledStyles[i % shuffledStyles.length];
                    variedPoses.push(`${selectedGenericPose} pose, ${style}`);
                }
                targetPose = variedPoses;
            } else {
                targetPose = selectedGenericPose;
            }
        }
    }
    
    const currentQuality = quality;
    const currentVip = isVip;
    
    setActiveJobId(id);

    const newItem: PoseChangeHistoryItem = {
        id,
        type: 'pose-change',
        timestamp: Date.now(),
        originalImage: currentPerson,
        targetPose: savedPoseLabel,
        resultImages: [],
        quality: currentQuality,
        status: 'processing',
        isCompositionRefMode: isCompositionRefMode, 
        isFaceRefMode: isFaceRefMode, 
        faceRefImage: isFaceRefMode ? (uploadedFaceRef || undefined) : undefined
    };
    onAddHistoryItem(newItem);
    
    startTask('pose-change');

    const accumulatedImages: string[] = [];

    generatePoseChange(
        currentPerson, 
        targetPose, 
        currentCount, 
        currentQuality, 
        controller.signal, 
        currentVip,
        isPoseRefMode ? uploadedPoseRef : null,
        isCompositionRefMode,
        isFaceRefMode ? uploadedFaceRef : null,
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
                 showToast(language === 'zh' ? "后台姿势任务已完成！" : "Pose task completed!", "success");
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
            finishTask('pose-change');
        });

  }, [uploadedPerson, uploadedPoseRef, uploadedFaceRef, isPoseRefMode, isCompositionRefMode, isFaceRefMode, selectedGenericPose, selectedFixedPoses, customPrompt, isCustomActive, imageCount, quality, isVip, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, language, checkAndReserveSlot, startTask, finishTask]);

  const handleUpscale = useCallback(async (imageSrc: string, targetQuality: 'hd' | 'uhd') => {
      if (!checkAndReserveSlot('pose-change', isVip)) return;

      const controller = new AbortController();
      const id = crypto.randomUUID();
      runningTasks.current.set(id, controller);

      setActiveJobId(id);
      setError(null);

      const newItem: PoseChangeHistoryItem = {
          id,
          type: 'pose-change',
          timestamp: Date.now(),
          originalImage: uploadedPerson || imageSrc,
          targetPose: (isCustomActive ? customPrompt : selectedGenericPose) as any,
          resultImages: [],
          quality: targetQuality,
          status: 'processing',
          isCompositionRefMode: isCompositionRefMode,
          isFaceRefMode: isFaceRefMode,
          faceRefImage: isFaceRefMode ? (uploadedFaceRef || undefined) : undefined
      };
      
      onAddHistoryItem(newItem);
      setCurrentResult(null);
      
      startTask('pose-change');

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
          finishTask('pose-change');
      }
  }, [uploadedPerson, customPrompt, isCustomActive, selectedGenericPose, isCompositionRefMode, isFaceRefMode, uploadedFaceRef, onAddHistoryItem, onUpdateHistoryItem, refreshBalance, checkAndReserveSlot, startTask, finishTask, isVip]);

  const handleStop = useCallback(() => {
      if (activeJobId && runningTasks.current.has(activeJobId)) {
          runningTasks.current.get(activeJobId)?.abort();
          runningTasks.current.delete(activeJobId);
          onUpdateHistoryItem(activeJobId, { status: 'failed', error: 'Cancelled' });
      }
  }, [activeJobId, onUpdateHistoryItem]);

  const canGenerate = !!uploadedPerson && (!isPoseRefMode || !!uploadedPoseRef) && (!isFaceRefMode || !!uploadedFaceRef);
  const isProcessing = activeJobId !== null;
  const processingStartTime = activeJobId && latestItem?.id === activeJobId ? latestItem.timestamp : undefined;

  return (
    <ViewLayout 
        sidebar={
            <PoseChangeSidebar 
                language={language}
                uploadedPerson={uploadedPerson}
                onPersonUpload={handlePersonUpload}
                onRemovePerson={() => setUploadedPerson(null)}
                onCropPerson={() => { if(uploadedPerson) { setImageToCrop(uploadedPerson); setIsCropping(true); } }}
                onPersonZoom={() => { if(uploadedPerson) setModalState({ images: [uploadedPerson], index: 0 }); }}
                
                isPoseRefMode={isPoseRefMode}
                setIsPoseRefMode={setIsPoseRefMode}
                isCompositionRefMode={isCompositionRefMode}
                setIsCompositionRefMode={setIsCompositionRefMode}
                isFaceRefMode={isFaceRefMode}
                setIsFaceRefMode={setIsFaceRefMode}

                uploadedPoseRef={uploadedPoseRef}
                onPoseRefUpload={handlePoseRefUpload}
                onRemovePoseRef={() => setUploadedPoseRef(null)}

                uploadedFaceRef={uploadedFaceRef}
                onFaceRefUpload={handleFaceRefUpload}
                onRemoveFaceRef={() => setUploadedFaceRef(null)}

                selectedGenericPose={selectedGenericPose}
                onGenericPoseClick={handleGenericPoseClick}
                
                selectedFixedPoses={selectedFixedPoses}
                onFixedPoseToggle={handleFixedPoseToggle}
                onResetFixedPoses={handleResetFixedPoses}
                
                customPrompt={customPrompt}
                setCustomPrompt={setCustomPrompt}
                
                imageCount={imageCount}
                setImageCount={setImageCount}
                quality={quality}
                setQuality={setQuality}
                isVip={isVip}
                setIsVip={setIsVip}
                
                isProcessing={isProcessing}
                canGenerate={canGenerate}
                onGenerate={handleGeneratePose}
                onStop={handleStop}
                error={error}
                dragHandlers={dragHandlers}
            />
        }
        resultTitle={translations[language].poseChangeTitle}
        resultCountBadge={currentResult && !isProcessing && (
            <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 rounded-full border border-green-200 dark:border-green-800">
                    {translations[language].imageCountLabel} {(currentResult.resultImages || []).length}
                </span>
                {(currentResult.resultImages || []).length > 0 && (
                    <DownloadButton 
                        images={currentResult.resultImages || []} 
                        prefix="vogue-pose" 
                        label={translations[language].downloadAll} 
                    />
                )}
            </div>
        )}
        resultContent={
            <PoseChangeResults
                language={language}
                isProcessing={isProcessing}
                currentResult={currentResult}
                startTime={processingStartTime}
                imageCount={imageCount}
                isFixedMode={isFixedMode}
                selectedFixedPosesCount={selectedFixedPoses.length}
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
                typeFilter="pose-change"
                onSelect={(item) => {
                    if (item.type === 'pose-change') {
                        setUploadedPerson(item.originalImage);
                        if (item.quality) setQuality(item.quality);
                        const poseItem = item as PoseChangeHistoryItem;
                        if (poseItem.isCompositionRefMode !== undefined) setIsCompositionRefMode(poseItem.isCompositionRefMode);
                        if (poseItem.isFaceRefMode !== undefined) {
                            setIsFaceRefMode(poseItem.isFaceRefMode);
                            if (poseItem.faceRefImage) setUploadedFaceRef(poseItem.faceRefImage);
                        }
                        
                        if (item.status === 'processing') {
                            setActiveJobId(item.id);
                            setCurrentResult(item as PoseChangeHistoryItem);
                        } else {
                            setCurrentResult(item as PoseChangeHistoryItem);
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
