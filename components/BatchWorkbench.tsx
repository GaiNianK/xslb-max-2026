import React, { useState, useRef, useEffect, useCallback } from 'react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { Language, HistoryItem, TryOnHistoryItem, TryOnCategory, ImageQuality, TryOnViewpoint, TryOnLightingType } from '../types';
import { translations } from '../utils/translations';
import { generateTryOn } from '../services/geminiService';
import { usePricing } from '../contexts/PricingContext';
import { useTask } from '../contexts/TaskContext';
import { useToast } from '../contexts/ToastContext';
import { TRY_ON_CATEGORIES } from '../utils/constants';
import {
  Sun, Moon, LayoutList, Play, Download, Settings, Trash2,
  HelpCircle, FileText, FileDown, FileUp, FolderUp, Shirt, Database, Plus,
  ChevronDown, X, Eraser, Check, ZoomIn, Zap, RefreshCw, Square,
  Image as ImageIcon
} from 'lucide-react';
import { ImageModal } from './ImageModal';


interface BatchWorkbenchProps {
  language: Language;
  onAddHistoryItem: (item: HistoryItem) => void;
  onUpdateHistoryItem: (id: string, updates: Partial<HistoryItem>) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

type BatchTool = 'try-on' | 'background-change' | 'pose-change';

interface BatchRow {
  id: string;
  personImage: string | null;
  garmentImages: string[];
  ratio: string;
  quality: ImageQuality;
  type: string;
  count: number;
  status: 'idle' | 'processing' | 'completed' | 'failed';
  resultImages: string[];
  jobId: string | null;
  error?: string;
}

export const BatchWorkbench: React.FC<BatchWorkbenchProps> = ({
  language,
  onAddHistoryItem,
  onUpdateHistoryItem,
  history,
  onDeleteHistory
}) => {
  const t = translations[language];
  const { getCost, isVipUser, refreshBalance } = usePricing();
  const { checkAndReserveSlot, startTask, finishTask } = useTask();
  const { showToast } = useToast();

  const [activeTool, setActiveTool] = useState<BatchTool>('try-on');
  const [rows, setRows] = useState<BatchRow[]>(() => {
    return [
      { id: '001', personImage: null, garmentImages: [], ratio: '3:4', quality: 'standard', type: 'auto', count: 1, status: 'idle', resultImages: [], jobId: null },
      { id: '002', personImage: null, garmentImages: [], ratio: '3:4', quality: 'standard', type: 'auto', count: 1, status: 'idle', resultImages: [], jobId: null },
    ];
  });
  
  const [sharedModel, setSharedModel] = useState<boolean>(false);
  const [useVipModel, setUseVipModel] = useState<boolean>(false);
  const [concurrency, setConcurrency] = useState<number>(6);
  const [isProcessing, setIsProcessing] = useState(false);
  const isProcessingRef = useRef(false);
  const [checkedRowIds, setCheckedRowIds] = useState<Set<string>>(new Set());
  
  const [selectedRowId, setSelectedRowId] = useState<string>('001');
  const [showZipModal, setShowZipModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [modalState, setModalState] = useState<{images: string[], index: number} | null>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  const navItems = [
    { id: 'try-on', label: language === 'zh' ? '批量换装' : 'Batch Try-on', badge: language === 'zh' ? '已上线' : 'Live', active: true },
    { id: 'background-change', label: language === 'zh' ? '批量背景' : 'Batch Background', badge: language === 'zh' ? '规划中' : 'Planned', active: false },
    { id: 'pose-change', label: language === 'zh' ? '批量换姿势' : 'Batch Pose Request', badge: language === 'zh' ? '规划中' : 'Planned', active: false },
  ];

  const totalTasks = rows.reduce((acc, row) => acc + (row.garmentImages.filter(g => !!g).length > 0 && row.personImage ? row.count : 0), 0);
  const totalCost = rows.reduce((acc, row) => {
      const garmentsCount = row.garmentImages.filter(g => !!g).length;
      if (garmentsCount > 0 && row.personImage) {
           return acc + (getCost('image', row.quality, useVipModel) * row.count);
      }
      return acc;
  }, 0);
  const completedTasks = rows.filter(r => r.status === 'completed').length;
  const failedTasks = rows.filter(r => r.status === 'failed').length;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, rowId: string, type: 'person' | 'garment', index?: number) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (type === 'person') {
        const file = files[0];
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = reader.result as string;
          setRows(prev => prev.map(r => {
            if (r.id === rowId) {
                 return { ...r, personImage: res };
            }
            if (sharedModel) {
                return { ...r, personImage: res };
            }
            return r;
          }));
        };
        reader.readAsDataURL(file);
    } else if (type === 'garment' && typeof index === 'number') {
        Promise.all(files.map(file => {
             return new Promise<string>((resolve) => {
                 const reader = new FileReader();
                 reader.onloadend = () => resolve(reader.result as string);
                 reader.readAsDataURL(file);
             });
        })).then(results => {
             setRows(prev => prev.map(r => {
                if (r.id === rowId) {
                    const newGarments = [...r.garmentImages];
                    for (let i = 0; i < results.length; i++) {
                        if (index + i < 4) {
                            newGarments[index + i] = results[i];
                        }
                    }
                    return { ...r, garmentImages: newGarments };
                }
                return r;
             }));
        });
    }
  };

  const handleClearImage = (e: React.MouseEvent, rowId: string, type: 'person' | 'garment', index?: number) => {
    e.stopPropagation();
    e.preventDefault();
    setRows(prev => prev.map(r => {
      if (r.id === rowId) {
         if (type === 'person') {
             return { ...r, personImage: null };
         } else if (type === 'garment' && typeof index === 'number') {
             const newGarments = [...r.garmentImages];
             newGarments[index] = '';
             return { ...r, garmentImages: newGarments };
         }
      }
      // If shared model is enabled, clear person image from all rows
      if (sharedModel && type === 'person') {
          return { ...r, personImage: null };
      }
      return r;
    }));
  };

  const handleClearAllImages = (e: React.MouseEvent, rowId: string) => {
    e.stopPropagation();
    e.preventDefault();
    setRows(prev => prev.map(r => {
      if (r.id === rowId) {
         return { ...r, personImage: sharedModel && r.id !== prev[0]?.id ? r.personImage : null, garmentImages: [] };
      }
      return r;
    }));
  };

  const addRow = () => {
    const newId = String(rows.length + 1).padStart(3, '0');
    setRows(prev => [...prev, {
      id: newId,
      personImage: sharedModel && prev.length > 0 ? prev[0].personImage : null,
      garmentImages: [],
      ratio: '3:4',
      quality: 'standard',
      type: 'auto',
      count: 1,
      status: 'idle',
      resultImages: [],
      jobId: null
    }]);
  };

  const deleteRow = (id: string) => {
    setRows(prev => prev.filter(r => r.id !== id));
  };
  
  const resetWorkbench = () => {
      setRows([
        { id: '001', personImage: null, garmentImages: [], ratio: '3:4', quality: 'standard', type: 'auto', count: 1, status: 'idle', resultImages: [], jobId: null },
      ]);
      setSelectedRowId('001');
  };

  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      showToast(language === 'zh' ? '正在读取 ZIP, 请稍候...' : 'Reading ZIP, please wait...', 'info');
      const zip = await JSZip.loadAsync(file);
      
      const tempData: Record<string, { person: string | null, garments: {name: string, url: string}[] }> = {};
      
      const filePaths = Object.keys(zip.files).filter(path => 
          !zip.files[path].dir && 
          !path.includes('__MACOSX') && 
          !path.split('/').some(part => part.startsWith('.'))
      );
      
      for (const path of filePaths) {
        const parts = path.split('/');
        const fileName = parts[parts.length - 1];
        
        if (!fileName.match(/\.(jpg|jpeg|png|webp)$/i)) continue;

        let rowFolder = "";
        let isPerson = false;
        let isGarment = false;
        
        const parentFolder = parts[parts.length - 2];
        const grandParentFolder = parts.length >= 3 ? parts[parts.length - 3] : null;

        if (['01', '02', '03'].includes(parentFolder) && grandParentFolder && grandParentFolder.match(/^\d+$/)) {
           // Prompt scheme: 001/01/xxx.jpg
           rowFolder = grandParentFolder;
           if (parentFolder === '01') isPerson = true;
           if (parentFolder === '02') isGarment = true;
        } else if (parentFolder && parentFolder.match(/^\d+$/)) {
           // Image scheme: 001/000.jpg
           rowFolder = parentFolder;
           if (fileName.startsWith('000.')) isPerson = true;
           else if (['001', '002', '003', '004'].some(prefix => fileName.startsWith(prefix + '.'))) {
              isGarment = true;
           } else {
              isGarment = true; // Fallback inside task folder
           }
        } else {
           continue;
        }
        
        if (!tempData[rowFolder]) {
          tempData[rowFolder] = { person: null, garments: [] };
        }
        
        const zipEntry = zip.files[path];
        const base64 = await zipEntry.async("base64");
        const ext = fileName.split('.').pop()?.toLowerCase() || 'jpeg';
        const mimeType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
        const dataUrl = `data:${mimeType};base64,${base64}`;
        
        if (isPerson) {
          tempData[rowFolder].person = dataUrl;
        } else if (isGarment) {
          tempData[rowFolder].garments.push({ name: fileName, url: dataUrl });
        }
      }
      
      const newRows: BatchRow[] = Object.keys(tempData)
        .sort((a, b) => parseInt(a) - parseInt(b))
        .map(rowId => {
           const garmentUrls = tempData[rowId].garments
               .sort((a, b) => a.name.localeCompare(b.name))
               .map(g => g.url)
               .slice(0, 4);
               
           return {
             id: rowId,
             personImage: tempData[rowId].person,
             garmentImages: garmentUrls,
             ratio: '3:4',
             quality: 'standard',
             type: 'auto',
             count: 1,
             status: 'idle',
             resultImages: [],
             jobId: null
           };
        });
        
      if (newRows.length > 0) {
        setRows(prev => {
          const validExisting = prev.filter(r => r.personImage || r.garmentImages.length > 0);
          let nextRows = validExisting;
          const existingIds = new Set(validExisting.map(r => r.id));
          for (let nr of newRows) {
            let uniqueId = nr.id;
            while(existingIds.has(uniqueId)) {
               uniqueId = String(parseInt(uniqueId) + 1000).padStart(3, '0');
            }
            nr.id = uniqueId;
            existingIds.add(uniqueId);
            nextRows.push(nr);
          }
          return nextRows.length > 0 ? nextRows : [{ id: '001', personImage: null, garmentImages: [], ratio: '3:4', quality: 'standard', type: 'auto', count: 1, status: 'idle', resultImages: [], jobId: null }];
        });
        setSelectedRowId(newRows[0].id);
        showToast(language === 'zh' ? `成功导入 ${newRows.length} 行任务` : `Successfully imported ${newRows.length} tasks`, 'success');
        setShowZipModal(false);
      } else {
        showToast(language === 'zh' ? '未找到符合命名规范的有效图片' : 'No valid images found matching the format', 'error');
      }
      
    } catch (err) {
      console.error(err);
      showToast(language === 'zh' ? '读取 ZIP 失败，请检查文件格式' : 'Failed to read ZIP', 'error');
    }
    
    // Clear input
    if (zipInputRef.current) zipInputRef.current.value = '';
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setCheckedRowIds(new Set(rows.map(r => r.id)));
    } else {
      setCheckedRowIds(new Set());
    }
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    const newSet = new Set(checkedRowIds);
    if (checked) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setCheckedRowIds(newSet);
  };

  const updateRowConfig = (rowId: string, key: keyof BatchRow, value: any) => {
    setRows(prev => prev.map(r => r.id === rowId ? { ...r, [key]: value } : r));
  };

  const handleSyncRowConfig = (sourceRowId: string, keys: (keyof BatchRow)[]) => {
    const sourceRow = rows.find(r => r.id === sourceRowId);
    if (!sourceRow) return;
  
    const checkedExcludingSource = Array.from(checkedRowIds).filter(id => id !== sourceRowId);
    // If there are checked rows (excluding source), apply to them, otherwise apply to all
    const targetIds = checkedExcludingSource.length > 0 
      ? checkedExcludingSource
      : rows.map(r => r.id).filter(id => id !== sourceRowId);
  
    if (targetIds.length === 0) return;
  
    setRows(prev => prev.map(r => {
      if (targetIds.includes(r.id)) {
        const updates: any = {};
        keys.forEach(k => updates[k] = sourceRow[k]);
        return { ...r, ...updates };
      }
      return r;
    }));
    showToast(language === 'zh' ? `已同步配置到 ${targetIds.length} 行` : `Synced config to ${targetIds.length} rows`, "success");
  };

  const startBatchProcess = async () => {
    const pendingRows = rows.filter(r => r.status === 'idle');
    const validRows = pendingRows.filter(r => r.personImage && r.garmentImages.filter(g => !!g).length > 0);

    if (validRows.length === 0) {
        showToast(language === 'zh' ? "没有可处理的任务，请添加图片" : "No valid tasks to process", "error");
        return;
    }

    setIsProcessing(true);
    isProcessingRef.current = true;
    
    let currentIndex = 0;

    const processRow = async () => {
        while (currentIndex < validRows.length) {
            if (!isProcessingRef.current) break;

            const index = currentIndex;
            currentIndex++;
            const row = validRows[index];

            const jobId = crypto.randomUUID();
            setRows(prev => prev.map(r => r.id === row.id ? { ...r, status: 'processing', jobId } : r));
            
            const newItem: TryOnHistoryItem = {
                id: jobId,
                type: 'try-on',
                timestamp: Date.now(),
                personImage: row.personImage!,
                garmentImage: row.garmentImages[0],
                garmentImages: row.garmentImages.filter(g => !!g),
                resultImages: [],
                category: row.type as any,
                lighting: null,
                quality: row.quality,
                status: 'processing'
            };
            onAddHistoryItem(newItem);
            startTask('try-on');

            try {
                const controller = new AbortController();
                const results = await generateTryOn(
                    row.personImage!,
                    row.garmentImages.filter(g => !!g),
                    row.type as any,
                    row.count,
                    null,
                    null,
                    row.quality,
                    [],
                    controller.signal,
                    useVipModel,
                    undefined,
                    undefined,
                    row.garmentImages.filter(g => !!g).length > 1 ? 'general' : 'single'
                );
                
                onUpdateHistoryItem(jobId, { status: 'complete', resultImages: results, duration: Date.now() - newItem.timestamp, isRead: true });
                setRows(prev => prev.map(r => r.id === row.id ? { ...r, status: 'completed', resultImages: results } : r));
                refreshBalance();
            } catch (err) {
                console.error(err);
                onUpdateHistoryItem(jobId, { status: 'failed', error: err instanceof Error ? err.message : 'Failed' });
                setRows(prev => prev.map(r => r.id === row.id ? { ...r, status: 'failed', error: err instanceof Error ? err.message : 'Failed' } : r));
            } finally {
                finishTask('try-on');
            }
        }
    };

    const processWorkers = [];
    const actualConcurrency = Math.min(concurrency, validRows.length);
    for (let i = 0; i < actualConcurrency; i++) {
        processWorkers.push(processRow());
    }

    await Promise.all(processWorkers);
    
    if (isProcessingRef.current) {
        setIsProcessing(false);
        isProcessingRef.current = false;
        showToast(language === 'zh' ? '批量生成完成' : 'Batch process complete', 'success');
    }
  };

  const stopBatchProcess = () => {
    isProcessingRef.current = false;
    setIsProcessing(false);
    showToast(language === 'zh' ? '已终止未开始的任务' : 'Terminated unstarted tasks', 'info');
  };

  const retryRow = async (e: React.MouseEvent, rowId: string) => {
    e.stopPropagation();
    const row = rows.find(r => r.id === rowId);
    if (!row || !row.personImage || row.garmentImages.filter(g => !!g).length === 0) {
        showToast(language === 'zh' ? "图片不完整，无法重试" : "Incomplete images, cannot retry", "error");
        return;
    }

    const jobId = crypto.randomUUID();
    setRows(prev => prev.map(r => r.id === row.id ? { ...r, status: 'processing', jobId, resultImages: [] } : r));
    
    const newItem: TryOnHistoryItem = {
        id: jobId,
        type: 'try-on',
        timestamp: Date.now(),
        personImage: row.personImage!,
        garmentImage: row.garmentImages[0],
        garmentImages: row.garmentImages.filter(g => !!g),
        resultImages: [],
        category: row.type as any,
        lighting: null,
        quality: row.quality,
        status: 'processing'
    };
    onAddHistoryItem(newItem);
    startTask('try-on');

    try {
        const controller = new AbortController();
        const results = await generateTryOn(
            row.personImage!,
            row.garmentImages.filter(g => !!g),
            row.type as any,
            row.count,
            null,
            null,
            row.quality,
            [],
            controller.signal,
            useVipModel,
            undefined,
            undefined,
            row.garmentImages.filter(g => !!g).length > 1 ? 'general' : 'single'
        );
        
        onUpdateHistoryItem(jobId, { status: 'complete', resultImages: results, duration: Date.now() - newItem.timestamp, isRead: true });
        setRows(prev => prev.map(r => r.id === row.id ? { ...r, status: 'completed', resultImages: results } : r));
        refreshBalance();
    } catch (err) {
        console.error(err);
        onUpdateHistoryItem(jobId, { status: 'failed', error: err instanceof Error ? err.message : 'Failed' });
        setRows(prev => prev.map(r => r.id === row.id ? { ...r, status: 'failed', error: err instanceof Error ? err.message : 'Failed' } : r));
    } finally {
        finishTask('try-on');
    }
  };

  const selectedRow = rows.find(r => r.id === selectedRowId);

  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const downloadMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(event.target as Node)) {
        setShowDownloadMenu(false);
      }
    }
    if (showDownloadMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showDownloadMenu]);

  const downloadResults = async (mode: 'flat' | 'folder' = 'folder') => {
    setShowDownloadMenu(false);
    const targetRowIds = checkedRowIds.size > 0 
      ? Array.from(checkedRowIds)
      : rows.filter(r => r.status === 'completed').map(r => r.id);

    const rowsToDownload = rows.filter(r => targetRowIds.includes(r.id) && r.resultImages.length > 0);

    if (rowsToDownload.length === 0) {
      showToast(language === 'zh' ? '没有可下载的结果' : 'No results to download', 'error');
      return;
    }

    showToast(language === 'zh' ? '正在打包下载, 请稍候...' : 'Zipping images, please wait...', 'info');

    const zip = new JSZip();

    try {
      for (const row of rowsToDownload) {
        const folderName = `${language === 'zh' ? '任务' : 'Task'}_${row.id.slice(-4)}`;
        const folder = mode === 'folder' ? zip.folder(folderName) : zip;
        if (!folder) continue;

        for (let i = 0; i < row.resultImages.length; i++) {
          const imgUrl = row.resultImages[i];
          try {
            const res = await fetch(imgUrl);
            const blob = await res.blob();
            const fileName = mode === 'folder' 
                ? `result_${i + 1}.jpg` 
                : `${folderName}_result_${i + 1}.jpg`;
            folder.file(fileName, blob);
          } catch (err) {
            console.error(`Failed to fetch image for row ${row.id}:`, err);
          }
        }
      }

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `batch-results-${Date.now()}.zip`);
      showToast(language === 'zh' ? '下载完成' : 'Download complete', 'success');
    } catch (err) {
      console.error(err);
      showToast(language === 'zh' ? '打包下载失败' : 'Failed to zip images', 'error');
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-stone-50 dark:bg-[#1C1C1C] text-stone-900 dark:text-stone-300 font-sans">
      <div className="flex flex-col px-6 py-4 border-b border-stone-200 dark:border-stone-800 shrink-0">
        <div className="flex items-center gap-3 mb-4">
          <h1 className="text-xl font-bold dark:text-white">{language === 'zh' ? '批量工作台' : 'Batch Workbench'}</h1>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">{language === 'zh' ? '为批量换装、批量背景、批量姿势提供统一工作区' : 'Unified workspace for batch generative tasks'}</p>
        </div>
        
        <div className="flex gap-2.5">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => item.active && setActiveTool(item.id as BatchTool)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all shadow-sm
                ${activeTool === item.id 
                  ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900 font-medium' 
                  : 'bg-white dark:bg-[#1C1C1C] border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-[#2A2A2A] font-medium'
                } ${!item.active ? 'cursor-not-allowed' : ''}`}
            >
              {item.label}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-sm ${
                activeTool === item.id 
                  ? 'bg-white/20 text-white dark:bg-black/10 dark:text-stone-900' 
                  : 'bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400'
              }`}>
                {item.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between px-6 py-3 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1f1f1f] text-xs shrink-0 flex-wrap gap-4 z-40 relative">
        <div className="flex items-center gap-6 shrink-0">
          <div className="flex items-center gap-2">
            <span className="dark:text-stone-300">{language === 'zh' ? '批量队列' : 'Queue'}</span>
            <span className="text-stone-500 bg-stone-200/50 dark:bg-stone-800/80 px-2 py-0.5 rounded">{rows.length} {language === 'zh' ? '行' : 'rows'}</span>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-stone-500">{language === 'zh' ? '单个任务积分 ' : 'Cost Per Task '} <span className="text-stone-800 dark:text-stone-200">{selectedRow ? getCost('image', selectedRow.quality, useVipModel) : 0}</span></span>
            <span className="text-stone-500 ml-2">{language === 'zh' ? '预计总积分 ' : 'Total Est. Cost '} <span className="text-stone-800 dark:text-stone-200">{totalCost}</span></span>
          </div>
          <div className="h-4 w-px bg-stone-300 dark:bg-stone-700 mx-2"></div>
          <div className="flex items-center gap-4">
            <span className="text-emerald-500 font-medium tracking-wide">{language === 'zh' ? '全部项目 ' : 'Total '}{rows.length}</span>
            <span className="text-stone-500">{language === 'zh' ? '完成 ' : 'Complete '}<span className="text-stone-800 dark:text-stone-200">{completedTasks}</span></span>
            <span className="text-stone-500">{language === 'zh' ? '失败 ' : 'Failed '}<span className="text-stone-800 dark:text-stone-200">{failedTasks}</span></span>
          </div>
          <button onClick={resetWorkbench} className="text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white transition-colors">
             {language === 'zh' ? '重置' : 'Reset'}
          </button>
          <div className="relative" ref={downloadMenuRef}>
            <button
              onClick={() => setShowDownloadMenu(!showDownloadMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-[#2A2A2A] transition-colors"
              title={language === 'zh' ? '下载选中(若未选则下载全部)' : 'Download selected (or all if none selected)'}>
              <Download className="w-3.5 h-3.5" />
              <span className="font-medium">{language === 'zh' ? '批量下载' : 'Download'}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-50" />
            </button>
            {showDownloadMenu && (
              <div className="absolute right-0 top-full mt-1 w-52 bg-white dark:bg-[#1C1C1C] border border-stone-200 dark:border-stone-800 rounded-md shadow-lg overflow-hidden z-[200]">
                <button
                  onClick={() => downloadResults('flat')}
                  className="w-full text-left px-4 py-3 flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-[#2A2A2A] transition"
                >
                  <FolderUp className="w-4 h-4 text-stone-400" />
                  <span>{language === 'zh' ? '方案A (扁平化合并)' : 'Plan A (Flat Layout)'}</span>
                </button>
                <div className="h-px bg-stone-100 dark:bg-stone-800 mx-2"></div>
                <button
                  onClick={() => downloadResults('folder')}
                  className="w-full text-left px-4 py-3 flex items-center gap-2 text-sm text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-[#2A2A2A] transition"
                >
                  <LayoutList className="w-4 h-4 text-stone-400" />
                  <span>{language === 'zh' ? '方案B (按任务分目录)' : 'Plan B (By Folders)'}</span>
                </button>
              </div>
            )}
          </div>
          {isProcessing ? (
            <button onClick={stopBatchProcess} className="px-4 py-1.5 rounded-md font-medium flex items-center gap-2 transition-colors bg-red-600 hover:bg-red-700 text-white dark:bg-red-700 dark:hover:bg-red-800">
              <Square className="w-4 h-4 fill-current" />
              {language === 'zh' ? '暂停/终止未开始任务' : 'Pause/Stop Tasks'}
            </button>
          ) : (
            <button onClick={startBatchProcess} disabled={isProcessing} className="px-4 py-1.5 rounded-md font-medium flex items-center gap-2 transition-colors bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-white text-sm">
              <Play className="w-4 h-4 fill-current" />
              {language === 'zh' ? '开始批量生成' : 'Start Batch Process'}
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        <div className="flex-1 flex flex-col min-w-0 border-r border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1C1C1C]">
          <div className="flex items-center justify-between px-4 py-3 shrink-0 overflow-x-auto custom-scrollbar gap-4">
            <div className="flex items-center gap-4 text-xs font-medium dark:text-stone-300 shrink-0">
              <button onClick={() => setSharedModel(false)} className={`px-3 py-1.5 rounded transition ${!sharedModel ? 'bg-stone-200 dark:bg-stone-800 border border-stone-300 dark:border-stone-700' : 'bg-transparent border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'}`}>
                {language === 'zh' ? '逐行换装' : 'Row Try-on'}
              </button>
              <button onClick={() => setSharedModel(true)} className={`px-3 py-1.5 rounded transition ${sharedModel ? 'bg-stone-200 dark:bg-stone-800 border border-stone-300 dark:border-stone-700' : 'bg-transparent border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'}`}>
                {language === 'zh' ? '共享换装' : 'Shared Try-on'}
              </button>
              <div className="h-4 w-px bg-stone-300 dark:bg-stone-700"></div>
              <div className="flex items-center gap-2">
                <span>{language === 'zh' ? '并发' : 'Concurrency'}</span>
                <input type="range" min="1" max="5" value={concurrency} onChange={e => setConcurrency(parseInt(e.target.value))} className="w-24 accent-stone-800 dark:accent-stone-300" />
                <span className="w-4">{concurrency}</span>
              </div>
              {isVipUser && (
                <>
                  <div className="h-4 w-px bg-stone-300 dark:bg-stone-700"></div>
                  <button 
                    onClick={() => setUseVipModel(!useVipModel)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded transition ${useVipModel ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-300 dark:border-amber-700' : 'bg-transparent border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {language === 'zh' ? 'VIP极速' : 'VIP Speed'}
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs shrink-0">
              <button 
                onClick={() => setShowZipModal(true)} 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-stone-900 text-white dark:bg-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 transition shadow-sm whitespace-nowrap font-medium"
              >
                <FolderUp className="w-3.5 h-3.5 opacity-80" />
                <span>{language === 'zh' ? '批量导入 ZIP' : 'Batch Import ZIP'}</span>
              </button>

              <div className="flex items-center rounded-md border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#1C1C1C] shadow-sm p-0.5">
                <button onClick={() => setShowGuideModal(true)} className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-stone-100 dark:hover:bg-[#2A2A2A] text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition whitespace-nowrap font-medium">
                  <FileText className="w-3.5 h-3.5" />
                  <span>{language === 'zh' ? '使用说明' : 'Instructions'}</span>
                </button>
                <div className="w-px h-3.5 bg-stone-200 dark:bg-stone-800 mx-0.5"></div>
                <button className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-stone-100 dark:hover:bg-[#2A2A2A] text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition whitespace-nowrap font-medium">
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{language === 'zh' ? '下载模板' : 'Template'}</span>
                </button>
              </div>

              <button 
                onClick={addRow} 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#1C1C1C] hover:bg-stone-50 dark:hover:bg-[#2A2A2A] text-stone-700 dark:text-stone-300 transition shadow-sm whitespace-nowrap font-medium ml-1"
              >
                <Plus className="w-3.5 h-3.5 text-stone-400" />
                <span>{language === 'zh' ? '新增行' : 'Add Row'}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto custom-scrollbar px-0 md:px-4 xl:px-6 pt-0 pb-32">
            <div className="min-w-0 md:min-w-[1100px] md:border border-stone-200 dark:border-stone-800 md:rounded md:overflow-visible bg-white dark:bg-[#1E1E1E] md:mt-4 xl:mt-6">
              <div className="hidden md:grid sticky top-0 z-30 md:rounded-t grid-cols-[40px_50px_minmax(100px,1fr)_minmax(280px,2fr)_minmax(400px,2fr)_minmax(100px,1fr)_minmax(100px,1fr)_80px] gap-2 items-center px-4 py-3 border-b border-stone-200 dark:border-stone-800 text-[11px] xl:text-xs font-medium text-stone-500 bg-stone-50 dark:bg-[#161616]">
                <div className="flex justify-center">
                  <input 
                    type="checkbox" 
                    className="rounded dark:bg-stone-800 border-stone-400" 
                    checked={rows.length > 0 && checkedRowIds.size === rows.length}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                  />
                </div>
                <div className="text-center">ID</div>
                <div className="text-center">{language === 'zh' ? '人物图' : 'Person'}</div>
                <div className="text-center">{language === 'zh' ? '服装图' : 'Garments'} ({"<"}4)</div>
                <div className="text-center">{language === 'zh' ? '单行配置' : 'Row Config'}</div>
                <div className="text-center">{language === 'zh' ? '任务状态' : 'Status'}</div>
                <div className="text-center">{language === 'zh' ? '生成结果' : 'Result'}</div>
                <div className="text-center">{language === 'zh' ? '操作' : 'Actions'}</div>
              </div>

              {rows.map((row, idx) => (
                <div key={row.id}>
                    <TableRow 
                        row={row} 
                        sharedModel={sharedModel && idx === 0}
                        onUpload={(e, type, index) => handleFileUpload(e, row.id, type, index)}
                        onClearImage={(e, type, index) => handleClearImage(e, row.id, type, index)}
                        onClearAllImages={(e) => handleClearAllImages(e, row.id)}
                        onDelete={() => deleteRow(row.id)}
                        onRetry={(e) => retryRow(e, row.id)}
                        isSelected={selectedRowId === row.id}
                        onSelect={() => setSelectedRowId(row.id)}
                        isChecked={checkedRowIds.has(row.id)}
                        onCheck={(checked) => handleSelectRow(row.id, checked)}
                        onUpdateConfig={(key, value) => updateRowConfig(row.id, key, value)}
                        onSyncConfig={(keys) => handleSyncRowConfig(row.id, keys)}
                        checkedCount={checkedRowIds.size}
                        language={language}
                    />
                    {idx < rows.length - 1 && <div className="h-px bg-stone-200 dark:bg-stone-800/40 mx-4"></div>}
                </div>
              ))}
            </div>

            <div onClick={addRow} className="mt-6 border-2 border-dashed border-stone-300 dark:border-stone-700/60 rounded-xl flex items-center justify-center h-40 text-stone-500 hover:bg-stone-100 dark:hover:bg-[#1E1E1E] transition-colors cursor-pointer group">
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-stone-200 dark:bg-[#2A2A2A] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Plus className="w-6 h-6 text-stone-600 dark:text-stone-400" />
                </div>
                <div className="text-center mt-2">
                  <p className="text-sm dark:text-stone-300 font-medium">{language === 'zh' ? '新增处理行' : 'Add new row'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="w-[340px] 2xl:w-[380px] shrink-0 bg-stone-50 dark:bg-[#1C1C1C] flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 dark:border-stone-800">
            <h2 className="text-sm font-bold dark:text-stone-200">{language === 'zh' ? '预览与详情' : 'Preview & Details'}</h2>
            <div className="text-[11px] xl:text-xs flex items-center gap-2">
              <span className="text-stone-500">{language === 'zh' ? `第 ${selectedRow?.id} 项` : `Item ${selectedRow?.id}`}</span>
              <span className="px-2 py-0.5 rounded bg-stone-200 dark:bg-[#2A2A2A] text-stone-600 dark:text-stone-400">
                  {selectedRow?.status === 'completed' ? (language === 'zh' ? '已完成' : 'Completed') :
                   selectedRow?.status === 'processing' ? (language === 'zh' ? '处理中' : 'Processing') :
                   selectedRow?.status === 'failed' ? (language === 'zh' ? '失败' : 'Failed') :
                   (language === 'zh' ? '待处理' : 'Idle')}
              </span>
            </div>
          </div>

          <div className="p-5 flex flex-col min-h-0 shrink-0">
            <div className="grid grid-cols-[1fr_1.5fr_1fr] gap-2 text-[10px] xl:text-[11px] mb-6">
              <div className="bg-stone-200/50 dark:bg-[#232323] p-2.5 rounded border border-transparent dark:border-stone-800/80 flex flex-col justify-between">
                <div className="text-stone-500 mb-1">{language === 'zh' ? '清晰度' : 'Quality'}</div>
                <div className="font-medium dark:text-stone-200">{selectedRow?.quality === 'standard' ? '1K' : selectedRow?.quality === 'hd' ? '2K' : '4K'}</div>
              </div>
              <div className="bg-stone-200/50 dark:bg-[#232323] p-2.5 rounded border border-transparent dark:border-stone-800/80 flex flex-col justify-between">
                <div className="text-stone-500 mb-1 line-clamp-1">{language === 'zh' ? '模式' : 'Mode'}</div>
                <div className="font-medium dark:text-stone-200 line-clamp-1">{selectedRow?.type ? (t.categories as Record<string, string>)?.[selectedRow.type] || selectedRow.type : '-'}</div>
              </div>
              <div className="bg-stone-200/50 dark:bg-[#232323] p-2.5 rounded border border-transparent dark:border-stone-800/80 flex flex-col justify-between">
                <div className="text-stone-500 mb-1">{language === 'zh' ? '张数' : 'Count'}</div>
                <div className="font-medium dark:text-stone-200">{selectedRow?.count || 1}</div>
              </div>
            </div>

            <div className="mb-6">
               <div className="text-xs text-stone-500 mb-3">{language === 'zh' ? '输入图预览' : 'Input Preview'}</div>
               <div className="flex gap-2 h-[88px]">
                  {selectedRow?.personImage ? (
                     <div className="w-[66px] h-full bg-stone-200 dark:bg-stone-800 rounded flex-shrink-0 overflow-hidden border border-stone-200 dark:border-stone-700">
                          <img src={selectedRow.personImage} className="w-full h-full object-cover" />
                     </div>
                  ) : (
                     <div className="w-[66px] h-full bg-stone-100 dark:bg-stone-800/50 rounded flex-shrink-0 border border-dashed border-stone-300 dark:border-stone-700 flex flex-col items-center justify-center text-[10px] text-stone-400">
                          {language === 'zh' ? '人物空' : 'No Person'}
                     </div>
                  )}
                  <div className="w-px h-full bg-stone-200 dark:bg-stone-800 mx-1"></div>
                  <div className="flex gap-2 overflow-x-auto custom-scrollbar flex-1">
                     {selectedRow?.garmentImages.map((g, i) => g ? (
                         <div key={i} className="w-[66px] h-full bg-stone-200 dark:bg-stone-800 rounded flex-shrink-0 overflow-hidden border border-stone-200 dark:border-stone-700">
                            <img src={g} className="w-full h-full object-cover" />
                         </div>
                     ) : null)}
                     {(!selectedRow?.garmentImages || selectedRow.garmentImages.filter(g => !!g).length === 0) && (
                         <div className="w-[66px] h-full bg-stone-100 dark:bg-stone-800/50 rounded flex-shrink-0 border border-dashed border-stone-300 dark:border-stone-700 flex flex-col items-center justify-center text-[10px] text-stone-400">
                             {language === 'zh' ? '服装空' : 'No Garments'}
                         </div>
                     )}
                  </div>
               </div>
            </div>

            <div className="flex gap-4 border-b border-stone-200 dark:border-stone-800 mb-4 pb-2">
              <button className="text-xs xl:text-sm font-medium dark:text-stone-200 border-b-2 border-stone-900 dark:border-stone-200 -mb-[10px] pb-2">{language === 'zh' ? '结果图' : 'Results'}</button>
            </div>
          </div>

          <div className="flex-1 flex flex-col px-6 pb-6 overflow-y-auto custom-scrollbar">
            {selectedRow?.resultImages && selectedRow.resultImages.length > 0 ? (
                <div className={`grid gap-4 ${selectedRow.resultImages.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    {selectedRow.resultImages.map((img, i) => (
                        <div key={i} 
                             onClick={() => setModalState({ images: selectedRow.resultImages, index: i })}
                             className={`relative bg-stone-200 dark:bg-stone-800 rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700 cursor-pointer group ${selectedRow.resultImages.length === 1 ? 'w-full' : 'aspect-[3/4]'}`}>
                            <img src={img} alt="Generated result" className={`w-full ${selectedRow.resultImages.length === 1 ? 'h-auto object-contain' : 'h-full object-cover'}`} />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                                <div className="w-10 h-10 bg-black/50 text-white rounded-full flex items-center justify-center backdrop-blur-sm hover:bg-black/70 transition-colors">
                                    <ZoomIn className="w-5 h-5" />
                                </div>
                                <button 
                                    onClick={async (e) => {
                                        e.stopPropagation();
                                        try {
                                            const res = await fetch(img);
                                            const blob = await res.blob();
                                            const url = URL.createObjectURL(blob);
                                            const a = document.createElement('a');
                                            a.href = url;
                                            a.download = `result-${selectedRow.id}-${i+1}.jpg`;
                                            document.body.appendChild(a);
                                            a.click();
                                            document.body.removeChild(a);
                                            URL.revokeObjectURL(url);
                                        } catch (err) {
                                            const a = document.createElement('a');
                                            a.href = img;
                                            a.download = `result-${selectedRow.id}-${i+1}.jpg`;
                                            a.click();
                                        }
                                    }}
                                    className="w-10 h-10 bg-black/50 text-white rounded-full flex items-center justify-center backdrop-blur-sm hover:bg-black/70 transition-colors"
                                >
                                    <Download className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : selectedRow?.status === 'processing' ? (
                <div className="flex-1 flex flex-col items-center justify-center text-xs text-stone-500">
                    <div className="w-8 h-8 border-2 border-stone-400 border-t-stone-900 dark:border-stone-600 dark:border-t-white rounded-full animate-spin mb-4"></div>
                    {language === 'zh' ? '正在处理中...' : 'Processing...'}
                </div>
            ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-stone-500 text-center bg-stone-100 dark:bg-[#1E1E1E] rounded-xl border border-dashed border-stone-300 dark:border-stone-700 py-12">
                    {language === 'zh' ? '当前项目没有可预览的结果图。' : 'No preview available for this item.'}
                </div>
            )}
          </div>
        </div>
      </div>

      <input type="file" accept=".zip" ref={zipInputRef} className="hidden" onChange={handleZipUpload} />

      {/* General Guide Modal */}
      {showGuideModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 lg:p-12 overflow-y-auto" onClick={() => setShowGuideModal(false)}>
          <div className="bg-white dark:bg-[#141414] rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col border border-stone-200 dark:border-stone-800 relative" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold dark:text-white mb-1">{language === 'zh' ? '批量换装使用说明' : 'Batch Try-on Guide'}</h3>
                <p className="text-xs text-stone-500">{language === 'zh' ? '了解如何高效地处理大量换装任务' : 'Learn how to efficiently process batch try-on tasks'}</p>
              </div>
              <button onClick={() => setShowGuideModal(false)} className="p-2 text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 md:p-8 flex flex-col gap-6 overflow-y-auto bg-stone-50/50 dark:bg-[#1C1C1C]">
               <div className="flex flex-col gap-4">
                 <div className="bg-white dark:bg-[#242424] rounded-xl p-5 border border-stone-200 dark:border-stone-700 shadow-sm">
                   <h4 className="font-bold text-sm mb-2 dark:text-stone-200">{language === 'zh' ? '1. 逐行换装' : '1. Row-by-row Try-on'}</h4>
                   <p className="text-xs text-stone-500 leading-relaxed">
                     {language === 'zh' ? '手动逐行上传人物图和服装图。每一行独立设置任务参数并单独生成结果。' : 'Manually upload person and garment images row by row. Each row has independent settings and results.'}
                   </p>
                 </div>
                 
                 <div className="bg-white dark:bg-[#242424] rounded-xl p-5 border border-stone-200 dark:border-stone-700 shadow-sm">
                   <h4 className="font-bold text-sm mb-2 dark:text-stone-200">{language === 'zh' ? '2. 共享换装' : '2. Shared Try-on'}</h4>
                   <p className="text-xs text-stone-500 leading-relaxed">
                     {language === 'zh' ? '开启共享换装后，所有任务行将共享第一行的人物图。您只需在其他行上传不同的服装，即可快速预览同一模特的不同穿搭效果。' : 'Enable shared mode to share the first row\'s person image across all tasks. You only need to upload different garments for subsequent rows to quickly preview various outfits on the same model.'}
                   </p>
                 </div>

                 <div className="bg-white dark:bg-[#242424] rounded-xl p-5 border border-stone-200 dark:border-stone-700 shadow-sm">
                   <h4 className="font-bold text-sm mb-2 dark:text-stone-200">{language === 'zh' ? '3. 批量导入 ZIP' : '3. Batch Import ZIP'}</h4>
                   <p className="text-xs text-stone-500 leading-relaxed mb-3">
                     {language === 'zh' ? '一键上传包含多组图片的 ZIP 压缩包，系统将自动解析文件夹结构并生成对应的成百上千条任务行。点击顶部"批量导入 ZIP"查看具体支持的目录结构格式。' : 'Upload a ZIP archive containing multiple sets of images in one click. The system will automatically parse the folder structure and generate hundreds of tasks. Click "Batch Import ZIP" at the top to see the supported directory structures.'}
                   </p>
                 </div>

                 <div className="bg-white dark:bg-[#242424] rounded-xl p-5 border border-stone-200 dark:border-stone-700 shadow-sm">
                   <h4 className="font-bold text-sm mb-2 dark:text-stone-200">{language === 'zh' ? '4. 下载与管理' : '4. Download & Manage'}</h4>
                   <p className="text-xs text-stone-500 leading-relaxed">
                     {language === 'zh' ? '任务处理过程中，您可以随时暂停或终止。任务完成后，可使用"批量下载"功能将所有结果按不同组织方式打包下载。针对个别失败或效果不佳的任务，可以通过任务行的"重试"按钮独立重新生成。' : 'During processing, you can pause or stop tasks at any time. Once completed, use the "Download" feature to pack and download all results in different folder structures. For failed or unsatisfactory tasks, click the "Retry" button on the task row to regenerate individually.'}
                   </p>
                 </div>
               </div>
            </div>
            <div className="p-4 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#141414] flex justify-end">
                <button onClick={() => setShowGuideModal(false)} className="px-5 py-2 text-sm rounded-full bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-white transition font-medium">
                  {language === 'zh' ? '知道了' : 'Got it'}
                </button>
            </div>
          </div>
        </div>
      )}

      {/* ZIP Info Modal */}
      {showZipModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 lg:p-12 overflow-y-auto">
          <div className="bg-white dark:bg-[#141414] rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col border border-stone-200 dark:border-stone-800 relative">
            <div className="px-6 py-5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold dark:text-white mb-1">{language === 'zh' ? '批量导入使用说明' : 'Batch ZIP Import Guide'}</h3>
                <p className="text-xs text-stone-500">{language === 'zh' ? '只需整理好 ZIP 压缩包，即可一键生成数百行任务。' : 'Organize your ZIP file to automatically create hundreds of tasks.'}</p>
              </div>
              <button onClick={() => setShowZipModal(false)} className="p-2 text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 transition bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 md:p-8 flex flex-col gap-6 overflow-y-auto bg-stone-50/50 dark:bg-black/20">
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-[#1C1C1C] rounded-xl p-5 border border-stone-200 dark:border-stone-800 shadow-sm">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center mb-4">
                      <FolderUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <h4 className="font-bold text-sm mb-2 dark:text-stone-200">{language === 'zh' ? '按文件夹建立任务 (方案A)' : 'Subfolder Method (Schema A)'}</h4>
                    <p className="text-xs text-stone-500 leading-relaxed">
                      {language === 'zh' ? '每个任务一个文件夹 (如 001, 002)。其中包含 01 文件夹放人物图，02 文件夹放多张服装图，图片命名无要求。' : 
                      'One folder per task (e.g. 001). Inside, "01" subfolder for person, "02" subfolder for multiple garments, any filenames work.'}
                    </p>
                  </div>
                  <div className="bg-white dark:bg-[#1C1C1C] rounded-xl p-5 border border-stone-200 dark:border-stone-800 shadow-sm">
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center mb-4">
                      <FileUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <h4 className="font-bold text-sm mb-2 dark:text-stone-200">{language === 'zh' ? '平铺命名建立任务 (方案B)' : 'Flat Naming Method (Schema B)'}</h4>
                    <p className="text-xs text-stone-500 leading-relaxed">
                      {language === 'zh' ? '只需把图片全放在任务文件夹里 (如 001)。000.jpg 自动识别为模特，001-004.jpg 为服装。' : 
                      'Put all images in the task folder. Name "000.jpg" as the person, "001.jpg" to "004.jpg" as garments.'}
                    </p>
                  </div>
               </div>

               <div className="bg-white dark:bg-[#1C1C1C] rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-sm">
                 <div className="bg-stone-50 dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 px-4 py-3 flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-400"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-green-400"></div>
                    <span className="text-xs font-mono text-stone-500 ml-2">zip-structure-example/</span>
                 </div>
                 <div className="p-5 font-mono text-xs md:text-sm text-stone-700 dark:text-stone-300 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <div className="mb-2 text-stone-400 text-[10px] uppercase font-sans tracking-wider font-bold">{language === 'zh' ? '方案A：按文件夹分类' : 'Schema A: Subfolders'}</div>
                        <div className="flex flex-col gap-1.5 ml-2">
                            <div>📂 <span className="font-bold dark:text-white">001</span>/ <span className="text-stone-400 text-[11px]">({language === 'zh' ? '第1行任务' : 'Row 1'})</span></div>
                            <div className="ml-4 border-l border-stone-200 dark:border-stone-700 pl-4 py-1">
                                <div>📂 <span className="text-blue-500 font-bold">01</span>/</div>
                                <div className="ml-6 text-stone-500">📄 model.jpg <span className="text-stone-400 text-[11px] font-sans"># {language === 'zh' ? '人物图' : 'Person'}</span></div>
                                <div className="mt-2">📂 <span className="text-emerald-500 font-bold">02</span>/</div>
                                <div className="ml-6 text-stone-500">📄 shirt_01.jpg <span className="text-stone-400 text-[11px] font-sans"># {language === 'zh' ? '服装图' : 'Garment'}</span></div>
                                <div className="ml-6 text-stone-500">📄 pants_02.jpg <span className="text-stone-400 text-[11px] font-sans"># {language === 'zh' ? '服装图' : 'Garment'}</span></div>
                            </div>
                        </div>
                    </div>
                    <div>
                        <div className="mb-2 text-stone-400 text-[10px] uppercase font-sans tracking-wider font-bold">{language === 'zh' ? '方案B：直接平铺文件' : 'Schema B: Flat Files'}</div>
                        <div className="flex flex-col gap-1.5 ml-2">
                            <div>📂 <span className="font-bold dark:text-white">002</span>/ <span className="text-stone-400 text-[11px]">({language === 'zh' ? '第2行任务' : 'Row 2'})</span></div>
                            <div className="ml-4 border-l border-stone-200 dark:border-stone-700 pl-4 py-1">
                                <div className="text-blue-500">📄 <span className="font-bold">000</span>.jpg  <span className="text-stone-400 text-[11px] font-sans"># {language === 'zh' ? '人物图' : 'Person'}</span></div>
                                <div className="text-emerald-500">📄 <span className="font-bold">001</span>.jpg  <span className="text-stone-400 text-[11px] font-sans"># {language === 'zh' ? '服装图 1' : 'Garment 1'}</span></div>
                                <div className="text-emerald-500">📄 <span className="font-bold">002</span>.jpg  <span className="text-stone-400 text-[11px] font-sans"># {language === 'zh' ? '服装图 2' : 'Garment 2'}</span></div>
                            </div>
                        </div>
                    </div>
                 </div>
               </div>

               <div className="flex justify-end gap-3 mt-4">
                  <button onClick={() => setShowZipModal(false)} className="px-5 py-2 text-sm rounded-full border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition font-medium">
                    {language === 'zh' ? '取消' : 'Cancel'}
                  </button>
                  <button onClick={() => zipInputRef.current?.click()} className="px-5 py-2 text-sm rounded-full bg-blue-600 hover:bg-blue-700 text-white transition font-bold shadow-sm shadow-blue-500/20">
                    {language === 'zh' ? '选择 ZIP 压缩包' : 'Select ZIP File'}
                  </button>
               </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Zoom Modal wrapper */}
      {modalState && (
         <ImageModal 
            images={modalState.images} 
            initialIndex={modalState.index} 
            altText="Generated Result" 
            onClose={() => setModalState(null)} 
         />
      )}
    </div>
  );
};



const TableRow = ({ 
    row, 
    sharedModel, 
    onUpload, 
    onClearImage,
    onClearAllImages,
    onDelete, 
    onRetry,
    isSelected, 
    onSelect,
    isChecked,
    onCheck,
    onUpdateConfig,
    onSyncConfig,
    checkedCount,
    language
}: { 
    row: BatchRow; 
    sharedModel?: boolean; 
    onUpload: (e: React.ChangeEvent<HTMLInputElement>, type: 'person' | 'garment', index?: number) => void;
    onClearImage: (e: React.MouseEvent, type: 'person' | 'garment', index?: number) => void;
    onClearAllImages: (e: React.MouseEvent) => void;
    onDelete: () => void;
    onRetry: (e: React.MouseEvent) => void;
    isSelected: boolean;
    onSelect: () => void;
    isChecked: boolean;
    onCheck: (checked: boolean) => void;
    onUpdateConfig: (key: keyof BatchRow, value: any) => void;
    onSyncConfig?: (keys: (keyof BatchRow)[]) => void;
    checkedCount: number;
    language: Language;
}) => {
  const [showSync, setShowSync] = useState(false);
  const [syncKeys, setSyncKeys] = useState<(keyof BatchRow)[]>(['quality', 'type', 'count']);
  const syncRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (syncRef.current && !syncRef.current.contains(e.target as Node)) {
        setShowSync(false);
      }
    };
    if (showSync) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSync]);

  const handleSyncClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowSync(!showSync);
  };

  const executeSync = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onSyncConfig && syncKeys.length > 0) {
      onSyncConfig(syncKeys);
    }
    setShowSync(false);
  };

  const toggleSyncKey = (key: keyof BatchRow) => {
    setSyncKeys(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  return (
  <div onClick={onSelect} className={`relative flex flex-col md:grid md:grid-cols-[40px_50px_minmax(100px,1fr)_minmax(280px,2fr)_minmax(400px,2fr)_minmax(100px,1fr)_minmax(100px,1fr)_80px] gap-4 md:gap-2 md:items-center px-4 py-5 hover:bg-stone-100 dark:hover:bg-[#2A2A2A] transition-colors cursor-pointer border-b md:border-b-0 border-stone-200 dark:border-stone-800 ${isSelected ? 'bg-stone-100/50 dark:bg-stone-800/30 ring-1 ring-inset ring-stone-200 dark:ring-stone-700' : ''} ${showSync ? 'z-[100]' : 'z-10'}`}>
    
    <div className="flex items-center justify-between md:contents">
      <div className="flex items-center gap-3 md:contents">
        <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
          <input 
            type="checkbox" 
            className="rounded dark:bg-stone-800 border-stone-400" 
            checked={isChecked}
            onChange={(e) => onCheck(e.target.checked)}
          />
        </div>
        <div className="text-xs font-medium text-stone-900 dark:text-stone-100 md:text-stone-600 md:dark:text-stone-400 md:font-mono md:flex md:justify-center">
          <span className="md:hidden text-stone-500 mr-1">ID:</span>{row.id}
        </div>
      </div>
      
      <div className="flex justify-center text-stone-400 gap-2 md:hidden">
        <button onClick={(e) => onClearAllImages(e)} className="hover:text-amber-500 p-1 transition-colors" title={language === 'zh' ? '一键清理图像' : 'Clear all images'}>
          <Eraser className="w-4 h-4" />
        </button>
        {(row.status === 'completed' || row.status === 'failed') && (
          <button onClick={(e) => onRetry(e)} className="hover:text-blue-500 p-1 transition-colors" title={language === 'zh' ? '重试生成' : 'Retry processing'}>
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="hover:text-red-500 p-1 transition-colors" title={language === 'zh' ? '删除行' : 'Delete row'}>
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>

    <div className="flex flex-row gap-4 md:gap-2 mt-2 md:mt-0 md:contents">
      <div className="flex flex-col items-center justify-center relative group md:mx-auto">
         <button className="w-[56px] h-[72px] border border-dashed border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-transparent rounded flex items-center justify-center text-stone-400 hover:border-stone-400 dark:hover:border-stone-500 transition overflow-hidden relative">
           {row.personImage ? (
               <>
                   <img src={row.personImage} className="w-full h-full object-cover" />
                   <div onClick={(e) => onClearImage(e, 'person')} className="absolute -top-2 -right-2 bg-stone-800/80 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition shadow-sm z-10 m-3 hover:bg-red-500"><X className="w-3 h-3" /></div>
               </>
           ) : (
               <Plus className="w-4 h-4" />
           )}
           <input type="file" accept="image/*" onChange={(e) => onUpload(e, 'person')} className="absolute inset-0 opacity-0 cursor-pointer" />
         </button>
         {sharedModel && (
           <div className="absolute -bottom-6 text-[9px] bg-stone-800/80 dark:bg-stone-700/80 text-stone-200 px-1.5 py-0.5 rounded whitespace-nowrap z-10">
             {language === 'zh' ? '共享模特' : 'Shared'}
           </div>
         )}
      </div>
      <div className="flex gap-2.5 overflow-x-auto md:overflow-visible md:mx-auto">
        <div className="flex gap-2.5">
          {[0, 1, 2, 3].map((idx) => (
              <button key={idx} className="w-[56px] h-[72px] shrink-0 border border-dashed border-stone-300 dark:border-stone-700 bg-stone-100 dark:bg-transparent rounded flex flex-col items-center justify-center text-stone-500 hover:border-stone-400 dark:hover:border-stone-500 transition relative overflow-hidden group">
                {row.garmentImages[idx] ? (
                     <>
                         <img src={row.garmentImages[idx]} className="w-full h-full object-cover" />
                         <div onClick={(e) => onClearImage(e, 'garment', idx)} className="absolute -top-2 -right-2 bg-stone-800/80 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition shadow-sm z-10 m-3 hover:bg-red-500"><X className="w-3 h-3" /></div>
                     </>
                ) : (
                     <Plus className="w-3 h-3 mb-2" />
                )}
                {!row.garmentImages[idx] && <span className="text-[9px] opacity-60 absolute bottom-1.5 right-1.5">0/4</span>}
                <input type="file" accept="image/*" multiple={true} onChange={(e) => onUpload(e, 'garment', idx)} className="absolute inset-0 opacity-0 cursor-pointer" />
              </button>
          ))}
        </div>
      </div>
    </div>

    <div className="flex flex-wrap items-center mt-2 md:mt-0 gap-2 text-[11px] shrink-0 md:contents">
      <div className="flex flex-nowrap items-center justify-center gap-2 text-[11px] shrink-0 md:mx-auto">
        <SelectDropdown 
          value={row.quality} 
          options={[
            { label: '1K', value: 'standard' },
            { label: '2K', value: 'hd' },
            { label: '4K', value: 'uhd' }
          ]}
          onChange={(val) => onUpdateConfig('quality', val)}
          disabled={row.status === 'processing'}
        />
        <SelectDropdown 
          value={row.type} 
          options={TRY_ON_CATEGORIES.map((cat: any) => ({
            label: (translations[language].categories as Record<string, string>)?.[cat] || cat,
            value: cat
          }))}
          onChange={(val) => onUpdateConfig('type', val)}
          disabled={row.status === 'processing'}
        />
        <SelectDropdown 
          value={String(row.count)} 
          options={[
            { label: '1', value: '1' },
            { label: '2', value: '2' },
            { label: '3', value: '3' },
            { label: '4', value: '4' }
          ]}
          onChange={(val) => onUpdateConfig('count', parseInt(val))}
          disabled={row.status === 'processing'}
        />
        
        <div className="relative" ref={syncRef}>
          <button 
            disabled={row.status === 'processing'}
            onClick={handleSyncClick}
            className="p-1.5 ml-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-300 hover:bg-stone-200 dark:hover:bg-[#2A2A2A] rounded transition disabled:opacity-50"
            title={language === 'zh' ? '同步配置到其他行' : 'Sync config to other rows'}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
          
          {showSync && (
            <div className="absolute top-8 left-1/2 -translate-x-1/2 w-48 bg-white dark:bg-[#1C1C1C] rounded-lg shadow-xl border border-stone-200 dark:border-stone-800 z-50 overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-3 py-2 border-b border-stone-200 dark:border-stone-800">
                <span className="text-xs font-bold text-stone-700 dark:text-stone-300">
                  {language === 'zh' ? '同步这些内容' : 'Sync these settings'}
                </span>
              </div>
              <div className="p-2 flex flex-col gap-1 text-[11px] text-stone-600 dark:text-stone-400">
                {[
                  { key: 'quality', label: language === 'zh' ? '清晰度' : 'Quality' },
                  { key: 'type', label: language === 'zh' ? '换装类型' : 'Type' },
                  { key: 'count', label: language === 'zh' ? '出图张数' : 'Count' }
                ].map(opt => (
                  <label key={opt.key} className="flex items-center gap-2 px-2 py-1.5 hover:bg-stone-100 dark:hover:bg-[#2A2A2A] rounded cursor-pointer transition">
                    <div className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition ${syncKeys.includes(opt.key as keyof BatchRow) ? 'bg-fuchsia-600 border-fuchsia-600 text-white' : 'border-stone-300 dark:border-stone-700'}`}>
                      {syncKeys.includes(opt.key as keyof BatchRow) && <Check className="w-2.5 h-2.5" />}
                    </div>
                    <input 
                      type="checkbox" 
                      className="hidden" 
                      checked={syncKeys.includes(opt.key as keyof BatchRow)} 
                      onChange={() => toggleSyncKey(opt.key as keyof BatchRow)} 
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
              <div className="p-2 border-t border-stone-200 dark:border-stone-800">
                <button 
                  onClick={executeSync}
                  disabled={syncKeys.length === 0}
                  className="w-full py-1.5 text-xs bg-stone-700 hover:bg-stone-800 dark:bg-stone-600 dark:hover:bg-stone-500 text-white rounded font-medium transition disabled:opacity-50"
                >
                  {language === 'zh' ? 
                    ((isChecked ? checkedCount - 1 : checkedCount) > 0 ? `同步到 ${isChecked ? checkedCount - 1 : checkedCount} 行` : '全局同步') : 
                    ((isChecked ? checkedCount - 1 : checkedCount) > 0 ? `Sync to ${isChecked ? checkedCount - 1 : checkedCount} rows` : 'Sync all')
                  }
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>

    <div className="flex flex-row items-center justify-between mt-2 md:mt-0 md:contents">
      <div className="flex justify-center md:contents">
        <span className="md:hidden text-stone-500 mr-2 text-[11px] font-medium">{language === 'zh' ? '状态' : 'Status'}</span>
        <div className="flex justify-center md:px-0 px-2 lg:mx-auto">
          <span className={`text-[11px] px-2.5 py-1 rounded border ${
              row.status === 'completed' ? 'bg-emerald-100 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-400' :
              row.status === 'processing' ? 'bg-blue-100 border-blue-200 text-blue-700 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-400' :
              row.status === 'failed' ? 'bg-red-100 border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400' :
              'bg-stone-100 border-stone-200 text-stone-600 dark:bg-[#1C1C1C] dark:border-stone-800 dark:text-stone-400'
          }`}>
              {row.status === 'completed' ? (language === 'zh' ? '已完成' : 'Completed') :
               row.status === 'processing' ? (language === 'zh' ? '处理中' : 'Processing') :
               row.status === 'failed' ? (language === 'zh' ? '失败' : 'Failed') :
               (language === 'zh' ? '待处理' : 'Idle')}
          </span>
        </div>
      </div>
      <div className="flex justify-center md:contents">
        <div className="flex gap-1 overflow-x-auto custom-scrollbar md:px-0 px-2 max-w-[150px] lg:mx-auto items-center">
          {row.resultImages.length > 0 ? (
            row.resultImages.map((img, i) => (
              <div key={i} className="relative w-[36px] h-[48px] shrink-0 rounded border border-stone-200 dark:border-stone-700 overflow-hidden group hover:ring-2 hover:ring-stone-400 transition-all cursor-pointer">
                <img src={img} className="w-full h-full object-cover" />
              </div>
            ))
          ) : (
            <span className="text-[11px] text-stone-400 py-1 w-full text-center">{language === 'zh' ? '暂无' : 'None'}</span>
          )}
        </div>
      </div>
    </div>
    <div className="hidden md:flex justify-center text-stone-400 gap-2">
      <button onClick={(e) => onClearAllImages(e)} className="hover:text-amber-500 p-1 transition-colors" title={language === 'zh' ? '一键清理图像' : 'Clear all images'}>
        <Eraser className="w-4 h-4" />
      </button>
      {(row.status === 'completed' || row.status === 'failed') && (
        <button onClick={(e) => onRetry(e)} className="hover:text-blue-500 p-1 transition-colors" title={language === 'zh' ? '重试生成' : 'Retry processing'}>
          <RefreshCw className="w-4 h-4" />
        </button>
      )}
      <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="hover:text-red-500 p-1 transition-colors" title={language === 'zh' ? '删除行' : 'Delete row'}>
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  </div>
  );
};

const SelectDropdown = ({ 
  value, 
  options, 
  onChange,
  disabled
}: { 
  value: string; 
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) => (
  <div onClick={(e) => e.stopPropagation()} className={`relative inline-block ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
    <select 
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="appearance-none flex items-center gap-1.5 px-2 py-1 h-[26px] pr-6 border border-stone-300 dark:border-stone-700/80 rounded bg-white dark:bg-[#1A1A1A] hover:bg-stone-50 dark:hover:bg-[#2A2A2A] text-stone-700 dark:text-stone-300 transition shrink-0 text-[11px] outline-none cursor-pointer"
    >
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
    <ChevronDown className="w-3 h-3 text-stone-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
  </div>
);
