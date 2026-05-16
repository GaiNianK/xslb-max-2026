
import React, { createContext, useContext, useState, ReactNode, useCallback, useMemo } from 'react';
import { ViewMode } from '../types';

interface NavigationContextType {
  currentView: ViewMode;
  navigateTo: (view: ViewMode) => void;
}

const NavigationContext = createContext<NavigationContextType | null>(null);

export const NavigationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentView, setCurrentView] = useState<ViewMode>('try-on');

  const navigateTo = useCallback((view: ViewMode) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const value = useMemo(() => ({ currentView, navigateTo }), [currentView, navigateTo]);

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) throw new Error("useNavigation must be used within NavigationProvider");
  return context;
};
