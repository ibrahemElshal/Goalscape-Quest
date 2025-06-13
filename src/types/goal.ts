
export type GoalPriority = 'low' | 'medium' | 'high';

export interface Subtask {
  id: string;
  text: string;
  completed: boolean;
  approximateTimeMs?: number; 
}

export interface Goal {
  id: string;
  text: string;
  completed: boolean;
  subtasks?: Subtask[];
  approximateTimeMs?: number;
  priority?: GoalPriority;
}
