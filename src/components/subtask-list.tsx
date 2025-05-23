
'use client';

import React from 'react';
import type { Subtask } from '@/types/goal';
import { SubtaskItem } from './subtask-item'; 

interface SubtaskListProps {
  goalId: string;
  subtasks: Subtask[];
  onToggleSubtask: (goalId: string, subtaskId: string) => void;
  onDeleteSubtask: (goalId: string, subtaskId: string) => void;
  onEditSubtask: (goalId: string, subtaskId: string, newText: string, newApproxTimeMinutes?: number) => void; // Updated signature
  parentCompleted: boolean;
}

export function SubtaskList({
  goalId,
  subtasks,
  onToggleSubtask,
  onDeleteSubtask,
  onEditSubtask,
  parentCompleted
}: SubtaskListProps) {
  return (
    <ul className="space-y-1 mt-1 border-l border-border pl-3 ml-1">
      {subtasks.map((subtask) => (
        <SubtaskItem
          key={subtask.id}
          goalId={goalId}
          subtask={subtask}
          onToggleSubtask={onToggleSubtask}
          onDeleteSubtask={onDeleteSubtask}
          onEditSubtask={onEditSubtask} // Pass the updated prop
          parentCompleted={parentCompleted}
        />
      ))}
    </ul>
  );
}
