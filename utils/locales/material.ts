
import { Language } from '../../types';

export const material: Record<Language, any> = {
  en: {
    material: {
      title: "Material Lab",
      intro: "Transfer fabric textures and patterns onto existing garments realistically.",
      baseLabel: "Base Image (Model/Garment)",
      materialLabel: "Material Reference (Fabric/Pattern)",
      uploadBase: "Upload Base",
      uploadMaterial: "Upload Material",
      scaleLabel: "Pattern Scale",
      scales: {
        'small': "Small / Dense",
        'medium': "Medium / Standard",
        'large': "Large / Bold"
      },
      btnGenerate: "Generate Texture",
      resultTitle: "Result",
      resultPlaceholder: "Generated material transfer will appear here."
    },
    materialGuide: {
      title: "Material Fission",
      subtitle: "Virtual Fabric Swapping",
      introductionTitle: "Feature Introduction",
      introduction: "Instantly apply new fabric textures or patterns to an existing garment image. The AI intelligently maps the texture to follow the garment's folds, lighting, and structure.",
      benefitsTitle: "Problems Solved",
      benefits: [
        "Visualize hundreds of fabric options without sewing a single sample.",
        "Save costs on sample production and photoshoot for color variations.",
        "Quickly test patterns and prints on 3D forms."
      ],
      stepsTitle: "How to Use",
      steps: [
        "1. Upload Base: Upload an image of a model wearing a plain garment (white or light solid colors work best).",
        "2. Upload Material: Upload a close-up image of your fabric swatch, pattern, or texture.",
        "3. Configure: Adjust the 'Pattern Scale' to control how dense the pattern looks.",
        "4. Click 'Generate Texture'."
      ]
    }
  },
  zh: {
    material: {
      title: "材质裂变",
      intro: "将面料纹理和图案逼真地迁移到现有服装上，保留原有光影褶皱。",
      baseLabel: "底图 (模特/成衣)",
      materialLabel: "材质参考 (面料/色卡)",
      uploadBase: "上传底图",
      uploadMaterial: "上传面料",
      scaleLabel: "纹理缩放比例",
      scales: {
        'small': "小 / 密集",
        'medium': "中 / 标准",
        'large': "大 / 醒目"
      },
      btnGenerate: "生成材质",
      resultTitle: "生成结果",
      resultPlaceholder: "材质融合后的效果图将显示在这里。"
    },
    materialGuide: {
      title: "材质裂变 (Material Lab)",
      subtitle: "虚拟面料置换",
      introductionTitle: "功能介绍",
      introduction: "无需重新拍摄，即可将新的面料纹理或印花图案“贴”在现有的服装图片上。AI 会智能识别衣物区域，并根据褶皱和光影进行真实的纹理映射。",
      benefitsTitle: "解决什么问题",
      benefits: [
        "无需生产样衣，即可预览成百上千种面料的成衣效果。",
        "大幅降低色卡开发的打样和拍摄成本。",
        "快速验证印花图案在成衣上的视觉表现。"
      ],
      stepsTitle: "如何使用",
      steps: [
        "1. 上传底图：上传一张模特穿着纯色（推荐白色或浅色）样衣的照片。",
        "2. 上传材质：上传面料色卡、纹理或图案的高清扫描图。",
        "3. 配置参数：调整“纹理缩放比例”以控制图案在衣服上的疏密程度。",
        "4. 点击“生成材质”。"
      ]
    }
  }
};
