
import React from 'react';

interface DividerProps {
  label?: string;
  className?: string;
}

export const Divider: React.FC<DividerProps> = ({ label, className = '' }) => {
  return (
    <div className={`relative flex items-center w-[90%] mx-auto my-6 ${className}`}>
      <div className="flex-grow h-px bg-stone-200 dark:bg-stone-800"></div>
      {label && (
        <span className="flex-shrink-0 mx-3 text-[10px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500 select-none">
          {label}
        </span>
      )}
      {label && <div className="flex-grow h-px bg-stone-200 dark:bg-stone-800"></div>}
    </div>
  );
};
