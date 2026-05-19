
import { ImageQuality, AIModelParams, TryOnCategory, TryOnLightingType, PoseType, LightingType, TryOnViewpoint, ProductReshootParams, ProductPosterParams } from '../types';

export const constructFaceSwapPrompt = (
    quality: ImageQuality,
    hasMask: boolean = false
): string => {
    let prompt = `[Task: Professional Face Inpainting & Identity Transfer]
    Role: Expert VFX Compositor.
    
    INPUT IMAGES:
    1. REFERENCE FACE (Source): The identity to transfer (Facial Features, Skin Tone).
    2. TARGET IMAGE (Base): The photo to be edited (Scene, Body, Head Shape).`;
    
    if (hasMask) {
        prompt += `\n    3. INPAINT MASK: White area defines the face region to replace on Image 2.`;
    }

    prompt += `\n\nOPERATION:
    Inpaint the face of the TARGET IMAGE (Image 2) with the features of the REFERENCE FACE (Image 1).`;

    if (hasMask) {
        prompt += `\n- **STRICT MASK ADHERENCE**: You MUST ONLY modify pixels within the provided INPAINT MASK on Image 2. Do NOT touch the hair, neck, or background outside the mask.`;
    } else {
        prompt += `\n- **REGION OF INTEREST**: Automatically detect the facial region of the Target (Image 2). Do not alter surrounding hair or accessories.`;
    }

    prompt += `\n\nCRITICAL GEOMETRY RULES (To prevent "Big Head" syndrome):
    1. **SCALE PRESERVATION**: The new face MUST fit exactly into the original face area of the Target (Image 2).
    2. **ANATOMICAL ALIGNMENT**: Align the eyes, nose, and mouth to the Target's original skull structure.
    3. **FEATURE SCALING**: If the Reference Face (Image 1) is close-up/large, **SCALE DOWN** the features to match the Target's head size. Do NOT expand the Target's head.
    
    AESTHETIC GUIDELINES:
    - **Lighting**: Match the Target's lighting direction, intensity, and color temperature.
    - **Skin Texture**: Blend skin texture seamlessly. Retain the Target's skin grain if high resolution.
    - **Expression**: Adapt the Reference features to match the Target's expression if needed for a natural fit.

    Output: A seamless, photorealistic edit of Image 2. Quality: ${quality}.`;

    return prompt;
};

const VIEW_DESCRIPTIONS: Record<TryOnViewpoint, string> = {
    front: "FRONT VIEW. Full body, facing camera.",
    side: "SIDE VIEW. 90 degree profile of the full body.",
    back: "BACK VIEW. 180 degree rotation, showing the back of the outfit and hair.",
    detail: "MACRO DETAIL ZOOM. **MUST SHOW GARMENT ON BODY**. Close-up on the fabric texture, buttons, and stitching interacting with the model's form. STRICTLY PROHIBITED to show flat lay. MUST BE WORN.",
    threeQuarter: "3/4 ANGLE VIEW. The model is turned 45 degrees to the side. Show front and side details.",
    backSide: "REAR 3/4 VIEW. View from behind at a 45 degree angle. Show the back of the garment and side profile.",
    turning: "DYNAMIC TURNING POSE. The model is in motion, turning their body or looking back over the shoulder. Capture the flow of the garment.",
    portrait: "HEADSHOT PORTRAIT. Focus on face, shoulders, and neckline.",
    upperBody: "WAIST-UP SHOT. Focus on the upper garment fit.",
    lowerBody: "LOWER BODY SHOT. Focus on trousers/skirt and shoes.",
    walking: "DYNAMIC WALKING POSE. Model in motion.",
};

export const constructTryOnPrompt = (
    category: TryOnCategory, 
    lighting: TryOnLightingType | null, 
    quality: ImageQuality, 
    views?: TryOnViewpoint[],
    inputStructure: 'single' | 'general' | 'structured' = 'single'
): string => {
    let viewInstruction = "";
    // Default strict pose instruction
    let poseInstruction = `5. **EXTREME POSE ADHERENCE**: 
    - The output image MUST align pixel-perfectly with Image 1 (Model) in terms of body posture, limb angles, head tilt, and hand placement.
    - Do NOT rotate the body. Do NOT change the camera angle.
    - If the model is standing/sitting/leaning in Image 1, the result must be identical.`;

    // View Output Logic (Only overrides strict pose if explicit view rotation is requested)
    if (views && views.length > 0) {
        const view = views[0];
        
        viewInstruction = `STRICT VIEW ANGLE: ${VIEW_DESCRIPTIONS[view] || view}`;
        
        if (view === 'front') {
            viewInstruction = "STRICT VIEW ANGLE: FRONT VIEW.";
            poseInstruction = "5. **STRICT POSE MATCHING**: The output pose must match the input image EXACTLY. Do not change hand positions, head tilt, or leg stance.";
        }
        else if (view === 'side') {
            viewInstruction = "STRICT VIEW ANGLE: SIDE PROFILE (90 degree camera rotation).";
            poseInstruction = `5. **3D POSE CONSISTENCY (FROZEN SUBJECT)**: 
            - Imagine the subject is FROZEN in the exact pose from the input image.
            - Rotate the CAMERA 90 degrees to the side.
            - PRESERVE LIMB GEOMETRY: If the model's arm is bent in the input, it MUST be bent in the side view. If one leg is forward, it must remain forward.
            - Do NOT reset the model to a standing straight pose. Keep the dynamic posture of the original.`;
        }
        else if (view === 'back') {
            viewInstruction = "STRICT VIEW ANGLE: BACK VIEW (180 degree camera rotation).";
            poseInstruction = `5. **3D POSE CONSISTENCY (FROZEN SUBJECT)**:
            - Imagine the subject is FROZEN in the exact pose from the input image.
            - Rotate the CAMERA 180 degrees to view the BACK of the subject.
            - PRESERVE LIMB GEOMETRY: If the model has hands on hips in the input, show the elbows protruding from the back view. If legs are crossed, show them crossed from behind.
            - Show the back of the hair/head.
            - Do NOT reset the model to a neutral standing pose. The posture (leaning, walking, sitting) must match the input.`;
        }
        else if (view === 'threeQuarter') {
            poseInstruction = `5. **3D POSE CONSISTENCY (45° ROTATION)**:
            - Imagine the subject is FROZEN. Rotate CAMERA 45 degrees to a 3/4 view.
            - Show both front and side details of the garment.
            - PRESERVE LIMB GEOMETRY from input image relative to rotation.`;
        }
        else if (view === 'backSide') {
            poseInstruction = `5. **3D POSE CONSISTENCY (135° ROTATION)**:
            - Imagine the subject is FROZEN. Rotate CAMERA 135 degrees to see the back-side.
            - Focus on the back details and side profile.
            - PRESERVE LIMB GEOMETRY from input image relative to rotation.`;
        }
        else if (view === 'turning') {
            poseInstruction = `5. **DYNAMIC ACTION**:
            - The model should be performing a turning motion.
            - Garments (Skirts/Hair) should show motion blur or flow consistent with turning.
            - Head looking back or towards turn direction.
            - PRESERVE IDENTITY from Image 1.`;
        }
        else if (view === 'walking') {
            poseInstruction = `5. **DYNAMIC ACTION**:
            - The model should be walking towards or across the camera.
            - Legs in stride. Garment flowing with movement.
            - PRESERVE IDENTITY and BODY TYPE from Image 1.`;
        }
        else if (view === 'detail') {
            viewInstruction = "STRICT VIEW: EXTREME MACRO CLOSE-UP. The camera MUST be positioned very close to the garment surface to show texture.";
            poseInstruction = `5. **MACRO TEXTURE FOCUS (ZOOM IN)**:
            - **COMPOSITION**: Zoom in significantly on the main part of the garment. The garment should occupy 90% of the image frame.
            - **CROP**: CROP OUT the model's head and feet. Focus strictly on the garment's material qualities.
            - **DETAILS**: Highlight the fabric weave, stitching quality, buttons, and patterns in high definition.
            - Do NOT generate a standard full-body shot. This MUST be a detail reference shot.`;
        }
        else if (view === 'portrait' || view === 'upperBody' || view === 'lowerBody') {
             poseInstruction = `5. **ZOOM & CROP**:
            - Maintain the pose from Image 1 but ZOOM IN significantly to the target area (${view}).
            - Do not generate full body if not requested.
            - Focus on high resolution texture and details.`;
        }
    }

    // Input Structure Logic
    let inputContextInstruction = "";
    if (inputStructure === 'structured') {
        inputContextInstruction = `
        INPUT IMAGE MAPPING (3D STRUCTURE):
        - **Image 1 (Model): MASTER REFERENCE for POSE, BODY SHAPE, and IDENTITY.**
        - Image 2 (Garment 1): FRONT VIEW Reference. Use for general shape and front details.
        - Image 3 (Garment 2): BACK VIEW Reference. Use if generating back view or 360 rotation.
        - Image 4 (Garment 3): DETAIL Reference. Use for buttons, stitching, labels.
        - Image 5 (Garment 4): TEXTURE/FABRIC Reference. Use for material accuracy.
        
        INSTRUCTION: Reconstruct the full 3D geometry of the garment from these views and wrap it onto the model (Image 1).
        CRITICAL: Do NOT copy the pose from Garment images (Images 2-5). Only use Image 1 for pose.`;
    } else if (inputStructure === 'general') {
        inputContextInstruction = `
        INPUT IMAGE CONTEXT:
        - **Image 1 (Model): MASTER REFERENCE for POSE, BODY SHAPE, and IDENTITY.**
        - Image 2 (Main Garment): Primary visual reference for the clothing item.
        - Remaining Images: Supplemental references for TEXTURE and STYLE only.
        
        INSTRUCTION: Combine features from all garment reference images to understand the texture, lighting behavior, and fit.
        CRITICAL: The supplemental images might show the garment on a hanger or a different model. IGNORE the pose in supplemental images. ONLY use the pose from Image 1.`;
    } else {
        // Single Input Case
        inputContextInstruction = `
        INPUT IMAGE CONTEXT:
        - **Image 1 (Model): MASTER REFERENCE for POSE, BODY SHAPE, and IDENTITY.**
        - Image 2 (Garment): Visual reference for the clothing item.
        
        INSTRUCTION: Dress the model (Image 1) in the garment (Image 2).
        CRITICAL: Do NOT change the model's pose to match the garment image. Keep Image 1's pose frozen.`;
    }

    return `[Task: Virtual Try-On]
    Category: ${category}.
    Lighting: ${lighting || 'Natural'}.
    Output Quality: ${quality}.
    ${viewInstruction ? `\n**${viewInstruction}**` : ''}
    ${inputContextInstruction ? `\n${inputContextInstruction}` : ''}
    
    Instructions:
    1. **CRITICAL: PRESERVE IDENTITY.** The face and head shape must match Image 1.
    2. **CRITICAL: MASTER POSE.** The generated image must have the EXACT SAME pose as Image 1.
       - Hand positions (fingers, arms) must not move.
       - Head tilt and gaze direction must be identical to Image 1.
       - Leg stance must be identical to Image 1.
    3. Generate a photorealistic image of the model wearing the provided garment.
    4. Maintain the model's body shape and proportions exactly.
    5. Ensure the garment fits naturally with realistic fabric physics matching the pose.
    ${poseInstruction}
    `;
};

export const constructPoseChangePrompt = (
    targetPose: string, 
    quality: ImageQuality, 
    isCompositionRefMode?: boolean, 
    isFaceRefMode?: boolean
): string => {
    return `[Task: Pose Transfer]
    Target Pose: ${targetPose}.
    Quality: ${quality}.
    ${isCompositionRefMode ? 'Note: Use the provided composition reference for layout.' : ''}
    ${isFaceRefMode ? 'Note: Preserve facial identity from the face reference image.' : ''}
    
    Instructions:
    Re-generate the person from the input image in the new target pose.
    Keep the outfit, hairstyle, and background consistent where possible, or adapt naturally to the new pose.`;
};

export const constructBackgroundChangePrompt = (
    backgroundPrompt: string | undefined, 
    lighting: LightingType, 
    quality: ImageQuality
): string => {
    return `[Task: Background Replacement]
    New Background: ${backgroundPrompt || 'Use the provided background reference image'}.
    Lighting Style: ${lighting}.
    Quality: ${quality}.
    
    Instructions:
    Composite the subject into the new background.
    Adjust the subject's lighting and shadows to match the new environment perfectly.`;
};

export const constructAIModelPrompt = (
    params: AIModelParams, 
    quality: ImageQuality, 
    isFaceRefMode?: boolean, 
    isMannequinMode?: boolean,
    isMultiViewMode?: boolean,
    views?: TryOnViewpoint[],
    hasPoseRef?: boolean
): string => {
    let inputInstruction = "";
    let gridInstruction = "";
    
    // If multi-view, we should ignore the single 'pose' param for the dynamic views to avoid conflict
    // e.g. "Pose: Standing" vs "View: Turning"
    const globalPoseInstruction = isMultiViewMode ? "" : `, ${params.pose}`;

    if (isMultiViewMode) {
        // Calculate dynamic indices
        let imgIndex = 5; // 1-4 are garments
        const faceRefLine = isFaceRefMode ? `- Image ${imgIndex++}: Face Reference.\n` : '';
        const poseRefLine = hasPoseRef ? `- Image ${imgIndex++}: Pose Reference (STRICT POSE SOURCE).\n` : '';

        inputInstruction = `
        INPUT IMAGES MAPPING:
        - Image 1: Front view of garment (Main Reference).
        - Image 2: Back view of garment (Structure Reference).
        - Image 3: Detail view (Buttons/Stitching).
        - Image 4: Texture/Fabric Reference.
        ${faceRefLine}${poseRefLine}
        
        INSTRUCTION: 
        Reconstruct the full 3D geometry of the garment from these views and generate a model wearing it.
        ${hasPoseRef ? '**CRITICAL: The model MUST adopt the EXACT pose from the Pose Reference Image. This pose defines the model\'s state for ALL views.**' : ''}
        `;

        // --- Dynamic Grid Construction ---
        const poseSuffix = hasPoseRef ? " (Apply the Reference Pose)" : "";
        
        // 1. Determine selected views, fill up to 4 if less
        let finalViews: TryOnViewpoint[] = views && views.length > 0 ? [...views] : ['front', 'side', 'back', 'detail'];
        
        // Ensure strictly 4 views for 2x2 grid. If less, fill with defaults.
        const defaultFillOrder: TryOnViewpoint[] = ['front', 'back', 'side', 'detail'];
        if (finalViews.length < 4) {
            for (const v of defaultFillOrder) {
                if (!finalViews.includes(v) && finalViews.length < 4) {
                    finalViews.push(v);
                }
            }
        }
        // If still < 4 (edge case where duplicates were filtered etc), duplicate front
        while (finalViews.length < 4) finalViews.push('front');
        // Cap at 4
        finalViews = finalViews.slice(0, 4);

        const hasDynamicView = finalViews.some(v => ['turning', 'walking', 'running', 'backSide'].includes(v));
        const sheetType = hasDynamicView ? "DYNAMIC ACTION SHEET" : "CHARACTER SHEET";

        gridInstruction = `
        **OUTPUT FORMAT: ${sheetType} (2x2 GRID)**
        Generate a single image divided into a 2x2 grid containing 4 consistent views of the SAME model in the SAME environment.
        - **Top-Left**: ${VIEW_DESCRIPTIONS[finalViews[0]]}${poseSuffix}
        - **Top-Right**: ${VIEW_DESCRIPTIONS[finalViews[1]]}${poseSuffix}
        - **Bottom-Left**: ${VIEW_DESCRIPTIONS[finalViews[2]]}${poseSuffix}
        - **Bottom-Right**: ${VIEW_DESCRIPTIONS[finalViews[3]]}${poseSuffix}
        
        **CRITICAL CONSISTENCY RULES:**
        1. **SAME CHARACTER**: The model's face, hair color, hair style, and body type MUST be identical in all 4 panels.
        2. **SAME OUTFIT**: The garment must look identical in all panels (with correct 3D rotation).
        3. **SAME ACCESSORIES**: If the model wears shoes/bag in panel 1, they must wear the EXACT SAME shoes/bag in other panels.
        4. **SAME BACKGROUND**: The background must be consistent across all panels.
        ${hasPoseRef ? '5. **STRICT POSE CONSISTENCY**: The limbs, head tilt, and body angle from the Pose Reference Image MUST be preserved in all views, rotated according to the camera angle.' : ''}
        `;
    } else {
        inputInstruction = `
        INPUT IMAGE: Garment Reference.
        ${isFaceRefMode ? '- Face Reference provided.' : ''}
        ${isMannequinMode ? 'Note: Transform the input mannequin/ghost garment into a realistic human model wearing it.' : ''}`;
    }

    let viewInstruction = "";
    if (views && views.length > 0 && !isMultiViewMode) { // Only use single view instruction if NOT in multi mode
        const view = views[0];
        if (VIEW_DESCRIPTIONS[view]) {
             viewInstruction = `STRICT VIEW ANGLE: ${VIEW_DESCRIPTIONS[view]}`;
        }
    }

    // --- Strict Formatting Logic for Shot Type ---
    let shotInstruction = params.shotType;
    if (params.shotType === 'FullBody') {
        shotInstruction = "**FULL BODY SHOT**: Visible from Head to Toe. MUST include shoes/feet. Camera distance: Far. Do NOT crop head or feet.";
    } else if (params.shotType === 'WaistUp') {
        shotInstruction = "**WAIST UP SHOT**: Crop at the waist. Focus on upper body garment details. Camera distance: Medium.";
    } else if (params.shotType === 'Portrait') {
        shotInstruction = "**CLOSE UP PORTRAIT**: Focus on face and shoulders. Camera distance: Near.";
    }

    // --- Strict Formatting Logic for Aspect Ratio ---
    let ratioInstruction = "";
    if (params.aspectRatio === '3:4') {
        ratioInstruction = "**VERTICAL PORTRAIT (3:4)**. The image MUST be taller than it is wide.";
    } else if (params.aspectRatio === '9:16') {
        ratioInstruction = "**FULL SCREEN VERTICAL (9:16)**. Tall mobile format.";
    } else if (params.aspectRatio === '16:9') {
        ratioInstruction = "**WIDE CINEMATIC (16:9)**. Landscape format.";
    } else if (params.aspectRatio === '4:3') {
        ratioInstruction = "**LANDSCAPE (4:3)**.";
    } else if (params.aspectRatio === '1:1') {
        ratioInstruction = "**SQUARE (1:1)**.";
    }

    // --- Consistency Instruction (New) ---
    const consistencyInstruction = `
    **DEFAULT OUTFIT COMPLETION RULES (Apply these unless overridden by Custom Prompt):**
    1. **If Input is TOP/UPPERWEAR only**: Automatically wear **Black Trousers/Jeans** and **Black Shoes**.
    2. **If Input is BOTTOM/LOWERWEAR only**: Automatically wear **White Fitted T-Shirt** and **White Shoes**.
    3. **If Input is OUTERWEAR/COAT**: Wear **White T-Shirt** underneath and **Black Trousers**.
    4. **If Input is DRESS**: Wear **Neutral/Nude High Heels**.
    5. **NO RANDOM COLORS**: Do not generate random colors for the missing parts. Stick to Black/White/Neutral to ensure consistency across multiple generations.
    `;

    return `[Task: AI Fashion Model Generation]
    Demographics: ${params.ethnicity}, ${params.gender}, ${params.age}.
    Body: ${params.bodyType}, Height: ${params.height}.
    Look: ${params.hairstyle} hair (${params.hairColor}), ${params.expression}.
    Scene: ${globalPoseInstruction}, ${params.camera} camera, ${params.lighting} lighting, ${params.background} background.
    ${params.customPrompt ? `Additional Details: ${params.customPrompt}` : ''}
    Quality: ${quality}.
    
    ${viewInstruction ? `\n**${viewInstruction}**` : ''}
    ${gridInstruction ? `\n${gridInstruction}` : ''}
    ${inputInstruction}
    
    **STRICT COMPOSITION CONSTRAINTS:**
    1. FRAMING: ${shotInstruction}
    2. ASPECT RATIO: ${ratioInstruction}
    3. If 'FullBody' is requested, you are PROHIBITED from generating a half-body shot. Generate legs and shoes even if they are not in the reference image.
    
    ${consistencyInstruction}

    Instructions:
    Generate a high-fashion photo of a model wearing the input garment.
    Ensure fabric physics are realistic and match the body pose.`;
};

export const constructMaterialTransferPrompt = (
    scale: string, 
    quality: ImageQuality
): string => {
    return `[Task: Material/Texture Transfer]
    Pattern Scale: ${scale}.
    Quality: ${quality}.
    
    Instructions:
    Apply the texture/pattern from the material reference image onto the garment in the base image.
    Follow the garment's folds, shadows, and 3D structure. Maintain the original lighting.`;
};

export const constructUpscalePrompt = (quality: ImageQuality): string => {
    return `[Task: Image Upscaling]
    Target Resolution: ${quality === 'uhd' ? '4K Ultra HD' : '2K High Definition'}.
    
    Instructions:
    Upscale the input image. Enhance details, sharpness, and texture fidelity while preserving the original content and likeness.`;
};

export const constructImageEditPrompt = (
    prompt: string,
    hasMask: boolean,
    hasRefs: boolean
): string => {
    return `[Task: AI Image Editing]
    Instruction: ${prompt}
    ${hasMask ? 'Note: Edit ONLY the masked area. Keep the rest unchanged.' : ''}
    ${hasRefs ? 'Note: Use provided reference images for style/content. The images provided are sequentially [Image 1], [Image 2], [Image 3] etc., which you might find referred to in the Instruction (e.g. "图1" / "Image 1"). Please follow the sequence carefully.' : ''}
    
    Output: High-quality edited image adhering strictly to the instruction.`;
}

export const constructImagePromptOptimization = (prompt: string): string => {
    return `Act as a professional prompt engineer. Optimize the following short description into a detailed, high-quality image generation prompt for a photorealistic product shot.
    
    Original Description: "${prompt}"
    
    Return ONLY the optimized prompt text.`;
};

export const constructProductExtractionPrompt = (prompt: string): string => {
    return `[Task: Product Extraction]
    Instructions: ${prompt}.
    Output: Isolate the product on a transparent or pure white background. Clean edges.`;
};

export const constructProductReshootPrompt = (params: ProductReshootParams): string => {
    return `[Task: Product Reshoot]
    Angle: ${params.angle}.
    Composition: ${params.composition}.
    Background: ${params.customBackgroundPrompt || params.background}.
    Lighting: ${params.lighting}.
    Focus: ${params.focusArea || 'Main Product'}.
    
    Instructions:
    Place the product into the described setting. Ensure photorealistic lighting, shadows, and perspective match.`;
};

export const constructProductPosterPrompt = (
    visionAnalysis: string, 
    params: ProductPosterParams
): string => {
    return `[Task: Marketing Poster Design]
    Product Context: ${visionAnalysis}.
    Headline: "${params.headline}".
    Subheadline: "${params.subHeadline}".
    Visual Style: ${params.styleKeywords}.
    Color Theme: ${params.colorTheme}.
    
    Instructions:
    Generate a high-quality marketing poster featuring the product. Integrate the text naturally into the composition (or leave space for text if specified).`;
};

export const constructTextToImagePrompt = (
    prompt: string, 
    aspectRatio: string
): string => {
    return `[Task: Text-to-Image Generation]
    Prompt: ${prompt}.
    Aspect Ratio: ${aspectRatio}.
    
    Instructions:
    Generate a photorealistic image based on the prompt.`;
};

export const constructVideoScriptPrompt = (
    config: any, 
    numScenes: number, 
    mode: 'product' | 'portrait'
): string => {
    return `Create a ${mode} video script.
    Style: ${config.style}.
    Scene Count: ${numScenes}.
    Duration: ${config.duration}.
    Language: ${config.lang}.
    Voice: ${config.voice}.
    Target Audience: ${config.age} ${config.gender} (${config.ethnicity}).
    
    Format: Return a valid JSON object with a 'title' and a 'scenes' array. Each scene should have 'sceneNumber', 'visual', and 'audio' fields.`;
};

export const constructStoryboardPrompt = (
    sceneCount: number, 
    scenesText: string
): string => {
    return `Create a storyboard sheet with ${sceneCount} panels based on the following script:
    ${scenesText}
    
    Style: Rough sketch, black and white, clear composition annotations.`;
};

export const constructVideoPromptOptimization = (originalPrompt: string): string => {
    return `Optimize this video generation prompt for Veo/Sora class models. Make it descriptive about camera movement, physics, and lighting.
    Original: "${originalPrompt}"
    Return ONLY the optimized prompt.`;
};

export const constructExtensionContextPrompt = (
    prevPrompt: string, 
    language: string
): string => {
    return `Analyze the context of the previous video generation prompt: "${prevPrompt}".
    Generate a new prompt for the NEXT segment of the video (extension) that continues the action or story naturally.
    Language: ${language}. Return ONLY the new prompt.`;
};
