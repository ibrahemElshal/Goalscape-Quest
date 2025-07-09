
// src/components/timer.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Play, Pause, RotateCcw, Settings, AlertCircle, ListRestart, Trash2, Zap, Hourglass, BadgePercent, Brain, Users, Repeat, Eye, ShieldAlert, ChevronsRight } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn, formatMilliseconds } from '@/lib/utils';

interface PauseEntry {
    timestamp: string;
    reason: string;
}

type ProductivityMode = 'guilt' | 'motivational';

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

const LOCAL_STORAGE_SESSION_COUNT_KEY = 'timerSessionCount';
const LOCAL_STORAGE_PAUSE_HISTORY_KEY = 'timerPauseHistory';
const LOCAL_STORAGE_TIMER_STATE = 'timerState';

interface TimerState {
    initialMinutes: number;
    secondsRemaining: number;
    isActive: boolean;
    startTime?: number;
    pauseStartTime?: number;
    checkpointMinutes: number;
    lastNotifiedCheckpoint: number;
}

const GUILT_QUESTIONS = [
  { id: 'q1', text: "Will breaking focus now bring me closer to the future I keep dreaming about—or further away?", icon: <Brain className="h-7 w-7 text-warning animate-pulse-glow" /> },
  { id: 'q2', text: "Would my future self thank me—or be disappointed—for quitting at this moment?", icon: <Users className="h-7 w-7 text-warning animate-pulse-glow" /> },
  { id: 'q3', text: "Is this break truly necessary, or am I just running from discomfort and discipline?", icon: <Zap className="h-7 w-7 text-warning animate-pulse-glow" /> },
  { id: 'q4', text: "How many times have I promised myself I’d change—only to do this again?", icon: <Repeat className="h-7 w-7 text-warning animate-pulse-glow" /> },
  { id: 'q5', text: "If someone I admire saw me giving up now, how would I explain it to them?", icon: <Eye className="h-7 w-7 text-warning animate-pulse-glow" /> },
];

const GUILT_QUESTION_COOLDOWN_SECONDS = 10;

interface TimerProps {
  productivityMode: ProductivityMode;
  onTick?: (elapsedMsThisTick: number) => void;
  onSessionEnd?: (sessionDurationMs: number) => void;
  onStateChange?: (isActive: boolean) => void;
}

export function Timer({ productivityMode, onTick, onSessionEnd, onStateChange }: TimerProps) {
  const [initialMinutes, setInitialMinutes] = useState<number>(25);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(initialMinutes * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [showPauseDialog, setShowPauseDialog] = useState<boolean>(false);
  const [pauseReason, setPauseReason] = useState<string>('');
  const [pauseHistory, setPauseHistory] = useState<PauseEntry[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  // Guilt mode state
  const [showGuiltDialog, setShowGuiltDialog] = useState<boolean>(false);
  const [currentGuiltQuestionIndex, setCurrentGuiltQuestionIndex] = useState<number>(0);
  const [isGuiltActionDisabled, setIsGuiltActionDisabled] = useState<boolean>(false);
  const [guiltActionCountdown, setGuiltActionCountdown] = useState<number>(GUILT_QUESTION_COOLDOWN_SECONDS);
  const guiltCountdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Pause duration state
  const [pauseStartTime, setPauseStartTime] = useState<number | null>(null);
  const [displayPauseDurationMs, setDisplayPauseDurationMs] = useState<number>(0);
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null);

  // ADHD Checkpoint state
  const [checkpointMinutes, setCheckpointMinutes] = useState<number>(15);
  const [lastNotifiedCheckpoint, setLastNotifiedCheckpoint] = useState<number>(0);


  const totalSeconds = initialMinutes * 60;
  const totalCheckpoints = checkpointMinutes > 0 ? Math.floor(initialMinutes / checkpointMinutes) : 0;
  const elapsedSeconds = totalSeconds - secondsRemaining;
  const checkpointsPassed = checkpointMinutes > 0 ? Math.floor(elapsedSeconds / (checkpointMinutes * 60)) : 0;

  const startGuiltQuestionCooldown = useCallback(() => {
    setIsGuiltActionDisabled(true);
    setGuiltActionCountdown(GUILT_QUESTION_COOLDOWN_SECONDS);
    if (guiltCountdownIntervalRef.current) clearInterval(guiltCountdownIntervalRef.current);
    guiltCountdownIntervalRef.current = setInterval(() => {
      setGuiltActionCountdown(prevCountdown => {
        if (prevCountdown <= 1) {
          clearInterval(guiltCountdownIntervalRef.current!);
          setIsGuiltActionDisabled(false);
          return 0;
        }
        return prevCountdown - 1;
      });
    }, 1000);
  }, []);

  const resetTimerLogic = useCallback((logCompletion = false, notifyStateChange = true) => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
    const wasActive = isActive;
    setIsActive(false);
    setPauseStartTime(null);
    setDisplayPauseDurationMs(0);
    if (logCompletion && initialMinutes > 0 && secondsRemaining <= 0) {
        onSessionEnd?.(initialMinutes * 60 * 1000);
        setSessionCount((prevCount) => prevCount + 1);
       if (audioRef.current) { audioRef.current.play().catch(error => console.error("Audio play failed:", error)); }
       toast({
         title: productivityMode === 'guilt' ? "🛑 Session Over." : "✨ Focus Zone Complete! ✨",
         description: (<span className="flex items-center gap-1">{productivityMode === 'guilt' ? "Don't get complacent. Start the next one." : "Quest accomplished! +1 Focus Point."}<BadgePercent className="inline-block h-4 w-4 text-accent" /></span>),
         variant: productivityMode === 'guilt' ? "destructive" : "default"
       });
    }
    setSecondsRemaining(initialMinutes * 60);
    setProgress(0);
    setLastNotifiedCheckpoint(0); // Reset checkpoint notifications
    if (wasActive && notifyStateChange) { onStateChange?.(false); }
    if (typeof window !== 'undefined') { localStorage.removeItem(LOCAL_STORAGE_TIMER_STATE); }
  }, [initialMinutes, onSessionEnd, toast, secondsRemaining, isActive, onStateChange, productivityMode]);

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
        const storedCount = localStorage.getItem(LOCAL_STORAGE_SESSION_COUNT_KEY);
        if (storedCount) setSessionCount(parseInt(storedCount, 10));
        const storedHistory = localStorage.getItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY);
        if (storedHistory) { try { const ph = JSON.parse(storedHistory); if (Array.isArray(ph)) setPauseHistory(ph); } catch { localStorage.removeItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY); } }

        const storedTimerState = localStorage.getItem(LOCAL_STORAGE_TIMER_STATE);
        let loadedState: TimerState | null = null;
        if (storedTimerState) { try { loadedState = JSON.parse(storedTimerState); } catch { localStorage.removeItem(LOCAL_STORAGE_TIMER_STATE); }}

        let shouldStartActive = false;
        let calculatedSecondsRemaining = initialMinutes * 60;
        let loadedPauseStartTime: number | null = null;

        if (loadedState) {
            setInitialMinutes(loadedState.initialMinutes);
            setCheckpointMinutes(loadedState.checkpointMinutes ?? 15);
            setLastNotifiedCheckpoint(loadedState.lastNotifiedCheckpoint ?? 0);
            calculatedSecondsRemaining = loadedState.secondsRemaining;
            const now = Date.now();

            if (loadedState.isActive && loadedState.startTime) {
                const elapsedSinceStart = now - loadedState.startTime;
                const intendedFullDurationMs = loadedState.initialMinutes * 60 * 1000;
                const intendedElapsedTimeMs = intendedFullDurationMs - (loadedState.secondsRemaining * 1000);
                const currentElapsedTimeMs = intendedElapsedTimeMs + elapsedSinceStart;
                const remainingMsAfterCatchUp = Math.max(0, intendedFullDurationMs - currentElapsedTimeMs);
                calculatedSecondsRemaining = Math.floor(remainingMsAfterCatchUp / 1000);
                shouldStartActive = calculatedSecondsRemaining > 0;
                if (shouldStartActive) {
                    const ticksToCatchUp = Math.floor(elapsedSinceStart / 1000);
                    for (let i = 0; i < ticksToCatchUp; i++) { onTick?.(1000); }
                }
                onStateChange?.(shouldStartActive);
                loadedPauseStartTime = null;
            } else if (!loadedState.isActive && loadedState.pauseStartTime) {
                 loadedPauseStartTime = loadedState.pauseStartTime;
                 calculatedSecondsRemaining = loadedState.secondsRemaining;
                 shouldStartActive = false;
            } else {
                 calculatedSecondsRemaining = loadedState.initialMinutes * 60;
                 shouldStartActive = false;
                 loadedPauseStartTime = null;
            }
        }
        setPauseStartTime(loadedPauseStartTime);
        setSecondsRemaining(calculatedSecondsRemaining);
        setIsActive(shouldStartActive);
         const initialTotalSeconds = loadedState?.initialMinutes ? loadedState.initialMinutes * 60 : initialMinutes * 60;
         if (initialTotalSeconds > 0) {
             const elapsedSeconds = initialTotalSeconds - calculatedSecondsRemaining;
             setProgress(Math.max(0, Math.min(100, (elapsedSeconds / initialTotalSeconds) * 100)));
         } else { setProgress(0); }
    }
    try {
        audioRef.current = new Audio('/sounds/victory.mp3');
        audioRef.current.preload = 'auto';
    } catch (error) { console.error("Failed to initialize Audio:", error); }
     return () => {
        if (timerRef.current) clearInterval(timerRef.current);
        if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
        if (guiltCountdownIntervalRef.current) clearInterval(guiltCountdownIntervalRef.current);
     };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    const stateToStore: TimerState = {
        initialMinutes, secondsRemaining, isActive,
        startTime: isActive ? (Date.now() - ((initialMinutes * 60) - secondsRemaining) * 1000) : undefined,
        pauseStartTime: !isActive && secondsRemaining > 0 && pauseStartTime ? pauseStartTime : undefined,
        checkpointMinutes,
        lastNotifiedCheckpoint,
    };
     try { localStorage.setItem(LOCAL_STORAGE_TIMER_STATE, JSON.stringify(stateToStore)); } catch (error) { console.error("Error saving timer state:", error); }
     localStorage.setItem(LOCAL_STORAGE_SESSION_COUNT_KEY, sessionCount.toString());
     localStorage.setItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY, JSON.stringify(pauseHistory));
  }, [isMounted, initialMinutes, secondsRemaining, isActive, sessionCount, pauseHistory, pauseStartTime, checkpointMinutes, lastNotifiedCheckpoint]);

  useEffect(() => { if (isMounted) { onStateChange?.(isActive); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, isMounted]);

   useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    if (isActive && secondsRemaining > 0) {
      timerRef.current = setInterval(() => {
        onTick?.(1000);
        setSecondsRemaining((prev) => {
            const newSeconds = prev - 1;
            if (newSeconds <= 0) {
                if (timerRef.current) clearInterval(timerRef.current);
                setTimeout(() => { resetTimerLogic(true, true); }, 500);
                return 0;
            }
            return newSeconds;
        });
      }, 1000);
    } else { if (timerRef.current) clearInterval(timerRef.current); }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isActive, isMounted, resetTimerLogic, onTick]);

   useEffect(() => {
     if (!isMounted) return;
     if (!isActive && pauseStartTime !== null && secondsRemaining > 0) {
       pauseTimerRef.current = setInterval(() => { setDisplayPauseDurationMs(Date.now() - pauseStartTime); }, 100);
     } else {
       if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
       if (isActive || secondsRemaining <= 0) { setDisplayPauseDurationMs(0); }
     }
     return () => { if (pauseTimerRef.current) clearInterval(pauseTimerRef.current); };
   }, [isActive, pauseStartTime, isMounted, secondsRemaining]);

  useEffect(() => {
    if (totalSeconds > 0) {
      setProgress(Math.max(0, Math.min(100, (elapsedSeconds / totalSeconds) * 100)));
    } else { setProgress(0); }
  }, [secondsRemaining, totalSeconds, elapsedSeconds]);

  // Checkpoint notification effect
  useEffect(() => {
    if (!isActive || !isMounted || totalCheckpoints <= 0) return;

    if (checkpointsPassed > lastNotifiedCheckpoint && checkpointsPassed < totalCheckpoints) {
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

  useEffect(() => {
    if (showGuiltDialog && isMounted) {
        startGuiltQuestionCooldown();
    } else {
        if (guiltCountdownIntervalRef.current) clearInterval(guiltCountdownIntervalRef.current);
        setIsGuiltActionDisabled(false);
    }
    return () => { if (guiltCountdownIntervalRef.current) clearInterval(guiltCountdownIntervalRef.current); }
  }, [showGuiltDialog, currentGuiltQuestionIndex, isMounted, startGuiltQuestionCooldown]);


  const handleToggleTimerClick = () => {
    if (initialMinutes <= 0 && !isActive) return;
    if (isActive) {
        if (productivityMode === 'guilt') { 
            setCurrentGuiltQuestionIndex(0); 
            setShowGuiltDialog(true);
        }
        else { 
            setShowPauseDialog(true); 
        }
    } else {
        if (secondsRemaining <= 0) {
             resetTimerLogic(false, false);
             setTimeout(() => { setIsActive(true); toast({ title: "⚡ Focus Zone Activated! ⚡", description: `Commencing ${initialMinutes}-minute quest. Good luck!`, variant: "default" }); }, 50);
        } else {
             setIsActive(true); setPauseStartTime(null); setDisplayPauseDurationMs(0);
             toast({ title: "▶️ Focus Resumed!", description: `Continuing quest. ${formatTime(secondsRemaining)} left.`, variant: "default" });
        }
    }
  };

  const confirmPause = () => {
      const now = Date.now();
      const newPause: PauseEntry = { timestamp: new Date(now).toISOString(), reason: pauseReason.trim() || "Taking a short break" };
      setPauseHistory(prev => [newPause, ...prev]);
      setIsActive(false); setPauseStartTime(now); setDisplayPauseDurationMs(0);
      setPauseReason(''); setShowPauseDialog(false);
      toast({ title: "⏸️ Focus Paused", description: `Reason: ${newPause.reason}`, variant: "destructive" });
  };
  const cancelPause = () => { setPauseReason(''); setShowPauseDialog(false); };

  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newMinutes = parseInt(event.target.value, 10);
    if (!isNaN(newMinutes) && newMinutes >= 1) {
      setInitialMinutes(newMinutes);
       if (!isActive) { setSecondsRemaining(newMinutes * 60); setProgress(0); setLastNotifiedCheckpoint(0);}
    } else if (event.target.value === '' || newMinutes < 1) {
        setInitialMinutes(1); if (!isActive) { setSecondsRemaining(60); setProgress(0); setLastNotifiedCheckpoint(0); }
    }
  };
  
  const handleCheckpointTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newMinutes = parseInt(event.target.value, 10);
     if (!isNaN(newMinutes) && newMinutes >= 1) {
      setCheckpointMinutes(newMinutes);
       if (!isActive) { setLastNotifiedCheckpoint(0); }
    } else if (event.target.value === '' || newMinutes < 1) {
       setCheckpointMinutes(1); if (!isActive) { setLastNotifiedCheckpoint(0); }
    }
  };


   const resetSessionCount = () => { setSessionCount(0); toast({ title: "🔄 Focus Point count reset!" }); };
   const clearPauseHistory = () => { setPauseHistory([]); toast({ title: "🧹 Pause history log cleared." }); };

  const handleCancelGuiltPause = () => { setShowGuiltDialog(false); setCurrentGuiltQuestionIndex(0); if(guiltCountdownIntervalRef.current) clearInterval(guiltCountdownIntervalRef.current); setIsGuiltActionDisabled(false); toast({ title: "🛡️ Focus Defended!", description: "Quest continued. Excellent choice!", variant: "default"}); };
  
  const handleConfirmGuiltPause = () => {
    if (isGuiltActionDisabled) return;

    if (currentGuiltQuestionIndex < GUILT_QUESTIONS.length - 1) {
        setCurrentGuiltQuestionIndex(prev => prev + 1);
    } else {
        setShowGuiltDialog(false);
        setCurrentGuiltQuestionIndex(0);
        if(guiltCountdownIntervalRef.current) clearInterval(guiltCountdownIntervalRef.current);
        setIsGuiltActionDisabled(false);
        setShowPauseDialog(true); 
    }
  };

  const progressBarColor = interpolateColor(progress / 100);

  return (
    <div className="flex flex-col items-center space-y-4 p-4 rounded-xl bg-card/50 backdrop-blur-sm shadow-inner border border-border/30">
       <div className="text-7xl md:text-8xl font-mono font-extrabold text-primary tracking-wider tabular-nums text-shadow-glow">
         {isMounted ? formatTime(secondsRemaining) : formatTime(initialMinutes * 60)}
       </div>
      <div className="w-full max-w-md px-2">
          <Progress
            value={progress}
            className="h-6 w-full bg-muted/80 rounded-full overflow-hidden border-2 border-primary/30 shadow-lg"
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
                        index < checkpointsPassed && "bg-primary shadow-md",
                        index === checkpointsPassed && isActive && "bg-primary/50 animate-pulse",
                        index > checkpointsPassed && "bg-muted/70",
                        index === checkpointsPassed && !isActive && "bg-primary/50"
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
            className={cn( "rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3 text-primary-foreground", !isActive && "bg-gradient-to-br from-primary to-[hsl(var(--primary)_/_0.85)] hover:from-primary/90 hover:to-[hsl(var(--primary)_/_0.75)]", isActive && "bg-destructive hover:bg-destructive/90" )}
            disabled={(initialMinutes <= 0 && !isActive) || (showGuiltDialog && isGuiltActionDisabled)}>
           {isActive ? <Pause className="h-6 w-6 mr-2" /> : <Zap className="h-6 w-6 mr-2 animate-pulse-glow" />}
           <span className="font-bold text-base">{isActive ? 'Pause' : 'Start'}</span>
        </Button>
        <Button onClick={() => resetTimerLogic(false, true)} variant="outline" size="lg" className="rounded-full shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3 border-2 hover:border-primary/70">
          <RotateCcw className="h-6 w-6 mr-2 group-hover:animate-spin-slow" />
           <span className="font-bold text-base">Reset</span>
        </Button>
         <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full h-14 w-14 shadow-md hover:bg-accent/25 transform hover:rotate-[20deg] hover:scale-110 transition-all duration-200 border border-transparent hover:border-accent/50">
              <Settings className="h-7 w-7 text-accent animate-spin-slow" />
               <span className="sr-only">Timer Settings</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 p-5 bg-popover rounded-xl shadow-2xl border border-border/70">
            <div className="grid gap-5">
              <div className="space-y-2">
                <h4 className="font-bold text-lg leading-none text-popover-foreground flex items-center gap-2"><Hourglass size={18} className="text-primary"/> Timer Settings</h4>
                <p className="text-sm text-muted-foreground">Adjust your focus quest duration.</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="grid gap-2.5">
                    <Label htmlFor="timer-minutes" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Duration</Label>
                    <Input id="timer-minutes" type="number" min="1" value={initialMinutes} onChange={handleTimeChange} className="h-10 bg-input/70 rounded-lg shadow-inner text-base font-semibold text-center border-border/70" disabled={isActive} aria-label="Timer duration in minutes" />
                 </div>
                 <div className="grid gap-2.5">
                    <Label htmlFor="checkpoint-minutes" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Checkpoint</Label>
                    <Input id="checkpoint-minutes" type="number" min="1" value={checkpointMinutes} onChange={handleCheckpointTimeChange} className="h-10 bg-input/70 rounded-lg shadow-inner text-base font-semibold text-center border-border/70" disabled={isActive} aria-label="Checkpoint duration in minutes" />
                 </div>
              </div>
              <Separator className="bg-border/40 my-1"/>
              <div className="space-y-2">
                 <h4 className="font-semibold leading-none text-popover-foreground text-sm flex items-center gap-1.5"><BadgePercent size={16} className="text-success"/> Session Stats</h4>
                 <div className="flex items-center justify-between text-sm text-muted-foreground">
                   <span>Focus Points: <span className="font-bold text-success text-base">{sessionCount}</span></span>
                   <Button onClick={resetSessionCount} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-full hover:bg-destructive/10 transform hover:scale-110" aria-label="Reset session count" title="Reset session count"><ListRestart className="h-4.5 w-4.5" /></Button>
                 </div>
               </div>
               <div className="flex items-center justify-between text-sm text-muted-foreground">
                 <span>Pause Log ({pauseHistory.length})</span>
                  <Button onClick={clearPauseHistory} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-full hover:bg-destructive/10 transform hover:scale-110" aria-label="Clear pause history" title="Clear pause history" disabled={pauseHistory.length === 0}><Trash2 className="h-4.5 w-4.5" /></Button>
               </div>
                {pauseHistory.length > 0 && (
                  <ScrollArea className="h-[130px] w-full rounded-lg border border-border/50 bg-background/40 p-2.5 text-xs shadow-inner">
                      {pauseHistory.map((entry, index) => (
                          <div key={index} className="mb-1.5 pb-1.5 border-b border-border/30 last:border-b-0">
                              <p className="font-semibold text-popover-foreground text-shadow-sm"> {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                              <p className="text-muted-foreground italic">"{entry.reason}"</p>
                          </div>
                      ))}
                  </ScrollArea>
                )}
            </div>
          </PopoverContent>
        </Popover>
      </div>
       <div className="text-center text-sm font-medium text-destructive animate-pulse mt-3 h-5">
         {!isActive && pauseStartTime !== null && secondsRemaining > 0 && (
            `Paused for: ${formatMilliseconds(displayPauseDurationMs, true)}`
         )}
       </div>
       
       <AlertDialog open={showPauseDialog} onOpenChange={setShowPauseDialog}>
        <AlertDialogContent className="bg-card border-warning shadow-xl rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-warning font-bold text-xl"><AlertCircle className="h-6 w-6 animate-pulse-glow" /> 
              {productivityMode === 'guilt' ? "Pause Focus Zone? Don't lose momentum." : "Taking a break?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground pt-1">
                {productivityMode === 'guilt'
                    ? "Your goals are waiting for your return. Briefly note why you're stopping."
                    : "A short break can help you come back stronger. It's okay to rest."}
            </AlertDialogDescription>
          </AlertDialogHeader>
           <div className="py-2.5">
                <Label htmlFor="pause-reason" className="sr-only">Pause Reason</Label>
                <Input id="pause-reason" placeholder="e.g., Quick stretch, refilling mana..." value={pauseReason} onChange={(e) => setPauseReason(e.target.value)} className="w-full bg-input/70 rounded-lg shadow-inner h-10 text-sm border-border/70" aria-label="Pause reason input" />
           </div>
          <AlertDialogFooter className="gap-2 sm:gap-3">
            <AlertDialogCancel onClick={cancelPause} className="rounded-full px-5 py-2.5 shadow-md hover:bg-muted/20 transition-colors">Keep Focusing</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPause} className={cn(buttonVariants({ variant: 'destructive' }), "rounded-full px-5 py-2.5 shadow-lg hover:opacity-90 transition-opacity")}>Confirm Pause</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {GUILT_QUESTIONS[currentGuiltQuestionIndex] && (
        <AlertDialog open={showGuiltDialog} onOpenChange={(open) => { if(!open) handleCancelGuiltPause(); else setShowGuiltDialog(true); }}>
            <AlertDialogContent className="bg-card border-warning shadow-xl rounded-xl">
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2.5 text-warning font-bold text-xl"><ShieldAlert className="h-7 w-7 animate-pulse-glow"/> Focus Challenge!</AlertDialogTitle>
                    <div className="flex items-start gap-3 pt-3 text-center">
                        <div className="flex-shrink-0 pt-0.5">{GUILT_QUESTIONS[currentGuiltQuestionIndex].icon}</div>
                        <AlertDialogDescription className="text-muted-foreground text-base text-left">{GUILT_QUESTIONS[currentGuiltQuestionIndex].text}</AlertDialogDescription>
                    </div>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2 sm:gap-3 pt-4">
                    <Button variant="outline" onClick={handleCancelGuiltPause} className="rounded-full px-6 py-2.5 shadow-md hover:bg-muted/20 transition-colors flex-1 sm:flex-initial">No, I'll Continue</Button>
                    <Button 
                        variant="destructive" 
                        onClick={handleConfirmGuiltPause} 
                        disabled={isGuiltActionDisabled}
                        className="rounded-full px-6 py-2.5 shadow-lg hover:opacity-90 transition-opacity flex-1 sm:flex-initial min-w-[200px]"
                    >
                        {isGuiltActionDisabled && guiltActionCountdown > 0 ? 
                            `Next in ${guiltActionCountdown}s` : 
                            (currentGuiltQuestionIndex < GUILT_QUESTIONS.length - 1 ? "Acknowledge & Next" : "Yes, I Still Want to Pause")}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      )}
       <style jsx>{`
        .text-shadow-glow { text-shadow: 0 0 10px hsl(var(--primary) / 0.6), 0 0 20px hsl(var(--primary) / 0.4); }
        .dark .text-shadow-glow { text-shadow: 0 0 12px hsl(var(--primary) / 0.8), 0 0 24px hsl(var(--primary) / 0.5); }
        .animate-pulse-glow { animation: pulse-glow 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
         @keyframes pulse-glow {
             0%, 100% { opacity: 1; transform: scale(1); filter: drop-shadow(0 0 3px hsl(var(--warning)/0.6)); }
             50% { opacity: 0.85; transform: scale(1.03); filter: drop-shadow(0 0 6px hsl(var(--warning)/0.8)); }
         }
         .dark .animate-pulse-glow {
            @keyframes pulse-glow {
             0%, 100% { opacity: 1; transform: scale(1); filter: drop-shadow(0 0 3px hsl(var(--warning)/0.8)); }
             50% { opacity: 0.85; transform: scale(1.03); filter: drop-shadow(0 0 6px hsl(var(--warning)/0.9)); }
           }
         }
       `}</style>
    </div>
  );
}
