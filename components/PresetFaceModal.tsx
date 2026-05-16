
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Language } from '../types';
import { Spinner } from './Spinner';
import { runGeminiImageGen } from '../services/geminiService';
import { ImageModal } from './ImageModal';
import { usePricing } from '../contexts/PricingContext';
import { translations } from '../utils/translations';
import { Timer } from './Timer';
import { initDB, saveFace, getFaces, deleteFace as deleteFaceFromDB } from '../utils/db';

interface PresetFaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (fileOrString: File | string) => void;
  language: Language;
}

// ... Types & Constants ...

type Gender = 'female' | 'male';
type Tab = 'basic' | 'structure' | 'features' | 'hair' | 'skin';

interface GeneratedFace {
  id: string;
  base64: string;
  timestamp: number;
  duration?: number; // Duration in ms
  isFavorite: boolean;
  params: any; 
}

interface FilterableOption {
    id: string;
    labelZh: string;
    labelEn: string;
    prompt: string;
    icon?: React.ReactNode;
    color?: string;
    // Context Constraints
    minAge?: number;
    maxAge?: number;
    gender?: Gender;
    ethnicity?: string[]; // Allowed ethnicities IDs
}

const STORAGE_KEY = 'vogue_face_history_v2'; 
const COST_PER_IMAGE = 5; // Cost for HD Face Generation

// --- Data Definitions (ETHNICITIES, NATIONALITIES, FACE_ICONS etc.) ---
const ETHNICITIES: FilterableOption[] = [
  { id: 'asian', labelZh: '亚洲', labelEn: 'Asian', prompt: 'Asian' },
  { id: 'caucasian', labelZh: '欧美', labelEn: 'Caucasian', prompt: 'Caucasian' },
  { id: 'black', labelZh: '非洲', labelEn: 'Black', prompt: 'Black/African' },
  { id: 'latino', labelZh: '拉丁', labelEn: 'Latino', prompt: 'Latino/Hispanic' },
  { id: 'middle_eastern', labelZh: '中东', labelEn: 'Middle Eastern', prompt: 'Middle Eastern' },
  { id: 'indian', labelZh: '印度', labelEn: 'Indian', prompt: 'Indian' },
];

const NATIONALITIES: Record<string, FilterableOption[]> = {
    asian: [
        { id: 'chinese', labelZh: '中国', labelEn: 'Chinese', prompt: 'Chinese' },
        { id: 'japanese', labelZh: '日本', labelEn: 'Japanese', prompt: 'Japanese' },
        { id: 'korean', labelZh: '韩国', labelEn: 'Korean', prompt: 'Korean' },
        { id: 'thai', labelZh: '泰国', labelEn: 'Thai', prompt: 'Thai' },
    ],
    caucasian: [
        { id: 'american', labelZh: '美国', labelEn: 'American', prompt: 'American' },
        { id: 'british', labelZh: '英国', labelEn: 'British', prompt: 'British' },
        { id: 'french', labelZh: '法国', labelEn: 'French', prompt: 'French' },
        { id: 'russian', labelZh: '俄罗斯', labelEn: 'Russian', prompt: 'Russian' },
        { id: 'ukrainian', labelZh: '乌克兰', labelEn: 'Ukrainian', prompt: 'Ukrainian' },
        { id: 'italian', labelZh: '意大利', labelEn: 'Italian', prompt: 'Italian' },
    ]
};

// Beauty Levels
const BEAUTY_LEVELS: FilterableOption[] = [
    { id: 'natural', labelZh: '自然真实', labelEn: 'Natural', prompt: 'natural everyday look, slight imperfections, realistic features' },
    { id: 'good', labelZh: '清秀端正', labelEn: 'Good Looking', prompt: 'pleasant appearance, clean features, good looking' },
    { id: 'high', labelZh: '高颜值', labelEn: 'High Beauty', prompt: 'highly attractive, symmetrical features, photogenic, beautiful' },
    { id: 'stunning', labelZh: '惊艳绝伦', labelEn: 'Stunning', prompt: 'stunningly beautiful, supermodel aesthetics, captivating, gorgeous' },
    { id: 'divine', labelZh: '完美神颜', labelEn: 'Divine', prompt: 'divine beauty, flawless perfection, ethereal, goddess-like, idealized' },
];

// Icons
const FaceIcons = {
    default: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4C7.5 4 4.5 7 4.5 12c0 5 2.5 8 7.5 8s7.5-3 7.5-8c0-5-3-8-7.5-8z" />
        </svg>
    ),
    oval: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c-3.5 0-6.5 4-6.5 10s3 9 6.5 9 6.5-5 6.5-9-3-10-6.5-10z" />
        </svg>
    ),
    round: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
            <circle cx="12" cy="12" r="8.5" />
        </svg>
    ),
    square: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 5h12v9c0 3-1.5 6-6 6s-6-3-6-6V5z" />
        </svg>
    ),
    diamond: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3.5l-6 6v5l6 6 6-6v-5l-6-6z" />
        </svg>
    ),
    heart: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 9c0-3 2.5-5 7.5-5s7.5 2 7.5 5c0 5-4 11-7.5 12.5C8.5 20 4.5 14 4.5 9z" />
        </svg>
    ),
    long: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-6 h-6">
            <rect x="6" y="3" width="12" height="18" rx="6" />
        </svg>
    )
};

const FACE_SHAPES: FilterableOption[] = [
    { id: 'default', labelZh: '自然标准', labelEn: 'Standard', prompt: 'balanced proportional face', icon: FaceIcons.default },
    { id: 'round', labelZh: '圆脸', labelEn: 'Round', prompt: 'round face shape, full cheeks, youthful', icon: FaceIcons.round },
    { id: 'oval', labelZh: '鹅蛋脸', labelEn: 'Oval', prompt: 'smooth oval face shape, soft jawline', icon: FaceIcons.oval },
    { id: 'heart', labelZh: '心形脸', labelEn: 'Heart', prompt: 'heart-shaped face, broad forehead, pointed chin', icon: FaceIcons.heart },
    { id: 'square', labelZh: '方脸', labelEn: 'Square', prompt: 'strong square jawline, angular face structure', icon: FaceIcons.square, minAge: 14 },
    { id: 'diamond', labelZh: '菱形脸', labelEn: 'Diamond', prompt: 'diamond face shape, high cheekbones, narrow chin', icon: FaceIcons.diamond, minAge: 14 },
    { id: 'long', labelZh: '长脸', labelEn: 'Long', prompt: 'long oblong face shape', icon: FaceIcons.long, minAge: 16 },
];

const EYE_SHAPES: FilterableOption[] = [
    { id: 'default', labelZh: '自然眼型', labelEn: 'Natural', prompt: 'balanced eyes' },
    { id: 'round', labelZh: '圆眼/大眼', labelEn: 'Round/Big', prompt: 'large round doe eyes' },
    { id: 'almond', labelZh: '杏仁眼', labelEn: 'Almond', prompt: 'classic almond-shaped eyes' },
    { id: 'phoenix', labelZh: '丹凤眼/吊眼', labelEn: 'Upturned', prompt: 'sharp upturned phoenix eyes, cat-eye shape' },
    { id: 'hooded', labelZh: '内双/深邃', labelEn: 'Hooded', prompt: 'hooded eyelids, deep set eyes' },
    { id: 'monolid', labelZh: '单眼皮', labelEn: 'Monolid', prompt: 'monolid eyes', ethnicity: ['asian'] }, 
    { id: 'sleepy', labelZh: '下垂眼/无辜', labelEn: 'Downturned', prompt: 'downturned puppy eyes, innocent look' },
];

const EYEBROW_SHAPES: FilterableOption[] = [
    { id: 'default', labelZh: '自然眉', labelEn: 'Natural', prompt: 'natural eyebrows' },
    { id: 'straight', labelZh: '一字眉/平眉', labelEn: 'Straight', prompt: 'straight eyebrows' },
    { id: 'arched', labelZh: '柳叶眉/弯眉', labelEn: 'Arched', prompt: 'high arched eyebrows, elegant', minAge: 16, gender: 'female' },
    { id: 'bushy', labelZh: '浓密/野生眉', labelEn: 'Bushy', prompt: 'thick bushy wild eyebrows' },
    { id: 'thin', labelZh: '细眉', labelEn: 'Thin', prompt: 'thin delicate eyebrows', minAge: 18, gender: 'female' },
    { id: 'soft', labelZh: '柔和淡眉', labelEn: 'Soft', prompt: 'soft lighter eyebrows' },
    { id: 'sharp', labelZh: '剑眉', labelEn: 'Sharp', prompt: 'sharp angled eyebrows, intense look', gender: 'male' },
];

const NOSE_SHAPES: FilterableOption[] = [
    { id: 'default', labelZh: '标准鼻', labelEn: 'Standard', prompt: 'straight nose' },
    { id: 'button', labelZh: '小翘鼻', labelEn: 'Button', prompt: 'cute small button nose, slightly upturned' },
    { id: 'straight', labelZh: '希腊鼻/直鼻', labelEn: 'Straight', prompt: 'perfectly straight greek nose', minAge: 12 },
    { id: 'high', labelZh: '高鼻梁', labelEn: 'High Bridge', prompt: 'high nose bridge, sculpted nose', minAge: 12 },
    { id: 'wide', labelZh: '宽鼻翼', labelEn: 'Wide', prompt: 'wider nose structure' },
    { id: 'aquiline', labelZh: '鹰钩鼻', labelEn: 'Aquiline', prompt: 'aquiline hooked nose, strong profile', minAge: 18 },
];

const MOUTH_SHAPES: FilterableOption[] = [
    { id: 'default', labelZh: '标准唇', labelEn: 'Standard', prompt: 'natural lips' },
    { id: 'full', labelZh: '厚唇/丰满', labelEn: 'Full Lips', prompt: 'full plump luscious lips' },
    { id: 'pouty', labelZh: '嘟嘟唇', labelEn: 'Pouty', prompt: 'pouty lips' },
    { id: 'm_shape', labelZh: 'M字唇', labelEn: 'Cupid\'s Bow', prompt: 'defined cupid\'s bow, M-shaped upper lip' },
    { id: 'wide', labelZh: '宽嘴', labelEn: 'Wide Mouth', prompt: 'wide mouth, big smile capability' },
    { id: 'thin', labelZh: '薄唇', labelEn: 'Thin Lips', prompt: 'thin delicate lips', minAge: 16 },
];

const SKIN_DETAILS: FilterableOption[] = [
    { id: 'realistic', labelZh: '真实质感', labelEn: 'Realistic', prompt: 'hyper-realistic skin texture, visible pores, slight imperfections' },
    { id: 'clean', labelZh: '无瑕/磨皮', labelEn: 'Flawless', prompt: 'flawless smooth skin, airbrushed look' },
    { id: 'freckles', labelZh: '雀斑', labelEn: 'Freckles', prompt: 'dusting of cute freckles across nose and cheeks' },
    { id: 'glass', labelZh: '水光肌', labelEn: 'Glass Skin', prompt: 'dewy glowing glass skin, hydrated look', minAge: 16, gender: 'female' },
    { id: 'mole', labelZh: '泪痣/美人痣', labelEn: 'Beauty Mark', prompt: 'a beauty mark mole under the eye' },
    { id: 'mature', labelZh: '成熟/细纹', labelEn: 'Mature', prompt: 'mature skin texture, fine character lines, wrinkles', minAge: 35 },
];

const EYE_COLORS: FilterableOption[] = [
    { id: 'default', labelZh: '默认', labelEn: 'Default', prompt: '' },
    { id: 'brown', labelZh: '深棕', labelEn: 'Brown', prompt: 'dark brown eyes' },
    { id: 'amber', labelZh: '琥珀', labelEn: 'Amber', prompt: 'light amber eyes' },
    { id: 'blue', labelZh: '蓝瞳', labelEn: 'Blue', prompt: 'piercing blue eyes' },
    { id: 'green', labelZh: '绿瞳', labelEn: 'Green', prompt: 'emerald green eyes' },
    { id: 'grey', labelZh: '灰瞳', labelEn: 'Grey', prompt: 'mysterious grey eyes' },
    { id: 'heterochromia', labelZh: '异瞳', labelEn: 'Heterochromia', prompt: 'heterochromia different colored eyes' },
];

const SKIN_TONES: FilterableOption[] = [
    { id: 'default', labelZh: '自然 (默认)', labelEn: 'Natural', prompt: '' },
    { id: 'pale', labelZh: '苍白', labelEn: 'Pale', prompt: 'pale skin tone' },
    { id: 'fair', labelZh: '白皙', labelEn: 'Fair', prompt: 'fair skin tone' },
    { id: 'medium', labelZh: '小麦色', labelEn: 'Medium/Tan', prompt: 'medium tan skin tone' },
    { id: 'olive', labelZh: '橄榄色', labelEn: 'Olive', prompt: 'olive skin tone' },
    { id: 'dark', labelZh: '深色', labelEn: 'Dark', prompt: 'dark skin tone' },
    { id: 'black', labelZh: '黝黑', labelEn: 'Black', prompt: 'very dark skin tone' },
];

const MAKEUP_STYLES: FilterableOption[] = [
    { id: 'none', labelZh: '自然/无妆', labelEn: 'No Makeup', prompt: 'natural bare skin, no makeup' },
    // Female
    { id: 'daily_f', labelZh: '清透日常', labelEn: 'Daily Fresh', prompt: 'light natural makeup, clear skin, subtle lip balm', gender: 'female' },
    { id: 'korean', labelZh: '韩系水光', labelEn: 'K-Beauty', prompt: 'korean idol makeup, gradient lips, dewy skin, glitter eyes', gender: 'female' },
    { id: 'western', labelZh: '欧美截断', labelEn: 'Western Glam', prompt: 'heavy western glam makeup, cut crease, contouring, matte lipstick', gender: 'female' },
    { id: 'vintage', labelZh: '复古红唇', labelEn: 'Vintage', prompt: 'vintage makeup, classic red lipstick, winged eyeliner', gender: 'female' },
    { id: 'smoky', labelZh: '烟熏微醺', labelEn: 'Smoky', prompt: 'dark smoky eyeshadow, eyeliner, edgy look', gender: 'female' },
    { id: 'peach', labelZh: '蜜桃甜心', labelEn: 'Peach', prompt: 'peach tone makeup, pink blush, sweet look', gender: 'female' },
    { id: 'latte', labelZh: '美拉德/大地', labelEn: 'Latte Tone', prompt: 'earth tone latte makeup, brown shades, sophisticated', gender: 'female' },
    // Male
    { id: 'clean_m', labelZh: '清爽遮瑕', labelEn: 'Clean Grooming', prompt: 'male grooming, clean skin, concealed blemishes, neat eyebrows', gender: 'male' },
    { id: 'idol_m', labelZh: '爱豆舞台', labelEn: 'Idol Stage', prompt: 'k-pop male idol makeup, light eyeshadow, tinted lip', gender: 'male' },
    { id: 'contour_m', labelZh: '硬朗修容', labelEn: 'Contoured', prompt: 'sculpted male makeup, strong contour, defined jawline', gender: 'male' },
    { id: 'goth_m', labelZh: '暗黑/摇滚', labelEn: 'Goth/Rock', prompt: 'goth rock male makeup, eyeliner, pale skin', gender: 'male' },
];

const HAIR_LENGTHS: FilterableOption[] = [
    // Universal
    { id: 'short', labelZh: '标准短发', labelEn: 'Short', prompt: 'short hair' },
    { id: 'medium', labelZh: '中长发', labelEn: 'Medium', prompt: 'shoulder-length hair' },
    { id: 'long', labelZh: '长发', labelEn: 'Long', prompt: 'long flowing hair' },
    // Male Specific
    { id: 'bald', labelZh: '光头', labelEn: 'Bald', prompt: 'bald head', gender: 'male' },
    { id: 'buzz', labelZh: '寸头', labelEn: 'Buzz Cut', prompt: 'buzz cut hairstyle', gender: 'male' },
    { id: 'crew', labelZh: '美式圆寸', labelEn: 'Crew Cut', prompt: 'crew cut fade hairstyle', gender: 'male' },
    { id: 'undercut', labelZh: '侧削背头', labelEn: 'Undercut', prompt: 'undercut hairstyle with shaved sides', gender: 'male' },
    { id: 'pompadour', labelZh: '庞巴度', labelEn: 'Pompadour', prompt: 'voluminous pompadour hairstyle', gender: 'male' },
    { id: 'slicked', labelZh: '油头/大背头', labelEn: 'Slicked', prompt: 'slicked back hairstyle', gender: 'male' },
    { id: 'man_bun', labelZh: '武士头/丸子', labelEn: 'Man Bun', prompt: 'man bun hairstyle with undercut', gender: 'male' },
    { id: 'comma', labelZh: '韩式逗号', labelEn: 'Comma', prompt: 'korean comma hairstyle', gender: 'male' },
    { id: 'wolf_m', labelZh: '狼尾', labelEn: 'Wolf Cut', prompt: 'men wolf cut mullet hairstyle', gender: 'male' },
    // Female Specific
    { id: 'very_long', labelZh: '及腰长发', labelEn: 'Very Long', prompt: 'waist-length very long hair', gender: 'female' },
    { id: 'pixie', labelZh: '精灵短发', labelEn: 'Pixie', prompt: 'chic pixie cut', gender: 'female' },
    { id: 'bob', labelZh: '波波头', labelEn: 'Bob', prompt: 'classic bob cut', gender: 'female' },
    { id: 'wob', labelZh: '微卷波波', labelEn: 'Wavy Bob', prompt: 'wavy bob hairstyle', gender: 'female' },
    { id: 'hime', labelZh: '公主切', labelEn: 'Hime Cut', prompt: 'hime cut hairstyle with cheek-length sidelocks', gender: 'female' },
    { id: 'wolf_f', labelZh: '狼尾/鲻鱼头', labelEn: 'Wolf/Mullet', prompt: 'trendy wolf cut mullet hairstyle', gender: 'female' },
    { id: 'ponytail', labelZh: '高马尾', labelEn: 'Ponytail', prompt: 'high ponytail hairstyle', gender: 'female' },
    { id: 'low_pony', labelZh: '低马尾', labelEn: 'Low Pony', prompt: 'low ponytail hairstyle', gender: 'female' },
    { id: 'bun', labelZh: '丸子头', labelEn: 'Bun', prompt: 'messy bun updo hairstyle', gender: 'female' },
    { id: 'half_up', labelZh: '半扎发', labelEn: 'Half-Up', prompt: 'half-up half-down hairstyle', gender: 'female' },
    { id: 'braids_f', labelZh: '双麻花辫', labelEn: 'Braids', prompt: 'twin braided pigtails', gender: 'female' },
    { id: 'pigtails', labelZh: '双马尾', labelEn: 'Twin Tails', prompt: 'twin tails pigtails', gender: 'female', maxAge: 28 },
    { id: 'big_wave', labelZh: '大波浪', labelEn: 'Big Wave', prompt: 'voluminous big wave hairstyle', gender: 'female' },
];

const HAIR_TEXTURES: FilterableOption[] = [
    { id: 'straight', labelZh: '直发', labelEn: 'Straight', prompt: 'straight hair texture' },
    { id: 'wavy', labelZh: '波浪卷', labelEn: 'Wavy', prompt: 'wavy hair texture' },
    { id: 'curly', labelZh: '羊毛卷', labelEn: 'Curly', prompt: 'curly hair texture' },
    { id: 'afro', labelZh: '爆炸头/Afro', labelEn: 'Afro', prompt: 'afro textured hair', ethnicity: ['black', 'latino'] },
    { id: 'braids', labelZh: '编发/脏辫', labelEn: 'Braids', prompt: 'braided hair style' },
];

const HAIR_COLORS: FilterableOption[] = [
    { id: 'black', labelZh: '自然黑', labelEn: 'Natural Black', prompt: 'natural black hair', color: '#1a1a1a' },
    { id: 'dark_brown', labelZh: '深棕色', labelEn: 'Dark Brown', prompt: 'dark brown hair', color: '#3e2723' },
    { id: 'light_brown', labelZh: '冷棕/栗色', labelEn: 'Cool Brown', prompt: 'cool ash brown hair', color: '#795548' },
    { id: 'blonde', labelZh: '金发', labelEn: 'Blonde', prompt: 'blonde hair', color: '#fbc02d' },
    { id: 'platinum', labelZh: '白金/漂染', labelEn: 'Platinum', prompt: 'platinum blonde bleached hair', color: '#fff59d' },
    { id: 'silver', labelZh: '潮流灰', labelEn: 'Silver Grey', prompt: 'silver grey dyed hair', color: '#bdbdbd' },
    { id: 'red', labelZh: '海王红', labelEn: 'Vibrant Red', prompt: 'vibrant red dyed hair', color: '#d50000' },
    { id: 'orange', labelZh: '脏橘色', labelEn: 'Orange', prompt: 'vibrant orange dyed hair', color: '#ef6c00' },
    { id: 'pink', labelZh: '樱花粉', labelEn: 'Sakura Pink', prompt: 'pastel pink dyed hair', color: '#f48fb1' },
    { id: 'purple', labelZh: '黑加仑紫', labelEn: 'Purple', prompt: 'deep purple dyed hair', color: '#7b1fa2' },
    { id: 'blue', labelZh: '雾霾蓝', labelEn: 'Haze Blue', prompt: 'dusty blue dyed hair', color: '#42a5f5' },
    { id: 'green', labelZh: '北极星绿', labelEn: 'Neon Green', prompt: 'neon green dyed hair', color: '#00e676' },
];

const urlOrBase64ToFile = async (source: string, filename: string): Promise<File> => {
    if (source.startsWith('http')) {
        try {
            const res = await fetch(source, { mode: 'cors', credentials: 'omit' });
            const blob = await res.blob();
            return new File([blob], filename, { type: blob.type });
        } catch (e) {
            console.error("Failed to fetch image url directly", e);
            return new File([], filename); 
        }
    }
    if (source.startsWith('data:')) {
        const arr = source.split(',');
        const mimeMatch = arr[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/png';
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while(n--){
            u8arr[n] = bstr.charCodeAt(n);
        }
        return new File([u8arr], filename, { type: mime });
    }
    try {
        const bstr = atob(source);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while(n--){
            u8arr[n] = bstr.charCodeAt(n);
        }
        return new File([u8arr], filename, { type: 'image/png' });
    } catch(e) {
         console.warn("Invalid base64 string");
         return new File([], filename);
    }
};

export const PresetFaceModal: React.FC<PresetFaceModalProps> = ({ isOpen, onClose, onSelect, language }) => {
  // --- UI State ---
  const [activeTab, setActiveTab] = useState<Tab>('basic');
  const [viewTab, setViewTab] = useState<'all' | 'favorites'>('all');
  const { refreshBalance } = usePricing();
  const t = translations[language];
  const [isConfirming, setIsConfirming] = useState(false);
  
  // --- Character State (The "DNA") ---
  const [gender, setGender] = useState<Gender>('female');
  const [ethnicityId, setEthnicityId] = useState<string>('asian');
  const [nationalityId, setNationalityId] = useState<string | null>(null);
  const [age, setAge] = useState<string>('24');
  
  // Beauty Level
  const [beautyLevelId, setBeautyLevelId] = useState<string>('high');

  // Structure
  const [faceShapeId, setFaceShapeId] = useState('default');
  
  // Features
  const [eyeShapeId, setEyeShapeId] = useState('default');
  const [eyeColorId, setEyeColorId] = useState('default');
  const [eyebrowShapeId, setEyebrowShapeId] = useState('default');
  const [noseShapeId, setNoseShapeId] = useState('default');
  const [mouthShapeId, setMouthShapeId] = useState('default');
  
  // Hair
  const [hairLengthId, setHairLengthId] = useState('long');
  const [hairTextureId, setHairTextureId] = useState('straight');
  const [hairColorId, setHairColorId] = useState('black');
  const [hairBangs, setHairBangs] = useState(false);
  
  // Details
  const [skinDetailId, setSkinDetailId] = useState('realistic');
  const [skinToneId, setSkinToneId] = useState('default'); 
  const [makeupId, setMakeupId] = useState('none');
  
  // History & Generation
  const [history, setHistory] = useState<GeneratedFace[]>([]);
  const [selectedFaceId, setSelectedFaceId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomedFace, setZoomedFace] = useState<string | null>(null);
  const [imageCount, setImageCount] = useState<number>(1);
  const [startTime, setStartTime] = useState<number | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Computed Display Faces
  const displayedFaces = useMemo(() => {
      if (viewTab === 'favorites') {
          return history.filter(f => f.isFavorite);
      }
      return history;
  }, [history, viewTab]);

  // Helper to look up label
  const getOptionLabel = (options: FilterableOption[], id: string) => {
      const opt = options.find(o => o.id === id);
      return opt ? (language === 'zh' ? opt.labelZh : opt.labelEn) : null;
  };

  const configSummary = useMemo(() => {
      const list: string[] = [];
      
      // Basic
      list.push(language === 'zh' ? (gender === 'female' ? '女性' : '男性') : (gender === 'female' ? 'Female' : 'Male'));
      list.push(`${age}${language === 'zh' ? '岁' : 'yo'}`);
      
      const eth = getOptionLabel(ETHNICITIES, ethnicityId);
      if (eth) list.push(eth);
      
      if (nationalityId && NATIONALITIES[ethnicityId]) {
          const nat = getOptionLabel(NATIONALITIES[ethnicityId], nationalityId);
          if (nat) list.push(nat);
      }

      // Beauty
      list.push(getOptionLabel(BEAUTY_LEVELS, beautyLevelId)!);

      // Structure
      if (faceShapeId !== 'default') list.push(getOptionLabel(FACE_SHAPES, faceShapeId)!);

      // Hair
      list.push(getOptionLabel(HAIR_LENGTHS, hairLengthId)!);
      list.push(getOptionLabel(HAIR_COLORS, hairColorId)!);
      if (hairBangs) list.push(language === 'zh' ? '刘海' : 'Bangs');

      // Features (Only non-default)
      if (eyeShapeId !== 'default') list.push(getOptionLabel(EYE_SHAPES, eyeShapeId)!);
      if (eyeColorId !== 'default') list.push(getOptionLabel(EYE_COLORS, eyeColorId)!);
      if (makeupId !== 'none') list.push(getOptionLabel(MAKEUP_STYLES, makeupId)!);

      return list.filter(Boolean);
  }, [
      gender, age, ethnicityId, nationalityId, beautyLevelId, faceShapeId, 
      hairLengthId, hairColorId, hairBangs, 
      eyeShapeId, eyeColorId, makeupId, language
  ]);

  useEffect(() => {
      setNationalityId(null);
  }, [ethnicityId]);

  useEffect(() => {
      const ageNum = parseInt(age) || 24;
      
      const checkAndReset = (
          currentId: string, 
          options: FilterableOption[], 
          setter: (id: string) => void,
          defaultId: string = 'default'
      ) => {
          const selected = options.find(o => o.id === currentId);
          if (!selected) return;

          let isValid = true;
          if (selected.minAge && ageNum < selected.minAge) isValid = false;
          if (selected.maxAge && ageNum > selected.maxAge) isValid = false;
          if (selected.gender && selected.gender !== gender) isValid = false;
          if (selected.ethnicity && !selected.ethnicity.includes(ethnicityId)) isValid = false;

          if (!isValid) {
              const firstValid = options.find(o => {
                  if (o.minAge && ageNum < o.minAge) return false;
                  if (o.maxAge && ageNum > o.maxAge) return false;
                  if (o.gender && o.gender !== gender) return false;
                  if (o.ethnicity && !o.ethnicity.includes(ethnicityId)) return false;
                  return true;
              });
              setter(firstValid ? firstValid.id : defaultId);
          }
      };

      checkAndReset(faceShapeId, FACE_SHAPES, setFaceShapeId);
      checkAndReset(eyeShapeId, EYE_SHAPES, setEyeShapeId);
      checkAndReset(eyebrowShapeId, EYEBROW_SHAPES, setEyebrowShapeId);
      checkAndReset(noseShapeId, NOSE_SHAPES, setNoseShapeId);
      checkAndReset(mouthShapeId, MOUTH_SHAPES, setMouthShapeId);
      
      checkAndReset(skinDetailId, SKIN_DETAILS, setSkinDetailId, 'realistic'); 
      checkAndReset(makeupId, MAKEUP_STYLES, setMakeupId, 'none');
      
      checkAndReset(hairLengthId, HAIR_LENGTHS, setHairLengthId, 'short'); 
      checkAndReset(hairTextureId, HAIR_TEXTURES, setHairTextureId, 'straight');
      checkAndReset(hairColorId, HAIR_COLORS, setHairColorId, 'black');

  }, [age, gender, ethnicityId]);

  const handleResetConfig = () => {
      setGender('female');
      setEthnicityId('asian');
      setNationalityId(null);
      setAge('24');
      setBeautyLevelId('high'); // Reset Beauty Level
      setFaceShapeId('default');
      setEyeShapeId('default');
      setEyeColorId('default');
      setEyebrowShapeId('default');
      setNoseShapeId('default');
      setMouthShapeId('default');
      setHairLengthId('long');
      setHairTextureId('straight');
      setHairColorId('black');
      setHairBangs(false);
      setSkinDetailId('realistic');
      setSkinToneId('default');
      setMakeupId('none');
  };

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      e.preventDefault();
      setHistory(prev => {
          const next = prev.map(item => {
              if (item.id === id) {
                  const newItem = { ...item, isFavorite: !item.isFavorite };
                  saveFace(newItem).catch(console.error); // Sync to DB
                  return newItem;
              }
              return item;
          });
          return next;
      });
  };

  const deleteFace = (e: React.MouseEvent, id: string) => {
      e.stopPropagation(); 
      e.preventDefault();
      
      if (window.confirm(language === 'zh' ? '确定删除这张面容吗？' : 'Delete this face?')) {
          setHistory(prev => {
              const newHistory = prev.filter(item => item.id !== id);
              if (selectedFaceId === id) setSelectedFaceId(null);
              return newHistory;
          });
          deleteFaceFromDB(id).catch(console.error); // Sync to DB
      }
  };

  useEffect(() => {
      const loadFaces = async () => {
          try {
              await initDB();
              let saved = await getFaces();
              
              // Migration Logic: Check LocalStorage
              const localData = localStorage.getItem(STORAGE_KEY);
              if (localData && localData !== 'undefined') {
                  try {
                      const parsed = JSON.parse(localData);
                      if (Array.isArray(parsed) && parsed.length > 0) {
                          console.log("Migrating faces from localStorage to IndexedDB...");
                          // Save to DB
                          for (const item of parsed) {
                              await saveFace(item);
                          }
                          // Clear LocalStorage
                          localStorage.removeItem(STORAGE_KEY);
                          // Reload from DB to get the Blobs correctly deserialized
                          saved = await getFaces();
                      }
                  } catch (e) { console.warn("Migration failed", e); }
              }

              // Sort by timestamp desc
              setHistory(saved.sort((a: any, b: any) => b.timestamp - a.timestamp));
          } catch (e) { console.error("Failed to load faces", e); }
      };
      loadFaces();
  }, []);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    // 1. Collect DNA
    const ethObj = ETHNICITIES.find(e => e.id === ethnicityId);
    const beautyObj = BEAUTY_LEVELS.find(b => b.id === beautyLevelId);
    const faceObj = FACE_SHAPES.find(f => f.id === faceShapeId);
    const eyeSObj = EYE_SHAPES.find(e => e.id === eyeShapeId);
    const eyeCObj = EYE_COLORS.find(e => e.id === eyeColorId);
    const eyebrowObj = EYEBROW_SHAPES.find(e => e.id === eyebrowShapeId);
    const noseObj = NOSE_SHAPES.find(n => n.id === noseShapeId);
    const mouthObj = MOUTH_SHAPES.find(m => m.id === mouthShapeId);
    const hairLObj = HAIR_LENGTHS.find(h => h.id === hairLengthId);
    const hairTObj = HAIR_TEXTURES.find(h => h.id === hairTextureId);
    const hairCObj = HAIR_COLORS.find(h => h.id === hairColorId);
    const skinDObj = SKIN_DETAILS.find(s => s.id === skinDetailId);
    const skinTObj = SKIN_TONES.find(s => s.id === skinToneId);
    const makeupObj = MAKEUP_STYLES.find(m => m.id === makeupId);

    // 2. Build Prompt
    const genderTerm = gender === 'female' ? 'Female' : 'Male';
    let ethnicityTerm = ethObj?.prompt || 'Human';
    let ethnicityLabel = ethObj?.labelZh;

    if (nationalityId && NATIONALITIES[ethnicityId]) {
        const natObj = NATIONALITIES[ethnicityId].find(n => n.id === nationalityId);
        if (natObj) {
            ethnicityTerm = `${natObj.prompt} ${ethnicityTerm}`;
            ethnicityLabel = natObj.labelZh;
        }
    }

    const agePrompt = `${age} years old`;

    const features = [
        beautyObj?.prompt ? `Beauty Level: ${beautyObj.prompt}` : '',
        faceObj?.id !== 'default' ? faceObj?.prompt : '',
        eyeSObj?.id !== 'default' ? `${eyeSObj?.prompt}` : '',
        eyeCObj?.id !== 'default' ? `${eyeCObj?.prompt}` : '',
        eyebrowObj?.id !== 'default' ? `${eyebrowObj?.prompt}` : '',
        noseObj?.id !== 'default' ? `${noseObj?.prompt}` : '',
        mouthObj?.id !== 'default' ? `${mouthObj?.prompt}` : '',
        skinDObj?.id !== 'default' ? `${skinDObj?.prompt}` : '',
        skinTObj?.id !== 'default' ? `${skinTObj?.prompt}` : '',
        makeupObj?.id !== 'none' ? `${makeupObj?.prompt}` : '',
    ].filter(Boolean).join(', ');

    let hairPrompt = `${hairCObj?.prompt}, ${hairLObj?.prompt}, ${hairTObj?.prompt}`;
    if (hairBangs) hairPrompt += ", with bangs";

    const fullPrompt = `
    Generate a professional 2x2 grid photorealistic reference sheet of a ${ethnicityTerm} ${genderTerm}.
    
    **Character DNA (Strict Adherence):**
    - Age: ${agePrompt}
    - Face Structure: ${features}
    - Hair: ${hairPrompt}
    
    **Composition (Strict 2x2 Grid):**
    - Top-Left: Standard portrait headshot, front view, neutral expression.
    - Top-Right: Side profile view showing full head shape.
    - Bottom-Left: 3/4 view looking slightly away.
    - Bottom-Right: Standard portrait headshot, front view, gentle smile.
    
    **Technical Specs:**
    - Aspect Ratio: 1:1 (Square)
    - Resolution: 2048x2048
    - Framing: Medium Close-Up (Head and Shoulders). Do NOT crop the forehead, chin, or hair.
    - Style: 8k resolution, raw photography, sharp focus, studio lighting, hyper-realistic skin texture.
    - Background: Pure white.
    
    Output ONLY the grid image.
    `;

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setError(null);
    setSelectedFaceId(null);
    setStartTime(Date.now()); // Start Timer

    try {
        const promises = Array(imageCount).fill(null).map(() => 
            runGeminiImageGen(
                fullPrompt,
                [],
                'hd',
                controller.signal,
                'xslb-2k-nl', 
                '1:1'
            )
        );

        const results = await Promise.all(promises);
        
        // Calculate Duration
        const now = Date.now();
        const duration = (now - (startTime || now));

        const newFaces: GeneratedFace[] = results.map(base64 => ({
            id: crypto.randomUUID(),
            base64: base64,
            timestamp: now,
            duration: duration,
            isFavorite: false,
            params: { 
                gender, age, ethnicityLabel, 
                desc: `${faceObj?.labelZh || ''} ${hairLObj?.labelZh || ''}` 
            }
        }));

        setHistory(prev => [...newFaces, ...prev]);
        
        // Save to DB
        newFaces.forEach(face => saveFace(face).catch(console.error));

        if (newFaces.length > 0) {
            setSelectedFaceId(newFaces[0].id);
        }
        setViewTab('all');
        await refreshBalance(); 

    } catch (e: any) {
        if (e.name === 'AbortError') return;
        console.error(e);
        setError(language === 'zh' ? '生成失败，请重试' : 'Generation failed.');
    } finally {
        setIsGenerating(false);
        setStartTime(null);
    }
  };

  const handleStop = () => {
      if (abortControllerRef.current) {
          abortControllerRef.current.abort();
          abortControllerRef.current = null;
      }
      setIsGenerating(false);
      setStartTime(null);
  };

  const handleConfirm = async () => {
        if (!selectedFaceId) return;
        setIsConfirming(true);
        
        // Short delay for UI feedback
        await new Promise(resolve => setTimeout(resolve, 300));

        const face = history.find(f => f.id === selectedFaceId);
        if (face) {
            onSelect(face.base64);
            onClose();
        }
        setIsConfirming(false);
  };

  const renderTabButton = (id: Tab, label: string, icon: React.ReactNode) => (
      <button
          onClick={() => setActiveTab(id)}
          className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all w-full
              ${activeTab === id 
                  ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900 shadow-md' 
                  : 'text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
      >
          <div className="w-5 h-5">{icon}</div>
          <span className="text-[10px] font-bold">{label}</span>
      </button>
  );

  const renderOptionGrid = (options: FilterableOption[], selectedId: string | null, setSelected: (id: string) => void, columns: number = 3) => {
      const ageNum = parseInt(age) || 24;
      const validOptions = options.filter(opt => {
          if (opt.minAge && ageNum < opt.minAge) return false;
          if (opt.maxAge && ageNum > opt.maxAge) return false;
          if (opt.gender && opt.gender !== gender) return false;
          if (opt.ethnicity && !opt.ethnicity.includes(ethnicityId)) return false;
          return true;
      });

      return (
        <div className={`grid grid-cols-${columns} gap-2`}>
            {validOptions.map(opt => (
                <button
                    key={opt.id}
                    onClick={() => setSelected(opt.id)}
                    className={`
                        relative rounded-lg border transition-all text-[10px] font-medium 
                        ${opt.icon ? 'p-3 flex flex-col items-center gap-2 h-auto' : 'py-2 px-1 truncate'}
                        ${selectedId === opt.id
                            ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-400 ring-1 ring-blue-500/20'
                            : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:border-stone-300'
                        }`}
                    title={opt.labelEn}
                >
                    {opt.color && (
                        <span className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle border border-black/10" style={{ backgroundColor: opt.color }} />
                    )}
                    {opt.icon && (
                        <div className={`mb-0.5 ${selectedId === opt.id ? 'text-blue-600 dark:text-blue-400' : 'text-stone-400 dark:text-stone-500'}`}>{opt.icon}</div>
                    )}
                    {language === 'zh' ? opt.labelZh : opt.labelEn}
                    {selectedId === opt.id && (
                        <div className="absolute top-0 right-0 w-2 h-2 bg-blue-500 rounded-full -mt-0.5 -mr-0.5 border border-white dark:border-stone-900"></div>
                    )}
                </button>
            ))}
        </div>
      );
  };

  return createPortal(
    <>
      <div 
        className="fixed inset-0 z-[150] flex items-center justify-center bg-stone-950/80 backdrop-blur-md p-4 animate-fade-in"
        onClick={onClose}
      >
        <div 
            className="w-full max-w-6xl h-[90vh] md:h-[85vh] bg-white dark:bg-stone-900 rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col md:flex-row"
            onClick={e => e.stopPropagation()}
        >
            {/* === LEFT COLUMN: Creator Workbench === */}
            {/* Mobile: Top 60% height, Desktop: Left fixed width */}
            <div className="w-full md:w-[420px] h-[60%] md:h-full flex flex-col border-b md:border-b-0 md:border-r border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/50 shrink-0">
                
                {/* 1. Header */}
                <div className="p-5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-white dark:bg-stone-900/80 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clipRule="evenodd" /></svg>
                        </div>
                        <div>
                            <h2 className="font-bold text-lg text-stone-900 dark:text-white leading-tight">
                                {language === 'zh' ? 'AI 捏脸系统' : 'Face Lab'}
                            </h2>
                            <p className="text-[10px] text-stone-500 uppercase tracking-wider font-bold">
                                V 2.0 Pro
                            </p>
                        </div>
                    </div>
                    {/* Mobile Close */}
                    <button onClick={onClose} className="md:hidden p-1.5 bg-stone-200 dark:bg-stone-800 rounded-full text-stone-500">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                {/* 2. Main Content Area */}
                <div className="flex flex-1 overflow-hidden min-h-0">
                    {/* Vertical Tabs Sidebar */}
                    <div className="w-16 flex flex-col items-center gap-2 py-4 border-r border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 shrink-0 overflow-y-auto custom-scrollbar">
                        {renderTabButton('basic', language === 'zh' ? '基础' : 'Basic', <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>)}
                        {renderTabButton('structure', language === 'zh' ? '脸型' : 'Face', <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" /></svg>)}
                        {renderTabButton('features', language === 'zh' ? '五官' : 'Eyes', <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>)}
                        {renderTabButton('hair', language === 'zh' ? '发型' : 'Hair', <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0a2.25 2.25 0 103 0M3.75 6H7.5m3 12h6.075" /></svg>)}
                        {renderTabButton('skin', language === 'zh' ? '特征' : 'Skin', <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" /></svg>)}
                    </div>

                    {/* Scrollable Config Area */}
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6">
                        {/* Tab Content rendered here... (Unchanged) */}
                        {activeTab === 'basic' && (
                            <div className="space-y-5 animate-fade-in">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '性别' : 'Gender'}</label>
                                    <div className="flex p-1 bg-stone-200 dark:bg-stone-800 rounded-lg">
                                        <button onClick={() => setGender('female')} className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${gender === 'female' ? 'bg-white dark:bg-stone-700 shadow text-stone-900 dark:text-white' : 'text-stone-500 hover:text-stone-700'}`}>{language === 'zh' ? '女性' : 'Female'}</button>
                                        <button onClick={() => setGender('male')} className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${gender === 'male' ? 'bg-white dark:bg-stone-700 shadow text-stone-900 dark:text-white' : 'text-stone-500 hover:text-stone-700'}`}>{language === 'zh' ? '男性' : 'Male'}</button>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '具体年龄' : 'Age'}</label>
                                    <div className="relative">
                                        <input type="number" min="1" max="100" value={age} onChange={(e) => setAge(e.target.value)} className="w-full p-3 pl-4 text-lg font-mono font-bold rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all" />
                                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 text-xs font-bold">YEARS OLD</span>
                                    </div>
                                    <div className="flex gap-2 justify-between">
                                        {[5, 10, 18, 24, 35, 60].map(val => (<button key={val} onClick={() => setAge(val.toString())} className="flex-1 py-1 text-[10px] bg-stone-100 dark:bg-stone-800 rounded hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-500">{val}</button>))}
                                    </div>
                                </div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '颜值等级' : 'Beauty Level'}</label>{renderOptionGrid(BEAUTY_LEVELS, beautyLevelId, setBeautyLevelId, 3)}</div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '人种' : 'Ethnicity'}</label>{renderOptionGrid(ETHNICITIES, ethnicityId, setEthnicityId, 2)}</div>
                                {(ethnicityId === 'asian' || ethnicityId === 'caucasian') && NATIONALITIES[ethnicityId] && (
                                    <div className="space-y-2 animate-fade-in-up">
                                        <label className="text-xs font-bold text-stone-500 uppercase flex justify-between">{language === 'zh' ? '特定地区 (可选)' : 'Specific Nationality (Opt)'}{nationalityId && (<button onClick={() => setNationalityId(null)} className="text-[9px] text-red-500 hover:underline">{language === 'zh' ? '清除' : 'Clear'}</button>)}</label>
                                        {renderOptionGrid(NATIONALITIES[ethnicityId], nationalityId, setNationalityId, 3)}
                                    </div>
                                )}
                            </div>
                        )}
                        {activeTab === 'structure' && (
                            <div className="space-y-5 animate-fade-in">
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '脸型轮廓' : 'Face Shape'}</label>{renderOptionGrid(FACE_SHAPES, faceShapeId, setFaceShapeId, 3)}</div>
                            </div>
                        )}
                        {activeTab === 'features' && (
                            <div className="space-y-6 animate-fade-in">
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '眼型' : 'Eye Shape'}</label>{renderOptionGrid(EYE_SHAPES, eyeShapeId, setEyeShapeId, 2)}</div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '瞳孔颜色' : 'Eye Color'}</label>{renderOptionGrid(EYE_COLORS, eyeColorId, setEyeColorId, 3)}</div>
                                <div className="h-px bg-stone-200 dark:bg-stone-800"></div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '眉形' : 'Eyebrows'}</label>{renderOptionGrid(EYEBROW_SHAPES, eyebrowShapeId, setEyebrowShapeId, 2)}</div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '鼻型' : 'Nose Shape'}</label>{renderOptionGrid(NOSE_SHAPES, noseShapeId, setNoseShapeId, 2)}</div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '唇形' : 'Mouth Shape'}</label>{renderOptionGrid(MOUTH_SHAPES, mouthShapeId, setMouthShapeId, 2)}</div>
                            </div>
                        )}
                        {activeTab === 'hair' && (
                            <div className="space-y-6 animate-fade-in">
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '发型风格' : 'Hairstyle'}</label>{renderOptionGrid(HAIR_LENGTHS, hairLengthId, setHairLengthId, 3)}</div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '质感/卷度' : 'Texture'}</label>{renderOptionGrid(HAIR_TEXTURES, hairTextureId, setHairTextureId, 2)}</div>
                                <div className="space-y-2"><div className="flex justify-between items-center"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '刘海' : 'Bangs'}</label><button onClick={() => setHairBangs(!hairBangs)} className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${hairBangs ? 'bg-blue-600' : 'bg-stone-300 dark:bg-stone-600'}`}><span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${hairBangs ? 'translate-x-4.5' : 'translate-x-0.5'}`} /></button></div></div>
                                <div className="h-px bg-stone-200 dark:bg-stone-800"></div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '发色' : 'Color'}</label>{renderOptionGrid(HAIR_COLORS, hairColorId, setHairColorId, 3)}</div>
                            </div>
                        )}
                        {activeTab === 'skin' && (
                            <div className="space-y-6 animate-fade-in">
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '肤色' : 'Skin Tone'}</label>{renderOptionGrid(SKIN_TONES, skinToneId, setSkinToneId, 2)}</div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '皮肤细节/特征' : 'Skin Details'}</label>{renderOptionGrid(SKIN_DETAILS, skinDetailId, setSkinDetailId, 2)}</div>
                                <div className="h-px bg-stone-200 dark:bg-stone-800"></div>
                                <div className="space-y-2"><label className="text-xs font-bold text-stone-500 uppercase">{language === 'zh' ? '妆容风格' : 'Makeup'}</label>{renderOptionGrid(MAKEUP_STYLES, makeupId, setMakeupId, 2)}</div>
                            </div>
                        )}
                    </div>
                </div>

                {/* 3. Action Footer */}
                <div className="p-5 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 shrink-0 space-y-4">
                    {/* Configuration Summary */}
                    <div className="bg-stone-100 dark:bg-stone-800 rounded-lg p-3 mb-2">
                        <div className="flex justify-between items-center mb-2">
                            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                                {language === 'zh' ? '已选配置' : 'Selected Config'}
                            </div>
                            <button 
                                onClick={handleResetConfig}
                                className="text-[10px] text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 flex items-center gap-1 transition-colors"
                                title={language === 'zh' ? '重置所有配置' : 'Reset all configurations'}
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                </svg>
                                {language === 'zh' ? '重置' : 'Reset'}
                            </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5 max-h-12 overflow-y-auto custom-scrollbar">
                            {configSummary.map((tag, i) => (
                                <span key={i} className="text-[10px] px-1.5 py-0.5 bg-white dark:bg-stone-700 border border-stone-200 dark:border-stone-600 rounded text-stone-600 dark:text-stone-300">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider">{language === 'zh' ? '生成数量' : 'Image Count'}</span>
                        <div className="flex bg-stone-100 dark:bg-stone-800 rounded-lg p-1">
                            {[1, 2, 3, 4].map(num => (
                                <button key={num} onClick={() => setImageCount(num)} className={`w-8 h-8 flex items-center justify-center text-xs font-bold rounded-md transition-all ${imageCount === num ? 'bg-white dark:bg-stone-600 text-stone-900 dark:text-white shadow-sm' : 'text-stone-400 hover:text-stone-600 dark:hover:text-stone-300'}`}>{num}</button>
                            ))}
                        </div>
                    </div>
                    {isGenerating ? (
                        <button 
                            onClick={handleStop}
                            className="w-full py-4 rounded-xl font-bold text-base shadow-xl transform active:scale-[0.98] transition-all flex items-center justify-center gap-2 bg-red-600 text-white hover:bg-red-700"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" /></svg>
                            {language === 'zh' ? '停止生成' : 'Stop'}
                        </button>
                    ) : (
                        <button onClick={handleGenerate} className="w-full py-4 rounded-xl font-bold text-base shadow-xl transform active:scale-[0.98] transition-all flex items-center justify-center gap-2 bg-stone-900 dark:bg-white text-white dark:text-stone-900 hover:opacity-90">
                            <span className="text-lg">✨</span>{language === 'zh' ? '生成面容' : 'Generate Face'} (-{imageCount * COST_PER_IMAGE} {t.points})
                        </button>
                    )}
                    {error && <p className="text-[10px] text-red-500 mt-2 text-center">{error}</p>}
                </div>
            </div>

            {/* === RIGHT COLUMN: Gallery & Preview === */}
            {/* Mobile: Bottom 40% height, Desktop: Right flexible width */}
            <div className="flex-1 flex flex-col h-[40%] md:h-full bg-white dark:bg-stone-900 relative min-h-0 border-t md:border-t-0 md:border-l border-stone-200 dark:border-stone-800">
                {/* Top Bar: Tabs & Close (Desktop Only for Close, Mobile moved to top-left header) */}
                <div className="h-16 px-6 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between shrink-0">
                    <div className="flex gap-4">
                        <button onClick={() => setViewTab('all')} className={`text-sm font-bold pb-5 border-b-2 transition-colors ${viewTab === 'all' ? 'text-stone-900 dark:text-white border-stone-900 dark:border-white' : 'text-stone-400 border-transparent hover:text-stone-600'}`}>{language === 'zh' ? '历史记录' : 'History'}</button>
                        <button onClick={() => setViewTab('favorites')} className={`text-sm font-bold pb-5 border-b-2 transition-colors ${viewTab === 'favorites' ? 'text-stone-900 dark:text-white border-stone-900 dark:border-white' : 'text-stone-400 border-transparent hover:text-stone-600'}`}>{language === 'zh' ? '收藏夹' : 'Favorites'}</button>
                    </div>
                    {/* Close Button Desktop Only */}
                    <button onClick={onClose} className="hidden md:block p-2 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full text-stone-400"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>
                </div>

                {/* Gallery Grid */}
                <div className="flex-grow overflow-y-auto p-6 bg-stone-50 dark:bg-stone-950/30 custom-scrollbar">
                    {/* Updated Grid Columns */}
                    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6 pb-20">
                        
                        {/* Loading Skeletons - Only show when in 'all' view to avoid weird states in favorites */}
                        {isGenerating && viewTab === 'all' && Array.from({ length: imageCount }).map((_, i) => (
                            <div key={`loading-${i}`} className="relative aspect-square rounded-xl overflow-hidden border-2 border-stone-200 dark:border-stone-700 bg-stone-200 dark:bg-stone-800 animate-pulse flex flex-col items-center justify-center">
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 dark:via-white/5 to-transparent animate-shimmer" />
                                <div className="z-10 flex flex-col items-center gap-2">
                                    <div className="p-2 rounded-full bg-white/50 dark:bg-black/30 backdrop-blur-sm">
                                        <Spinner />
                                    </div>
                                    {i === 0 && <Timer startTime={startTime || undefined} className="text-[10px] font-mono text-stone-500 dark:text-stone-400 tracking-wider" />}
                                </div>
                            </div>
                        ))}

                        {/* Generated Faces */}
                        {displayedFaces.map(face => (
                            <div 
                                key={face.id} 
                                onClick={() => setSelectedFaceId(face.id)} 
                                className={`
                                    relative group aspect-square rounded-xl overflow-hidden cursor-pointer border-2 transition-all 
                                    ${selectedFaceId === face.id ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-stone-200 dark:border-stone-700 hover:border-stone-300'}
                                `}
                            >
                                <img 
                                  src={face.base64} 
                                  alt="Face" 
                                  className="w-full h-full object-cover" 
                                  onError={(e) => {
                                      const img = e.target as HTMLImageElement;
                                      img.style.display = 'none'; 
                                      img.parentElement?.classList.add('bg-stone-200', 'flex', 'items-center', 'justify-center');
                                  }}
                                />
                                
                                {/* Info Badge */}
                                <div className="absolute bottom-0 left-0 right-0 bg-black/70 backdrop-blur-sm p-2 text-white text-[10px] transform translate-y-full group-hover:translate-y-0 transition-transform duration-200 z-10">
                                    <div className="font-bold flex justify-between">
                                        <span>{face.params.ethnicityLabel} · {face.params.age}yo</span>
                                        {face.duration && <span className="text-stone-300">{(face.duration / 1000).toFixed(1)}s</span>}
                                    </div>
                                    <div className="opacity-80 truncate text-[9px]">{face.params.desc}</div>
                                </div>

                                {/* Actions - High Z-index to ensure clickability */}
                                <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                                    <button 
                                        onClick={(e) => toggleFavorite(e, face.id)} 
                                        className={`p-1.5 rounded-full backdrop-blur-sm shadow-sm transition-transform hover:scale-110 ${face.isFavorite ? 'bg-rose-500 text-white' : 'bg-white/90 text-stone-500 hover:bg-white'}`}
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5"><path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" /></svg>
                                    </button>
                                    <button 
                                        onClick={(e) => deleteFace(e, face.id)} 
                                        className="p-1.5 rounded-full bg-white/90 text-stone-500 hover:bg-red-500 hover:text-white backdrop-blur-sm shadow-sm transition-all hover:scale-110"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5"><path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 001.5.06l.3-7.5z" clipRule="evenodd" /></svg>
                                    </button>
                                </div>

                                {/* Zoom Button - Lower Z-index than actions */}
                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-0">
                                    <button onClick={(e) => { e.stopPropagation(); setZoomedFace(face.base64); }} className="p-3 bg-black/40 hover:bg-black/60 backdrop-blur-sm rounded-full text-white pointer-events-auto transform hover:scale-110 transition-all"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM10.5 7.5v6m3-3h-6" /></svg></button>
                                </div>

                                {/* Selected Checkmark */}
                                {selectedFaceId === face.id && (<div className="absolute inset-0 border-4 border-blue-500 rounded-xl pointer-events-none z-10"><div className="absolute top-2 left-2 bg-blue-500 text-white p-1 rounded-full shadow-lg"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3"><path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.739a.75.75 0 011.04-.208z" clipRule="evenodd" /></svg></div></div>)}
                            </div>
                        ))}
                        
                        {displayedFaces.length === 0 && !isGenerating && (
                            <div className="col-span-full h-32 md:h-64 flex flex-col items-center justify-center text-stone-400 gap-3">
                                <div className="w-16 h-16 md:w-20 md:h-20 bg-stone-100 dark:bg-stone-800 rounded-full flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor" className="w-8 h-8 md:w-10 md:h-10"><path strokeLinecap="round" strokeLinejoin="round" d="M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.414-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z" /></svg>
                                </div>
                                <p className="text-sm font-medium">{language === 'zh' ? '暂无面容数据，请在配置后生成' : 'No faces yet. Configure and generate.'}</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Bottom Bar: Use Button */}
                <div className="p-4 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 absolute bottom-0 left-0 right-0">
                    <div className="flex justify-between items-center">
                        <span className="text-sm text-stone-500 dark:text-stone-400">{selectedFaceId ? (language === 'zh' ? '已选择 1 张面容' : '1 face selected') : ''}</span>
                        <button
                            onClick={handleConfirm}
                            disabled={!selectedFaceId || isConfirming}
                            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-md transition-all transform active:scale-95 flex items-center gap-2"
                        >
                            {isConfirming ? (
                                <>
                                    <Spinner />
                                    <span>{language === 'zh' ? '处理中...' : 'Processing...'}</span>
                                </>
                            ) : (
                                <>
                                    <span>{language === 'zh' ? '确认使用此面容' : 'Use This Face'}</span>
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" /></svg>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* Zoom Modal */}
      {zoomedFace && (
          <ImageModal 
              images={[zoomedFace]} 
              initialIndex={0} 
              onClose={() => setZoomedFace(null)} 
              altText="Face Preview"
              zIndex={200}
          />
      )}
    </>,
    document.body
  );
};
