
import { Language } from '../../types';

export const product: Record<Language, any> = {
  en: {
    productTabs: {
        extraction: "Extraction",
        reshoot: "Reshoot",
        poster: "Poster",
        'text-to-image': "Text to Image"
    },
    extract: {
        promptLabel: "Extraction Instructions",
        promptPlaceholder: "e.g., Extract the red bag only. Remove the model's hand.",
        btnAction: "Extract Item"
    },
    reshoot: {
        angleLabel: "Camera Angle",
        compLabel: "Composition",
        bgLabel: "Studio Background",
        lightLabel: "Lighting Setup",
        customBgLabel: "Custom Background (Optional)",
        customBgPlaceholder: "e.g., on a mossy rock in a forest",
        focusLabel: "Focus Priority",
        btnAction: "Reshoot Product"
    },
    poster: {
        visionStage: "Analysis Stage",
        visionBtn: "Analyze Product",
        visionResult: "Analysis Result:",
        headlineLabel: "Main Headline",
        subHeadlineLabel: "Sub Headline",
        styleLabel: "Visual Style",
        colorLabel: "Color Theme",
        btnAction: "Generate Poster"
    },
    textToImage: {
        promptLabel: "Image Description",
        promptPlaceholder: "Describe the product image you want to generate in detail (e.g., A minimalist bottle of perfume on a marble table with sunlight).",
        aspectRatioLabel: "Aspect Ratio",
        btnOptimize: "Optimize Prompt",
        btnAction: "Generate Image"
    },
    productOptions: {
        angles: {
            'Front': "Front View",
            'TopDown': "Flat Lay (Top Down)",
            'ThreeQuarter': "3/4 Angle",
            'LowAngle': "Hero (Low Angle)",
            'Macro': "Macro Detail"
        },
        compositions: {
            'Centered': "Centered",
            'RuleOfThirds': "Rule of Thirds",
            'Minimal': "Minimalist",
            'Dynamic': "Dynamic Diagonal"
        },
        backgrounds: {
            'White': "Pure White Studio",
            'Grey': "Grey Gradient",
            'Beige': "Warm Beige Wall",
            'Marble': "Marble Surface",
            'Wood': "Wooden Table",
            'Nature': "Blurred Nature",
            'Urban': "Urban Concrete"
        },
        lighting: {
            'Soft': "Soft Diffused",
            'Hard': "Hard Shadows",
            'Warm': "Warm Golden",
            'Cool': "Cool/Cyber",
            'Cinematic': "Cinematic"
        },
        aspectRatios: {
            '1:1': 'Square (1:1)',
            '3:4': 'Portrait (3:4)',
            '4:3': 'Landscape (4:3)',
            '9:16': 'Mobile (9:16)',
            '16:9': 'Cinema (16:9)'
        }
    },
    productGuide: {
        title: "AI Product Studio",
        subtitle: "Commercial Photography Suite",
        introductionTitle: "Feature Introduction",
        introduction: "A complete suite for product photography. Extract items from complex backgrounds, re-shoot them in virtual studios, or design high-conversion marketing posters.",
        benefitsTitle: "Problems Solved",
        benefits: [
            "Professional background removal and isolation.",
            "Virtual product photography without physical props.",
            "Instant creation of marketing materials and posters.",
            "Generate high-quality product images from text descriptions."
        ],
        stepsTitle: "How to Use",
        steps: [
            "1. Upload Product: Upload your original product image (except for Text to Image mode).",
            "2. Select Mode:",
            "   - Extraction: Use text to isolate items (e.g., 'Extract shoes only').",
            "   - Reshoot: Place product in a new studio setting. Config Angle, Lighting, and Background.",
            "   - Poster: Click 'Analyze' first to let AI understand the product, then add Headlines and Style to generate a flyer.",
            "   - Text to Image: Describe the product scene you want to create from scratch.",
            "3. Click the corresponding Generate button."
        ]
    }
  },
  zh: {
    productTabs: {
        extraction: "商品提取",
        reshoot: "商品重拍",
        poster: "商品海报",
        'text-to-image': "文生图"
    },
    extract: {
        promptLabel: "提取需求描述",
        promptPlaceholder: "例如：只提取红色的包包，去掉模特的手。",
        btnAction: "开始提取"
    },
    reshoot: {
        angleLabel: "拍摄角度",
        compLabel: "构图方式",
        bgLabel: "摄影棚背景",
        lightLabel: "布光方案",
        customBgLabel: "自定义背景 (可选)",
        customBgPlaceholder: "例如：放在森林里的长满苔藓的石头上",
        focusLabel: "对焦重点",
        btnAction: "开始重拍"
    },
    poster: {
        visionStage: "视觉分析阶段",
        visionBtn: "分析商品",
        visionResult: "分析结果:",
        headlineLabel: "主标题",
        subHeadlineLabel: "副标题/Slogan",
        styleLabel: "视觉风格",
        colorLabel: "色调主题",
        btnAction: "生成海报"
    },
    textToImage: {
        promptLabel: "画面描述",
        promptPlaceholder: "详细描述您想生成的商品画面（例如：一瓶极简风格的香水，放在大理石桌面上，阳光洒下）。",
        aspectRatioLabel: "画幅比例",
        btnOptimize: "一键优化提示词",
        btnAction: "生成图片"
    },
    productOptions: {
        angles: {
            'Front': "正面平视",
            'TopDown': "俯拍 (Flat Lay)",
            'ThreeQuarter': "45度角",
            'LowAngle': "仰拍 (英雄视角)",
            'Macro': "微距特写"
        },
        compositions: {
            'Centered': "居中构图",
            'RuleOfThirds': "三分法",
            'Minimal': "极简留白",
            'Dynamic': "动态对角线"
        },
        backgrounds: {
            'White': "纯白摄影棚",
            'Grey': "高级灰渐变",
            'Beige': "暖米色墙面",
            'Marble': "大理石台面",
            'Wood': "实木桌面",
            'Nature': "自然虚化",
            'Urban': "城市水泥风"
        },
        lighting: {
            'Soft': "柔和漫射光",
            'Hard': "硬朗光影",
            'Warm': "暖色/夕阳",
            'Cool': "冷色/科技感",
            'Cinematic': "电影质感"
        },
        aspectRatios: {
            '1:1': '方形 (1:1)',
            '3:4': '竖屏 (3:4)',
            '4:3': '横屏 (4:3)',
            '9:16': '手机全屏 (9:16)',
            '16:9': '电影宽屏 (16:9)'
        }
    },
    productGuide: {
        title: "AI 商品工作室",
        subtitle: "专业级商业摄影套件",
        introductionTitle: "功能介绍",
        introduction: "全能的商品处理中心。无论是从复杂背景中提取商品，在虚拟影棚中重拍，还是设计带有文案的营销海报，都能一键搞定。",
        benefitsTitle: "解决什么问题",
        benefits: [
            "精准的商品抠图与主体提取。",
            "无需实物搭建即可获得高质感的场景图。",
            "快速生成带有排版和文案的电商海报。",
            "通过文字描述直接生成高质量商品概念图。"
        ],
        stepsTitle: "如何使用",
        steps: [
            "1. 上传图片：上传商品原图（文生图模式无需上传）。",
            "2. 切换模式：",
            "   - 商品提取：输入提取指令（如“只保留鞋子”），获得透明底图。",
            "   - 商品重拍：配置拍摄角度、布光及背景（如“实木桌面”），重新生成场景图。",
            "   - 商品海报：先点击“分析商品”提取特征，再填写文案标题和视觉风格。",
            "   - 文生图：直接输入画面描述，选择比例生成图片。",
            "3. 点击对应的“生成”按钮获取结果。"
        ]
    }
  }
};
