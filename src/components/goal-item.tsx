
'use client';

import React, { useState, useRef, useEffect, forwardRef } from 'react';
import type { Goal, Subtask, GoalPriority } from '@/types/goal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, Edit, Save, X, Plus, ChevronDown, ChevronUp, Flag, GripVertical, CheckSquare, Square, Clock } from 'lucide-react';
import { cn, formatMilliseconds } from '@/lib/utils';
import { SubtaskList } from './subtask-list';
import { Progress } from '@/components/ui/progress';
import type { DraggableProvidedDragHandleProps, DraggableProvidedDraggableProps } from 'react-beautiful-dnd';

const priorityOrder: (GoalPriority | undefined)[] = [undefined, 'low', 'medium', 'high'];
const priorityIconsAndColors: Record<GoalPriority | 'undefined', { icon: React.ElementType, color: string, label: string }> = {
  'low': { icon: Flag, color: 'text-green-500', label: 'Low Priority' },
  'medium': { icon: Flag, color: 'text-yellow-500', label: 'Medium Priority' },
  'high': { icon: Flag, color: 'text-red-500', label: 'High Priority' },
  'undefined': { icon: Flag, color: 'text-gray-400', label: 'Set Priority' }
};

// Update GoalItemProps to accept DraggableProvidedDraggableProps attributes
interface GoalItemProps extends Omit<React.HTMLAttributes<HTMLLIElement>, 'onDragStart' | 'onDragEnd'> {
  goal: Goal;
  onToggleGoal: (id: string) => void;
  onDeleteGoal: (id:string) => void;
  onEditGoal: (id: string, updates: Partial<Omit<Goal, 'id' | 'subtasks'>>) => void;
  onAddSubtask: (goalId: string, text: string, approximateTimeMinutes?: number) => void;
  onToggleSubtask: (goalId: string, subtaskId: string) => void;
  onDeleteSubtask: (goalId: string, subtaskId: string) => void;
  onEditSubtask: (goalId: string, subtaskId: string, newText: string, newApproxTimeMinutes?: number) => void;
  listType: 'today' | 'completed';
  dragHandleProps?: DraggableProvidedDragHandleProps | null | undefined;
}

export const GoalItem = forwardRef<HTMLLIElement, GoalItemProps>(({
  goal,
  onToggleGoal,
  onDeleteGoal,
  onEditGoal,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onEditSubtask,
  listType,
  dragHandleProps,
  className, // Extract className to merge with cn
  ...rest // Spread other props (like style from draggableProps)
}, ref) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(goal.text);
  const [editApproxTime, setEditApproxTime] = useState<string>(
    goal.approximateTimeMs ? String(Math.round(goal.approximateTimeMs / (60 * 1000))) : ''
  );
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [newSubtaskApproxTime, setNewSubtaskApproxTime] = useState('');
  const [showSubtasks, setShowSubtasks] = useState(true); 
  const [showAddSubtask, setShowAddSubtask] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timeInputRef = useRef<HTMLInputElement>(null);
  const subtaskInputRef = useRef<HTMLInputElement>(null);
  const subtaskTimeInputRef = useRef<HTMLInputElement>(null);

  const handleEdit = () => {
    setIsEditing(true);
    setEditText(goal.text);
    setEditApproxTime(goal.approximateTimeMs ? String(Math.round(goal.approximateTimeMs / (60 * 1000))) : '');
  };

  const handleSave = () => {
    const updates: Partial<Omit<Goal, 'id' | 'subtasks'>> = {};
    if (editText.trim() !== '') {
      updates.text = editText.trim();
    } else {
      setEditText(goal.text); // Revert if empty
    }
    const timeInMinutes = parseInt(editApproxTime, 10);
    updates.approximateTimeMs = isNaN(timeInMinutes) || timeInMinutes <= 0 ? undefined : timeInMinutes * 60 * 1000;
    
    if (Object.keys(updates).length > 0) {
        onEditGoal(goal.id, updates);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditText(goal.text);
    setEditApproxTime(goal.approximateTimeMs ? String(Math.round(goal.approximateTimeMs / (60 * 1000))) : '');
    setIsEditing(false);
  };

  const handlePriorityCycle = () => {
    const currentPriorityIndex = priorityOrder.indexOf(goal.priority);
    const nextPriorityIndex = (currentPriorityIndex + 1) % priorityOrder.length;
    const newPriority = priorityOrder[nextPriorityIndex];
    onEditGoal(goal.id, { priority: newPriority });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') handleSave();
    else if (event.key === 'Escape') handleCancel();
  };

  const handleAddSubtaskClick = () => {
      setShowAddSubtask(prev => !prev); 
      if (!showSubtasks && !goal.subtasks?.length) setShowSubtasks(true); 
  };

  const handleAddSubtaskSubmit = (e?: React.FormEvent) => {
     e?.preventDefault();
    if (newSubtaskText.trim() !== '') {
      const timeInMinutes = parseInt(newSubtaskApproxTime, 10);
      const approxTime = isNaN(timeInMinutes) || timeInMinutes <= 0 ? undefined : timeInMinutes;
      onAddSubtask(goal.id, newSubtaskText.trim(), approxTime);
      setNewSubtaskText(''); setNewSubtaskApproxTime(''); setShowAddSubtask(false); setShowSubtasks(true); 
    }
  };

   const handleSubtaskKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') handleAddSubtaskSubmit();
    else if (event.key === 'Escape') { setNewSubtaskText(''); setNewSubtaskApproxTime(''); setShowAddSubtask(false); }
  };

  const handleCancelAddSubtask = () => { setNewSubtaskText(''); setNewSubtaskApproxTime(''); setShowAddSubtask(false); };

  useEffect(() => { if (isEditing && inputRef.current) { inputRef.current.focus(); inputRef.current.select(); } }, [isEditing]);
  useEffect(() => { if (showAddSubtask && subtaskInputRef.current) subtaskInputRef.current.focus(); }, [showAddSubtask]);

  const hasSubtasks = goal.subtasks && goal.subtasks.length > 0;
  const completedSubtasks = goal.subtasks?.filter(st => st.completed).length ?? 0;
  const totalSubtasks = goal.subtasks?.length ?? 0;
  const isGoalEffectivelyComplete = hasSubtasks ? (totalSubtasks > 0 && completedSubtasks === totalSubtasks) : goal.completed;
  const subtaskProgress = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : (goal.completed ? 100 : 0);

  const getSubtaskProgressBarColor = (value: number): string => {
    if (listType === 'completed' || (hasSubtasks && value === 100) || (!hasSubtasks && goal.completed)) return 'hsl(var(--success))';
    const p = Math.max(0, Math.min(100, value)) / 100; const hue = p * 120; return `hsl(${hue}, 70%, 50%)`;
  };
  const progressBarColor = getSubtaskProgressBarColor(subtaskProgress);

  const { icon: PriorityIcon, color: priorityColor, label: priorityLabel } = priorityIconsAndColors[goal.priority || 'undefined'];

  return (
    <li
      ref={ref} // Apply the forwarded ref
      {...rest}  // Spread draggableProps (includes style, etc.)
      className={cn(
        "flex flex-col p-3.5 bg-card rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 group space-y-2.5 border-l-[5px]",
        listType === 'today' ? (isGoalEffectivelyComplete ? 'border-success' : 'border-primary') : 'border-success',
        "animate-fade-in transform hover:-translate-y-0.5", // This transform might still need adjustment if issues persist
        className // Merge with any className passed via draggableProps
      )}
    >
      <div className="flex items-start space-x-1.5">
        <div {...dragHandleProps} className="flex-shrink-0 cursor-grab self-center p-1 text-muted-foreground hover:text-primary">
          <GripVertical size={18} />
        </div>
        <div className="flex-shrink-0 w-7 h-7 flex items-center justify-center pt-0.5"> 
            {hasSubtasks ? (
               <Button variant="ghost" size="icon" onClick={() => setShowSubtasks(!showSubtasks)} className="h-7 w-7 -ml-1 text-muted-foreground hover:text-primary rounded-full hover:bg-primary/10 transition-colors" aria-label={showSubtasks ? "Hide objectives" : "Show objectives"}>
                 {showSubtasks ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
               </Button>
            ) : (
              <Button variant="ghost" size="icon" onClick={() => onToggleGoal(goal.id)} className={cn("h-7 w-7 -ml-1 rounded-full transition-transform duration-150 ease-in-out hover:scale-110", listType === 'completed' ? "text-success hover:bg-success/10" : "text-primary hover:bg-primary/10")} aria-label={listType === 'completed' ? "Mark as incomplete" : "Mark as complete"}>
                {listType === 'completed' ? <CheckSquare className="h-6 w-6" /> : <Square className="h-6 w-6" />}
              </Button>
            )}
        </div>

        <div className="flex-grow min-w-0"> 
          {isEditing ? (
            <div className="flex-grow flex flex-col space-y-2">
              <Input
                ref={inputRef} type="text" value={editText} onChange={(e) => setEditText(e.target.value)} onKeyDown={handleKeyDown}
                className="flex-grow h-9 bg-input/60 rounded-lg px-3 text-base border-border/70 shadow-inner" aria-label="Edit quest text"
              />
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-muted-foreground/70" />
                <Input
                  ref={timeInputRef} type="number" placeholder="Mins" value={editApproxTime} onChange={(e) => setEditApproxTime(e.target.value)} onKeyDown={handleKeyDown}
                  className="w-28 h-9 bg-input/60 rounded-lg shadow-inner border-border/70 text-center font-semibold text-sm" min="0" aria-label="Edit estimated time in minutes"
                />
                <Button variant="ghost" size="icon" onClick={handleSave} className="h-8 w-8 rounded-full hover:bg-success/20 transform hover:scale-110" aria-label="Save changes"> <Save className="h-4.5 w-4.5 text-success" /> </Button>
                <Button variant="ghost" size="icon" onClick={handleCancel} className="h-8 w-8 rounded-full hover:bg-muted-foreground/20 transform hover:scale-110" aria-label="Cancel edit"> <X className="h-4.5 w-4.5 text-muted-foreground" /> </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={handlePriorityCycle} className={cn("h-7 w-7 p-0.5 rounded-full hover:bg-opacity-20", priorityColor)} title={priorityLabel} aria-label={priorityLabel}>
                <PriorityIcon className={cn("h-5 w-5", priorityColor)} />
              </Button>
              <label
                onClick={!isEditing ? handleEdit : undefined}
                className={cn( 'cursor-pointer text-base font-semibold transition-colors duration-200', (listType === 'completed' && isGoalEffectivelyComplete) ? 'line-through text-muted-foreground/80' : 'text-card-foreground', 'hover:text-primary/80' )} >
                {goal.text}
                {hasSubtasks && ( <span className="ml-2 text-xs font-bold text-muted-foreground opacity-80">({completedSubtasks}/{totalSubtasks} Done)</span> )}
              </label>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-1.5 shrink-0 self-start pt-0.5"> 
          {goal.approximateTimeMs && !isEditing && (
            <span className="text-xs font-medium text-muted-foreground/80 flex items-center gap-0.5 whitespace-nowrap mr-1">
              <Clock size={12} className="text-primary/70" /> {formatMilliseconds(goal.approximateTimeMs, true)}
            </span>
          )}
          {!isEditing && (
            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
              <Button variant="ghost" size="icon" onClick={handleAddSubtaskClick} className="h-8 w-8 rounded-full hover:bg-success/15 transform hover:scale-110 transition-all" aria-label="Add objective"> <Plus className="h-4.5 w-4.5 text-success" /> </Button>
              <Button variant="ghost" size="icon" onClick={handleEdit} className="h-8 w-8 rounded-full hover:bg-primary/15 transform hover:scale-110 transition-all" aria-label="Edit quest"> <Edit className="h-4.5 w-4.5 text-primary" /> </Button>
              <Button variant="ghost" size="icon" onClick={() => onDeleteGoal(goal.id)} className="h-8 w-8 rounded-full hover:bg-destructive/15 transform hover:scale-110 transition-all" aria-label="Abandon quest"> <Trash2 className="h-4.5 w-4.5 text-destructive" /> </Button>
            </div>
          )}
        </div>
      </div>

       {(hasSubtasks || (!hasSubtasks && listType === 'today')) && (
         <div className="pl-[calc(1.75rem+0.75rem + 1.25rem + 0.375rem)] pr-1 mt-1.5"> {/* Adjusted padding for drag handle */}
             <Progress
                 value={subtaskProgress}
                 className="h-2.5 w-full bg-muted/70 rounded-full border border-border/50 shadow-inner overflow-hidden"
                 indicatorStyle={{ backgroundColor: progressBarColor, boxShadow: `0 0 5px ${progressBarColor}` }}
                 indicatorClassName={cn("transition-all duration-500 ease-out rounded-full")}
              />
         </div>
       )}

       {showAddSubtask && (
        <form onSubmit={handleAddSubtaskSubmit} className="pl-[calc(1.75rem+0.75rem + 1.25rem + 0.375rem)] flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-2 mt-2.5 animate-fade-in-fast"> {/* Adjusted padding */}
          <Axe className="h-4.5 w-4.5 text-muted-foreground flex-shrink-0 mt-1.5 sm:mt-0"/>
          <Input
            ref={subtaskInputRef} type="text" placeholder="New objective..." value={newSubtaskText} onChange={(e) => setNewSubtaskText(e.target.value)} onKeyDown={handleSubtaskKeyDown}
            className="flex-grow h-8 text-sm bg-input/60 rounded-lg px-2.5 border-border/60 shadow-inner" aria-label="New objective input"
          />
          <div className="relative flex items-center">
            <Clock className="absolute left-1.5 h-3.5 w-3.5 text-muted-foreground/60 pointer-events-none" />
            <Input
              ref={subtaskTimeInputRef} type="number" placeholder="Mins" value={newSubtaskApproxTime} onChange={(e) => setNewSubtaskApproxTime(e.target.value)} onKeyDown={handleSubtaskKeyDown}
              className="w-24 h-8 text-xs bg-input/60 rounded-lg shadow-inner border-border/60 text-center font-semibold pl-6 pr-1" min="0" aria-label="Estimated time in minutes for new objective"
            />
          </div>
          <Button type="submit" variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-success/20 transform hover:scale-110" aria-label="Save objective"> <Save className="h-4 w-4 text-success" /> </Button>
           <Button type="button" variant="ghost" size="icon" onClick={handleCancelAddSubtask} className="h-8 w-8 rounded-full hover:bg-muted-foreground/20 transform hover:scale-110" aria-label="Cancel adding objective"> <X className="h-4 w-4 text-muted-foreground" /> </Button>
        </form>
      )}

      {hasSubtasks && showSubtasks && (
        <div className="pl-8 mt-2 animate-fade-in-fast border-l-2 border-dashed border-border/60 ml-[calc(1.25rem + 0.375rem + 0.5rem)] pt-1 pb-1"> {/* Adjusted margin */}
          <SubtaskList
            goalId={goal.id} subtasks={goal.subtasks || []}
            onToggleSubtask={onToggleSubtask} onDeleteSubtask={onDeleteSubtask} onEditSubtask={onEditSubtask}
            parentCompleted={isGoalEffectivelyComplete}
          />
        </div>
      )}

      <style jsx>{`
        @keyframes fade-in { from { opacity: 0; transform: translateY(8px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes fade-in-fast { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        .animate-fade-in { animation: fade-in 0.35s ease-out forwards; }
        .animate-fade-in-fast { animation: fade-in-fast 0.25s ease-out forwards; }
      `}</style>
    </li>
  );
});
GoalItem.displayName = 'GoalItem';
