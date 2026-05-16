
import React, { useState, useRef, useEffect } from 'react';
import Cropper, { ReactCropperElement } from "react-cropper";
import { Language } from '../types';
import { translations } from '../utils/translations';

interface ImageCropperProps {
  imageSrc: string;
  onCropComplete: (croppedImage: string) => void;
  onCancel: () => void;
  language: Language;
}

export const ImageCropper: React.FC<ImageCropperProps> = ({ imageSrc, onCropComplete, onCancel, language }) => {
  const cropperRef = useRef<ReactCropperElement>(null);
  const [rotation, setRotation] = useState(0);
  const [aspect, setAspect] = useState<number | undefined>(undefined); // undefined = Free
  const [scaleX, setScaleX] = useState(1);
  const [scaleY, setScaleY] = useState(1);

  const t = translations[language].cropper;

  // Reset rotation when image changes
  useEffect(() => {
    setRotation(0);
    setScaleX(1);
    setScaleY(1);
  }, [imageSrc]);

  const handleSave = () => {
    const cropper = cropperRef.current?.cropper;
    if (cropper) {
        // Reduced max dimensions to prevent 413 Errors (Payload Too Large)
        const canvas = cropper.getCroppedCanvas({
            maxWidth: 2048,
            maxHeight: 2048,
            fillColor: '#fff', 
            imageSmoothingEnabled: true,
            imageSmoothingQuality: 'high',
        });
        if (canvas) {
            onCropComplete(canvas.toDataURL('image/png'));
        }
    }
  };

  const rotateTo = (degree: number) => {
      setRotation(degree);
      cropperRef.current?.cropper?.rotateTo(degree);
  };
  
  const flip = (axis: 'h' | 'v') => {
      if (axis === 'h') {
          const newScale = scaleX === 1 ? -1 : 1;
          setScaleX(newScale);
          cropperRef.current?.cropper?.scaleX(newScale);
      } else {
          const newScale = scaleY === 1 ? -1 : 1;
          setScaleY(newScale);
          cropperRef.current?.cropper?.scaleY(newScale);
      }
  };

  const changeAspectRatio = (ratio: number | undefined) => {
      setAspect(ratio);
      cropperRef.current?.cropper?.setAspectRatio(ratio ?? NaN);
  };

  const aspectRatios = [
      { label: t.ratios.free, value: undefined, icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/></svg>
      )},
      { label: t.ratios.original, value: 0, icon: (
         <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>
      )},
      { label: t.ratios.square, value: 1, icon: (
         <div className="w-4 h-4 border-2 border-current rounded-sm"></div>
      )},
      { label: t.ratios.portrait, value: 3 / 4, icon: (
         <div className="w-3 h-4 border-2 border-current rounded-sm"></div>
      )},
      { label: t.ratios.landscape, value: 4 / 3, icon: (
         <div className="w-4 h-3 border-2 border-current rounded-sm"></div>
      )},
      { label: t.ratios.tall, value: 9 / 16, icon: (
         <div className="w-3 h-5 border-2 border-current rounded-sm"></div>
      )},
      { label: t.ratios.wide, value: 16 / 9, icon: (
         <div className="w-5 h-3 border-2 border-current rounded-sm"></div>
      )},
  ];

  // Handle Original Ratio
  const handleAspectClick = (ratioValue: number | undefined) => {
      if (ratioValue === 0) {
          const imgData = cropperRef.current?.cropper?.getImageData();
          if (imgData) {
              const originalRatio = imgData.naturalWidth / imgData.naturalHeight;
              changeAspectRatio(originalRatio);
          }
      } else {
          changeAspectRatio(ratioValue);
      }
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-stone-50 dark:bg-stone-950 animate-fade-in">
        {/* Header */}
        <div className="flex justify-between items-center px-4 py-3 md:px-6 md:py-4 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 z-10 shrink-0">
          <h3 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">{t.title}</h3>
          <button 
            onClick={onCancel} 
            className="text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 transition-colors p-2 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {/* Canvas Area */}
        <div className="flex-grow relative bg-stone-100 dark:bg-black overflow-hidden w-full flex items-center justify-center">
            <Cropper
                src={imageSrc}
                style={{ height: "100%", width: "100%" }}
                initialAspectRatio={NaN}
                aspectRatio={aspect}
                guides={true}
                viewMode={1}
                dragMode="move"
                responsive={true}
                checkOrientation={false} 
                ref={cropperRef}
                background={true}
                autoCropArea={0.8}
                rotatable={true}
                scalable={true}
            />
        </div>

        {/* Controls Area */}
        <div className="bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 p-4 md:p-6 pb-8 space-y-5 shrink-0 z-10 select-none">
          
          {/* Transform Tools */}
          <div className="flex items-center justify-between max-w-2xl mx-auto">
             {/* Rotate */}
             <div className="flex items-center gap-3 flex-1 mr-4">
                <button onClick={() => rotateTo(0)} className="text-stone-500 dark:text-stone-400 text-xs font-bold hover:text-stone-900 dark:hover:text-white transition-colors" title="Reset">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M7.793 2.232a.75.75 0 01-.025 1.06L3.622 7.25h10.003a5.375 5.375 0 010 10.75H10.75a.75.75 0 010-1.5h2.875a3.875 3.875 0 000-7.75H3.622l4.146 3.957a.75.75 0 01-1.036 1.085l-5.5-5.25a.75.75 0 010-1.085l5.5-5.25a.75.75 0 011.061.025z" clipRule="evenodd" /></svg>
                </button>
                <div className="relative flex-1 flex items-center group">
                    <input
                        type="range"
                        value={rotation}
                        min={-45}
                        max={45}
                        step={1}
                        onChange={(e) => rotateTo(Number(e.target.value))}
                        className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-stone-200 dark:bg-stone-700 accent-stone-900 dark:accent-white"
                    />
                </div>
                <span className="text-xs font-mono text-stone-500 dark:text-stone-400 w-8 text-right">{Math.round(rotation)}°</span>
             </div>

             {/* Flip */}
             <div className="flex items-center gap-2 border-l border-stone-200 dark:border-stone-700 pl-4">
                <button onClick={() => flip('h')} className={`p-2 rounded hover:bg-stone-100 dark:hover:bg-stone-800 ${scaleX === -1 ? 'text-blue-600 dark:text-blue-400' : 'text-stone-500 dark:text-stone-400'}`} title="Flip Horizontal">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M12 6v14c4.418 0 8-3.134 8-7s-3.582-7-8-7zm-2 14c-4.418 0-8-3.134-8-7s3.582-7 8-7v14z"/></svg>
                </button>
                <button onClick={() => flip('v')} className={`p-2 rounded hover:bg-stone-100 dark:hover:bg-stone-800 ${scaleY === -1 ? 'text-blue-600 dark:text-blue-400' : 'text-stone-500 dark:text-stone-400'}`} title="Flip Vertical">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 rotate-90"><path d="M12 6v14c4.418 0 8-3.134 8-7s-3.582-7-8-7zm-2 14c-4.418 0-8-3.134-8-7s3.582-7 8-7v14z"/></svg>
                </button>
             </div>
          </div>

          {/* Aspect Ratio Buttons */}
          <div className="overflow-x-auto pb-2 -mx-4 md:-mx-6 px-4 md:px-6 custom-scrollbar">
               <div className="flex justify-center min-w-max gap-3 md:gap-4">
                   {aspectRatios.map((ratio, idx) => (
                       <button
                            key={idx}
                            onClick={() => handleAspectClick(ratio.value)}
                            className={`flex flex-col items-center gap-2 p-3 rounded-xl min-w-[72px] transition-all border
                                ${((ratio.value === undefined && aspect === undefined) || aspect === ratio.value)
                                    ? 'bg-stone-500 text-white border-stone-500 dark:bg-stone-200 dark:text-stone-900 dark:border-stone-200 shadow-md' 
                                    : 'text-stone-500 dark:text-stone-400 border-transparent hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200'
                                }`}
                       >
                           {ratio.icon}
                           <span className="text-[10px] font-medium whitespace-nowrap">{ratio.label}</span>
                       </button>
                   ))}
               </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-4 pt-2">
            <button 
              onClick={onCancel}
              className="px-8 py-3 rounded-full text-sm font-bold text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              {t.cancel}
            </button>
            <button 
              onClick={handleSave}
              className="px-12 py-3 rounded-full text-sm font-bold bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 hover:opacity-90 shadow-lg transition-all transform active:scale-[0.98]"
            >
              {t.apply}
            </button>
          </div>
        </div>
    </div>
  );
};
