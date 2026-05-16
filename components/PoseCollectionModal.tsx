
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Language } from '../types';
import { translations } from '../utils/translations';
import { initDB, getPoses, deletePose, savePoseCategory, getPoseCategories, deletePoseCategory, updatePoseCategory, savePose } from '../utils/db';
import { Spinner } from './Spinner';
import { useToast } from '../contexts/ToastContext';
import { compressImageFile } from '../utils/canvasUtils';

interface PoseCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (base64: string) => void;
  language: Language;
}

interface SavedPose {
    id: string;
    base64: string;
    timestamp: number;
    category?: string | null;
}

interface PoseCategory {
    id: string;
    name: string;
}

export const PoseCollectionModal: React.FC<PoseCollectionModalProps> = ({ isOpen, onClose, onSelect, language }) => {
  const t = translations[language];
  const { showToast } = useToast();
  const [poses, setPoses] = useState<SavedPose[]>([]);
  const [categories, setCategories] = useState<PoseCategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  
  // Grid Size State: Min width in pixels for grid items
  const [itemMinWidth, setItemMinWidth] = useState(160); 

  // Portal Menu State
  const [moveMenu, setMoveMenu] = useState<{ id: string, top: number, left: number } | null>(null);
  
  // Close menu on scroll
  useEffect(() => {
      const handleScroll = () => { if (moveMenu) setMoveMenu(null); };
      window.addEventListener('scroll', handleScroll, true);
      // Also close on click outside (handled by backdrop usually, but good to be safe)
      const handleClickOutside = (e: MouseEvent) => {
          // If clicking strictly outside any menu, close it. 
          // (Implementation simplified: click on backdrop closes modal, click elsewhere handles itself)
          // We'll rely on the menu's backdrop or document listener if needed, 
          // but for now, scroll close + internal selection close is good.
      }; 
      window.addEventListener('mousedown', handleClickOutside);
      return () => {
          window.removeEventListener('scroll', handleScroll, true);
          window.removeEventListener('mousedown', handleClickOutside);
      };
  }, [moveMenu]);

  useEffect(() => {
      if (isOpen) {
          loadData();
      }
  }, [isOpen]);

  const loadData = async () => {
      setIsLoading(true);
      try {
          await initDB();
          const [loadedPoses, loadedCats] = await Promise.all([
              getPoses(),
              getPoseCategories()
          ]);
          setPoses(loadedPoses.sort((a, b) => b.timestamp - a.timestamp));
          setCategories(loadedCats);
      } catch (e) {
          console.error("Failed to load data", e);
      } finally {
          setIsLoading(false);
      }
  };

  const handleUploadPose = async (file: File) => {
      if (!file) return;
      try {
          // Compress slightly to save DB space
          const compressed = await compressImageFile(file, 2048, 0.9);
          
          const reader = new FileReader();
          reader.onloadend = async () => {
              const base64 = reader.result as string;
              const newPose = {
                  id: crypto.randomUUID(),
                  base64,
                  timestamp: Date.now(),
                  // If currently viewing a category, auto-assign to it (unless 'all' or 'uncategorized')
                  category: (activeCategory !== 'all' && activeCategory !== 'uncategorized') ? activeCategory : null
              };
              
              await savePose(newPose);
              setPoses(prev => [newPose, ...prev]);
              showToast(language === 'zh' ? "上传成功" : "Upload Success", "success");
          };
          reader.readAsDataURL(compressed);
      } catch (e) {
          console.error("Failed to upload pose", e);
          showToast(language === 'zh' ? "上传失败" : "Upload Failed", "error");
      }
  };

  const handleCreateCategory = async () => {
      if (!newCategoryName.trim()) return;
      const newCat = { id: crypto.randomUUID(), name: newCategoryName.trim() };
      try {
          await savePoseCategory(newCat);
          setCategories(prev => [...prev, newCat]);
          setNewCategoryName('');
          setIsCreatingCategory(false);
      } catch (e) {
          console.error("Failed to create category", e);
      }
  };

  const handleDeleteCategory = async (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      if (window.confirm(language === 'zh' ? "删除分类？分类下的图片将移至未分类。" : "Delete category? Items will move to Uncategorized.")) {
          try {
              await deletePoseCategory(id);
              setCategories(prev => prev.filter(c => c.id !== id));
              if (activeCategory === id) setActiveCategory('all');
          } catch (e) {
              console.error("Failed to delete category", e);
          }
      }
  };

  const handleDeletePose = async (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      if (window.confirm(t.confirmDeletePose || "Delete this pose?")) {
          try {
              await deletePose(id);
              setPoses(prev => prev.filter(p => p.id !== id));
          } catch (e) {
              console.error("Failed to delete pose", e);
          }
      }
  };

  const handleMoveMenuClick = (e: React.MouseEvent, poseId: string) => {
      e.stopPropagation();
      if (moveMenu && moveMenu.id === poseId) {
          setMoveMenu(null);
      } else {
          const rect = e.currentTarget.getBoundingClientRect();
          // Position menu: Align right edge of menu to right edge of button, approx 160px width
          // If close to bottom of screen, show above.
          const isBottom = rect.bottom > window.innerHeight - 200;
          
          setMoveMenu({
              id: poseId,
              top: isBottom ? rect.top - 5 : rect.bottom + 5,
              left: rect.right - 140, // Offset to align visually
          });
      }
  };

  const handleMovePose = async (poseId: string, categoryId: string | null) => {
      try {
          await updatePoseCategory(poseId, categoryId);
          setPoses(prev => prev.map(p => p.id === poseId ? { ...p, category: categoryId } : p));
          setMoveMenu(null);
      } catch (e) {
          console.error("Failed to move pose", e);
      }
  };

  const filteredPoses = useMemo(() => {
      if (activeCategory === 'all') return poses;
      if (activeCategory === 'uncategorized') return poses.filter(p => !p.category);
      return poses.filter(p => p.category === activeCategory);
  }, [poses, activeCategory]);

  if (!isOpen) return null;

  return createPortal(
    <>
    <div 
      className="fixed inset-0 z-[150] flex items-center justify-center bg-stone-950/80 backdrop-blur-md p-4 animate-fade-in"
      onClick={onClose}
    >
      <div 
          className="w-full max-w-5xl h-[90vh] md:h-[85vh] bg-white dark:bg-stone-900 rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col md:flex-row"
          onClick={e => { e.stopPropagation(); setMoveMenu(null); }}
      >
          {/* LEFT: Category Sidebar */}
          <div className="w-full md:w-64 h-[35%] md:h-full bg-stone-50 dark:bg-stone-950/50 border-b md:border-b-0 md:border-r border-stone-200 dark:border-stone-800 flex flex-col shrink-0">
              <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg text-indigo-600 dark:text-indigo-400">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M1.5 6a2.25 2.25 0 012.25-2.25h16.5A2.25 2.25 0 0122.5 6v12a2.25 2.25 0 01-2.25 2.25H3.75A2.25 2.25 0 011.5 18V6zM3 16.06V18c0 .414.336.75.75.75h16.5A.75.75 0 0021 18v-1.94l-2.69-2.689a1.5 1.5 0 00-2.12 0l-.88.879.97.97a.75.75 0 11-1.06 1.06l-5.16-5.159a1.5 1.5 0 00-2.12 0L3 16.061zm10.125-7.81a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0z" clipRule="evenodd" /></svg>
                    </div>
                    <h2 className="font-bold text-stone-900 dark:text-white text-sm">{t.myPoseCollection || "Pose Library"}</h2>
                  </div>
                  <button onClick={onClose} className="md:hidden p-1.5 bg-stone-200 dark:bg-stone-800 rounded-full text-stone-500">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
              </div>
              
              <div className="px-3 pt-3 shrink-0">
                  <label className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors shadow-sm">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5"><path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" /></svg>
                      {language === 'zh' ? '上传姿势图' : 'Upload Pose'}
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => e.target.files?.[0] && handleUploadPose(e.target.files[0])} />
                  </label>
              </div>

              <div className="flex-grow overflow-y-auto p-2 space-y-1 custom-scrollbar mt-2">
                  <button
                      onClick={() => setActiveCategory('all')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors flex justify-between items-center ${activeCategory === 'all' ? 'bg-stone-200 dark:bg-stone-800 text-stone-900 dark:text-white' : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
                  >
                      {language === 'zh' ? '全部姿势' : 'All Poses'}
                      <span className="text-[10px] opacity-60 bg-white/50 dark:bg-black/20 px-1.5 rounded">{poses.length}</span>
                  </button>
                  <button
                      onClick={() => setActiveCategory('uncategorized')}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors flex justify-between items-center ${activeCategory === 'uncategorized' ? 'bg-stone-200 dark:bg-stone-800 text-stone-900 dark:text-white' : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
                  >
                      {language === 'zh' ? '未分类' : 'Uncategorized'}
                      <span className="text-[10px] opacity-60 bg-white/50 dark:bg-black/20 px-1.5 rounded">{poses.filter(p => !p.category).length}</span>
                  </button>
                  
                  <div className="h-px bg-stone-200 dark:bg-stone-800 my-2 mx-2"></div>
                  
                  {categories.map(cat => (
                      <div key={cat.id} className="group relative">
                          <button
                              onClick={() => setActiveCategory(cat.id)}
                              className={`w-full text-left pl-3 pr-9 py-2 rounded-lg text-sm font-medium transition-colors flex justify-between items-center ${activeCategory === cat.id ? 'bg-stone-200 dark:bg-stone-800 text-stone-900 dark:text-white' : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
                          >
                              <span className="truncate">{cat.name}</span>
                              <span className="text-[10px] opacity-60 bg-white/50 dark:bg-black/20 px-1.5 rounded shrink-0">{poses.filter(p => p.category === cat.id).length}</span>
                          </button>
                          <button 
                              onClick={(e) => handleDeleteCategory(e, cat.id)}
                              className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-red-500 hover:bg-stone-100 dark:hover:bg-stone-700 rounded-full opacity-0 group-hover:opacity-100 transition-all"
                              title="Delete Category"
                          >
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5"><path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4z" clipRule="evenodd" /></svg>
                          </button>
                      </div>
                  ))}
              </div>

              <div className="p-3 border-t border-stone-200 dark:border-stone-800 shrink-0">
                  {isCreatingCategory ? (
                      <div className="flex flex-col gap-2 animate-fade-in">
                          <input 
                              type="text" 
                              value={newCategoryName} 
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              placeholder={language === 'zh' ? "分类名称" : "Category Name"}
                              className="w-full px-2 py-1.5 text-sm bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded focus:outline-none focus:border-indigo-500"
                              autoFocus
                              onKeyDown={(e) => e.key === 'Enter' && handleCreateCategory()}
                          />
                          <div className="flex gap-2">
                              <button onClick={handleCreateCategory} className="flex-1 bg-indigo-600 text-white text-xs py-1.5 rounded hover:bg-indigo-700">OK</button>
                              <button onClick={() => setIsCreatingCategory(false)} className="flex-1 bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-300 text-xs py-1.5 rounded hover:bg-stone-300">Cancel</button>
                          </div>
                      </div>
                  ) : (
                      <button 
                          onClick={() => setIsCreatingCategory(true)}
                          className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-stone-500 dark:text-stone-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors border border-dashed border-stone-300 dark:border-stone-700"
                      >
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3"><path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" /></svg>
                          {language === 'zh' ? '新建分类' : 'New Category'}
                      </button>
                  )}
              </div>
          </div>

          {/* RIGHT: Main Content */}
          <div className="flex-1 flex flex-col h-full bg-white dark:bg-stone-900 relative min-h-0">
              <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-4">
                      <h3 className="font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2">
                          {activeCategory === 'all' ? (language === 'zh' ? '全部姿势' : 'All Poses') 
                           : activeCategory === 'uncategorized' ? (language === 'zh' ? '未分类' : 'Uncategorized')
                           : categories.find(c => c.id === activeCategory)?.name || 'Category'}
                           <span className="text-xs font-normal text-stone-400 bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded-full">{filteredPoses.length}</span>
                      </h3>
                      
                      {/* Zoom Slider */}
                      <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-stone-100 dark:bg-stone-800 rounded-full border border-stone-200 dark:border-stone-700">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3 text-stone-400"><path fillRule="evenodd" d="M10.75 6.75a.75.75 0 00-1.5 0v2.5h-2.5a.75.75 0 000 1.5h2.5v2.5a.75.75 0 001.5 0v-2.5h2.5a.75.75 0 000-1.5h-2.5v-2.5z" clipRule="evenodd" /><path d="M4.11 2.917A15.79 15.79 0 002.917 4.11l2.278 2.277a.75.75 0 01-1.06 1.06L1.859 5.17a.75.75 0 010-1.06l2.25-2.25a.75.75 0 011.06 0L4.11 2.917zM15.89 2.917a15.79 15.79 0 011.192 1.192l-2.278 2.277a.75.75 0 001.06 1.06l2.276-2.276a.75.75 0 000-1.06l-2.25-2.25a.75.75 0 00-1.06 0l1.06 1.058zM4.11 17.083a15.79 15.79 0 01-1.192-1.192l2.278-2.277a.75.75 0 00-1.06-1.06L1.859 14.83a.75.75 0 000 1.06l2.25 2.25a.75.75 0 001.06 0l-1.06-1.058zM15.89 17.083a15.79 15.79 0 001.192-1.192l-2.278-2.277a.75.75 0 011.06-1.06l2.276 2.276a.75.75 0 010 1.06l-2.25 2.25a.75.75 0 01-1.06 0l1.06-1.058z" /></svg>
                          <input 
                              type="range" 
                              min="100" 
                              max="400" 
                              value={itemMinWidth} 
                              onChange={(e) => setItemMinWidth(Number(e.target.value))}
                              className="w-24 h-1.5 bg-stone-300 dark:bg-stone-600 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                          />
                      </div>
                  </div>

                  <button onClick={onClose} className="p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full text-stone-400 transition-colors hidden md:block">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
              </div>

              <div 
                className="flex-grow overflow-y-auto p-6 bg-stone-50 dark:bg-stone-950/30 custom-scrollbar relative"
              >
                  {isLoading ? (
                      <div className="h-full flex items-center justify-center">
                          <Spinner />
                      </div>
                  ) : filteredPoses.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-stone-400 gap-3">
                          <div className="w-20 h-20 bg-stone-100 dark:bg-stone-800 rounded-full flex items-center justify-center">
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-10 h-10"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
                          </div>
                          <p className="text-sm font-medium">{t.noPosesSaved || "No saved poses yet."}</p>
                      </div>
                  ) : (
                      <div 
                          className="grid gap-4 pb-20"
                          style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${itemMinWidth}px, 1fr))` }}
                      >
                          {filteredPoses.map((pose) => (
                              <div 
                                  key={pose.id}
                                  className="group relative aspect-[3/4] bg-white dark:bg-stone-800 rounded-xl overflow-visible cursor-pointer border-2 border-transparent hover:border-indigo-500 transition-all shadow-sm hover:shadow-md"
                              >
                                  <div className="absolute inset-0 rounded-xl overflow-hidden" onClick={() => { onSelect(pose.base64); onClose(); }}>
                                      <img src={pose.base64} alt="Saved Pose" className="w-full h-full object-cover" />
                                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                                  </div>
                                  
                                  {/* Delete Button */}
                                  <button
                                      onClick={(e) => handleDeletePose(e, pose.id)}
                                      className="absolute top-2 right-2 p-1.5 bg-white/90 dark:bg-black/60 text-stone-500 dark:text-stone-300 hover:text-red-500 hover:bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm z-10"
                                      title="Delete"
                                  >
                                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5"><path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4z" clipRule="evenodd" /></svg>
                                  </button>

                                  {/* Move Button / Menu */}
                                  <div className="absolute bottom-2 right-2 z-20">
                                      <button
                                          onClick={(e) => handleMoveMenuClick(e, pose.id)}
                                          className={`p-1.5 bg-white/90 dark:bg-black/60 text-stone-500 dark:text-stone-300 hover:text-indigo-600 hover:bg-white rounded-full shadow-sm transition-all ${moveMenu?.id === pose.id ? 'opacity-100 bg-white text-indigo-600' : 'opacity-0 group-hover:opacity-100'}`}
                                          title="Move to Category"
                                      >
                                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5"><path d="M2 4.75A2.75 2.75 0 014.75 2h3a2.75 2.75 0 012.75 2.75v.5h4.75a2.75 2.75 0 012.75 2.75v7.25a2.75 2.75 0 01-2.75 2.75h-10.5A2.75 2.75 0 012 15.25v-10.5zM4.75 3.5c-.69 0-1.25.56-1.25 1.25v.5h7.25c.69 0 1.25.56 1.25 1.25v7.25h4.75c.69 0 1.25-.56 1.25-1.25v-7.25c0-.69-.56-1.25-1.25-1.25h-12z" /></svg>
                                      </button>
                                  </div>
                              </div>
                          ))}
                      </div>
                  )}
              </div>
          </div>
      </div>
    </div>

    {/* Portal for Move Menu - Renders as a sibling in document.body to avoid nesting issues */}
    {moveMenu && (
        <div 
            className="fixed z-[9999]" 
            style={{ 
                top: moveMenu.top, 
                left: moveMenu.left,
            }}
            onClick={(e) => e.stopPropagation()} 
        >
            <div className="w-40 bg-white dark:bg-stone-800 rounded-lg shadow-xl border border-stone-200 dark:border-stone-700 py-1 animate-fade-in-up">
                <div className="px-3 py-1.5 text-[10px] font-bold text-stone-400 uppercase tracking-wider bg-stone-50 dark:bg-stone-900/50">
                    {language === 'zh' ? '移动到...' : 'Move to...'}
                </div>
                <div className="max-h-60 overflow-y-auto custom-scrollbar">
                    <button
                        onClick={() => handleMovePose(moveMenu.id, null)}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-stone-700 dark:text-stone-300 font-medium border-b border-stone-100 dark:border-stone-700/50"
                    >
                        {language === 'zh' ? '未分类' : 'Uncategorized'}
                    </button>
                    {categories.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => handleMovePose(moveMenu.id, cat.id)}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-stone-700 dark:text-stone-300 truncate"
                        >
                            {cat.name}
                        </button>
                    ))}
                    {categories.length === 0 && (
                        <div className="px-3 py-2 text-[10px] text-stone-400 italic text-center">
                            {language === 'zh' ? '无分类' : 'No Categories'}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )}
    </>,
    document.body
  );
};
