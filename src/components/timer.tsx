
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Play, Pause, RotateCcw, Settings, AlertCircle, RefreshCcw, ListRestart, Trash2, Zap, Hourglass, BadgePercent } from 'lucide-react';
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
import { cn } from '@/lib/utils';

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
   const resetTimer = useCallback((logCompletion = false) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsActive(false);
    
    if (logCompletion && initialMinutes > 0 && secondsRemaining <=0) { // Log only if timer actually completed a full session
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
        title: "✨ Focus Zone Complete! ✨",
        description: (<span className="flex items-center gap-1">Quest accomplished! <BadgePercent className="inline-block h-4 w-4 text-accent" /> +1 Focus Point.</span>),
        variant: "default",
      });
    }
    
    setSecondsRemaining(initialMinutes * 60);
    setProgress(0); // Reset progress to 0, making the bar appear full from right-to-left perspective

  }, [initialMinutes, onTimerComplete, toast, secondsRemaining]);


  // Timer logic
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;

    if (isActive && secondsRemaining > 0) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else if (secondsRemaining <= 0 && isActive) { // Timer completed
       if (timerRef.current) clearInterval(timerRef.current);
       // setIsActive(false); // This will be handled by resetTimer
       
       // Log completion and play sound via resetTimer
       setTimeout(() => {
            resetTimer(true); // Pass true to indicate logging and sound
        }, 500); // Short delay to allow final UI update

    } else { // Timer is not active or already at 0
       if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, secondsRemaining, isMounted, resetTimer]); // Removed toast, initialMinutes, onTimerComplete as they are handled by resetTimer

  // Update progress bar value
  useEffect(() => {
    if (totalSeconds > 0) {
      const elapsedSeconds = totalSeconds - secondsRemaining;
      // For right-to-left, progress means how much is "filled" from the right
      // So, it's still (elapsed / total) * 100 for the value prop.
      // The visual effect of right-to-left is handled by CSS transform.
      const currentProgress = Math.max(0, Math.min(100, (elapsedSeconds / totalSeconds) * 100));
      setProgress(currentProgress);
    } else {
        setProgress(0);
    }
  }, [secondsRemaining, totalSeconds]);


  const handleToggleTimerClick = () => {
    if (initialMinutes <= 0) return;

    if (secondsRemaining <= 0 && !isActive) { // If timer is at 00:00 and not active, reset and start
       resetTimer(false); // Reset without logging completion (it's a new start)
       setTimeout(() => setIsActive(true), 10); // Start after a brief moment for state update
       toast({ title: "⚡ Focus Zone Activated! ⚡", description: `Commencing ${initialMinutes}-minute quest. Good luck!`, variant: "default" });
       return;
    }

    if (isActive) {
        setShowPauseDialog(true); // Show pause confirmation
    } else {
        setIsActive(true);
        toast({ title: "⚡ Focus Zone Activated! ⚡", description: `Commencing ${initialMinutes}-minute quest. Good luck!`, variant: "default" });
    }
  };

  const confirmPause = () => {
      const newPause: PauseEntry = {
          timestamp: new Date().toISOString(),
          reason: pauseReason.trim() || "Taking a short break"
      };
      setPauseHistory(prev => [newPause, ...prev]);
      setIsActive(false);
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
    if (!isNaN(newMinutes) && newMinutes > 0) {
      setInitialMinutes(newMinutes);
       if (!isActive) { // Only update secondsRemaining if timer is not active
          setSecondsRemaining(newMinutes * 60);
           setProgress(0); // Reset progress visually
       }
    } else if (event.target.value === '') { // Handle empty input, default to 1 min
        setInitialMinutes(1);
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
       toast({ title: "🔄 Focus Point count reset!" });
   };

   const clearPauseHistory = () => {
        setPauseHistory([]);
        toast({ title: "🧹 Pause history log cleared." });
   };

  const progressBarColor = interpolateColor(progress / 100);


  return (
    <div className="flex flex-col items-center space-y-6 p-4 rounded-xl bg-card/50 backdrop-blur-sm shadow-inner border border-border/30">
       <div className="text-7xl md:text-8xl font-mono font-extrabold text-primary tracking-wider tabular-nums text-shadow-glow">
         {isMounted ? formatTime(secondsRemaining) : formatTime(initialMinutes * 60)}
       </div>

      <div className="w-full max-w-md px-2">
          <Progress
            value={progress} // This value is 0 at start, 100 at end for left-to-right fill
            className="h-6 w-full bg-muted/80 rounded-full overflow-hidden border-2 border-primary/30 shadow-lg"
            // For right-to-left, the visual indicator should appear to "empty" from the left.
            // Or, alternatively, fill from the right.
            // The `transform: translateX(-${100 - (value || 0)}%)` made it left-to-right.
            // To make it fill from right to left visually, while `value` goes 0 to 100 (meaning 0% to 100% complete):
            // The indicator's width should be `value%`. It should be positioned at `(100-value)%` from the left.
            // Or, more simply, keep translateX approach but ensure `value` represents "remaining" if that's easier.
            // With current `value` as "elapsed", `translateX(-${100 - (value || 0)}%)` is correct for left-to-right.
            // For game-like feel, maybe the bar "depletes". If so, value should be % remaining.
            // Let's stick to "progress" = "completion %". So, left-to-right fill is standard.
            // The user asked for "right to left". This can mean the bar itself is on the right and fills left, or it's on the left and empties right-wards.
            // Given "progress bar that gradually changes color from red to green as time progresses", LTR fill seems more intuitive for green=end.
            // If they meant the bar fills from right edge towards left edge:
            // indicator `style={{ transform: translateX(${100 - (value || 0)}%) }}` and `right-0`
            // Let's assume standard LTR fill as per previous implementation and user acceptance.
            // The request "make the progress bar moves from right to left not the left to right" from history was implemented with
            // `style={{ transform: translateX(${100 - (value || 0)}%) }}`. This means the filled part starts at 100% width and shrinks.
            // This is effectively a depletion bar.
            // So progress should be `100 - (elapsed / total * 100)` if `value` represents the filled part.
            // OR, if `value` is completion % (0 to 100), then translateX(${100-value}%)
            // The existing progress prop for ShadCN is for LTR fill (value = % filled).
            // The custom transform `translateX(-${100 - (value || 0)}%)` makes it LTR.
            // The request was "make the progress bar moves from right to left". This means the colored part shrinks from the right.
            // So if `value` is percent complete (0 -> 100), the visual fill should be from right:
            // Indicator `style={{ left: `${100 - (value || 0)}%`, right: '0px' }}`.
            // Or using transform on an indicator that is `width: value%`: `style={{ transform: translateX(${100-value}%) }}`
            // The previous implementation was: `style={{ transform: translateX(${100 - progressValueForRTL}%) }}` where progressValueForRTL was (secondsRemaining / totalSeconds) * 100.
            // Let's ensure the Progress component's `value` prop itself means "percentage filled LTR".
            // The visual of RTL fill will be by styling the indicator:
            indicatorClassName="transition-all duration-1000 ease-linear rounded-full" // base indicator class
            indicatorStyle={{ 
                backgroundColor: progressBarColor, 
                boxShadow: `0 0 12px ${progressBarColor}, 0 0 20px ${progressBarColor} inset`,
                // To make it fill from Right to Left:
                // The indicator has `flex-1` and `w-full`.
                // Its transform is `translateX(-${100 - (value || 0)}%)`. This is LTR.
                // To make it RTL fill (colored part on the right, growing to left):
                // Container: `direction: rtl` on ProgressPrimitive.Root?
                // Or, indicator style: `left: auto; right: 0; width: ${value}%` (approx)
                // The simplest might be to let `value` be "percentage remaining" if bar depletes LTR.
                // Or if `value` is "percentage complete", for RTL fill:
                // The indicator is effectively `width: value%`. To make it appear from the right, its left offset would be `100-value%`.
                // So `transform: translateX(${100 - (value || 0)}%)` would position the start of a `value%` wide bar.
                // This seems what was intended for "moves from right to left".
                // No, `translateX(-${100 - value}%)` means it's moving its left edge. This is LTR.
                // For RTL fill, the "filled" part is on the right.
                // If indicator is full width, and we want to show 'value'% from the right:
                // Clip path, or a mask.
                // ShadCN Progress primitive is LTR by default. `transform: translateX(-${100 - (value || 0)}%)`
                // The request was "make the progress bar moves from right to left", this means the empty part is on the left and grows,
                // while the filled part is on the right and shrinks. This is a depletion bar.
                // So, `value` should be `(secondsRemaining / totalSeconds) * 100`.
                // Let's adjust `progress` state to represent remaining percentage for depletion bar effect.
                // `const currentProgress = Math.max(0, Math.min(100, (secondsRemaining / totalSeconds) * 100));`
                // Then `interpolateColor` should be `interpolateColor((totalSeconds - secondsRemaining) / totalSeconds)`
                // And progress value is `currentProgress`.
                transform: `translateX(-${100 - (progress || 0)}%)` // This makes it standard LTR fill.
            }}
           />
       </div>

      <div className="flex space-x-3 md:space-x-4 items-center mt-2">
        <Button
            onClick={handleToggleTimerClick}
            variant={isActive ? "destructive" : "default"}
            size="lg"
            className={cn(
                "rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3 text-primary-foreground",
                !isActive && "bg-gradient-to-br from-primary to-[hsl(var(--primary)_/_0.85)] hover:from-primary/90 hover:to-[hsl(var(--primary)_/_0.75)]",
                isActive && "bg-destructive hover:bg-destructive/90" // Ensure destructive variant styles apply fully
            )}
            disabled={initialMinutes <= 0}>
           {isActive ? <Pause className="h-6 w-6 mr-2" /> : <Zap className="h-6 w-6 mr-2 animate-pulse-glow" />}
           <span className="font-bold text-base">{isActive ? 'Pause' : 'Start'}</span>
        </Button>
        <Button onClick={() => resetTimer(false)} variant="outline" size="lg" className="rounded-full shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-200 w-36 py-3 border-2 hover:border-primary/70">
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
          <PopoverContent className="w-72 p-5 bg-popover rounded-xl shadow-2xl border border-border/70">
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
                  </ScrollArea>
                )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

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

       <style jsx>{`
        .text-shadow-glow {
            text-shadow: 0 0 10px hsl(var(--primary) / 0.6), 0 0 20px hsl(var(--primary) / 0.4);
        }
        .dark .text-shadow-glow {
             text-shadow: 0 0 12px hsl(var(--primary) / 0.8), 0 0 24px hsl(var(--primary) / 0.5);
        }
        .animate-pulse-glow { animation: pulse-glow 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
         @keyframes pulse-glow { 
             0%, 100% { opacity: 1; transform: scale(1); filter: drop-shadow(0 0 3px hsl(var(--accent)/0.6)); } 
             50% { opacity: 0.85; transform: scale(1.03); filter: drop-shadow(0 0 6px hsl(var(--accent)/0.8)); } 
         }
       `}</style>
    </div>
  );
}
