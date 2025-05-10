'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { Subtask } from '@/types/goal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Trash2, Edit, Save, X, Target, CheckSquare, Square } from 'lucide-react';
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
    if (parentCompleted || subtask.completed) return;
    setIsEditing(true);
  };

  const handleSave = () => {
    if (editText.trim() !== '') {
      onEditSubtask(goalId, subtask.id, editText.trim());
    } else {
        // If text is empty, consider deleting or reverting. For now, delete.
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
    <li className="flex items-center space-x-2.5 py-1.5 group ml-1 hover:bg-card/50 rounded-md transition-colors duration-150 pr-1">
       <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">
            {isEditing ? (
                 <Target className="h-4 w-4 text-muted-foreground animate-pulse" />
            ) : (
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onToggleSubtask(goalId, subtask.id)}
                    className={cn(
                        "h-6 w-6 rounded-md transition-all duration-150 ease-in-out transform hover:scale-110",
                        subtask.completed ? "text-success hover:bg-success/10" : "text-primary hover:bg-primary/10",
                        (parentCompleted && !subtask.completed) && "opacity-60 cursor-not-allowed"
                    )}
                    aria-label={subtask.completed ? 'Mark objective as incomplete' : 'Mark objective as complete'}
                    disabled={isEditing || (parentCompleted && !subtask.completed)}
                >
                    {subtask.completed ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5" />}
                </Button>
            )}
        </div>

      {isEditing ? (
        <div className="flex-grow flex items-center space-x-1.5">
          <Input
            ref={inputRef}
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleSave}
            className="flex-grow h-7 text-sm bg-input/70 rounded-md px-2 border-border/60 focus:border-primary shadow-inner"
            aria-label="Edit objective text"
          />
           <Button variant="ghost" size="icon" onClick={handleSave} className="h-7 w-7 rounded-full text-success hover:bg-success/15 transform hover:scale-110" aria-label="Save objective">
             <Save className="h-3.5 w-3.5" />
           </Button>
            <Button variant="ghost" size="icon" onClick={handleCancel} className="h-7 w-7 rounded-full text-muted-foreground hover:bg-muted-foreground/15 transform hover:scale-110" aria-label="Cancel edit">
             <X className="h-3.5 w-3.5" />
           </Button>
        </div>
      ) : (
        <label
          htmlFor={`subtask-${subtask.id}-${goalId}`} // Ensure unique ID for label if checkbox had one
          onClick={handleEdit}
          className={cn(
            'flex-grow text-sm transition-colors duration-200 font-medium select-none',
            subtask.completed ? 'line-through text-muted-foreground/90 cursor-default' : 'text-foreground cursor-pointer',
             !subtask.completed && !parentCompleted && 'hover:text-primary/80'
          )}
        >
          {subtask.text}
        </label>
      )}
      {!isEditing && (
        <div className="flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
           <Button variant="ghost" size="icon" onClick={handleEdit} className="h-7 w-7 rounded-full hover:bg-primary/15 transform hover:scale-110" aria-label="Edit objective" disabled={parentCompleted || subtask.completed}>
            <Edit className="h-3.5 w-3.5 text-primary" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDeleteSubtask(goalId, subtask.id)} className="h-7 w-7 rounded-full hover:bg-destructive/15 transform hover:scale-110" aria-label="Delete objective">
            <Trash2 className="h-3.5 w-3.5 text-destructive" />
          </Button>
        </div>
      )}
    </li>
  );
}
