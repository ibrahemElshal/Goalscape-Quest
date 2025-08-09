
// src/components/goal-oriented-timer.tsx
'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useGoalOrientedTimer } from '@/hooks/use-goal-oriented-timer.tsx';
import { Gauge, Play, Pause, RotateCcw, Target, Hourglass, Trophy } from 'lucide-react';
import { formatMilliseconds } from '@/lib/utils';
import { cn } from '@/lib/utils';

interface GoalOrientedTimerProps {
  onStudyTick?: (elapsedMsThisTick: number) => void;
}

export function GoalOrientedTimer({ onStudyTick }: GoalOrientedTimerProps) {
  const {
    state,
    inputs,
    timers,
    progress,
    handleInputChange,
    handleToggle,
    handleReset,
    isEditing,
    toggleEditing,
  } = useGoalOrientedTimer({ onStudyTick });

  return (
    <Card className="shadow-xl border-l-4 border-cyan-500 transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-card-foreground font-semibold text-xl">
          <span className="flex items-center gap-2">
            <Gauge className="h-7 w-7 text-cyan-500" /> Goal-Oriented Timer
          </span>
          <Button onClick={toggleEditing} variant="outline" size="sm" className="text-xs">
            {isEditing ? 'Lock Times' : 'Edit Times'}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 pt-4">
        {isEditing ? (
          <div className="space-y-4 p-4 rounded-lg bg-background/50 border border-dashed border-border animate-fade-in-fast">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="total-block-time" className="text-sm font-medium text-muted-foreground">
                    Total Block Time (mins)
                  </Label>
                  <Input
                    id="total-block-time"
                    type="number"
                    name="totalBlockMinutes"
                    value={inputs.totalBlockMinutes}
                    onChange={handleInputChange}
                    className="mt-1"
                    min="1"
                  />
                </div>
                <div>
                  <Label htmlFor="goal-study-time" className="text-sm font-medium text-muted-foreground">
                    Goal Study Time (mins)
                  </Label>
                  <Input
                    id="goal-study-time"
                    type="number"
                    name="goalStudyMinutes"
                    value={inputs.goalStudyMinutes}
                    onChange={handleInputChange}
                    className="mt-1"
                    min="1"
                  />
                </div>
            </div>
             <div>
                  <Label htmlFor="goal-prize" className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <Trophy size={14}/> Completion Prize
                  </Label>
                  <Input
                    id="goal-prize"
                    type="text"
                    name="prize"
                    value={inputs.prize}
                    onChange={handleInputChange}
                    className="mt-1"
                    placeholder="e.g., A 30-minute nap"
                  />
                </div>
          </div>
        ) : (
          <div className="text-center font-mono text-5xl font-extrabold text-cyan-500 tracking-wider tabular-nums">
            {formatMilliseconds(timers.totalBlockRemainingMs)}
          </div>
        )}

        {/* Progress Bars */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1 text-sm">
              <span className="font-semibold text-success flex items-center gap-1.5"><Target size={14} /> Studied Time</span>
              <span className="font-mono font-medium text-foreground">{formatMilliseconds(timers.studiedMs, true)} / {formatMilliseconds(inputs.goalStudyMinutes * 60000, true)}</span>
            </div>
            <Progress value={progress.studied} indicatorClassName="bg-success" />
          </div>
          <div>
            <div className="flex justify-between items-center mb-1 text-sm">
              <span className="font-semibold text-yellow-500 flex items-center gap-1.5"><Hourglass size={14} /> Free Time Left</span>
              <span className="font-mono font-medium text-foreground">{formatMilliseconds(timers.freeTimeRemainingMs, true)}</span>
            </div>
            <Progress value={progress.freeTime} indicatorClassName="bg-yellow-500" />
          </div>
        </div>

        {/* Controls */}
        <div className="flex justify-center space-x-4 pt-2">
          <Button
            onClick={handleToggle}
            variant={state === 'running' ? 'destructive' : 'default'}
            size="lg"
            className={cn(
              'rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3',
              state !== 'running' && 'bg-cyan-600 hover:bg-cyan-700 text-white'
            )}
            disabled={isEditing}
          >
            {state === 'running' ? <Pause className="h-6 w-6 mr-2" /> : <Play className="h-6 w-6 mr-2" />}
            <span className="font-bold text-base">{state === 'running' ? 'Pause' : 'Start'}</span>
          </Button>
          <Button onClick={handleReset} variant="outline" size="lg" className="rounded-full shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3 border-2 hover:border-cyan-500/70">
            <RotateCcw className="h-6 w-6 mr-2" />
            <span className="font-bold text-base">Reset</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
