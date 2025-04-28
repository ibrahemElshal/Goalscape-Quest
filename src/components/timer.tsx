'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Play, Pause, RotateCcw, Settings, AlertCircle, RefreshCcw } from 'lucide-react';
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
import { buttonVariants } from '@/components/ui/button'; // Ensure buttonVariants is imported

// Helper function to format time (MM:SS)
const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

// Helper function to interpolate color from red (0) to green (120) HSL hue
const interpolateColor = (progressRatio: number): string => {
    // Ensure progressRatio is between 0 (start) and 1 (end)
    const p = Math.max(0, Math.min(1, progressRatio));
    // Hue goes from 0 (red) to 120 (green) as p goes 0 to 1
    const hue = p * 120;
    // Keep saturation and lightness constant for vibrant colors
    const saturation = 70; // Slightly reduced saturation for less harshness
    const lightness = 50;
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};

const LOCAL_STORAGE_SESSION_COUNT_KEY = 'timerSessionCount';

export function Timer() {
  const [initialMinutes, setInitialMinutes] = useState<number>(25); // Default to 25 minutes
  const [secondsRemaining, setSecondsRemaining] = useState<number>(initialMinutes * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0); // Represents percentage of time *elapsed* (0 to 100)
  const [sessionCount, setSessionCount] = useState<number>(0); // Track completed sessions
  const [showPauseDialog, setShowPauseDialog] = useState<boolean>(false); // Control pause confirmation dialog
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false); // Track mount state

  const totalSeconds = initialMinutes * 60;

  // Track mount state for client-side only operations
  useEffect(() => {
    setIsMounted(true);

    // Load session count from localStorage
    if (typeof window !== 'undefined') {
        const storedCount = localStorage.getItem(LOCAL_STORAGE_SESSION_COUNT_KEY);
        if (storedCount) {
            setSessionCount(parseInt(storedCount, 10));
        }
    }

    // Initialize Audio only on the client after mount
    try {
        // Sound Effect by <a href="https://pixabay.com/users/u_ss015dykrt-26759154/?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=146260">u_ss015dykrt</a> from <a href="https://pixabay.com/sound-effects//?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=146260">Pixabay</a>
        audioRef.current = new Audio('/sounds/victory.mp3');
        audioRef.current.preload = 'auto'; // Preload the audio
    } catch (error) {
         console.error("Failed to initialize Audio:", error);
         // Handle the error appropriately, e.g., disable sound playback features
    }

     // Cleanup function if component unmounts before sound loaded etc.
     return () => {
        if (timerRef.current) clearInterval(timerRef.current);
        // Optional: Stop audio if playing on unmount
        // audioRef.current?.pause();
     };
  }, []); // Empty dependency array ensures this runs only once on mount


   // Reset timer function using useCallback to memoize
   const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsActive(false);
    setSecondsRemaining(initialMinutes * 60);
    setProgress(0); // Reset progress to 0 (start)
  }, [initialMinutes]); // Dependency: initialMinutes


  // Timer logic
  useEffect(() => {
    // Don't run timer logic on the server or before mount
    if (!isMounted || typeof window === 'undefined') return;

    if (isActive && secondsRemaining > 0) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else if (secondsRemaining <= 0 && isActive) { // Check for <= 0 to be safe
       if (timerRef.current) clearInterval(timerRef.current);
       setIsActive(false);

       // Increment session count and save to localStorage
       setSessionCount((prevCount) => {
           const newCount = prevCount + 1;
           localStorage.setItem(LOCAL_STORAGE_SESSION_COUNT_KEY, newCount.toString());
           return newCount;
       });

       // Play victory sound safely only if audio is ready
       if (audioRef.current) {
           audioRef.current.play().catch(error => console.error("Audio play failed:", error));
       }
       toast({
        title: "Time's up!",
        description: "Great focus session completed!",
      });
      // Reset timer automatically after completion
       // Use setTimeout to allow toast and sound to finish briefly before resetting UI
       setTimeout(() => {
            resetTimer();
        }, 500); // Adjust delay as needed

    } else {
       // Clear interval if timer becomes inactive or seconds hit 0 (redundant check added for safety)
       if (timerRef.current) clearInterval(timerRef.current);
    }

    // Cleanup function to clear interval when component unmounts or dependencies change
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
    // Added resetTimer to dependencies as it's used inside the effect for auto-reset
  }, [isActive, secondsRemaining, toast, resetTimer, isMounted]);

  // Update progress bar value (percentage of time *elapsed*)
  useEffect(() => {
    if (totalSeconds > 0) {
      // Calculate elapsed time percentage
      const elapsedSeconds = totalSeconds - secondsRemaining;
      const currentProgress = Math.max(0, Math.min(100, (elapsedSeconds / totalSeconds) * 100));
      setProgress(currentProgress);
    } else {
        setProgress(0); // Default to 0 if totalSeconds is 0 or invalid
    }
  }, [secondsRemaining, totalSeconds]);


  const handleToggleTimerClick = () => {
    if (initialMinutes <= 0) return; // Don't start if duration is invalid

     // If timer is finished (secondsRemaining is 0) and not active, reset before starting
    if (secondsRemaining <= 0 && !isActive) {
       resetTimer(); // Reset first
       // Use a tiny delay to ensure state update before setting active, prevents race condition
       setTimeout(() => setIsActive(true), 10);
       return;
    }

    // If timer is active, show confirmation dialog to pause
    if (isActive) {
        setShowPauseDialog(true);
    } else {
        // Otherwise (timer is paused or stopped), just start it
        setIsActive(true);
    }
  };

  const confirmPause = () => {
      setIsActive(false); // Actually pause the timer
      setShowPauseDialog(false);
  };

  const cancelPause = () => {
      setShowPauseDialog(false); // Close dialog, timer remains active
  };

  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newMinutes = parseInt(event.target.value, 10);
    if (!isNaN(newMinutes) && newMinutes > 0) {
      setInitialMinutes(newMinutes);
       // Reset timer's remaining seconds and progress ONLY if timer is NOT active
       if (!isActive) {
          setSecondsRemaining(newMinutes * 60);
           setProgress(0); // Reset progress when duration changes and timer is paused/stopped
       }
    } else if (event.target.value === '') {
        // Handle empty input: maybe default to 1 or keep the previous valid value?
        // Setting to a default of 1 minute if cleared. Adjust as needed.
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
       toast({
           title: "Session count reset.",
       });
   };


  // Use the progress state (0-100) directly for the interpolation ratio
  const progressBarColor = interpolateColor(progress / 100);


  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="text-6xl font-mono font-semibold text-foreground tabular-nums">
        {/* Render placeholder or actual time based on mount state */}
        {isMounted ? formatTime(secondsRemaining) : formatTime(initialMinutes * 60)}
      </div>
      <div className="w-full max-w-md">
          {/* Pass the dynamic color via indicatorStyle */}
          {/* The Progress component's indicator already has transition-all */}
          <Progress
            value={progress} // This controls the width (time elapsed)
            className="h-4 w-full bg-secondary rounded-full overflow-hidden"
            // Apply the calculated color to the indicator's background
            // The progress value directly reflects elapsed time percentage
            indicatorStyle={{ backgroundColor: progressBarColor }}
           />
       </div>
      <div className="flex space-x-3 items-center"> {/* Use items-center for vertical alignment */}
        <Button onClick={handleToggleTimerClick} variant="default" size="lg" disabled={initialMinutes <= 0}>
           {/* Icon logic: Show Pause if active, otherwise show Play */}
           {isActive ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
           {/* Text logic: Show Pause if active. If inactive, show Start (even if time is 0, reset handles this) */}
           <span className="ml-2">{isActive ? 'Pause' : 'Start'}</span>
        </Button>
        <Button onClick={resetTimer} variant="outline" size="lg">
          <RotateCcw className="h-6 w-6" />
           <span className="ml-2">Reset</span>
        </Button>
         <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="h-12 w-12"> {/* Match height of other buttons */}
              <Settings className="h-6 w-6" />
               <span className="sr-only">Timer Settings</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-48 p-4"> {/* Adjusted width */}
            <div className="grid gap-4">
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
                  min="1" // Minimum 1 minute
                  value={initialMinutes}
                  onChange={handleTimeChange}
                  className="h-8" // Standard input height
                  disabled={isActive} // Disable changing time while timer is running
                />
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Session Counter Display and Reset */}
      <div className="flex items-center space-x-2 text-sm text-muted-foreground mt-4">
         <span>Completed Sessions: {sessionCount}</span>
         <Button onClick={resetSessionCount} variant="ghost" size="icon" className="h-6 w-6" aria-label="Reset session count">
             <RefreshCcw className="h-4 w-4" />
         </Button>
       </div>


      {/* Pause Confirmation Dialog */}
       <AlertDialog open={showPauseDialog} onOpenChange={setShowPauseDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
                 <AlertCircle className="h-5 w-5 text-destructive" /> Pause Session?
             </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to pause your focus session?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelPause}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPause} className={buttonVariants({ variant: 'destructive' })}>
                Yes, Pause
             </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
