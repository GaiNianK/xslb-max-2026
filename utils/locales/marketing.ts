
import { Language } from '../../types';

export const marketing: Record<Language, any> = {
  en: {
    marketing: {
        title: "Marketing AI Analyst",
        intro: "Upload a product image. AI will analyze its visual appeal, market fit, and conversion potential.",
        uploadLabel: "Product Image",
        targetRegion: "Target Market / Region",
        regionHint: "AI will use Google Search to compare trends in this region.",
        btnAnalyze: "Analyze",
        analyzing: "Analyzing Market...",
        resultTitle: "Analysis Report",
        overallScore: "Overall Score",
        strengths: "Key Strengths",
        improvements: "Areas for Improvement",
        detailedAnalysis: "Dimension Breakdown",
        targetAudience: "Target Audience Persona",
        keywords: "Recommended Keywords",
        platformSuggestions: "Platform Strategy",
        
        dimAttraction: "Attraction",
        dimClarity: "Clarity",
        dimTrust: "Trust",
        dimDesire: "Desire",
        dimAction: "Action",

        // Copy Generation
        copyTitle: "Platform Marketing Copy",
        copyBtn: "Copy",
        copied: "Copied!",
    },
    marketingGuide: {
        title: "AI Marketing Analyst",
        subtitle: "Data-Driven Creative Insights",
        introductionTitle: "Feature Introduction",
        introduction: "Deeply analyze your creative assets (images/videos) using multimodal AI. It evaluates visual appeal, market fit, and conversion potential based on real-time search trends.",
        benefitsTitle: "Problems Solved",
        benefits: [
            "Get objective scoring for your creatives before launching ads.",
            "Identify specific visual strengths and weaknesses.",
            "Receive tailored keyword and platform strategies."
        ],
        stepsTitle: "How to Use",
        steps: [
            "1. Upload Creative: Upload your product image or ad creative.",
            "2. Set Target: Specify the target market or region (e.g., 'Gen-Z in USA', 'Luxury Market in China'). AI uses this for relevant search grounding.",
            "3. Click 'Analyze' to generate the report.",
            "4. Review: Check the Radar Chart for an overview, read specific SWOT analysis, and copy the auto-generated social media captions from the sidebar."
        ]
    }
  },
  zh: {
    marketing: {
        title: "AI 营销分析师",
        intro: "上传商品图片，AI 将深度分析其视觉吸引力、市场契合度及转化潜力。",
        uploadLabel: "商品原图",
        targetRegion: "目标市场 / 地区",
        regionHint: "AI 将通过搜索对比该地区的市场趋势进行分析，内容仅供参考。",
        btnAnalyze: "开始分析",
        analyzing: "正在进行市场分析...",
        resultTitle: "分析报告",
        overallScore: "综合得分",
        strengths: "核心优势",
        improvements: "改进建议",
        detailedAnalysis: "维度拆解",
        targetAudience: "目标客群画像",
        keywords: "推荐关键词",
        platformSuggestions: "平台投放建议",
        
        dimAttraction: "吸引力",
        dimClarity: "清晰度",
        dimTrust: "信赖感",
        dimDesire: "购买欲",
        dimAction: "行动力",

        // Copy Generation
        copyTitle: "多平台营销文案",
        copyBtn: "复制",
        copied: "已复制!",
    },
    marketingGuide: {
        title: "AI 营销分析师",
        subtitle: "数据驱动的创意洞察",
        introductionTitle: "功能介绍",
        introduction: "利用多模态 AI 深度分析您的创意素材（图片/视频）。结合实时搜索趋势，评估其视觉吸引力、市场契合度及转化潜力。",
        benefitsTitle: "解决什么问题",
        benefits: [
            "在投放广告前获得客观的创意评分。",
            "精准识别视觉上的优势与劣势。",
            "获取针对性的关键词和分发平台策略。"
        ],
        stepsTitle: "如何使用",
        steps: [
            "1. 上传素材：上传您的商品图或广告素材。",
            "2. 设定目标：指定目标市场/地区（如：中国一二线城市、美国Z世代）。AI 将基于此进行联网搜索对比。",
            "3. 点击“开始分析”获取详细报告。",
            "4. 解读报告：查看雷达图了解综合表现，参考“改进建议”优化图片，并在左侧栏直接复制生成的各平台营销文案。"
        ]
    }
  }
};
