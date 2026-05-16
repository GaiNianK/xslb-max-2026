
import React, { useState, useEffect } from 'react';
import { HistoryItem, Language, PoseType } from '../types';
import { translations } from '../utils/translations';
import { Timer } from './Timer';

interface HistoryCardProps {
    item: HistoryItem;
    onDelete: (id: string) => void;
    onSelect?: (item: HistoryItem) => void;
    language: Language;
}

// Helper: Format Date Time (YYYY/MM/DD HH:mm)
const formatDateTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${year}/${month}/${day} ${hours}:${minutes}`;
};

// Helper: Get Badge Label based on Item Type
const getQualityLabel = (item: HistoryItem) => {
    // Marketing has no quality property
    if (item.type === 'marketing') return '';

    // 1. Portrait Video Logic
    if (item.type === 'portrait-video') {
        return item.quality === 'hd' ? '8s' : '6s';
    }
    // 2. Product Video Logic
    if (item.type === 'video-gen') {
        return item.quality === 'hd' ? '15s' : '10s';
    }
    
    // 3. Image Logic (Default)
    // Use unsafe cast or check existence as we know remaining types have quality
    const quality = (item as any).quality;
    if (quality === 'uhd') return '4K';
    if (quality === 'hd') return '2K';
    return 'SD';
};

const HistoryCardComponent: React.FC<HistoryCardProps> = ({ item, onDelete, onSelect, language }) => {
    const t = translations[language];
    
    // Developer Mode State
    const [isDev, setIsDev] = useState(() => typeof window !== 'undefined' && localStorage.getItem('vogue_dev_mode') === 'true');

    useEffect(() => {
        const handleDevChange = () => {
            setIsDev(localStorage.getItem('vogue_dev_mode') === 'true');
        };
        window.addEventListener('vogue-dev-mode-change', handleDevChange);
        return () => window.removeEventListener('vogue-dev-mode-change', handleDevChange);
    }, []);

    const isProcessing = item.status === 'processing';
    const isFailed = item.status === 'failed';
    const isComplete = item.status === 'complete';
    const isUnread = isComplete && !item.isRead;

    // Extract Display Info
    let title = "";
    let subInfo = "";
    let mainImage = "";
    let secondaryImage = "";
    let typeLabel = "";

    const qualityText = getQualityLabel(item);

    switch (item.type) {
        case 'try-on':
            title = t.categories[item.category] || "Try On";
            typeLabel = t.historyTryOnLabel;
            mainImage = item.resultImages?.[0] || item.personImage;
            secondaryImage = item.garmentImages?.[0] || (item as any).garmentImage;
            break;
        case 'pose-change':
            title = item.targetPose.includes(' ') ? item.targetPose : (t.poses[item.targetPose as PoseType] || item.targetPose);
            typeLabel = t.historyPoseLabel;
            mainImage = item.resultImages?.[0] || item.originalImage;
            break;
        case 'background-change':
            title = t.lighting[item.lighting] || item.lighting;
            typeLabel = t.historyBgLabel;
            mainImage = item.resultImages?.[0] || item.personImage;
            secondaryImage = (item as any).backgroundImage;
            break;
        case 'stylist':
            title = t.modelOptions.ethnicity[(item as any).params.ethnicity as keyof typeof t.modelOptions.ethnicity] || "Model";
            subInfo = (item as any).params.customPrompt || t.stylistTitle;
            typeLabel = t.stylistTitle;
            mainImage = item.resultImages?.[0] || (item as any).garmentImage;
            break;
        case 'image-edit':
            title = item.prompt || t.imageEditTitle;
            typeLabel = t.historyImageEditLabel;
            mainImage = item.resultImages?.[0] || item.originalImage;
            secondaryImage = item.referenceImages?.[0] || "";
            break;
        case 'ai-product':
            title = t.productTabs[item.mode] || "Product";
            typeLabel = t.historyProductLabel;
            mainImage = item.resultImages?.[0] || item.inputImage;
            break;
        case 'video-gen':
        case 'portrait-video':
            // Logic to show prompt or script title
            const scriptTitle = (item as any).scriptData?.title;
            const promptText = item.prompt;
            title = scriptTitle || (promptText ? (promptText.length > 30 ? promptText.slice(0, 30) + "..." : promptText) : (language === 'zh' ? '视频生成' : 'Video Gen'));
            
            // Show Ratio AND Duration
            const ratioLabel = item.aspectRatio === '9:16' ? '9:16' : '16:9';
            subInfo = `${ratioLabel} • ${qualityText}`;
            
            typeLabel = item.type === 'video-gen' ? t.historyVideoLabel : t.navPortraitVideo;
            mainImage = (item as any).collagedImage || item.inputImages?.[0];
            break;
        case 'marketing':
            title = (item as any).targetRegion || "Analysis";
            typeLabel = "Marketing";
            mainImage = item.inputImage;
            subInfo = `Score: ${(item as any).analysisResult?.overallScore || '-'}`;
            break;
        case 'face-swap':
            title = t.faceSwapTitle;
            typeLabel = t.historyFaceSwapLabel;
            mainImage = item.resultImages?.[0] || item.targetBodyImage;
            secondaryImage = item.sourceFaceImage;
            break;
        case 'material-lab':
            title = t.materialTitle;
            typeLabel = t.historyMaterialLabel;
            mainImage = item.resultImages?.[0] || item.baseImage;
            secondaryImage = item.materialImage;
            break;
    }

    const handleCopyPrompt = (e: React.MouseEvent) => {
        e.stopPropagation();
        const prompt = (item as any).prompt || (item as any).extractionPrompt || (item as any).params?.customPrompt;
        if (prompt) {
            navigator.clipboard.writeText(prompt);
        }
    };

    const isVideo = item.type === 'video-gen' || item.type === 'portrait-video';

    return (
        <div 
            className={`
                group relative flex gap-3 p-3 rounded-xl transition-all duration-300 border
                ${isProcessing 
                    ? 'bg-blue-50/50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800' 
                    : isFailed
                        ? 'bg-red-50/50 dark:bg-red-900/10 border-red-100 dark:border-red-900'
                        : isUnread
                            ? 'bg-green-50/30 dark:bg-green-900/10 border-green-200 dark:border-green-800/50 hover:border-green-300 dark:hover:border-green-600 hover:shadow-md'
                            : 'bg-white dark:bg-stone-900 border-stone-100 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-600 hover:shadow-md'
                }
                cursor-pointer
            `}
            onClick={() => onSelect && onSelect(item)}
        >
            {/* Unread Indicator (Top Right) */}
            {isUnread && (
                <div className="absolute top-0 right-0 bg-green-500 text-white text-[9px] px-1.5 py-0.5 rounded-bl-lg rounded-tr-lg font-bold z-10 shadow-sm">
                    {language === 'zh' ? '未查看' : 'Unread'}
                </div>
            )}

            {/* Left: Image Thumbnail */}
            <div className="relative w-20 h-20 shrink-0 rounded-lg overflow-hidden bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                {mainImage ? (
                    <img 
                        src={mainImage} 
                        alt={title} 
                        className={`w-full h-full object-cover ${isProcessing ? 'opacity-50 blur-[1px]' : ''}`} 
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-300 dark:text-stone-600">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                        </svg>
                    </div>
                )}
                
                {/* Secondary Image Overlay (Small) */}
                {secondaryImage && !isProcessing && (
                    <div className="absolute bottom-1 right-1 w-6 h-6 rounded border border-white dark:border-stone-900 overflow-hidden shadow-sm z-10 bg-white">
                        <img src={secondaryImage} className="w-full h-full object-cover" alt="Ref" />
                    </div>
                )}

                {/* Processing Spinner */}
                {isProcessing && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                )}
            </div>

            {/* Right: Info */}
            <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                <div>
                    <div className="flex justify-between items-start gap-2 mb-1">
                        <span className="text-[10px] font-bold text-stone-400 dark:text-stone-500 uppercase tracking-wider">{typeLabel}</span>
                        {/* Timer Display for Processing */}
                        {isProcessing && (
                            <Timer startTime={item.timestamp} className="text-[10px] text-blue-500 font-bold font-mono bg-blue-50 dark:bg-blue-900/20 px-1.5 py-0.5 rounded" />
                        )}
                    </div>
                    <h4 className="text-sm font-bold text-stone-800 dark:text-stone-200 truncate mt-0.5" title={title}>
                        {title || t.historyStatus.processing}
                    </h4>
                    {subInfo && <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate mt-0.5 font-medium">{subInfo}</p>}
                    
                    {/* Error Message */}
                    {isFailed && (
                        <p className="text-[10px] text-red-500 mt-1 truncate font-medium" title={isDev ? item.error : undefined}>
                            {isDev ? (item.error || "Unknown Error") : "生成失败"}
                        </p>
                    )}
                </div>

                {/* Footer Badges & Time */}
                <div className="flex justify-between items-end mt-2 h-6">
                    <div className="flex gap-1.5 items-center">
                        {/* Quality Badge */}
                        {!isVideo && qualityText && (
                            <span className={`text-[9px] px-1.5 py-0.5 rounded border flex items-center gap-1 ${
                                qualityText.includes('4K')
                                    ? 'text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800/50 bg-purple-50 dark:bg-purple-900/20'
                                    : qualityText.includes('2K')
                                        ? 'text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-900/20'
                                        : 'text-stone-500 dark:text-stone-400 border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800'
                            }`}>
                                {qualityText}
                            </span>
                        )}
                        {/* Video Icon */}
                        {isVideo && (
                             <span className="text-[9px] px-1.5 py-0.5 rounded border flex items-center gap-1 text-stone-500 dark:text-stone-400 border-stone-200 dark:border-stone-700 bg-stone-100 dark:bg-stone-800">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-2.5 h-2.5">
                                    <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                                </svg>
                                Video
                            </span>
                        )}
                    </div>
                    
                    {/* Timestamp (Bottom Right) */}
                    {!isProcessing && (
                         <span className="text-[9px] text-stone-400 dark:text-stone-600 font-mono">
                            {formatDateTime(item.timestamp)}
                        </span>
                    )}

                    {/* Hover Actions (Overlays the timestamp on hover) */}
                    <div className="absolute right-0 bottom-0 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-white dark:bg-stone-900 pl-2">
                        {/* Copy Prompt */}
                        {((item as any).prompt || (item as any).extractionPrompt) && (
                            <button 
                                onClick={handleCopyPrompt}
                                className="p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-full transition-colors"
                                title={language === 'zh' ? "复制提示词" : "Copy Prompt"}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                                    <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
                                    <path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z" />
                                </svg>
                            </button>
                        )}
                        
                        {/* Delete */}
                        <button 
                            onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                            title={t.delete}
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                                <path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 001.5.06l.3-7.5z" clipRule="evenodd" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const HistoryCard = React.memo(HistoryCardComponent);
