{'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { Goal, Subtask } from '@/types/goal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Trash2, Edit, Save, X, Plus, ListTodo, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SubtaskList } from './subtask-list'; // Import SubtaskList
import { Progress } from '@/components/ui/progress'; // Import Progress

interface GoalItemProps {
  goal: Goal;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onEditGoal: (id: string, newText: string) => void;
  onAddSubtask: (goalId: string, text: string) => void;
  onToggleSubtask: (goalId: string, subtaskId: string) => void;
  onDeleteSubtask: (goalId: string, subtaskId: string) => void;
  onEditSubtask: (goalId: string, subtaskId: string, newText: string) => void;
  listType: 'today' | 'completed';
}

export function GoalItem({
  goal,
  onToggleGoal,
  onDeleteGoal,
  onEditGoal,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onEditSubtask,
  listType
}: GoalItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(goal.text);
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [showSubtasks, setShowSubtasks] = useState(true); // Default to showing subtasks
  const [showAddSubtask, setShowAddSubtask] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const subtaskInputRef = useRef<HTMLInputElement>(null);

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = () => {
    if (editText.trim() !== '') {
      onEditGoal(goal.id, editText.trim());
      setIsEditing(false);
    } else {
      setEditText(goal.text); // Revert if empty
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setEditText(goal.text);
    setIsEditing(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleSave();
    } else if (event.key === 'Escape') {
      handleCancel();
    }
  };

  const handleAddSubtaskClick = () => {
      setShowAddSubtask(true);
      setShowSubtasks(true); // Ensure subtasks are visible when adding
  };

  const handleAddSubtaskSubmit = (e?: React.FormEvent) => {
     e?.preventDefault();
    if (newSubtaskText.trim() !== '') {
      onAddSubtask(goal.id, newSubtaskText.trim());
      setNewSubtaskText('');
      setShowAddSubtask(false); // Hide input after adding
    }
  };

   const handleSubtaskKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleAddSubtaskSubmit();
    } else if (event.key === 'Escape') {
       setNewSubtaskText('');
       setShowAddSubtask(false);
    }
  };

  const handleCancelAddSubtask = () => {
    setNewSubtaskText('');
    setShowAddSubtask(false);
  };


  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

   useEffect(() => {
    if (showAddSubtask && subtaskInputRef.current) {
      subtaskInputRef.current.focus();
    }
  }, [showAddSubtask]);

  const hasSubtasks = goal.subtasks && goal.subtasks.length > 0;
  const completedSubtasks = goal.subtasks?.filter(st => st.completed).length ?? 0;
  const totalSubtasks = goal.subtasks?.length ?? 0;
  const subtaskProgress = totalSubtasks > 0 ? (completedSubtasks / totalSubtasks) * 100 : 0;


  return (
    <li className="flex flex-col p-3 bg-card rounded-lg shadow-sm hover:shadow-md transition-all duration-200 group animate-fade-in space-y-2 text-card-foreground">
       {/* Main Goal Row */}
      <div className="flex items-center space-x-3">
        {/* Checkbox or Subtask Icon */}
        {hasSubtasks ? (
           <Button variant="ghost" size="icon" onClick={() => setShowSubtasks(!showSubtasks)} className="h-6 w-6 -ml-1" aria-label={showSubtasks ? "Hide subtasks" : "Show subtasks"}>
             {showSubtasks ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
           </Button>
        ) : (
          <Checkbox
            id={`goal-${goal.id}`}
            checked={goal.completed}
            onCheckedChange={() => onToggleGoal(goal.id)}
            className="transition-transform duration-200 ease-in-out transform group-hover:scale-110"
            aria-label={goal.completed ? 'Mark goal as incomplete' : 'Mark goal as complete'}
            disabled={isEditing} // Disable checkbox while editing goal text
          />
        )}

        {/* Goal Text or Edit Input */}
        {isEditing ? (
          <div className="flex-grow flex items-center space-x-2">
            <Input
              ref={inputRef}
              type="text"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleSave} // Save on blur
              className="flex-grow h-8"
              aria-label="Edit goal text"
            />
            {/* Save/Cancel buttons removed for brevity, rely on Enter/Escape/Blur */}
          </div>
        ) : (
          <label
            htmlFor={!hasSubtasks ? `goal-${goal.id}` : undefined} // Only link label if checkbox exists
            onClick={!isEditing ? handleEdit : undefined} // Allow editing on click
            className={cn(
              'flex-grow cursor-pointer text-sm transition-colors duration-200',
              goal.completed && !hasSubtasks ? 'line-through text-muted-foreground' : 'text-card-foreground', // Apply line-through only if no subtasks and completed
               goal.completed && hasSubtasks ? 'text-muted-foreground' : 'text-card-foreground', // Dim text if parent is 'completed' (all subtasks done)
              'hover:text-primary' // Indicate clickability
            )}
          >
            {goal.text}
             {/* Show subtask count if applicable */}
             {hasSubtasks && (
               <span className="ml-2 text-xs text-muted-foreground">({completedSubtasks}/{totalSubtasks})</span>
             )}
          </label>
        )}

         {/* Action Buttons */}
        {!isEditing && (
          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
             {/* Add Subtask Button */}
            <Button variant="ghost" size="icon" onClick={handleAddSubtaskClick} className="h-8 w-8" aria-label="Add subtask">
              <Plus className="h-4 w-4 text-[hsl(var(--chart-2))]" /> {/* Success Color */}
            </Button>
            <Button variant="ghost" size="icon" onClick={handleEdit} className="h-8 w-8" aria-label="Edit goal">
              <Edit className="h-4 w-4 text-primary" /> {/* Primary Color */}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => onDeleteGoal(goal.id)} className="h-8 w-8" aria-label="Delete goal">
              <Trash2 className="h-4 w-4 text-destructive" /> {/* Destructive Color */}
            </Button>
          </div>
        )}
      </div>

      {/* Subtask Progress Bar */}
      {hasSubtasks && (
        <div className="pl-8 pr-2"> {/* Indent progress bar */}
           <Progress value={subtaskProgress} className="h-1 w-full" />
        </div>
      )}


       {/* Add Subtask Input Area */}
       {showAddSubtask && (
        <div className="pl-8 flex items-center space-x-2 mt-1 animate-fade-in-fast">
          <Input
            ref={subtaskInputRef}
            type="text"
            placeholder="Add new subtask..."
            value={newSubtaskText}
            onChange={(e) => setNewSubtaskText(e.target.value)}
            onKeyDown={handleSubtaskKeyDown}
            className="flex-grow h-7 text-xs"
            aria-label="New subtask input"
          />
          <Button variant="ghost" size="icon" onClick={handleAddSubtaskSubmit} className="h-7 w-7" aria-label="Save subtask">
            <Save className="h-4 w-4 text-[hsl(var(--chart-2))]" /> {/* Success Color */}
          </Button>
           <Button variant="ghost" size="icon" onClick={handleCancelAddSubtask} className="h-7 w-7" aria-label="Cancel adding subtask">
            <X className="h-4 w-4 text-muted-foreground" />
          </Button>
        </div>
      )}


      {/* Subtask List */}
      {hasSubtasks && showSubtasks && (
        <div className="pl-8 mt-1 animate-fade-in-fast">
          <SubtaskList
            goalId={goal.id}
            subtasks={goal.subtasks || []}
            onToggleSubtask={onToggleSubtask}
            onDeleteSubtask={onDeleteSubtask}
            onEditSubtask={onEditSubtask}
            parentCompleted={goal.completed} // Pass parent completion status
          />
        </div>
      )}


      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
         @keyframes fade-in-fast {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
        .animate-fade-in-fast {
          animation: fade-in-fast 0.2s ease-out forwards;
        }
      `}</style>
    </li>
  );
}
```