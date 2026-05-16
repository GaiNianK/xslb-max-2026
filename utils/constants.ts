
import { AIModelParams, TryOnCategory, TryOnLightingType, PoseType, LightingType } from '../types';

export const AI_MODEL_DEFAULT_PARAMS: AIModelParams = {
    ethnicity: 'Asian',
    gender: 'Female',
    age: 'Young (20-30)',
    bodyType: 'Standard',
    height: 'Unspecified',
    hairstyle: 'Unspecified',
    hairColor: 'Unspecified',
    pose: 'Unspecified',
    camera: 'Standard',
    shotType: 'FullBody',
    expression: 'Smile',
    lighting: 'Natural',
    background: 'Auto',
    aspectRatio: '3:4',
    customPrompt: ''
};

export const FIXED_POSES_SELFIE: PoseType[] = [
    'Selfie_Basic_HighAngle', 'Selfie_Basic_LowAngle', 'Selfie_Basic_SideAngle', 'Selfie_Basic_Straight',
    'Selfie_Gesture_Peace', 'Selfie_Gesture_HeartCheek', 'Selfie_Gesture_FingerHeart',
    'Selfie_Expression_Wink', 'Selfie_Expression_Pout', 'Selfie_Expression_Tongue',
    'Selfie_Hand_Chin', 'Selfie_Hand_Cheek', 'Selfie_Hand_Hair',
    'Selfie_Prop_Glasses', 'Selfie_Expression_LaughingCover', 'Selfie_Gesture_CoverOneEye',
    'Selfie_Gesture_ThumbsUp', 'Selfie_Gesture_Salute', 'Selfie_Gesture_FrameFace',
    'Selfie_Prop_Drink', 'Selfie_Mirror_Full_BlockFace', 'Selfie_Mirror_Full_Side',
    'Selfie_Mirror_Half', 'Selfie_Mirror_Squat', 'Selfie_Mirror_SitFloor',
    'Selfie_Mirror_OOTD', 'Selfie_Mirror_Flash', 'Selfie_Car_Passenger', 'Selfie_Car_Driver',
    'Selfie_Bed_Lying', 'Selfie_Bed_Propped', 'Selfie_Gym_Mirror', 'Selfie_Gym_Tired',
    'Selfie_Outdoor_SunShield', 'Selfie_Outdoor_Golden', 'Selfie_Action_Walking',
    'Selfie_Action_LookAway', 'Selfie_Gesture_Shush', 'Selfie_Gesture_BlowKiss',
    'Selfie_Expression_Surprised', 'Selfie_Expression_Cool', 'Selfie_Pose_HeadRest',
    'Selfie_Hold_TwoHands', 'Selfie_Angle_WideHigh', 'Selfie_Context_WindowReflect',
    'Selfie_Gesture_Hug', 'Selfie_Action_Eating', 'Selfie_Gesture_FrameEyes',
    'Selfie_Focus_CloseUp', 'Selfie_Style_Silhouette'
];

export const FIXED_POSES_DAILY: PoseType[] = [
    'Daily_Standing', 'Daily_Sitting', 'Daily_Walking', 'Daily_Standing_Relaxed',
    'Daily_Standing_CrossedLegs', 'Daily_Standing_OneLeg', 'Daily_Leaning_Wall_Back',
    'Daily_Leaning_Wall_Side', 'Daily_Leaning_Table', 'Daily_Leaning_Railing',
    'Daily_Arms_Crossed', 'Daily_Hands_Hips', 'Daily_Hands_Pockets',
    'Daily_Adjusting_Hair', 'Daily_Adjusting_Clothes', 'Daily_Looking_Watch',
    'Daily_Phone_Texting', 'Daily_Phone_Call', 'Daily_Bag_Shoulder', 'Daily_Bag_Hand',
    'Daily_Coffee_Drink', 'Daily_Coffee_Hold', 'Daily_Walking_Toward', 'Daily_Walking_Away',
    'Daily_Walking_Side', 'Daily_Walking_LookBack', 'Daily_Running_Jog', 'Daily_Stretching',
    'Daily_Sitting_Chair_Straight', 'Daily_Sitting_Chair_Relaxed', 'Daily_Sitting_LegsCrossed',
    'Daily_Sitting_Cafe_Table', 'Daily_Sitting_Stool', 'Daily_Sitting_Floor_Cross',
    'Daily_Sitting_Floor_Side', 'Daily_Sitting_Steps', 'Daily_Sitting_Bench',
    'Daily_Squatting', 'Daily_Kneeling', 'Daily_Selfie_Hand', 'Daily_Selfie_Mirror',
    'Daily_Waving', 'Daily_Pointing', 'Daily_Shushing', 'Daily_Thinking',
    'Daily_Laughing_Cover', 'Daily_Surprised', 'Daily_Shopping_Bags', 'Daily_Umbrella',
    'Daily_Book_Reading', 'Daily_Laptop_Type', 'Daily_Flower_Smell', 'Daily_Camera_Photo'
];

export const FIXED_POSES_ECOM: PoseType[] = [
    'Ecom_Front', 'Ecom_Side', 'Ecom_Back', 'Ecom_ThreeQuarter',
    'Ecom_Standing_LegsApart', 'Ecom_Standing_OneLeg', 'Ecom_Standing_CrossedLegs',
    'Ecom_Standing_LeanBack', 'Ecom_Standing_LeanSide', 'Ecom_Hands_Hips',
    'Ecom_Hands_Pockets_Both', 'Ecom_Hands_Pockets_One', 'Ecom_Hands_Folded_Front',
    'Ecom_Hands_Folded_Back', 'Ecom_Hands_Chin', 'Ecom_Hands_Hair', 'Ecom_Hands_Face',
    'Ecom_Hands_Collar', 'Ecom_Hands_Lapel', 'Ecom_Walking_Toward_Camera',
    'Ecom_Walking_Away_Camera', 'Ecom_Walking_Side_Profile', 'Ecom_Walking_Looking_Back',
    'Ecom_Movement_Spin', 'Ecom_Movement_Jump', 'Ecom_Movement_Step', 'Ecom_Movement_Kick',
    'Ecom_Sitting_Stool_Straight', 'Ecom_Sitting_Stool_Lean', 'Ecom_Sitting_Chair_Relaxed',
    'Ecom_Sitting_Chair_Formal', 'Ecom_Sitting_Floor_CrossLegged', 'Ecom_Sitting_Floor_Side',
    'Ecom_Sitting_Floor_Lean', 'Ecom_Squatting_Casual', 'Ecom_Kneeling_One',
    'Ecom_Look_Down', 'Ecom_Look_Up', 'Ecom_Look_Side', 'Ecom_Look_Shoulder',
    'Ecom_Expression_Laughing', 'Ecom_Expression_Serious', 'Ecom_Expression_Smile',
    'Ecom_Prop_Bag_Hold', 'Ecom_Prop_Bag_Shoulder', 'Ecom_Prop_Phone_Look',
    'Ecom_Prop_Phone_Talk', 'Ecom_Prop_Glasses_Touch', 'Ecom_Prop_Hat_Touch',
    'Ecom_Prop_Coffee', 'Ecom_Jacket_Shoulder', 'Ecom_Showcase_Shoes',
    'Ecom_Showcase_Back_Detail', 'Ecom_Showcase_Side_Detail'
];

export const TRY_ON_CATEGORIES: TryOnCategory[] = [
    'auto', 'tops', 'bottoms', 'one-piece', 'outerwear', 'shoes', 'underwear', 'underwear2', 
    'stockings', 'briefs', 'socks', 'hat', 'beachwear', 'bag', 'full-body', 'accessories', 'layering', 'knitwear'
];

export const TRY_ON_LIGHTING_OPTIONS: TryOnLightingType[] = [
    'ApparelHighlight', 'Natural', 'Studio', 'Soft', 'Warm', 'Cool', 
    'Sunset', 'GoldenHour', 'Rembrandt', 'Cinematic', 'Cyberpunk', 
    'Neon', 'Dramatic', 'Backlight', 'RimLight', 'Stage', 'Hard', 
    'Moody', 'Fashion', 'Butterfly', 'Split'
];

export const AI_POSES: PoseType[] = [
    'Auto', 'Lifestyle', 'Ecommerce', 'Influencer', 'Selfie', 'Grid4', 
    'KidsPhoto', 'Motion', 'Master', 'Supermodel'
];

export const BG_LIGHTING_OPTIONS: LightingType[] = [
    'Natural', 'Studio', 'Warm', 'Cool', 'Sunset', 'Cyberpunk', 'Dramatic', 'Soft'
];

export const CREDIT_COSTS = {
    IMAGE_SD: 2,
    IMAGE_HD: 6,
    IMAGE_UHD: 6,
    VIDEO_SD: 5,
    VIDEO_HD: 15,
    PORTRAIT_VIDEO_FAST: 5,
    PORTRAIT_VIDEO_STD: 12
};
