'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { Goal, Subtask } from '@/types/goal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Trash2, Edit, Save, X, Plus, ChevronDown, ChevronUp, ShieldQuestion, ShieldCheck, Axe } from 'lucide-react'; // Added ShieldQuestion, ShieldCheck, Axe
import { cn } from '@/lib/utils';
import { SubtaskList } from './subtask-list';
import { Progress } from '@/components/ui/progress';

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
  const [showSubtasks, setShowSubtasks] = useState(true);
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
      setEditText(goal.text);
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
      setShowSubtasks(true);
  };

  const handleAddSubtaskSubmit = (e?: React.FormEvent) => {
     e?.preventDefault();
    if (newSubtaskText.trim() !== '') {
      onAddSubtask(goal.id, newSubtaskText.trim());
      setNewSubtaskText('');
      setShowAddSubtask(false);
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
  const subtaskProgress = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : (goal.completed ? 100 : 0);

  // Define progress bar color based on completion
  const getSubtaskProgressBarColor = (value: number): string => {
    if (listType === 'completed' || (hasSubtasks && value === 100)) return 'bg-[hsl(var(--success))]'; // Green for completed
    if (value < 33) return 'bg-destructive'; // Red
    if (value < 66) return 'bg-[hsl(var(--warning))]'; // Orange/Yellow
    return 'bg-[hsl(var(--success))]'; // Green
  };

  return (
    <li className={cn(
        "flex flex-col p-3 bg-card rounded-lg shadow-md hover:shadow-lg transition-all duration-200 group space-y-2 text-card-foreground border-l-4",
        listType === 'today' ? 'border-primary' : 'border-[hsl(var(--success))]',
        "animate-fade-in"
        )}>
       {/* Main Goal Row */}
      <div className="flex items-center space-x-3">
        {/* Icon based on state */}
        <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
            {hasSubtasks ? (
               <Button variant="ghost" size="icon" onClick={() => setShowSubtasks(!showSubtasks)} className="h-6 w-6 -ml-1 text-muted-foreground hover:text-primary" aria-label={showSubtasks ? "Hide objectives" : "Show objectives"}>
                 {showSubtasks ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
               </Button>
            ) : listType === 'completed' ? (
                 <ShieldCheck className="h-5 w-5 text-[hsl(var(--success))]" onClick={() => onToggleGoal(goal.id)} cursor="pointer"/>
            ) : (
                <ShieldQuestion className="h-5 w-5 text-primary" onClick={() => onToggleGoal(goal.id)} cursor="pointer"/>
            )}
        </div>


        {/* Goal Text or Edit Input */}
        {isEditing ? (
          <div className="flex-grow flex items-center space-x-2">
            <Input
              ref={inputRef}
              type="text"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleSave}
              className="flex-grow h-8 bg-input/50 rounded-md px-2 text-sm" // Style input
              aria-label="Edit quest text"
            />
            {/* Save/Cancel icons could be added here if needed */}
          </div>
        ) : (
          <label
            onClick={!isEditing ? handleEdit : undefined}
            className={cn(
              'flex-grow cursor-pointer text-sm font-medium transition-colors duration-200',
              (listType === 'completed' && !hasSubtasks) ? 'line-through text-muted-foreground' : 'text-card-foreground',
              (listType === 'completed' && hasSubtasks) ? 'text-muted-foreground' : 'text-card-foreground',
              'hover:text-primary' // Indicate clickability
            )}
          >
            {goal.text}
             {/* Show subtask count like objectives */}
             {hasSubtasks && (
               <span className="ml-2 text-xs font-semibold text-muted-foreground">({completedSubtasks}/{totalSubtasks} Objectives)</span>
             )}
          </label>
        )}

         {/* Action Buttons - styled like game icons */}
        {!isEditing && (
          <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
            {/* Add Subtask Button */}
            <Button variant="ghost" size="icon" onClick={handleAddSubtaskClick} className="h-7 w-7 hover:bg-success/20" aria-label="Add objective">
              <Plus className="h-4 w-4 text-[hsl(var(--success))]" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleEdit} className="h-7 w-7 hover:bg-primary/20" aria-label="Edit quest">
              <Edit className="h-4 w-4 text-primary" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => onDeleteGoal(goal.id)} className="h-7 w-7 hover:bg-destructive/20" aria-label="Abandon quest">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        )}
      </div>

      {/* Subtask Progress Bar - Styled like XP bar */}
       <div className="pl-8 pr-2 mt-1"> {/* Indent progress bar */}
           <Progress
               value={subtaskProgress}
               className="h-2 w-full bg-muted rounded-full border border-border overflow-hidden"
               indicatorClassName={cn("transition-all duration-500 ease-out", getSubtaskProgressBarColor(subtaskProgress))}
            />
       </div>


       {/* Add Subtask Input Area */}
       {showAddSubtask && (
        <div className="pl-8 flex items-center space-x-2 mt-2 animate-fade-in-fast">
          <Axe className="h-4 w-4 text-muted-foreground flex-shrink-0"/> {/* Subtask icon */}
          <Input
            ref={subtaskInputRef}
            type="text"
            placeholder="New objective..."
            value={newSubtaskText}
            onChange={(e) => setNewSubtaskText(e.target.value)}
            onKeyDown={handleSubtaskKeyDown}
            className="flex-grow h-7 text-xs bg-input/50 rounded-md px-2"
            aria-label="New objective input"
          />
          <Button variant="ghost" size="icon" onClick={handleAddSubtaskSubmit} className="h-7 w-7 hover:bg-success/20" aria-label="Save objective">
            <Save className="h-4 w-4 text-[hsl(var(--success))]" />
          </Button>
           <Button variant="ghost" size="icon" onClick={handleCancelAddSubtask} className="h-7 w-7 hover:bg-muted-foreground/20" aria-label="Cancel adding objective">
            <X className="h-4 w-4 text-muted-foreground" />
          </Button>
        </div>
      )}


      {/* Subtask List - styled like objectives */}
      {hasSubtasks && showSubtasks && (
        <div className="pl-8 mt-2 animate-fade-in-fast border-l-2 border-dashed border-border/50 ml-3">
          <SubtaskList
            goalId={goal.id}
            subtasks={goal.subtasks || []}
            onToggleSubtask={onToggleSubtask}
            onDeleteSubtask={onDeleteSubtask}
            onEditSubtask={onEditSubtask}
            parentCompleted={goal.completed}
          />
        </div>
      )}

      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
         @keyframes fade-in-fast {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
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
