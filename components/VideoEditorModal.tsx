
import React, { useState, useRef } from 'react';
import { HistoryItem, Language, PortraitVideoHistoryItem } from '../types';
import { translations } from '../utils/translations';
import { Spinner } from './Spinner';
import { generateVideoNarrative } from '../services/geminiService';

interface VideoEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  history: HistoryItem[];
}

export const VideoEditorModal: React.FC<VideoEditorModalProps> = ({
  isOpen,
  onClose,
  language,
  history
}) => {
  const t = translations[language];
  
  // Filter only video items
  const videoHistory = history.filter(
      h => (h.type === 'portrait-video' || h.type === 'video-gen') && h.status === 'complete'
  ) as PortraitVideoHistoryItem[];

  const [timeline, setTimeline] = useState<PortraitVideoHistoryItem[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [narrativeResult, setNarrativeResult] = useState<{ script: string; mood: string; music: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'library' | 'ai'>('library');

  const addToTimeline = (item: PortraitVideoHistoryItem) => {
      if (timeline.find(i => i.id === item.id)) return;
      setTimeline(prev => [...prev, item]);
  };

  const removeFromTimeline = (index: number) => {
      setTimeline(prev => prev.filter((_, i) => i !== index));
  };

  const moveItem = (fromIndex: number, direction: 'left' | 'right') => {
      if (direction === 'left' && fromIndex > 0) {
          setTimeline(prev => {
              const newArr = [...prev];
              [newArr[fromIndex], newArr[fromIndex - 1]] = [newArr[fromIndex - 1], newArr[fromIndex]];
              return newArr;
          });
      } else if (direction === 'right' && fromIndex < timeline.length - 1) {
          setTimeline(prev => {
              const newArr = [...prev];
              [newArr[fromIndex], newArr[fromIndex + 1]] = [newArr[fromIndex + 1], newArr[fromIndex]];
              return newArr;
          });
      }
  };

  const handleAIAnalysis = async () => {
      if (timeline.length === 0) return;
      setIsAnalyzing(true);
      setActiveTab('ai');
      
      try {
          // Collect prompts and images (using collagedImage or first input as proxy for content)
          const inputs = timeline.map(item => ({
              prompt: item.prompt,
              image: item.collagedImage || item.inputImages[0]
          }));
          
          const result = await generateVideoNarrative(inputs, language);
          setNarrativeResult(result);
      } catch (e) {
          console.error("Narrative gen failed", e);
      } finally {
          setIsAnalyzing(false);
      }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-stone-50 dark:bg-[#0f1115] flex flex-col animate-fade-in transition-colors">
        {/* Header */}
        <div className="h-16 px-6 border-b border-stone-200 dark:border-[#1c1e24] flex items-center justify-between bg-white dark:bg-[#0f1115] shrink-0">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-600 rounded-lg text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                        <path d="M18.75 12.75h1.5a.75.75 0 000-1.5h-1.5a.75.75 0 000 1.5zM12 6a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5A.75.75 0 0112 6zM12 18a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5A.75.75 0 0112 18zM3.75 6.75h1.5a.75.75 0 100-1.5h-1.5a.75.75 0 000 1.5zM5.25 18.75h-1.5a.75.75 0 010-1.5h1.5a.75.75 0 010 1.5zM3 12a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5A.75.75 0 013 12zM9 3.75a2.25 2.25 0 100 4.5 2.25 2.25 0 000-4.5zM12.75 12a2.25 2.25 0 114.5 0 2.25 2.25 0 01-4.5 0zM9 15.75a2.25 2.25 0 100 4.5 2.25 2.25 0 000-4.5z" />
                    </svg>
                </div>
                <h2 className="text-xl font-bold text-stone-900 dark:text-white">{t.editor.title}</h2>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-stone-100 dark:hover:bg-[#1c1e24] rounded-full text-stone-500">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>

        <div className="flex-grow flex overflow-hidden">
            {/* Left: Library */}
            <div className="w-80 flex flex-col border-r border-stone-200 dark:border-[#1c1e24] bg-white dark:bg-[#13151a]">
                <div className="p-4 border-b border-stone-200 dark:border-[#1c1e24] font-bold text-sm text-stone-600 dark:text-stone-300">
                    {t.editor.library} ({videoHistory.length})
                </div>
                <div className="flex-grow overflow-y-auto p-3 space-y-3 custom-scrollbar">
                    {videoHistory.map((item) => {
                        const isSelected = timeline.find(t => t.id === item.id);
                        return (
                            <div 
                                key={item.id} 
                                onClick={() => addToTimeline(item)}
                                className={`relative group cursor-pointer rounded-lg overflow-hidden border transition-all ${isSelected ? 'border-indigo-500 opacity-50' : 'border-stone-200 dark:border-stone-700 hover:border-indigo-400'}`}
                            >
                                <div className="aspect-video bg-black relative">
                                    <video src={item.videoUrl} className="w-full h-full object-cover pointer-events-none" />
                                    <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[9px] px-1 rounded">
                                        {(item.duration || 0) / 1000}s
                                    </div>
                                </div>
                                <div className="p-2 bg-stone-50 dark:bg-[#1e2026]">
                                    <p className="text-[10px] text-stone-600 dark:text-stone-300 line-clamp-2">{item.prompt}</p>
                                    <p className="text-[9px] text-stone-400 mt-1">{new Date(item.timestamp).toLocaleTimeString()}</p>
                                </div>
                                {isSelected && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                        <div className="bg-indigo-500 text-white rounded-full p-1">
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Middle: Canvas & AI */}
            <div className="flex-1 flex flex-col bg-stone-100 dark:bg-[#0f1115]">
                <div className="flex-grow p-6 flex items-center justify-center overflow-y-auto custom-scrollbar">
                    {activeTab === 'ai' && narrativeResult ? (
                        <div className="w-full max-w-2xl bg-white dark:bg-[#16181d] rounded-xl shadow-lg p-6 border border-stone-200 dark:border-[#2a2d35] animate-fade-in">
                            <div className="flex items-center gap-2 mb-4 text-indigo-600 dark:text-indigo-400">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                                    <path fillRule="evenodd" d="M9.315 7.584C12.195 3.883 16.695 1.5 21.75 1.5a.75.75 0 01.75.75c0 5.056-2.383 9.555-6.084 12.436h.678c2.056 0 3.722 1.666 3.722 3.722v.228a2 2 0 01-2 2H3.184a2 2 0 01-2-2v-.228c0-2.056 1.666-3.722 3.722-3.722h.678zM3 18.228v.228a.5.5 0 00.5.5h17a.5.5 0 00.5-.5v-.228a2.222 2.222 0 00-2.222-2.222H5.222A2.222 2.222 0 003 18.228z" clipRule="evenodd" />
                                </svg>
                                <h3 className="text-lg font-bold">{t.editor.directorResult}</h3>
                            </div>
                            
                            <div className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-stone-500 uppercase">{t.editor.mood}</label>
                                    <div className="p-3 bg-stone-50 dark:bg-[#1e2026] rounded-lg text-stone-800 dark:text-stone-200 text-sm border border-stone-200 dark:border-stone-800">
                                        {narrativeResult.mood}
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-stone-500 uppercase">{t.editor.music}</label>
                                    <div className="p-3 bg-stone-50 dark:bg-[#1e2026] rounded-lg text-stone-800 dark:text-stone-200 text-sm border border-stone-200 dark:border-stone-800 flex items-center gap-2">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-indigo-500">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
                                        </svg>
                                        {narrativeResult.music}
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-stone-500 uppercase">{t.editor.script}</label>
                                    <div className="p-4 bg-stone-50 dark:bg-[#1e2026] rounded-lg text-stone-800 dark:text-stone-200 text-sm border border-stone-200 dark:border-stone-800 leading-relaxed whitespace-pre-line">
                                        {narrativeResult.script}
                                    </div>
                                </div>
                            </div>
                            
                            <div className="mt-6 flex justify-end">
                                <button 
                                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-sm transition-colors shadow-md"
                                    onClick={() => alert(language === 'zh' ? "导出功能将在服务器端合成视频，这只是一个演示。" : "Export would stitch videos on server. Demo only.")}
                                >
                                    {t.editor.exportVideo}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center space-y-4">
                            <div className="w-24 h-24 bg-stone-200 dark:bg-[#1e2026] rounded-full mx-auto flex items-center justify-center">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-10 h-10 text-stone-400">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                                </svg>
                            </div>
                            <p className="text-stone-500 dark:text-stone-400 text-sm">{t.editor.empty}</p>
                        </div>
                    )}
                </div>

                {/* Bottom: Timeline */}
                <div className="h-48 bg-white dark:bg-[#13151a] border-t border-stone-200 dark:border-[#1c1e24] p-4 flex flex-col">
                    <div className="flex justify-between items-center mb-3">
                        <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider">{t.editor.timeline}</h3>
                        <div className="flex gap-2">
                            <button 
                                onClick={handleAIAnalysis}
                                disabled={timeline.length === 0 || isAnalyzing}
                                className={`px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 transition-all ${isAnalyzing || timeline.length === 0 ? 'bg-stone-200 dark:bg-stone-800 text-stone-400' : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:shadow-md'}`}
                            >
                                {isAnalyzing ? <Spinner /> : (
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3">
                                        <path fillRule="evenodd" d="M9 4.5a.75.75 0 01.721.544l.813 2.846a3.75 3.75 0 002.576 2.576l2.846.813a.75.75 0 010 1.442l-2.846.813a3.75 3.75 0 00-2.576 2.576l-.813 2.846a.75.75 0 01-1.442 0l-.813-2.846a3.75 3.75 0 00-2.576-2.576l-2.846-.813a.75.75 0 010-1.442l2.846-.813a3.75 3.75 0 002.576-2.576l.813-2.846A.75.75 0 019 4.5z" clipRule="evenodd" />
                                    </svg>
                                )}
                                {t.editor.autoEdit}
                            </button>
                        </div>
                    </div>
                    
                    <div className="flex-grow flex items-center gap-2 overflow-x-auto custom-scrollbar pb-2">
                        {timeline.length === 0 ? (
                            <div className="w-full text-center text-stone-400 text-xs italic border-2 border-dashed border-stone-200 dark:border-stone-800 rounded-lg h-full flex items-center justify-center">
                                {t.editor.dragDropHint}
                            </div>
                        ) : (
                            timeline.map((item, index) => (
                                <div key={`${item.id}-${index}`} className="relative shrink-0 group w-40 aspect-video bg-black rounded-lg overflow-hidden border border-stone-300 dark:border-stone-600 shadow-sm">
                                    <video src={item.videoUrl} className="w-full h-full object-cover" />
                                    <div className="absolute top-1 left-1 bg-black/60 text-white text-[10px] px-1.5 rounded-sm font-mono">
                                        #{index + 1}
                                    </div>
                                    
                                    {/* Controls */}
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                        <button onClick={() => moveItem(index, 'left')} className="p-1 bg-white/20 hover:bg-white/40 rounded text-white">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
                                        </button>
                                        <button onClick={() => removeFromTimeline(index)} className="p-1 bg-red-500/80 hover:bg-red-600 rounded text-white">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                        <button onClick={() => moveItem(index, 'right')} className="p-1 bg-white/20 hover:bg-white/40 rounded text-white">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                        {/* Ghost Dropzone */}
                        {timeline.length > 0 && (
                            <div className="w-10 h-full border-2 border-dashed border-stone-200 dark:border-stone-800 rounded-lg flex items-center justify-center opacity-50">
                                +
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};
