
import React, { useState, useRef, useEffect } from 'react';
import { Language, ComplexVideoScript, VideoScene } from '../types';
import { translations } from '../utils/translations';
import { generateComplexVideoScript, generateStoryboard } from '../services/geminiService';
import { Spinner } from './Spinner';
import { useDragAndDrop } from '../hooks/useDragAndDrop';

interface VideoScriptModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  productImage: string | null;
  onApply: (prompt: string, productImage: string, storyboardImage: string | null) => void;
  mode?: 'product' | 'portrait'; // New prop
}

interface SavedScriptItem {
    id: string;
    timestamp: number;
    title: string;
    script: ComplexVideoScript;
    storyboardUrl?: string;
    mainImageUrl?: string;
}

const HISTORY_KEY = 'vogue_script_history';

export const VideoScriptModal: React.FC<VideoScriptModalProps> = ({
  isOpen,
  onClose,
  language,
  productImage,
  onApply,
  mode = 'product' // Default to product
}) => {
  const t = translations[language];
  const scrollRef = useRef<HTMLDivElement>(null);

  // State
  const [step, setStep] = useState<'intro' | 'script' | 'storyboard'>('intro');
  const [uploadedImages, setUploadedImages] = useState<string[]>(productImage ? [productImage] : []);
  
  // Smart Default for Age: Prefer "Young" (e.g., 20-30) over "Infant" (index 0)
  const defaultAgeIndex = t.scriptModal?.ages?.findIndex((a: string) => a.includes('20-30') || a.includes('青年'));
  const defaultAge = defaultAgeIndex >= 0 ? t.scriptModal.ages[defaultAgeIndex] : (t.scriptModal?.ages?.[0] || "Young");

  // Config
  const [config, setConfig] = useState({
      style: t.scriptModal?.styles?.[0] || "Clothing Showcase",
      count: t.scriptModal?.counts?.[1] || "6 Scenes", // Default to 6 scenes (index 1)
      lang: t.scriptModal?.langs?.[0] || "Chinese", 
      voice: t.scriptModal?.voices?.[0] || "Female",
      ethnicity: t.scriptModal?.ethnicities?.[0] || "Asian",
      gender: t.scriptModal?.genders?.[0] || "Female",
      age: defaultAge,
      duration: '15s'
  });

  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [script, setScript] = useState<ComplexVideoScript | null>(null);
  
  // Storyboard State: Now stores a single URL for the entire sheet
  const [storyboardSheetUrl, setStoryboardSheetUrl] = useState<string | null>(null);
  
  const [activeTab, setActiveTab] = useState<'upload' | 'storyboard'>('storyboard'); // For Step 3 Left Panel
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // History State
  const [showHistory, setShowHistory] = useState(false);
  const [historyItems, setHistoryItems] = useState<SavedScriptItem[]>([]);

  // Load History on Mount or Open
  useEffect(() => {
      if (isOpen) {
          try {
              const stored = localStorage.getItem(HISTORY_KEY);
              if (stored && stored !== 'undefined') {
                  setHistoryItems(JSON.parse(stored));
              }
          } catch (e) {
              console.error("Failed to load script history", e);
          }
      }
  }, [isOpen]);

  // Initialize images if prop changes (and we are in intro or empty)
  useEffect(() => {
      if (isOpen && uploadedImages.length === 0 && productImage) {
          setUploadedImages([productImage]);
      }
  }, [isOpen, productImage]);

  // --- Helpers ---

  const saveToHistory = (newScript: ComplexVideoScript, sUrl?: string) => {
      const existingIdx = historyItems.findIndex(i => i.script === newScript);
      const newItem: SavedScriptItem = {
          id: existingIdx >= 0 ? historyItems[existingIdx].id : Date.now().toString(),
          timestamp: existingIdx >= 0 ? historyItems[existingIdx].timestamp : Date.now(),
          title: newScript.title || "Untitled Script",
          script: newScript,
          storyboardUrl: sUrl || (existingIdx >= 0 ? historyItems[existingIdx].storyboardUrl : undefined),
          mainImageUrl: uploadedImages[0] || (existingIdx >= 0 ? historyItems[existingIdx].mainImageUrl : undefined)
      };

      let updated = [...historyItems];
      if (existingIdx >= 0) {
          updated[existingIdx] = newItem;
      } else {
          updated = [newItem, ...updated].slice(0, 20); 
      }
      
      setHistoryItems(updated);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  };

  const formatTime = (ts: number) => {
      return new Date(ts).toLocaleString(language === 'en' ? 'en-US' : 'zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'});
  };

  // Dynamic Text based on Mode
  const getUIText = () => {
      if (mode === 'portrait') {
          return {
              introDesc: language === 'zh' 
                ? "上传人物照片，AI 将分析人物特征与互动，为您打造富有故事感的人像视频脚本。" 
                : "Upload portrait photos. AI will analyze character and interaction to create a story-driven script.",
              uploadLabel: language === 'zh' ? "上传人物" : "Upload Person",
              step1: language === 'zh' ? "1. 上传人物或互动参考图。" : "1. Upload person or interaction reference.",
              problem1: language === 'zh' ? "故事感？AI 赋予人物更生动的情绪与情节。" : "Story? AI gives characters vivid emotions.",
          };
      }
      return {
          introDesc: t.scriptModal?.introDesc,
          uploadLabel: t.scriptModal?.uploadLabel,
          step1: t.scriptModal?.steps?.[0],
          problem1: t.scriptModal?.problems?.[0],
      };
  };
  
  const uiText = getUIText();

  // --- Handlers ---

  const handleReset = () => {
      setStep('intro');
      setScript(null);
      setStoryboardSheetUrl(null);
      // Keep uploaded images but reset flow to allow "New Script" creation
      setErrorMsg(null);
      setIsGenerating(false);
      setShowHistory(false);
  };

  const handleImageUpload = (file: File) => {
      const reader = new FileReader();
      reader.onloadend = () => {
          if (uploadedImages.length < 4) {
              setUploadedImages(prev => [...prev, reader.result as string]);
          }
      };
      reader.readAsDataURL(file);
  };

  const { dragHandlers } = useDragAndDrop(handleImageUpload);

  const handleGenerateScript = async () => {
      if (uploadedImages.length === 0) return;
      setIsGenerating(true);
      setErrorMsg(null);
      setStoryboardSheetUrl(null); // Reset storyboard when regenerating script
      try {
          // Extract numerical count from string (e.g., "6 Scenes" -> "6")
          const countMatch = config.count.match(/\d+/);
          const count = countMatch ? countMatch[0] : "6";

          // Pass mode to service
          const result = await generateComplexVideoScript(uploadedImages, {
              ...config,
              count: count,
              duration: config.duration
          }, mode as 'product' | 'portrait');
          
          setScript(result);
          setStep('script');
          saveToHistory(result);
      } catch (e) {
          console.error(e);
          const msg = e instanceof Error ? e.message : "Script generation failed.";
          setErrorMsg(msg.includes('429') ? "Error: API Quota Exceeded (429). Please wait or check Custom API settings." : msg);
      } finally {
          setIsGenerating(false);
      }
  };

  const handleGenerateStoryboard = async () => {
      if (!script || uploadedImages.length === 0) return;
      setIsGenerating(true);
      setStep('storyboard');
      setActiveTab('storyboard');
      setStoryboardSheetUrl(null); // Clear previous before generating new
      setErrorMsg(null);
      
      try {
          // Generate single sheet storyboard using the first product image as main reference
          const sheetUrl = await generateStoryboard(script, uploadedImages[0], 'standard');
          setStoryboardSheetUrl(sheetUrl);
          // Also save the storyboard back to history
          saveToHistory(script, sheetUrl);
      } catch (e) {
          console.error("Storyboard generation failed", e);
          const msg = e instanceof Error ? e.message : "Failed to generate storyboard sketch.";
          setErrorMsg(msg.includes('429') ? "Error: API Quota Exceeded (429). Please wait or check Custom API settings." : msg);
      } finally {
          setIsGenerating(false);
      }
  };

  const handleDirectScriptVideo = () => {
      if (script && script.scenes) {
          // Construct a rich prompt from the script, preserving structure with newlines
          const fullPrompt = `Title: ${script.title}\n\n${script?.scenes?.map(s => `Scene ${s.sceneNumber}: ${s.visual}\n(Audio: ${s.audio})`).join('\n\n')}`;
          
          // Pass prompt and main image, NO storyboard
          onApply(
              fullPrompt, 
              uploadedImages[0], // Main product/person
              null // No Storyboard
          );
          onClose();
      }
  };

  const handleApplyToVideo = () => {
      if (script && script.scenes) {
          // Construct a rich prompt from the script
          const fullPrompt = `Title: ${script.title}. ${script?.scenes?.map(s => `Scene ${s.sceneNumber}: ${s.visual} (Audio: ${s.audio})`).join(' ')}`;
          
          // Pass discrete ingredients to VideoGenView
          onApply(
              fullPrompt, 
              uploadedImages[0], // Main product
              storyboardSheetUrl // Storyboard (if any)
          );
          onClose();
      }
  };

  const handleDownloadStoryboard = () => {
      if (storyboardSheetUrl) {
          const link = document.createElement('a');
          link.href = storyboardSheetUrl;
          link.download = `vogue-ai-storyboard-${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      }
  };

  const handleRestoreHistory = (item: SavedScriptItem) => {
      setScript(item.script);
      setStoryboardSheetUrl(item.storyboardUrl || null);
      if (item.mainImageUrl) {
          setUploadedImages([item.mainImageUrl]);
      }
      setStep('script');
      setShowHistory(false);
  };

  const renderConfigSelect = (label: string, value: string, options: string[], onChange: (v: string) => void) => (
      <div className="flex flex-col gap-1">
          <label className="text-xs text-stone-500 dark:text-stone-400">{label}</label>
          <select 
            value={value} 
            onChange={(e) => onChange(e.target.value)}
            className="bg-stone-100 dark:bg-[#1c1e24] border border-stone-200 dark:border-[#2a2d35] text-stone-800 dark:text-stone-200 text-sm rounded px-2 py-1.5 focus:outline-none focus:border-blue-500 transition-colors"
          >
              {options?.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
      </div>
  );

  if (!isOpen) return null;

  const hasScenes = script?.scenes && Array.isArray(script.scenes) && script.scenes.length > 0;

  return (
    <div className="fixed inset-0 z-[100] bg-stone-50 dark:bg-[#0f1115] text-stone-900 dark:text-stone-200 font-sans animate-fade-in flex flex-col transition-colors duration-300">
        {/* Header */}
        <div className="h-16 px-6 border-b border-stone-200 dark:border-[#1c1e24] flex items-center justify-between bg-white dark:bg-[#0f1115] shrink-0 z-20 transition-colors">
            <div className="flex items-center gap-4">
                <div className="flex gap-2 text-sm">
                    <button 
                        onClick={handleReset} 
                        className="px-3 py-1 bg-stone-100 dark:bg-[#1c1e24] rounded text-xs hover:bg-stone-200 dark:hover:bg-[#2a2d35] transition-colors border border-transparent hover:border-stone-300 dark:hover:border-[#2a2d35] text-blue-600 dark:text-blue-400 font-bold"
                    >
                        {language === 'en' ? 'Start Creating' : '开始创作'}
                    </button>
                    <button 
                        onClick={() => setShowHistory(!showHistory)}
                        className={`px-3 py-1 text-xs rounded transition-colors border ${showHistory ? 'bg-stone-100 dark:bg-[#1c1e24] border-blue-500/50 text-blue-600 dark:text-blue-400' : 'border-transparent text-stone-500 hover:text-stone-700 dark:hover:text-stone-300 hover:bg-stone-100 dark:hover:bg-[#1c1e24]'}`}
                    >
                        {language === 'en' ? 'History' : '历史记录'}
                    </button>
                </div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-teal-600 dark:from-blue-400 dark:to-teal-400 bg-clip-text text-transparent">
                    {t.scriptModal?.title || "AI Script"} <span className="text-xs font-normal text-stone-400 ml-1 opacity-50">({mode === 'portrait' ? 'Portrait' : 'Product'})</span>
                </h1>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-stone-100 dark:hover:bg-[#1c1e24] rounded-full transition-colors text-stone-500 dark:text-stone-400">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>

        {/* Content Container */}
        <div className="flex-grow overflow-hidden flex relative">
            
            {/* History Sidebar (Overlay) */}
            <div className={`absolute left-0 top-0 bottom-0 w-64 bg-white dark:bg-[#13151a] border-r border-stone-200 dark:border-[#2a2d35] z-30 transform transition-transform duration-300 shadow-lg ${showHistory ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="p-4 border-b border-stone-200 dark:border-[#2a2d35] font-bold text-sm text-stone-600 dark:text-stone-400 flex justify-between items-center">
                    <span>History</span>
                    <button onClick={() => setShowHistory(false)} className="text-stone-400 hover:text-stone-900 dark:hover:text-white">×</button>
                </div>
                <div className="overflow-y-auto h-full pb-20 custom-scrollbar">
                    {historyItems.length === 0 ? (
                        <div className="p-4 text-xs text-stone-600 dark:text-stone-500 text-center">No history yet.</div>
                    ) : (
                        historyItems.map(item => (
                            <div 
                                key={item.id} 
                                onClick={() => handleRestoreHistory(item)}
                                className="p-3 border-b border-stone-100 dark:border-[#1c1e24] hover:bg-stone-50 dark:hover:bg-[#1c1e24] cursor-pointer transition-colors group flex gap-3"
                            >
                                {item.storyboardUrl || item.mainImageUrl ? (
                                    <div className="w-12 h-12 flex-shrink-0 rounded overflow-hidden bg-stone-100 dark:bg-black border border-stone-200 dark:border-stone-800">
                                        <img src={item.storyboardUrl || item.mainImageUrl} alt="thumbnail" className="w-full h-full object-cover" />
                                    </div>
                                ) : (
                                    <div className="w-12 h-12 flex-shrink-0 rounded bg-stone-100 dark:bg-[#1a1c22] border border-stone-200 dark:border-stone-800 flex items-center justify-center">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-stone-300 dark:text-stone-600">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h1.5M4 18h16a2 2 0 002-2V8a2 2 0 00-2-2H4a2 2 0 00-2 2v8a2 2 0 002 2zM12 12l2.5-2.5 2.5 2.5" />
                                        </svg>
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <div className="font-bold text-sm text-stone-700 dark:text-stone-300 truncate group-hover:text-blue-500 dark:group-hover:text-blue-400">{item.title}</div>
                                    <div className="flex justify-between mt-1 items-center">
                                        <span className="text-[10px] text-stone-500">{formatTime(item.timestamp)}</span>
                                        <span className="text-[10px] text-stone-600 dark:text-stone-600 bg-stone-100 dark:bg-[#0f1115] px-1.5 py-0.5 rounded border border-stone-200 dark:border-transparent">{item.script.scenes?.length || 0} Scenes</span>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Main Content Area */}
            <div className={`flex-grow flex flex-col transition-all duration-300 w-full bg-stone-50 dark:bg-[#0f1115]`}>
                
                {/* Step 1: Intro */}
                {step === 'intro' && (
                    <div className="h-full overflow-y-auto p-8 flex flex-col items-center custom-scrollbar">
                        <div className="w-full max-w-4xl space-y-8">
                            {/* Hero Text */}
                            <div className="text-center space-y-2">
                                <h2 className="text-3xl font-bold text-blue-600 dark:text-blue-400">{t.scriptModal?.title}</h2>
                                <p className="text-stone-500 dark:text-stone-400">{t.scriptModal?.subtitle}</p>
                            </div>

                            {/* Cards */}
                            <div className="grid gap-4">
                                <div className="bg-white dark:bg-[#16181d] border border-stone-200 dark:border-[#2a2d35] p-6 rounded-lg shadow-sm dark:shadow-none">
                                    <h3 className="font-bold text-stone-900 dark:text-white mb-2">{t.scriptModal?.introTitle}</h3>
                                    <p className="text-sm text-stone-500 dark:text-stone-400">{uiText.introDesc}</p>
                                </div>
                                <div className="bg-white dark:bg-[#16181d] border border-stone-200 dark:border-[#2a2d35] p-6 rounded-lg shadow-sm dark:shadow-none">
                                    <h3 className="font-bold text-stone-900 dark:text-white mb-3">{t.scriptModal?.problemTitle}</h3>
                                    <ul className="space-y-2 text-sm text-stone-500 dark:text-stone-400">
                                        <li className="flex gap-2">
                                            <span className="text-blue-500 dark:text-blue-400">✓</span> {uiText.problem1}
                                        </li>
                                        {t.scriptModal?.problems?.slice(1).map((p: string, i: number) => (
                                            <li key={i} className="flex gap-2">
                                                <span className="text-blue-500 dark:text-blue-400">✓</span> {p}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="bg-white dark:bg-[#16181d] border border-stone-200 dark:border-[#2a2d35] p-6 rounded-lg shadow-sm dark:shadow-none">
                                    <h3 className="font-bold text-stone-900 dark:text-white mb-3">{t.scriptModal?.howToTitle}</h3>
                                    <ul className="space-y-1 text-sm text-stone-500 dark:text-stone-400">
                                        <li>{uiText.step1}</li>
                                        {t.scriptModal?.steps?.slice(1).map((s: string, i: number) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                            </div>

                            {/* Upload Area */}
                            <div className="border border-dashed border-stone-300 dark:border-[#2a2d35] rounded-lg p-6 bg-white dark:bg-[#16181d] flex gap-4 overflow-x-auto" {...dragHandlers}>
                                {uploadedImages.map((img, i) => (
                                    <div key={i} className="w-24 h-32 flex-shrink-0 relative group border border-stone-200 dark:border-stone-700 rounded bg-stone-100 dark:bg-[#0f1115]">
                                        <img src={img} alt="Upload" className="w-full h-full object-cover rounded" />
                                        <button 
                                            onClick={() => setUploadedImages(prev => prev.filter((_, idx) => idx !== i))}
                                            className="absolute top-1 right-1 bg-black/50 rounded-full p-1 hover:bg-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                    </div>
                                ))}
                                {uploadedImages.length < 4 && (
                                    <label className="w-24 h-32 flex-shrink-0 flex flex-col items-center justify-center border border-stone-300 dark:border-[#2a2d35] rounded cursor-pointer hover:bg-stone-50 dark:hover:bg-[#1c1e24] transition-colors bg-stone-50 dark:bg-transparent">
                                        <span className="text-2xl text-stone-400 dark:text-stone-500">+</span>
                                        <span className="text-xs text-stone-500 dark:text-stone-400 mt-1">{t.scriptModal?.addMore}</span>
                                        <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])} />
                                    </label>
                                )}
                            </div>

                            {/* Config Grid */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {renderConfigSelect(t.scriptModal.configStyle, config.style, t.scriptModal.styles, v => setConfig({...config, style: v}))}
                                {renderConfigSelect(t.scriptModal.configCount, config.count, t.scriptModal.counts, v => setConfig({...config, count: v}))}
                                {renderConfigSelect(t.scriptModal.configLang, config.lang, t.scriptModal.langs, v => setConfig({...config, lang: v}))}
                                {renderConfigSelect(t.scriptModal.configVoice, config.voice, t.scriptModal.voices, v => setConfig({...config, voice: v}))}
                                {renderConfigSelect(t.scriptModal.configEthnicity, config.ethnicity, t.scriptModal.ethnicities, v => setConfig({...config, ethnicity: v}))}
                                {renderConfigSelect(t.scriptModal.configGender, config.gender, t.scriptModal.genders, v => setConfig({...config, gender: v}))}
                                {renderConfigSelect(t.scriptModal.configAge, config.age, t.scriptModal.ages, v => setConfig({...config, age: v}))}
                                
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs text-stone-500 dark:text-stone-400">{t.scriptModal.configDuration}</label>
                                    <div className="flex gap-1">
                                        {['5s', '10s', '15s', '25s'].map(d => (
                                            <button 
                                                key={d}
                                                onClick={() => setConfig({...config, duration: d})}
                                                className={`px-2 py-1.5 text-xs rounded border transition-colors ${config.duration === d ? 'bg-blue-600 border-blue-600 text-white' : 'border-stone-300 dark:border-[#2a2d35] text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-[#1c1e24]'}`}
                                            >
                                                {d.replace('s', language === 'zh' ? '秒' : 's')}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Generate Button */}
                            <button
                                onClick={handleGenerateScript}
                                disabled={isGenerating || uploadedImages.length === 0}
                                className={`w-full py-4 rounded-lg font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-all
                                    ${isGenerating || uploadedImages.length === 0 
                                        ? 'bg-stone-200 dark:bg-[#1c1e24] text-stone-400 dark:text-stone-500 cursor-not-allowed' 
                                        : 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white'}`}
                            >
                                {isGenerating && <Spinner />}
                                {t.scriptModal.btnGenerate}
                            </button>
                            
                            {errorMsg && (
                                <div className="text-red-500 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded border border-red-200 dark:border-red-900/50 text-center animate-pulse">
                                    ⚠️ {errorMsg}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Step 2 & 3: Script / Storyboard View */}
                {step !== 'intro' && (
                    <div className="flex h-full overflow-hidden">
                        {/* Left Panel: Preview / Storyboard */}
                        <div className="w-[40%] border-r border-stone-200 dark:border-[#1c1e24] bg-stone-100 dark:bg-[#0f1115] flex flex-col relative">
                            {/* Header Toggle */}
                            {step === 'storyboard' && (
                                <div className="h-12 flex border-b border-stone-200 dark:border-[#1c1e24] shrink-0 bg-white dark:bg-[#0f1115]">
                                    <button 
                                        onClick={() => setActiveTab('upload')}
                                        className={`flex-1 text-sm font-bold ${activeTab === 'upload' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-300'}`}
                                    >
                                        {t.scriptModal.tabUploaded}
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('storyboard')}
                                        className={`flex-1 text-sm font-bold ${activeTab === 'storyboard' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-stone-500 hover:text-stone-800 dark:hover:text-stone-300'}`}
                                    >
                                        {t.scriptModal.tabStoryboard}
                                    </button>
                                </div>
                            )}
                            
                            {/* Content Area */}
                            <div className="flex-grow p-4 flex items-center justify-center overflow-y-auto custom-scrollbar bg-stone-50 dark:bg-[#0a0c10] relative">
                                {step === 'script' || activeTab === 'upload' ? (
                                    uploadedImages[0] ? (
                                        <img 
                                            src={uploadedImages[0]} 
                                            alt="Reference" 
                                            className="max-w-full max-h-full object-contain rounded-lg shadow-lg" 
                                        />
                                    ) : (
                                        <div className="text-stone-500 text-sm">No Image Uploaded</div>
                                    )
                                ) : (
                                    // Storyboard View - Single Sheet
                                    <div className="relative w-full h-full flex items-center justify-center">
                                        {isGenerating ? (
                                            <div className="text-center space-y-3">
                                                <Spinner />
                                                <p className="text-stone-500 text-xs">Generating Storyboard Sheet...</p>
                                            </div>
                                        ) : storyboardSheetUrl ? (
                                            <div className="relative group w-full h-full flex items-center justify-center">
                                                <img 
                                                    src={storyboardSheetUrl} 
                                                    alt="Storyboard Sheet" 
                                                    className="max-w-full max-h-full object-contain shadow-lg rounded border border-stone-200 dark:border-[#2a2d35]" 
                                                />
                                                
                                                {/* REGENERATE BUTTON */}
                                                <div className="absolute top-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button 
                                                        onClick={handleGenerateStoryboard}
                                                        className="p-2 bg-white/80 dark:bg-black/70 text-stone-800 dark:text-white rounded-full hover:text-blue-600 dark:hover:bg-blue-600 transition-colors shadow-lg flex items-center gap-2"
                                                        title="Regenerate Storyboard"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                                        </svg>
                                                    </button>
                                                </div>

                                                {/* Download Overlay */}
                                                <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button 
                                                        onClick={handleDownloadStoryboard}
                                                        className="p-2 bg-white/80 dark:bg-black/70 text-stone-800 dark:text-white rounded-full hover:text-blue-600 dark:hover:bg-blue-600 transition-colors shadow-lg"
                                                        title="Download Sheet"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 3v13.5m0 0l-3.75-3.75M12 16.5l3.75-3.75" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="text-center">
                                                <div className="text-stone-600 dark:text-stone-400 text-sm mb-2">No Storyboard Generated</div>
                                                <button 
                                                    onClick={handleGenerateStoryboard}
                                                    className="text-blue-600 dark:text-blue-400 text-xs hover:underline"
                                                >
                                                    Generate Now
                                                </button>
                                                {errorMsg && <p className="mt-4 text-red-500 text-xs max-w-xs mx-auto">{errorMsg}</p>}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right Panel: Script List */}
                        <div className="w-[60%] flex flex-col bg-white dark:bg-[#13151a]">
                            {/* Title Input */}
                            <div className="p-4 border-b border-stone-200 dark:border-[#1c1e24] flex items-center gap-2 shrink-0">
                                <span className="text-blue-600 dark:text-blue-400 font-bold text-sm">Title</span>
                                <input 
                                    type="text" 
                                    value={script?.title || ""}
                                    onChange={(e) => setScript(prev => prev ? ({...prev, title: e.target.value}) : null)}
                                    className="bg-transparent text-stone-900 dark:text-white font-bold text-lg flex-1 focus:outline-none border-b border-transparent focus:border-stone-300 dark:focus:border-stone-600 pb-1 transition-colors"
                                />
                                <div className="flex gap-2">
                                    <button 
                                        onClick={handleGenerateScript}
                                        title="Re-generate Script"
                                        className="p-2 hover:bg-stone-100 dark:hover:bg-[#2a2d35] rounded bg-stone-50 dark:bg-[#1c1e24] text-stone-500 dark:text-stone-400 border border-stone-200 dark:border-transparent"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>
                                    </button>
                                </div>
                            </div>

                            {/* Scenes List */}
                            <div className="flex-grow overflow-y-auto p-4 space-y-4 custom-scrollbar" ref={scrollRef}>
                                {hasScenes ? (
                                    script!.scenes.map((scene, i) => (
                                        <div key={i} className="bg-stone-50 dark:bg-[#16181d] border border-stone-200 dark:border-[#2a2d35] rounded-lg p-4 space-y-3 shadow-sm dark:shadow-none">
                                            <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-sm">
                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path d="M3.25 4A2.25 2.25 0 001 6.25v7.5A2.25 2.25 0 003.25 16h7.5A2.25 2.25 0 0013 13.75v-7.5A2.25 2.25 0 0010.75 4h-7.5zM19 4.75a.75.75 0 00-1.28-.53l-3 3a.75.75 0 00-.22.53v4.5c0 .199.079.39.22.53l3 3a.75.75 0 001.28-.53V4.75z" /></svg>
                                                {t.scriptModal.scene} {scene.sceneNumber}
                                            </div>
                                            <div className="space-y-1">
                                                <div className="text-xs text-stone-500 font-bold">{t.scriptModal.visual}:</div>
                                                <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{scene.visual}</p>
                                            </div>
                                            <div className="space-y-1">
                                                <div className="text-xs text-stone-500 font-bold">{t.scriptModal.narration}:</div>
                                                <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{scene.audio}</p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center text-stone-500">
                                        {isGenerating ? (
                                            <p className="mb-4 text-sm">Writing script...</p>
                                        ) : (
                                            <>
                                                <p className="mb-4 text-sm">Generation failed or empty.</p>
                                                <button 
                                                    onClick={handleGenerateScript}
                                                    className="px-4 py-2 bg-stone-200 dark:bg-stone-800 hover:bg-stone-300 dark:hover:bg-stone-700 text-stone-700 dark:text-blue-400 rounded text-sm font-bold transition-colors"
                                                >
                                                    Retry Generation
                                                </button>
                                            </>
                                        )}
                                        {errorMsg && <p className="mt-2 text-red-500 text-xs max-w-xs text-center">{errorMsg}</p>}
                                    </div>
                                )}
                            </div>

                            {/* Footer Actions */}
                            <div className="p-4 border-t border-stone-200 dark:border-[#1c1e24] bg-white dark:bg-[#0f1115] flex justify-end gap-3 shrink-0">
                                {step === 'script' ? (
                                    <>
                                        <button 
                                            onClick={handleDirectScriptVideo}
                                            disabled={isGenerating || !hasScenes}
                                            className={`px-6 py-2 rounded text-sm font-bold shadow-lg transition-all
                                                ${isGenerating || !hasScenes
                                                    ? 'bg-stone-200 dark:bg-stone-800 text-stone-400 dark:text-stone-500 cursor-not-allowed' 
                                                    : 'bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white'}`
                                            }
                                        >
                                            {t.scriptModal.genScriptVideo}
                                        </button>
                                        <button 
                                            onClick={handleGenerateStoryboard}
                                            disabled={isGenerating || !hasScenes}
                                            className={`px-6 py-2 rounded text-sm font-bold shadow-lg transition-all
                                                ${isGenerating || !hasScenes
                                                    ? 'bg-stone-200 dark:bg-stone-800 text-stone-400 dark:text-stone-500 cursor-not-allowed' 
                                                    : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white'}`
                                            }
                                        >
                                            {isGenerating ? <Spinner /> : t.scriptModal.genStoryboard}
                                        </button>
                                    </>
                                ) : (
                                    <button 
                                        onClick={handleApplyToVideo}
                                        disabled={!hasScenes}
                                        className={`px-6 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded text-sm font-bold shadow-lg transition-all flex items-center gap-2 ${!hasScenes ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" /></svg>
                                        {t.scriptModal.send}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};
