
import { ComplexVideoScript, ImageQuality } from "../types";
import { 
    constructVideoScriptPrompt, 
    constructStoryboardPrompt, 
    constructVideoPromptOptimization, 
    constructExtensionContextPrompt 
} from "./prompts";
import { 
    getCustomSettings, 
    generateTextWithCustomApi, 
    cleanAndParseJSON, 
    runGeminiImageGen, 
    generateVideoWithCustomApi, 
    ensureBase64 
} from "./apiClient";

function cleanPromptText(text: string): string {
    if (!text) return "";
    let clean = text.trim();
    
    // Remove Markdown code blocks first
    // Handles ```json ... ```, ``` ... ```, and inline ` ... `
    clean = clean.replace(/```(?:json|xml|markdown)?\s*([\s\S]*?)\s*```/gi, '$1');
    clean = clean.replace(/`([^`]+)`/g, '$1'); // Inline code
    clean = clean.trim();

    // Check if it's JSON object
    if (clean.startsWith('{') || clean.startsWith('[')) {
        try {
            const parsed = JSON.parse(clean);
            // Heuristic to extract prompt from common JSON structures
            if (typeof parsed.prompt === 'string') return parsed.prompt;
            if (typeof parsed.visual === 'string') return parsed.visual;
            if (typeof parsed.description === 'string') return parsed.description;
            
            // Array of scenes?
            if (Array.isArray(parsed)) {
                 return parsed.map((s: any) => s.visual || s.prompt || s.description || JSON.stringify(s)).join(' ');
            }
            
            if (parsed.scenes && Array.isArray(parsed.scenes)) {
                return parsed.scenes.map((s: any) => s.visual).join(' ');
            }

            // Flatten values if simple object
            return Object.values(parsed).filter(v => typeof v === 'string').join(' ');
        } catch (e) {
            // If parse fails, just strip syntax chars to salvage text
            return clean.replace(/[{}"\[\]:,]/g, ' ').replace(/\s+/g, ' ').trim();
        }
    }
    return clean;
}

export const generateComplexVideoScript = async (
    images: string[], 
    config: any,
    mode: 'product' | 'portrait' = 'product'
): Promise<ComplexVideoScript> => {
    const sceneCountMap: Record<string, number> = { "4 Scenes": 4, "4个": 4, "6 Scenes": 6, "6个": 6, "8 Scenes": 8, "8个": 8, "10 Scenes": 10, "10个": 10, "12 Scenes": 12, "12个": 12 };
    const numScenes = sceneCountMap[config.count] || 6;
    
    // Ensure images are base64
    const processedImages = await Promise.all(images.map(ensureBase64));

    const prompt = constructVideoScriptPrompt(config, numScenes, mode);
    
    const text = await generateTextWithCustomApi(prompt, processedImages);
    return cleanAndParseJSON(text);
};

export const generateStoryboard = async (
    scriptOrVisual: ComplexVideoScript | { visual: string },
    productImage: string = "",
    quality: ImageQuality = 'standard'
): Promise<string> => {
    const processedImage = productImage ? await ensureBase64(productImage) : "";

    if (!('title' in scriptOrVisual) && 'visual' in scriptOrVisual) {
         const visual = (scriptOrVisual as any).visual;
         const simplePrompt = `Create a storyboard sketch. Scene: ${visual}. Style: Rough black/white sketch, clear composition.`;
         return await runGeminiImageGen(simplePrompt, processedImage ? [processedImage] : [], quality);
    }
    const script = scriptOrVisual as ComplexVideoScript;
    const sceneCount = script.scenes.length;
    const scenesText = script.scenes.map(s => `Panel ${s.sceneNumber}: ${s.visual}`).join("\n");
    const prompt = constructStoryboardPrompt(sceneCount, scenesText);
    return await runGeminiImageGen(prompt, processedImage ? [processedImage] : [], quality);
};

export const generateVideo = async (
    prompt: string,
    image: string,
    aspectRatio: '16:9' | '9:16' = '16:9',
    quality: ImageQuality = 'standard',
    onProgress?: (status: string) => void,
    signal?: AbortSignal
): Promise<string> => {
    const processedImage = await ensureBase64(image);
    
    const ratioText = aspectRatio === '16:9' ? 'Wide 16:9' : 'Vertical 9:16';
    
    // Clean prompt
    let finalPrompt = cleanPromptText(prompt);
    finalPrompt = `${finalPrompt}. Aspect Ratio: ${ratioText}`;
    
    const model = quality === 'hd' ? 'xslb-so15' : 'xslb-so10';
    
    console.debug(`[Custom API] Video Gen Request | Quality: ${quality} | Model: ${model}`);
    
    return await generateVideoWithCustomApi(finalPrompt, processedImage, model, onProgress, signal);
};

export const generatePortraitVideo = async (
    prompt: string,
    image: string,
    aspectRatio: '16:9' | '9:16' = '16:9',
    quality: ImageQuality = 'standard',
    onProgress?: (status: string) => void,
    signal?: AbortSignal
): Promise<string> => {
    // Ensure image is Base64 (handles Blob URLs from history)
    const processedImage = await ensureBase64(image);

    let model = 'xslb-rx';
    
    // Clean Prompt
    let finalPrompt = cleanPromptText(prompt);

    // --- SPEED FIX ---
    const lowerPrompt = finalPrompt.toLowerCase();
    const speedKeywords = ['slow motion', 'slowmo', 'slow-mo', 'fast motion', 'timelapse', 'hyperlapse', 'speed', '慢动作', '快动作', '延时'];
    
    if (!speedKeywords.some(kw => lowerPrompt.includes(kw))) {
         finalPrompt += ", normal speed, natural movement, real time speed";
    }

    if (quality === 'hd') {
        // Use Veo 3.1 Portrait/Landscape specific models via Custom API
        model = aspectRatio === '9:16' ? 'veo_3_1-portrait-fl' : 'veo_3_1-landscape-fl';
        if (!finalPrompt || finalPrompt.length < 2) finalPrompt = "A cinematic portrait video, natural movement.";
        if (finalPrompt.length > 800) finalPrompt = finalPrompt.slice(0, 800);
    } else {
        model = 'xslb-rx';
    }
    
    console.debug(`[Custom API] Portrait Video Request | Model: ${model} | Quality: ${quality}`);
    return await generateVideoWithCustomApi(finalPrompt, processedImage, model, onProgress, signal);
};

export const optimizeVideoPrompt = async (originalPrompt: string, images: string[]): Promise<string> => {
    const processedImages = await Promise.all(images.map(ensureBase64));
    const prompt = constructVideoPromptOptimization(originalPrompt);
    const result = await generateTextWithCustomApi(prompt, processedImages);
    return cleanPromptText(result); // Clean result before returning
};

export const generateExtensionPrompt = async (prevPrompt: string, lastFrameImage: string, language: string): Promise<string> => {
    const processedImage = await ensureBase64(lastFrameImage);
    const prompt = constructExtensionContextPrompt(prevPrompt, language);
    const result = await generateTextWithCustomApi(prompt, [processedImage]);
    return cleanPromptText(result); // Clean result before returning
};

export const generateVideoNarrative = async (
    videos: { prompt: string, image: string }[], 
    language: string
): Promise<{ script: string; mood: string; music: string }> => {
    const processedVideos = await Promise.all(videos.map(async v => ({
        ...v,
        image: await ensureBase64(v.image)
    })));

    const isZh = language === 'zh';
    
    // Construct prompt context
    let promptContext = "";
    processedVideos.forEach((v, i) => {
        promptContext += `\n[Video Clip ${i+1}] Prompt: ${v.prompt}\n(Image attached)\n`;
    });

    const finalPrompt = `
    ${promptContext}
    
    Role: Expert Video Editor & Narrator.
    Task: Analyze the sequence of video clips above (represented by their key frames and prompts).
    
    Outputs required in JSON format:
    1. "script": A cohesive, engaging voiceover narrative that tells a story connecting these clips. Language: ${isZh ? "Simplified Chinese" : "English"}.
    2. "mood": A short description of the emotional mood (e.g., "Energetic", "Melancholic", "Professional").
    3. "music": A description of suitable background music style.
    
    Return ONLY valid JSON.
    Example: { "script": "...", "mood": "...", "music": "..." }
    `;

    const images = processedVideos.map(v => v.image);
    const text = await generateTextWithCustomApi(finalPrompt, images);
    return cleanAndParseJSON(text);
};
