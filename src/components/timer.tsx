
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Play, Pause, RotateCcw, Settings, AlertCircle, RefreshCcw, ListRestart, Trash2, Zap, Hourglass } from 'lucide-react'; // Added Zap, Hourglass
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
import { cn } from '@/lib/utils'; // Import cn utility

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
    // Use theme variables for saturation/lightness if possible, otherwise fallback
    // Using fixed values for more consistent game-like feel
    const saturation = 80;
    const lightness = 55;
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};


const LOCAL_STORAGE_SESSION_COUNT_KEY = 'timerSessionCount';
const LOCAL_STORAGE_PAUSE_HISTORY_KEY = 'timerPauseHistory';

interface TimerProps {
  onTimerComplete?: (elapsedTimeMs: number) => void;
}

export function Timer({ onTimerComplete }: TimerProps) {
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

  const totalSeconds = initialMinutes * 60;

  // Track mount state for client-side only operations
  useEffect(() => {
    setIsMounted(true);

    // Load data from localStorage
    if (typeof window !== 'undefined') {
        const storedCount = localStorage.getItem(LOCAL_STORAGE_SESSION_COUNT_KEY);
        if (storedCount) {
            setSessionCount(parseInt(storedCount, 10));
        }
        const storedHistory = localStorage.getItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY);
        if (storedHistory) {
            try {
                const parsedHistory = JSON.parse(storedHistory);
                if (Array.isArray(parsedHistory)) {
                    setPauseHistory(parsedHistory);
                } else {
                     console.warn("Invalid pause history format in localStorage.");
                     localStorage.removeItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY);
                }
            } catch (error) {
                console.error("Error parsing pause history from localStorage:", error);
                localStorage.removeItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY);
            }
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
     };
  }, []);

  // Save pause history to localStorage whenever it changes
  useEffect(() => {
    if (isMounted && typeof window !== 'undefined') {
        try {
            localStorage.setItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY, JSON.stringify(pauseHistory));
        } catch (error) {
             console.error("Error saving pause history to localStorage:", error);
        }
    }
  }, [pauseHistory, isMounted]);


   // Reset timer function
   const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsActive(false);
    setSecondsRemaining(initialMinutes * 60);
    setProgress(0);
  }, [initialMinutes]);


  // Timer logic
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;

    if (isActive && secondsRemaining > 0) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else if (secondsRemaining <= 0 && isActive) {
       if (timerRef.current) clearInterval(timerRef.current);
       setIsActive(false);

       // Call onTimerComplete with the duration of the completed session
       onTimerComplete?.(initialMinutes * 60 * 1000);


       setSessionCount((prevCount) => {
           const newCount = prevCount + 1;
           if (typeof window !== 'undefined') {
             localStorage.setItem(LOCAL_STORAGE_SESSION_COUNT_KEY, newCount.toString());
           }
           return newCount;
       });

       if (audioRef.current) {
           audioRef.current.play().catch(error => console.error("Audio play failed:", error));
       }
       toast({
        title: "Focus Zone Complete!",
        description: "Quest accomplished! +1 Focus Point.", // Game-like toast
        variant: "default", // Use success variant if available or style default
      });

       // Reset after a short delay to allow toast/sound
       setTimeout(() => {
            resetTimer();
        }, 1500); // Slightly longer delay

    } else {
       if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, secondsRemaining, toast, resetTimer, isMounted, onTimerComplete, initialMinutes]);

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
    if (initialMinutes <= 0) return;

    if (secondsRemaining <= 0 && !isActive) {
       resetTimer();
       setTimeout(() => setIsActive(true), 10);
       return;
    }

    if (isActive) {
        setShowPauseDialog(true); // Show confirmation/reason dialog
    } else {
        setIsActive(true); // Start timer
        toast({ title: "Focus Zone Activated!", description: `Commencing ${initialMinutes}-minute quest.`, variant: "default" });
    }
  };

  // Confirm pause and record reason
  const confirmPause = () => {
      const newPause: PauseEntry = {
          timestamp: new Date().toISOString(),
          reason: pauseReason.trim() || "Taking a short break" // Default reason
      };
      setPauseHistory(prev => [newPause, ...prev]);
      setIsActive(false);
      setPauseReason('');
      setShowPauseDialog(false);
      toast({ title: "Focus Paused", description: `Reason: ${newPause.reason}`, variant: "destructive" });
  };

  const cancelPause = () => {
      setPauseReason('');
      setShowPauseDialog(false);
  };

  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newMinutes = parseInt(event.target.value, 10);
    if (!isNaN(newMinutes) && newMinutes > 0) {
      setInitialMinutes(newMinutes);
       if (!isActive) {
          setSecondsRemaining(newMinutes * 60);
           setProgress(0);
       }
    } else if (event.target.value === '') {
        setInitialMinutes(1); // Minimum 1 minute
        if (!isActive) {
           setSecondsRemaining(60);
            setProgress(0);
        }
    }
  };

   const resetSessionCount = () => {
       setSessionCount(0);
       if (typeof window !== 'undefined') {
           localStorage.removeItem(LOCAL_STORAGE_SESSION_COUNT_KEY);
       }
       toast({ title: "Focus Point count reset!" });
   };

   const clearPauseHistory = () => {
        setPauseHistory([]);
        toast({ title: "Pause history log cleared." });
   };

  // Use the interpolateColor helper for the progress bar indicator
  const progressBarColor = interpolateColor(progress / 100);


  return (
    <div className="flex flex-col items-center space-y-5 p-4 rounded-lg">
       {/* Timer Display - Larger, more prominent */}
       <div className="text-7xl font-mono font-bold text-primary tracking-wider tabular-nums shadow-text-glow">
         {isMounted ? formatTime(secondsRemaining) : formatTime(initialMinutes * 60)}
       </div>

       {/* Progress Bar - Thicker, styled */}
      <div className="w-full max-w-lg px-2">
          <Progress
            value={progress}
            className="h-5 w-full bg-muted rounded-full overflow-hidden border-2 border-border shadow-inner" // Thicker bar, added border/shadow
            indicatorClassName="transition-all duration-1000 ease-linear rounded-full" // Smooth transition
            indicatorStyle={{ backgroundColor: progressBarColor }} // Apply dynamic color
           />
       </div>

       {/* Control Buttons - Styled with icons */}
      <div className="flex space-x-4 items-center mt-2">
        <Button
            onClick={handleToggleTimerClick}
            variant={isActive ? "destructive" : "default"} // Use destructive variant for Pause
            size="lg"
            className="rounded-full shadow-lg transform hover:scale-105 transition-transform w-32" // Rounder, bigger, hover effect
            disabled={initialMinutes <= 0}>
           {isActive ? <Pause className="h-6 w-6 mr-2" /> : <Zap className="h-6 w-6 mr-2" />} {/* Changed Play to Zap */}
           <span>{isActive ? 'Pause' : 'Start'}</span>
        </Button>
        <Button onClick={resetTimer} variant="outline" size="lg" className="rounded-full shadow-lg transform hover:scale-105 transition-transform w-32">
          <RotateCcw className="h-6 w-6 mr-2" />
           <span>Reset</span>
        </Button>
         <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full h-12 w-12 shadow-md hover:bg-accent/20 transform hover:rotate-12 transition-transform">
              <Settings className="h-6 w-6 text-accent" />
               <span className="sr-only">Timer Settings</span>
            </Button>
          </PopoverTrigger>
           {/* Settings Popover - Styled */}
          <PopoverContent className="w-64 p-4 bg-popover rounded-lg shadow-xl border border-border">
            <div className="grid gap-4">
              {/* Timer Duration Settings */}
              <div className="space-y-2">
                <h4 className="font-semibold leading-none text-popover-foreground flex items-center gap-2"><Hourglass size={16} /> Timer Settings</h4>
                <p className="text-sm text-muted-foreground">
                  Adjust focus quest duration.
                </p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="timer-minutes" className="text-xs font-medium">Duration (minutes)</Label>
                <Input
                  id="timer-minutes"
                  type="number"
                  min="1"
                  value={initialMinutes}
                  onChange={handleTimeChange}
                  className="h-9 bg-input/50 rounded-md"
                  disabled={isActive}
                />
              </div>

              <Separator className="bg-border/50"/>

               {/* Session Count Reset */}
              <div className="space-y-2">
                 <h4 className="font-medium leading-none text-popover-foreground text-sm">Session Stats</h4>
                 <div className="flex items-center justify-between text-sm text-muted-foreground">
                   <span>Focus Points: <span className="font-bold text-success">{sessionCount}</span></span>
                   <Button onClick={resetSessionCount} variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" aria-label="Reset session count" title="Reset session count">
                      <ListRestart className="h-4 w-4" />
                   </Button>
                 </div>
               </div>

               {/* Pause History Clear */}
               <div className="flex items-center justify-between text-sm text-muted-foreground">
                 <span>Pause Log ({pauseHistory.length})</span>
                  <Button onClick={clearPauseHistory} variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" aria-label="Clear pause history" title="Clear pause history" disabled={pauseHistory.length === 0}>
                       <Trash2 className="h-4 w-4" />
                  </Button>
               </div>

               {/* Display Pause History */}
                {pauseHistory.length > 0 && (
                  <ScrollArea className="h-[120px] w-full rounded-md border border-border bg-background/50 p-2 text-xs">
                      {pauseHistory.map((entry, index) => (
                          <div key={index} className="mb-1 pb-1 border-b border-border/50 last:border-b-0">
                              <p className="font-medium text-popover-foreground"> {new Date(entry.timestamp).toLocaleTimeString()}</p>
                              <p className="text-muted-foreground italic">"{entry.reason}"</p>
                          </div>
                      ))}
                  </ScrollArea>
                )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Pause Reason Dialog - Styled */}
       <AlertDialog open={showPauseDialog} onOpenChange={setShowPauseDialog}>
        <AlertDialogContent className="bg-card border-warning shadow-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-warning font-semibold">
                 <AlertCircle className="h-5 w-5" /> Pause Focus Zone?
             </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Taking a break? Briefly note why (optional). Your focus quest awaits!
            </AlertDialogDescription>
          </AlertDialogHeader>
           {/* Input for Pause Reason */}
           <div className="py-2">
                <Label htmlFor="pause-reason" className="sr-only">Pause Reason</Label>
                <Input
                  id="pause-reason"
                  placeholder="e.g., Quick stretch, coffee break..."
                  value={pauseReason}
                  onChange={(e) => setPauseReason(e.target.value)}
                  className="w-full bg-input/50 rounded-md"
                />
           </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelPause} className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPause} className={cn(buttonVariants({ variant: 'destructive' }), "rounded-full")}>
                Confirm Pause
             </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Text Glow Style */}
       <style jsx>{`
        .shadow-text-glow {
            text-shadow: 0 0 8px hsla(var(--primary), 0.5), 0 0 16px hsla(var(--primary), 0.3);
        }
        .dark .shadow-text-glow {
             text-shadow: 0 0 10px hsla(var(--primary), 0.7), 0 0 20px hsla(var(--primary), 0.4);
        }
       `}</style>
    </div>
  );
}
    

    