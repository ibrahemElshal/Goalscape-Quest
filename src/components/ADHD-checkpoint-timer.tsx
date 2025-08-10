
// src/components/ADHD-checkpoint-timer.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Play, Pause, RotateCcw, Settings, Zap, Hourglass, ShieldCheck, ListRestart, Trophy } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useSound } from '@/hooks/use-sound';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import type { RegretEntry } from '@/types/regret';
import { RegretReminderDialog } from './regret-reminder-dialog';
import { Separator } from './ui/separator';

const formatTime = (seconds: number): string => {
  if (isNaN(seconds) || seconds < 0) {
    return '00:00';
  }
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
const LOCAL_STORAGE_DEMON_DEFEATED_COUNT = 'adhdDemonDefeatedCount';


interface ADHDTimerState {
    totalMinutes: number;
    checkpointMinutes: number;
    isActive: boolean;
    lastNotifiedCheckpoint: number;
    targetEndTime?: number;
    secondsRemaining: number; 
    wasInterrupted: boolean;
    prize?: string;
}

interface ADHDCheckpointTimerProps {
  onTick?: (elapsedMsThisTick: number) => void;
  onSessionEnd?: (sessionDurationMs: number) => void;
  onStateChange?: (isActive: boolean) => void;
  remindWithRegrets: boolean;
  regrets: RegretEntry[];
}

export function ADHDCheckpointTimer({ onTick, onSessionEnd, onStateChange, remindWithRegrets, regrets }: ADHDCheckpointTimerProps) {
  const [totalMinutes, setTotalMinutes] = useState<number>(60);
  const [checkpointMinutes, setCheckpointMinutes] = useState<number>(15);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(totalMinutes * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [targetEndTime, setTargetEndTime] = useState<number | null>(null);
  
  const [lastNotifiedCheckpoint, setLastNotifiedCheckpoint] = useState<number>(0);
  const [wasInterrupted, setWasInterrupted] = useState<boolean>(false);
  const [demonDefeatedCount, setDemonDefeatedCount] = useState<number>(0);
  const [prize, setPrize] = useState<string>('');
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const playVictorySound = useSound('/sounds/victory.mp3');
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [showRegretDialog, setShowRegretDialog] = useState<boolean>(false);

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
        
        const prizeDescription = prize ? (
            <span className="block mt-2 font-bold text-accent">Your Prize: {prize}</span>
        ) : null;
        
        if (!wasInterrupted) {
            const newCount = demonDefeatedCount + 1;
            setDemonDefeatedCount(newCount);
            localStorage.setItem(LOCAL_STORAGE_DEMON_DEFEATED_COUNT, newCount.toString());
            toast({
                title: "🔥 DEMON DEFEATED! 🔥",
                description: (<>
                    <span>You completed the session without interruption!</span>
                    {prizeDescription}
                </>),
                variant: "default"
            });
             playVictorySound();
        } else {
            toast({
                title: "✨ Marathon Complete! ✨",
                description: (<>
                    <span>Great work finishing the full session!</span>
                    {prizeDescription}
                </>),
                variant: "default"
            });
        }
    }

    setSecondsRemaining(totalMinutes * 60);
    setLastNotifiedCheckpoint(0);
    setWasInterrupted(false);
    if (wasActive && notifyStateChange) { onStateChange?.(false); }
    if (typeof window !== 'undefined') { localStorage.removeItem(LOCAL_STORAGE_TIMER_STATE); }
  }, [isActive, onSessionEnd, toast, totalMinutes, playVictorySound, wasInterrupted, demonDefeatedCount, prize]);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window === 'undefined') return;

    const storedDemonCount = localStorage.getItem(LOCAL_STORAGE_DEMON_DEFEATED_COUNT);
    if(storedDemonCount) { setDemonDefeatedCount(parseInt(storedDemonCount, 10) || 0); }

    const storedTimerState = localStorage.getItem(LOCAL_STORAGE_TIMER_STATE);
    let loadedState: ADHDTimerState | null = null;
    if (storedTimerState) { 
      try { loadedState = JSON.parse(storedTimerState); } catch { localStorage.removeItem(LOCAL_STORAGE_TIMER_STATE); }
    }

    if (loadedState) {
        const loadedTotalMins = loadedState.totalMinutes || 60;
        setTotalMinutes(loadedTotalMins);
        setCheckpointMinutes(loadedState.checkpointMinutes || 15);
        setLastNotifiedCheckpoint(loadedState.lastNotifiedCheckpoint || 0);
        setWasInterrupted(loadedState.wasInterrupted || false);
        setPrize(loadedState.prize || '');
        
        if (loadedState.isActive && loadedState.targetEndTime) {
            const now = Date.now();
            const remainingMs = loadedState.targetEndTime - now;
            
            if (remainingMs > 0) {
                const expectedSecondsRemaining = Math.round(remainingMs / 1000);
                const previousSecondsRemaining = typeof loadedState.secondsRemaining === 'number' ? loadedState.secondsRemaining : (loadedTotalMins * 60);
                const secondsElapsedWhileClosed = previousSecondsRemaining - expectedSecondsRemaining;
                const catchUpMs = secondsElapsedWhileClosed * 1000;

                if (catchUpMs > 0) onTick?.(catchUpMs);

                setSecondsRemaining(expectedSecondsRemaining);
                setTargetEndTime(loadedState.targetEndTime);
                setIsActive(true);
                onStateChange?.(true);
            } else {
                const remainingDurationMsWhenSaved = typeof loadedState.secondsRemaining === 'number' ? loadedState.secondsRemaining * 1000 : 0;
                if(remainingDurationMsWhenSaved > 0) onTick?.(remainingDurationMsWhenSaved);
                
                const totalDurationMs = loadedTotalMins * 60 * 1000;
                onSessionEnd?.(totalDurationMs);
                
                resetTimerLogic(false, false);
            }
        } else {
             const initialSeconds = typeof loadedState.secondsRemaining === 'number' && !isNaN(loadedState.secondsRemaining)
                ? loadedState.secondsRemaining
                : loadedTotalMins * 60;
             setSecondsRemaining(initialSeconds);
             setIsActive(false);
        }
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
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
        secondsRemaining,
        wasInterrupted,
        prize
    };
     try { localStorage.setItem(LOCAL_STORAGE_TIMER_STATE, JSON.stringify(stateToStore)); } catch (error) { console.error("Error saving timer state:", error); }
  }, [isMounted, totalMinutes, checkpointMinutes, isActive, lastNotifiedCheckpoint, targetEndTime, secondsRemaining, wasInterrupted, prize]);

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
      playVictorySound();
      toast({
        title: `🏁 Checkpoint Complete!`,
        description: `Checkpoint ${checkpointsPassed} of ${totalCheckpoints} finished. Keep up the great work!`,
        variant: 'default',
      });
      if (!wasInterrupted) {
          const newCount = demonDefeatedCount + 1;
          setDemonDefeatedCount(newCount);
          localStorage.setItem(LOCAL_STORAGE_DEMON_DEFEATED_COUNT, newCount.toString());
          toast({
              title: "🔥 DEMON DEFEATED! 🔥",
              description: (<span className="flex items-center gap-1">You completed the section without interruption!</span>),
              variant: "default"
          });
      }
      // Reset interruption flag for the next section
      setWasInterrupted(false);
    }
     if (elapsedSeconds === 0) {
        setLastNotifiedCheckpoint(0);
    }
  }, [checkpointsPassed, lastNotifiedCheckpoint, toast, isActive, isMounted, totalCheckpoints, elapsedSeconds, playVictorySound, wasInterrupted, demonDefeatedCount]);

  const handleConfirmPause = () => {
    setIsActive(false);
    setShowRegretDialog(false);
    if (timerRef.current) clearInterval(timerRef.current);
    toast({
        title: "⏸️ Focus Paused",
        description: "Your quest awaits your return.",
        variant: "destructive"
    });
  }

  const handleToggleTimerClick = () => {
    if (totalMinutes <= 0 && !isActive) return;
    
    if (isActive) {
      // Pause
      setWasInterrupted(true);
      if (remindWithRegrets && regrets.length > 0) {
          setShowRegretDialog(true);
      } else {
          // Default behavior if mode is off or no regrets
          setIsActive(false);
          if (timerRef.current) clearInterval(timerRef.current);
      }
    } else {
      // Start or Resume
      const newTargetEndTime = Date.now() + secondsRemaining * 1000;
      setTargetEndTime(newTargetEndTime);
      setIsActive(true);
    }
  };

  const handleResetClick = () => {
    resetTimerLogic(false, true);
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

  const handleResetDemonCount = useCallback(() => {
    setDemonDefeatedCount(0);
    if (typeof window !== 'undefined') {
        localStorage.removeItem(LOCAL_STORAGE_DEMON_DEFEATED_COUNT);
    }
    toast({
        title: "🔥 Counter Reset",
        description: "Your 'Demons Defeated' count has been reset to zero.",
    });
  }, [toast]);


  const progressBarColor = interpolateColor(progress / 100);

  return (
    <>
    <Card className="shadow-xl border-l-4 border-purple-500 transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
        <CardHeader>
            <CardTitle className="flex items-center justify-between text-card-foreground font-semibold text-xl">
                <span className="flex items-center gap-2">
                    <ShieldCheck className="h-7 w-7 text-purple-500" /> ADHD Checkpoint Timer
                </span>
                 {isMounted && (
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground group" title="Uninterrupted sections completed">
                        <ShieldCheck className="h-5 w-5 text-green-500" />
                        <span className="font-bold text-lg text-foreground">{demonDefeatedCount}</span>
                        <span className="hidden sm:inline">Demons Defeated</span>
                        <Button
                            onClick={handleResetDemonCount}
                            variant="ghost"
                            size="icon"
                            className={cn(
                                "h-6 w-6 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-opacity",
                                demonDefeatedCount > 0 ? "opacity-50 group-hover:opacity-100" : "opacity-0"
                            )}
                            disabled={demonDefeatedCount === 0}
                            aria-label="Reset demon counter"
                        >
                            <ListRestart className="h-4 w-4" />
                        </Button>
                    </div>
                )}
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
                
                {prize && !isActive && (
                  <div className="text-center p-2 rounded-lg bg-accent/10 border border-dashed border-accent/30 mt-3 animate-fade-in-fast">
                      <p className="text-sm font-medium text-accent-foreground/80">
                          Your prize for completing this session: <span className="font-bold text-accent">{prize}</span>
                      </p>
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
                            <div className="grid grid-cols-1 gap-4">
                                <div className="grid gap-2.5">
                                    <Label htmlFor="total-minutes" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Time</Label>
                                    <Input id="total-minutes" type="number" min="1" value={totalMinutes} onChange={handleTotalTimeChange} className="h-10 bg-input/70 rounded-lg shadow-inner text-base font-semibold text-center border-border/70" disabled={isActive} aria-label="Total timer duration in minutes" />
                                </div>
                                <div className="grid gap-2.5">
                                    <Label htmlFor="checkpoint-minutes" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Checkpoint</Label>
                                    <Input id="checkpoint-minutes" type="number" min="1" value={checkpointMinutes} onChange={handleCheckpointTimeChange} className="h-10 bg-input/70 rounded-lg shadow-inner text-base font-semibold text-center border-border/70" disabled={isActive} aria-label="Checkpoint duration in minutes" />
                                </div>
                                <div className="grid gap-2.5">
                                    <Label htmlFor="adhd-prize" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><Trophy size={12}/> Completion Prize</Label>
                                    <Input id="adhd-prize" placeholder="e.g., A 15-minute break" value={prize} onChange={(e) => setPrize(e.target.value)} className="h-10 bg-input/70 rounded-lg shadow-inner text-sm text-center border-border/70" disabled={isActive} aria-label="Completion prize" />
                                </div>
                            </div>
                             <Separator />
                             <div className="space-y-2">
                                <p className="text-xs text-muted-foreground text-center">The "Demons Defeated" counter can be reset from the main timer view.</p>
                             </div>
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>
            </div>
        </CardContent>
    </Card>
     <RegretReminderDialog
        isOpen={showRegretDialog}
        onConfirmPause={handleConfirmPause}
        onContinueFocus={() => setShowRegretDialog(false)}
        regrets={regrets}
      />
    </>
  );
}
