
import { HistoryItem } from '../types';

const DB_NAME = 'VogueAI_DB';
const STORE_NAME = 'history';
const FACES_STORE = 'faces';
const POSES_STORE = 'poses';
const POSE_CATEGORIES_STORE = 'pose_categories'; // New store
const DRAFTS_STORE = 'drafts'; // New store
const DB_VERSION = 8; // Bump version for drafts store

export const initDB = async (): Promise<void> => {
  await getDB();
};

const getDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error("IndexedDB error:", request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      const transaction = (event.target as IDBOpenDBRequest).transaction;

      let historyStore;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        historyStore = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      } else {
        historyStore = transaction?.objectStore(STORE_NAME);
      }

      // Add timestamp index if it doesn't exist (fixes sorting issues)
      if (historyStore && !historyStore.indexNames.contains('timestamp')) {
          historyStore.createIndex('timestamp', 'timestamp');
      }

      if (!db.objectStoreNames.contains(FACES_STORE)) {
        db.createObjectStore(FACES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(POSES_STORE)) {
        db.createObjectStore(POSES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(POSE_CATEGORIES_STORE)) {
        db.createObjectStore(POSE_CATEGORIES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(DRAFTS_STORE)) {
        db.createObjectStore(DRAFTS_STORE, { keyPath: 'id' });
      }
    };
  });
};

// --- Blob Serialization Helpers ---

function dataURItoBlob(dataURI: string): Blob {
    try {
        const split = dataURI.split(',');
        if (split.length < 2) throw new Error("Invalid data URI");
        
        const byteString = atob(split[1]);
        const mimeString = split[0].split(':')[1].split(';')[0];

        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
            ia[i] = byteString.charCodeAt(i);
        }

        return new Blob([ab], { type: mimeString });
    } catch (e) {
        throw new Error("Failed to convert data URI to blob");
    }
}

async function toBlob(url: string): Promise<Blob | string> {
    // Optimization: Manual conversion for Data URIs to avoid fetch overhead/issues with large strings
    if (url.startsWith('data:')) {
        try {
            return dataURItoBlob(url);
        } catch (e) {
            console.warn("[DB] Manual data URI conversion failed, falling back to fetch", e);
        }
    }

    try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Failed to fetch ${url}`);
        return await res.blob();
    } catch (e) {
        console.warn(`[DB] Failed to convert url to blob: ${url.slice(0, 50)}...`, e);
        return url; // Fallback: store original string if fetch fails
    }
}

async function serializeHistoryItem(item: HistoryItem): Promise<any> {
    const clone = { ...item } as any;
    
    const processField = async (val: any) => {
        if (!val) return val;
        // Optimization: ONLY convert Data URIs (Base64) or Blob URLs to persistent Blobs.
        // DO NOT convert HTTP URLs (e.g., from CDNs) to Blobs. Storing external videos/images 
        // as Blobs causes massive I/O lag and database bloat.
        if (typeof val === 'string') {
            if (val.startsWith('data:') || val.startsWith('blob:')) {
                return await toBlob(val);
            }
        }
        return val;
    };

    // Fields that contain single image/video URLs
    const singleKeys = [
        'personImage', 'garmentImage', 'originalImage', 'backgroundImage', 
        'inputImage', 'collagedImage', 'storyboardImage', 'videoUrl', 
        'maskImage'
    ];
    
    // Fields that contain arrays of image URLs
    const arrayKeys = [
        'resultImages', 'garmentImages', 'inputImages'
    ];

    // 1. Process Single Keys
    for (const key of singleKeys) {
        if (clone[key]) {
            clone[key] = await processField(clone[key]);
        }
    }

    // 2. Process Array Keys
    for (const key of arrayKeys) {
        if (clone[key] && Array.isArray(clone[key])) {
            clone[key] = await Promise.all(clone[key].map((v: string) => processField(v)));
        }
    }
    
    // 3. Handle 'outfits' specifically for stylist mode (array of objects)
    if (clone.outfits && Array.isArray(clone.outfits)) {
        clone.outfits = await Promise.all(clone.outfits.map(async (o: any) => ({
            ...o,
            imageUrl: await processField(o.imageUrl)
        })));
    }

    return clone;
}

function deserializeHistoryItem(item: any): HistoryItem {
    const clone = { ...item };

    const processField = (val: any) => {
        if (val instanceof Blob) {
            return URL.createObjectURL(val);
        }
        return val;
    };

    const singleKeys = [
        'personImage', 'garmentImage', 'originalImage', 'backgroundImage', 
        'inputImage', 'collagedImage', 'storyboardImage', 'videoUrl', 
        'maskImage'
    ];
    const arrayKeys = [
        'resultImages', 'garmentImages', 'inputImages'
    ];

    for (const key of singleKeys) {
        if (clone[key]) clone[key] = processField(clone[key]);
    }

    for (const key of arrayKeys) {
        if (clone[key] && Array.isArray(clone[key])) {
            clone[key] = clone[key].map((v: any) => processField(v));
        }
    }

    if (clone.outfits && Array.isArray(clone.outfits)) {
        clone.outfits = clone.outfits.map((o: any) => ({
            ...o,
            imageUrl: processField(o.imageUrl)
        }));
    }

    return clone as HistoryItem;
}

// --- Face/Pose Helpers ---

async function serializeAsset(item: any): Promise<any> {
    const clone = { ...item };
    if (clone.base64 && typeof clone.base64 === 'string') {
        clone.base64 = await toBlob(clone.base64);
    }
    return clone;
}

function deserializeAsset(item: any): any {
    const clone = { ...item };
    if (clone.base64 instanceof Blob) {
        clone.base64 = URL.createObjectURL(clone.base64);
    }
    return clone;
}

// --- Public API ---

export const saveHistoryItem = async (item: HistoryItem): Promise<void> => {
  try {
    // 1. Convert all large assets to Blobs
    const serializedItem = await serializeHistoryItem(item);
    
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(serializedItem);
      
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error("Failed to save history item to DB:", error);
    throw error;
  }
};

export const getHistoryItemById = async (id: string): Promise<HistoryItem | undefined> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get(id);

            request.onsuccess = () => {
                if (request.result) {
                    resolve(deserializeHistoryItem(request.result));
                } else {
                    resolve(undefined);
                }
            };
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error("Error getting item by id:", error);
        return undefined;
    }
};

export const getAllHistory = async (limit: number = 50): Promise<HistoryItem[]> => {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      
      // Optimize: Use Index Cursor to get items in reverse order (newest first) and limit count
      let request;
      if (store.indexNames.contains('timestamp')) {
          request = store.index('timestamp').openCursor(null, 'prev');
      } else {
          // Fallback if index missing (shouldn't happen usually)
          request = store.openCursor(null, 'prev');
      }

      const results: any[] = [];
      
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor && results.length < limit) {
            results.push(cursor.value);
            cursor.continue();
        } else {
            // Finished or limit reached
            const processedResult = results.map(item => deserializeHistoryItem(item));
            resolve(processedResult);
        }
      };
      
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error("Error getting history from DB:", error);
    return [];
  }
};

export const deleteHistoryItemById = async (id: string): Promise<void> => {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);
      
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error("Failed to delete history item from DB:", error);
    throw error;
  }
};

// --- Face DB API ---

export const saveFace = async (item: any): Promise<void> => {
    try {
        const serialized = await serializeAsset(item);
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([FACES_STORE], 'readwrite');
            tx.objectStore(FACES_STORE).put(serialized);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        console.error("Failed to save face to DB:", e);
        throw e;
    }
};

export const getFaces = async (): Promise<any[]> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([FACES_STORE], 'readonly');
            const req = tx.objectStore(FACES_STORE).getAll();
            req.onsuccess = () => {
                const items = req.result || [];
                resolve(items.map(deserializeAsset));
            };
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        console.error("Failed to get faces from DB:", e);
        return [];
    }
};

export const deleteFace = async (id: string): Promise<void> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([FACES_STORE], 'readwrite');
            tx.objectStore(FACES_STORE).delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        console.error("Failed to delete face from DB:", e);
        throw e;
    }
};

// --- Pose DB API ---

export const savePose = async (item: any): Promise<void> => {
    try {
        // item should have { id, base64, timestamp, category? }
        const serialized = await serializeAsset(item);
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([POSES_STORE], 'readwrite');
            tx.objectStore(POSES_STORE).put(serialized);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        console.error("Failed to save pose to DB:", e);
        throw e;
    }
};

export const getPoses = async (): Promise<any[]> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([POSES_STORE], 'readonly');
            const req = tx.objectStore(POSES_STORE).getAll();
            req.onsuccess = () => {
                const items = req.result || [];
                resolve(items.map(deserializeAsset));
            };
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        console.error("Failed to get poses from DB:", e);
        return [];
    }
};

export const deletePose = async (id: string): Promise<void> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([POSES_STORE], 'readwrite');
            tx.objectStore(POSES_STORE).delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        console.error("Failed to delete pose from DB:", e);
        throw e;
    }
};

export const updatePoseCategory = async (id: string, categoryId: string | null): Promise<void> => {
    try {
        const db = await getDB();
        const tx = db.transaction([POSES_STORE], 'readwrite');
        const store = tx.objectStore(POSES_STORE);
        
        return new Promise((resolve, reject) => {
            const req = store.get(id);
            req.onsuccess = () => {
                const data = req.result;
                if (data) {
                    data.category = categoryId;
                    store.put(data);
                    resolve();
                } else {
                    reject(new Error("Pose not found"));
                }
            };
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        console.error("Failed to update pose category", e);
        throw e;
    }
};

// --- Pose Categories API ---

export const savePoseCategory = async (category: { id: string, name: string }): Promise<void> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([POSE_CATEGORIES_STORE], 'readwrite');
            tx.objectStore(POSE_CATEGORIES_STORE).put(category);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        console.error("Failed to save category", e);
        throw e;
    }
};

export const getPoseCategories = async (): Promise<{ id: string, name: string }[]> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([POSE_CATEGORIES_STORE], 'readonly');
            const req = tx.objectStore(POSE_CATEGORIES_STORE).getAll();
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        console.error("Failed to get categories", e);
        return [];
    }
};

export const deletePoseCategory = async (id: string): Promise<void> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([POSE_CATEGORIES_STORE], 'readwrite');
            tx.objectStore(POSE_CATEGORIES_STORE).delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        console.error("Failed to delete category", e);
        throw e;
    }
};

// --- Drafts DB API ---

export const saveDraftToDB = async (id: string, data: any): Promise<void> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([DRAFTS_STORE], 'readwrite');
            tx.objectStore(DRAFTS_STORE).put({ id, data });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        console.error("Failed to save draft to DB", e);
    }
};

export const loadAllDraftsFromDB = async (): Promise<Record<string, any>> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction([DRAFTS_STORE], 'readonly');
            const req = tx.objectStore(DRAFTS_STORE).getAll();
            req.onsuccess = () => {
                const results = req.result || [];
                const record: Record<string, any> = {};
                for (const r of results) {
                    record[r.id] = r.data;
                }
                resolve(record);
            };
            req.onerror = () => reject(req.error);
        });
    } catch(e) {
        console.error("Failed to load drafts from DB", e);
        return {};
    }
};

// --- Database Quota / Usage DB API ---

export const getDatabaseUsage = async (): Promise<{ totalBytes: number, formatBytes: string, stores: Record<string, number> }> => {
  try {
     const db = await getDB();
     const storeNames = Array.from(db.objectStoreNames);
     const storesSize: Record<string, number> = {};
     let totalBytes = 0;
     
     for (const storeName of storeNames) {
        let size = 0;
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        
        await new Promise<void>((resolve, reject) => {
            req.onsuccess = () => {
                const items = req.result;
                const jsonString = JSON.stringify(items);
                // Rough estimation of UTF-16 string size in bytes
                size = jsonString.length * 2;
                resolve();
            }
            req.onerror = () => reject(req.error);
        });
        
        storesSize[storeName] = size;
        totalBytes += size;
     }

     const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const dm = 2;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
     };

     if (navigator.storage && navigator.storage.estimate) {
         try {
             const quota = await navigator.storage.estimate();
             if (quota.usage) {
                 totalBytes = quota.usage;
             }
         } catch(e) {
             console.warn("Storage API estimation failed", e);
         }
     }

     return { totalBytes, formatBytes: formatBytes(totalBytes), stores: storesSize };

  } catch(e) {
      console.error('Failed to get database usage', e);
      return { totalBytes: 0, formatBytes: '0 B', stores: {} };
  }
};

export const clearDatabaseStore = async (storeName: string): Promise<void> => {
    try {
        const db = await getDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            store.clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch(e) {
        console.error(`Failed to clear database store: ${storeName}`, e);
    }
};
