
export interface PresetFace {
  id: string;
  url: string;
  gender: 'female' | 'male';
  ethnicity: string;
  label: string;
}

export const PRESET_FACES: PresetFace[] = [
  // Female - Asian
  {
    id: 'f_asian_1',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&h=500&fit=crop',
    gender: 'female',
    ethnicity: 'Asian',
    label: 'Asian Chic'
  },
  {
    id: 'f_asian_2',
    url: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=500&h=500&fit=crop',
    gender: 'female',
    ethnicity: 'Asian',
    label: 'Elegant'
  },
  // Female - Western
  {
    id: 'f_white_1',
    url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500&h=500&fit=crop',
    gender: 'female',
    ethnicity: 'Caucasian',
    label: 'Classic'
  },
  {
    id: 'f_white_2',
    url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&h=500&fit=crop',
    gender: 'female',
    ethnicity: 'Caucasian',
    label: 'Modern'
  },
  // Female - Diverse
  {
    id: 'f_black_1',
    url: 'https://images.unsplash.com/photo-1531123414780-f74242c2b052?w=500&h=500&fit=crop',
    gender: 'female',
    ethnicity: 'Black',
    label: 'Radiant'
  },
  
  // Male
  {
    id: 'm_asian_1',
    url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&h=500&fit=crop',
    gender: 'male',
    ethnicity: 'Asian',
    label: 'Sharp'
  },
  {
    id: 'm_white_1',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500&h=500&fit=crop',
    gender: 'male',
    ethnicity: 'Caucasian',
    label: 'Casual'
  },
  {
    id: 'm_black_1',
    url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=500&h=500&fit=crop',
    gender: 'male',
    ethnicity: 'Black',
    label: 'Cool'
  }
];
