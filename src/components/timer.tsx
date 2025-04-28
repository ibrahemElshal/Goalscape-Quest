
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Play, Pause, RotateCcw, Settings, AlertCircle, RefreshCcw, ListRestart, Trash2 } from 'lucide-react'; // Added ListRestart, Trash2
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
import { ScrollArea } from '@/components/ui/scroll-area'; // Import ScrollArea
import { Separator } from '@/components/ui/separator'; // Import Separator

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

// Helper function to interpolate color from red (0) to green (120) HSL hue
const interpolateColor = (progressRatio: number): string => {
    const p = Math.max(0, Math.min(1, progressRatio));
    const hue = p * 120;
    const saturation = 70;
    const lightness = 50;
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};

const LOCAL_STORAGE_SESSION_COUNT_KEY = 'timerSessionCount';
const LOCAL_STORAGE_PAUSE_HISTORY_KEY = 'timerPauseHistory'; // New key for pause history

export function Timer() {
  const [initialMinutes, setInitialMinutes] = useState<number>(25);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(initialMinutes * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [showPauseDialog, setShowPauseDialog] = useState<boolean>(false);
  const [pauseReason, setPauseReason] = useState<string>(''); // State for pause reason input
  const [pauseHistory, setPauseHistory] = useState<PauseEntry[]>([]); // State for pause history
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
        // Load session count
        const storedCount = localStorage.getItem(LOCAL_STORAGE_SESSION_COUNT_KEY);
        if (storedCount) {
            setSessionCount(parseInt(storedCount, 10));
        }
        // Load pause history
        const storedHistory = localStorage.getItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY);
        if (storedHistory) {
            try {
                const parsedHistory = JSON.parse(storedHistory);
                 // Basic validation: Check if it's an array
                if (Array.isArray(parsedHistory)) {
                    setPauseHistory(parsedHistory);
                } else {
                     console.warn("Invalid pause history format in localStorage.");
                     localStorage.removeItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY); // Clear invalid data
                }
            } catch (error) {
                console.error("Error parsing pause history from localStorage:", error);
                localStorage.removeItem(LOCAL_STORAGE_PAUSE_HISTORY_KEY); // Clear corrupted data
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
  }, []); // Empty dependency array ensures this runs only once on mount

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
  }, [initialMinutes]); // Dependency: initialMinutes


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
        title: "Time's up!",
        description: "Great focus session completed!",
      });

       setTimeout(() => {
            resetTimer();
        }, 500);

    } else {
       if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, secondsRemaining, toast, resetTimer, isMounted]);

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
        setShowPauseDialog(true); // Show reason dialog
    } else {
        setIsActive(true); // Start timer
    }
  };

  // Confirm pause and record reason
  const confirmPause = () => {
      // Optional: Add validation for reason if needed
      // if (!pauseReason.trim()) {
      //   toast({ title: "Please enter a reason for pausing.", variant: "destructive"});
      //   return;
      // }

      const newPause: PauseEntry = {
          timestamp: new Date().toISOString(),
          reason: pauseReason.trim() || "No reason provided" // Default reason if empty
      };
      setPauseHistory(prev => [newPause, ...prev]); // Add to history (newest first)
      setIsActive(false); // Pause the timer
      setPauseReason(''); // Clear the input field
      setShowPauseDialog(false); // Close the dialog
      toast({ title: "Session paused.", description: `Reason: ${newPause.reason}` });
  };

  const cancelPause = () => {
      setPauseReason(''); // Clear reason if cancelled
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
       toast({ title: "Session count reset." });
   };

   const clearPauseHistory = () => {
        setPauseHistory([]);
        // No need to explicitly remove from localStorage here,
        // the useEffect for pauseHistory will handle it.
        toast({ title: "Pause history cleared." });
   };


  const progressBarColor = interpolateColor(progress / 100);


  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="text-6xl font-mono font-semibold text-foreground tabular-nums">
        {isMounted ? formatTime(secondsRemaining) : formatTime(initialMinutes * 60)}
      </div>
      <div className="w-full max-w-md">
          <Progress
            value={progress}
            className="h-4 w-full bg-secondary rounded-full overflow-hidden"
            indicatorStyle={{ backgroundColor: progressBarColor }}
           />
       </div>
      <div className="flex space-x-3 items-center">
        <Button onClick={handleToggleTimerClick} variant="default" size="lg" disabled={initialMinutes <= 0}>
           {isActive ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
           <span className="ml-2">{isActive ? 'Pause' : 'Start'}</span>
        </Button>
        <Button onClick={resetTimer} variant="outline" size="lg">
          <RotateCcw className="h-6 w-6" />
           <span className="ml-2">Reset</span>
        </Button>
         <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="h-12 w-12">
              <Settings className="h-6 w-6" />
               <span className="sr-only">Timer Settings</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-60 p-4"> {/* Increased width */}
            <div className="grid gap-4">
              {/* Timer Duration Settings */}
              <div className="space-y-2">
                <h4 className="font-medium leading-none">Timer Settings</h4>
                <p className="text-sm text-muted-foreground">
                  Set the timer duration.
                </p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="timer-minutes">Duration (minutes)</Label>
                <Input
                  id="timer-minutes"
                  type="number"
                  min="1"
                  value={initialMinutes}
                  onChange={handleTimeChange}
                  className="h-8"
                  disabled={isActive}
                />
              </div>

              <Separator />

               {/* Session Count Reset */}
              <div className="space-y-2">
                 <h4 className="font-medium leading-none">Session Data</h4>
                 <div className="flex items-center justify-between text-sm">
                   <span>Completed: {sessionCount}</span>
                   <Button onClick={resetSessionCount} variant="ghost" size="icon" className="h-6 w-6" aria-label="Reset session count" title="Reset session count">
                      <ListRestart className="h-4 w-4" />
                   </Button>
                 </div>
               </div>

               {/* Pause History Clear */}
               <div className="flex items-center justify-between text-sm">
                 <span>Pause History ({pauseHistory.length})</span>
                  <Button onClick={clearPauseHistory} variant="ghost" size="icon" className="h-6 w-6" aria-label="Clear pause history" title="Clear pause history" disabled={pauseHistory.length === 0}>
                       <Trash2 className="h-4 w-4" />
                  </Button>
               </div>

               {/* Display Pause History */}
                {pauseHistory.length > 0 && (
                  <ScrollArea className="h-[150px] w-full rounded-md border p-2 text-xs">
                      {pauseHistory.map((entry, index) => (
                          <div key={index} className="mb-1 pb-1 border-b last:border-b-0">
                              <p className="font-medium"> {new Date(entry.timestamp).toLocaleString()}</p>
                              <p className="text-muted-foreground">Reason: {entry.reason}</p>
                          </div>
                      ))}
                  </ScrollArea>
                )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Pause Reason Dialog */}
       <AlertDialog open={showPauseDialog} onOpenChange={setShowPauseDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
                 <AlertCircle className="h-5 w-5 text-yellow-500" /> Pause Session? {/* Changed icon color */}
             </AlertDialogTitle>
            <AlertDialogDescription>
              Why are you pausing your focus session? (Optional)
            </AlertDialogDescription>
          </AlertDialogHeader>
           {/* Add Input for Pause Reason */}
           <div className="py-2">
                <Label htmlFor="pause-reason" className="sr-only">Pause Reason</Label>
                <Input
                  id="pause-reason"
                  placeholder="Enter reason for pausing..."
                  value={pauseReason}
                  onChange={(e) => setPauseReason(e.target.value)}
                  className="w-full"
                />
           </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelPause}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPause} className={buttonVariants({ variant: 'default' })}> {/* Changed variant */}
                Confirm Pause
             </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

    