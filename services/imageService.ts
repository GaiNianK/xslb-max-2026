
import { 
    ImageQuality, 
    TryOnCategory, 
    TryOnLightingType, 
    TryOnViewpoint, 
    PoseType, 
    LightingType, 
    AIModelParams, 
    ProductReshootParams, 
    ProductPosterParams 
} from "../types";
import { 
    constructFaceSwapPrompt, 
    constructTryOnPrompt, 
    constructPoseChangePrompt, 
    constructBackgroundChangePrompt, 
    constructAIModelPrompt, 
    constructMaterialTransferPrompt, 
    constructUpscalePrompt, 
    constructProductExtractionPrompt, 
    constructProductReshootPrompt, 
    constructProductPosterPrompt, 
    constructTextToImagePrompt, 
    constructImageEditPrompt
} from "./prompts";
import { runGeminiImageGen, delay } from "./apiClient";
import { sliceGridImage } from "../utils/canvasUtils"; 

export const BATCH_STAGGER_DELAY = 1000;

export const generateFaceSwap = async (
    targetBodyImage: string,
    sourceFaceImage: string,
    count: number = 1,
    quality: ImageQuality = 'standard',
    maskImage?: string | null,
    signal?: AbortSignal,
    isVip?: boolean,
    aspectRatio?: string, 
    onImageGenerated?: (url: string) => void
): Promise<string[]> => {
    let lastError: any = null;
    const hasMask = !!maskImage;
    const prompt = constructFaceSwapPrompt(quality, hasMask);
    
    const images = [sourceFaceImage, targetBodyImage];
    if (maskImage) images.push(maskImage);

    try {
        const promises = Array(count).fill(null).map(async (_, index) => {
            if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
            try {
                const result = await runGeminiImageGen(prompt, images, quality, signal, undefined, aspectRatio, isVip);
                if (result && onImageGenerated) onImageGenerated(result);
                return result;
            } catch (e) {
                if (e instanceof DOMException && e.name === 'AbortError') throw e;
                lastError = e;
                return null;
            }
        });

        const results = await Promise.all(promises);
        const validResults = results.filter((res): res is string => res !== null);
        
        if (validResults.length === 0) {
            if (lastError) throw lastError;
            throw new Error("No face swap images were generated.");
        }
        return validResults;
    } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        console.error("Error generating face swap:", error);
        throw error;
    }
};

export const generateTryOn = async (
    personImage: string,
    garmentImages: string[],
    category: TryOnCategory,
    count: number,
    maskImage: string | null,
    lighting: TryOnLightingType | null,
    quality: ImageQuality,
    views: TryOnViewpoint[],
    signal?: AbortSignal,
    isVip?: boolean,
    aspectRatio?: string,
    onImageGenerated?: (url: string) => void,
    inputStructure: 'single' | 'general' | 'structured' = 'single'
): Promise<string[]> => {
    const images = [personImage, ...garmentImages];
    if (maskImage) images.push(maskImage);

    let lastError: any = null;
    try {
        const promises = Array(count).fill(null).map(async (_, index) => {
            if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
            
            // Determine specific view for this iteration if views are provided
            let specificView: TryOnViewpoint | undefined;
            if (views && views.length > 0) {
                // Map index to view (cycling if count > views.length)
                specificView = views[index % views.length];
            }

            const specificPrompt = constructTryOnPrompt(
                category, 
                lighting, 
                quality, 
                specificView ? [specificView] : undefined,
                inputStructure
            );

            try {
                const result = await runGeminiImageGen(specificPrompt, images, quality, signal, undefined, aspectRatio, isVip);
                if (onImageGenerated) onImageGenerated(result);
                return result;
            } catch (e: any) {
                if (e && e.name === 'AbortError') throw e;
                if (e && e.message && e.message.includes('aborted')) throw e;
                lastError = e;
                return null;
            }
        });

        const results = await Promise.all(promises);
        const validResults = results.filter((res): res is string => res !== null);
        if (validResults.length === 0) {
            if (lastError) throw lastError;
            throw new Error("No images were generated.");
        }
        return validResults;
    } catch (e: any) {
        if (e && e.name === 'AbortError') throw e;
        if (e && e.message && e.message.includes('aborted')) {
            const abortErr = new DOMException('Cancelled', 'AbortError');
            throw abortErr;
        }
        console.error("Try-on generation failed", e);
        throw e;
    }
};

export const generatePoseChange = async (
    personImage: string,
    targetPose: string | PoseType | PoseType[],
    count: number,
    quality: ImageQuality,
    signal?: AbortSignal,
    isVip?: boolean,
    poseRefImage?: string | null,
    isCompositionRefMode?: boolean,
    faceRefImage?: string | null,
    onImageGenerated?: (url: string) => void
): Promise<string[]> => {
    const images = [personImage];
    if (poseRefImage) images.push(poseRefImage);
    if (faceRefImage) images.push(faceRefImage);

    let lastError: any = null;
    try {
        const promises = Array(count).fill(null).map(async (_, index) => {
            if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
            
            let specificPose = targetPose;
            if (Array.isArray(targetPose)) {
                specificPose = targetPose[index % targetPose.length];
            }

            const prompt = constructPoseChangePrompt(
                specificPose as string, 
                quality, 
                isCompositionRefMode, 
                !!faceRefImage
            );

            try {
                const result = await runGeminiImageGen(prompt, images, quality, signal, undefined, undefined, isVip);
                if (onImageGenerated) onImageGenerated(result);
                return result;
            } catch (e: any) {
                if (e && e.name === 'AbortError') throw e;
                if (e && e.message && e.message.includes('aborted')) throw e;
                lastError = e;
                return null;
            }
        });

        const results = await Promise.all(promises);
        const validResults = results.filter((res): res is string => res !== null);
        if (validResults.length === 0) {
            if (lastError) throw lastError;
            throw new Error("No images were generated.");
        }
        return validResults;
    } catch (e: any) {
        if (e && e.name === 'AbortError') throw e;
        if (e && e.message && e.message.includes('aborted')) {
            const abortErr = new DOMException('Cancelled', 'AbortError');
            throw abortErr;
        }
        console.error("Pose change failed", e);
        throw e;
    }
};

export const generateBackgroundChange = async (
    personImage: string,
    backgroundInput: string, 
    isPreset: boolean, 
    lighting: LightingType,
    count: number,
    quality: ImageQuality,
    signal?: AbortSignal,
    isVip?: boolean,
    onImageGenerated?: (url: string) => void
): Promise<string[]> => {
    const images = [personImage];
    const bgPrompt = isPreset ? backgroundInput : undefined;
    if (!isPreset) {
        images.push(backgroundInput);
    }

    const prompt = constructBackgroundChangePrompt(bgPrompt, lighting, quality);

    let lastError: any = null;
    try {
        const promises = Array(count).fill(null).map(async (_, index) => {
            if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
            
            try {
                const result = await runGeminiImageGen(prompt, images, quality, signal, undefined, undefined, isVip);
                if (onImageGenerated) onImageGenerated(result);
                return result;
            } catch (e: any) {
                if (e && e.name === 'AbortError') throw e;
                if (e && e.message && e.message.includes('aborted')) throw e;
                lastError = e;
                return null;
            }
        });

        const results = await Promise.all(promises);
        const validResults = results.filter((res): res is string => res !== null);
        if (validResults.length === 0) {
            if (lastError) throw lastError;
            throw new Error("No images were generated.");
        }
        return validResults;
    } catch (e: any) {
        if (e && e.name === 'AbortError') throw e;
        if (e && e.message && e.message.includes('aborted')) {
            const abortErr = new DOMException('Cancelled', 'AbortError');
            throw abortErr;
        }
        console.error("Background change failed", e);
        throw e;
    }
};

export const generateAIModelImage = async (
    garmentInput: string | string[], 
    params: AIModelParams,
    count: number,
    quality: ImageQuality,
    signal?: AbortSignal,
    faceRefImage?: string | null,
    poseRefImage?: string | null,
    isMannequinMode?: boolean,
    isVip?: boolean,
    onImageGenerated?: (url: string) => void,
    isMultiViewMode?: boolean, 
    views?: TryOnViewpoint[] 
): Promise<string[]> => {
    let images: string[] = [];
    
    if (Array.isArray(garmentInput)) {
        images = [...garmentInput];
    } else {
        images = [garmentInput];
    }

    if (faceRefImage) images.push(faceRefImage);
    if (poseRefImage) images.push(poseRefImage);

    try {
        if (isMultiViewMode) {
            // === CONSISTENCY MODE: GENERATE 2x2 GRID IN ONE SHOT ===
            const prompt = constructAIModelPrompt(
                params, 
                quality, 
                !!faceRefImage, 
                isMannequinMode, 
                true, 
                views, // Pass selected views here
                !!poseRefImage 
            );

            // Execute ONE API call to get the 2x2 grid
            const gridResult = await runGeminiImageGen(prompt, images, quality, signal, undefined, params.aspectRatio, isVip);
            
            // Slice the grid into 4 separate images
            const slicedImages = await sliceGridImage(gridResult);
            
            slicedImages.forEach(url => {
                if (onImageGenerated) onImageGenerated(url);
            });

            return slicedImages;

        } else {
            // === STANDARD MODE: PARALLEL GENERATION ===
            let lastError: any = null;
            const promises = Array(count).fill(null).map(async (_, index) => {
                if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
                
                // Determine specific view
                let specificView: TryOnViewpoint | undefined;
                if (views && views.length > 0) {
                    specificView = views[index % views.length];
                }

                const prompt = constructAIModelPrompt(
                    params, 
                    quality, 
                    !!faceRefImage, 
                    isMannequinMode, 
                    false, 
                    specificView ? [specificView] : undefined,
                    !!poseRefImage 
                );

                try {
                    const result = await runGeminiImageGen(prompt, images, quality, signal, undefined, params.aspectRatio, isVip);
                    if (onImageGenerated) onImageGenerated(result);
                    return result;
                } catch (e: any) {
                    if (e && e.name === 'AbortError') throw e;
                    if (e && e.message && e.message.includes('aborted')) throw e;
                    lastError = e;
                    return null;
                }
            });
            const results = await Promise.all(promises);
            const validResults = results.filter((res): res is string => res !== null);
            if (validResults.length === 0) {
                if (lastError) throw lastError;
                throw new Error("No images were generated.");
            }
            return validResults;
        }
    } catch (e: any) {
        if (e && e.name === 'AbortError') throw e;
        if (e && e.message && e.message.includes('aborted')) {
            const abortErr = new DOMException('Cancelled', 'AbortError');
            throw abortErr;
        }
        console.error("AI Model generation failed", e);
        throw e;
    }
};

export const generateMaterialTransfer = async (
    baseImage: string,
    materialImage: string,
    scale: string,
    count: number,
    quality: ImageQuality,
    maskImage: string | null,
    signal?: AbortSignal,
    isVip?: boolean,
    onImageGenerated?: (url: string) => void
): Promise<string[]> => {
    const images = [baseImage, materialImage];
    if (maskImage) images.push(maskImage);

    const prompt = constructMaterialTransferPrompt(scale, quality);

    let lastError: any = null;
    try {
        const promises = Array(count).fill(null).map(async (_, index) => {
            if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
            try {
                const result = await runGeminiImageGen(prompt, images, quality, signal, undefined, undefined, isVip);
                if (onImageGenerated) onImageGenerated(result);
                return result;
            } catch (e: any) {
                if (e && e.name === 'AbortError') throw e;
                if (e && e.message && e.message.includes('aborted')) throw e;
                lastError = e;
                return null;
            }
        });
        const results = await Promise.all(promises);
        const validResults = results.filter((res): res is string => res !== null);
        if (validResults.length === 0) {
            if (lastError) throw lastError;
            throw new Error("No images were generated.");
        }
        return validResults;
    } catch (e: any) {
        if (e && e.name === 'AbortError') throw e;
        if (e && e.message && e.message.includes('aborted')) {
            const abortErr = new DOMException('Cancelled', 'AbortError');
            throw abortErr;
        }
        console.error("Material transfer failed", e);
        throw e;
    }
};

export const generateImageEdit = async (
    baseImage: string,
    maskImage: string | null | undefined,
    referenceImages: string[],
    prompt: string,
    count: number,
    quality: ImageQuality,
    signal?: AbortSignal,
    isVip?: boolean,
    onImageGenerated?: (url: string) => void
): Promise<string[]> => {
    const images = [baseImage];
    if (maskImage) images.push(maskImage);
    images.push(...referenceImages);

    const fullPrompt = constructImageEditPrompt(prompt, !!maskImage, referenceImages.length > 0);

    let lastError: any = null;
    try {
        const promises = Array(count).fill(null).map(async (_, index) => {
            if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
            try {
                const result = await runGeminiImageGen(fullPrompt, images, quality, signal, undefined, undefined, isVip);
                if (onImageGenerated) onImageGenerated(result);
                return result;
            } catch (e: any) {
                if (e && e.name === 'AbortError') throw e;
                if (e && e.message && e.message.includes('aborted')) throw e;
                lastError = e;
                return null;
            }
        });
        const results = await Promise.all(promises);
        const validResults = results.filter((res): res is string => res !== null);
        if (validResults.length === 0) {
            if (lastError) throw lastError;
            throw new Error("No images were generated.");
        }
        // Remove duplicate URLs to prevent displaying same image multiple times
        return [...new Set(validResults)];
    } catch (e: any) {
        if (e && e.name === 'AbortError') throw e;
        if (e && e.message && e.message.includes('aborted')) {
            const abortErr = new DOMException('Cancelled', 'AbortError');
            throw abortErr;
        }
        throw e;
    }
};

export const upscaleImage = async (
    image: string,
    targetQuality: ImageQuality, 
    signal?: AbortSignal
): Promise<string> => {
    const prompt = constructUpscalePrompt(targetQuality);
    return await runGeminiImageGen(prompt, [image], targetQuality, signal, undefined, undefined, true); 
};

export const generateProductExtraction = async (
    image: string,
    promptText: string,
    quality: ImageQuality,
    signal?: AbortSignal
): Promise<string[]> => {
    const prompt = constructProductExtractionPrompt(promptText);
    const result = await runGeminiImageGen(prompt, [image], quality, signal);
    return [result];
};

export const generateProductReshoot = async (
    image: string,
    params: ProductReshootParams,
    count: number,
    quality: ImageQuality,
    signal?: AbortSignal,
    isVip?: boolean,
    onImageGenerated?: (url: string) => void
): Promise<string[]> => {
    const prompt = constructProductReshootPrompt(params);
    let lastError: any = null;
    try {
        const promises = Array(count).fill(null).map(async (_, index) => {
            if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
            try {
                const result = await runGeminiImageGen(prompt, [image], quality, signal, undefined, undefined, isVip);
                if (onImageGenerated) onImageGenerated(result);
                return result;
            } catch (e: any) {
                if (e && e.name === 'AbortError') throw e;
                if (e && e.message && e.message.includes('aborted')) throw e;
                lastError = e;
                return null;
            }
        });
        const results = await Promise.all(promises);
        const validResults = results.filter((res): res is string => res !== null);
        if (validResults.length === 0) {
            if (lastError) throw lastError;
            throw new Error("No images were generated.");
        }
        return validResults;
    } catch (e: any) {
        if (e && e.name === 'AbortError') throw e;
        if (e && e.message && e.message.includes('aborted')) {
            const abortErr = new DOMException('Cancelled', 'AbortError');
            throw abortErr;
        }
        throw e;
    }
};

export const generateProductPoster = async (
    image: string,
    visionAnalysis: string,
    params: ProductPosterParams,
    count: number,
    quality: ImageQuality,
    signal?: AbortSignal,
    isVip?: boolean,
    onImageGenerated?: (url: string) => void
): Promise<string[]> => {
    const prompt = constructProductPosterPrompt(visionAnalysis, params);
    let lastError: any = null;
    try {
        const promises = Array(count).fill(null).map(async (_, index) => {
            if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
            try {
                const result = await runGeminiImageGen(prompt, [image], quality, signal, undefined, undefined, isVip);
                if (onImageGenerated) onImageGenerated(result);
                return result;
            } catch (e: any) {
                if (e && e.name === 'AbortError') throw e;
                if (e && e.message && e.message.includes('aborted')) throw e;
                lastError = e;
                return null;
            }
        });
        const results = await Promise.all(promises);
        const validResults = results.filter((res): res is string => res !== null);
        if (validResults.length === 0) {
            if (lastError) throw lastError;
            throw new Error("No images were generated.");
        }
        return validResults;
    } catch (e: any) {
        if (e && e.name === 'AbortError') throw e;
        if (e && e.message && e.message.includes('aborted')) {
            const abortErr = new DOMException('Cancelled', 'AbortError');
            throw abortErr;
        }
        throw e;
    }
};

export const generateTextToImage = async (
    textPrompt: string,
    aspectRatio: string,
    count: number,
    quality: ImageQuality,
    signal?: AbortSignal,
    isVip?: boolean,
    onImageGenerated?: (url: string) => void
): Promise<string[]> => {
    const prompt = constructTextToImagePrompt(textPrompt, aspectRatio);
    let lastError: any = null;
    try {
        const promises = Array(count).fill(null).map(async (_, index) => {
            if (index > 0) await delay(index * BATCH_STAGGER_DELAY, signal);
            try {
                const result = await runGeminiImageGen(prompt, [], quality, signal, undefined, aspectRatio, isVip);
                if (onImageGenerated) onImageGenerated(result);
                return result;
            } catch (e: any) {
                if (e && e.name === 'AbortError') throw e;
                if (e && e.message && e.message.includes('aborted')) throw e;
                lastError = e;
                return null;
            }
        });
        const results = await Promise.all(promises);
        const validResults = results.filter((res): res is string => res !== null);
        if (validResults.length === 0) {
            if (lastError) throw lastError;
            throw new Error("No images were generated.");
        }
        return validResults;
    } catch (e: any) {
        if (e && e.name === 'AbortError') throw e;
        if (e && e.message && e.message.includes('aborted')) {
            const abortErr = new DOMException('Cancelled', 'AbortError');
            throw abortErr;
        }
        throw e;
    }
};
