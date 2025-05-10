'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusCircle, Gamepad2 } from 'lucide-react';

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
    <form onSubmit={handleSubmit} className="flex items-center space-x-2 md:space-x-3 mb-6 md:mb-8 p-2 bg-card rounded-xl shadow-lg border border-input/50">
      <Gamepad2 className="h-6 w-6 text-muted-foreground ml-2 flex-shrink-0" />
      <Input
        type="text"
        placeholder="Enter your next quest..."
        value={goalText}
        onChange={(e) => setGoalText(e.target.value)}
        className="flex-grow bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-card-foreground placeholder:text-muted-foreground/70 text-base md:text-lg font-medium py-2.5"
        aria-label="New goal input"
      />
      <Button
        type="submit"
        className="rounded-lg shadow-md bg-gradient-to-r from-primary to-[hsl(var(--primary)_/_0.8)] hover:from-primary/90 hover:to-[hsl(var(--primary)_/_0.7)] text-primary-foreground hover:opacity-95 transition-all duration-200 transform hover:scale-105 active:scale-95 px-4 md:px-6 py-2.5"
        aria-label="Add goal"
        size="lg"
      >
        <PlusCircle className="h-5 w-5 md:h-6 md:w-6 mr-1.5 md:mr-2" /> 
        <span className="text-sm md:text-base font-semibold">Add Quest</span>
      </Button>
    </form>
  );
}
