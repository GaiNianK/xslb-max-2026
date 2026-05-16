
import { Language } from '../../types';

export const imageEdit: Record<Language, any> = {
  en: {
    editLabel: "Base Image",
    uploadBase: "Upload Image",
    maskLabel: "Mask (Optional)",
    maskHint: "Draw a mask to restrict editing to specific areas.",
    refImagesLabel: "Reference Images (Optional)",
    promptLabel: "Editing Instructions",
    promptPlaceholder: "Describe the changes (e.g. 'Change background to snowy mountain', 'Add a red scarf')...",
    
    guide: {
        title: "AI Image Editing",
        subtitle: "Precise Control & Creativity",
        introductionTitle: "Feature Introduction",
        introduction: "Edit parts of an image using text prompts and optional reference images. You can mask specific areas to change only what you want, or edit the whole image.",
        benefitsTitle: "Problems Solved",
        benefits: [
            "Add or remove objects seamlessly.",
            "Change backgrounds or specific details without Photoshop.",
            "Use reference images to guide style or content changes."
        ],
        stepsTitle: "How to Use",
        steps: [
            "1. Upload Image: Upload the main image you want to edit.",
            "2. Mask (Optional): Click 'Mask' to paint over the area you want to change. If you skip this, the AI may edit the entire image.",
            "3. Reference (Optional): Upload images to guide the AI (e.g. specific texture or object).",
            "4. Prompt: Type instructions like 'Add a vintage filter', 'Change the cup to a blue mug'.",
            "5. Click 'Generate Edit'."
        ]
    }
  },
  zh: {
    editLabel: "主编辑图",
    uploadBase: "上传主图",
    maskLabel: "遮罩区域 (可选)",
    maskHint: "绘制遮罩以限制编辑区域，留空则编辑全图。",
    refImagesLabel: "参考素材 (可选)",
    promptLabel: "编辑指令",
    promptPlaceholder: "描述修改内容 (例如: '背景换成雪山', '手里加一束花')...",
    
    guide: {
        title: "AI 智能修图",
        subtitle: "精准控制与创意修改",
        introductionTitle: "功能介绍",
        introduction: "通过文字指令和参考图对图片进行局部或全局编辑。支持智能遮罩重绘，精准修改指定区域而不影响其他部分。",
        benefitsTitle: "解决什么问题",
        benefits: [
            "无痕增删画面中的物体。",
            "局部修改服装颜色、背景或细节。",
            "利用参考图进行风格迁移或素材融合。"
        ],
        stepsTitle: "如何使用",
        steps: [
            "1. 上传主图：上传需要编辑的原图。",
            "2. 绘制遮罩（可选）：点击“遮罩”按钮涂抹需要修改的区域。若不涂抹，AI 将尝试编辑整张图片。",
            "3. 参考素材（可选）：上传参考图（如特定的材质、物品），引导 AI 生成。",
            "4. 输入指令：描述修改需求，例如“给模特戴上墨镜”、“将背景改为森林”。",
            "5. 点击“开始修图”。"
        ]
    }
  }
};
