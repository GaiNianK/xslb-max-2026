
import React from 'react';
import { useDragAndDrop } from '../hooks/useDragAndDrop';

interface GarmentSlotProps {
    index: number;
    image: string;
    onUpload: (file: File, index: number) => void;
    onRemove: (index: number) => void;
    onSelect: () => void;
    onCrop: () => void;
    label?: string;
    labels?: {
        main: string;
        detail: string;
    };
    heightClass?: string;
}

const GarmentSlotComponent: React.FC<GarmentSlotProps> = ({ index, image, onUpload, onRemove, onSelect, onCrop, labels, label, heightClass }) => {
    const { isDragging, dragHandlers } = useDragAndDrop((file) => onUpload(file, index));
    const isMain = index === 0;
    const hasImage = image && image !== "";
    
    // Fixed 3:4 aspect ratio for all slots
    const dimensionClass = "aspect-[3/4]"

    return (
        <div className="space-y-1">
            <div className="text-[9px] uppercase font-bold text-stone-400 text-center tracking-wide truncate">
                {label || (labels ? (isMain ? labels.main : `${labels.detail} ${index}`) : `Slot ${index}`)}
            </div>
            <div
                {...dragHandlers}
                className={`
                    relative ${dimensionClass} w-full rounded-lg border overflow-hidden transition-all duration-200 group
                    ${hasImage 
                        ? 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800' 
                        : isDragging
                            ? 'border-stone-400 dark:border-stone-500 bg-stone-100 dark:bg-stone-800'
                            : 'border-stone-300 dark:border-stone-600 bg-stone-50/50 dark:bg-stone-800/30 hover:border-stone-400 dark:hover:border-stone-500 hover:bg-stone-100/50 dark:hover:bg-stone-800/50'
                    }
                    border-dashed
                `}
            >
                {hasImage ? (
                    <>
                        <img src={image} alt={`Slot ${index}`} className="w-full h-full object-cover cursor-zoom-in" onClick={onSelect} />
                        <button
                            onClick={(e) => { e.stopPropagation(); onRemove(index); }}
                            className="absolute top-1.5 right-1.5 p-1 bg-white/80 dark:bg-black/50 backdrop-blur-sm text-stone-600 dark:text-stone-300 rounded-full hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/50 dark:hover:text-red-400 transition-colors z-20 shadow-sm"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                            </svg>
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); onCrop(); }}
                            className="absolute bottom-1.5 right-1.5 bg-white/90 dark:bg-stone-800/90 p-1 rounded-full shadow-sm text-stone-600 dark:text-stone-300 hover:bg-white dark:hover:bg-stone-700 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                        </button>
                    </>
                ) : (
                    <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer">
                        <div className="bg-stone-200 dark:bg-stone-700 p-1.5 rounded-full text-stone-500 dark:text-stone-300 group-hover:scale-110 transition-transform">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                            </svg>
                        </div>
                        <input
                            type="file"
                            accept="image/png, image/jpeg, image/webp"
                            className="hidden"
                            onChange={(e) => { if (e.target.files?.[0]) onUpload(e.target.files[0], index); }}
                        />
                    </label>
                )}
            </div>
        </div>
    );
};

export const GarmentSlot = React.memo(GarmentSlotComponent);
