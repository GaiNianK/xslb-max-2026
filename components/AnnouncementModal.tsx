
import React, { useState } from 'react';
import { Language } from '../types';
import { SystemStatus } from '../services/customApiService';

interface AnnouncementModalProps {
  isOpen: boolean;
  onClose: () => void;
  systemStatus: SystemStatus | null;
  language: Language;
  onRefresh?: () => Promise<void>;
}

// Simple Markdown Parser Component
const SimpleMarkdown: React.FC<{ content: string }> = ({ content }) => {
  if (!content) return null;
  const lines = content.split('\n');

  const parseInline = (text: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    // Match **bold** and [link](url)
    const regex = /(\*\*(.*?)\*\*)|(\[(.*?)\]\((.*?)\))/g;
    let match;

    while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
        
        if (match[1]) {
            // Bold
            parts.push(<strong key={match.index} className="text-stone-900 dark:text-stone-100 font-bold">{match[2]}</strong>);
        } else if (match[3]) {
            // Link
            parts.push(
                <a key={match.index} href={match[5]} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline font-medium decoration-blue-300/50 underline-offset-2">
                    {match[4]}
                </a>
            );
        }
        lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) parts.push(text.slice(lastIndex));
    return parts.length > 0 ? parts : [text];
  };

  return (
    <div className="text-sm space-y-2">
        {lines.map((line, i) => {
            // Headers
            if (line.startsWith('### ')) return <h3 key={i} className="text-base font-bold mt-3 mb-1 text-stone-800 dark:text-stone-100">{parseInline(line.slice(4))}</h3>;
            if (line.startsWith('## ')) return <h2 key={i} className="text-lg font-bold mt-4 mb-2 text-stone-900 dark:text-white">{parseInline(line.slice(3))}</h2>;
            if (line.startsWith('# ')) return <h1 key={i} className="text-xl font-bold mt-5 mb-3 text-stone-900 dark:text-white">{parseInline(line.slice(2))}</h1>;
            
            // Lists
            if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
                return (
                    <div key={i} className="flex items-start gap-2 ml-1">
                        <span className="text-stone-400 dark:text-stone-500 mt-1.5 w-1 h-1 rounded-full bg-current shrink-0"></span>
                        <span className="text-stone-600 dark:text-stone-300">{parseInline(line.trim().slice(2))}</span>
                    </div>
                );
            }
            
            // Empty lines
            if (!line.trim()) return <div key={i} className="h-1"></div>;
            
            // Paragraphs
            return <p key={i} className="leading-relaxed text-stone-600 dark:text-stone-300">{parseInline(line)}</p>;
        })}
    </div>
  );
};

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({ isOpen, onClose, systemStatus, language, onRefresh }) => {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onRefresh) {
          setIsRefreshing(true);
          await onRefresh();
          setTimeout(() => setIsRefreshing(false), 500);
      }
  };

  if (!isOpen) return null;

  // Determine what content to show
  let contentNode: React.ReactNode = null;

  if (systemStatus?.notices && systemStatus.notices.length > 0) {
      // Sort by date descending
      const sortedNotices = [...systemStatus.notices].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      contentNode = (
          <div className="space-y-8 relative pl-2 pt-2">
              {/* Timeline Line */}
              <div className="absolute left-[19px] top-4 bottom-4 w-0.5 bg-stone-200 dark:bg-stone-800"></div>
              
              {sortedNotices.map((notice, index) => (
                  <div key={index} className="relative flex gap-5 group">
                      {/* Timeline Dot */}
                      <div className={`relative z-10 shrink-0 w-10 h-10 flex items-center justify-center rounded-full border-4 border-white dark:border-stone-900 shadow-sm transition-colors ${index === 0 ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'bg-stone-100 dark:bg-stone-800 text-stone-400 dark:text-stone-500'}`}>
                          {index === 0 ? (
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" /></svg>
                          ) : (
                              <div className="w-2 h-2 rounded-full bg-current opacity-50"></div>
                          )}
                      </div>
                      
                      <div className="flex-1 bg-stone-50 dark:bg-stone-900/50 rounded-xl p-5 border border-stone-100 dark:border-stone-800 hover:border-stone-200 dark:hover:border-stone-700 transition-colors shadow-sm">
                          <div className="flex flex-wrap justify-between items-start gap-2 mb-3 pb-3 border-b border-stone-200/50 dark:border-stone-800/50 border-dashed">
                              <div className="flex items-center gap-2">
                                  <h3 className="font-bold text-stone-900 dark:text-stone-100 text-base">{notice.title || 'Update'}</h3>
                                  {notice.tag && (
                                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider border ${index === 0 ? 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-900/30' : 'bg-stone-100 text-stone-500 border-stone-200 dark:bg-stone-800 dark:text-stone-400 dark:border-stone-700'}`}>
                                          {notice.tag}
                                      </span>
                                  )}
                              </div>
                              <span className="text-xs font-mono text-stone-400 bg-white dark:bg-stone-800 px-2 py-0.5 rounded-md border border-stone-100 dark:border-stone-700">{notice.date}</span>
                          </div>
                          <SimpleMarkdown content={notice.content} />
                      </div>
                  </div>
              ))}
          </div>
      );
  } else if (systemStatus?.notice) {
      // Fallback to legacy single string
      contentNode = <div className="p-4"><SimpleMarkdown content={systemStatus.notice} /></div>;
  } else {
      // Empty State
      contentNode = (
        <div className="flex flex-col items-center justify-center h-64 text-center space-y-4">
            <div className="w-16 h-16 bg-stone-100 dark:bg-stone-800 rounded-full flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-stone-400">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
            </div>
            <p className="text-sm text-stone-500 dark:text-stone-400 font-medium">
                {language === 'zh' ? '暂无系统公告' : 'No announcements available'}
            </p>
        </div>
      );
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-stone-950/60 backdrop-blur-sm animate-fade-in p-4" onClick={onClose}>
        <div 
            className="w-full max-w-2xl bg-white dark:bg-stone-900 rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden relative flex flex-col max-h-[85vh]" 
            onClick={e => e.stopPropagation()}
        >
            {/* Header */}
            <div className="px-6 py-4 border-b border-stone-100 dark:border-stone-800 flex justify-between items-center bg-white dark:bg-stone-900 shrink-0 z-10">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-rose-50 dark:bg-rose-900/20 rounded-lg text-rose-500 dark:text-rose-400">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                            <path fillRule="evenodd" d="M5.25 9a6.75 6.75 0 0113.5 0v.75c0 2.123.8 4.057 2.118 5.52a.75.75 0 01-.297 1.206c-1.544.57-3.16.99-4.831 1.243a3.75 3.75 0 11-7.48 0 24.585 24.585 0 01-4.831-1.244.75.75 0 01-.298-1.205A8.217 8.217 0 005.25 9.75V9zm4.502 8.9a2.25 2.25 0 104.496 0 25.057 25.057 0 01-4.496 0z" clipRule="evenodd" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 leading-tight">
                            {language === 'zh' ? '系统公告' : 'Announcements'}
                        </h2>
                        <p className="text-xs text-stone-500 dark:text-stone-400 font-medium">
                            {systemStatus?.notices?.length || 0} {language === 'zh' ? '条更新' : 'Updates'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    {onRefresh && (
                        <button 
                            onClick={handleRefresh} 
                            className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 transition-colors"
                            title="Check for updates"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                            </svg>
                        </button>
                    )}
                    <button onClick={onClose} className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            </div>
            
            {/* Content */}
            <div className="p-6 overflow-y-auto custom-scrollbar flex-grow bg-white dark:bg-stone-900">
                {contentNode}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-stone-50 dark:bg-stone-950/50 border-t border-stone-100 dark:border-stone-800 shrink-0 flex justify-end">
                <button 
                    onClick={onClose}
                    className="px-8 py-2.5 bg-stone-900 dark:bg-stone-100 hover:bg-stone-800 dark:hover:bg-white text-white dark:text-stone-900 font-bold rounded-xl transition-colors text-sm shadow-md"
                >
                    {language === 'zh' ? '我知道了' : 'I understand'}
                </button>
            </div>
        </div>
    </div>
  );
};
