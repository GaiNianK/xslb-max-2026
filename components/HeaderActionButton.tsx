import React from 'react';

export const HeaderActionButton: React.FC<{ onClick?: () => void; icon: React.ReactNode; label?: string; active?: boolean, className?: string }> = ({ onClick, icon, label, active, className = "" }) => (
    <button 
      onClick={onClick} 
      className={`relative p-2 rounded-lg text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-200 transition-all group ${className}`}
      title={label}
    >
      {icon}
      {active && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-stone-950"></span>
      )}
    </button>
);
