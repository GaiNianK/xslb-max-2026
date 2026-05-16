
import React, { useState, useEffect, useRef } from 'react';

interface PromptTextAreaProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    placeholder?: string;
    className?: string;
    rows?: number;
    disabled?: boolean;
}

const TEMPLATE_KEY = 'vogue_prompt_templates';

export const PromptTextArea: React.FC<PromptTextAreaProps> = ({
    value,
    onChange,
    label,
    placeholder,
    className = "h-24",
    rows = 3,
    disabled
}) => {
    const [showTemplates, setShowTemplates] = useState(false);
    const [templates, setTemplates] = useState<string[]>([]);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const saved = localStorage.getItem(TEMPLATE_KEY);
        if (saved && saved !== 'undefined') {
            try {
                setTemplates(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to load templates", e);
            }
        }
    }, []);

    const saveTemplate = () => {
        if (!value.trim()) return;
        // Avoid duplicates
        if (templates.includes(value.trim())) return;
        
        const newTemplates = [value.trim(), ...templates].slice(0, 20); // Limit to 20 recent
        setTemplates(newTemplates);
        localStorage.setItem(TEMPLATE_KEY, JSON.stringify(newTemplates));
    };

    const deleteTemplate = (text: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const newTemplates = templates.filter(t => t !== text);
        setTemplates(newTemplates);
        localStorage.setItem(TEMPLATE_KEY, JSON.stringify(newTemplates));
    };

    const handleClear = () => {
        if (value && window.confirm("Clear prompt?")) {
            onChange('');
        }
    };

    // Click outside to close template menu
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setShowTemplates(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="space-y-1 relative" ref={wrapperRef}>
            <div className="flex justify-between items-end mb-1">
                {label ? (
                    <label className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                        {label}
                    </label>
                ) : <span></span>}
                
                <div className="flex gap-2">
                    <button 
                        onClick={handleClear}
                        className="text-stone-400 hover:text-red-500 transition-colors p-1"
                        title="Clear"
                        disabled={disabled || !value}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                            <path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4z" clipRule="evenodd" />
                        </svg>
                    </button>
                    <button 
                        onClick={() => setShowTemplates(!showTemplates)}
                        className={`transition-colors flex items-center gap-1 p-1 ${showTemplates ? 'text-blue-600 dark:text-blue-400 font-bold' : 'text-stone-400 hover:text-stone-600 dark:hover:text-stone-300'}`}
                        title="Templates"
                        disabled={disabled}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                            <path d="M3.5 2.75a.75.75 0 00-1.5 0v14.5a.75.75 0 001.13.643l4.986-3.057a.75.75 0 01.768 0l4.986 3.057a.75.75 0 001.13-.643V2.75a.75.75 0 00-1.5 0h-9.97z" />
                        </svg>
                    </button>
                </div>
            </div>
            
            <textarea
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                rows={rows}
                disabled={disabled}
                className={`w-full p-3 text-sm rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:ring-stone-500 focus:border-stone-500 resize-y min-h-[60px] ${className}`}
            />

            {/* Templates Popover */}
            {showTemplates && (
                <div className="absolute right-0 top-7 z-50 w-64 bg-white dark:bg-stone-800 rounded-lg shadow-xl border border-stone-200 dark:border-stone-700 overflow-hidden animate-fade-in">
                    <div className="p-2 border-b border-stone-100 dark:border-stone-700 flex justify-between items-center bg-stone-50 dark:bg-stone-900/50">
                        <span className="text-[10px] font-bold text-stone-500 uppercase">Templates</span>
                        <button 
                            onClick={saveTemplate}
                            disabled={!value.trim()}
                            className="text-[10px] bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded disabled:opacity-50"
                        >
                            Save Current
                        </button>
                    </div>
                    <div className="max-h-48 overflow-y-auto custom-scrollbar">
                        {templates.length === 0 ? (
                            <div className="p-4 text-center text-xs text-stone-400 italic">
                                No templates saved.
                            </div>
                        ) : (
                            templates.map((tmpl, idx) => (
                                <div key={idx} className="group flex items-start gap-2 p-2 hover:bg-stone-50 dark:hover:bg-stone-700 cursor-pointer border-b border-stone-100 dark:border-stone-700/50 last:border-0" onClick={() => { onChange(tmpl); setShowTemplates(false); }}>
                                    <div className="flex-1 text-xs text-stone-600 dark:text-stone-300 line-clamp-2">
                                        {tmpl}
                                    </div>
                                    <button 
                                        onClick={(e) => deleteTemplate(tmpl, e)}
                                        className="text-stone-300 hover:text-red-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        ×
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
