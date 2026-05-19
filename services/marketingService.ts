
import { MarketingAnalysisResult } from "../types";
import { ensureBase64, getCustomSettings, cleanAndParseJSON, fetchGlobalApiSettings } from "./apiClient";

export const analyzeProductMedia = async (
  image: string,
  targetRegion: string,
  language: 'en' | 'zh',
  analyst: 'A' | 'B' = 'A',
  signal?: AbortSignal
): Promise<MarketingAnalysisResult> => {
  // Ensure image is Base64 before proceeding
  const processedImage = await ensureBase64(image);

  const isZh = language === 'zh';
  const globalApiConfig = await fetchGlobalApiSettings();
  const { apiKey, baseUrl: localBaseUrl } = getCustomSettings();
  const baseUrl = localBaseUrl || globalApiConfig.baseUrl;

  const platforms = isZh 
    ? [
        "小红书 (RedNote) - 聚焦美学与种草",
        "抖音 (Douyin) - 短视频脚本风格",
        "淘宝/京东 (Taobao/JD) - 电商详情页风格",
        "微信朋友圈 (WeChat) - 私域社交风格"
      ] 
    : [
        "Instagram (Focus on aesthetics, lifestyle)",
        "TikTok (Short, punchy, trend-focused)",
        "Amazon/E-commerce (SEO friendly, benefit-driven)",
        "Facebook/Social (Community focused, engaging)"
      ];

  const prompt = `
  You are a World-Class Marketing Analyst & Creative Copywriter specialized in Global E-commerce.
  
  Task: Analyze the provided product image deeply. Use Google Search to understand current market trends for this product in: "${targetRegion}".
  
  Output Requirement:
  You MUST return valid JSON. Do not include any introductory text.
  
  Analysis Dimensions (0-100 Score):
  1. Attraction, 2. Clarity, 3. Trust, 4. Desire, 5. Action
  
  Also generate engaging marketing copy for these platforms:
  ${platforms.map((p, i) => `${i+1}. ${p}`).join('\n')}
  
  JSON Structure:
  {
    "overallScore": number,
    "radarData": { "attraction": number, "clarity": number, "trust": number, "desire": number, "action": number },
    "dimensions": [ { "name": string, "score": number, "comment": string } ],
    "strengths": [string],
    "weaknesses": [string],
    "targetAudience": string,
    "marketKeywords": [string],
    "platformSuggestions": [ { "platform": string, "suggestion": string } ],
    "generatedCopy": [ { "platform": string, "title": string, "content": string, "hashtags": [string] } ]
  }
  
  Language: Respond in ${isZh ? "Simplified Chinese (简体中文)" : "English"}.
  `;

  if (!apiKey || !baseUrl) {
      throw new Error("Custom API Config is missing. Please check your settings.");
  }

  let rootUrl = baseUrl.trim().replace(/\/+$/, '');
  rootUrl = rootUrl.replace(/\/chat\/completions$/, '').replace(/\/v1$/, '').replace(/\/v1beta$/, '');
  const endpoint = `${rootUrl}/v1/chat/completions`;

  const customModelId = analyst === 'A' ? 'xslb-fx2.5' : 'xslb-fx3.0';

  const resp = await fetch('/api/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
          targetUrl: endpoint,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: {
              model: customModelId,
              messages: [
                  {
                      role: "user",
                      content: [
                          { type: "text", text: prompt },
                          { type: "image_url", image_url: { url: processedImage } }
                      ]
                  }
              ],
              stream: false,
              max_tokens: 4096,
              tools: [{ googleSearch: {} }] 
          }
      }),
      signal
  });

  if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`Marketing API Error: ${resp.status} ${errorText}`);
  }
  const clonedForError = resp.clone();
  try {
      const data = await resp.json();
      const text = data.choices?.[0]?.message?.content || "{}";
      return cleanAndParseJSON(text);
  } catch (err) {
      console.error("SyntaxError or JSON Parse error:", err, await clonedForError.text());
      throw err;
  }
};
