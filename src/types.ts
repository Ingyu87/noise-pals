export type ViewType = 'meter' | 'animals' | 'history' | 'tips';

export interface Animal {
  id: string;
  name: string;
  role: string;
  image: string;
  unlocked: boolean;
  lockCondition?: string;
  color: string;
}

export interface NoiseRecord {
  time: string;
  level: number;
  isLoud: boolean;
}
