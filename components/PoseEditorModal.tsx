
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Language } from '../types';
import { SKELETON_JOINTS, SKELETON_BONES, POSE_PRESETS, HIERARCHY_TREE, Joint } from '../utils/skeletonUtils';
import { translations } from '../utils/translations';

interface PoseEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (base64Image: string) => void;
  language: Language;
}

export const PoseEditorModal: React.FC<PoseEditorModalProps> = ({ isOpen, onClose, onConfirm, language }) => {
  const t = translations[language];
  
  // State for joint positions (0-1 normalized coordinates)
  const [joints, setJoints] = useState<{x: number, y: number}[]>(POSE_PRESETS[0].joints);
  
  // Interaction State
  const [activeJoint, setActiveJoint] = useState<number | null>(null);
  const [isLinkageEnabled, setIsLinkageEnabled] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize with standing pose if empty
  useEffect(() => {
      if (isOpen) {
          // Reset to default if needed, or keep last state
          // setJoints(POSE_PRESETS[0].joints);
      }
  }, [isOpen]);

  // Handle Dragging
  const handlePointerDown = (index: number, e: React.PointerEvent) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      setActiveJoint(index);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
      if (activeJoint !== null && svgRef.current) {
          const rect = svgRef.current.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width;
          const y = (e.clientY - rect.top) / rect.height;
          
          // Clamp to 0-1
          const clampedX = Math.max(0, Math.min(1, x));
          const clampedY = Math.max(0, Math.min(1, y));

          setJoints(prev => {
              const newJoints = [...prev];
              const prevJoint = prev[activeJoint];
              
              // Calculate Delta
              const dx = clampedX - prevJoint.x;
              const dy = clampedY - prevJoint.y;

              // Apply to active joint
              newJoints[activeJoint] = { x: clampedX, y: clampedY };

              // Recursive update for children if Linkage is enabled
              if (isLinkageEnabled) {
                  const updateChildren = (parentId: number, deltaX: number, deltaY: number) => {
                      const children = HIERARCHY_TREE[parentId];
                      if (children) {
                          children.forEach(childId => {
                              // Only update if child exists
                              if (newJoints[childId]) {
                                  const child = newJoints[childId];
                                  newJoints[childId] = { 
                                      x: child.x + deltaX, 
                                      y: child.y + deltaY 
                                  };
                                  // Recursively update grandchildren
                                  updateChildren(childId, deltaX, deltaY);
                              }
                          });
                      }
                  };
                  updateChildren(activeJoint, dx, dy);
              }

              return newJoints;
          });
      }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
      if (activeJoint !== null) {
          e.currentTarget.releasePointerCapture(e.pointerId);
          setActiveJoint(null);
      }
  };

  // Flip Horizontal
  const handleFlip = () => {
      setJoints(prev => prev.map(j => ({ x: 1 - j.x, y: j.y })));
  };

  // Reset to Default
  const handleReset = () => {
      setJoints(POSE_PRESETS[0].joints);
  };

  // Export Logic: Draw SVG state to a hidden Canvas to get PNG
  const handleExport = () => {
      const canvas = document.createElement('canvas');
      // Set high resolution for the output map
      const width = 512;
      const height = 768; // 3:4 aspect ratio approx
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Fill Background (Black for ControlNet)
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // 2. Draw Bones
      SKELETON_BONES.forEach(bone => {
          const start = joints[bone.from];
          const end = joints[bone.to];
          
          if (start && end) {
              ctx.beginPath();
              ctx.moveTo(start.x * width, start.y * height);
              ctx.lineTo(end.x * width, end.y * height);
              ctx.strokeStyle = bone.color;
              ctx.lineWidth = 4; // Thickness
              ctx.stroke();
          }
      });

      // 3. Draw Joints
      SKELETON_JOINTS.forEach(joint => {
          const pos = joints[joint.id];
          if (pos) {
              ctx.beginPath();
              ctx.arc(pos.x * width, pos.y * height, joint.radius, 0, 2 * Math.PI);
              ctx.fillStyle = joint.color;
              ctx.fill();
          }
      });

      // 4. Export
      const base64 = canvas.toDataURL('image/png');
      onConfirm(base64);
      onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-stone-950/90 backdrop-blur-md animate-fade-in p-4">
        <div className="w-full max-w-5xl h-[85vh] bg-white dark:bg-stone-900 rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col md:flex-row">
            
            {/* Sidebar: Controls */}
            <div className="w-full md:w-64 bg-stone-50 dark:bg-stone-950/50 border-r border-stone-200 dark:border-stone-800 flex flex-col shrink-0 order-2 md:order-1 h-1/4 md:h-full">
                <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
                    <h3 className="font-bold text-stone-900 dark:text-white">{t.createPose || "Create Pose"}</h3>
                    <button onClick={onClose} className="md:hidden text-stone-500">✕</button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-6">
                    {/* Tools */}
                    <div className="space-y-3">
                        <p className="text-xs text-stone-500 dark:text-stone-400 font-bold uppercase tracking-wider">
                            {language === 'zh' ? '工具' : 'Tools'}
                        </p>
                        <div className="flex gap-2">
                            <button 
                                onClick={() => setIsLinkageEnabled(!isLinkageEnabled)}
                                className={`flex-1 py-2 px-1 text-xs font-bold rounded-lg border transition-all flex flex-col items-center gap-1
                                    ${isLinkageEnabled 
                                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800' 
                                        : 'bg-white dark:bg-stone-800 text-stone-500 dark:text-stone-400 border-stone-200 dark:border-stone-700'
                                    }`}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0 1 1 0 00-1.414 1.414 4 4 0 005.656 0l3-3a4 4 0 00-5.656-5.656l-1.5 1.5a1 1 0 101.414 1.414l1.5-1.5zm-5 5a2 2 0 012.828 0 1 1 0 101.414-1.414 4 4 0 00-5.656 0l-3 3a4 4 0 105.656 5.656l1.5-1.5a1 1 0 10-1.414-1.414l-1.5 1.5a2 2 0 11-2.828-2.828l3-3z" clipRule="evenodd" /></svg>
                                {t.linkage || "Linkage"}
                            </button>
                            <button 
                                onClick={handleFlip}
                                className="flex-1 py-2 px-1 text-xs font-bold rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-700 transition-all flex flex-col items-center gap-1"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M15.312 11.424a5.5 5.5 0 01-9.201 2.466l-.312-.311h2.433a.75.75 0 000-1.5H3.989a.75.75 0 00-.75.75v4.242a.75.75 0 001.5 0v-2.43l.31.31a7 7 0 0011.712-3.138.75.75 0 00-1.449-.39zm1.23-3.723a.75.75 0 00.219-.53V2.929a.75.75 0 00-1.5 0V5.36l-.31-.31A7 7 0 003.239 8.188a.75.75 0 101.448.389A5.5 5.5 0 0113.89 6.11l.311.31h-2.432a.75.75 0 000 1.5h4.243a.75.75 0 00.53-.219z" clipRule="evenodd" /></svg>
                                {t.flip || "Flip"}
                            </button>
                            <button 
                                onClick={handleReset}
                                className="flex-1 py-2 px-1 text-xs font-bold rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-500 dark:text-stone-400 hover:text-red-500 hover:bg-stone-100 dark:hover:bg-stone-700 transition-all flex flex-col items-center gap-1"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4"><path fillRule="evenodd" d="M15.312 11.424a5.5 5.5 0 01-9.201 2.466l-.312-.311h2.433a.75.75 0 000-1.5H3.989a.75.75 0 00-.75.75v4.242a.75.75 0 001.5 0v-2.43l.31.31a7 7 0 0011.712-3.138.75.75 0 00-1.449-.39zm1.23-3.723a.75.75 0 00.219-.53V2.929a.75.75 0 00-1.5 0V5.36l-.31-.31A7 7 0 003.239 8.188a.75.75 0 101.448.389A5.5 5.5 0 0113.89 6.11l.311.31h-2.432a.75.75 0 000 1.5h4.243a.75.75 0 00.53-.219z" clipRule="evenodd" /></svg>
                                {t.reset || "Reset"}
                            </button>
                        </div>
                    </div>

                    {/* Presets */}
                    <div>
                        <p className="text-xs text-stone-500 dark:text-stone-400 font-bold uppercase tracking-wider mb-3">
                            {t.presets || "Presets"}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                            {POSE_PRESETS.map((preset, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setJoints([...preset.joints])}
                                    className="px-3 py-2 text-xs font-medium bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg hover:border-indigo-500 dark:hover:border-indigo-500 transition-colors text-stone-700 dark:text-stone-300 truncate"
                                >
                                    {language === 'zh' ? preset.nameZh : preset.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
                        <p className="text-[10px] text-blue-600 dark:text-blue-300 leading-relaxed">
                            {language === 'zh' 
                                ? "提示：开启“骨骼联动”后，拖动肩膀等关节点会带动四肢移动。关闭联动可进行精细微调。" 
                                : "Tip: Enable 'Linkage' to move limbs together. Disable it for fine-tuning individual joints."}
                        </p>
                    </div>
                </div>

                <div className="p-4 border-t border-stone-200 dark:border-stone-800 flex gap-2">
                    <button 
                        onClick={onClose}
                        className="flex-1 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 text-xs font-bold hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                        {t.cancel || "Cancel"}
                    </button>
                    <button 
                        onClick={handleExport}
                        className="flex-[2] py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition-colors"
                    >
                        {t.usePose || "Use Pose"}
                    </button>
                </div>
            </div>

            {/* Main Canvas Area */}
            <div className="flex-1 bg-stone-100 dark:bg-black relative flex items-center justify-center p-4 md:p-8 order-1 md:order-2 h-3/4 md:h-full overflow-hidden" ref={containerRef}>
                {/* Close Button Desktop */}
                <button 
                    onClick={onClose} 
                    className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 rounded-full text-white hidden md:flex transition-colors z-20"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>

                {/* Editor Container - Fixed Aspect Ratio 3:4 roughly to match typical outputs */}
                <div 
                    className="relative w-full max-w-md aspect-[3/4] bg-black shadow-2xl rounded-lg overflow-hidden border border-stone-800"
                    style={{ 
                        touchAction: 'none' // Prevent scrolling while dragging
                    }}
                >
                    <svg 
                        ref={svgRef}
                        className="w-full h-full cursor-crosshair"
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerLeave={handlePointerUp}
                    >
                        {/* 1. Draw Bones */}
                        {SKELETON_BONES.map((bone, i) => {
                            const start = joints[bone.from];
                            const end = joints[bone.to];
                            if (!start || !end) return null;
                            return (
                                <line 
                                    key={`bone-${i}`}
                                    x1={`${start.x * 100}%`} 
                                    y1={`${start.y * 100}%`} 
                                    x2={`${end.x * 100}%`} 
                                    y2={`${end.y * 100}%`} 
                                    stroke={bone.color} 
                                    strokeWidth="4"
                                    strokeLinecap="round"
                                    style={{ pointerEvents: 'none' }} // Pass clicks to svg bg
                                />
                            );
                        })}

                        {/* 2. Draw Joints (Interactive) */}
                        {SKELETON_JOINTS.map((joint) => {
                            const pos = joints[joint.id];
                            if (!pos) return null;
                            return (
                                <g 
                                    key={`joint-${joint.id}`}
                                    onPointerDown={(e) => handlePointerDown(joint.id, e)}
                                    style={{ cursor: 'grab' }}
                                >
                                    {/* Invisible larger hit area for easier touch */}
                                    <circle cx={`${pos.x * 100}%`} cy={`${pos.y * 100}%`} r="15" fill="transparent" />
                                    {/* Visible joint */}
                                    <circle 
                                        cx={`${pos.x * 100}%`} 
                                        cy={`${pos.y * 100}%`} 
                                        r={activeJoint === joint.id ? 8 : 5} 
                                        fill={joint.color} 
                                        stroke="white" 
                                        strokeWidth="2" 
                                        className="transition-all duration-100"
                                    />
                                </g>
                            );
                        })}
                    </svg>
                    
                    {/* Grid Overlay (Optional visual aid) */}
                    <div className="absolute inset-0 pointer-events-none opacity-20">
                        <div className="w-full h-full grid grid-cols-2 grid-rows-2">
                            <div className="border-r border-b border-white/30"></div>
                            <div className="border-b border-white/30"></div>
                            <div className="border-r border-white/30"></div>
                            <div></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};
