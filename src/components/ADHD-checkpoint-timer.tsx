
// src/components/ADHD-checkpoint-timer.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Play, Pause, RotateCcw, Settings, Zap, Hourglass, BadgeCheck, CheckCircle } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

const interpolateColor = (progressRatio: number): string => {
    const p = Math.max(0, Math.min(1, progressRatio));
    const hue = p * 120;
    const saturation = 75;
    const lightness = 50;
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};

const LOCAL_STORAGE_TIMER_STATE = 'adhdTimerState';

interface ADHDTimerState {
    totalMinutes: number;
    checkpointMinutes: number;
    isActive: boolean;
    lastNotifiedCheckpoint: number;
    targetEndTime?: number; // Time when the timer is supposed to finish
}

interface ADHDCheckpointTimerProps {
  onTick?: (elapsedMsThisTick: number) => void;
  onSessionEnd?: (sessionDurationMs: number) => void;
  onStateChange?: (isActive: boolean) => void;
}

export function ADHDCheckpointTimer({ onTick, onSessionEnd, onStateChange }: ADHDCheckpointTimerProps) {
  const [totalMinutes, setTotalMinutes] = useState<number>(60);
  const [checkpointMinutes, setCheckpointMinutes] = useState<number>(15);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(totalMinutes * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [targetEndTime, setTargetEndTime] = useState<number | null>(null);
  
  const [lastNotifiedCheckpoint, setLastNotifiedCheckpoint] = useState<number>(0);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  const totalSeconds = totalMinutes * 60;
  const elapsedSeconds = totalSeconds - secondsRemaining;
  const totalCheckpoints = checkpointMinutes > 0 ? Math.floor(totalMinutes / checkpointMinutes) : 0;
  const checkpointsPassed = checkpointMinutes > 0 ? Math.floor(elapsedSeconds / (checkpointMinutes * 60)) : 0;
  const progress = totalSeconds > 0 ? Math.max(0, Math.min(100, (elapsedSeconds / totalSeconds) * 100)) : 0;

  const resetTimerLogic = useCallback((logCompletion = false, notifyStateChange = true) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const wasActive = isActive;
    setIsActive(false);
    setTargetEndTime(null);

    if (logCompletion && totalMinutes > 0) {
        onSessionEnd?.(totalMinutes * 60 * 1000);
        if (audioRef.current) { audioRef.current.play().catch(error => console.error("Audio play failed:", error)); }
        toast({
            title: "✨ Marathon Complete! ✨",
            description: (<span className="flex items-center gap-1">Great work finishing the entire session!</span>),
            variant: "default"
        });
    }

    setSecondsRemaining(totalMinutes * 60);
    setLastNotifiedCheckpoint(0);
    if (wasActive && notifyStateChange) { onStateChange?.(false); }
    if (typeof window !== 'undefined') { localStorage.removeItem(LOCAL_STORAGE_TIMER_STATE); }
  }, [totalMinutes, onSessionEnd, toast, isActive, onStateChange]);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
        const storedTimerState = localStorage.getItem(LOCAL_STORAGE_TIMER_STATE);
        let loadedState: ADHDTimerState | null = null;
        if (storedTimerState) { try { loadedState = JSON.parse(storedTimerState); } catch { localStorage.removeItem(LOCAL_STORAGE_TIMER_STATE); }}

        if (loadedState) {
            setTotalMinutes(loadedState.totalMinutes);
            setCheckpointMinutes(loadedState.checkpointMinutes);
            setLastNotifiedCheckpoint(loadedState.lastNotifiedCheckpoint);
            
            if (loadedState.isActive && loadedState.targetEndTime) {
                const now = Date.now();
                const remainingMs = loadedState.targetEndTime - now;
                
                if (remainingMs > 0) {
                    const sessionDurationMs = loadedState.totalMinutes * 60 * 1000;
                    const elapsedMsWhenSaved = sessionDurationMs - (loadedState.targetEndTime - now + remainingMs); // A bit complex, let's simplify
                    const alreadyElapsedMs = sessionDurationMs - (loadedState.targetEndTime - (loadedState.targetEndTime - (loadedState.totalMinutes*60*1000)));

                    // Calculate time elapsed while the page was closed
                    const expectedSecondsRemaining = Math.round(remainingMs / 1000);
                    const savedSecondsRemaining = Math.round((loadedState.targetEndTime - (now - (Date.now() - loadedState.targetEndTime))) / 1000);
                    const secondsToCatchUp = Math.round((loadedState.totalMinutes*60) - (remainingMs/1000)) - ((loadedState.totalMinutes*60) - loadedState.secondsRemaining);
                    const timeSinceLastSave = (loadedState.totalMinutes * 60) - (remainingMs / 1000) - elapsedSeconds;


                    const previouslyElapsedSeconds = loadedState.totalMinutes * 60 - loadedState.secondsRemaining;
                    const currentlyElapsedSeconds = loadedState.totalMinutes * 60 - expectedSecondsRemaining;
                    const catchUpMs = (currentlyElapsedSeconds - previouslyElapsedSeconds) * 1000;


                    setSecondsRemaining(expectedSecondsRemaining);
                    setTargetEndTime(loadedState.targetEndTime);
                    setIsActive(true);
                    onStateChange?.(true);
                    if (catchUpMs > 0) {
                        onTick?.(catchUpMs);
                    }
                } else {
                    // Timer finished while tab was closed.
                    const sessionDurationMs = loadedState.totalMinutes * 60 * 1000;
                    const timeToFinishMs = sessionDurationMs - (loadedState.totalMinutes * 60 * 1000 - loadedState.secondsRemaining*1000);
                    if(timeToFinishMs>0) onTick?.(loadedState.secondsRemaining*1000);
                    resetTimerLogic(true, false);
                }
            } else {
                 setSecondsRemaining(loadedState.totalMinutes * 60);
                 setIsActive(false);
            }
        }
        
        try {
            audioRef.current = new Audio('/sounds/victory.mp3');
            audioRef.current.preload = 'auto';
        } catch (error) { console.error("Failed to initialize Audio:", error); }
    }
     return () => {
        if (timerRef.current) clearInterval(timerRef.current);
     };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    const stateToStore: ADHDTimerState = {
        totalMinutes,
        checkpointMinutes,
        isActive,
        lastNotifiedCheckpoint,
        targetEndTime: targetEndTime ?? undefined,
    };
     try { localStorage.setItem(LOCAL_STORAGE_TIMER_STATE, JSON.stringify(stateToStore)); } catch (error) { console.error("Error saving timer state:", error); }
  }, [isMounted, totalMinutes, checkpointMinutes, isActive, lastNotifiedCheckpoint, targetEndTime]);

  useEffect(() => {
    onStateChange?.(isActive);

    if (isActive && targetEndTime) {
      timerRef.current = setInterval(() => {
        const remainingMs = targetEndTime - Date.now();
        if (remainingMs > 0) {
          setSecondsRemaining(Math.round(remainingMs / 1000));
          onTick?.(1000);
        } else {
          setSecondsRemaining(0);
          resetTimerLogic(true, true);
        }
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isActive, targetEndTime, onStateChange, onTick, resetTimerLogic]);

  // Checkpoint notification effect
  useEffect(() => {
    if (!isActive || !isMounted || totalCheckpoints <= 0) return;

    if (checkpointsPassed > lastNotifiedCheckpoint && checkpointsPassed <= totalCheckpoints) {
      setLastNotifiedCheckpoint(checkpointsPassed);
      toast({
        title: `🏁 Checkpoint Complete!`,
        description: `Checkpoint ${checkpointsPassed} of ${totalCheckpoints} finished. Keep up the great work!`,
        variant: 'default',
      });
    }
     if (elapsedSeconds === 0) {
        setLastNotifiedCheckpoint(0);
    }
  }, [checkpointsPassed, lastNotifiedCheckpoint, toast, isActive, isMounted, totalCheckpoints, elapsedSeconds]);

  const handleToggleTimerClick = () => {
    if (totalMinutes <= 0 && !isActive) return;
    
    if (isActive) {
      // Pause
      setIsActive(false);
      if (timerRef.current) clearInterval(timerRef.current);
    } else {
      // Start or Resume
      const newTargetEndTime = Date.now() + secondsRemaining * 1000;
      setTargetEndTime(newTargetEndTime);
      setIsActive(true);
    }
  };

  const handleResetClick = () => {
    const wasActive = isActive;
    // Log the session time that has passed so far if it was active
    resetTimerLogic(wasActive && elapsedSeconds > 0, true); 
    setSecondsRemaining(totalMinutes * 60);
  };

  const handleTotalTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newMinutes = parseInt(event.target.value, 10);
    if (!isNaN(newMinutes) && newMinutes >= 1) {
      setTotalMinutes(newMinutes);
       if (!isActive) { setSecondsRemaining(newMinutes * 60); setLastNotifiedCheckpoint(0); }
    } else if (event.target.value === '') {
       setTotalMinutes(1); if (!isActive) { setSecondsRemaining(60); setLastNotifiedCheckpoint(0); }
    }
  };
  
  const handleCheckpointTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newMinutes = parseInt(event.target.value, 10);
     if (!isNaN(newMinutes) && newMinutes >= 1) {
      setCheckpointMinutes(newMinutes);
       if (!isActive) { setLastNotifiedCheckpoint(0); }
    } else if (event.target.value === '') {
       setCheckpointMinutes(1); if (!isActive) { setLastNotifiedCheckpoint(0); }
    }
  };

  const progressBarColor = interpolateColor(progress / 100);

  return (
    <Card className="shadow-xl border-l-4 border-purple-500 transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
        <CardHeader>
            <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl">
                <CheckCircle className="h-7 w-7 text-purple-500" /> ADHD Checkpoint Timer
            </CardTitle>
        </CardHeader>
        <CardContent>
            <div className="flex flex-col items-center space-y-4 p-4 rounded-xl bg-card/50 backdrop-blur-sm shadow-inner border border-border/30">
                <div className="text-7xl md:text-8xl font-mono font-extrabold text-purple-500 tracking-wider tabular-nums" style={{textShadow: '0 0 10px hsla(260, 80%, 70%, 0.6)'}}>
                    {isMounted ? formatTime(secondsRemaining) : formatTime(totalMinutes * 60)}
                </div>
                <div className="w-full max-w-md px-2">
                    <Progress
                        value={progress}
                        className="h-6 w-full bg-muted/80 rounded-full overflow-hidden border-2 border-purple-500/30 shadow-lg"
                        indicatorClassName="transition-all duration-1000 ease-linear rounded-full"
                        indicatorStyle={{ backgroundColor: progressBarColor, boxShadow: `0 0 12px ${progressBarColor}, 0 0 20px ${progressBarColor} inset`, transform: `translateX(-${100 - (progress || 0)}%)` }}
                    />
                </div>

                {totalCheckpoints > 0 && isMounted && (
                    <div className="w-full max-w-md px-2 pt-2">
                        <div className="flex w-full justify-center gap-1.5">
                        {Array.from({ length: totalCheckpoints }).map((_, index) => (
                            <div
                            key={index}
                            title={`Checkpoint ${index + 1}`}
                            className={cn(
                                "h-2.5 flex-1 rounded-full transition-all duration-300",
                                index < checkpointsPassed && "bg-purple-500 shadow-md",
                                index === checkpointsPassed && isActive && "bg-purple-500/50 animate-pulse",
                                index > checkpointsPassed && "bg-muted/70",
                                index === checkpointsPassed && !isActive && "bg-purple-500/50"
                            )}
                            />
                        ))}
                        </div>
                    </div>
                )}


                <div className="flex space-x-3 md:space-x-4 items-center">
                    <Button
                        onClick={handleToggleTimerClick}
                        variant={isActive ? "destructive" : "default"}
                        size="lg"
                        className={cn( "rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3", isActive ? "bg-red-500 hover:bg-red-600" : "bg-purple-500 hover:bg-purple-600 text-white" )}
                        disabled={(totalMinutes <= 0 && !isActive) && secondsRemaining <= 0}>
                        {isActive ? <Pause className="h-6 w-6 mr-2" /> : <Zap className="h-6 w-6 mr-2" />}
                        <span className="font-bold text-base">{isActive ? 'Pause' : 'Start'}</span>
                    </Button>
                    <Button onClick={handleResetClick} variant="outline" size="lg" className="rounded-full shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3 border-2 hover:border-purple-500/70">
                        <RotateCcw className="h-6 w-6 mr-2 group-hover:animate-spin-slow" />
                        <span className="font-bold text-base">Reset</span>
                    </Button>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className="rounded-full h-14 w-14 shadow-md hover:bg-purple-500/10 transform hover:rotate-[20deg] hover:scale-110 transition-all duration-200 border border-transparent hover:border-purple-500/50">
                                <Settings className="h-7 w-7 text-purple-500" />
                                <span className="sr-only">Timer Settings</span>
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80 p-5 bg-popover rounded-xl shadow-2xl border border-border/70">
                            <div className="grid gap-5">
                            <div className="space-y-2">
                                <h4 className="font-bold text-lg leading-none text-popover-foreground flex items-center gap-2"><Hourglass size={18} className="text-purple-500"/> Checkpoint Timer Settings</h4>
                                <p className="text-sm text-muted-foreground">Break down your focus session.</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2.5">
                                    <Label htmlFor="total-minutes" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Time</Label>
                                    <Input id="total-minutes" type="number" min="1" value={totalMinutes} onChange={handleTotalTimeChange} className="h-10 bg-input/70 rounded-lg shadow-inner text-base font-semibold text-center border-border/70" disabled={isActive} aria-label="Total timer duration in minutes" />
                                </div>
                                <div className="grid gap-2.5">
                                    <Label htmlFor="checkpoint-minutes" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Checkpoint</Label>
                                    <Input id="checkpoint-minutes" type="number" min="1" value={checkpointMinutes} onChange={handleCheckpointTimeChange} className="h-10 bg-input/70 rounded-lg shadow-inner text-base font-semibold text-center border-border/70" disabled={isActive} aria-label="Checkpoint duration in minutes" />
                                </div>
                            </div>
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>
            </div>
        </CardContent>
    </Card>
  );
}
