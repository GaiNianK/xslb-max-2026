
import React, { useState } from 'react';
import { useDragAndDrop } from '../hooks/useDragAndDrop';

interface ImageUploaderProps {
  onImageUpload: (file: File) => void;
  label?: string;
  subLabel?: string;
  footerText?: string;
  heightClass?: string;
  icon?: React.ReactNode;
  compact?: boolean;
  warning?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ 
  onImageUpload, 
  label = "Upload your item", 
  subLabel = "Drag and drop or click to browse",
  footerText = "Supports JPG, PNG, WEBP",
  heightClass = "h-80",
  icon,
  compact = false,
  warning
}) => {
  const { isDragging, dragHandlers } = useDragAndDrop(onImageUpload);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImageUpload(e.target.files[0]);
    }
  };

  const DefaultIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-8 h-8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
    </svg>
  );

  return (
    <div className="w-full mx-auto">
      <div 
        {...dragHandlers}
        className={`
          relative group cursor-pointer
          flex flex-col items-center justify-center
          w-full ${heightClass} rounded-xl
          border-[1.5px] border-dashed
          transition-all duration-300 ease-out
          ${isDragging 
            ? 'border-stone-800 bg-stone-100 dark:border-stone-500 dark:bg-stone-800 scale-[1.02]' 
            : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-stone-400 dark:hover:border-stone-600 hover:bg-stone-50/50 dark:hover:bg-stone-800/50'
          }
        `}
      >
        <div className={`text-center ${compact ? 'p-4' : 'p-6 space-y-4'}`}>
          <div className={`
            mx-auto flex items-center justify-center rounded-full 
            transition-colors duration-300
            ${compact ? 'h-10 w-10 mb-2' : 'h-16 w-16'}
            ${isDragging 
                ? 'bg-stone-200 text-stone-800 dark:bg-stone-700 dark:text-stone-200' 
                : 'bg-stone-50 dark:bg-stone-800 text-stone-400 dark:text-stone-500 group-hover:bg-stone-100 dark:group-hover:bg-stone-700/50 group-hover:text-stone-600 dark:group-hover:text-stone-300'
            }
          `}>
            {icon || DefaultIcon}
          </div>
          
          <div className="space-y-1">
            <p className={`${compact ? 'text-base' : 'text-lg'} font-serif font-medium text-stone-800 dark:text-stone-200`}>
              {label}
            </p>
            {!compact && (
              <p className="text-sm text-stone-500 dark:text-stone-400 font-light">
                {subLabel}
              </p>
            )}
          </div>
          
          {!compact && (
            <p className="text-xs text-stone-400 dark:text-stone-600 pt-2">
              {footerText}
            </p>
          )}

          {warning && (
            <p className="text-[10px] text-stone-500 dark:text-stone-400 pt-2 max-w-[95%] mx-auto leading-relaxed font-medium opacity-90">
              {warning}
            </p>
          )}
        </div>
        
        <input 
          type="file"
          accept="image/png, image/jpeg, image/webp"
          className={`absolute inset-0 w-full h-full opacity-0 cursor-pointer ${isDragging ? 'pointer-events-none' : ''}`}
          onChange={handleFileChange}
        />
      </div>
    </div>
  );
};
