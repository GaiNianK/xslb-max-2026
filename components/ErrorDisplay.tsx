
import React, { useState, useEffect } from 'react';
import { Language } from '../types';
import { translations } from '../utils/translations';

interface ErrorDisplayProps {
  message: string;
  language?: Language;
}

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ message, language = 'en' }) => {
  const t = translations[language];
  const [isDev, setIsDev] = useState(() => typeof window !== 'undefined' && localStorage.getItem('vogue_dev_mode') === 'true');

  useEffect(() => {
      const handleDevChange = () => {
          setIsDev(localStorage.getItem('vogue_dev_mode') === 'true');
      };
      window.addEventListener('vogue-dev-mode-change', handleDevChange);
      return () => window.removeEventListener('vogue-dev-mode-change', handleDevChange);
  }, []);
  
  // Helper to translate raw error messages based on keywords
  const getLocalizedMessage = (msg: string) => {
      if (!msg) return "";
      
      // Developer Mode: Show full raw message
      if (isDev) return msg;
      
      const lower = msg.toLowerCase();
      // Special Case: Missing API Key config (User Action Required)
      if (lower.includes('api key') || lower.includes('auth code') || lower.includes('configuration')) {
          return translations[language].errors.noApiKey;
      }

      // Friendly Message for all other errors (Network, 500, Content Filter, etc.)
      return "错误提示:生成失败，如尝试多次仍生成失败，请您联系作者进行反馈。";
  };

  const displayMessage = getLocalizedMessage(message);

  return (
    <div className="w-full mt-4 p-4 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 text-red-800 dark:text-red-200 rounded-r shadow-sm text-sm animate-fade-in" role="alert">
      <div className="flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 opacity-75 shrink-0">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        <div className="flex-1 break-words">
            <p className="font-medium">{displayMessage}</p>
        </div>
      </div>
    </div>
  );
};
