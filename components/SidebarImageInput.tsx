
import React, { useState } from 'react';
import { useDragAndDrop } from '../hooks/useDragAndDrop';
import { ImageUploader } from './ImageUploader';
import { compressImageFile } from '../utils/canvasUtils';

interface SidebarImageInputProps {
  label: string;
  image: string | null;
  onUpload: (file: File) => void;
  onRemove: () => void;
  onCrop?: () => void;
  onZoom?: () => void;
  heightClass?: string; // Default: h-48
  
  // Optional Extras
  uploadLabel?: string;
  uploadIcon?: React.ReactNode;
  warning?: string;
  
  // Status Indicators
  maskImage?: string | null;
  maskLabel?: string;
  statusBadge?: React.ReactNode;

  // Editor Actions (Specific to TryOn)
  onEdit?: (mode: 'draw' | 'mask') => void;
  editLabels?: { draw: string; mask: string };
  
  // Extra Overlay Content
  children?: React.ReactNode;
}

const SidebarImageInputComponent: React.FC<SidebarImageInputProps> = ({
  label,
  image,
  onUpload,
  onRemove,
  onCrop,
  onZoom,
  heightClass = "h-48",
  uploadLabel,
  uploadIcon,
  warning,
  maskImage,
  maskLabel,
  statusBadge,
  onEdit,
  editLabels,
  children
}) => {
  const [isCompressing, setIsCompressing] = useState(false);

  const handleUpload = async (file: File) => {
      setIsCompressing(true);
      try {
          const compressedFile = await compressImageFile(file);
          onUpload(compressedFile);
      } catch (e) {
          console.error("Compression failed", e);
          onUpload(file);
      } finally {
          setIsCompressing(false);
      }
  };

  const { isDragging, dragHandlers } = useDragAndDrop(handleUpload);

  return (
    <div className="relative w-full">
      {label && (
        <div className="flex justify-between items-center mb-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">{label}</h4>
        </div>
      )}
      
      {statusBadge}

      {!image ? (
        <ImageUploader 
            onImageUpload={handleUpload} 
            label={isCompressing ? "Optimizing..." : (uploadLabel || "Upload Image")} 
            heightClass={heightClass === "h-48" ? "h-40" : heightClass} 
            compact={true}
            icon={isCompressing ? <div className="animate-spin h-6 w-6 border-2 border-stone-400 border-t-transparent rounded-full mb-2"></div> : uploadIcon}
            warning={warning}
        />
      ) : (
        <div 
            {...dragHandlers}
            className={`relative ${heightClass} w-full rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 group shadow-sm transition-colors`}
        >
            <div className="w-full h-full flex items-center justify-center cursor-zoom-in" onClick={onZoom}>
                <img 
                    src={image} 
                    alt={label} 
                    className={`max-w-full max-h-full object-contain ${isCompressing ? 'opacity-50 blur-sm' : ''}`}
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                />
                
                {isCompressing && (
                    <div className="absolute inset-0 flex items-center justify-center z-10">
                        <div className="bg-black/50 text-white text-[10px] px-2 py-1 rounded-full backdrop-blur-sm">
                            Optimizing...
                        </div>
                    </div>
                )}
                
                {maskImage && maskLabel && (
                    <div className="absolute top-2 right-2 bg-rose-500/90 backdrop-blur-sm text-white text-[10px] px-2 py-1 rounded-full shadow-sm z-20 font-medium">
                        {maskLabel}
                    </div>
                )}
            </div>

            {/* Remove Button */}
            <button 
                onClick={(e) => { e.stopPropagation(); onRemove(); }}
                className="absolute top-2 right-2 p-1.5 bg-white/80 dark:bg-black/50 backdrop-blur-sm text-stone-600 dark:text-stone-300 rounded-full hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/50 dark:hover:text-red-400 transition-colors z-20 shadow-sm"
                title="Remove"
            >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                    <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
            </button>

            {/* Crop Button */}
            {onCrop && (
                <button 
                    onClick={(e) => { e.stopPropagation(); onCrop(); }}
                    className="absolute bottom-2 right-2 bg-white/90 dark:bg-stone-800/90 p-2 rounded-full shadow-sm text-stone-600 dark:text-stone-300 hover:bg-white dark:hover:bg-stone-700 opacity-0 group-hover:opacity-100 transition-opacity z-20"
                    title="Crop"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                </button>
            )}

            {/* Editor Buttons (TryOn) */}
            {onEdit && editLabels && (
                <div className="absolute bottom-0 left-0 right-0 p-2 bg-white/95 dark:bg-stone-900/95 backdrop-blur flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 z-10 border-t border-stone-100 dark:border-stone-800">
                    <button onClick={() => onEdit('draw')} className="flex-1 text-xs py-1.5 bg-stone-100 dark:bg-stone-800 rounded hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 font-medium transition-colors">{editLabels.draw}</button>
                    <button onClick={() => onEdit('mask')} className="flex-1 text-xs py-1.5 bg-stone-100 dark:bg-stone-800 rounded hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 font-medium transition-colors">{editLabels.mask}</button>
                </div>
            )}

            {/* Drag Overlay */}
            {isDragging && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm z-30 pointer-events-none">
                    <p className="text-white font-bold text-sm">Drop to Replace</p>
                </div>
            )}
            
            {children}
        </div>
      )}
    </div>
  );
};

export const SidebarImageInput = React.memo(SidebarImageInputComponent);
