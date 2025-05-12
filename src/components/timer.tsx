// src/components/timer.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Play, Pause, RotateCcw, Settings, AlertCircle, RefreshCcw, ListRestart, Trash2, Zap, Hourglass, BadgePercent, Brain, Users, Repeat, Eye, ShieldAlert, RadioTower } from 'lucide-react'; // Added new icons
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
// Switch import removed as it's no longer used in popover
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
import { cn, formatMilliseconds } from '@/lib/utils'; // Ensure formatMilliseconds is imported

// Define Pause History Entry Type
interface PauseEntry {
    timestamp: string; // ISO string format
    reason: string;
}

// Helper function to format time (MM:SS)
const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

// Helper function to interpolate color from red (hue 0) to green (hue 120)
const interpolateColor = (progressRatio: number): string => {
    const p = Math.max(0, Math.min(1, progressRatio));
    const hue = p * 120; // Hue ranges from 0 (red) to 120 (green)
    const saturation = 75; // Slightly more vibrant
    const lightness = 50; // Good balance
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};


const LOCAL_STORAGE_SESSION_COUNT_KEY = 'timerSessionCount';
const LOCAL_STORAGE_PAUSE_HISTORY_KEY = 'timerPauseHistory';
const LOCAL_STORAGE_INSTANT_FOCUS_MODE_KEY = 'timerInstantFocusMode';
const LOCAL_STORAGE_TIMER_STATE = 'timerState'; // For persisting running state

interface TimerState {
    initialMinutes: number;
    secondsRemaining: number;
    isActive: boolean;
    startTime?: number; // When the timer was last started/resumed
    pauseStartTime?: number; // When the timer was paused
}


const GUILT_QUESTIONS = [
  {
    id: 'q1',
    text: "Will breaking focus now bring me closer to the future I keep dreaming about—or further away?",
    icon: <Brain className="h-7 w-7 text-warning animate-pulse-glow" />
  },
  {
    id: 'q2',
    text: "Would my future self thank me—or be disappointed—for quitting at this moment?",
    icon: <Users className="h-7 w-7 text-warning animate-pulse-glow" />
  },
  {
    id: 'q3',
    text: "Is this break truly necessary, or am I just running from discomfort and discipline?",
    icon: <Zap className="h-7 w-7 text-warning animate-pulse-glow" />
  },
  {
    id: 'q4',
    text: "How many times have I promised myself I’d change—only to do this again?",
    icon: <Repeat className="h-7 w-7 text-warning animate-pulse-glow" />
  },
  {
    id: 'q5',
    text: "If someone I admire saw me giving up now, how would I explain it to them?",
    icon: <Eye className="h-7 w-7 text-warning animate-pulse-glow" />
  },
];


interface TimerProps {
  onTimerComplete?: (elapsedTimeMs: number) => void;
  onStateChange?: (isActive: boolean) => void; // New prop for state changes
}

export function Timer({ onTimerComplete, onStateChange }: TimerProps) {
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

  // Instant Focus Mode State
  const [instantFocusModeEnabled, setInstantFocusModeEnabled] = useState<boolean>(false);
  const [showGuiltDialog, setShowGuiltDialog] = useState<boolean>(false);
  const [currentGuiltQuestionIndex, setCurrentGuiltQuestionIndex] = useState<number>(0);

  // Pause Duration State
  const [pauseStartTime, setPauseStartTime] = useState<number | null>(null);
  const [displayPauseDurationMs, setDisplayPauseDurationMs] = useState<number>(0);
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null);

  const totalSeconds = initialMinutes * 60;

  // Track mount state for client-side only operations
  useEffect(() => {
    setIsMounted(true);

    // Load data from localStorage
    if (typeof window !== 'undefined') {
        // Load session count, pause history, instant focus mode
        const storedCount = localStorage.getItem(LOCAL_STORAGE_SESSION_COUNT_KEY);
        if (storedCount) setSessionCount(parseInt(storedCount, 10));

        const storedHistory = localStorage.getItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY);
        if (storedHistory) { try { const ph = JSON.parse(storedHistory); if (Array.isArray(ph)) setPauseHistory(ph); } catch { localStorage.removeItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY); } }

        const storedInstantFocusMode = localStorage.getItem(LOCAL_STORAGE_INSTANT_FOCUS_MODE_KEY);
        if (storedInstantFocusMode) setInstantFocusModeEnabled(storedInstantFocusMode === 'true');

        // Load timer state (running/paused/time remaining)
        const storedTimerState = localStorage.getItem(LOCAL_STORAGE_TIMER_STATE);
        let loadedState: TimerState | null = null;
        if (storedTimerState) { try { loadedState = JSON.parse(storedTimerState); } catch { localStorage.removeItem(LOCAL_STORAGE_TIMER_STATE); }}

        let shouldStartActive = false;
        let calculatedSecondsRemaining = initialMinutes * 60;
        let loadedPauseStartTime: number | null = null;


        if (loadedState) {
            setInitialMinutes(loadedState.initialMinutes); // Restore initial minutes setting
            calculatedSecondsRemaining = loadedState.secondsRemaining;
            const now = Date.now();

            if (loadedState.isActive && loadedState.startTime) {
                // Timer was active when closed, calculate elapsed time
                const elapsedSeconds = Math.floor((now - loadedState.startTime) / 1000);
                calculatedSecondsRemaining = Math.max(0, loadedState.secondsRemaining - elapsedSeconds);
                shouldStartActive = calculatedSecondsRemaining > 0;
                if (shouldStartActive) {
                    // Trigger state change notification for the parent
                     onStateChange?.(true);
                }
                loadedPauseStartTime = null; // Clear pause start time if timer was active
            } else if (!loadedState.isActive && loadedState.pauseStartTime) {
                 // Timer was paused when closed
                 loadedPauseStartTime = loadedState.pauseStartTime; // Restore pause start time
                 calculatedSecondsRemaining = loadedState.secondsRemaining; // Restore remaining time
                 // Do not start active
                 shouldStartActive = false;
            } else {
                 // Timer was stopped or state is inconsistent
                 calculatedSecondsRemaining = loadedState.initialMinutes * 60;
                 shouldStartActive = false;
                 loadedPauseStartTime = null;
            }
        }
        setPauseStartTime(loadedPauseStartTime);
        setSecondsRemaining(calculatedSecondsRemaining);
        setIsActive(shouldStartActive);
        // Initial progress calculation
         const initialTotalSeconds = loadedState?.initialMinutes ? loadedState.initialMinutes * 60 : initialMinutes * 60;
         if (initialTotalSeconds > 0) {
             const elapsedSeconds = initialTotalSeconds - calculatedSecondsRemaining;
             setProgress(Math.max(0, Math.min(100, (elapsedSeconds / initialTotalSeconds) * 100)));
         } else {
             setProgress(0);
         }


    }

    // Initialize Audio only on the client after mount
    try {
        // Sound Effect by <a href="https://pixabay.com/users/u_ss015dykrt-26759154/?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=146260">u_ss015dykrt</a> from <a href="https://pixabay.com/sound-effects//?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=146260">Pixabay</a>
        audioRef.current = new Audio('/sounds/victory.mp3');
        audioRef.current.preload = 'auto';
    } catch (error) {
         console.error("Failed to initialize Audio:", error);
    }

     return () => {
        if (timerRef.current) clearInterval(timerRef.current);
        if (pauseTimerRef.current) clearInterval(pauseTimerRef.current); // Clear pause timer interval on unmount
     };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  // Save comprehensive timer state to localStorage
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;

    const stateToStore: TimerState = {
        initialMinutes,
        secondsRemaining,
        isActive,
        startTime: isActive ? (Date.now() - ((initialMinutes * 60) - secondsRemaining) * 1000) : undefined,
        pauseStartTime: !isActive && secondsRemaining > 0 ? pauseStartTime ?? undefined : undefined // Store pauseStartTime only if paused and not at 0
    };
     try {
        localStorage.setItem(LOCAL_STORAGE_TIMER_STATE, JSON.stringify(stateToStore));
     } catch (error) {
         console.error("Error saving timer state to localStorage:", error);
     }

     // Also save other independent states
     localStorage.setItem(LOCAL_STORAGE_SESSION_COUNT_KEY, sessionCount.toString());
     localStorage.setItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY, JSON.stringify(pauseHistory));
     localStorage.setItem(LOCAL_STORAGE_INSTANT_FOCUS_MODE_KEY, String(instantFocusModeEnabled));

  }, [isMounted, initialMinutes, secondsRemaining, isActive, sessionCount, pauseHistory, instantFocusModeEnabled, pauseStartTime]);


  // Effect to call onStateChange when isActive changes (already exists, keep it)
  useEffect(() => {
    if (isMounted) {
        onStateChange?.(isActive);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, isMounted]);


   // Reset timer function
   const resetTimer = useCallback((logCompletion = false, notifyStateChange = true) => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (pauseTimerRef.current) clearInterval(pauseTimerRef.current); // Clear pause interval on reset
    const wasActive = isActive; // Capture state before changing it
    setIsActive(false);
    setPauseStartTime(null); // Clear pause start time
    setDisplayPauseDurationMs(0); // Clear pause duration display

    if (logCompletion && initialMinutes > 0 && secondsRemaining <= 0) { // Log only if timer actually completed a full session
        onTimerComplete?.(initialMinutes * 60 * 1000);
        setSessionCount((prevCount) => {
           const newCount = prevCount + 1;
           // Saving count is handled by the main state saving effect
           return newCount;
       });

       if (audioRef.current) {
           audioRef.current.play().catch(error => console.error("Audio play failed:", error));
       }
       toast({
        title: "✨ Focus Zone Complete! ✨",
        description: (<span className="flex items-center gap-1">Quest accomplished! <BadgePercent className="inline-block h-4 w-4 text-accent" /> +1 Focus Point.</span>),
        variant: "default",
      });
    }

    setSecondsRemaining(initialMinutes * 60);
    setProgress(0); // Reset progress to 0, making the bar appear full from right-to-left perspective

    // Notify parent if state actually changed from active to inactive
    if (wasActive && notifyStateChange) {
        onStateChange?.(false);
    }

    // Clear persisted state on explicit reset
    if (typeof window !== 'undefined') {
        localStorage.removeItem(LOCAL_STORAGE_TIMER_STATE);
    }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMinutes, onTimerComplete, toast, secondsRemaining, isActive, onStateChange]);


  // Timer logic (main countdown)
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;

    if (isActive && secondsRemaining > 0) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => {
            const newSeconds = prev - 1;
            if (newSeconds <= 0) {
                if (timerRef.current) clearInterval(timerRef.current);
                 // Timer completed, trigger reset with logging after short delay
                setTimeout(() => {
                    resetTimer(true, true);
                }, 500);
                return 0; // Ensure it stops at 0
            }
            return newSeconds;
        });
      }, 1000);
    } else { // Timer is not active or already at 0
       if (timerRef.current) clearInterval(timerRef.current);
    }

    // Cleanup function
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, isMounted, resetTimer]); // secondsRemaining removed as dependency to avoid reset loops


   // Pause Duration Timer Logic
   useEffect(() => {
     if (!isMounted) return;

     if (!isActive && pauseStartTime !== null && secondsRemaining > 0) { // Only run if paused AND timer not at 0
       // Start interval to update pause duration display
       pauseTimerRef.current = setInterval(() => {
         setDisplayPauseDurationMs(Date.now() - pauseStartTime);
       }, 100); // Update frequently for smoother display
     } else {
       // Clear interval if timer is active or pause hasn't started or timer at 0
       if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
       if (isActive || secondsRemaining <= 0) { // If timer becomes active or hits 0, reset display
            setDisplayPauseDurationMs(0);
       }
     }

     // Cleanup function
     return () => {
       if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
     };
   }, [isActive, pauseStartTime, isMounted, secondsRemaining]);


  // Update progress bar value
  useEffect(() => {
    if (totalSeconds > 0) {
      const elapsedSeconds = totalSeconds - secondsRemaining;
      const currentProgress = Math.max(0, Math.min(100, (elapsedSeconds / totalSeconds) * 100));
      setProgress(currentProgress);
    } else {
        setProgress(0);
    }
  }, [secondsRemaining, totalSeconds]);


  const handleToggleTimerClick = () => {
    if (initialMinutes <= 0 && !isActive) return; // Prevent starting if duration is 0

    if (isActive) { // Trying to pause
        if (instantFocusModeEnabled) {
            setCurrentGuiltQuestionIndex(0);
            setShowGuiltDialog(true);
        } else {
            setShowPauseDialog(true); // Show regular pause confirmation
        }
    } else { // Trying to start/resume
        if (secondsRemaining <= 0) { // If timer is at 00:00, reset and start
             resetTimer(false, false); // Reset without logging, don't notify state yet
             // Small delay to ensure state updates before setting active
             setTimeout(() => {
                 setIsActive(true);
                 onStateChange?.(true); // Notify after setting active
                 toast({ title: "⚡ Focus Zone Activated! ⚡", description: `Commencing ${initialMinutes}-minute quest. Good luck!`, variant: "default" });
             }, 50);
        } else { // Resuming timer
             setIsActive(true);
             setPauseStartTime(null); // Clear pause start time on resume
             setDisplayPauseDurationMs(0); // Clear pause duration display
             onStateChange?.(true); // Explicitly notify on start/resume
             toast({ title: "▶️ Focus Resumed!", description: `Continuing quest. ${formatTime(secondsRemaining)} left.`, variant: "default" });
        }
    }
  };

  const confirmPause = () => {
      const now = Date.now();
      const newPause: PauseEntry = {
          timestamp: new Date(now).toISOString(),
          reason: pauseReason.trim() || "Taking a short break"
      };
      setPauseHistory(prev => [newPause, ...prev]);
      setIsActive(false); // Stop the main timer interval
      setPauseStartTime(now); // Record when pause started
      setDisplayPauseDurationMs(0); // Reset display duration initially, interval will update
      // onStateChange is implicitly called by the useEffect watching isActive
      setPauseReason('');
      setShowPauseDialog(false);
      toast({ title: "⏸️ Focus Paused", description: `Reason: ${newPause.reason}`, variant: "destructive" });
  };

  const cancelPause = () => {
      setPauseReason('');
      setShowPauseDialog(false);
  };

  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newMinutes = parseInt(event.target.value, 10);
    if (!isNaN(newMinutes) && newMinutes >= 1) { // Ensure minimum 1 minute
      setInitialMinutes(newMinutes);
       if (!isActive) { // Only update secondsRemaining if timer is not active
          setSecondsRemaining(newMinutes * 60);
           setProgress(0); // Reset progress visually
       }
    } else if (event.target.value === '' || newMinutes < 1) { // Handle empty or invalid input
        setInitialMinutes(1); // Default to 1 min
        if (!isActive) {
           setSecondsRemaining(60);
            setProgress(0);
        }
    }
  };

   const resetSessionCount = () => {
       setSessionCount(0);
       // Saving handled by main state effect
       toast({ title: "🔄 Focus Point count reset!" });
   };

   const clearPauseHistory = () => {
        setPauseHistory([]);
        // Saving handled by main state effect
        toast({ title: "🧹 Pause history log cleared." });
   };

  const progressBarColor = interpolateColor(progress / 100);

  // Instant Focus Mode Dialog Handlers
  const handleCancelGuiltPause = () => {
    setShowGuiltDialog(false);
    setCurrentGuiltQuestionIndex(0);
    toast({ title: "🛡️ Focus Defended!", description: "Quest continued. Excellent choice!", variant: "default"});
  };

  const handleConfirmGuiltPause = () => {
    if (currentGuiltQuestionIndex < GUILT_QUESTIONS.length - 1) {
      setCurrentGuiltQuestionIndex(prev => prev + 1);
    } else {
      // Last question answered with "Yes, I still want to pause"
      setShowGuiltDialog(false);
      setCurrentGuiltQuestionIndex(0);
      // Proceed to regular pause dialog to give a reason
      setShowPauseDialog(true);
    }
  };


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
            indicatorStyle={{
                backgroundColor: progressBarColor,
                boxShadow: `0 0 12px ${progressBarColor}, 0 0 20px ${progressBarColor} inset`,
                transform: `translateX(-${100 - (progress || 0)}%)`
            }}
           />
       </div>

      <div className="flex space-x-3 md:space-x-4 items-center">
        <Button
            onClick={handleToggleTimerClick}
            variant={isActive ? "destructive" : "default"}
            size="lg"
            className={cn(
                "rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3 text-primary-foreground",
                !isActive && "bg-gradient-to-br from-primary to-[hsl(var(--primary)_/_0.85)] hover:from-primary/90 hover:to-[hsl(var(--primary)_/_0.75)]",
                isActive && "bg-destructive hover:bg-destructive/90"
            )}
            disabled={initialMinutes <= 0 && !isActive}>
           {isActive ? <Pause className="h-6 w-6 mr-2" /> : <Zap className="h-6 w-6 mr-2 animate-pulse-glow" />}
           <span className="font-bold text-base">{isActive ? 'Pause' : 'Start'}</span>
        </Button>
        <Button onClick={() => resetTimer(false, true)} variant="outline" size="lg" className="rounded-full shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3 border-2 hover:border-primary/70">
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
                <p className="text-sm text-muted-foreground">
                  Adjust your focus quest duration.
                </p>
              </div>
              <div className="grid gap-2.5">
                <Label htmlFor="timer-minutes" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Duration (minutes)</Label>
                <Input
                  id="timer-minutes"
                  type="number"
                  min="1"
                  value={initialMinutes}
                  onChange={handleTimeChange}
                  className="h-10 bg-input/70 rounded-lg shadow-inner text-base font-semibold text-center border-border/70"
                  disabled={isActive}
                  aria-label="Timer duration in minutes"
                />
              </div>

              <Separator className="bg-border/40 my-1"/>

              <div className="space-y-2">
                 <h4 className="font-semibold leading-none text-popover-foreground text-sm flex items-center gap-1.5"><BadgePercent size={16} className="text-success"/> Session Stats</h4>
                 <div className="flex items-center justify-between text-sm text-muted-foreground">
                   <span>Focus Points: <span className="font-bold text-success text-base">{sessionCount}</span></span>
                   <Button onClick={resetSessionCount} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-full hover:bg-destructive/10 transform hover:scale-110" aria-label="Reset session count" title="Reset session count">
                      <ListRestart className="h-4.5 w-4.5" />
                   </Button>
                 </div>
               </div>

               <div className="flex items-center justify-between text-sm text-muted-foreground">
                 <span>Pause Log ({pauseHistory.length})</span>
                  <Button onClick={clearPauseHistory} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-full hover:bg-destructive/10 transform hover:scale-110" aria-label="Clear pause history" title="Clear pause history" disabled={pauseHistory.length === 0}>
                       <Trash2 className="h-4.5 w-4.5" />
                  </Button>
               </div>

                {pauseHistory.length > 0 && (
                  <ScrollArea className="h-[130px] w-full rounded-lg border border-border/50 bg-background/40 p-2.5 text-xs shadow-inner">
                      {pauseHistory.map((entry, index) => (
                          <div key={index} className="mb-1.5 pb-1.5 border-b border-border/30 last:border-b-0">
                              <p className="font-semibold text-popover-foreground text-shadow-sm"> {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                              <p className="text-muted-foreground italic">"{entry.reason}"</p>
                          </div>
                      ))}
                      {pauseHistory.length === 0 && <p className="text-center italic text-muted-foreground py-4">No pauses recorded yet.</p>}
                  </ScrollArea>
                )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Instant Focus Mode Toggle Button */}
      <div className="w-full flex justify-center px-2">
        <Button
          onClick={() => {
            const newModeState = !instantFocusModeEnabled;
            setInstantFocusModeEnabled(newModeState);
            toast({
              title: `Instant Focus Mode ${newModeState ? 'Activated' : 'Deactivated'}!`,
              description: newModeState
                ? 'Pausing will now require challenge questions.'
                : 'Pausing is now less restrictive.',
              variant: "default",
            });
          }}
          variant={instantFocusModeEnabled ? 'destructive' : 'outline'}
          className="w-full max-w-sm py-2.5 shadow-md hover:opacity-90 transition-opacity text-sm font-semibold"
          aria-pressed={instantFocusModeEnabled}
        >
          {instantFocusModeEnabled ? <ShieldAlert className="h-5 w-5 mr-2" /> : <RadioTower className="h-5 w-5 mr-2" />}
          Instant Focus: {instantFocusModeEnabled ? 'ON' : 'OFF'}
        </Button>
      </div>

      {/* Pause Duration Display - MOVED HERE */}
      {!isActive && pauseStartTime !== null && secondsRemaining > 0 && (
         <div className="text-center text-sm font-medium text-destructive animate-pulse mt-3">
           Paused for: {formatMilliseconds(displayPauseDurationMs, true)}
         </div>
       )}


       {/* Regular Pause Dialog */}
       <AlertDialog open={showPauseDialog} onOpenChange={setShowPauseDialog}>
        <AlertDialogContent className="bg-card border-warning shadow-xl rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-warning font-bold text-xl">
                 <AlertCircle className="h-6 w-6 animate-pulse-glow" /> Pause Focus Zone?
             </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground pt-1">
              Taking a break? Briefly note why (optional). Your focus quest awaits your return!
            </AlertDialogDescription>
          </AlertDialogHeader>
           <div className="py-2.5">
                <Label htmlFor="pause-reason" className="sr-only">Pause Reason</Label>
                <Input
                  id="pause-reason"
                  placeholder="e.g., Quick stretch, refilling mana..."
                  value={pauseReason}
                  onChange={(e) => setPauseReason(e.target.value)}
                  className="w-full bg-input/70 rounded-lg shadow-inner h-10 text-sm border-border/70"
                  aria-label="Pause reason input"
                />
           </div>
          <AlertDialogFooter className="gap-2 sm:gap-3">
            <AlertDialogCancel onClick={cancelPause} className="rounded-full px-5 py-2.5 shadow-md hover:bg-muted/20 transition-colors">Keep Focusing</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPause} className={cn(buttonVariants({ variant: 'destructive' }), "rounded-full px-5 py-2.5 shadow-lg hover:opacity-90 transition-opacity")}>
                Confirm Pause
             </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Guilt Questions Dialog for Instant Focus Mode */}
      {instantFocusModeEnabled && GUILT_QUESTIONS[currentGuiltQuestionIndex] && (
        <AlertDialog open={showGuiltDialog} onOpenChange={setShowGuiltDialog}>
            <AlertDialogContent className="bg-card border-warning shadow-xl rounded-xl">
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2.5 text-warning font-bold text-xl">
                        <ShieldAlert className="h-7 w-7 animate-pulse-glow"/> Focus Challenge!
                    </AlertDialogTitle>
                    <div className="flex items-start gap-3 pt-3 text-center">
                        <div className="flex-shrink-0 pt-0.5">{GUILT_QUESTIONS[currentGuiltQuestionIndex].icon}</div>
                        <AlertDialogDescription className="text-muted-foreground text-base text-left">
                            {GUILT_QUESTIONS[currentGuiltQuestionIndex].text}
                        </AlertDialogDescription>
                    </div>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2 sm:gap-3 pt-4">
                    <Button variant="outline" onClick={handleCancelGuiltPause} className="rounded-full px-6 py-2.5 shadow-md hover:bg-muted/20 transition-colors flex-1 sm:flex-initial">
                       No, I'll Continue Working
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={handleConfirmGuiltPause}
                        className="rounded-full px-6 py-2.5 shadow-lg hover:opacity-90 transition-opacity flex-1 sm:flex-initial"
                    >
                        {currentGuiltQuestionIndex < GUILT_QUESTIONS.length - 1 ? "Acknowledge & Next Question" : "Yes, I Still Want to Pause"}
                    </Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      )}


       <style jsx>{`
        .text-shadow-glow {
            text-shadow: 0 0 10px hsl(var(--primary) / 0.6), 0 0 20px hsl(var(--primary) / 0.4);
        }
        .dark .text-shadow-glow {
             text-shadow: 0 0 12px hsl(var(--primary) / 0.8), 0 0 24px hsl(var(--primary) / 0.5);
        }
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
