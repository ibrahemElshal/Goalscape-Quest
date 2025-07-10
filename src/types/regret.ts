// src/types/regret.ts

export const EMOTION_OPTIONS = ['😞', '😤', '😢', '🤔', '🤷‍♀️', '🤦‍♂️'];

export interface RegretEntry {
  id: string;
  title: string;
  description?: string;
  emotion: string;
  timestamp: number;
}
