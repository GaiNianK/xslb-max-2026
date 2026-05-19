
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Language } from '../types';
import { translations } from '../utils/translations';
import { fetchGlobalApiSettings } from '../services/apiClient';
import { getDirectorSystemInstruction } from '../services/geminiService';

interface PromptCopilotProps {
  language: Language;
  currentPrompt: string;
  onUpdatePrompt: (newPrompt: string) => void;
  images?: string[]; // Optional, used for Fullscreen view
}

interface Message {
  role: 'user' | 'model';
  text: string;
  options?: string[]; // Extracted buttons
}

// Helper for base64
const getBase64 = (dataUrl: string) => {
    const [header, base64Data] = dataUrl.split(',');
    const mimeType = header.match(/:(.*?);/)?.[1] || 'image/png';
    return { mimeType, data: base64Data };
}

export const PromptCopilot: React.FC<PromptCopilotProps> = ({ language, currentPrompt, onUpdatePrompt, images = [] }) => {
  const t = translations[language];
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Multi-select state for the LATEST message options
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);

  const chatSessionRef = useRef<any>(null); // Kept for logic compatibility but likely unused if purely REST
  const fullscreenMessagesEndRef = useRef<HTMLDivElement>(null);
  const hasInitialized = useRef(false);

  // Auto-scroll to bottom
  useEffect(() => {
    if (isFullscreen) {
        fullscreenMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isFullscreen, selectedOptions]); 

  // Reset chat when language changes
  useEffect(() => {
      chatSessionRef.current = null;
      setMessages([]);
      hasInitialized.current = false;
      initChat();
  }, [language]);

  // Clear selection when loading starts
  useEffect(() => {
      if (isLoading) {
          setSelectedOptions([]);
      }
  }, [isLoading]);

  // Init on mount
  useEffect(() => {
      if (!hasInitialized.current) {
          initChat();
          hasInitialized.current = true;
      }
  }, []);

  const getCustomSettings = async () => {
      const globalCfg = await fetchGlobalApiSettings();
      const isDev = localStorage.getItem('vogue_dev_mode') === 'true';
      const localUrl = localStorage.getItem('vogue_custom_url');
      const baseUrl = isDev && localUrl ? localUrl : globalCfg.baseUrl;
      const apiKey = localStorage.getItem('vogue_custom_key') || '';
      return { baseUrl, apiKey };
  };

  // Initialize Chat
  const initChat = async () => {
      const { apiKey } = await getCustomSettings();
      const shouldShowGuide = messages.length === 0 && !currentPrompt && (!images || images.length === 0);

      // Check config existence first
      if (!apiKey) {
          setMessages([{ role: 'model', text: "Please configure your API Key in Settings to use the Director." }]);
          return;
      }

      if (messages.length === 0) {
          if (shouldShowGuide) {
              setMessages([{ role: 'model', text: t.directorInitialGuide }]);
              return;
          }

          setIsLoading(true);
          try {
              await generateCustomApiResponse("", true);
          } catch (e) {
              console.error("Custom API Init failed", e);
              setMessages(prev => [...prev, { role: 'model', text: "Connection failed. Please check your Custom API settings." }]);
          } finally {
              setIsLoading(false);
          }
      }
  };

  // --- Custom API Logic ---
  const generateCustomApiResponse = async (userText: string, isInit: boolean = false, attachImages: boolean = false) => {
      const { baseUrl, apiKey } = await getCustomSettings();
      if (!baseUrl || !apiKey) throw new Error("Missing Custom API Config");

      let endpoint = baseUrl;
      if (endpoint.endsWith('/')) endpoint = endpoint.slice(0, -1);
      if (!endpoint.includes('/chat/completions')) {
          if (!endpoint.endsWith('/v1')) endpoint = `${endpoint}/v1/chat/completions`;
          else endpoint = `${endpoint}/chat/completions`;
      }

      const systemInstruction = getDirectorSystemInstruction(language);
      const apiMessages = [{ role: "system", content: systemInstruction }];

      messages.forEach(msg => {
          if (msg.text !== "...") {
              apiMessages.push({ role: msg.role === 'model' ? 'assistant' : 'user', content: msg.text });
          }
      });

      const isZh = language === 'zh';
      const validImages = images.filter(img => img && img.length > 0);

      if (isInit) {
          if (validImages.length > 0) {
              const contentArr: any[] = [];
              const contextText = isZh 
                    ? `参考图片已上传。当前提示词：“${currentPrompt}”。请执行5层架构检查，针对缺失的最高优先级维度（如动态、运镜）提问。`
                    : `Ref images uploaded. Current prompt: "${currentPrompt}". Perform 5-layer audit. Ask about missing high-priority layer (Action/Camera).`;
              
              contentArr.push({ type: "text", text: contextText });
              validImages.forEach(img => {
                  contentArr.push({ type: "image_url", image_url: { url: img } });
              });
              apiMessages.push({ role: "user", content: contentArr as any });
          } else {
              const triggerMsg = isZh
                ? `当前提示词：“${currentPrompt}”。请开始引导构建完美提示词，优先询问缺失的动态或运镜。`
                : `Current prompt: "${currentPrompt}". Start guiding to build perfect prompt. Prioritize missing Action/Camera.`;
              apiMessages.push({ role: "user", content: triggerMsg });
          }
      } else {
          // Standard user message - Attach images if requested to analyze together
          if (attachImages && validImages.length > 0) {
              const contentArr: any[] = [];
              contentArr.push({ type: "text", text: `User Input: "${userText}". (Current Prompt Context: "${currentPrompt}"). Analyze context and ask next missing layer.` });
              validImages.forEach(img => {
                  contentArr.push({ type: "image_url", image_url: { url: img } });
              });
              apiMessages.push({ role: "user", content: contentArr as any });
          } else {
              const contextMsg = `User Input: "${userText}". (Current Prompt Context: "${currentPrompt}"). Check what is still missing (Action -> Camera -> Lighting) and ask next.`;
              apiMessages.push({ role: "user", content: contextMsg });
          }
      }

      const resp = await fetch('/api/proxy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
              targetUrl: endpoint,
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${apiKey}`
              },
              body: {
                  model: 'gemini-2.5-flash',
                  messages: apiMessages,
                  stream: true
              }
          })
      });

      if (!resp.ok) {
          const errText = await resp.text();
          throw new Error(`Copilot API Error: ${resp.status} ${errText.slice(0, 100)}`);
      }

      const reader = resp.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      
      setMessages(prev => [...prev, { role: 'model', text: "..." }]);

      if (reader) {
          while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              const chunk = decoder.decode(value);
              const lines = chunk.split('\n');
              for (const line of lines) {
                  if (line.startsWith('data: ') && line !== 'data: [DONE]') {
                      try {
                          const json = JSON.parse(line.slice(6));
                          const content = json.choices[0]?.delta?.content || "";
                          fullText += content;
                      } catch (e) {}
                  }
              }
          }
      }
      
      handleStreamComplete(fullText);
  };

  const handleSend = async (text: string) => {
      if (!text.trim() || isLoading) return;
      
      const userMsg: Message = { role: 'user', text };
      setMessages(prev => [...prev, userMsg]);
      setInput('');
      setIsLoading(true);

      const validImages = images.filter(img => img && img.length > 0);

      try {
          // Pass true to attachImages if images exist to allow combined analysis
          await generateCustomApiResponse(text, false, validImages.length > 0);
      } catch (e) {
          console.error("Chat failed", e);
          setMessages(prev => {
              const newArr = [...prev];
              if (newArr.length > 0 && newArr[newArr.length - 1].text === "...") {
                  newArr[newArr.length - 1] = { role: 'model', text: "Director is taking a break (Error). Please check your connection." };
              } else {
                  newArr.push({ role: 'model', text: "Director is taking a break (Error). Please check your connection." });
              }
              return newArr;
          });
      } finally {
          setIsLoading(false);
      }
  };

  const handleStreamComplete = (fullText: string) => {
      let cleanText = fullText;
      const updateMatch = cleanText.match(/\[PROMPT_UPDATE\]([\s\S]*?)\[\/PROMPT_UPDATE\]/);
      if (updateMatch) {
          const newPrompt = updateMatch[1].trim();
          onUpdatePrompt(newPrompt);
          cleanText = cleanText.replace(updateMatch[0], '').trim();
      }

      const lines = cleanText.split('\n');
      const options: string[] = [];
      const cleanLines: string[] = [];

      const listRegex = /^(\d+\.|[A-Za-z]\.|[\-\*]|\*\*\d+\.?\*\*|\*\*[A-Za-z]\.?\*\*|Option\s\d+:|选项\s*\d+[：:])\s+(.*)$/i;

      lines.forEach(line => {
          const trimmed = line.trim();
          if (!trimmed) return; // Skip empty lines during parsing

          const match = trimmed.match(listRegex);
          
          if (match && match[2]) {
              let content = match[2].trim();
              
              // Enhanced Heuristic
              const isQuestion = content.endsWith('?') || content.endsWith('？') || content.endsWith(':') || content.endsWith('：') || content.includes('? ');
              const isHeader = content.startsWith('**') && (content.includes('Scene') || content.includes('Style'));
              
              if (isQuestion || isHeader) {
                  cleanLines.push(trimmed);
                  return;
              }

              if (content.startsWith('**') && content.endsWith('**')) {
                  content = content.substring(2, content.length - 2);
              }
              options.push(content);
          } else {
              cleanLines.push(line);
          }
      });

      const displayText = cleanLines.join('\n').trim();

      setMessages(prev => {
          const newArr = [...prev];
          // Replace loading placeholder if present
          if (newArr.length > 0 && newArr[newArr.length - 1].text === "...") {
             newArr[newArr.length - 1] = { 
                role: 'model', 
                text: displayText, 
                options: options.length > 0 ? options : undefined 
            };
          } else {
             newArr.push({ 
                role: 'model', 
                text: displayText, 
                options: options.length > 0 ? options : undefined 
            });
          }
          return newArr;
      });
  };

  const handleReset = () => {
      chatSessionRef.current = null;
      setMessages([]);
      initChat();
  };

  const handleUndo = () => {
      if (messages.length >= 2) {
          setMessages(prev => prev.slice(0, -2));
      }
  };

  const formatMessage = (text: string) => {
      const parts = text.split(/(\*\*.*?\*\*)/g);
      return parts.map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
              // Strong styling for headings within the AI text
              return <span key={i} className="text-stone-900 dark:text-stone-200 font-bold">{part.slice(2, -2)}</span>;
          }
          return part;
      });
  };

  // Option Selection Handlers
  const toggleOption = (option: string) => {
      setSelectedOptions(prev => {
          if (prev.includes(option)) {
              return prev.filter(o => o !== option);
          } else {
              return [...prev, option];
          }
      });
  };

  const handleSendSelected = () => {
      if (selectedOptions.length === 0) return;
      const selectionText = selectedOptions.join(", ");
      
      // 1. Update the visible prompt immediately (Append)
      // Check if prompt needs a comma separator
      const separator = currentPrompt.trim().length > 0 && !currentPrompt.trim().endsWith('，') && !currentPrompt.trim().endsWith(',') ? '，' : '';
      const newPrompt = `${currentPrompt}${separator}${selectionText}`;
      onUpdatePrompt(newPrompt);

      // 2. Clear selection
      setSelectedOptions([]);

      // 3. Ask AI for the next step based on this update
      handleSend(`用户选择了：${selectionText}。请将其加入考量，并严格按照5层金字塔架构，提出下一个缺失的、优先级最高的视觉细节问题。`);
  };

  return (
    <>
        {/* Launcher Banner (Default View) */}
        <div 
            onClick={() => setIsFullscreen(true)}
            className="relative overflow-hidden rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 p-4 text-white cursor-pointer shadow-md group transition-all hover:scale-[1.02] mt-4"
        >
            <div className="relative z-10 flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm w-fit">
                    <span className="text-lg">✨</span>
                </div>
                <div>
                    <h4 className="font-bold text-sm">{t.directorTitle}</h4>
                    <p className="text-[10px] text-white/80 opacity-90">{t.directorSubtitle}</p>
                </div>
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 ml-auto opacity-70 group-hover:translate-x-1 transition-transform">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
            </div>
        </div>

        {/* FULLSCREEN MODAL */}
        {isFullscreen && createPortal(
            <div className="fixed inset-0 z-[9999] bg-stone-50 dark:bg-[#0f1115] animate-fade-in flex flex-col transition-colors duration-300">
                <div className="h-16 px-6 border-b border-stone-200 dark:border-[#1c1e24] flex items-center justify-between bg-white dark:bg-[#0f1115] shrink-0 z-20">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-stone-900 dark:text-white">
                            <span className="text-2xl">✨</span>
                            <div>
                                <h2 className="text-lg font-bold">{t.directorTitle}</h2>
                                <p className="text-xs text-stone-500 dark:text-stone-400">{t.directorFocusMode}</p>
                            </div>
                        </div>
                    </div>
                    <button 
                        onClick={() => setIsFullscreen(false)}
                        className="px-4 py-2 bg-stone-100 dark:bg-[#1c1e24] text-stone-600 dark:text-stone-300 rounded-lg hover:bg-stone-200 dark:hover:bg-[#2a2d35] text-sm font-medium transition-colors flex items-center gap-2"
                    >
                        <span>{t.directorExitFullscreen}</span>
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5M15 15l5.25 5.25" />
                        </svg>
                    </button>
                </div>

                <div className="flex-grow flex overflow-hidden">
                    {/* LEFT COLUMN: Context */}
                    <div className="w-[30%] border-r border-stone-200 dark:border-[#1c1e24] p-6 flex flex-col gap-6 overflow-y-auto bg-stone-50 dark:bg-[#13151a] custom-scrollbar">
                        <div>
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider">{t.directorRefImages}</h3>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {images.filter(img => img).map((img, i) => (
                                    <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-stone-200 dark:border-[#2a2d35] bg-stone-200 dark:bg-black">
                                        <img src={img} alt={`Ref ${i}`} className="w-full h-full object-contain" />
                                    </div>
                                ))}
                                {(!images || images.length === 0) && (
                                    <div className="text-xs text-stone-500 italic p-2">{t.directorNoImages}</div>
                                )}
                            </div>
                        </div>
                        <div className="flex-grow flex flex-col">
                            <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">{t.directorCurrentPrompt}</h3>
                            <textarea 
                                value={currentPrompt}
                                onChange={(e) => onUpdatePrompt(e.target.value)}
                                className="w-full flex-grow p-4 text-sm rounded-xl border border-stone-200 dark:border-[#2a2d35] bg-white dark:bg-[#0f1115] text-stone-800 dark:text-stone-200 resize-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none shadow-sm"
                                placeholder="Prompt will update here..."
                            />
                        </div>
                    </div>

                    {/* RIGHT COLUMN: Chat */}
                    <div className="w-[70%] flex flex-col bg-white dark:bg-[#0f1115] relative">
                        <div className="flex-grow overflow-y-auto p-8 space-y-6 custom-scrollbar bg-stone-50 dark:bg-[#0f1115]">
                            {messages.map((msg, idx) => (
                                <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                    {msg.text && (
                                        <div className={`max-w-[80%] rounded-2xl px-6 py-4 text-base leading-relaxed shadow-sm whitespace-pre-wrap ${
                                            msg.role === 'user' 
                                            ? 'bg-blue-600 text-white rounded-br-sm' 
                                            : 'bg-white dark:bg-[#1e2026] text-stone-600 dark:text-stone-400 border border-stone-200 dark:border-stone-800 rounded-bl-sm font-medium'
                                        }`}>
                                            {formatMessage(msg.text)}
                                        </div>
                                    )}
                                    
                                    {/* Fullscreen Options Grid */}
                                    {msg.options && (
                                        <div className="flex flex-col gap-3 mt-3 w-full max-w-[80%] animate-fade-in-up">
                                            <div className="grid grid-cols-1 gap-3">
                                                {msg.options.map((opt, i) => {
                                                    const isSelected = selectedOptions.includes(opt);
                                                    const isLastMessage = idx === messages.length - 1;
                                                    return (
                                                        <button
                                                            key={i}
                                                            onClick={() => isLastMessage && toggleOption(opt)}
                                                            disabled={isLoading || !isLastMessage}
                                                            className={`relative flex items-start gap-4 p-4 rounded-xl text-left transition-all border group
                                                                ${isSelected 
                                                                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500 shadow-md ring-1 ring-blue-500/20' 
                                                                    : isLastMessage 
                                                                        ? 'bg-white dark:bg-[#1e2026] border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800 hover:border-stone-300 dark:hover:border-stone-600 shadow-sm'
                                                                        : 'bg-stone-100 dark:bg-stone-800 border-transparent text-stone-400 cursor-default opacity-60'
                                                                }
                                                            `}
                                                        >
                                                            <div className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'bg-blue-500 border-blue-500' : 'bg-white dark:bg-stone-700 border-stone-300 dark:border-stone-600 group-hover:border-blue-400'}`}>
                                                                {isSelected && (
                                                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-white">
                                                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                                    </svg>
                                                                )}
                                                            </div>
                                                            <span className={`text-base leading-relaxed font-semibold ${isSelected ? 'text-blue-800 dark:text-blue-100' : 'text-stone-900 dark:text-stone-100'}`}>
                                                                {opt}
                                                            </span>
                                                        </button>
                                                    )
                                                })}
                                            </div>
                                            {idx === messages.length - 1 && selectedOptions.length > 0 && (
                                                <div className="flex justify-end pt-2 animate-fade-in">
                                                    <button
                                                        onClick={handleSendSelected}
                                                        disabled={isLoading}
                                                        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-full shadow-lg transition-all flex items-center gap-2 transform active:scale-95"
                                                    >
                                                        <span>{language === 'zh' ? '添加所选并继续' : 'Add Selected & Continue'}</span>
                                                        <span className="bg-white/20 px-2 py-0.5 rounded text-xs">{selectedOptions.length}</span>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex items-start animate-pulse">
                                    <div className="bg-white dark:bg-[#1e2026] rounded-2xl px-6 py-4 border border-stone-200 dark:border-stone-800">
                                        <div className="flex gap-2">
                                            <div className="w-2 h-2 bg-stone-400 dark:bg-stone-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                                            <div className="w-2 h-2 bg-stone-400 dark:bg-stone-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                            <div className="w-2 h-2 bg-stone-400 dark:bg-stone-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={fullscreenMessagesEndRef} />
                        </div>

                        <div className="p-6 border-t border-stone-200 dark:border-[#1c1e24] bg-white dark:bg-[#0f1115]">
                            <div className="max-w-4xl mx-auto">
                                <div className="flex gap-3 mb-3 overflow-x-auto pb-1 custom-scrollbar">
                                    {messages.length > 0 && (
                                        <>
                                            <button onClick={handleUndo} className="text-xs text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 whitespace-nowrap px-3 py-1.5 bg-stone-100 dark:bg-[#1e2026] rounded-full hover:bg-stone-200 dark:hover:bg-[#2a2d35] transition-colors border border-stone-200 dark:border-stone-800">{t.directorUndo}</button>
                                            <button onClick={handleReset} className="text-xs text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 whitespace-nowrap px-3 py-1.5 bg-stone-100 dark:bg-[#1e2026] rounded-full hover:bg-stone-200 dark:hover:bg-[#2a2d35] transition-colors border border-stone-200 dark:border-stone-800">{t.directorReset}</button>
                                        </>
                                    )}
                                </div>
                                <div className="relative flex items-center shadow-lg dark:shadow-2xl">
                                    <input
                                        type="text"
                                        value={input}
                                        onChange={(e) => setInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSend(input)}
                                        placeholder={t.directorPlaceholder}
                                        className="w-full bg-stone-50 dark:bg-[#16181d] text-stone-800 dark:text-stone-200 text-base rounded-2xl pl-6 pr-14 py-4 border border-stone-200 dark:border-stone-700 focus:outline-none focus:border-blue-500 transition-colors placeholder-stone-400 dark:placeholder-stone-600"
                                        autoFocus
                                    />
                                    <button 
                                        onClick={() => handleSend(input)}
                                        disabled={!input.trim() || isLoading}
                                        className="absolute right-2 p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-50 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 transform rotate-90">
                                            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>,
            document.body
        )}
    </>
  );
};
