
'use client';

import React from 'react';
import type { Goal } from '@/types/goal';
import { GoalItem } from './goal-item';

interface GoalListProps {
  goals: Goal[];
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onEditGoal: (id: string, newText: string, newApproxTimeMinutes?: number) => void;
  onAddSubtask: (goalId: string, text: string) => void;
  onToggleSubtask: (goalId: string, subtaskId: string) => void;
  onDeleteSubtask: (goalId: string, subtaskId: string) => void;
  onEditSubtask: (goalId: string, subtaskId: string, newText: string) => void;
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
          onAddSubtask={onAddSubtask}
          onToggleSubtask={onToggleSubtask}
          onDeleteSubtask={onDeleteSubtask}
          onEditSubtask={onEditSubtask}
          listType={listType}
        />
      ))}
    </ul>
  );
}

