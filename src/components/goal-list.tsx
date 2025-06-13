
'use client';

import React from 'react';
import type { Goal } from '@/types/goal';
import { GoalItem } from './goal-item';
import { Droppable, Draggable } from 'react-beautiful-dnd';

interface GoalListProps {
  goals: Goal[];
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onEditGoal: (id: string, updates: Partial<Omit<Goal, 'id' | 'subtasks'>>) => void;
  onAddSubtask: (goalId: string, text: string, approximateTimeMinutes?: number) => void; 
  onToggleSubtask: (goalId: string, subtaskId: string) => void;
  onDeleteSubtask: (goalId: string, subtaskId: string) => void;
  onEditSubtask: (goalId: string, subtaskId: string, newText: string, newApproxTimeMinutes?: number) => void;
  listType: 'today' | 'completed';
  listId: string; // For react-beautiful-dnd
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
  listType,
  listId,
}: GoalListProps) {
  return (
    <Droppable droppableId={listId} isDropDisabled={false}>
      {(provided) => (
        <ul 
          className="space-y-3"
          {...provided.droppableProps}
          ref={provided.innerRef}
        >
          {goals.map((goal, index) => (
            <Draggable key={goal.id} draggableId={goal.id} index={index}>
              {(providedDraggable) => (
                <div
                  ref={providedDraggable.innerRef}
                  {...providedDraggable.draggableProps}
                  // {...providedDraggable.dragHandleProps} // We'll use a custom handle in GoalItem
                >
                  <GoalItem
                    goal={goal}
                    onToggleGoal={onToggleGoal}
                    onDeleteGoal={onDeleteGoal}
                    onEditGoal={onEditGoal}
                    onAddSubtask={onAddSubtask}
                    onToggleSubtask={onToggleSubtask}
                    onDeleteSubtask={onDeleteSubtask}
                    onEditSubtask={onEditSubtask}
                    listType={listType}
                    dragHandleProps={providedDraggable.dragHandleProps} // Pass drag handle props
                  />
                </div>
              )}
            </Draggable>
          ))}
          {provided.placeholder}
        </ul>
      )}
    </Droppable>
  );
}

