
export interface Joint {
    id: number;
    name: string;
    color: string; // Hex color for the joint circle
    radius: number;
}

export interface Bone {
    from: number;
    to: number;
    color: string; // Hex color for the bone line
}

export interface PosePreset {
    name: string;
    nameZh: string;
    joints: { x: number; y: number }[]; // Normalized 0-1 coordinates
}

// OpenPose Standard Keypoints (Simplified 18 points body)
// 0: Nose, 1: Neck, 2: RSh, 3: RElb, 4: RWri, 5: LSh, 6: LElb, 7: LWri, 
// 8: RHip, 9: RKnee, 10: RAnk, 11: LHip, 12: LKnee, 13: LAnk, 14: REye, 15: LEye, 16: REar, 17: LEar

export const SKELETON_JOINTS: Joint[] = [
    { id: 0, name: "Nose", color: "#ff0000", radius: 4 },
    { id: 1, name: "Neck", color: "#ffaa00", radius: 4 },
    { id: 2, name: "R-Shoulder", color: "#ffaa00", radius: 4 },
    { id: 3, name: "R-Elbow", color: "#ffaa00", radius: 4 },
    { id: 4, name: "R-Wrist", color: "#ffaa00", radius: 4 },
    { id: 5, name: "L-Shoulder", color: "#00ffaa", radius: 4 },
    { id: 6, name: "L-Elbow", color: "#00ffaa", radius: 4 },
    { id: 7, name: "L-Wrist", color: "#00ffaa", radius: 4 },
    { id: 8, name: "R-Hip", color: "#ffaa00", radius: 4 },
    { id: 9, name: "R-Knee", color: "#ffaa00", radius: 4 },
    { id: 10, name: "R-Ankle", color: "#ffaa00", radius: 4 },
    { id: 11, name: "L-Hip", color: "#00ffaa", radius: 4 },
    { id: 12, name: "L-Knee", color: "#00ffaa", radius: 4 },
    { id: 13, name: "L-Ankle", color: "#00ffaa", radius: 4 },
    { id: 14, name: "R-Eye", color: "#ff0000", radius: 3 },
    { id: 15, name: "L-Eye", color: "#ff0000", radius: 3 },
    { id: 16, name: "R-Ear", color: "#ff0000", radius: 3 },
    { id: 17, name: "L-Ear", color: "#ff0000", radius: 3 },
];

export const SKELETON_BONES: Bone[] = [
    { from: 1, to: 0, color: "#ff0055" }, // Neck -> Nose
    { from: 1, to: 2, color: "#ff5500" }, // Neck -> RSh
    { from: 2, to: 3, color: "#ffaa00" }, // RSh -> RElb
    { from: 3, to: 4, color: "#ffff00" }, // RElb -> RWri
    { from: 1, to: 5, color: "#55ff00" }, // Neck -> LSh
    { from: 5, to: 6, color: "#00ff55" }, // LSh -> LElb
    { from: 6, to: 7, color: "#00ffaa" }, // LElb -> LWri
    { from: 1, to: 8, color: "#ff0000" }, // Neck -> RHip (Simplified spine connection)
    { from: 8, to: 9, color: "#ffaa00" }, // RHip -> RKnee
    { from: 9, to: 10, color: "#ffff00" }, // RKnee -> RAnk
    { from: 1, to: 11, color: "#00aa00" }, // Neck -> LHip (Simplified spine connection)
    { from: 11, to: 12, color: "#00ffaa" }, // LHip -> LKnee
    { from: 12, to: 13, color: "#00ffff" }, // LKnee -> LAnk
    { from: 0, to: 14, color: "#aa00ff" }, // Nose -> REye
    { from: 14, to: 16, color: "#ff00aa" }, // REye -> REar
    { from: 0, to: 15, color: "#5500ff" }, // Nose -> LEye
    { from: 15, to: 17, color: "#0055ff" }, // LEye -> LEar
];

// Parent -> Children mapping for FK (Forward Kinematics)
export const HIERARCHY_TREE: Record<number, number[]> = {
    1: [0, 2, 5, 8, 11], // Neck moves Head(0), Shoulders(2,5), Hips(8,11)
    0: [14, 15],         // Nose moves Eyes
    14: [16],            // REye moves REar
    15: [17],            // LEye moves LEar
    2: [3],              // RSh moves RElb
    3: [4],              // RElb moves RWri
    5: [6],              // LSh moves LElb
    6: [7],              // LElb moves LWri
    8: [9],              // RHip moves RKnee
    9: [10],             // RKnee moves RAnk
    11: [12],            // LHip moves LKnee
    12: [13]             // LKnee moves LAnk
};

// Presets (Normalized coordinates 0-1)
export const POSE_PRESETS: PosePreset[] = [
    {
        name: "Standing",
        nameZh: "标准站立",
        joints: [
            {x:0.50, y:0.15}, {x:0.50, y:0.25}, // Nose, Neck
            {x:0.42, y:0.25}, {x:0.38, y:0.40}, {x:0.35, y:0.55}, // R Arm
            {x:0.58, y:0.25}, {x:0.62, y:0.40}, {x:0.65, y:0.55}, // L Arm
            {x:0.45, y:0.50}, {x:0.45, y:0.70}, {x:0.45, y:0.90}, // R Leg
            {x:0.55, y:0.50}, {x:0.55, y:0.70}, {x:0.55, y:0.90}, // L Leg
            {x:0.48, y:0.13}, {x:0.52, y:0.13}, {x:0.46, y:0.14}, {x:0.54, y:0.14} // Face
        ]
    },
    {
        name: "Walking",
        nameZh: "自然行走",
        joints: [
            {x:0.50, y:0.15}, {x:0.50, y:0.25},
            {x:0.42, y:0.25}, {x:0.40, y:0.40}, {x:0.45, y:0.50}, // R Arm (Swing back)
            {x:0.58, y:0.25}, {x:0.60, y:0.40}, {x:0.55, y:0.50}, // L Arm (Swing fwd)
            {x:0.45, y:0.50}, {x:0.48, y:0.70}, {x:0.45, y:0.90}, // R Leg (Straight)
            {x:0.55, y:0.50}, {x:0.60, y:0.65}, {x:0.52, y:0.80}, // L Leg (Lifted)
            {x:0.48, y:0.13}, {x:0.52, y:0.13}, {x:0.46, y:0.14}, {x:0.54, y:0.14}
        ]
    },
    {
        name: "Sitting",
        nameZh: "坐姿",
        joints: [
            {x:0.50, y:0.25}, {x:0.50, y:0.35},
            {x:0.42, y:0.35}, {x:0.38, y:0.50}, {x:0.45, y:0.55}, // R Arm
            {x:0.58, y:0.35}, {x:0.62, y:0.50}, {x:0.55, y:0.55}, // L Arm
            {x:0.45, y:0.60}, {x:0.35, y:0.65}, {x:0.35, y:0.85}, // R Leg (Bent)
            {x:0.55, y:0.60}, {x:0.65, y:0.65}, {x:0.65, y:0.85}, // L Leg (Bent)
            {x:0.48, y:0.23}, {x:0.52, y:0.23}, {x:0.46, y:0.24}, {x:0.54, y:0.24}
        ]
    },
    {
        name: "T-Pose",
        nameZh: "T形展示",
        joints: [
            {x:0.50, y:0.15}, {x:0.50, y:0.25},
            {x:0.42, y:0.25}, {x:0.25, y:0.25}, {x:0.10, y:0.25}, // R Arm (Straight out)
            {x:0.58, y:0.25}, {x:0.75, y:0.25}, {x:0.90, y:0.25}, // L Arm (Straight out)
            {x:0.45, y:0.50}, {x:0.45, y:0.70}, {x:0.45, y:0.90}, 
            {x:0.55, y:0.50}, {x:0.55, y:0.70}, {x:0.55, y:0.90}, 
            {x:0.48, y:0.13}, {x:0.52, y:0.13}, {x:0.46, y:0.14}, {x:0.54, y:0.14}
        ]
    },
    {
        name: "Hands Hips",
        nameZh: "双手叉腰",
        joints: [
            {x:0.50, y:0.15}, {x:0.50, y:0.25},
            {x:0.42, y:0.25}, {x:0.35, y:0.40}, {x:0.44, y:0.48}, // R Arm
            {x:0.58, y:0.25}, {x:0.65, y:0.40}, {x:0.56, y:0.48}, // L Arm
            {x:0.45, y:0.50}, {x:0.45, y:0.70}, {x:0.45, y:0.90}, 
            {x:0.55, y:0.50}, {x:0.55, y:0.70}, {x:0.55, y:0.90}, 
            {x:0.48, y:0.13}, {x:0.52, y:0.13}, {x:0.46, y:0.14}, {x:0.54, y:0.14}
        ]
    }
];
