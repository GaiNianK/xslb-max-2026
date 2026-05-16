
import { Language, OutfitStyle } from '../../types';

export const stylist: Record<Language, any> = {
  en: {
    curateIntroShort: "Generate a model wearing your garment.",
    readyToStyle: "Ready to Generate",
    curatePrompt: "Configure your AI Model settings below.",
    
    // New Mode Tabs
    tabGenerator: "Model Generator",
    tabInspiration: "Outfit Inspiration",
    inspirationDesc: "Generate 3 complete outfit looks (Casual, Business, Night Out) styled around your item.",

    faceRefToggle: "Face Reference",
    uploadFace: "Upload Face Ref",
    faceRefActive: "Custom Face Active",
    presetFaceBtn: "Preset Faces",

    poseRefToggle: "Pose Reference",
    uploadPose: "Upload Pose Ref",
    
    mannequinMode: "Mannequin Mode",
    mannequinActive: "Mannequin -> Model Active",
    
    // Editor Labels
    editDraw: "Inpainting",
    editMask: "Mask",

    referenceImages: "Reference Images",

    modelConfig: {
        ethnicity: "Ethnicity",
        gender: "Gender",
        age: "Age Group",
        bodyType: "Body Type",
        height: "Height", // Added
        hairstyle: "Hairstyle",
        hairColor: "Hair Color",
        pose: "Pose",
        camera: "Camera",
        shotType: "Shot Type",
        expression: "Expression",
        lighting: "Lighting Effect",
        background: "Background",
        aspectRatio: "Aspect Ratio", 
        customPrompt: "Custom Prompt",
        customPromptPlaceholder: "e.g., Confident standing pose, looking at camera, smiling."
    },
    
    modelOptions: {
        ethnicity: {
            'Asian': "Asian",
            'Caucasian': "Caucasian",
            'Black': "Black",
            'Latino': "Latino",
            'MiddleEastern': "Middle Eastern"
        },
        gender: {
            'Female': "Female",
            'Male': "Male"
        },
        age: {
            'Infant (0-2)': "Infant (0-2)",
            'Child (5-8)': "Child (5-8)",
            'Child (8-13)': "Child (8-13)",
            'Teen (15-18)': "Teen (15-18)",
            'Young (20-30)': "Young (20-30)",
            'Middle (35-50)': "Middle (35-50)",
            'Unspecified': "Unspecified"
        },
        bodyType: {
            'Standard': "Standard",
            'Slim': "Slim",
            'Curvy': "Curvy",
            'Athletic': "Athletic",
            'PlusSize': "Plus Size"
        },
        height: {
            '80-90cm': '80-90cm',
            '90-100cm': '90-100cm',
            '100-110cm': '100-110cm',
            '110-120cm': '110-120cm',
            '120-130cm': '120-130cm',
            '130-140cm': '130-140cm',
            '150-160cm': '150-160cm',
            '160-170cm': '160-170cm',
            '170-180cm': '170-180cm',
            '180-190cm': '180-190cm',
            'Unspecified': 'Unspecified'
        },
        hairstyle: {
            'Unspecified': "Any",
            'Long': "Long",
            'Short': "Short",
            'Bob': "Bob",
            'Bun': "Bun",
            'Ponytail': "Ponytail",
            'Curly': "Curly"
        },
        hairColor: {
             'Unspecified': "Any",
             'Black': "Black",
             'Brown': "Brown",
             'Blonde': "Blonde",
             'Red': "Red",
             'Grey': "Grey"
        },
        pose: {
            'Unspecified': "Any",
            'Standing': "Standing",
            'Sitting': "Sitting",
            'Walking': "Walking",
            'Posing': "Fashion Pose"
        },
        camera: {
            'Standard': "Standard (50mm)",
            'Wide': "Wide Angle",
            'Telephoto': "Telephoto",
            'CloseUp': "Close Up"
        },
        shotType: {
            'FullBody': "Full Body",
            'WaistUp': "Waist Up",
            'Portrait': "Portrait"
        },
        expression: {
            'Smile': "Smile",
            'Neutral': "Neutral",
            'Cool': "Cool/Serious",
            'Happy': "Happy"
        },
        lighting: {
            'Natural': "Natural Light",
            'Studio': "Studio Softbox",
            'Butterfly': "Butterfly Light",
            'Rembrandt': "Rembrandt",
            'Rim': "Rim Light",
            'Split': "Split Light",
            'Golden': "Golden Hour",
            'HighKey': "High Key",
            'LowKey': "Low Key",
            'Cinematic': "Cinematic"
        },
        background: {
            'Auto': "AI Auto",
            'StudioWhite': "Studio White",
            'StudioGrey': "Studio Grey",
            'Street': "Street",
            'Nature': "Nature",
            'Beach': "Beach"
        },
        aspectRatios: {
            '1:1': 'Square (1:1)',
            '3:4': 'Portrait (3:4)',
            '4:3': 'Landscape (4:3)',
            '9:16': 'Mobile (9:16)',
            '16:9': 'Cinema (16:9)'
        }
    },

    styles: {
      'Casual': "Casual",
      'Business': "Business",
      'Night Out': "Night Out"
    } as Record<OutfitStyle, string>,

    stylistGuide: {
        title: "AI Fashion Model",
        subtitle: "Diverse Models on Demand",
        introductionTitle: "Feature Introduction",
        introduction: "Generate high-quality, photorealistic fashion models wearing your specific clothing item. Customize ethnicity, age, and body type to fit your brand.",
        benefitsTitle: "Problems Solved",
        benefits: [
            "Access a diverse range of models globally.",
            "Eliminate model hiring and studio costs.",
            "Create consistent, high-end editorial looks."
        ],
        stepsTitle: "How to Use",
        steps: [
            "1. Upload Garment: Upload a photo of your clothing item. Use 'Edit' to mask out tags or background.",
            "2. Configure Model: Select Ethnicity, Gender, Age, and Body Type. (Optional: Use 'Face Reference' for specific identity).",
            "3. Pose Reference: Upload a pose image to strictly control the posture.",
            "4. Mannequin Mode: Enable this if your input is a ghost mannequin shot to generate a realistic human.",
            "5. Click 'Generate Model'."
        ]
    }
  },
  zh: {
    curateIntroShort: "生成 AI 模特身着您的服装单品。",
    readyToStyle: "准备生成",
    curatePrompt: "配置下方的参数，定制您的 AI 专属模特。",

    // New Mode Tabs
    tabGenerator: "AI 模特生成",
    tabInspiration: "穿搭灵感",
    inspirationDesc: "一键生成 3 套不同场景（休闲、商务、晚宴）的全身搭配方案。",

    faceRefToggle: "面容参考",
    uploadFace: "上传人脸参考",
    faceRefActive: "已启用面容",
    presetFaceBtn: "预设面容",

    poseRefToggle: "姿势参考",
    uploadPose: "上传姿势参考",

    mannequinMode: "人台/假人模式",
    mannequinActive: "人台转真人已启用",

    // Editor Labels
    editDraw: "画笔涂抹",
    editMask: "遮罩编辑",

    referenceImages: "参考图像",

    modelConfig: {
        ethnicity: "人种",
        gender: "性别",
        age: "年龄段",
        bodyType: "体型",
        height: "身高", // Added
        hairstyle: "发型",
        hairColor: "发色",
        pose: "姿势动作",
        camera: "镜头",
        shotType: "景别",
        expression: "表情",
        lighting: "光影效果",
        background: "背景",
        aspectRatio: "画幅比例",
        customPrompt: "自定义提示词",
        customPromptPlaceholder: "例如：自信的全身站姿，看着镜头，面带微笑。"
    },
    
    modelOptions: {
        ethnicity: {
            'Asian': "亚洲人",
            'Caucasian': "白人",
            'Black': "黑人",
            'Latino': "拉丁裔",
            'MiddleEastern': "中东裔"
        },
        gender: {
            'Female': "女性",
            'Male': "男性"
        },
        age: {
            'Infant (0-2)': "婴儿 (0-2岁)",
            'Child (5-8)': "儿童 (5-8岁)",
            'Child (8-13)': "儿童 (8-13岁)",
            'Teen (15-18)': "少年 (15-18岁)",
            'Young (20-30)': "青年 (20-30岁)",
            'Middle (35-50)': "中年 (35-50岁)",
            'Unspecified': "不指定"
        },
        bodyType: {
            'Standard': "标准",
            'Slim': "纤细",
            'Curvy': "丰满",
            'Athletic': "健硕",
            'PlusSize': "大码"
        },
        height: {
            '80-90cm': '80-90cm',
            '90-100cm': '90-100cm',
            '100-110cm': '100-110cm',
            '110-120cm': '110-120cm',
            '120-130cm': '120-130cm',
            '130-140cm': '130-140cm',
            '150-160cm': '150-160cm',
            '160-170cm': '160-170cm',
            '170-180cm': '170-180cm',
            '180-190cm': '180-190cm',
            'Unspecified': '不指定'
        },
        hairstyle: {
            'Unspecified': "不指定",
            'Long': "长发",
            'Short': "短发",
            'Bob': "波波头",
            'Bun': "丸子头",
            'Ponytail': "马尾",
            'Curly': "卷发"
        },
        hairColor: {
             'Unspecified': "不指定",
             'Black': "黑色",
             'Brown': "棕色",
             'Blonde': "金发",
             'Red': "红色",
             'Grey': "灰色"
        },
        pose: {
            'Unspecified': "不指定",
            'Standing': "站姿",
            'Sitting': "坐姿",
            'Walking': "行走",
            'Posing': "时尚摆拍"
        },
        camera: {
            'Standard': "标准镜头 (50mm)",
            'Wide': "广角",
            'Telephoto': "长焦",
            'CloseUp': "微距"
        },
        shotType: {
            'FullBody': "全身照",
            'WaistUp': "半身照",
            'Portrait': "大头特写"
        },
        expression: {
            'Smile': "微笑",
            'Neutral': "自然",
            'Cool': "高冷/严肃",
            'Happy': "开心大笑"
        },
        lighting: {
            'Natural': "自然光",
            'Studio': "影棚柔光",
            'Butterfly': "蝴蝶光",
            'Rembrandt': "伦勃朗光",
            'Rim': "轮廓光",
            'Split': "侧光/阴阳脸",
            'Golden': "黄金时刻",
            'HighKey': "高调摄影",
            'LowKey': "低调/暗调",
            'Cinematic': "电影感"
        },
        background: {
            'Auto': "AI自动",
            'StudioWhite': "白色影棚",
            'StudioGrey': "灰色影棚",
            'Street': "街拍",
            'Nature': "自然外景",
            'Beach': "海滩"
        },
        aspectRatios: {
            '1:1': '方形 (1:1)',
            '3:4': '竖屏 (3:4)',
            '4:3': '横屏 (4:3)',
            '9:16': '手机全屏 (9:16)',
            '16:9': '电影宽屏 (16:9)'
        }
    },

    styles: {
      'Casual': "休闲",
      'Business': "商务",
      'Night Out': "晚宴"
    } as Record<OutfitStyle, string>,

    stylistGuide: {
        title: "AI 模特生成",
        subtitle: "定制您的专属模特",
        introductionTitle: "功能介绍",
        introduction: "上传单件服装，AI 将根据您设定的条件（人种、年龄、体型等）生成身着该服装的专业模特图，支持人台图转真人。",
        benefitsTitle: "解决什么问题",
        benefits: [
            "打破模特资源限制，轻松获取全球化面孔。",
            "无需支付昂贵的模特费用和影棚租金。",
            "支持人台/假人图直接生成真人模特图。"
        ],
        stepsTitle: "如何使用",
        steps: [
            "1. 上传服装：上传一张单品服装图片。如有吊牌或背景杂物，可使用“编辑/遮罩”功能涂抹去除。",
            "2. 配置模特：设定模特的身体特征。开启“面容参考”可指定模特长相。",
            "3. 姿势参考：上传一张姿势图，AI 将严格遵循该姿势生成。",
            "4. 人台模式：如果您的原图是人台/假人图，请开启此开关以生成逼真的真人效果。",
            "5. 点击“生成 AI 模特”。"
        ]
    }
  }
};
