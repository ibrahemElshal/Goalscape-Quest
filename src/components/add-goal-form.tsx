'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';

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
    <form onSubmit={handleSubmit} className="flex items-center space-x-2 mb-6">
      <Input
        type="text"
        placeholder="Add a new goal for today..."
        value={goalText}
        onChange={(e) => setGoalText(e.target.value)}
        className="flex-grow rounded-md shadow-sm"
        aria-label="New goal input"
      />
      <Button type="submit" className="rounded-md shadow-sm" aria-label="Add goal">
        <PlusCircle className="h-5 w-5 mr-1" /> Add
      </Button>
    </form>
  );
}
