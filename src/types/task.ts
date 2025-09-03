// src/types/task.ts

export interface ScheduledTask {
  id: string;
  title: string;
  time: string; // "HH:MM" format
  date: string; // "YYYY-MM-DD" format
  description?: string;
  status: 'upcoming' | 'done' | 'missed';
}
