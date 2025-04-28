{'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { Subtask } from '@/types/goal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Trash2, Edit, Save, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SubtaskItemProps {
  goalId: string;
  subtask: Subtask;
  onToggleSubtask: (goalId: string, subtaskId: string) => void;
  onDeleteSubtask: (goalId: string, subtaskId: string) => void;
  onEditSubtask: (goalId: string, subtaskId: string, newText: string) => void;
  parentCompleted: boolean; // To disable editing if parent is completed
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
    if (parentCompleted) return; // Don't allow editing completed subtasks implicitly
    setIsEditing(true);
  };

  const handleSave = () => {
    if (editText.trim() !== '') {
      onEditSubtask(goalId, subtask.id, editText.trim());
    } else {
        // If text is empty on save, delete the subtask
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
    <li className="flex items-center space-x-2 py-1 group">
      <Checkbox
        id={`subtask-${subtask.id}`}
        checked={subtask.completed}
        onCheckedChange={() => onToggleSubtask(goalId, subtask.id)}
        className="transition-transform duration-150 ease-in-out transform group-hover:scale-105"
        aria-label={subtask.completed ? 'Mark subtask as incomplete' : 'Mark subtask as complete'}
         disabled={isEditing}
      />
      {isEditing ? (
        <div className="flex-grow flex items-center space-x-1">
          <Input
            ref={inputRef}
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleSave} // Save on blur
            className="flex-grow h-7 text-xs"
            aria-label="Edit subtask text"
          />
           {/* Save/Cancel buttons removed for brevity, rely on Enter/Escape/Blur */}
        </div>
      ) : (
        <label
          htmlFor={`subtask-${subtask.id}`}
          onClick={handleEdit} // Allow editing on click
          className={cn(
            'flex-grow cursor-pointer text-xs transition-colors duration-200',
            subtask.completed ? 'line-through text-muted-foreground' : 'text-foreground',
             'hover:text-primary'
          )}
        >
          {subtask.text}
        </label>
      )}
      {!isEditing && (
        <div className="flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
           <Button variant="ghost" size="icon" onClick={handleEdit} className="h-6 w-6" aria-label="Edit subtask" disabled={parentCompleted}>
            <Edit className="h-3 w-3 text-primary" /> {/* Primary Color */}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDeleteSubtask(goalId, subtask.id)} className="h-6 w-6" aria-label="Delete subtask">
            <Trash2 className="h-3 w-3 text-destructive" /> {/* Destructive Color */}
          </Button>
        </div>
      )}
    </li>
  );
}
```