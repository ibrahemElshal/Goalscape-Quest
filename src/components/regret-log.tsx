// src/components/regret-log.tsx
'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { BookDashed, PlusCircle } from 'lucide-react';
import type { RegretEntry } from '@/types/regret';
import { EMOTION_OPTIONS } from '@/types/regret';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';

interface RegretLogProps {
  regrets: RegretEntry[];
  onAddRegret: (title: string, description: string | undefined, emotion: string) => void;
  onDeleteRegret: (id: string) => void;
  reflection: string | null;
  isReflectionLoading: boolean;
}

const AddRegretForm = ({ onAddRegret, onFormInteraction }: { onAddRegret: RegretLogProps['onAddRegret'], onFormInteraction: () => void }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEmotion, setSelectedEmotion] = useState<string>('😞');
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onAddRegret(title.trim(), description.trim() || undefined, selectedEmotion);
      setTitle('');
      setDescription('');
      setShowForm(false);
    }
  };

  const handleToggleForm = () => {
    setShowForm(prev => !prev);
    onFormInteraction();
  }

  if (!showForm) {
    return (
      <Button onClick={handleToggleForm} variant="outline" className="w-full h-12 border-dashed border-2 hover:border-solid hover:bg-muted/40 transition-all duration-300">
        <PlusCircle className="mr-2 h-5 w-5" />
        Log a Moment of Regret
      </Button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4 rounded-lg bg-background/50 border border-border/50 shadow-sm animate-fade-in-fast">
      <Input
        placeholder="What do you regret? (e.g., Wasted time on social media)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
        className="text-base"
      />
      <Textarea
        placeholder="Any more details? (Optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="min-h-[60px]"
      />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-muted-foreground">How did it feel?</p>
          <div className="flex gap-1 p-1 rounded-lg bg-muted/50">
            {EMOTION_OPTIONS.map(emoji => (
              <Button
                key={emoji}
                type="button"
                variant="ghost"
                onClick={() => setSelectedEmotion(emoji)}
                className={cn(
                  "h-8 w-8 p-0 rounded-md text-xl transition-all duration-200 transform",
                  selectedEmotion === emoji ? 'bg-primary/20 scale-125 ring-2 ring-primary' : 'hover:bg-primary/10 hover:scale-110'
                )}
              >
                {emoji}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={handleToggleForm}>Cancel</Button>
          <Button type="submit">Log Regret</Button>
        </div>
      </div>
    </form>
  )
}

const RegretItem = ({ entry, onDelete, isNew }: { entry: RegretEntry, onDelete: (id: string) => void, isNew: boolean }) => {
  return (
    <div className={cn("flex items-start gap-4 p-4 rounded-lg bg-card/80 border border-border/30 relative overflow-hidden", isNew && "animate-fade-in-up")}>
      <span className="text-3xl mt-1">{entry.emotion}</span>
      <div className="flex-grow">
        <p className="font-semibold text-card-foreground">{entry.title}</p>
        {entry.description && <p className="text-sm text-muted-foreground mt-1">{entry.description}</p>}
        <p className="text-xs text-muted-foreground/70 mt-2">{new Date(entry.timestamp).toLocaleString()}</p>
      </div>
      <Button variant="ghost" size="icon" className="h-7 w-7 absolute top-2 right-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive opacity-50 hover:opacity-100 transition-opacity" onClick={() => onDelete(entry.id)}>
        <span className="sr-only">Delete</span>
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
      </Button>
    </div>
  )
}


export function RegretLog({ regrets, onAddRegret, onDeleteRegret, reflection, isReflectionLoading }: RegretLogProps) {
  const [showReflection, setShowReflection] = useState(false);

  const handleFormInteraction = () => {
    setShowReflection(true);
  }

  const handleAddWithReflection = (title: string, description: string | undefined, emotion: string) => {
    onAddRegret(title, description, emotion);
    setShowReflection(true); // Ensure reflection is shown when item is added.
    // Hide reflection after a delay
    setTimeout(() => {
        setShowReflection(false);
    }, 8000);
  }

  return (
    <Card className="shadow-xl border-l-4 border-gray-500 transition-all duration-300 bg-card/70 backdrop-blur-sm hover:shadow-2xl rounded-xl card-interactive-hover">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl">
          <BookDashed className="h-6 w-6 text-gray-500" />
          Regret Log
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <AddRegretForm onAddRegret={handleAddWithReflection} onFormInteraction={handleFormInteraction} />

        {showReflection && (
          <div className="p-3 my-2 text-center rounded-lg bg-muted/50 border border-dashed border-border/50 animate-fade-in">
              {isReflectionLoading ? (
                  <p className="italic text-sm text-muted-foreground animate-pulse">Generating a reflection...</p>
              ) : (
                  <p className="italic text-sm text-primary">{reflection || "Every moment is a new beginning."}</p>
              )}
          </div>
        )}

        {regrets.length > 0 ? (
          <ScrollArea className="h-[250px] space-y-3 p-1 -m-1">
             <div className="space-y-3 p-1">
                {regrets.map((entry, index) => (
                  <RegretItem key={entry.id} entry={entry} onDelete={onDeleteRegret} isNew={index === 0} />
                ))}
            </div>
          </ScrollArea>
        ) : (
          <div className="text-center py-8 text-muted-foreground italic">
            No regrets logged yet. A clear log is a sign of a day well-lived.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
