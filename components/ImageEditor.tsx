import React, { useRef, useState, useEffect } from 'react';
import { Language } from '../types';
import { translations } from '../utils/translations';

interface ImageEditorProps {
  imageSrc: string;
  mode: 'draw' | 'mask';
  initialImage?: string | null;
  onSave: (resultImage: string, layerImage: string) => void;
  onCancel: () => void;
  language: Language;
}

export const ImageEditor: React.FC<ImageEditorProps> = ({ 
  imageSrc, 
  mode, 
  initialImage,
  onSave, 
  onCancel,
  language
}) => {
  const t = translations[language].editor;

  // Tools
  const [tool, setTool] = useState<'brush' | 'eraser'>('brush');
  const [brushSize, setBrushSize] = useState(20);
  const [brushColor, setBrushColor] = useState('#000000');
  
  // History
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyStep, setHistoryStep] = useState(-1);
  
  // Display & Interaction State
  const [scaleDisplay, setScaleDisplay] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: -100, y: -100 });
  const [isCursorVisible, setIsCursorVisible] = useState(false);

  // Refs
  const transformRef = useRef({ x: 0, y: 0, scale: 1 });
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseImageRef = useRef<HTMLImageElement>(null);
  
  // Interaction Refs for performance
  const isDrawingRef = useRef(false);
  const lastPanPos = useRef({ x: 0, y: 0 });
  const lastDrawPos = useRef({ x: 0, y: 0 });

  // Initialize Canvas & History when image loads
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    
    centerImage(img.naturalWidth, img.naturalHeight);

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
        // If we have an existing layer (mask or drawing), load it
        if (initialImage) {
            const layerImg = new Image();
            layerImg.src = initialImage;
            layerImg.crossOrigin = "anonymous";
            layerImg.onload = () => {
                ctx.drawImage(layerImg, 0, 0);
                saveHistory();
            };
        } else {
            saveHistory(); // Save initial empty state
        }
    }
  };

  const centerImage = (imgWidth: number, imgHeight: number) => {
      const tryCenter = () => {
        if (!containerRef.current || !contentRef.current) return;
        const container = containerRef.current;
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        
        if (cw === 0 || ch === 0 || imgWidth === 0) {
            requestAnimationFrame(tryCenter);
            return;
        }

        const scale = Math.min(cw / imgWidth, ch / imgHeight) * 0.9; 
        const x = (cw - imgWidth * scale) / 2;
        const y = (ch - imgHeight * scale) / 2;

        transformRef.current = { x, y, scale };
        updateTransformStyle();
      };
      requestAnimationFrame(tryCenter);
  };

  const updateTransformStyle = () => {
      if (contentRef.current) {
          const { x, y, scale } = transformRef.current;
          contentRef.current.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
          setScaleDisplay(scale);
      }
  };

  // --- History ---
  const saveHistory = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const newHistory = history.slice(0, historyStep + 1);
      newHistory.push(imageData);
      
      if (newHistory.length > 20) newHistory.shift();
      
      setHistory(newHistory);
      setHistoryStep(newHistory.length - 1);
  };

  const handleUndo = () => {
      if (historyStep > 0) {
          const prevStep = historyStep - 1;
          setHistoryStep(prevStep);
          const ctx = canvasRef.current?.getContext('2d');
          if (ctx && history[prevStep]) {
            ctx.putImageData(history[prevStep], 0, 0);
          }
      }
  };

  const handleReset = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx && history.length > 0 && history[0]) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          // Restore to initial state instead of completely blank
          ctx.putImageData(history[0], 0, 0);
          setHistory(prev => [prev[0]]);
          setHistoryStep(0);
      }
  };

  // --- Interaction ---
  const getCanvasPos = (clientX: number, clientY: number) => {
      if (!contentRef.current) return { x: 0, y: 0 };
      const rect = contentRef.current.getBoundingClientRect();
      const scale = transformRef.current.scale;
      return {
          x: (clientX - rect.left) / scale,
          y: (clientY - rect.top) / scale
      };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
     if (e.button === 1) { // Middle Mouse for Pan
        e.preventDefault();
        setIsPanning(true);
        lastPanPos.current = { x: e.clientX, y: e.clientY };
     } else if (e.button === 0) { // Left Mouse for Draw
        isDrawingRef.current = true;
        startDrawing(e.clientX, e.clientY);
     }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
     if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
     }
     
     if (isPanning) {
        e.preventDefault();
        const dx = e.clientX - lastPanPos.current.x;
        const dy = e.clientY - lastPanPos.current.y;
        
        transformRef.current.x += dx;
        transformRef.current.y += dy;
        lastPanPos.current = { x: e.clientX, y: e.clientY };
        requestAnimationFrame(updateTransformStyle);
     } else if (isDrawingRef.current) {
        e.preventDefault();
        draw(e.clientX, e.clientY);
     }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
     if (isPanning && e.button === 1) {
        setIsPanning(false);
     }
     if (isDrawingRef.current && e.button === 0) {
        isDrawingRef.current = false;
        saveHistory();
     }
  };

  const handleWheel = (e: React.WheelEvent) => {
     e.preventDefault();
     const rect = containerRef.current!.getBoundingClientRect();
     const mouseX = e.clientX - rect.left;
     const mouseY = e.clientY - rect.top;

     const zoomIntensity = 0.1;
     const direction = e.deltaY < 0 ? 1 : -1;
     const { x, y, scale } = transformRef.current;
     
     const newScale = Math.min(Math.max(0.1, scale + direction * zoomIntensity * scale), 10);
     
     const worldX = (mouseX - x) / scale;
     const worldY = (mouseY - y) / scale;

     transformRef.current.x = mouseX - worldX * newScale;
     transformRef.current.y = mouseY - worldY * newScale;
     transformRef.current.scale = newScale;

     requestAnimationFrame(updateTransformStyle);
  };

  // --- Drawing Logic ---
  const startDrawing = (clientX: number, clientY: number) => {
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;
      
      const { x, y } = getCanvasPos(clientX, clientY);
      
      ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
      // In Mask mode, always draw white (screen blend mode will handle display)
      ctx.strokeStyle = mode === 'mask' ? 'rgba(255, 255, 255, 1)' : brushColor;
      
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y); // Draw initial dot
      ctx.stroke();
      
      lastDrawPos.current = { x, y };
  };

  const draw = (clientX: number, clientY: number) => {
      if (!isDrawingRef.current) return;
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;
      const { x, y } = getCanvasPos(clientX, clientY);
      
      ctx.beginPath();
      ctx.moveTo(lastDrawPos.current.x, lastDrawPos.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      
      lastDrawPos.current = { x, y };
  };

  // --- Saving ---
  const handleSave = () => {
      const canvas = canvasRef.current;
      const baseImg = baseImageRef.current;
      if (!canvas || !baseImg) return;

      // 1. Get the Layer (Transparent with strokes) - This is what we reload for editing
      const layerData = canvas.toDataURL('image/png');

      // 2. Get the Composite - This is what we use for the API/Display
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const ctx = tempCanvas.getContext('2d');
      if (!ctx) return;

      if (mode === 'draw') {
          // Composite = Base Image + Layer
          ctx.drawImage(baseImg, 0, 0);
          ctx.drawImage(canvas, 0, 0);
      } else { 
          // Mask Composite = Black Background + White Strokes
          ctx.fillStyle = 'black';
          ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
          // Draw the layer (which is white) on top of black
          ctx.drawImage(canvas, 0, 0); 
      }

      const compositeData = tempCanvas.toDataURL('image/png');

      // Return both:
      // compositeData -> Used for display in UI and sent to API
      // layerData -> Saved in state to be re-loaded into this editor later (preserving transparency)
      onSave(compositeData, layerData);
  };

  // Helpers
  const zoomIn = () => {
     transformRef.current.scale = Math.min(transformRef.current.scale * 1.2, 10);
     updateTransformStyle();
  };
  const zoomOut = () => {
     transformRef.current.scale = Math.max(transformRef.current.scale / 1.2, 0.1);
     updateTransformStyle();
  };
  const resetView = () => {
      if(baseImageRef.current) centerImage(baseImageRef.current.naturalWidth, baseImageRef.current.naturalHeight);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-stone-900/95 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white dark:bg-stone-900 w-full max-w-5xl rounded-xl overflow-hidden shadow-2xl flex flex-col h-[90vh]">
        
        <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex justify-between items-center bg-white dark:bg-stone-900 z-10 shrink-0">
          <div className="flex items-center gap-3">
            <h3 className="font-serif font-bold text-lg text-stone-800 dark:text-stone-100 flex items-center gap-2">
              {mode === 'draw' ? t.titleDraw : t.titleMask}
            </h3>
            {/* Help Tooltip */}
            <div className="relative group">
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-stone-400 dark:text-stone-500 cursor-help">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
               </svg>
               <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-60 bg-stone-800 text-white text-xs rounded-lg p-3 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                   <h4 className="font-bold mb-1 border-b border-stone-600 pb-1">{t.helpTitle}</h4>
                   <ul className="list-disc list-inside space-y-1 mt-2">
                      <li>{t.helpDraw}</li>
                      <li>{t.helpPan}</li>
                      <li>{t.helpZoom}</li>
                   </ul>
                   <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-b-4 border-b-stone-800"></div>
               </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={onCancel} className="px-4 py-2 text-sm rounded-full text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors">
              {t.cancel}
            </button>
            <button onClick={handleSave} className="px-6 py-2 text-sm rounded-full bg-stone-900 dark:bg-stone-50 text-white dark:text-stone-900 hover:opacity-90 transition-opacity shadow-sm font-medium">
              {t.save}
            </button>
          </div>
        </div>

        <div 
            className="relative flex-grow bg-stone-100 dark:bg-stone-950 overflow-hidden touch-none" 
            ref={containerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerEnter={() => setIsCursorVisible(true)}
            onPointerLeave={() => { setIsCursorVisible(false); handlePointerUp({ button: isPanning ? 1 : 0 } as React.PointerEvent); }}
            onWheel={handleWheel}
            onContextMenu={(e) => e.preventDefault()}
            style={{ cursor: isPanning ? 'grabbing' : isCursorVisible ? 'none' : 'default' }}
        >
             <div ref={contentRef} className="absolute top-0 left-0 origin-top-left will-change-transform pointer-events-none">
                 <img 
                    ref={baseImageRef}
                    src={imageSrc}
                    className="block select-none max-w-none"
                    alt="Base"
                    draggable={false}
                    onLoad={handleImageLoad}
                    crossOrigin="anonymous"
                 />
                 <canvas 
                    ref={canvasRef}
                    className="absolute inset-0"
                    style={{ 
                      maxWidth: 'none', 
                      mixBlendMode: mode === 'mask' ? 'screen' : 'normal',
                      opacity: mode === 'mask' ? 0.7 : 1
                    }}
                 />
             </div>
            
             {/* Brush Cursor */}
            <div
                className="absolute rounded-full border border-stone-600 dark:border-stone-400 pointer-events-none"
                style={{
                    visibility: isCursorVisible && !isPanning ? 'visible' : 'hidden',
                    width: `${brushSize * transformRef.current.scale}px`,
                    height: `${brushSize * transformRef.current.scale}px`,
                    left: `${cursorPos.x}px`,
                    top: `${cursorPos.y}px`,
                    transform: 'translate(-50%, -50%)',
                    transition: 'width 100ms ease, height 100ms ease',
                }}
            />

             <div className="absolute bottom-6 right-6 flex flex-col gap-2 bg-white/90 dark:bg-stone-800/90 backdrop-blur shadow-lg rounded-lg p-1.5 border border-stone-200 dark:border-stone-700">
                <button onClick={zoomIn} className="p-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded text-stone-600 dark:text-stone-300">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                </button>
                <div className="px-2 text-[10px] text-center font-mono text-stone-500">{Math.round(scaleDisplay * 100)}%</div>
                <button onClick={zoomOut} className="p-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded text-stone-600 dark:text-stone-300">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" /></svg>
                </button>
                <div className="h-px bg-stone-200 dark:bg-stone-700 my-0.5"></div>
                <button onClick={resetView} className="p-2 hover:bg-stone-100 dark:hover:bg-stone-700 rounded text-stone-600 dark:text-stone-300" title={t.fitToScreen}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" /></svg>
                </button>
             </div>
        </div>

        <div className="p-3 bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 flex items-center justify-center z-10 shrink-0 gap-6">
            <div className="flex bg-stone-100 dark:bg-stone-800 p-1 rounded-lg">
                <button 
                    onClick={() => setTool('brush')}
                    className={`p-2.5 rounded-md transition-all flex items-center gap-2 ${tool === 'brush' ? 'bg-white dark:bg-stone-700 shadow text-stone-900 dark:text-white' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900'}`}
                >
                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" /></svg>
                </button>
                <button 
                    onClick={() => setTool('eraser')}
                    className={`p-2.5 rounded-md transition-all flex items-center gap-2 ${tool === 'eraser' ? 'bg-white dark:bg-stone-700 shadow text-stone-900 dark:text-white' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900'}`}
                >
                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9.75L14.25 12m0 0l2.25 2.25M14.25 12l2.25-2.25M14.25 12L12 14.25m-2.58 4.92l-6.375-6.375a1.125 1.125 0 010-1.59L9.42 4.83c.211-.211.498-.33.796-.33H19.5a2.25 2.25 0 012.25 2.25v10.5a2.25 2.25 0 01-2.25 2.25h-9.284c-.298 0-.585-.119-.796-.33z" /></svg>
                </button>

                <div className="w-px bg-stone-200 dark:bg-stone-700 mx-1 my-1"></div>

                <button 
                    onClick={handleUndo}
                    disabled={historyStep <= 0}
                    className={`p-2.5 rounded-md transition-all ${historyStep <= 0 ? 'text-stone-300 dark:text-stone-600 cursor-not-allowed' : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 hover:bg-white/50 dark:hover:bg-stone-700/50'}`}
                    title={t.undo}
                >
                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" /></svg>
                </button>
                 <button 
                    onClick={handleReset}
                    className={`p-2.5 rounded-md transition-all text-stone-500 dark:text-stone-400 hover:text-red-500 hover:bg-white/50 dark:hover:bg-stone-700/50`}
                    title={t.reset}
                >
                     <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" /></svg>
                </button>
            </div>

            <div className="h-8 w-px bg-stone-200 dark:bg-stone-800 mx-2 hidden md:block"></div>

            <div className="flex items-center gap-4 bg-stone-50 dark:bg-stone-950/50 px-4 py-2 rounded-lg border border-stone-100 dark:border-stone-800">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">{t.size}</span>
                    <input 
                        type="range" min="1" max="100" value={brushSize} 
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="w-24 h-1.5 rounded-lg appearance-none cursor-pointer bg-stone-200 dark:bg-stone-700 accent-stone-900 dark:accent-white"
                    />
                    <span className="text-xs font-mono w-6 text-right">{brushSize}</span>
                </div>

                {mode === 'draw' && tool !== 'eraser' && (
                    <div className="flex items-center gap-2 pl-4 border-l border-stone-200 dark:border-stone-800">
                        <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">{t.color}</span>
                        <div className="flex gap-1.5">
                            {['#000000', '#ffffff', '#ef4444', '#22c55e', '#3b82f6'].map(c => (
                                <button
                                    key={c} onClick={() => setBrushColor(c)}
                                    className={`w-5 h-5 rounded-full border border-stone-200 dark:border-stone-700 transition-transform hover:scale-110 ${brushColor === c ? 'ring-2 ring-offset-2 ring-stone-900 dark:ring-stone-100 dark:ring-offset-stone-900' : ''}`}
                                    style={{ backgroundColor: c }}
                                />
                            ))}
                            <label className="w-5 h-5 rounded-full overflow-hidden border border-stone-200 dark:border-stone-700 cursor-pointer relative bg-gradient-to-br from-pink-500 via-red-500 to-yellow-500 hover:opacity-90 transition-opacity shadow-sm">
                                <input 
                                    type="color" value={brushColor}
                                    onChange={(e) => setBrushColor(e.target.value)}
                                    className="absolute inset-0 w-[200%] h-[200%] -top-[50%] -left-[50%] p-0 border-0 cursor-pointer opacity-0"
                                    title="Custom Color"
                                />
                            </label>
                        </div>
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};