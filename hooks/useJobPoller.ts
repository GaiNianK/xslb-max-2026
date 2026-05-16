
import { useState, useEffect } from 'react';
import { HistoryItem } from '../types';

export const useJobPoller = (
  history: HistoryItem[], 
  activeJobId: string | null
) => {
  const [latestItem, setLatestItem] = useState<HistoryItem | null>(null);

  useEffect(() => {
    if (activeJobId) {
      const item = history.find(h => h.id === activeJobId);
      // Only update state if the item object reference actually changed or properties changed
      // React state updates bail out if value is same, but let's be sure we return the found item.
      if (item) {
        setLatestItem(item);
      }
    } else {
      setLatestItem(null);
    }
  }, [history, activeJobId]);

  return { latestItem };
};
