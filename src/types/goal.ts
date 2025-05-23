
export interface Subtask {
  id: string;
  text: string;
  completed: boolean;
  approximateTimeMs?: number; // Added approximate time in milliseconds
}

export interface Goal {
  id: string;
  text: string;
  completed: boolean;
  subtasks?: Subtask[];
  approximateTimeMs?: number;
}
