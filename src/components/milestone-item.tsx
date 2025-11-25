// src/components/milestone-item.tsx
'use client';

import React, { useState, useEffect } from 'react';
import type { Milestone } from '@/types/long-task';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import Confetti from 'react-confetti';

interface MilestoneItemProps {
  milestone: Milestone;
  onToggle: () => void;
  onDelete: () => void;
}

export function MilestoneItem({ milestone, onToggle, onDelete }: MilestoneItemProps) {
  const [showConfetti, setShowConfetti] = useState(false);

  const handleToggle = () => {
    if (!milestone.completed) {
      setShowConfetti(true);
    }
    onToggle();
  };
  
  useEffect(() => {
    if(showConfetti) {
        const timer = setTimeout(() => setShowConfetti(false), 4000);
        return () => clearTimeout(timer);
    }
  }, [showConfetti]);

  return (
    <div className="flex items-center gap-3 p-2 rounded-md bg-background/50 group animate-fade-in-up hover:bg-muted/50">
      {showConfetti && <Confetti recycle={false} numberOfPieces={200} />}
      <Checkbox
        id={`milestone-${milestone.id}`}
        checked={milestone.completed}
        onCheckedChange={handleToggle}
      />
      <label
        htmlFor={`milestone-${milestone.id}`}
        className={cn(
          "flex-grow text-sm font-medium transition-colors",
          milestone.completed ? "text-muted-foreground line-through" : "text-card-foreground"
        )}
      >
        {milestone.title}
      </label>
      <Button
        variant="ghost"
        size="icon"
        onClick={onDelete}
        className="h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
