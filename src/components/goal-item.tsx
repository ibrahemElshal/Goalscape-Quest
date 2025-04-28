'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { Goal } from '@/types/goal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Trash2, Edit, Save, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GoalItemProps {
  goal: Goal;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onEditGoal: (id: string, newText: string) => void;
  listType: 'today' | 'completed';
}

export function GoalItem({ goal, onToggleGoal, onDeleteGoal, onEditGoal, listType }: GoalItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(goal.text);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = () => {
    if (editText.trim() !== '') {
      onEditGoal(goal.id, editText.trim());
      setIsEditing(false);
    } else {
      // Optionally show an error or revert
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

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select(); // Select text on edit
    }
  }, [isEditing]);


  return (
    <li className="flex items-center space-x-3 p-3 bg-card rounded-lg shadow-sm hover:shadow-md transition-all duration-200 group animate-fade-in">
      <Checkbox
        id={`goal-${goal.id}`}
        checked={goal.completed}
        onCheckedChange={() => onToggleGoal(goal.id)}
        className="transition-transform duration-200 ease-in-out transform group-hover:scale-110"
        aria-label={goal.completed ? 'Mark goal as incomplete' : 'Mark goal as complete'}
      />
      {isEditing ? (
        <div className="flex-grow flex items-center space-x-2">
          <Input
            ref={inputRef}
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-grow h-8"
            aria-label="Edit goal text"
          />
          <Button variant="ghost" size="icon" onClick={handleSave} className="h-8 w-8" aria-label="Save changes">
            <Save className="h-4 w-4 text-green-500" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleCancel} className="h-8 w-8" aria-label="Cancel editing">
            <X className="h-4 w-4 text-muted-foreground" />
          </Button>
        </div>
      ) : (
        <label
          htmlFor={`goal-${goal.id}`}
          className={cn(
            'flex-grow cursor-pointer text-sm transition-colors duration-200',
            goal.completed ? 'line-through text-muted-foreground' : 'text-foreground'
          )}
        >
          {goal.text}
        </label>
      )}
      {!isEditing && (
        <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <Button variant="ghost" size="icon" onClick={handleEdit} className="h-8 w-8" aria-label="Edit goal">
            <Edit className="h-4 w-4 text-blue-500" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDeleteGoal(goal.id)} className="h-8 w-8" aria-label="Delete goal">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      )}
       <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
      `}</style>
    </li>
  );
}

