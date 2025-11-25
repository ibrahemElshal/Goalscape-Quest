// src/types/long-task.ts

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface LongTask {
  id: string;
  title: string;
  description: string;
  milestones: Milestone[];
}
