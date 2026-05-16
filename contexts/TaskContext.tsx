
import React, { createContext, useContext, useState, useCallback, useRef, useMemo } from 'react';
import { useToast } from './ToastContext';
import { usePricing } from './PricingContext';

interface TaskContextType {
  globalRunning: number;
  globalCompleted: number;
  checkAndReserveSlot: (viewId: string, isVipTask: boolean) => boolean;
  startTask: (viewId: string) => void;
  finishTask: (viewId: string) => void;
}

const TaskContext = createContext<TaskContextType | null>(null);

export const TaskProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [globalRunning, setGlobalRunning] = useState(0);
  const [globalCompleted, setGlobalCompleted] = useState(0);
  const { showToast } = useToast();
  const { isVipUser } = usePricing(); // Access global VIP status

  // Use refs for immediate synchronous checks to prevent race conditions during rapid clicks
  const runningCountsRef = useRef<Record<string, number>>({});

  const checkAndReserveSlot = useCallback((viewId: string, isVipTask: boolean): boolean => {
    const currentCount = runningCountsRef.current[viewId] || 0;
    
    // Effective VIP check: Either account is VIP (global) OR task is VIP (specific toggle)
    const isVipEffectively = isVipUser || isVipTask;
    
    // OPTIMIZATION: Browser connection limit is typically 6 per domain.
    // Setting VIP limit to 5 ensures requests don't get stuck in browser "Pending" state,
    // which causes timeouts and poor UX. Standard limit remains 2 for stability.
    const limit = isVipEffectively ? 5 : 2;

    if (currentCount >= limit) {
      const msg = isVipEffectively 
        ? `为保障生成速度，VIP 并发任务限制为 ${limit} 个，请稍候再试` 
        : `当前通道并发限制为 ${limit} 个，升级 VIP 或使用企业通道可提升至 5 个并发`;
      showToast(msg, 'error');
      return false;
    }
    return true;
  }, [showToast, isVipUser]);

  const startTask = useCallback((viewId: string) => {
    runningCountsRef.current[viewId] = (runningCountsRef.current[viewId] || 0) + 1;
    setGlobalRunning(prev => prev + 1);
  }, []);

  const finishTask = useCallback((viewId: string) => {
    if (runningCountsRef.current[viewId] > 0) {
        runningCountsRef.current[viewId] -= 1;
    }
    setGlobalRunning(prev => Math.max(0, prev - 1));
    setGlobalCompleted(prev => prev + 1);
  }, []);

  const value = useMemo(() => ({
    globalRunning,
    globalCompleted,
    checkAndReserveSlot,
    startTask,
    finishTask
  }), [globalRunning, globalCompleted, checkAndReserveSlot, startTask, finishTask]);

  return (
    <TaskContext.Provider value={value}>
      {children}
    </TaskContext.Provider>
  );
};

export const useTask = () => {
  const context = useContext(TaskContext);
  if (!context) throw new Error("useTask must be used within TaskProvider");
  return context;
};
