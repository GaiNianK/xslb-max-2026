
import { useState, useEffect, useCallback } from 'react';
import { HistoryItem } from '../types';
import { initDB, getAllHistory, saveHistoryItem, getHistoryItemById, deleteHistoryItemById } from '../utils/db';

const MAX_HISTORY_ITEMS = 50;

export const useHistoryState = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Initialize DB and load history on mount
  useEffect(() => {
    const setup = async () => {
      try {
        await initDB();
        // Limit initial load to MAX_HISTORY_ITEMS to prevent lag
        const items = await getAllHistory(MAX_HISTORY_ITEMS);
        
        const processedItems = items.map(item => {
            let currentItem = item as any;

            // Migration: Handle old resultImage -> resultImages array
            if ((currentItem.type === 'try-on' || currentItem.type === 'pose-change') && currentItem.resultImage) {
                const { resultImage, ...rest } = currentItem;
                currentItem = { 
                    ...rest, 
                    resultImages: [resultImage],
                    status: 'complete'
                };
            }

            // Migration: Handle garmentImage -> garmentImages array for try-on
            if (currentItem.type === 'try-on') {
                if (currentItem.garmentImage && !currentItem.garmentImages) {
                    currentItem = {
                        ...currentItem,
                        garmentImages: [currentItem.garmentImage]
                    };
                } else if (!currentItem.garmentImages && !currentItem.garmentImage) {
                    // Fallback if something is broken
                    currentItem.garmentImages = [];
                }
            }

            // Ensure status exists
            if (!currentItem.status) {
                currentItem = { ...currentItem, status: 'complete' };
            }
            
            // Cleanup: Mark stuck 'processing' items as 'failed' (e.g. from page reload)
            if (currentItem.status === 'processing') {
                 currentItem = { ...currentItem, status: 'failed', error: 'Interrupted' };
            }

            // Legacy items without isRead property are assumed read
            if (currentItem.isRead === undefined) {
                currentItem.isRead = true;
            }

            return currentItem as HistoryItem;
        });

        // Filter supported items
        const supportedItems = processedItems.filter(i => 
          i.type === 'try-on' || 
          i.type === 'pose-change' || 
          i.type === 'background-change' ||
          i.type === 'stylist' ||
          i.type === 'image-edit' ||
          i.type === 'ai-product' ||
          i.type === 'video-gen' ||
          i.type === 'portrait-video' ||
          i.type === 'marketing' ||
          i.type === 'material-lab' ||
          i.type === 'face-swap'
        );
        
        // FORCE SORT: Newest first
        supportedItems.sort((a, b) => b.timestamp - a.timestamp);
        
        setHistory(supportedItems);
      } catch (e) {
        console.error("Failed to initialize database", e);
      }
    };
    setup();
  }, []);

  const addHistoryItem = useCallback(async (item: HistoryItem) => {
    // New items default to unread (isRead: false)
    const newItem = { ...item, isRead: false };
    
    // Optimistic Update: Add to top immediately, BUT LIMIT SIZE
    setHistory(prev => {
        const updated = [newItem, ...prev];
        // Enforce hard limit on in-memory items to prevent memory leaks/lag
        if (updated.length > MAX_HISTORY_ITEMS) {
            return updated.slice(0, MAX_HISTORY_ITEMS);
        }
        return updated;
    });
    
    try {
      await saveHistoryItem(newItem);
    } catch (e) {
      console.error("Failed to save history item to DB", e);
    }
  }, []);

  const updateHistoryItem = useCallback(async (id: string, updates: Partial<HistoryItem>) => {
    // 1. Update UI immediately (optimistic)
    setHistory(prev => {
        const newHistory = prev.map(item => {
            if (item.id === id) {
                return { ...item, ...updates } as HistoryItem;
            }
            return item;
        });
        // Keep sorted just in case updates affect timestamp (rare)
        return newHistory.sort((a, b) => b.timestamp - a.timestamp);
    });
    
    // 2. Update DB reliably with retry logic to handle race conditions
    // (Large files writing to DB might delay the initial save)
    const maxRetries = 3;
    const retryDelay = 500; // ms

    const tryUpdate = async (attempt: number) => {
        try {
            const currentDbItem = await getHistoryItemById(id);
            if (currentDbItem) {
                const updatedItem = { ...currentDbItem, ...updates } as HistoryItem;
                await saveHistoryItem(updatedItem);
            } else {
                if (attempt < maxRetries) {
                    // console.warn(`[History] Item ${id} not found, retrying (${attempt + 1}/${maxRetries})...`);
                    setTimeout(() => tryUpdate(attempt + 1), retryDelay);
                } else {
                    console.error(`[History] Item ${id} not found in DB after retries. Update failed.`);
                }
            }
        } catch (e) {
            console.error("Failed to update history item in DB", e);
        }
    };

    tryUpdate(0);
  }, []);

  const deleteHistoryItem = useCallback(async (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
    try {
      await deleteHistoryItemById(id);
    } catch (e) {
      console.error("Failed to delete history item from DB", e);
    }
  }, []);

  return {
      history,
      addHistoryItem,
      updateHistoryItem,
      deleteHistoryItem
  };
};
