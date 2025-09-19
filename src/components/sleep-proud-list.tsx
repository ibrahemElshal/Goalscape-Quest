// src/components/sleep-proud-list.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bed, Plus, Trash2, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SleepProudItem } from '@/types/sleep-proud';

interface SleepProudListProps {
  items: SleepProudItem[];
  onAddItem: (text: string) => void;
  onToggleItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
}

export function SleepProudList({ items, onAddItem, onToggleItem, onDeleteItem }: SleepProudListProps) {
  const [newItemText, setNewItemText] = useState('');

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (newItemText.trim()) {
      onAddItem(newItemText.trim());
      setNewItemText('');
    }
  };

  const completedItems = useMemo(() => items.filter(item => item.completed).length, [items]);
  const totalItems = items.length;
  const progress = totalItems > 0 ? (completedItems / totalItems) * 100 : 0;
  const allDone = totalItems > 0 && completedItems === totalItems;

  return (
    <Card className="shadow-xl border-l-4 border-indigo-500 transition-all duration-300 bg-card hover:shadow-2xl transform hover:-translate-y-1.5 rounded-xl card-interactive-hover">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl">
          <Bed className="h-6 w-6 text-indigo-500" />
          Sleep Proud List
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleAddItem} className="flex items-center gap-2">
          <Input
            placeholder="Add a night routine task..."
            value={newItemText}
            onChange={e => setNewItemText(e.target.value)}
          />
          <Button type="submit" size="icon">
            <Plus className="h-4 w-4" />
          </Button>
        </form>

        {totalItems > 0 && (
          <>
            <div className="space-y-1">
                <Progress value={progress} indicatorClassName="bg-indigo-500" />
                <p className="text-xs text-muted-foreground text-center">{completedItems} of {totalItems} completed</p>
            </div>
            
            <ScrollArea className="h-[150px] w-full rounded-md border p-2">
                <ul className="space-y-2">
                    {items.map(item => (
                        <li key={item.id} className="flex items-center gap-3 group p-1 rounded-md hover:bg-muted/50">
                            <Checkbox
                                id={`sleep-${item.id}`}
                                checked={item.completed}
                                onCheckedChange={() => onToggleItem(item.id)}
                            />
                            <label
                                htmlFor={`sleep-${item.id}`}
                                className={cn(
                                    "flex-grow text-sm font-medium transition-colors",
                                    item.completed ? "text-muted-foreground line-through" : "text-card-foreground"
                                )}
                            >
                                {item.text}
                            </label>
                             <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onDeleteItem(item.id)}
                                className="h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </li>
                    ))}
                </ul>
            </ScrollArea>
          </>
        )}

        {allDone ? (
             <div className="text-center p-3 rounded-lg bg-green-500/10 border border-dashed border-green-500/30 mt-3 animate-fade-in-fast">
                 <p className="font-bold text-green-600 flex items-center justify-center gap-2">
                    <Moon className="h-5 w-5"/> You can sleep proud tonight!
                 </p>
             </div>
        ) : totalItems === 0 && (
            <p className="text-center text-muted-foreground italic py-4">
                Add some tasks to build your perfect night routine.
            </p>
        )}
      </CardContent>
    </Card>
  );
}
