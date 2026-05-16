
import React, { useState, useMemo } from 'react';
import { HistoryItem, Language } from '../types';
import { translations } from '../utils/translations';
import { HistoryCard } from './HistoryCard';

interface HistoryPanelProps {
  history: HistoryItem[];
  onDelete: (id: string) => void;
  onSelect?: (item: HistoryItem) => void;
  onUpdateHistoryItem?: (id: string, updates: Partial<HistoryItem>) => void; // Added prop
  language: Language;
  typeFilter?: HistoryItem['type'];
}

const PAGE_SIZE = 10;

export const HistoryPanel: React.FC<HistoryPanelProps> = ({ 
  history, 
  onDelete, 
  onSelect, 
  onUpdateHistoryItem,
  language,
  typeFilter
}) => {
  const t = translations[language];
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [confirmClear, setConfirmClear] = useState(false);

  // Filter history: By Type AND Sort by Timestamp Descending (Safety Check)
  const filteredHistory = useMemo(() => {
      const filtered = typeFilter 
        ? history.filter(h => h.type === typeFilter)
        : history;
      
      // Strict Sort: Newest First
      return filtered.sort((a, b) => b.timestamp - a.timestamp);
  }, [history, typeFilter]);

  // Grouping Logic
  const groupedHistory = useMemo(() => {
      const groups: Record<string, HistoryItem[]> = {
          'today': [],
          'yesterday': [],
          'older': []
      };

      const now = new Date();
      const todayStr = now.toDateString();
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toDateString();

      // Only slice for pagination. We slice the *filtered* list first to ensure pagination works correctly across groups.
      const visibleItems = filteredHistory.slice(0, visibleCount);

      visibleItems.forEach(item => {
          const itemDate = new Date(item.timestamp).toDateString();
          if (itemDate === todayStr) {
              groups['today'].push(item);
          } else if (itemDate === yesterdayStr) {
              groups['yesterday'].push(item);
          } else {
              groups['older'].push(item);
          }
      });

      return groups;
  }, [filteredHistory, visibleCount]);

  const handleLoadMore = () => {
    setVisibleCount(prev => prev + PAGE_SIZE);
  };

  const handleBatchDelete = () => {
      // Deletes all currently visible/filtered items
      if (confirmClear) {
          filteredHistory.forEach(item => onDelete(item.id));
          setConfirmClear(false);
      } else {
          setConfirmClear(true);
          // Auto reset confirm after 3s
          setTimeout(() => setConfirmClear(false), 3000);
      }
  };

  const getGroupLabel = (key: string) => {
      if (key === 'today') return language === 'zh' ? '今天' : 'Today';
      if (key === 'yesterday') return language === 'zh' ? '昨天' : 'Yesterday';
      return language === 'zh' ? '更早' : 'Older';
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-stone-900 overflow-hidden">
      {/* Header */}
      <div className="bg-white dark:bg-stone-900 shrink-0">
        <div className="px-4 py-3 space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-lg text-stone-900 dark:text-stone-100 tracking-tight flex items-center gap-2">
                    {t.historyTitle}
                    {filteredHistory.length > 0 && (
                        <span className="text-[10px] font-mono text-stone-400 dark:text-stone-500 bg-stone-100 dark:bg-stone-800 px-1.5 py-0.5 rounded-full">
                            {filteredHistory.length}
                        </span>
                    )}
                </h3>
                {filteredHistory.length > 0 && (
                    <button 
                        onClick={handleBatchDelete}
                        className={`text-[10px] px-2 py-1 rounded transition-all ${confirmClear ? 'bg-red-500 text-white font-bold' : 'text-stone-400 hover:text-red-500 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
                    >
                        {confirmClear ? (language === 'zh' ? '确定清空?' : 'Confirm Clear?') : (language === 'zh' ? '清空列表' : 'Clear List')}
                    </button>
                )}
            </div>
        </div>
        <div className="h-px bg-stone-200 dark:bg-stone-800 mx-4" />
      </div>
      
      <div className="flex-grow overflow-y-auto p-3 custom-scrollbar">
        {visibleCount > 0 && filteredHistory.length === 0 ? (
          <div className="text-center py-12 flex flex-col items-center gap-3 animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-stone-50 dark:bg-stone-800 flex items-center justify-center border border-dashed border-stone-200 dark:border-stone-700">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-6 h-6 text-stone-300 dark:text-stone-600">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </div>
            <p className="text-xs text-stone-400 dark:text-stone-600 font-medium">
                {t.historyEmpty}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Render Groups */}
            {Object.keys(groupedHistory).map(groupKey => {
                const items = groupedHistory[groupKey];
                if (!items || items.length === 0) return null;

                return (
                    <div key={groupKey} className="space-y-3 animate-fade-in-up">
                        <div className="sticky top-0 z-10 bg-white/95 dark:bg-stone-900/95 backdrop-blur-sm py-2 -mx-1 px-1 border-b border-stone-100 dark:border-stone-800/50 flex items-center gap-2">
                            <span className={`w-1.5 h-1.5 rounded-full ${groupKey === 'today' ? 'bg-green-500' : 'bg-stone-300 dark:bg-stone-600'}`}></span>
                            <h4 className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-widest">
                                {getGroupLabel(groupKey)}
                            </h4>
                        </div>
                        <div className="space-y-3">
                            {items.map((item) => (
                                <HistoryCard 
                                    key={item.id}
                                    item={item}
                                    onDelete={onDelete}
                                    onSelect={(selectedItem) => {
                                        // Mark as read if selecting a complete, unread item
                                        if (selectedItem.status === 'complete' && !selectedItem.isRead && onUpdateHistoryItem) {
                                            onUpdateHistoryItem(selectedItem.id, { isRead: true });
                                        }
                                        onSelect && onSelect(selectedItem);
                                    }}
                                    language={language}
                                />
                            ))}
                        </div>
                    </div>
                );
            })}
            
            {filteredHistory.length > visibleCount && (
                <div className="pt-2 pb-2 px-2">
                    <button 
                        onClick={handleLoadMore}
                        className="w-full py-2.5 text-xs font-bold text-stone-500 dark:text-stone-400 bg-stone-50 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-700 transition-all"
                    >
                        {language === 'zh' ? `加载更多 (${filteredHistory.length - visibleCount})` : `Load More (${filteredHistory.length - visibleCount})`}
                    </button>
                </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
