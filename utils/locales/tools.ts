
import { Language } from '../../types';

export const tools: Record<Language, any> = {
  en: {
    editor: {
      titleDraw: "Draw / Edit Image",
      titleMask: "Create Mask",
      cancel: "Cancel",
      save: "Save Changes",
      size: "Size",
      color: "Color",
      undo: "Undo",
      reset: "Reset",
      fitToScreen: "Fit to Screen",
      helpTitle: "Editor Guide",
      helpDraw: "Left-click to draw or erase.",
      helpPan: "Middle-click & drag to pan.",
      helpZoom: "Scroll wheel to zoom.",
    },
    editDraw: "Draw",
    editMask: "Mask",
    maskActive: "Mask Active",
    clearMask: "Clear Mask",

    cropper: {
      title: "Crop Image",
      zoom: "Zoom",
      rotate: "Rotate",
      aspectRatio: "Aspect Ratio",
      ratios: {
        free: "Free",
        original: "Original",
        square: "Square (1:1)",
        portrait: "Portrait (3:4)",
        landscape: "Landscape (4:3)",
        wide: "Wide (16:9)",
        tall: "Tall (9:16)"
      },
      cancel: "Cancel",
      apply: "Apply Crop"
    },
  },
  zh: {
    editor: {
      titleDraw: "画板编辑",
      titleMask: "遮罩编辑",
      cancel: "取消",
      save: "保存更改",
      size: "大小",
      color: "颜色",
      undo: "撤销",
      reset: "重置",
      fitToScreen: "适应屏幕",
      helpTitle: "编辑器指南",
      helpDraw: "左键点击以绘制或擦除。",
      helpPan: "按住中键拖动以平移。",
      helpZoom: "滚动滚轮以缩放。",
    },
    editDraw: "画板编辑",
    editMask: "遮罩编辑",
    maskActive: "已启用遮罩",
    clearMask: "清除遮罩",

    cropper: {
      title: "裁剪图片",
      zoom: "缩放",
      rotate: "旋转",
      aspectRatio: "裁剪比例",
      ratios: {
        free: "自由裁剪",
        original: "原始比例",
        square: "方形 (1:1)",
        portrait: "竖屏 (3:4)",
        landscape: "横屏 (4:3)",
        wide: "宽屏 (16:9)",
        tall: "全屏 (9:16)"
      },
      cancel: "取消",
      apply: "确认裁剪"
    },
  }
};
