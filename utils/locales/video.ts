
import { Language } from '../../types';

export const video: Record<Language, any> = {
  en: {
    videoScriptBtn: "AI Video Director",
    videoScriptDesc: "Generate script & storyboards",
    videoScriptTitle: "AI Script & Storyboard",
    videoScriptStep1: "1. Script",
    videoScriptStep2: "2. Storyboard",
    videoScriptStep3: "3. Compose",
    videoPromptLabel: "Video Prompt",
    videoPromptPlaceholder: "Describe the camera movement and scene (e.g., A cinematic pan of the product on a marble table...)",
    videoOptimizeBtn: "Optimize Prompt (1 Credit)",
    videoStyleLabel: "Video Style",
    videoDurationLabel: "Duration",
    videoAspectRatio: "Aspect Ratio",
    videoRefImages: "Reference Images (Max 4)",
    videoCollageNote: "Multiple images will be auto-stitched into a collage for better 3D understanding.",
    videoGenerating: "Filming...",
    videoGeneratingFrames: "Generating frames...",
    videoDefaultTitle: "Product Video",
    videoQualityStandard: "Standard (10s)",
    videoQualityHD: "Standard (15s)",
    videoUploadWarning: "Note: Product Video mode only supports product images. Do not upload images with faces. (Switch to 'Portrait Video' mode for people).",
    aspectRatioLandscape: "16:9 (Landscape)",
    aspectRatioPortrait: "9:16 (Portrait)",
    
    // Portrait Specific
    portraitQualityFast: "Fast (6s)",
    portraitQualityStandard: "Standard (8s)",
    portraitAutoRatio: "Video ratio generated based on uploaded image ratio",

    // Video Editor
    editor: {
        btnOpen: "Smart Editor",
        title: "AI Smart Video Studio",
        library: "Generated Library",
        timeline: "Timeline Sequence",
        dragDropHint: "Select videos from the library to add to timeline",
        autoEdit: "AI Analyze & Narrate",
        directorResult: "AI Director's Cut",
        mood: "Mood",
        music: "Suggested Music",
        script: "Voiceover Script",
        exportVideo: "Export Video",
        empty: "Add videos to timeline to start AI analysis."
    },

    // Video Director (Copilot)
    directorTitle: "AI Video Director",
    directorSubtitle: "Chat with AI to build the perfect prompt",
    directorPlaceholder: "Chat with the director (approx 0.2 credits/msg)...",
    directorSend: "Send",
    directorUndo: "Undo",
    directorReset: "Reset Conversation",
    directorStart: "Start / Continue",
    directorExitFullscreen: "Exit Fullscreen",
    directorRefImages: "Reference Images",
    directorCurrentPrompt: "Current Prompt",
    directorNoImages: "No images uploaded yet.",
    directorFocusMode: "Focus Mode",
    directorInitialGuide: "Please upload your product image first, enter a simple idea to start,\ne.g., \"A high-end watch advertisement\"",

    // Video Script Modal
    scriptModal: {
        title: "AI Storyboard Script",
        subtitle: "Your AI Creative Director",
        introTitle: "Feature Introduction",
        introDesc: "Upload a product image, AI will act as a creative director to generate a short video script for you, and can generate storyboard sketches with one click.",
        problemTitle: "Problems Solved",
        problems: [
            "Inspiration? AI provides multiple video styles to break creative bottlenecks.",
            "Visuals? One-click generation of visualized sketches makes shooting clearer.",
            "Timeline? Seamless integration from script to video generation."
        ],
        howToTitle: "How to Use",
        steps: [
            "1. Upload up to 4 clear product images.",
            "2. Select the desired video style and duration.",
            "3. Click 'Generate Script' and wait for AI creation.",
            "4. Click 'Generate Storyboard' to visualize the text.",
            "5. Click 'Generate Script Video' to complete the final creation!"
        ],
        uploadLabel: "Upload Product",
        addMore: "Add More",
        configStyle: "Video Style",
        configCount: "Segments",
        configLang: "Narrator Lang",
        configVoice: "Narrator Voice",
        configEthnicity: "Model Ethnicity",
        configGender: "Model Gender",
        configAge: "Model Age",
        configDuration: "Duration",
        btnGenerate: "Generate Script (1 Credit)",
        
        // Script View
        scene: "Scene",
        visual: "Visual",
        narration: "Narration",
        refresh: "Refresh Script (1 Credit)",
        send: "Generate Script Video",
        genStoryboard: "Generate Storyboard",
        genScriptVideo: "Generate Script Video", // Added
        
        // Storyboard View
        tabUploaded: "Uploads",
        tabStoryboard: "Storyboards",
        genVideo: "Generate Storyboard Video",
        
        // Options
        styles: [
            "Clothing Showcase", "Model Try-on", "Model Handheld", "Unboxing Review", "Product Details", 
            "Tutorial", "360° View", "Vlog", "Lifestyle", "Store Visit", "Creative Ad", 
            "Cinematic Short", "Fast Cut / Montage", "Pain Point Solution", "Custom Style"
        ],
        counts: ["4 Scenes", "6 Scenes", "8 Scenes", "10 Scenes", "12 Scenes"],
        langs: ["Chinese", "English", "Japanese", "Korean"],
        voices: ["Female", "Male"],
        ethnicities: ["Asian", "European", "African", "Latino", "Korean Manhwa", "Japanese Anime", "Unspecified"],
        genders: ["Female", "Male"],
        ages: ["Infant (0-2)", "Child (5-8)", "Child (8-13)", "Teen (15-18)", "Young (20-30)", "Middle-aged (35-50)", "Unspecified"]
    },

    videoGuide: {
        title: "AI Product Video",
        subtitle: "Motion from Stills",
        introductionTitle: "Feature Introduction",
        introduction: "Transform static product images into engaging cinematic videos. The AI understands 3D structure from images and adds realistic motion and camera work.",
        benefitsTitle: "Problems Solved",
        benefits: [
            "Create engaging video content from existing photos.",
            "Showcase product details with dynamic camera movement.",
            "Generate social media ready assets instantly."
        ],
        stepsTitle: "How to Use",
        steps: [
            "Standard Mode:",
            "1. Upload 1-4 product images. Using multiple angles helps the AI understand the 3D shape.",
            "2. Prompt: Describe the camera movement (e.g., 'Orbit', 'Pan') and physics (e.g., 'water splashing').",
            "3. Select Aspect Ratio & Duration.",
            "4. Click 'Generate Video'.",
            "",
            "Director Mode:",
            "1. Click 'AI Video Director'.",
            "2. Generate a script and visual storyboard sketches.",
            "3. Use the generated storyboard to guide the final video creation."
        ]
    },
    portraitGuide: {
        title: "AI Portrait Video",
        subtitle: "Bring Characters to Life",
        introductionTitle: "Feature Introduction",
        introduction: "Animate portrait photos with lifelike movement, expression, and emotion. Perfect for storytelling, influencers, and character showcases.",
        benefitsTitle: "Problems Solved",
        benefits: [
            "Turn static portraits into living, breathing characters.",
            "Maintain facial identity consistency across motion.",
            "Create narrative content without filming."
        ],
        stepsTitle: "How to Use",
        steps: [
            "1. Upload Portrait: Upload a clear photo of a person.",
            "2. Prompt: Describe the action, emotion, or atmosphere (e.g., 'Smiling gently, hair blowing in wind').",
            "3. Generate: Click 'Generate Video'.",
            "4. Extend (Optional): Once generated, click 'Extend Video' to continue the story from the last frame."
        ]
    }
  },
  zh: {
    videoScriptBtn: "AI分镜脚本",
    videoScriptDesc: "生成脚本与分镜",
    videoScriptTitle: "AI 导演 - 脚本与分镜",
    videoScriptStep1: "1. 构思脚本",
    videoScriptStep2: "2. 生成分镜",
    videoScriptStep3: "3. 视觉合成",
    videoPromptLabel: "视频提示词",
    videoPromptPlaceholder: "描述镜头运动和场景（例如：电影感的推拉镜头，展示大理石桌面上的产品...）",
    videoOptimizeBtn: "提示词优化 (1积分)",
    videoStyleLabel: "视频风格",
    videoDurationLabel: "时长",
    videoAspectRatio: "画面比例",
    videoRefImages: "参考图 (最多4张)",
    videoCollageNote: "多张图片将自动拼合，帮助模型理解3D结构。",
    videoGenerating: "拍摄中...",
    videoGeneratingFrames: "正在生成帧...",
    videoDefaultTitle: "商品视频",
    videoQualityStandard: "标清 (10秒)",
    videoQualityHD: "标清 (15秒)",
    videoUploadWarning: "注意：商品视频模式只能上传商品图片，禁止上传包含人脸的图片。（如需生成人像视频，请切换至“人像视频”模式）。",
    aspectRatioLandscape: "16:9 (横屏)",
    aspectRatioPortrait: "9:16 (竖屏)",

    // Portrait Specific
    portraitQualityFast: "极速 (6秒)",
    portraitQualityStandard: "标清8秒",
    portraitAutoRatio: "视频比例按上传图片比例生成",

    // Video Editor
    editor: {
        btnOpen: "一键剪辑台",
        title: "AI 智能剪辑台",
        library: "生成库",
        timeline: "时间轴",
        dragDropHint: "从左侧库中点击视频加入时间轴",
        autoEdit: "AI 智能配音与编排",
        directorResult: "AI 导演建议",
        mood: "情感基调",
        music: "推荐配乐",
        script: "旁白文案",
        exportVideo: "导出成片",
        empty: "请先添加视频到时间轴，然后点击 AI 智能配音。"
    },

    // Video Director (Copilot)
    directorTitle: "AI 视频导演",
    directorSubtitle: "与 AI 对话，构建完美提示词",
    directorPlaceholder: "与 AI 导演对话 (约0.2积分/次)...",
    directorSend: "发送",
    directorUndo: "撤销",
    directorReset: "重置对话",
    directorStart: "开始 / 继续",
    directorExitFullscreen: "退出全屏",
    directorRefImages: "参考图片",
    directorCurrentPrompt: "当前提示词",
    directorNoImages: "暂无参考图",
    directorFocusMode: "沉浸模式",
    directorInitialGuide: "请您先上传您的产品图，输入一个简单的想法开始，\n例如：“一个高级手表的广告”",

    // Video Script Modal
    scriptModal: {
        title: "AI 分镜脚本",
        subtitle: "您的 AI 创意导演",
        introTitle: "功能介绍",
        introDesc: "上传产品图，AI 将化身创意导演，为您量身打造短视频脚本，并可一键生成可视化线稿分镜图。",
        problemTitle: "解决什么问题",
        problems: [
            "灵感枯竭？ AI 提供多种视频风格，打破创意瓶颈。",
            "画面无法想象？ 一键生成可视化线稿分镜，让拍摄更明确。",
            "流程繁琐？ 从脚本到分镜再到视频生成，一站式无缝衔接。"
        ],
        howToTitle: "如何使用",
        steps: [
            "1. 上传最多4张清晰的商品图片。",
            "2. 选择您想要的视频风格和时长。",
            "3. 点击“生成脚本”，等待AI创作。",
            "4. 点击“一键生成分镜”，将文字可视化。",
            "5. 点击“生成脚本视频”，完成最终创作！"
        ],
        uploadLabel: "上传商品",
        addMore: "添加更多",
        configStyle: "视频风格",
        configCount: "分镜数量",
        configLang: "旁白语言",
        configVoice: "旁白声音",
        configEthnicity: "模特人种",
        configGender: "模特性别",
        configAge: "模特年龄",
        configDuration: "视频时长",
        btnGenerate: "生成脚本 (1积分)",
        
        // Script View
        scene: "场景",
        visual: "视觉",
        narration: "旁白 (中文)",
        refresh: "换一批脚本 (1积分)",
        send: "生成脚本视频",
        genStoryboard: "一键生成分镜 (2积分)",
        genScriptVideo: "一键生成脚本视频", // Added
        
        // Storyboard View
        tabUploaded: "上传素材",
        tabStoryboard: "分镜图",
        genVideo: "生成分镜视频",
        
        // Options
        styles: [
            "服装展示", "模特试穿", "模特手持", "开箱测评", "产品细节", "使用教程", "360°展示", "Vlog日常", "生活方式", "探店/体验", "创意广告", "电影感短片", "快闪/混剪", "痛点解决", "自定义风格"
        ],
        counts: ["4个", "6个", "8个", "10个", "12个"],
        langs: ["中文", "English", "日本語", "한국어"],
        voices: ["女声", "男声"],
        ethnicities: ["亚洲人", "欧洲人", "非洲人", "拉丁裔", "韩漫人物", "日漫人物", "不指定"],
        genders: ["女性", "男性"],
        ages: ["婴儿 (0-2岁)", "儿童 (5-8岁)", "儿童 (8-13岁)", "少年 (15-18岁)", "青年 (20-30岁)", "中年 (35-50岁)", "不指定"]
    },

    videoGuide: {
        title: "AI 商品视频",
        subtitle: "让静态图片动起来",
        introductionTitle: "功能介绍",
        introduction: "将静态的商品图片转化为富有电影感的动态视频。AI 能够理解图片中的3D结构，模拟真实的运镜和物理动态。",
        benefitsTitle: "解决什么问题",
        benefits: [
            "利用现有图片素材，低成本生成视频内容。",
            "展示商品的细节、光影流转和动态美感。",
            "快速产出适合社交媒体传播的短视频素材。"
        ],
        stepsTitle: "如何使用",
        steps: [
            "标准模式：",
            "1. 上传1-4张商品图片（多角度上传有助于AI构建3D结构）。",
            "2. 提示词：描述想要的运镜（如“推拉”、“环绕”）和物理动态（如“水花飞溅”）。",
            "3. 选择视频比例与时长，点击“生成视频”。",
            "",
            "AI 导演模式：",
            "1. 点击上方“AI 分镜脚本”按钮。",
            "2. 根据向导生成视频脚本及可视化分镜线稿。",
            "3. 将生成的分镜应用到生成器中，进行可控视频生成。"
        ]
    },
    portraitGuide: {
        title: "AI 人像视频",
        subtitle: "赋予人物鲜活生命力",
        introductionTitle: "功能介绍",
        introduction: "让静态的人像照片动起来，生成具有逼真表情、动作和情绪的视频。适用于故事短片、网红内容制作等。",
        benefitsTitle: "解决什么问题",
        benefits: [
            "让照片中的人物开口说话或展现生动表情。",
            "在保持面部特征一致性的前提下生成动作。",
            "无需真人出镜拍摄，即可制作叙事视频。"
        ],
        stepsTitle: "如何使用",
        steps: [
            "1. 上传人像：上传一张清晰的人物照片。",
            "2. 提示词：描述人物的动作、表情或环境氛围（例如：“温柔微笑，头发随风飘动”）。",
            "3. 点击“生成视频”。",
            "4. 视频续写（可选）：视频生成后，点击“以此续写”按钮，AI 将提取最后一帧继续生成，以延续故事剧情。"
        ]
    }
  }
};
