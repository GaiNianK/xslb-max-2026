
import React, { useState, useEffect, useCallback, useRef } from 'react';

interface ImageModalProps {
  images?: string[];
  imageUrl?: string; // Backwards compatibility
  initialIndex?: number;
  altText?: string;
  originalImage?: string | null; // New prop for comparison
  onClose: () => void;
  zIndex?: number; // New prop for stacking context control
}

export const ImageModal: React.FC<ImageModalProps> = ({ 
  images = [], 
  imageUrl, 
  initialIndex = 0, 
  altText = "Image", 
  originalImage,
  onClose,
  zIndex = 100 // Default value
}) => {
  // Normalize input to array
  const imageList = images.length > 0 ? images : (imageUrl ? [imageUrl] : []);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  // Comparison State
  const [isComparing, setIsComparing] = useState(false);

  // Zoom & Pan State
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  // Reset zoom when changing images
  useEffect(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
    setIsComparing(false);
  }, [currentIndex]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    
    // Allow navigation only if not zoomed in, or reset zoom on nav
    if (scale === 1) {
        if (e.key === 'ArrowLeft') {
            setCurrentIndex(prev => (prev > 0 ? prev - 1 : imageList.length - 1));
        }
        if (e.key === 'ArrowRight') {
            setCurrentIndex(prev => (prev < imageList.length - 1 ? prev + 1 : 0));
        }
    }
    
    // Keyboard shortcut for comparison (Spacebar)
    if (e.code === 'Space' && originalImage) {
        e.preventDefault(); // Prevent scrolling
        setIsComparing(true);
    }
  }, [onClose, imageList.length, scale, originalImage]);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.code === 'Space') {
        setIsComparing(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    return () => {
        document.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);

  // Zoom Handler
  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    const direction = e.deltaY > 0 ? -1 : 1;
    const factor = 0.25;
    const newScale = Math.min(Math.max(1, scale + (direction * factor * scale)), 5);

    setScale(newScale);
    
    if (newScale === 1) {
      setTranslate({ x: 0, y: 0 });
    }
  };

  // Pan Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale > 1) {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
      dragStart.current = {
        x: e.clientX - translate.x,
        y: e.clientY - translate.y
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && scale > 1) {
      e.preventDefault();
      e.stopPropagation();
      setTranslate({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (scale > 1) {
        setScale(1);
        setTranslate({ x: 0, y: 0 });
    } else {
        setScale(2); // Quick zoom to 2x
    }
  };

  // Compare Handlers
  const startCompare = (e: React.SyntheticEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsComparing(true);
  };

  const endCompare = (e: React.SyntheticEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsComparing(false);
  };

  if (imageList.length === 0) return null;

  // Determine which image to show
  const currentSrc = (isComparing && originalImage) ? originalImage : imageList[currentIndex];

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center bg-stone-900/95 backdrop-blur-sm p-4 animate-fade-in overflow-hidden"
      style={{ zIndex }}
      onClick={onClose}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Top Right Controls */}
      <div className="absolute top-6 right-6 z-20 flex items-center gap-4">
          {/* Compare Button (Only if originalImage exists) */}
          {originalImage && (
              <div className="relative group">
                <button
                    onMouseDown={startCompare}
                    onMouseUp={endCompare}
                    onMouseLeave={endCompare}
                    onTouchStart={startCompare}
                    onTouchEnd={endCompare}
                    onClick={(e) => e.stopPropagation()}
                    className={`p-2 rounded-full transition-all border ${isComparing ? 'bg-white text-stone-900 border-white' : 'bg-white/10 text-white/70 border-white/20 hover:bg-white/20 hover:text-white hover:border-white/50'}`}
                    title="Hold to Compare"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 01-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0115 18.257V17.25m6-12V15a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 15V5.25m18 0A2.25 2.25 0 0018.75 3H5.25A2.25 2.25 0 003 5.25m18 0V12a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 12V5.25" />
                    </svg>
                </button>
                {/* Tooltip */}
                <div className="absolute top-full right-0 mt-2 w-max bg-black/80 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    Hold to Compare
                </div>
              </div>
          )}

          {/* Download Button */}
          <button 
            onClick={async (e) => {
                 e.stopPropagation();
                 const url = imageList[currentIndex];
                 try {
                     const response = await fetch(url);
                     const blob = await response.blob();
                     const blobUrl = window.URL.createObjectURL(blob);
                     const link = document.createElement('a');
                     link.href = blobUrl;
                     link.download = `vogue-ai-view-${Date.now()}.png`;
                     document.body.appendChild(link);
                     link.click();
                     document.body.removeChild(link);
                     window.URL.revokeObjectURL(blobUrl);
                 } catch (err) {
                     console.warn("Download failed via fetch, using fallback", err);
                     const link = document.createElement('a');
                     link.href = url;
                     link.download = `vogue-ai-view-${Date.now()}.png`;
                     document.body.appendChild(link);
                     link.click();
                     document.body.removeChild(link);
                 }
            }}
            className="text-white/70 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
            title="Download"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 3v13.5m0 0l-3.75-3.75M12 16.5l3.75-3.75" />
            </svg>
          </button>

          {/* Close Button */}
          <button 
            onClick={onClose} 
            className="text-white/70 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
      </div>

      {/* Navigation Buttons (Hide if comparing) */}
      {imageList.length > 1 && !isComparing && (
        <>
          <button 
            className="absolute left-4 md:left-8 text-white/70 hover:text-white p-3 rounded-full hover:bg-white/10 transition-all z-20"
            onClick={(e) => {
              e.stopPropagation();
              setCurrentIndex(prev => (prev > 0 ? prev - 1 : imageList.length - 1));
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>
          <button 
            className="absolute right-4 md:right-8 text-white/70 hover:text-white p-3 rounded-full hover:bg-white/10 transition-all z-20"
            onClick={(e) => {
              e.stopPropagation();
              setCurrentIndex(prev => (prev < imageList.length - 1 ? prev + 1 : 0));
            }}
          >
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
          
          {/* Counter */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/50 text-white px-4 py-1 rounded-full text-sm font-medium backdrop-blur-md z-20 pointer-events-none">
            {currentIndex + 1} / {imageList.length}
          </div>
        </>
      )}

      {/* Comparison Indicator */}
      {isComparing && (
          <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-blue-600/90 text-white px-4 py-1.5 rounded-full text-sm font-bold shadow-lg z-20 pointer-events-none animate-fade-in">
             ORIGINAL
          </div>
      )}

      {/* Image Container for Zoom/Pan Events */}
      <div 
        className="w-full h-full flex items-center justify-center"
        onWheel={handleWheel}
        onClick={(e) => e.stopPropagation()}
      >
        <img 
            key={currentSrc} 
            src={currentSrc} 
            alt={`${altText} ${currentIndex + 1}`} 
            className="max-h-[90vh] max-w-[90vw] object-contain select-none will-change-transform"
            style={{ 
                transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
                cursor: scale > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in',
                transition: isDragging ? 'none' : 'transform 0.1s ease-out'
            }}
            onMouseDown={handleMouseDown}
            onDoubleClick={handleDoubleClick}
            draggable={false}
        />
      </div>

      {/* Zoom Indicator */}
      <div className="absolute bottom-6 right-6 bg-black/50 text-white px-3 py-1 rounded-full text-xs backdrop-blur pointer-events-none z-20 font-mono border border-white/10">
         {Math.round(scale * 100)}%
      </div>
    </div>
  );
};
