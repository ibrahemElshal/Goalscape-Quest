// src/types/skill.ts

export interface Condition {
  type: 'task_completion' | 'time_logged' | 'goal_completed';
  description: string;
  target: number;
  current: number;
}

export interface Reward {
  badge?: string;
  skillPoints?: number;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  conditions: Condition[];
  reward: Reward;
  status: 'locked' | 'in_progress' | 'unlocked';
  dependencies?: string[];
  level?: 'Beginner' | 'Intermediate' | 'Expert';
}
