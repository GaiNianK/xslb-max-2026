
export const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous'); 
    image.src = url;
  });

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

function getRadianAngle(degreeValue: number) {
  return (degreeValue * Math.PI) / 180;
}

/**
 * Returns the new bounding area of a rotated rectangle.
 */
function rotateSize(width: number, height: number, rotation: number) {
  const rotRad = getRadianAngle(rotation);

  return {
    width:
      Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height:
      Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

export default async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  rotation = 0,
  flip = { horizontal: false, vertical: false }
): Promise<string> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('No 2d context');
  }

  const rotRad = getRadianAngle(rotation);

  // calculate bounding box of the rotated image
  const { width: bBoxWidth, height: bBoxHeight } = rotateSize(
    image.width,
    image.height,
    rotation
  );

  // set canvas size to match the bounding box
  canvas.width = bBoxWidth;
  canvas.height = bBoxHeight;

  // translate canvas context to a central location to allow rotating and flipping around the center
  ctx.translate(bBoxWidth / 2, bBoxHeight / 2);
  ctx.rotate(rotRad);
  ctx.scale(flip.horizontal ? -1 : 1, flip.vertical ? -1 : 1);
  ctx.translate(-image.width / 2, -image.height / 2);

  // draw rotated image
  ctx.drawImage(image, 0, 0);

  // croppedAreaPixels values are bounding box relative
  // extract the cropped image using these values
  const data = ctx.getImageData(
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height
  );

  // set canvas width to final desired crop size - this will clear existing context
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  // paste generated rotate image with correct offsets for x,y crop values.
  ctx.putImageData(data, 0, 0);

  // As Base64 string
  return canvas.toDataURL('image/png');
}

/**
 * Creates a 2x2 grid collage from up to 4 images.
 * Preserves positioning even if some slots are empty.
 */
export async function createGridCollage(images: string[]): Promise<string> {
    if (images.length === 0) throw new Error("No images provided");
    
    const validIndices = images.map((img, i) => img && img.length > 0 ? i : -1).filter(i => i !== -1);
    if (validIndices.length === 0) throw new Error("No valid images provided");
    if (validIndices.length === 1) return images[validIndices[0]];

    // Load only present images
    const loadedImages = await Promise.all(
        images.map(async (src) => (src && src.length > 0) ? await createImage(src) : null)
    );
    
    const width = 1024; 
    const height = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("No context");

    // Draw white background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const positions = [
        { x: 0, y: 0 },
        { x: width, y: 0 },
        { x: 0, y: height },
        { x: width, y: height }
    ];

    loadedImages.forEach((img, i) => {
        if (!img || i >= 4) return;
        
        const scale = Math.max(width / img.width, height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = positions[i].x + (width - w) / 2;
        const y = positions[i].y + (height - h) / 2;

        ctx.save();
        ctx.beginPath();
        ctx.rect(positions[i].x, positions[i].y, width, height);
        ctx.clip();
        ctx.drawImage(img, x, y, w, h);
        ctx.restore();
    });

    return canvas.toDataURL('image/png', 0.95);
}

/**
 * Slices a 2x2 grid image into 4 separate base64 images.
 * Used for consistency mode results.
 */
export async function sliceGridImage(base64Image: string): Promise<string[]> {
    const img = await createImage(base64Image);
    const width = img.width;
    const height = img.height;
    const halfW = Math.floor(width / 2);
    const halfH = Math.floor(height / 2);

    const slices: string[] = [];
    const positions = [
        { x: 0, y: 0 },         // Top Left
        { x: halfW, y: 0 },     // Top Right
        { x: 0, y: halfH },     // Bottom Left
        { x: halfW, y: halfH }  // Bottom Right
    ];

    for (const pos of positions) {
        const canvas = document.createElement('canvas');
        canvas.width = halfW;
        canvas.height = halfH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(img, pos.x, pos.y, halfW, halfH, 0, 0, halfW, halfH);
            slices.push(canvas.toDataURL('image/png'));
        }
    }
    return slices;
}

/**
 * Creates a "Visual Prompt" composite:
 * Left Half: Product Image
 * Right Half: Storyboard Sketch
 */
export async function createVisualPrompt(productSrc: string, storyboardSrc: string): Promise<string> {
    const productImg = await createImage(productSrc);
    const storyboardImg = await createImage(storyboardSrc);

    const width = 1280;
    const height = 720;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error("No context");

    // Background
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, width, height);

    // Helper to draw contained image in a rect
    const drawContained = (img: HTMLImageElement, areaX: number, areaY: number, areaW: number, areaH: number) => {
        // Calculate scale to FIT (contain)
        const scale = Math.min(areaW / img.width, areaH / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = areaX + (areaW - w) / 2;
        const y = areaY + (areaH - h) / 2;
        ctx.drawImage(img, x, y, w, h);
    };

    // Draw Product (Left Half)
    drawContained(productImg, 0, 0, width / 2, height);
    
    // Draw Storyboard (Right Half)
    drawContained(storyboardImg, width / 2, 0, width / 2, height);

    // Draw Separator Line
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Add Labels (Visual Prompting)
    // Text Background
    const labelY = height - 30;
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    
    // Product Label
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, height - 50, width / 2, 50);
    ctx.fillStyle = "white";
    ctx.fillText("REFERENCE PRODUCT", width * 0.25, labelY);

    // Storyboard Label
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(width / 2, height - 50, width / 2, 50);
    ctx.fillStyle = "white";
    ctx.fillText("VISUAL COMPOSITION", width * 0.75, labelY);

    return canvas.toDataURL('image/png', 0.95);
}

/**
 * Extracts the last frame of a video as a Base64 image string.
 */
export const getVideoLastFrame = (videoUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.crossOrigin = 'anonymous';
        video.muted = true;
        video.src = videoUrl;
        
        // Wait for metadata to know duration
        video.onloadedmetadata = () => {
            // Seek to slightly before the very end to ensure we get a valid frame
            video.currentTime = Math.max(0, video.duration - 0.1);
        };

        video.onseeked = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
                    resolve(dataUrl);
                } else {
                    reject(new Error("Canvas context failed"));
                }
            } catch (e) {
                reject(e);
            }
        };

        video.onerror = (e) => reject(e);
    });
};

/**
 * Compresses an image file if it exceeds dimensions.
 * Max dimension default: 2048px (Optimal for most AI models)
 * Quality default: 0.8 (JPEG)
 */
export async function compressImageFile(file: File, maxWidth = 2048, quality = 0.8): Promise<File> {
    // Only compress images
    if (!file.type.match(/image.*/)) return file;

    try {
        const image = await createImage(URL.createObjectURL(file));
        const canvas = document.createElement('canvas');
        let width = image.width;
        let height = image.height;

        // Calculate new dimensions
        if (width > maxWidth || height > maxWidth) {
            if (width > height) {
                height = Math.round((height * maxWidth) / width);
                width = maxWidth;
            } else {
                width = Math.round((width * maxWidth) / height);
                height = maxWidth;
            }
        } else {
            // No compression needed if smaller than max dimensions
            // We could still compress quality if needed, but let's return original to preserve quality
            return file;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return file;

        // Draw and Resize
        ctx.drawImage(image, 0, 0, width, height);

        // Export
        return new Promise((resolve) => {
            canvas.toBlob((blob) => {
                if (blob) {
                    const newFile = new File([blob], file.name, {
                        type: 'image/jpeg',
                        lastModified: Date.now(),
                    });
                    resolve(newFile);
                } else {
                    resolve(file); // Fallback
                }
            }, 'image/jpeg', quality);
        });
    } catch (e) {
        console.warn("Image compression failed, using original file.", e);
        return file;
    }
}

/**
 * Resizes and compresses a Base64 image string if it exceeds max dimensions or is too large.
 * Prevents 413 Payload Too Large errors.
 * Preserves PNG transparency if input is PNG, unless forced otherwise.
 */
export async function resizeBase64(base64: string, maxWidth = 1536, quality = 0.85): Promise<string> {
    return new Promise((resolve) => {
        // Optimization: Check approx size first (400KB ~ 533k chars)
        if (base64.length < 500000) {
            resolve(base64);
            return;
        }

        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.onload = () => {
            let { width, height } = img;
            
            // Logic: If image is within bounds and file size is reasonably small (< 2MB approx 2.7M chars), skip
            // 413 errors often start at >10MB payload body.
            if (width <= maxWidth && height <= maxWidth && base64.length < 2500000) {
                resolve(base64);
                return;
            }

            // Calculate new dimensions
            if (width > maxWidth || height > maxWidth) {
                const ratio = Math.min(maxWidth / width, maxWidth / height);
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
            }

            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                resolve(base64);
                return;
            }

            ctx.drawImage(img, 0, 0, width, height);

            // Determine output type
            // Maintain PNG for transparency if input was PNG
            if (base64.startsWith('data:image/png')) {
                resolve(canvas.toDataURL('image/png'));
            } else {
                resolve(canvas.toDataURL('image/jpeg', quality));
            }
        };
        img.onerror = () => resolve(base64); // Fallback on error
        img.src = base64;
    });
}
