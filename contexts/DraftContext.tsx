
import React, { createContext, useContext, useRef, useCallback, useMemo, useState, useEffect } from 'react';
import { ViewMode } from '../types';
import { saveDraftToDB, loadAllDraftsFromDB } from '../utils/db';
import { Spinner } from '../components/Spinner';

type DraftData = Record<string, any>;

interface DraftContextType {
  saveDraft: (view: ViewMode | string, data: any) => void;
  getDraft: (view: ViewMode | string) => any;
}

const DraftContext = createContext<DraftContextType | null>(null);

export const DraftProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Use ref to store drafts to avoid triggering re-renders in consumers when other views update
  const drafts = useRef<DraftData>({});
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    loadAllDraftsFromDB().then((data) => {
      drafts.current = data;
      setIsLoaded(true);
    }).catch((e) => {
      console.error("Failed to load drafts during initialization", e);
      setIsLoaded(true); // Still load the app even if DB fails
    });
  }, []);

  const saveDraft = useCallback((view: ViewMode | string, data: any) => {
    drafts.current[view] = data;
    saveDraftToDB(view, data).catch(console.error);
  }, []);

  const getDraft = useCallback((view: ViewMode | string) => {
    return drafts.current[view];
  }, []);

  const value = useMemo(() => ({ saveDraft, getDraft }), [saveDraft, getDraft]);

  if (!isLoaded) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-stone-50 dark:bg-[#1C1C1C]">
        <Spinner className="w-8 h-8 text-stone-400" />
      </div>
    );
  }

  return (
    <DraftContext.Provider value={value}>
      {children}
    </DraftContext.Provider>
  );
};

export const useDraft = () => {
  const context = useContext(DraftContext);
  if (!context) throw new Error("useDraft must be used within DraftProvider");
  return context;
};
