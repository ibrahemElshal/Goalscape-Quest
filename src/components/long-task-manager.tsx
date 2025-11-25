// src/components/long-task-manager.tsx
'use client';

import React, { useState } from 'react';
import type { LongTask, Milestone } from '@/types/long-task';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, Trash2, Edit, Save, X, FolderKanban } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { MilestoneItem } from './milestone-item';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';

interface LongTaskManagerProps {
  tasks: LongTask[];
  setTasks: React.Dispatch<React.SetStateAction<LongTask[]>>;
}

const AddTaskForm = ({ onAddTask }: { onAddTask: (title: string, description: string) => void }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask(title.trim(), description.trim());
    setTitle('');
    setDescription('');
  };

  return (
    <Card className="mb-6 shadow-md">
      <CardHeader>
        <CardTitle className="text-lg">Create a New Long-Term Task</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            placeholder="Task Title (e.g., Master React)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Textarea
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Button type="submit">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Task
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

const TaskCard = ({ task, onUpdateTask, onDeleteTask }: { task: LongTask; onUpdateTask: (updatedTask: LongTask) => void; onDeleteTask: (taskId: string) => void; }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description);
  const [newMilestone, setNewMilestone] = useState('');

  const completedMilestones = task.milestones.filter(m => m.completed).length;
  const totalMilestones = task.milestones.length;
  const progress = totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0;

  const handleUpdate = () => {
    onUpdateTask({ ...task, title: editTitle, description: editDescription });
    setIsEditing(false);
  };
  
  const handleAddMilestone = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newMilestone.trim()) return;
      const updatedMilestones = [...task.milestones, { id: Date.now().toString(), title: newMilestone.trim(), completed: false }];
      onUpdateTask({...task, milestones: updatedMilestones });
      setNewMilestone('');
  }

  const handleToggleMilestone = (milestoneId: string) => {
    const updatedMilestones = task.milestones.map(m =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    onUpdateTask({ ...task, milestones: updatedMilestones });
  };
  
  const handleDeleteMilestone = (milestoneId: string) => {
    const updatedMilestones = task.milestones.filter(m => m.id !== milestoneId);
    onUpdateTask({ ...task, milestones: updatedMilestones });
  }

  return (
    <Card className="shadow-lg border-l-4 border-purple-500 bg-card/80 backdrop-blur-sm animate-fade-in-up">
      <CardHeader>
        <div className="flex justify-between items-start">
          {isEditing ? (
            <div className="flex-grow space-y-2">
                <Input value={editTitle} onChange={e => setEditTitle(e.target.value)} />
                <Textarea value={editDescription} onChange={e => setEditDescription(e.target.value)} />
            </div>
          ) : (
            <div className="flex-grow">
              <CardTitle>{task.title}</CardTitle>
              <p className="text-sm text-muted-foreground">{task.description}</p>
            </div>
          )}
          <div className="flex gap-1 ml-2">
             {isEditing ? (
                <>
                    <Button variant="ghost" size="icon" onClick={handleUpdate}><Save className="h-4 w-4 text-green-500" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setIsEditing(false)}><X className="h-4 w-4" /></Button>
                </>
             ) : (
                <>
                    <Button variant="ghost" size="icon" onClick={() => setIsEditing(true)}><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => onDeleteTask(task.id)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                </>
             )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
            <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-medium text-muted-foreground">Overall Progress</span>
                <span className="text-sm font-bold text-purple-500">{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-3" indicatorClassName="bg-purple-500" />
        </div>
        
        <div>
            <h4 className="font-semibold mb-2">Milestones</h4>
            <div className="space-y-2">
                {task.milestones.map(milestone => (
                    <MilestoneItem
                        key={milestone.id}
                        milestone={milestone}
                        onToggle={() => handleToggleMilestone(milestone.id)}
                        onDelete={() => handleDeleteMilestone(milestone.id)}
                    />
                ))}
            </div>
             {task.milestones.length === 0 && <p className="text-xs text-center italic text-muted-foreground py-2">No milestones yet. Add one to get started!</p>}
        </div>

         <form onSubmit={handleAddMilestone} className="flex gap-2 pt-2">
            <Input
                placeholder="Add a new milestone..."
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value)}
            />
            <Button type="submit" size="sm">Add</Button>
        </form>

      </CardContent>
    </Card>
  );
};


export function LongTaskManager({ tasks, setTasks }: LongTaskManagerProps) {
  
  const addTask = (title: string, description: string) => {
    const newTask: LongTask = {
      id: Date.now().toString(),
      title,
      description,
      milestones: [],
    };
    setTasks(prev => [newTask, ...prev]);
  };

  const updateTask = (updatedTask: LongTask) => {
    setTasks(prev => prev.map(task => task.id === updatedTask.id ? updatedTask : task));
  };
  
  const deleteTask = (taskId: string) => {
      setTasks(prev => prev.filter(task => task.id !== taskId));
  }

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <FolderKanban className="h-6 w-6 text-purple-500"/>
                    Long Task Manager
                </CardTitle>
                <p className="text-muted-foreground text-sm">Break down your epic goals into manageable milestones and track your progress.</p>
            </CardHeader>
        </Card>

        <AddTaskForm onAddTask={addTask} />
      
        <ScrollArea className="h-[calc(100vh-400px)]">
            <div className="space-y-4 pr-4">
                {tasks.map(task => (
                    <TaskCard key={task.id} task={task} onUpdateTask={updateTask} onDeleteTask={deleteTask} />
                ))}
            </div>
        </ScrollArea>
    </div>
  );
}
