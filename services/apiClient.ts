
import { ImageQuality } from "../types";
import { resizeBase64 } from "../utils/canvasUtils";

let cachedApiSettings: any = null;

export const fetchGlobalApiSettings = async () => {
    if (cachedApiSettings) return cachedApiSettings;
    try {
        const res = await fetch('/api/config/api-settings');
        if (res.ok) {
            cachedApiSettings = await res.json();
            return cachedApiSettings;
        }
    } catch (e) {
        console.warn('Failed to load api settings', e);
    }
    cachedApiSettings = {
        baseUrl: "",
        modelSd: "xslb-sd",
        model2k: "xslb-2k",
        model4k: "xslb-4k",
        vipSuffixSd: "-vip",
        vipSuffix2k: "-vip",
        vipSuffix4k: "-vip",
        modelVideo: "gemini-3-flash-preview"
    };
    return cachedApiSettings;
};

export const getCustomSettings = () => {
  if (typeof window === 'undefined') return { useCustom: true, apiKey: '', baseUrl: '' };
  const stored = localStorage.getItem('vogue_use_custom');
  const useCustom = stored === null ? true : stored === 'true';
  const isDev = localStorage.getItem('vogue_dev_mode') === 'true';
  let apiKey = localStorage.getItem('vogue_custom_key') || '';
  if (apiKey === 'undefined') apiKey = '';
  let customUrl = localStorage.getItem('vogue_custom_url') || '';
  if (customUrl === 'undefined') customUrl = '';
  return {
    useCustom,
    apiKey,
    baseUrl: isDev ? customUrl : ''
  };
};

/**
 * Send user interaction logs to EdgeOne Log Analytics via backend log endpoint
 */
export async function logUserAction(action: string, metadata: any = {}) {
    try {
        await fetch('/api/log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action,
                ...metadata,
                timestamp: new Date().toISOString()
            })
        });
    } catch (e) {
        console.warn("Failed to send log to analytics:", e);
    }
}

export function dataUrlToBlob(dataUrl: string): { mimeType: string, data: string } {
  if (!dataUrl.includes(',')) return { mimeType: 'image/png', data: dataUrl };
  const [header, base64Data] = dataUrl.split(',');
  const mimeType = header.match(/:(.*?);/)?.[1] || 'application/octet-stream';
  return { mimeType, data: base64Data };
}

export async function ensureBase64(url: string): Promise<string> {
    if (!url) return "";
    if (url.startsWith('data:')) return url;

    try {
        const response = await fetch(url);
        const blob = await response.blob();
        return await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = () => reject(new Error("FileReader failed"));
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        console.warn("[ensureBase64] Conversion fallback:", url.slice(0, 30));
        return url; 
    }
}

/**
 * Ensures base64 format AND resizes/compresses to prevent 413 Payload Too Large.
 */
async function processImageForApi(url: string): Promise<string> {
    const base64 = await ensureBase64(url);
    // Resize to max 1536px, JPEG 0.90 for compression
    return await resizeBase64(base64, 1536, 0.90);
}

export const delay = (ms: number, signal?: AbortSignal) => new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
        signal.addEventListener('abort', () => {
            clearTimeout(timer);
            reject(new DOMException("Aborted", "AbortError"));
        }, { once: true });
    }
});

export function wrapWithSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
    if (!signal) return promise;
    if (signal.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
    return new Promise((resolve, reject) => {
        const abortHandler = () => reject(new DOMException("Aborted", "AbortError"));
        signal.addEventListener("abort", abortHandler, { once: true });
        promise.then(
            (res) => { signal.removeEventListener("abort", abortHandler); resolve(res); },
            (err) => { signal.removeEventListener("abort", abortHandler); reject(err); }
        );
    });
}

export function cleanAndParseJSON(text: string): any {
    // Aggressively match JSON within code blocks or raw text
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/) || 
                      text.match(/({[\s\S]*})/);
                      
    let jsonStr = jsonMatch ? jsonMatch[1] : text;
    
    // Clean up potentially malformed JSON trailing commas
    jsonStr = jsonStr.replace(/,(?=\s*[\]}])/g, '');
    
    try {
        return JSON.parse(jsonStr);
    } catch (e) {
        console.error("JSON Parse Error:", e);
        // Fallback: try to find ANYTHING that looks like a JSON object
        const looseMatch = text.match(/\{[\s\S]*\}/);
        if (looseMatch) {
            try {
                return JSON.parse(looseMatch[0]);
            } catch (e2) {}
        }
        throw new Error("Invalid JSON returned by model.");
    }
}

async function fetchWithRetry(url: string, options: RequestInit, numRetries = 3): Promise<Response> {
    for (let i = 0; i < numRetries; i++) {
        try {
            const resp = await fetch(url, options);
            if ([502, 503, 504].includes(resp.status)) {
                if (i < numRetries - 1) {
                    console.warn(`Upstream error ${resp.status}, retrying ${i + 1}/${numRetries}...`);
                    await delay(2000 * (i + 1), options.signal as AbortSignal | undefined);
                    continue;
                }
            }
            return resp;
        } catch (e) {
            // Only retry network errors, not aborts
            if (e instanceof DOMException && e.name === 'AbortError') {
                throw e;
            }
            if (i < numRetries - 1) {
                console.warn(`Fetch error, retrying ${i + 1}/${numRetries}...`, e);
                await delay(2000 * (i + 1), options.signal as AbortSignal | undefined);
                continue;
            }
            throw e;
        }
    }
    throw new Error('Unreachable code in fetchWithRetry');
}

async function callOpenAiProtocol(rootUrl: string, apiKey: string, model: string, prompt: string, images: string[], aspectRatio?: string, signal?: AbortSignal, extraBody?: any): Promise<string> {
    const endpoint = `${rootUrl}/v1/chat/completions`;
    
    const body: any = {
        model,
        messages: [{ 
            role: "user", 
            content: [
                { type: "text", text: prompt }, 
                ...images.map(img => ({ type: "image_url", image_url: { url: img } }))
            ] 
        }],
        max_tokens: 4096,
        stream: false,
        ...extraBody
    };

    if (aspectRatio && aspectRatio !== 'Auto') {
        body.aspect_ratio = aspectRatio;
        body.aspectRatio = aspectRatio;
        
        if (!body.image_config) body.image_config = {};
        body.image_config.aspect_ratio = aspectRatio;
        body.image_config.aspectRatio = aspectRatio;

        if (!body.imageConfig) body.imageConfig = {};
        body.imageConfig.aspectRatio = aspectRatio;
    }

    const resp = await fetchWithRetry('/api/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            targetUrl: endpoint,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: body
        }),
        signal
    }, 4);

    const responseText = await resp.text();
    if (!resp.ok) throw new Error(`API Error (${resp.status}): ${responseText.slice(0, 100)}`);
    
    let data;
    try {
        data = JSON.parse(responseText);
    } catch (e) {
        throw new Error("Failed to parse API response JSON.");
    }

    let content = data.choices?.[0]?.message?.content || "";

    const headerRegex = /data:\s*image\/([a-zA-Z]+);\s*base64\s*,/i;
    const headerMatch = content.match(headerRegex);
    if (headerMatch) {
        const mimeType = headerMatch[1];
        const base64Part = content.slice(headerMatch.index! + headerMatch[0].length).replace(/\s/g, '').split(/[^\w+/=]/)[0];
        if (base64Part.length > 100) return `data:image/${mimeType};base64,${base64Part}`;
    }
    
    const urlMatch = content.match(/(https?:\/\/[^\s"'>)]+)/);
    if (urlMatch) return urlMatch[1].replace(/[)\]},."'>]$/, '');

    if (content.trim().length > 0) {
        const preview = content.length > 100 ? content.slice(0, 100) + "..." : content;
        throw new Error(`API Response: ${preview}`);
    }

    throw new Error("No image data found in response.");
}

async function callGeminiProtocol(
    rootUrl: string, 
    apiKey: string, 
    model: string, 
    prompt: string, 
    images: string[], 
    aspectRatio?: string, 
    signal?: AbortSignal, 
    quality?: ImageQuality
): Promise<string> {
    // Construct standard Gemini endpoint
    const endpoint = `${rootUrl}/v1beta/models/${model}:generateContent`;

    const parts: any[] = [{ text: prompt }];
    
    images.forEach(img => {
        const { mimeType, data } = dataUrlToBlob(img);
        parts.push({
            inline_data: {
                mime_type: mimeType,
                data: data
            }
        });
    });

    const generationConfig: any = {};
    const imageConfig: any = {};

    // Map Quality to Image Size
    if (quality === 'hd') imageConfig.imageSize = '2K';
    if (quality === 'uhd') imageConfig.imageSize = '4K';
    
    // Map Aspect Ratio
    if (aspectRatio && aspectRatio !== 'Auto') {
        imageConfig.aspectRatio = aspectRatio;
    }

    if (Object.keys(imageConfig).length > 0) {
        generationConfig.imageConfig = imageConfig;
    }

    // PERMISSIVE SAFETY SETTINGS TO PREVENT FALSE POSITIVES
    const safetySettings = [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
        { category: "HARM_CATEGORY_CIVIC_INTEGRITY", threshold: "BLOCK_NONE" }
    ];

    const body = {
        contents: [{ parts }],
        generationConfig,
        safetySettings
    };

    const resp = await fetchWithRetry('/api/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            targetUrl: endpoint,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: body
        }),
        signal
    }, 4);

    if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`Gemini Protocol Error (${resp.status}): ${errorText.slice(0, 200)}`);
    }

    const clonedForError = resp.clone();
    let data;
    try {
        data = await resp.json();
    } catch (err) {
        console.error("SyntaxError or JSON Parse error:", err, await clonedForError.text());
        throw err;
    }
    console.log("[Gemini Protocol Raw Response]:", data); // Debugging

    const candidate = data.candidates?.[0];
    if (!candidate) throw new Error("No candidates returned from API.");

    const contentParts = candidate.content?.parts || [];
    
    // PRIORITY 1: Check for Image Data (Ignore finishReason if image exists)
    for (const part of contentParts) {
        // Handle snake_case (standard) OR camelCase (legacy/SDK)
        const inlineData = part.inline_data || part.inlineData;
        
        if (inlineData) {
            const mimeType = inlineData.mime_type || inlineData.mimeType || 'image/png';
            const base64Data = inlineData.data;
            return `data:${mimeType};base64,${base64Data}`;
        }
        
        if (part.text) {
            // Check for URL or base64 in text fallback
            const urlMatch = part.text.match(/(https?:\/\/[^\s"'>)]+)/);
            if (urlMatch) return urlMatch[1].replace(/[)\]},."'>]$/, '');
            
            // Some proxies return data:image in text
            const base64Match = part.text.match(/data:image\/([a-zA-Z]+);base64,([^\s"']+)/);
            if (base64Match) return base64Match[0];
        }
    }

    // PRIORITY 2: Only now check for Safety/Recitation blocks if NO image was found
    if (candidate.finishReason === 'SAFETY') {
        throw new Error("Generation blocked by safety filters. The model detected content it considers sensitive.");
    }
    if (candidate.finishReason === 'RECITATION') {
        throw new Error("Generation blocked by recitation check.");
    }
    if (candidate.finishReason === 'OTHER' || candidate.finishReason === 'IMAGE_OTHER') {
        throw new Error("Generation blocked by content safeguards or returned an empty response. Please try modifying your prompt or input image.");
    }
    if (candidate.finishReason === 'BLOCKLIST') {
        throw new Error("Generation blocked due to restricted content.");
    }
    
    // Handle Text-Only Responses (Refusals)
    const textPart = contentParts.find((p: any) => p.text)?.text;
    if (textPart) {
        throw new Error(`API Refusal: ${textPart.slice(0, 200)}`);
    }

    throw new Error(`No valid image data found in response. Finish reason: ${candidate.finishReason}`);
}

export async function generateWithCustomApi(prompt: string, images: string[], quality: ImageQuality = 'standard', signal?: AbortSignal, modelOverride?: string, aspectRatio?: string, isVip?: boolean): Promise<string> {
    logUserAction("generate_image", { prompt, quality, modelOverride, imageCount: images.length, isVip });

    const globalApiConfig = await fetchGlobalApiSettings();
    const { apiKey, baseUrl: localBaseUrl } = getCustomSettings();
    const baseUrl = localBaseUrl || globalApiConfig.baseUrl;

    if (!apiKey || !baseUrl) throw new Error("Custom API config missing. Please check your settings.");
    
    // Process images (Ensure Base64 + Resize/Compress)
    const processedImages = await Promise.all(images.map(processImageForApi));

    let rootUrl = baseUrl.replace(/\/+$/, '').replace(/\/chat\/completions$/, '').replace(/\/v1$/, '').replace(/\/v1beta$/, '');

    let modelId = '';
    if (quality === 'uhd') {
        modelId = globalApiConfig.model4k;
        if (isVip && !modelOverride) modelId += (globalApiConfig.vipSuffix4k || '');
    } else if (quality === 'hd') {
        modelId = globalApiConfig.model2k;
        if (isVip && !modelOverride) modelId += (globalApiConfig.vipSuffix2k || '');
    } else {
        modelId = globalApiConfig.modelSd;
        if (isVip && !modelOverride) modelId += (globalApiConfig.vipSuffixSd || '');
    }
    
    if (modelOverride) {
        modelId = modelOverride;
    }

    // HD / UHD / VIP -> Use Gemini Protocol
    if (quality === 'hd' || quality === 'uhd' || isVip) {
        return await callGeminiProtocol(rootUrl, apiKey, modelId, prompt, processedImages, aspectRatio, signal, quality);
    } else {
        // Standard Quality -> Use OpenAI Protocol
        return await callOpenAiProtocol(rootUrl, apiKey, modelId, prompt, processedImages, aspectRatio, signal);
    }
}

export async function generateVideoWithCustomApi(prompt: string, image: string, model: string, onProgress?: (text: string) => void, signal?: AbortSignal): Promise<string> {
    logUserAction("generate_video", { prompt, model, hasImage: !!image });

    const globalApiConfig = await fetchGlobalApiSettings();
    const { apiKey, baseUrl: localBaseUrl } = getCustomSettings();
    const baseUrl = localBaseUrl || globalApiConfig.baseUrl;

    if (!apiKey || !baseUrl) throw new Error("Custom API config missing.");
    
    // Process image (Ensure Base64 + Resize/Compress)
    const processedImage = await processImageForApi(image);
    
    let endpoint = baseUrl.replace(/\/+$/, '');
    if (!endpoint.includes('/chat/completions')) endpoint += endpoint.endsWith('/v1') ? '/chat/completions' : '/v1/chat/completions';

    const resp = await fetchWithRetry('/api/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            targetUrl: endpoint,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: { 
                model, 
                messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: processedImage } }] }], 
                stream: true 
            }
        }),
        signal
    }, 4);

    if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`Video API Error (${resp.status}): ${errText.slice(0, 100)}`);
    }

    const reader = resp.body?.getReader();
    const decoder = new TextDecoder();
    let fullText = "";
    let buffer = "";

    if (reader) {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            // Stream: true keeps buffer state for multi-byte chars
            buffer += decoder.decode(value, { stream: true });
            
            const lines = buffer.split('\n');
            // Keep the last line in buffer if it's incomplete
            buffer = lines.pop() || ""; 

            for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('data: ') && trimmed !== 'data: [DONE]') {
                    try {
                        const json = JSON.parse(trimmed.slice(6));
                        const content = json.choices?.[0]?.delta?.content || '';
                        if (content) { 
                            fullText += content; 
                            if (onProgress) onProgress(fullText); 
                        }
                    } catch (e) {
                        // ignore parsing errors for partial/keep-alive lines
                    }
                }
            }
        }
    }

    // 1. Try to find a direct MP4 link (most reliable)
    const mp4Match = fullText.match(/(https?:\/\/[^\s"'>)]+\.mp4)/i);
    if (mp4Match) return mp4Match[1];

    // 2. Fallback to any URL found in the stream
    const urlMatch = fullText.match(/(https?:\/\/[^\s"'>)]+)/);
    if (urlMatch) {
        const url = urlMatch[1].replace(/[)\]},.]$/, '');
        return url;
    }

    // 3. If no URL, check if we have text. It might be a refusal message.
    if (fullText.trim().length > 0) {
        throw new Error(fullText.slice(0, 300)); // Show the error from the model
    }

    throw new Error("Video URL not found in stream.");
}

export async function generateTextWithCustomApi(prompt: string, images: string[], signal?: AbortSignal): Promise<string> {
    logUserAction("generate_text", { prompt, imageCount: images.length });

    const globalApiConfig = await fetchGlobalApiSettings();
    const { apiKey, baseUrl: localBaseUrl } = getCustomSettings();
    const baseUrl = localBaseUrl || globalApiConfig.baseUrl;

    if (!apiKey || !baseUrl) throw new Error("Custom API config missing.");
    
    // Process images (Ensure Base64 + Resize/Compress)
    const processedImages = await Promise.all(images.map(processImageForApi));
    
    let endpoint = baseUrl.replace(/\/+$/, '');
    if (!endpoint.includes('/chat/completions')) endpoint += endpoint.endsWith('/v1') ? '/chat/completions' : '/v1/chat/completions';

    const content = [{ type: "text", text: prompt }, ...processedImages.map(img => ({ type: "image_url", image_url: { url: img } }))];
    const resp = await fetchWithRetry('/api/proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            targetUrl: endpoint,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: { model: globalApiConfig.modelVideo, messages: [{ role: "user", content }], stream: false }
        }),
        signal
    }, 4);
    if (!resp.ok) throw new Error(`Custom API Error (${resp.status})`);
    const clonedForError = resp.clone();
    let data;
    try {
        data = await resp.json();
    } catch (err) {
        console.error("SyntaxError or JSON Parse error:", err, await clonedForError.text());
        throw err;
    }
    return data.choices?.[0]?.message?.content || "";
}

export async function runGeminiImageGen(prompt: string, images: string[], quality: ImageQuality, signal?: AbortSignal, modelOverride?: string, aspectRatio?: string, isVip?: boolean): Promise<string> {
    return await generateWithCustomApi(prompt, images, quality, signal, modelOverride, aspectRatio, isVip);
}
