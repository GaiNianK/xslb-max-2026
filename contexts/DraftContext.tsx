
import React, { createContext, useContext, useRef, useCallback, useMemo } from 'react';
import { ViewMode } from '../types';

type DraftData = Record<string, any>;

interface DraftContextType {
  saveDraft: (view: ViewMode, data: any) => void;
  getDraft: (view: ViewMode) => any;
}

const DraftContext = createContext<DraftContextType | null>(null);

export const DraftProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Use ref to store drafts to avoid triggering re-renders in consumers when other views update
  const drafts = useRef<DraftData>({});

  const saveDraft = useCallback((view: ViewMode, data: any) => {
    drafts.current[view] = data;
  }, []);

  const getDraft = useCallback((view: ViewMode) => {
    return drafts.current[view];
  }, []);

  const value = useMemo(() => ({ saveDraft, getDraft }), [saveDraft, getDraft]);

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
