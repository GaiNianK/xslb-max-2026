
import React, { useState } from 'react';
import { Language, MarketingAnalysisResult } from '../types';
import { translations } from '../utils/translations';
import { SidebarImageInput } from './SidebarImageInput';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { Divider } from './Divider';
import { useToast } from '../contexts/ToastContext';

interface MarketingSidebarProps {
  language: Language;
  uploadedImage: string | null;
  onUpload: (file: File) => void;
  onRemove: () => void;
  onCrop: () => void;
  dragHandlers: any;
  setModalState: (state: { images: string[], index: number }) => void;
  
  targetRegion: string;
  setTargetRegion: (s: string) => void;
  
  analyst: 'A' | 'B';
  setAnalyst: (a: 'A' | 'B') => void;
  
  isProcessing: boolean;
  onGenerate: () => void;
  onStop: () => void;
  error: string | null;
  analysisResult?: MarketingAnalysisResult; // Receive analysis result
}

export const MarketingSidebar: React.FC<MarketingSidebarProps> = ({
  language,
  uploadedImage,
  onUpload,
  onRemove,
  onCrop,
  dragHandlers,
  setModalState,
  targetRegion,
  setTargetRegion,
  analyst,
  setAnalyst,
  isProcessing,
  onGenerate,
  onStop,
  error,
  analysisResult
}) => {
  const t = translations[language];
  const { showToast } = useToast();
  
  // Cost logic: Analyst A = 1, Analyst B = 2
  const estimatedCost = analyst === 'A' ? 1 : 2; 
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = (text: string, index: number) => {
      navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      
      const successMsg = language === 'zh' ? '文案已复制到剪贴板' : 'Copy copied to clipboard';
      showToast(successMsg, 'success');
      
      setTimeout(() => setCopiedIndex(null), 1500);
  };

  return (
    <div className="lg:col-span-2 h-full flex flex-col bg-white dark:bg-stone-900 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 bg-white dark:bg-stone-900">
          <div className="h-14 px-4 flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-stone-900 dark:text-stone-100 tracking-tight">{t.configuration}</h3>
              {uploadedImage && (
                <span className="flex h-2 w-2 rounded-full bg-green-500"></span>
              )}
          </div>
          <div className="h-px bg-stone-200 dark:bg-stone-800 mx-4" />
      </div>

      {/* Body */}
      <div className="flex-grow overflow-y-auto p-4 space-y-6 custom-scrollbar">
          
          {/* Upload */}
          <SidebarImageInput
              label={t.marketing.uploadLabel}
              image={uploadedImage}
              onUpload={onUpload}
              onRemove={onRemove}
              onCrop={onCrop}
              onZoom={() => uploadedImage && setModalState({ images: [uploadedImage], index: 0 })}
              heightClass="h-64"
              uploadLabel={t.uploadProduct}
          />
          
          {/* Region Config */}
          <div className="space-y-3">
              <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                {t.marketing.targetRegion}
              </label>
              <input
                type="text"
                value={targetRegion}
                onChange={(e) => setTargetRegion(e.target.value)}
                placeholder="e.g., China, USA, Gen-Z Market"
                className="w-full p-3 text-sm rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:ring-stone-500 focus:border-stone-500"
              />
              <p className="text-[10px] text-stone-400 leading-relaxed">
                  {t.marketing.regionHint}
              </p>
          </div>

          <Divider label={language === 'zh' ? '选择分析师' : 'Select Analyst'} />

          {/* Analyst Selection */}
          <div className="grid grid-cols-2 gap-3">
              <button
                  onClick={() => setAnalyst('A')}
                  className={`p-3 rounded-lg border text-left transition-all ${
                      analyst === 'A' 
                      ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500 shadow-sm ring-1 ring-blue-500/20' 
                      : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 hover:border-blue-300 dark:hover:border-blue-700'
                  }`}
              >
                  <div className="flex justify-between items-start mb-1">
                      <div className="font-bold text-sm text-stone-800 dark:text-stone-200">{language === 'zh' ? '分析师 A' : 'Analyst A'}</div>
                      {analyst === 'A' && <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5"></div>}
                  </div>
                  <div className="text-[10px] text-stone-500 dark:text-stone-400 mb-1.5">
                      {language === 'zh' ? '标准分析 (Flash)' : 'Standard Analysis'}
                  </div>
                  <div className="text-[10px] font-mono text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/40 px-1.5 py-0.5 rounded w-fit">
                      1 {t.points}
                  </div>
              </button>

              <button
                  onClick={() => setAnalyst('B')}
                  className={`p-3 rounded-lg border text-left transition-all ${
                      analyst === 'B' 
                      ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-500 shadow-sm ring-1 ring-purple-500/20' 
                      : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 hover:border-purple-300 dark:hover:border-purple-700'
                  }`}
              >
                  <div className="flex justify-between items-start mb-1">
                      <div className="font-bold text-sm text-stone-800 dark:text-stone-200">{language === 'zh' ? '分析师 B' : 'Analyst B'}</div>
                      {analyst === 'B' && <div className="w-2 h-2 rounded-full bg-purple-500 mt-1.5"></div>}
                  </div>
                  <div className="text-[10px] text-stone-500 dark:text-stone-400 mb-1.5">
                      {language === 'zh' ? '专家分析 (Pro 3.0)' : 'Expert Analysis'}
                  </div>
                  <div className="text-[10px] font-mono text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/40 px-1.5 py-0.5 rounded w-fit">
                      2 {t.points}
                  </div>
              </button>
          </div>

          {/* Generated Copy Section */}
          {analysisResult && analysisResult.generatedCopy && analysisResult.generatedCopy.length > 0 && (
              <div className="space-y-3 animate-fade-in-up">
                  <Divider label={t.marketing.copyTitle} />
                  
                  <div className="space-y-3">
                      {analysisResult.generatedCopy.map((copy, idx) => (
                          <div key={idx} className="bg-stone-50 dark:bg-stone-800/50 rounded-lg border border-stone-200 dark:border-stone-700 p-3 shadow-sm hover:border-blue-300 dark:hover:border-blue-700 transition-colors group">
                              <div className="flex justify-between items-start mb-2">
                                  <div className="flex items-center gap-2">
                                      {/* Platform Icon Placeholders */}
                                      <span className="text-xs font-bold text-stone-700 dark:text-stone-200 bg-stone-200 dark:bg-stone-700 px-1.5 py-0.5 rounded">
                                          {copy.platform}
                                      </span>
                                  </div>
                                  <button 
                                      onClick={() => handleCopy(`${copy.title}\n\n${copy.content}\n\n${copy.hashtags.join(' ')}`, idx)}
                                      className={`text-[10px] px-2 py-1 rounded transition-colors ${copiedIndex === idx ? 'bg-green-100 text-green-700' : 'bg-white dark:bg-stone-700 text-stone-500 hover:text-blue-600 hover:bg-blue-50'}`}
                                  >
                                      {copiedIndex === idx ? t.marketing.copied : t.marketing.copyBtn}
                                  </button>
                              </div>
                              
                              <h4 className="text-xs font-bold text-stone-800 dark:text-stone-100 mb-1 line-clamp-1">{copy.title}</h4>
                              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed whitespace-pre-wrap mb-2 line-clamp-3 group-hover:line-clamp-none transition-all">
                                  {copy.content}
                              </p>
                              <div className="flex flex-wrap gap-1">
                                  {copy.hashtags.map((tag, tIdx) => (
                                      <span key={tIdx} className="text-[9px] text-blue-500 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/10 px-1 rounded">
                                          {tag}
                                      </span>
                                  ))}
                              </div>
                          </div>
                      ))}
                  </div>
              </div>
          )}
      </div>

      <SidebarConfigFooter
        language={language}
        quality={'standard'}
        setQuality={() => {}}
        isProcessing={isProcessing}
        canGenerate={!!uploadedImage}
        onGenerate={onGenerate}
        onStop={onStop}
        actionText={t.marketing.btnAnalyze}
        processingText={t.marketing.analyzing}
        error={error}
        estimatedCost={estimatedCost}
        showQuality={false} // Hide quality control
        disableHDStyle={true}
      />
    </div>
  );
};
