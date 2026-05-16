
import { Language, TryOnCategory, TryOnLightingType } from '../../types';

export const tryOn: Record<Language, any> = {
  en: {
    tryOnDisclaimer: "AI generated visualization. Fit and texture are simulated.",
    tryOnLightingLabel: "Re-Lighting",
    categoryLabel: "Select Change Mode",
    
    multiRefToggle: "Multi-Ref Input",
    multiViewToggle: "3D Structure",
    
    // Structured Slots (3D Mode)
    slotFront: "Front",
    slotBack: "Back",
    slotDetail: "Garment Detail",
    slotTexture: "Texture",
    
    // Generic Slots (Multi-Ref Mode)
    slotRef1: "Reference 1",
    slotRef2: "Reference 2",
    slotRef3: "Reference 3",
    slotRef4: "Reference 4",

    slotSide: "Side", // Deprecated
    slotMain: "Main",
    
    outputViewsLabel: "Output Views (Max 4)",
    viewFront: "Front",
    viewSide: "Side",
    viewBack: "Back",
    viewDetail: "Detail",
    viewThreeQuarter: "3/4 View",
    viewBackSide: "Back 3/4",
    viewTurning: "Turning",
    viewPortrait: "Portrait",
    viewUpperBody: "Upper Body",
    viewLowerBody: "Lower Body",
    viewWalking: "Walking",
    
    categories: {
      'auto': "AI Auto Change",
      'tops': "Change Top",
      'bottoms': "Change Bottom",
      'one-piece': "Change Dress",
      'outerwear': "Change Outerwear",
      'shoes': "Change Shoes",
      'underwear': "Change Lingerie",
      'underwear2': "Change Lingerie 2",
      'stockings': "Change Stockings",
      'briefs': "Change Briefs",
      'socks': "Change Socks",
      'hat': "Change Hat",
      'beachwear': "Change Beachwear",
      'bag': "Change Bag",
      'full-body': "Full Outfit",
      'accessories': "Accessories",
      'layering': "Layering",
      'knitwear': "Change Knitwear"
    } as Record<TryOnCategory, string>,

    tryOnLighting: {
      'ApparelHighlight': "Apparel Highlight",
      'Natural': "Natural Light",
      'Studio': "Studio Light",
      'Soft': "Soft Light",
      'Warm': "Warm Light",
      'Cool': "Cool Light",
      'Sunset': "Sunset",
      'GoldenHour': "Golden Hour",
      'Rembrandt': "Rembrandt",
      'Cinematic': "Cinematic",
      'Cyberpunk': "Cyberpunk",
      'Neon': "Neon Light",
      'Dramatic': "Dramatic",
      'Backlight': "Backlight",
      'RimLight': "Rim Light",
      'Stage': "Stage Light",
      'Hard': "Hard Light",
      'Moody': "Moody Dark",
      'Fashion': "High Fashion",
      'Butterfly': "Butterfly",
      'Split': "Split Light"
    } as Record<TryOnLightingType, string>,

    tryOnGuide: {
        title: "AI Virtual Try-On",
        subtitle: "Instant Fit Visualization",
        introductionTitle: "Feature Introduction",
        introduction: "Upload a photo of a model (or yourself) and a clothing item. The AI will realistically dress the person in the new garment while preserving their pose and body shape.",
        benefitsTitle: "Problems Solved",
        benefits: [
            "Visualize outfits instantly without physical changing.",
            "Test different styles and combinations effortlessly.",
            "Save time and cost on professional photoshoots."
        ],
        stepsTitle: "How to Use",
        steps: [
            "1. Upload Model: Upload a clear photo of the person. You can use the 'Edit > Mask' tool to fix specific areas if needed.",
            "2. Upload Garment: Upload the clothing image. Enable '3D Structure' to add back or detail views for better accuracy.",
            "3. Select Category: Choose the correct item type (e.g., 'Change Top', 'Change Dress') to tell AI what to replace.",
            "4. Lighting (Optional): Select a lighting style (e.g., 'Studio', 'Natural') to blend the garment seamlessly into the photo.",
            "5. Click 'Visualize Fit' to generate."
        ]
    }
  },
  zh: {
    tryOnDisclaimer: "AI 生成预览，具体效果以实物为准。",
    tryOnLightingLabel: "重新打光（可选）",
    categoryLabel: "选择换装模式",
    
    multiRefToggle: "多图参考",
    multiViewToggle: "3D 结构参考",
    
    // Structured Slots (3D Mode)
    slotFront: "正面",
    slotBack: "背面",
    slotDetail: "服装细节",
    slotTexture: "材质细节",
    
    // Generic Slots (Multi-Ref Mode)
    slotRef1: "参考图 1",
    slotRef2: "参考图 2",
    slotRef3: "参考图 3",
    slotRef4: "参考图 4",

    slotSide: "侧面", // Deprecated
    slotMain: "主图",
    
    outputViewsLabel: "输出视角 (最多选4个)",
    viewFront: "正面",
    viewSide: "侧面",
    viewBack: "背面",
    viewDetail: "细节",
    viewThreeQuarter: "45°侧颜",
    viewBackSide: "后侧45°",
    viewTurning: "回眸转身",
    viewPortrait: "面部特写",
    viewUpperBody: "半身",
    viewLowerBody: "下身/鞋部",
    viewWalking: "动态行走",
    
    categories: {
      'auto': "AI自动换装",
      'tops': "更换上装",
      'bottoms': "更换下装",
      'one-piece': "更换连衣裙",
      'outerwear': "更换外套",
      'shoes': "更换鞋子",
      'underwear': "更换内衣",
      'underwear2': "更换内衣2",
      'stockings': "更换丝袜",
      'briefs': "更换内裤",
      'socks': "更换袜子",
      'hat': "更换帽子",
      'beachwear': "更换沙滩装",
      'bag': "更换包类",
      'full-body': "更换全身穿搭",
      'accessories': "更换配饰",
      'layering': "叠穿搭配",
      'knitwear': "更换针织类"
    } as Record<TryOnCategory, string>,

    tryOnLighting: {
      'ApparelHighlight': "服装打光",
      'Natural': "自然光",
      'Studio': "影棚柔光",
      'Soft': "柔光",
      'Warm': "暖光",
      'Cool': "冷光",
      'Sunset': "日落",
      'GoldenHour': "黄金时刻",
      'Rembrandt': "伦勃朗光",
      'Cinematic': "电影感",
      'Cyberpunk': "赛博朋克",
      'Neon': "霓虹灯",
      'Dramatic': "戏剧性",
      'Backlight': "逆光",
      'RimLight': "轮廓光",
      'Stage': "舞台光",
      'Hard': "硬光",
      'Moody': "情绪暗调",
      'Fashion': "时尚大片",
      'Butterfly': "蝴蝶光",
      'Split': "侧光/阴阳脸"
    } as Record<TryOnLightingType, string>,

    tryOnGuide: {
        title: "AI 虚拟试穿",
        subtitle: "即刻预览上身效果",
        introductionTitle: "功能介绍",
        introduction: "上传模特（或本人）照片和服装单品图，AI 将自动把衣服“穿”在模特身上，保留模特原本的姿势和体型特征，实现逼真的试穿效果。",
        benefitsTitle: "解决什么问题",
        benefits: [
            "无需频繁更衣，快速预览多种搭配效果。",
            "电商卖家可低成本生成模特展示图。",
            "消费者可在线体验云试穿，辅助购买决策。"
        ],
        stepsTitle: "如何使用",
        steps: [
            "1. 上传模特：上传模特/本人照片。如需精确控制，可点击图片下方的“遮罩编辑”手动涂抹替换区域。",
            "2. 上传服装：上传服装平铺或挂拍图。开启“3D 结构参考”可补充上传背面/细节图，提升复杂服装的生成准确度。",
            "3. 选择品类：务必选择正确的服装类型（如“更换上装”、“更换连衣裙”），这决定了AI的替换逻辑。",
            "4. 调整光影（可选）：选择“摄影棚光”或“自然光”等预设，使服装与环境光线完美融合。",
            "5. 点击“开始试穿”。"
        ]
    }
  }
};
