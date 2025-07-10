'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusCircle, Gamepad2, Clock } from 'lucide-react'; // Added Clock
import { useSound } from '@/hooks/use-sound';

interface AddGoalFormProps {
  onAddGoal: (text: string, approximateTimeMinutes?: number) => void;
}

export function AddGoalForm({ onAddGoal }: AddGoalFormProps) {
  const [goalText, setGoalText] = useState('');
  const [approxTime, setApproxTime] = useState('');
  const playClickSound = useSound('/sounds/button-pressed.mp3');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (goalText.trim() !== '') {
      const timeInMinutes = parseInt(approxTime, 10);
      onAddGoal(goalText.trim(), isNaN(timeInMinutes) ? undefined : timeInMinutes);
      setGoalText('');
      setApproxTime('');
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
      <div className="relative flex items-center">
        <Clock className="absolute left-2 h-4 w-4 text-muted-foreground/70 pointer-events-none" />
        <Input
          type="number"
          placeholder="Mins"
          value={approxTime}
          onChange={(e) => setApproxTime(e.target.value)}
          className="w-28 h-10 bg-input/70 rounded-lg shadow-inner border-border/70 text-center font-semibold text-base pl-7 pr-2"
          min="0"
          aria-label="Estimated time in minutes"
        />
      </div>
      <Button
        type="submit"
        onClick={playClickSound}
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
