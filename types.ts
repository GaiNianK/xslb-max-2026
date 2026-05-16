
export type Language = 'en' | 'zh';

export type ViewMode = 
  | 'try-on' 
  | 'pose-change' 
  | 'background-change' 
  | 'stylist' 
  | 'image-edit'
  | 'ai-product' 
  | 'video-gen' 
  | 'portrait-video' 
  | 'marketing' 
  | 'material-lab'
  | 'face-swap'
  | 'batch';

export type ImageQuality = 'standard' | 'hd' | 'uhd';

export interface BaseHistoryItem {
  id: string;
  timestamp: number;
  status: 'processing' | 'complete' | 'failed';
  error?: string;
  duration?: number;
  isRead?: boolean;
  progress?: string;
}

// --- Try On ---
export type TryOnCategory = 'auto' | 'tops' | 'bottoms' | 'one-piece' | 'outerwear' | 'shoes' | 'underwear' | 'underwear2' | 'stockings' | 'briefs' | 'socks' | 'hat' | 'beachwear' | 'bag' | 'full-body' | 'accessories' | 'layering' | 'knitwear';
export type TryOnLightingType = 'ApparelHighlight' | 'Natural' | 'Studio' | 'Soft' | 'Warm' | 'Cool' | 'Sunset' | 'GoldenHour' | 'Rembrandt' | 'Cinematic' | 'Cyberpunk' | 'Neon' | 'Dramatic' | 'Backlight' | 'RimLight' | 'Stage' | 'Hard' | 'Moody' | 'Fashion' | 'Butterfly' | 'Split';
export type TryOnViewpoint = 'front' | 'side' | 'back' | 'detail' | 'threeQuarter' | 'backSide' | 'turning' | 'portrait' | 'upperBody' | 'lowerBody' | 'walking';

export interface TryOnHistoryItem extends BaseHistoryItem {
  type: 'try-on';
  personImage: string;
  garmentImage?: string; // Legacy support
  garmentImages?: string[];
  category: TryOnCategory;
  lighting: TryOnLightingType | null;
  quality: ImageQuality;
  targetViews?: TryOnViewpoint[];
  resultImages: string[];
}

// --- Pose Change ---
export type PoseType = string;

export interface PoseChangeHistoryItem extends BaseHistoryItem {
  type: 'pose-change';
  originalImage: string;
  targetPose: string;
  resultImages: string[];
  quality: ImageQuality;
  isCompositionRefMode?: boolean;
  isFaceRefMode?: boolean;
  faceRefImage?: string;
}

// --- Background Change ---
export type LightingType = 'Natural' | 'Studio' | 'Warm' | 'Cool' | 'Sunset' | 'Cyberpunk' | 'Dramatic' | 'Soft';

export interface BackgroundChangeHistoryItem extends BaseHistoryItem {
  type: 'background-change';
  personImage: string;
  backgroundImage?: string;
  backgroundPrompt?: string;
  lighting: LightingType;
  resultImages: string[];
  quality: ImageQuality;
}

// --- Stylist / AI Model ---
export interface AIModelParams {
  ethnicity: string;
  gender: string;
  age: string;
  bodyType: string;
  height: string;
  hairstyle: string;
  hairColor: string;
  pose: string;
  camera: string;
  shotType: string;
  expression: string;
  lighting: string;
  background: string;
  aspectRatio: string;
  customPrompt: string;
}

export type OutfitStyle = 'Casual' | 'Business' | 'Night Out';

export interface Outfit {
  style: OutfitStyle;
  imageUrl: string;
}

export interface StylistHistoryItem extends BaseHistoryItem {
  type: 'stylist';
  mode: 'generator' | 'inspiration';
  garmentImage?: string;
  garmentImages?: string[];
  isMultiViewMode?: boolean;
  targetViews?: TryOnViewpoint[];
  faceImage?: string;
  poseImage?: string;
  isMannequinMode?: boolean;
  params: AIModelParams;
  resultImages: string[];
  outfits?: Outfit[];
  quality: ImageQuality;
}

// --- Image Edit ---
export interface ImageEditHistoryItem extends BaseHistoryItem {
  type: 'image-edit';
  originalImage: string;
  maskImage?: string;
  referenceImages?: string[];
  prompt: string;
  resultImages: string[];
  quality: ImageQuality;
}

// --- AI Product ---
export type AIProductMode = 'extraction' | 'reshoot' | 'poster' | 'text-to-image';

export interface ProductReshootParams {
  angle: string;
  composition: string;
  background: string;
  lighting: string;
  customBackgroundPrompt?: string;
  focusArea?: string;
}

export interface ProductPosterParams {
  headline: string;
  subHeadline: string;
  styleKeywords: string;
  colorTheme: string;
}

export interface TextToImageParams {
  prompt: string;
  aspectRatio: string;
}

export interface AIProductHistoryItem extends BaseHistoryItem {
  type: 'ai-product';
  mode: AIProductMode;
  inputImage: string;
  extractionPrompt?: string;
  reshootParams?: ProductReshootParams;
  posterParams?: ProductPosterParams;
  textToImageParams?: TextToImageParams;
  visionAnalysis?: string;
  resultImages: string[];
  quality: ImageQuality;
}

// --- Video ---
export interface VideoScene {
  sceneNumber: number;
  visual: string;
  audio: string;
}

export interface VideoScript {
  title?: string;
  scenes: VideoScene[];
}

export interface ComplexVideoScript extends VideoScript {
  mood?: string;
  music?: string;
}

export interface VideoHistoryItem extends BaseHistoryItem {
  type: 'video-gen';
  prompt: string;
  inputImages: string[];
  collagedImage?: string;
  aspectRatio: '16:9' | '9:16';
  quality: ImageQuality;
  videoUrl?: string;
  isScriptMode?: boolean;
  storyboardImage?: string;
  scriptData?: ComplexVideoScript;
}

// --- Portrait Video ---
export interface PortraitVideoHistoryItem extends BaseHistoryItem {
  type: 'portrait-video';
  prompt: string;
  inputImages: string[];
  collagedImage?: string;
  aspectRatio: '16:9' | '9:16';
  quality: ImageQuality;
  videoUrl?: string;
  isScriptMode?: boolean;
  storyboardImage?: string;
  scriptData?: ComplexVideoScript;
}

// --- Marketing ---
export interface MarketingDimension {
  name: string;
  score: number;
  comment: string;
}

export interface MarketingCopy {
  platform: string;
  title: string;
  content: string;
  hashtags: string[];
}

export interface MarketingAnalysisResult {
  overallScore: number;
  radarData: {
    attraction: number;
    clarity: number;
    trust: number;
    desire: number;
    action: number;
  };
  dimensions: MarketingDimension[];
  strengths: string[];
  weaknesses: string[];
  targetAudience: string;
  marketKeywords: string[];
  platformSuggestions: { platform: string; suggestion: string }[];
  generatedCopy: MarketingCopy[];
}

export interface MarketingHistoryItem extends BaseHistoryItem {
  type: 'marketing';
  inputImage: string;
  targetRegion: string;
  analyst: 'A' | 'B';
  analysisResult?: MarketingAnalysisResult;
}

// --- Material Lab ---
export interface MaterialHistoryItem extends BaseHistoryItem {
  type: 'material-lab';
  baseImage: string;
  materialImage: string;
  maskImage?: string;
  scale: 'small' | 'medium' | 'large';
  resultImages: string[];
  quality: ImageQuality;
}

// --- Face Swap ---
export interface FaceSwapHistoryItem extends BaseHistoryItem {
  type: 'face-swap';
  targetBodyImage: string;
  sourceFaceImage: string;
  aspectRatio?: string;
  resultImages: string[];
  quality: ImageQuality;
}

// --- Union Type ---
export type HistoryItem = 
  | TryOnHistoryItem
  | PoseChangeHistoryItem
  | BackgroundChangeHistoryItem
  | StylistHistoryItem
  | ImageEditHistoryItem
  | AIProductHistoryItem
  | VideoHistoryItem
  | PortraitVideoHistoryItem
  | MarketingHistoryItem
  | MaterialHistoryItem
  | FaceSwapHistoryItem;
