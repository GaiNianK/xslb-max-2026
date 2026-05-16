
import React, { useState, useEffect } from 'react';
import { Language, ImageQuality, AIProductMode, ProductReshootParams, ProductPosterParams, TextToImageParams } from '../types';
import { translations } from '../utils/translations';
import { Divider } from './Divider';
import { SidebarConfigFooter } from './SidebarConfigFooter';
import { SidebarImageInput } from './SidebarImageInput';
import { usePricing } from '../contexts/PricingContext';
import { constructImagePromptOptimization } from '../services/prompts';
import { generateTextWithCustomApi } from '../services/apiClient';
import { PromptTextArea } from './PromptTextArea';

interface AIProductSidebarProps {
  language: Language;
  
  mode: AIProductMode;
  setMode: (m: AIProductMode) => void;
  
  uploadedProduct: string | null;
  onProductUpload: (file: File) => void;
  onRemoveProduct: () => void;
  onCropProduct: () => void;
  dragHandlers: any;
  setModalState: (state: { images: string[], index: number }) => void;
  
  // Extraction
  extractionPrompt: string;
  setExtractionPrompt: (s: string) => void;
  
  // Reshoot
  reshootParams: ProductReshootParams;
  setReshootParams: (p: ProductReshootParams) => void;
  
  // Poster
  posterParams: ProductPosterParams;
  setPosterParams: (p: ProductPosterParams) => void;
  visionAnalysis: string | null;
  isAnalyzing: boolean;
  onAnalyze: () => void;

  // Text To Image
  textToImageParams: TextToImageParams;
  setTextToImageParams: (p: TextToImageParams) => void;
  
  imageCount: number;
  setImageCount: (count: number) => void;
  quality: ImageQuality;
  setQuality: (q: ImageQuality) => void;
  
  isProcessing: boolean;
  canGenerate: boolean;
  onGenerate: () => void;
  onStop?: () => void;
  error: string | null;

  // VIP
  isVip?: boolean;
  setIsVip?: (v: boolean) => void;
}

export const AIProductSidebar: React.FC<AIProductSidebarProps> = ({
  language,
  mode,
  setMode,
  uploadedProduct,
  onProductUpload,
  onRemoveProduct,
  onCropProduct,
  dragHandlers,
  setModalState,
  extractionPrompt,
  setExtractionPrompt,
  reshootParams,
  setReshootParams,
  posterParams,
  setPosterParams,
  visionAnalysis,
  isAnalyzing,
  onAnalyze,
  textToImageParams,
  setTextToImageParams,
  imageCount,
  setImageCount,
  quality,
  setQuality,
  isProcessing,
  canGenerate,
  onGenerate,
  onStop,
  error,
  isVip,
  setIsVip
}) => {
  const t = translations[language];
  const { getCost } = usePricing();
  
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isOptimizingPrompt, setIsOptimizingPrompt] = useState(false);

  // Auto-upgrade quality for text-to-image if it is standard
  useEffect(() => {
      if (mode === 'text-to-image' && quality === 'standard') {
          setQuality('hd');
      }
  }, [mode, quality, setQuality]);

  // Assuming single image extraction cost is same as base SD
  // Reshoot/Poster depends on count and quality
  const estimatedCost = mode === 'extraction' 
      ? getCost('image', 'standard') 
      : getCost('image', quality, isVip) * imageCount;

  const updateReshootParam = (key: keyof ProductReshootParams, value: string) => {
    setReshootParams({ ...reshootParams, [key]: value });
  };

  const updatePosterParam = (key: keyof ProductPosterParams, value: string) => {
    setPosterParams({ ...posterParams, [key]: value });
  };

  const updateTextToImageParam = (key: keyof TextToImageParams, value: string) => {
    setTextToImageParams({ ...textToImageParams, [key]: value });
  };

  const renderSelect = (
      label: string, 
      value: string, 
      onChange: (val: string) => void, 
      options: Record<string, string>
  ) => (
    <div className="space-y-1">
        <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
            {label}
        </label>
        <div className="relative">
          <select
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-full bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 text-sm rounded-lg focus:ring-stone-500 focus:border-stone-500 block p-2.5 appearance-none"
          >
              {Object.entries(options).map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
              ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-stone-500">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
          </div>
        </div>
    </div>
  );

  const getActionText = () => {
      if (mode === 'extraction') return t.extract.btnAction;
      if (mode === 'reshoot') return t.reshoot.btnAction;
      if (mode === 'poster') return t.poster.btnAction;
      return t.textToImage.btnAction;
  };

  // Parse visionAnalysis if it's JSON
  let analysisText = visionAnalysis || "";
  let recommendations: any = null;
  
  if (visionAnalysis) {
      try {
          // Handle potential markdown code blocks from AI
          const cleanJson = visionAnalysis.replace(/```json\n|\n```/g, '').replace(/```/g, '');
          const json = JSON.parse(cleanJson);
          if (json.analysis) analysisText = json.analysis;
          if (json.recommendations) recommendations = json.recommendations;
      } catch (e) {
          // Raw string fallback
          analysisText = visionAnalysis;
      }
  }

  const handleApplyRecommendations = () => {
      if (recommendations) {
          setPosterParams({
              ...posterParams,
              headline: recommendations.headline || posterParams.headline,
              subHeadline: recommendations.subHeadline || posterParams.subHeadline,
              styleKeywords: recommendations.styleKeywords || posterParams.styleKeywords,
              colorTheme: recommendations.colorTheme || posterParams.colorTheme
          });
      }
  };

  const handleCopy = (text: string, field: string) => {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
  };

  const handleOptimizePrompt = async () => {
      if (!textToImageParams.prompt) return;
      setIsOptimizingPrompt(true);
      try {
          const systemInstruction = constructImagePromptOptimization(textToImageParams.prompt);
          // Use text-only generation API
          const optimized = await generateTextWithCustomApi(systemInstruction, []);
          updateTextToImageParam('prompt', optimized);
      } catch (e) {
          console.error("Optimization failed", e);
      } finally {
          setIsOptimizingPrompt(false);
      }
  };

  // Helper to render a recommendation item row
  const renderRecItem = (label: string, value: string, fieldKey: keyof ProductPosterParams) => {
      if (!value) return null;
      return (
          <div className="bg-white dark:bg-stone-900 p-2.5 rounded-lg border border-stone-200 dark:border-stone-700 flex flex-col gap-2 group hover:border-stone-300 dark:hover:border-stone-600 transition-colors">
              <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">{label}</span>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {/* Fill Button */}
                      <button 
                          onClick={() => updatePosterParam(fieldKey, value)}
                          className="p-1 hover:bg-stone-100 dark:hover:bg-stone-800 rounded text-stone-500 dark:text-stone-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                          title={language === 'zh' ? "填入下方表单" : "Fill form"}
                      >
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-.75-4.75a.75.75 0 001.5 0V8.66l1.95 2.1a.75.75 0 101.1-1.02l-3.25-3.5a.75.75 0 00-1.1 0L6.2 9.74a.75.75 0 101.1 1.02l1.95-2.1v4.59z" clipRule="evenodd" />
                          </svg>
                      </button>
                      {/* Copy Button */}
                      <button 
                          onClick={() => handleCopy(value, fieldKey as string)}
                          className="p-1 hover:bg-stone-100 dark:hover:bg-stone-800 rounded text-stone-500 dark:text-stone-400 hover:text-green-600 dark:hover:text-green-400 transition-colors relative"
                          title="Copy"
                      >
                          {copiedField === fieldKey ? (
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-green-500">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                          ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                                  <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
                                  <path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z" />
                              </svg>
                          )}
                      </button>
                  </div>
              </div>
              <div className="text-xs text-stone-800 dark:text-stone-200 font-medium leading-relaxed break-words">
                  {value}
              </div>
          </div>
      );
  };

  return (
    <div className="lg:col-span-2 h-full flex flex-col bg-white dark:bg-stone-900 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 bg-white dark:bg-stone-900">
          <div className="h-14 px-4 flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-stone-900 dark:text-stone-100 tracking-tight">{t.configuration}</h3>
              {uploadedProduct && (
                <span className="flex h-2 w-2 rounded-full bg-green-500"></span>
              )}
          </div>
          <div className="h-px bg-stone-200 dark:bg-stone-800 mx-4" />
      </div>

      {/* Tabs */}
      <div className="flex p-1 mx-4 mt-4 bg-stone-100 dark:bg-stone-800 rounded-lg shrink-0 overflow-x-auto no-scrollbar">
         {(['extraction', 'reshoot', 'poster', 'text-to-image'] as AIProductMode[]).map((m) => (
             <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 px-2 text-xs font-bold rounded-md transition-all whitespace-nowrap ${
                    mode === m 
                    ? 'bg-stone-500 text-white dark:bg-stone-200 dark:text-stone-900 shadow-sm' 
                    : 'text-stone-500 dark:text-stone-400 hover:text-stone-900'
                }`}
             >
                {t.productTabs[m]}
             </button>
         ))}
      </div>

      {/* Body */}
      <div className="flex-grow overflow-y-auto p-4 space-y-6 custom-scrollbar">
          
          {/* Upload - Hide for Text to Image */}
          {mode !== 'text-to-image' && (
              <>
                <SidebarImageInput
                    label={t.labelProduct}
                    image={uploadedProduct}
                    onUpload={onProductUpload}
                    onRemove={onRemoveProduct}
                    onCrop={onCropProduct}
                    onZoom={() => uploadedProduct && setModalState({ images: [uploadedProduct], index: 0 })}
                    heightClass="h-48"
                    uploadLabel={t.uploadProduct}
                />
                <Divider />
              </>
          )}

          {/* Mode Specific Config */}
          {mode === 'extraction' && (
              <div className="space-y-3 animate-fade-in">
                  <PromptTextArea
                    label={t.extract.promptLabel}
                    value={extractionPrompt}
                    onChange={(val) => setExtractionPrompt(val)}
                    placeholder={t.extract.promptPlaceholder}
                    className="h-24"
                  />
              </div>
          )}

          {mode === 'reshoot' && (
              <div className="space-y-4 animate-fade-in">
                 <div className="grid grid-cols-2 gap-3">
                    {renderSelect(t.reshoot.angleLabel, reshootParams.angle, (v) => updateReshootParam('angle', v), t.productOptions.angles)}
                    {renderSelect(t.reshoot.compLabel, reshootParams.composition, (v) => updateReshootParam('composition', v), t.productOptions.compositions)}
                    {renderSelect(t.reshoot.bgLabel, reshootParams.background, (v) => updateReshootParam('background', v), t.productOptions.backgrounds)}
                    {renderSelect(t.reshoot.lightLabel, reshootParams.lighting, (v) => updateReshootParam('lighting', v), t.productOptions.lighting)}
                 </div>
                 
                 <div className="space-y-1">
                    <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                        {t.reshoot.customBgLabel}
                    </label>
                    <input 
                        type="text"
                        value={reshootParams.customBackgroundPrompt || ''}
                        onChange={(e) => updateReshootParam('customBackgroundPrompt', e.target.value)}
                        placeholder={t.reshoot.customBgPlaceholder}
                        className="w-full p-2.5 text-sm rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:ring-stone-500 focus:border-stone-500"
                    />
                 </div>
                 
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                        {t.reshoot.focusLabel}
                    </label>
                    <input 
                        type="text"
                        value={reshootParams.focusArea || ''}
                        onChange={(e) => updateReshootParam('focusArea', e.target.value)}
                        placeholder="e.g., Logo, Texture, Center"
                        className="w-full p-2.5 text-sm rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:ring-stone-500 focus:border-stone-500"
                    />
                 </div>
              </div>
          )}

          {mode === 'poster' && (
              <div className="space-y-4 animate-fade-in">
                  {/* Step 1: Analysis */}
                  <div className="bg-stone-100 dark:bg-stone-800/50 p-4 rounded-lg border border-stone-200 dark:border-stone-700/50 space-y-3">
                      <div className="flex justify-between items-center">
                          <h5 className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase">{t.poster.visionStage}</h5>
                          <button
                            onClick={onAnalyze}
                            disabled={!uploadedProduct || isAnalyzing}
                            className={`px-3 py-1 text-xs font-bold rounded-full transition-colors ${!uploadedProduct || isAnalyzing ? 'bg-stone-200 text-stone-400 dark:bg-stone-700 dark:text-stone-500' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                          >
                             {isAnalyzing ? "..." : `${t.poster.visionBtn} (-1 ${t.points})`}
                          </button>
                      </div>
                      {visionAnalysis ? (
                          <div className="space-y-3">
                              {/* General Analysis Text */}
                              <div className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed opacity-80">
                                {analysisText}
                              </div>
                              
                              {/* Structured Recommendations */}
                              {recommendations && (
                                  <div className="space-y-2 animate-fade-in-up">
                                      <div className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider pt-2 border-t border-stone-200 dark:border-stone-700">
                                          {language === 'zh' ? 'AI 推荐方案' : 'AI Recommendations'}
                                      </div>
                                      {renderRecItem(t.poster.headlineLabel, recommendations.headline, 'headline')}
                                      {renderRecItem(t.poster.subHeadlineLabel, recommendations.subHeadline, 'subHeadline')}
                                      {renderRecItem(t.poster.styleLabel, recommendations.styleKeywords, 'styleKeywords')}
                                      {renderRecItem(t.poster.colorLabel, recommendations.colorTheme, 'colorTheme')}
                                      
                                      <button 
                                        onClick={handleApplyRecommendations}
                                        className="w-full mt-2 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors shadow-sm flex items-center justify-center gap-2"
                                      >
                                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                                            <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                                          </svg>
                                          {language === 'zh' ? '一键应用全部推荐' : 'Apply All Recommendations'}
                                      </button>
                                  </div>
                              )}
                          </div>
                      ) : (
                          <p className="text-[10px] text-stone-400 italic">Analyze the product first to get AI recommendations.</p>
                      )}
                  </div>

                  {/* Step 2: Design */}
                  <div className="space-y-3 pt-2">
                      <div className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                          {language === 'zh' ? '海报配置' : 'Poster Config'}
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">{t.poster.headlineLabel}</label>
                        <input 
                            type="text" value={posterParams.headline} onChange={(e) => updatePosterParam('headline', e.target.value)}
                            className="w-full p-2.5 text-sm rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">{t.poster.subHeadlineLabel}</label>
                        <input 
                            type="text" value={posterParams.subHeadline} onChange={(e) => updatePosterParam('subHeadline', e.target.value)}
                            className="w-full p-2.5 text-sm rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">{t.poster.styleLabel}</label>
                            <input 
                                type="text" value={posterParams.styleKeywords} onChange={(e) => updatePosterParam('styleKeywords', e.target.value)}
                                placeholder="e.g. Minimalist"
                                className="w-full p-2.5 text-sm rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">{t.poster.colorLabel}</label>
                            <input 
                                type="text" value={posterParams.colorTheme} onChange={(e) => updatePosterParam('colorTheme', e.target.value)}
                                placeholder="e.g. Red & Black"
                                className="w-full p-2.5 text-sm rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {mode === 'text-to-image' && (
              <div className="space-y-4 animate-fade-in">
                  <div className="space-y-1">
                      <PromptTextArea
                          label={t.textToImage.promptLabel}
                          value={textToImageParams.prompt}
                          onChange={(val) => updateTextToImageParam('prompt', val)}
                          placeholder={t.textToImage.promptPlaceholder}
                          className="h-32"
                      />
                      <button
                          onClick={handleOptimizePrompt}
                          disabled={!textToImageParams.prompt || isOptimizingPrompt}
                          className={`w-full mt-2 py-2 text-xs font-bold rounded-lg transition-colors border border-dashed border-stone-300 dark:border-stone-700 flex items-center justify-center gap-2
                              ${isOptimizingPrompt ? 'text-stone-400 bg-stone-100' : 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/10'}`}
                      >
                          {isOptimizingPrompt ? "Optimizing..." : t.textToImage.btnOptimize}
                      </button>
                  </div>

                  {renderSelect(t.textToImage.aspectRatioLabel, textToImageParams.aspectRatio, (v) => updateTextToImageParam('aspectRatio', v), t.productOptions.aspectRatios)}
              </div>
          )}
      </div>

      <SidebarConfigFooter
        language={language}
        quality={mode === 'poster' ? 'hd' : quality}
        setQuality={mode === 'poster' ? () => {} : setQuality}
        qualityLocked={mode === 'poster'} 
        // Only allow HD/UHD for text-to-image mode
        allowedQualities={mode === 'text-to-image' ? ['hd', 'uhd'] : ['standard', 'hd', 'uhd']}
        imageCount={imageCount}
        setImageCount={setImageCount}
        isProcessing={isProcessing}
        canGenerate={canGenerate}
        onGenerate={onGenerate}
        onStop={onStop}
        actionText={getActionText()}
        processingText={t.btnGenerating}
        error={error}
        estimatedCost={estimatedCost}
        isVip={isVip}
        setIsVip={setIsVip}
      />
    </div>
  );
};
