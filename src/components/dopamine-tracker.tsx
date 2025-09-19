// src/components/dopamine-tracker.tsx
'use client';

import React, { useState, useMemo } from 'react';
import type { DopamineSource, DopamineLog } from '@/types/dopamine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BrainCircuit, Plus, Edit, Trash2, ActivitySquare, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// --- Add/Edit Source Form --- //
const AddEditSourceForm = ({
  source,
  onSave,
  onClose,
}: {
  source?: DopamineSource;
  onSave: (data: Omit<DopamineSource, 'id'>) => void;
  onClose: () => void;
}) => {
  const [name, setName] = useState(source?.name || '');
  const [intensity, setIntensity] = useState(source?.intensity || 3);
  const [icon, setIcon] = useState(source?.icon || '❓');

  const handleSubmit = () => {
    if (!name.trim()) return;
    onSave({ name: name.trim(), intensity, icon });
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{source ? 'Edit Source' : 'Add Dopamine Source'}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-4 py-4">
        <div className="grid gap-2">
          <Label htmlFor="source-name">Source Name</Label>
          <Input id="source-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Social Media" />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="source-icon">Icon (Emoji)</Label>
          <Input id="source-icon" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="e.g., 📱" maxLength={2} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="source-intensity">Intensity (1-5)</Label>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map(i => (
              <Button
                key={i}
                variant={intensity === i ? 'default' : 'outline'}
                className="w-10 h-10 rounded-full"
                onClick={() => setIntensity(i)}
              >
                {i}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSubmit}>Save Source</Button>
      </DialogFooter>
    </>
  );
};


// --- Log Hit Form --- //
const LogHitForm = ({
    sourceName,
    onLog,
    onClose
}: {
    sourceName: string;
    onLog: (note?: string) => void;
    onClose: () => void;
}) => {
    const [note, setNote] = useState('');
    
    const handleSubmit = () => {
        onLog(note.trim() || undefined);
        onClose();
    }

    return (
        <>
          <DialogHeader>
            <DialogTitle>Log Hit for: {sourceName}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
             <Label htmlFor="hit-note">Note / Mood (Optional)</Label>
             <Input id="hit-note" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g., Feeling bored" />
          </div>
          <DialogFooter>
             <Button variant="ghost" onClick={onClose}>Cancel</Button>
             <Button onClick={handleSubmit}>Log Hit</Button>
          </DialogFooter>
        </>
    )
}

// --- Main Dopamine Tracker Component --- //
interface DopamineTrackerProps {
  sources: DopamineSource[];
  logs: DopamineLog[];
  onSaveSource: (data: Omit<DopamineSource, 'id'>, id?: string) => void;
  onDeleteSource: (id: string) => void;
  onLogHit: (sourceId: string, note?: string) => void;
  onResetData: () => void;
}

export function DopamineTracker({
  sources,
  logs,
  onSaveSource,
  onDeleteSource,
  onLogHit,
  onResetData,
}: DopamineTrackerProps) {
  const [isSourceFormOpen, setIsSourceFormOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<DopamineSource | undefined>(undefined);
  const [loggingHitFor, setLoggingHitFor] = useState<DopamineSource | undefined>(undefined);

  const handleOpenEditSource = (source: DopamineSource) => {
    setEditingSource(source);
    setIsSourceFormOpen(true);
  };
  const handleOpenAddSource = () => {
    setEditingSource(undefined);
    setIsSourceFormOpen(true);
  };
  
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const dailyLogs = useMemo(() => logs.filter(log => format(log.timestamp, 'yyyy-MM-dd') === todayStr), [logs, todayStr]);

  const totalScore = useMemo(() => {
    return dailyLogs.reduce((acc, log) => {
        const source = sources.find(s => s.id === log.sourceId);
        return acc + (source?.intensity || 0);
    }, 0);
  }, [dailyLogs, sources]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Source List Column */}
      <div className="lg:col-span-2">
        <Card className="shadow-xl border-l-4 border-purple-500 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                    <BrainCircuit className="h-6 w-6 text-purple-500" />
                    Dopamine Sources
                </span>
                <Dialog open={isSourceFormOpen} onOpenChange={setIsSourceFormOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={handleOpenAddSource}>
                            <Plus className="mr-2 h-4 w-4"/> Add Source
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <AddEditSourceForm
                            source={editingSource}
                            onSave={(data) => onSaveSource(data, editingSource?.id)}
                            onClose={() => setIsSourceFormOpen(false)}
                        />
                    </DialogContent>
                </Dialog>
            </CardTitle>
             <CardDescription>Track your dopamine hits to understand your habits.</CardDescription>
          </CardHeader>
          <CardContent>
            {sources.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {sources.map(source => {
                       const hitsToday = dailyLogs.filter(log => log.sourceId === source.id).length;
                       return (
                        <Card key={source.id} className="p-4 flex flex-col justify-between">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <span className="text-3xl">{source.icon}</span>
                                    <div>
                                        <h4 className="font-bold text-lg">{source.name}</h4>
                                        <p className="text-sm text-muted-foreground">Intensity: {source.intensity}</p>
                                    </div>
                                </div>
                                <div className="flex flex-col items-end">
                                    <p className="font-bold text-xl text-purple-500">{hitsToday}</p>
                                    <p className="text-xs text-muted-foreground">hits today</p>
                                </div>
                            </div>
                            <div className="flex gap-2 mt-4">
                                <Dialog open={loggingHitFor?.id === source.id} onOpenChange={(isOpen) => !isOpen && setLoggingHitFor(undefined)}>
                                    <DialogTrigger asChild>
                                        <Button onClick={() => setLoggingHitFor(source)} className="w-full">
                                            <Plus className="mr-2 h-4 w-4"/> Log Hit
                                        </Button>
                                    </DialogTrigger>
                                     <DialogContent>
                                        <LogHitForm
                                            sourceName={source.name}
                                            onLog={(note) => onLogHit(source.id, note)}
                                            onClose={() => setLoggingHitFor(undefined)}
                                        />
                                    </DialogContent>
                                </Dialog>
                                <Button variant="ghost" size="icon" onClick={() => handleOpenEditSource(source)}><Edit className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="icon" onClick={() => onDeleteSource(source.id)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                        </Card>
                       )
                    })}
                </div>
            ) : (
                <div className="text-center py-12 text-muted-foreground italic">No sources added yet. Click "Add Source" to begin.</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Daily Summary Column */}
      <div className="lg:col-span-1">
        <Card className="shadow-xl border-l-4 border-gray-400 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
                 <span className="flex items-center gap-2">
                    <ActivitySquare className="h-6 w-6 text-gray-400"/>
                    Daily Summary
                </span>
                <Button variant="outline" size="sm" onClick={onResetData}><RotateCcw className="mr-2 h-4 w-4"/>Reset</Button>
            </CardTitle>
            <CardDescription>Today's dopamine activity.</CardDescription>
          </CardHeader>
          <CardContent>
             <div className="text-center mb-6">
                <p className="text-sm text-muted-foreground">Total Score</p>
                <p className="text-5xl font-extrabold text-purple-500">{totalScore}</p>
             </div>
             {dailyLogs.length > 0 ? (
                <ScrollArea className="h-[300px] w-full rounded-md border p-3">
                    <ul className="space-y-3">
                        {dailyLogs.map(log => {
                            const source = sources.find(s => s.id === log.sourceId);
                            return (
                                <li key={log.id} className="flex items-start gap-3 p-2 rounded-md hover:bg-muted/50">
                                    <span className="text-xl mt-1">{source?.icon || '❓'}</span>
                                    <div>
                                        <p className="font-semibold">{source?.name || 'Unknown Source'}</p>
                                        {log.note && <p className="text-sm italic text-muted-foreground">"{log.note}"</p>}
                                        <p className="text-xs text-muted-foreground/80">{format(log.timestamp, 'p')}</p>
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                </ScrollArea>
             ) : (
                <div className="text-center py-12 text-muted-foreground italic">No hits logged today.</div>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
