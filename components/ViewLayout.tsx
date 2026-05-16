
import React, { useState, useEffect, useRef } from 'react';

interface ViewLayoutProps {
  sidebar: React.ReactNode;
  resultTitle: string;
  resultCountBadge?: React.ReactNode;
  resultContent: React.ReactNode;
  historyPanel: React.ReactNode;
  modals?: React.ReactNode;
}

export const ViewLayout: React.FC<ViewLayoutProps> = ({
  sidebar,
  resultTitle,
  resultCountBadge,
  resultContent,
  historyPanel,
  modals
}) => {
  // Mobile Tab State
  const [activeTab, setActiveTab] = useState<'config' | 'result' | 'history'>('config');

  // Resizable Sidebar State (Desktop)
  const [leftWidth, setLeftWidth] = useState(() => {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('vogue_layout_left_width') : null;
      return saved ? parseInt(saved, 10) : 400;
  });
  const [rightWidth, setRightWidth] = useState(() => {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('vogue_layout_right_width') : null;
      return saved ? parseInt(saved, 10) : 400;
  });

  const [isDraggingLeft, setIsDraggingLeft] = useState(false);
  const [isDraggingRight, setIsDraggingRight] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Check desktop mode for conditional styling
  const [isDesktop, setIsDesktop] = useState(() => {
      if (typeof window !== 'undefined') {
          return window.matchMedia('(min-width: 1024px)').matches;
      }
      return false;
  });

  useEffect(() => {
      const mq = window.matchMedia('(min-width: 1024px)');
      const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
  }, []);

  const handleMouseDownLeft = (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDraggingLeft(true);
  };

  const handleMouseDownRight = (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDraggingRight(true);
  };

  useEffect(() => {
      const handleMouseMove = (e: MouseEvent) => {
          if (!containerRef.current) return;
          const containerRect = containerRef.current.getBoundingClientRect();

          if (isDraggingLeft) {
              const newWidth = e.clientX - containerRect.left;
              // Constraints: Min 280px, Max 600px
              if (newWidth >= 280 && newWidth <= 600) {
                  setLeftWidth(newWidth);
              }
          } else if (isDraggingRight) {
              const newWidth = containerRect.right - e.clientX;
              if (newWidth >= 280 && newWidth <= 600) {
                  setRightWidth(newWidth);
              }
          }
      };

      const handleMouseUp = () => {
          if (isDraggingLeft) {
              setIsDraggingLeft(false);
              localStorage.setItem('vogue_layout_left_width', leftWidth.toString());
          }
          if (isDraggingRight) {
              setIsDraggingRight(false);
              localStorage.setItem('vogue_layout_right_width', rightWidth.toString());
          }
      };

      if (isDraggingLeft || isDraggingRight) {
          document.addEventListener('mousemove', handleMouseMove);
          document.addEventListener('mouseup', handleMouseUp);
          document.body.style.cursor = 'col-resize';
          document.body.style.userSelect = 'none';
          
          // Add overlay to prevent iframe stealing mouse events (if any)
          const overlay = document.createElement('div');
          overlay.id = 'drag-overlay';
          overlay.style.position = 'fixed';
          overlay.style.inset = '0';
          overlay.style.zIndex = '9999';
          overlay.style.cursor = 'col-resize';
          document.body.appendChild(overlay);
      } else {
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
          const overlay = document.getElementById('drag-overlay');
          if (overlay) document.body.removeChild(overlay);
      }

      return () => {
          document.removeEventListener('mousemove', handleMouseMove);
          document.removeEventListener('mouseup', handleMouseUp);
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
          const overlay = document.getElementById('drag-overlay');
          if (overlay) document.body.removeChild(overlay);
      };
  }, [isDraggingLeft, isDraggingRight, leftWidth, rightWidth]);

  return (
    <div className="h-full animate-fade-in flex flex-col relative">
      {modals}
      
      {/* Main Layout Area - Flexbox for Fixed Sidebars + Fluid Center */}
      <div 
        ref={containerRef}
        className="flex-grow flex flex-col lg:flex-row overflow-hidden relative"
      >
        
        {/* Left Sidebar (Config) */}
        <div 
            className={`
                w-full h-full lg:flex-shrink-0 
                overflow-hidden bg-white dark:bg-stone-950 border-r border-stone-200 dark:border-stone-800 z-10
                ${activeTab === 'config' ? 'block' : 'hidden lg:block'}
            `}
            style={{ width: isDesktop ? leftWidth : '100%' }}
        >
           {sidebar}
        </div>

        {/* Left Splitter (Desktop Only) */}
        <div 
            className={`hidden lg:flex w-1.5 hover:w-2 bg-transparent hover:bg-blue-500/10 cursor-col-resize z-20 flex-col justify-center items-center group -ml-[3px] mr-[3px] transition-all relative select-none ${isDraggingLeft ? 'bg-blue-500/20 w-2' : ''}`}
            onMouseDown={handleMouseDownLeft}
        >
           {/* Visual Handle */}
           <div className={`w-1 h-8 rounded-full transition-colors ${isDraggingLeft ? 'bg-blue-500' : 'bg-stone-300 dark:bg-stone-700 group-hover:bg-blue-400'}`}></div>
        </div>

        {/* Center Canvas (Results) - Fluid */}
        <div className={`
            flex-1 min-w-0 flex flex-col h-full
            bg-white dark:bg-stone-900 overflow-hidden relative
            ${activeTab === 'result' ? 'block' : 'hidden lg:flex'}
        `}>
           {/* Dot Pattern Background */}
           <div 
             className="absolute inset-0 z-0 pointer-events-none opacity-40 dark:opacity-20" 
             style={{ 
               backgroundImage: 'radial-gradient(circle, #a1a1aa 1px, transparent 1px)', 
               backgroundSize: '24px 24px' 
             }}
           ></div>

           {/* Canvas Header */}
           <div className="shrink-0 z-10 bg-white dark:bg-stone-900">
              <div className="h-14 px-6 flex justify-between items-center">
                  <div className="flex items-baseline gap-2">
                    <h2 className="font-display font-bold text-xl text-stone-900 dark:text-stone-100 tracking-tight">{resultTitle}</h2>
                  </div>
                  {resultCountBadge}
              </div>
              <div className="h-px bg-stone-200 dark:bg-stone-800 mx-6" />
           </div>

           {/* Canvas Content */}
           <div className="flex-grow relative flex flex-col transition-colors duration-300 overflow-hidden z-10">
              {resultContent}
              
              {/* Copyright Footer Overlay */}
              <div className="absolute bottom-0 left-0 right-0 py-2 flex justify-center z-0 pointer-events-none">
                  <div className="text-[9px] text-stone-300 dark:text-stone-700 text-center leading-tight font-sans select-none pointer-events-auto opacity-70 hover:opacity-100 transition-opacity">
                      <p className="font-bold">Copyright © 2025 嘿嘿陈同学. All Rights Reserved.</p>
                      <p className="scale-95 opacity-80">本站适用于测试和体验目的，请自觉遵守您当地法律法规，切勿用于非法用途，本站不承担任何法律责任。</p>
                  </div>
              </div>
           </div>
        </div>

        {/* Right Splitter (Desktop Only) */}
        <div 
            className={`hidden lg:flex w-1.5 hover:w-2 bg-transparent hover:bg-blue-500/10 cursor-col-resize z-20 flex-col justify-center items-center group -mr-[3px] ml-[3px] transition-all relative select-none ${isDraggingRight ? 'bg-blue-500/20 w-2' : ''}`}
            onMouseDown={handleMouseDownRight}
        >
            <div className={`w-1 h-8 rounded-full transition-colors ${isDraggingRight ? 'bg-blue-500' : 'bg-stone-300 dark:bg-stone-700 group-hover:bg-blue-400'}`}></div>
        </div>

        {/* Right Sidebar (History) */}
        <div 
            className={`
                w-full h-full lg:flex-shrink-0 
                overflow-hidden bg-white dark:bg-stone-950 border-l border-stone-200 dark:border-stone-800 z-10
                ${activeTab === 'history' ? 'block' : 'hidden lg:block'}
            `}
            style={{ width: isDesktop ? rightWidth : '100%' }}
        >
           {historyPanel}
        </div>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <div className="lg:hidden shrink-0 h-[56px] bg-white dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 flex items-center justify-around px-2 z-40 mt-auto">
          <button 
            onClick={() => setActiveTab('config')}
            className={`flex flex-col items-center justify-center w-full h-full gap-1 ${activeTab === 'config' ? 'text-stone-900 dark:text-white' : 'text-stone-400 dark:text-stone-600'}`}
          >
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={activeTab === 'config' ? 2 : 1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
             </svg>
             <span className="text-[10px] font-medium">配置</span>
          </button>

          <button 
            onClick={() => setActiveTab('result')}
            className={`flex flex-col items-center justify-center w-full h-full gap-1 ${activeTab === 'result' ? 'text-stone-900 dark:text-white' : 'text-stone-400 dark:text-stone-600'}`}
          >
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={activeTab === 'result' ? 2 : 1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
             </svg>
             <span className="text-[10px] font-medium">成片</span>
          </button>

          <button 
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center justify-center w-full h-full gap-1 ${activeTab === 'history' ? 'text-stone-900 dark:text-white' : 'text-stone-400 dark:text-stone-600'}`}
          >
             <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={activeTab === 'history' ? 2 : 1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
             </svg>
             <span className="text-[10px] font-medium">历史</span>
          </button>
      </div>
    </div>
  );
};
