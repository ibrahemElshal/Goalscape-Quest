export interface Subtask {
  id: string;
  text: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  text: string;
  completed: boolean;
  subtasks?: Subtask[];
  approximateTimeMs?: number; // Added approximate time in milliseconds
}
