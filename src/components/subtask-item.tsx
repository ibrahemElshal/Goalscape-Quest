'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { Subtask } from '@/types/goal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Trash2, Edit, Save, X, Target } from 'lucide-react'; // Added Target icon
import { cn } from '@/lib/utils';

interface SubtaskItemProps {
  goalId: string;
  subtask: Subtask;
  onToggleSubtask: (goalId: string, subtaskId: string) => void;
  onDeleteSubtask: (goalId: string, subtaskId: string) => void;
  onEditSubtask: (goalId: string, subtaskId: string, newText: string) => void;
  parentCompleted: boolean;
}

export function SubtaskItem({
  goalId,
  subtask,
  onToggleSubtask,
  onDeleteSubtask,
  onEditSubtask,
  parentCompleted
}: SubtaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(subtask.text);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleEdit = () => {
    if (parentCompleted || subtask.completed) return; // Don't edit completed objectives
    setIsEditing(true);
  };

  const handleSave = () => {
    if (editText.trim() !== '') {
      onEditSubtask(goalId, subtask.id, editText.trim());
    } else {
        onDeleteSubtask(goalId, subtask.id);
    }
     setIsEditing(false);
  };

  const handleCancel = () => {
    setEditText(subtask.text);
    setIsEditing(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleSave();
    } else if (event.key === 'Escape') {
      handleCancel();
    }
  };

   useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  return (
    <li className="flex items-center space-x-2 py-1 group ml-1">
       {/* Use Target icon or Checkbox based on state */}
       <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
            {isEditing ? (
                 <Target className="h-3.5 w-3.5 text-muted-foreground" />
            ) : (
                 <Checkbox
                   id={`subtask-${subtask.id}`}
                   checked={subtask.completed}
                   onCheckedChange={() => onToggleSubtask(goalId, subtask.id)}
                   className={cn(
                       "transition-transform duration-150 ease-in-out transform group-hover:scale-110 rounded-sm",
                       subtask.completed ? "border-[hsl(var(--success))] data-[state=checked]:bg-[hsl(var(--success))]" : "border-primary data-[state=checked]:bg-primary"
                    )}
                   aria-label={subtask.completed ? 'Mark objective as incomplete' : 'Mark objective as complete'}
                   disabled={isEditing} // Cannot toggle while editing text
                 />
            )}
        </div>

      {isEditing ? (
        <div className="flex-grow flex items-center space-x-1">
          <Input
            ref={inputRef}
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleSave}
            className="flex-grow h-7 text-xs bg-input/50 rounded-md px-1 border-border focus:border-primary" // Subtle input style
            aria-label="Edit objective text"
          />
           {/* Save/Cancel buttons integrated */}
           <Button variant="ghost" size="icon" onClick={handleSave} className="h-6 w-6 text-[hsl(var(--success))] hover:bg-success/10" aria-label="Save objective">
             <Save className="h-3 w-3" />
           </Button>
            <Button variant="ghost" size="icon" onClick={handleCancel} className="h-6 w-6 text-muted-foreground hover:bg-muted-foreground/10" aria-label="Cancel edit">
             <X className="h-3 w-3" />
           </Button>
        </div>
      ) : (
        <label
          htmlFor={`subtask-${subtask.id}`}
          onClick={handleEdit}
          className={cn(
            'flex-grow cursor-pointer text-xs transition-colors duration-200 font-medium',
            subtask.completed ? 'line-through text-muted-foreground' : 'text-foreground',
             !subtask.completed && 'hover:text-primary' // Only allow hover effect if not completed
          )}
        >
          {subtask.text}
        </label>
      )}
      {!isEditing && (
        <div className="flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
           <Button variant="ghost" size="icon" onClick={handleEdit} className="h-6 w-6 hover:bg-primary/10" aria-label="Edit objective" disabled={parentCompleted || subtask.completed}>
            <Edit className="h-3 w-3 text-primary" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDeleteSubtask(goalId, subtask.id)} className="h-6 w-6 hover:bg-destructive/10" aria-label="Delete objective">
            <Trash2 className="h-3 w-3 text-destructive" />
          </Button>
        </div>
      )}
    </li>
  );
}
