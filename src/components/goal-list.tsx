
'use client';

import React from 'react';
import type { Goal } from '@/types/goal';
import { GoalItem } from './goal-item';

interface GoalListProps {
  goals: Goal[];
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onEditGoal: (id: string, newText: string, newApproxTimeMinutes?: number) => void;
  onAddSubtask: (goalId: string, text: string, approximateTimeMinutes?: number) => void; // Updated signature
  onToggleSubtask: (goalId: string, subtaskId: string) => void;
  onDeleteSubtask: (goalId: string, subtaskId: string) => void;
  onEditSubtask: (goalId: string, subtaskId: string, newText: string, newApproxTimeMinutes?: number) => void; // Updated signature
  listType: 'today' | 'completed';
}

export function GoalList({
  goals,
  onToggleGoal,
  onDeleteGoal,
  onEditGoal,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onEditSubtask,
  listType
}: GoalListProps) {
  return (
    <ul className="space-y-3">
      {goals.map((goal) => (
        <GoalItem
          key={goal.id}
          goal={goal}
          onToggleGoal={onToggleGoal}
          onDeleteGoal={onDeleteGoal}
          onEditGoal={onEditGoal}
          onAddSubtask={onAddSubtask} // Pass updated prop
          onToggleSubtask={onToggleSubtask}
          onDeleteSubtask={onDeleteSubtask}
          onEditSubtask={onEditSubtask} // Pass updated prop
          listType={listType}
        />
      ))}
    </ul>
  );
}
