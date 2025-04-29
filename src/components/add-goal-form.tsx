'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusCircle, Gamepad2 } from 'lucide-react'; // Added Gamepad2 icon

interface AddGoalFormProps {
  onAddGoal: (text: string) => void;
}

export function AddGoalForm({ onAddGoal }: AddGoalFormProps) {
  const [goalText, setGoalText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (goalText.trim() !== '') {
      onAddGoal(goalText.trim());
      setGoalText('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center space-x-3 mb-6 md:mb-8 p-1 bg-card rounded-full shadow-inner border border-input">
      <Gamepad2 className="h-5 w-5 text-muted-foreground ml-3" />
      <Input
        type="text"
        placeholder="Enter your next quest..."
        value={goalText}
        onChange={(e) => setGoalText(e.target.value)}
        className="flex-grow bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-card-foreground placeholder:text-muted-foreground/80 text-sm font-medium"
        aria-label="New goal input"
      />
      <Button
        type="submit"
        className="rounded-full shadow-md bg-gradient-to-r from-primary to-[hsl(var(--accent))] text-primary-foreground hover:opacity-90 transition-opacity duration-200"
        aria-label="Add goal"
        size="lg" // Make button slightly larger
      >
        <PlusCircle className="h-5 w-5 mr-1.5" /> Add Quest
      </Button>
    </form>
  );
}
