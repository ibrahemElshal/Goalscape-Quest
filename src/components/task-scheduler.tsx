// src/components/task-scheduler.tsx
'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ListTodo, Plus, Calendar as CalendarIcon, Clock, MoreHorizontal, Edit, Trash2, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { format, parse, isToday, isPast, set } from 'date-fns';
import { cn } from '@/lib/utils';
import type { ScheduledTask } from '@/types/task';
import { useToast } from '@/hooks/use-toast';

const LOCAL_STORAGE_TASKS_KEY = 'goalscapeScheduledTasks';

const AddEditTaskForm = ({
  task,
  onSave,
  onClose,
  selectedDate,
}: {
  task?: ScheduledTask;
  onSave: (taskData: Omit<ScheduledTask, 'id'>) => void;
  onClose: () => void;
  selectedDate: Date;
}) => {
  const [title, setTitle] = useState(task?.title || '');
  const [date, setDate] = useState<Date | undefined>(task ? parse(task.date, 'yyyy-MM-dd', new Date()) : selectedDate);
  const [time, setTime] = useState(task?.time || '12:00');
  const [description, setDescription] = useState(task?.description || '');
  const [titleError, setTitleError] = useState('');

  const handleSubmit = () => {
    if (!title.trim()) {
      setTitleError('Title cannot be empty.');
      return;
    }
    onSave({
      title: title.trim(),
      date: format(date || new Date(), 'yyyy-MM-dd'),
      time,
      description: description.trim(),
      status: task?.status || 'upcoming',
    });
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{task ? 'Edit Task' : 'Add New Task'}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-4 py-4">
        <div className="grid gap-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={title} onChange={(e) => { setTitle(e.target.value); setTitleError(''); }} className={cn(titleError && "border-destructive")} />
          {titleError && <p className="text-sm text-destructive">{titleError}</p>}
        </div>
        <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
                <Label htmlFor="date">Date</Label>
                <Popover>
                    <PopoverTrigger asChild>
                    <Button
                        id="date"
                        variant={"outline"}
                        className={cn( "justify-start text-left font-normal", !date && "text-muted-foreground" )}
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP") : <span>Pick a date</span>}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        initialFocus
                    />
                    </PopoverContent>
                </Popover>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="time">Time</Label>
                <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="description">Description (Optional)</Label>
          <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add any notes here..."/>
        </div>
      </div>
      <DialogFooter>
        <DialogClose asChild>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </DialogClose>
        <Button type="button" onClick={handleSubmit}>Save Task</Button>
      </DialogFooter>
    </>
  );
};


export function TaskScheduler() {
  const [tasks, setTasks] = useState<ScheduledTask[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isMounted, setIsMounted] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ScheduledTask | undefined>(undefined);
  const notificationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const notifiedTaskIdsRef = useRef<Set<string>>(new Set());
  const { toast } = useToast();

  // Load tasks from localStorage on mount
  useEffect(() => {
    setIsMounted(true);
    const storedTasks = localStorage.getItem(LOCAL_STORAGE_TASKS_KEY);
    if (storedTasks) {
      try {
        setTasks(JSON.parse(storedTasks));
      } catch (e) {
        console.error("Failed to parse tasks from localStorage", e);
      }
    }
  }, []);

  // Persist tasks to localStorage whenever they change
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem(LOCAL_STORAGE_TASKS_KEY, JSON.stringify(tasks));
    }
  }, [tasks, isMounted]);

  const handleUpdateTaskStatus = useCallback(() => {
    const now = new Date();
    setTasks(prevTasks => {
        let hasChanged = false;
        const updatedTasks = prevTasks.map(task => {
            if (task.status === 'upcoming') {
                const taskDateTime = parse(`${task.date} ${task.time}`, 'yyyy-MM-dd HH:mm', new Date());
                if (isPast(taskDateTime)) {
                    hasChanged = true;
                    return { ...task, status: 'missed' };
                }
            }
            return task;
        });
        return hasChanged ? updatedTasks : prevTasks;
    });
  }, []);

  // Check for missed tasks and upcoming notifications periodically
  useEffect(() => {
    if (!isMounted) return;
    
    handleUpdateTaskStatus(); // Initial check
    const statusInterval = setInterval(handleUpdateTaskStatus, 60000); // Check for missed tasks every minute

    if (notificationIntervalRef.current) clearInterval(notificationIntervalRef.current);
    notificationIntervalRef.current = setInterval(() => {
        const now = new Date();
        const currentTime = format(now, "HH:mm");
        const todayStr = format(now, 'yyyy-MM-dd');

        tasks.forEach(task => {
            if (
                task.status === 'upcoming' &&
                task.date === todayStr &&
                task.time === currentTime &&
                !notifiedTaskIdsRef.current.has(task.id)
            ) {
                 toast({
                    title: `⏰ Reminder: ${task.title}`,
                    description: task.description || "It's time to start your scheduled task.",
                    duration: 10000,
                 });
                 notifiedTaskIdsRef.current.add(task.id);
            }
        });
    }, 1000); // Check every second for notifications

    return () => {
        clearInterval(statusInterval);
        if (notificationIntervalRef.current) clearInterval(notificationIntervalRef.current);
    }
  }, [isMounted, tasks, toast, handleUpdateTaskStatus]);


  const handleSaveTask = (taskData: Omit<ScheduledTask, 'id' | 'status'> & { status?: ScheduledTask['status'] }) => {
    setTasks(prevTasks => {
      if (editingTask) {
        // Update existing task
        return prevTasks.map(t => t.id === editingTask.id ? { ...editingTask, ...taskData } : t);
      } else {
        // Add new task
        const newTask: ScheduledTask = {
          id: Date.now().toString(),
          ...taskData,
          status: 'upcoming'
        };
        return [...prevTasks, newTask];
      }
    });
    setEditingTask(undefined);
  };

  const handleDeleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };
  
  const handleSetTaskStatus = (id: string, status: 'done' | 'missed' | 'upcoming') => {
      setTasks(tasks.map(t => t.id === id ? { ...t, status } : t));
  };

  const openEditForm = (task: ScheduledTask) => {
    setEditingTask(task);
    setIsFormOpen(true);
  }
  
  const openAddForm = () => {
    setEditingTask(undefined);
    setIsFormOpen(true);
  }

  const tasksForSelectedDate = tasks
    .filter(task => task.date === format(selectedDate, 'yyyy-MM-dd'))
    .sort((a, b) => a.time.localeCompare(b.time));

  return (
    <Card className="shadow-xl border-l-4 border-indigo-500 transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-card-foreground font-semibold text-xl">
          <span className="flex items-center gap-2">
            <ListTodo className="h-7 w-7 text-indigo-500" />
            Daily Task Scheduler
          </span>
          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
                <Button onClick={openAddForm} size="sm">
                    <Plus className="mr-2 h-4 w-4" /> Add Task
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px]">
                <AddEditTaskForm 
                    task={editingTask} 
                    onSave={handleSaveTask} 
                    onClose={() => setIsFormOpen(false)}
                    selectedDate={selectedDate}
                />
            </DialogContent>
          </Dialog>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <div className="md:col-span-1 flex justify-center">
             <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(day) => day && setSelectedDate(day)}
                className="rounded-md border p-0"
              />
        </div>
        <div className="md:col-span-2">
            <h3 className="text-lg font-semibold mb-3 text-center md:text-left">
                Schedule for {format(selectedDate, 'PPP')}
            </h3>
            <ScrollArea className="h-[300px] w-full rounded-lg border bg-background/50 p-3 shadow-inner">
                {tasksForSelectedDate.length > 0 ? (
                    <ul className="space-y-3">
                        {tasksForSelectedDate.map(task => (
                            <li key={task.id} className={cn(
                                "flex items-start gap-4 p-3 rounded-lg border-l-4 transition-all duration-200",
                                task.status === 'done' && 'border-green-500 bg-green-500/10',
                                task.status === 'missed' && 'border-red-500 bg-red-500/10',
                                task.status === 'upcoming' && 'border-blue-500 bg-blue-500/10',
                            )}>
                                <div className="flex-shrink-0 font-mono text-sm font-bold text-foreground/80 mt-1">{task.time}</div>
                                <div className="flex-grow">
                                    <p className="font-semibold text-card-foreground">{task.title}</p>
                                    {task.description && <p className="text-sm text-muted-foreground mt-1">{task.description}</p>}
                                </div>
                                <div className="flex-shrink-0">
                                     <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                                                <MoreHorizontal className="h-4 w-4"/>
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-48 p-2">
                                            <div className="flex flex-col gap-1">
                                                <Button variant="ghost" size="sm" onClick={() => handleSetTaskStatus(task.id, 'done')} className="justify-start"><CheckCircle2 className="mr-2 h-4 w-4 text-green-500"/>Mark as Done</Button>
                                                <Button variant="ghost" size="sm" onClick={() => handleSetTaskStatus(task.id, 'missed')} className="justify-start"><XCircle className="mr-2 h-4 w-4 text-red-500"/>Mark as Missed</Button>
                                                <Button variant="ghost" size="sm" onClick={() => handleSetTaskStatus(task.id, 'upcoming')} className="justify-start"><AlertTriangle className="mr-2 h-4 w-4 text-yellow-500"/>Mark Upcoming</Button>
                                                <Button variant="ghost" size="sm" onClick={() => openEditForm(task)} className="justify-start"><Edit className="mr-2 h-4 w-4"/>Edit</Button>
                                                <Button variant="ghost" size="sm" onClick={() => handleDeleteTask(task.id)} className="justify-start text-red-500 hover:text-red-500"><Trash2 className="mr-2 h-4 w-4"/>Delete</Button>
                                            </div>
                                        </PopoverContent>
                                     </Popover>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground italic">
                        No tasks scheduled for this day.
                    </div>
                )}
            </ScrollArea>
        </div>
      </CardContent>
    </Card>
  );
}
