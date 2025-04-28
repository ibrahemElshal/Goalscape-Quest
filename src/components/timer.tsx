'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Play, Pause, RotateCcw, Settings } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

// Helper function to format time (MM:SS)
const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

// Helper function to interpolate color from red to green
const interpolateColor = (progress: number): string => {
    // Ensure progress is between 0 and 1
    const p = Math.max(0, Math.min(1, progress));
    // Red (hsl(0, 100%, 50%)) to Green (hsl(120, 100%, 50%))
    const hue = p * 120;
    // Keep saturation and lightness constant for vibrant colors
    const saturation = 100;
    const lightness = 50;
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
};


export function Timer() {
  const [initialMinutes, setInitialMinutes] = useState<number>(25); // Default to 25 minutes
  const [secondsRemaining, setSecondsRemaining] = useState<number>(initialMinutes * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(100);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();

  const totalSeconds = initialMinutes * 60;

  // Load audio file - placed in public folder
  useEffect(() => {
    audioRef.current = new Audio('/sounds/victory.mp3'); // Ensure you have this audio file
     // Preload the audio
    audioRef.current.preload = 'auto';
  }, []);

  // Timer logic
  useEffect(() => {
    if (isActive && secondsRemaining > 0) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else if (secondsRemaining === 0 && isActive) {
       if (timerRef.current) clearInterval(timerRef.current);
      setIsActive(false);
       // Play victory sound
       audioRef.current?.play().catch(error => console.error("Audio play failed:", error));
      toast({
        title: "Time's up!",
        description: "Great focus session completed!",
      });
      // Optionally reset the timer automatically or prompt user
      // setSecondsRemaining(initialMinutes * 60); // Reset automatically example
    } else {
       if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, secondsRemaining, initialMinutes, toast]);

  // Update progress bar
  useEffect(() => {
    if (totalSeconds > 0) {
      const currentProgress = Math.max(0, (secondsRemaining / totalSeconds) * 100);
      setProgress(currentProgress);
    } else {
        setProgress(100); // Default to 100 if totalSeconds is 0
    }
  }, [secondsRemaining, totalSeconds]);


  const toggleTimer = () => {
    if (secondsRemaining <= 0) return; // Don't start if timer is already finished
    setIsActive(!isActive);
  };

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsActive(false);
    setSecondsRemaining(initialMinutes * 60);
     setProgress(100);
  }, [initialMinutes]);


  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newMinutes = parseInt(event.target.value, 10);
    if (!isNaN(newMinutes) && newMinutes > 0) {
      setInitialMinutes(newMinutes);
       // Reset timer if it's not active when duration changes
       if (!isActive) {
          setSecondsRemaining(newMinutes * 60);
           setProgress(100);
       }
    } else if (event.target.value === '') {
        // Allow clearing the input, maybe default to 1 or keep previous value?
        // Setting to a default of 1 minute if cleared.
        setInitialMinutes(1);
        if (!isActive) {
           setSecondsRemaining(60);
            setProgress(100);
        }
    }
  };

 // Dynamic color for the progress bar indicator
  const progressBarColor = interpolateColor(1 - (secondsRemaining / totalSeconds)); // Progress from 0 to 1


  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="text-6xl font-mono font-semibold text-foreground">
        {formatTime(secondsRemaining)}
      </div>
      <div className="w-full max-w-md">
          <Progress
            value={progress}
            className="h-4 w-full bg-secondary rounded-full overflow-hidden" // Ensure overflow hidden for inner bar style
           >
             {/* Apply dynamic style directly to the Indicator if possible, or wrap */}
            <div
                className="h-full bg-primary transition-all duration-1000 ease-linear" // Use transition for smooth color change
                style={{
                width: `${progress}%`,
                backgroundColor: progressBarColor, // Apply dynamic color
                }}
            />
          </Progress>
       </div>
      <div className="flex space-x-3">
        <Button onClick={toggleTimer} variant="default" size="lg" disabled={totalSeconds <= 0}>
          {isActive ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
          <span className="ml-2">{isActive ? 'Pause' : 'Start'}</span>
        </Button>
        <Button onClick={resetTimer} variant="outline" size="lg">
          <RotateCcw className="h-6 w-6" />
           <span className="ml-2">Reset</span>
        </Button>
         <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="h-12 w-12"> {/* Adjusted size */}
              <Settings className="h-6 w-6" />
               <span className="sr-only">Timer Settings</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-48 p-4">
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
                  min="1"
                  value={initialMinutes}
                  onChange={handleTimeChange}
                  className="h-8"
                  disabled={isActive} // Disable changing time while timer is running
                />
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
       {/* Hidden audio element */}
       {/* <audio ref={audioRef} src="/sounds/victory.mp3" preload="auto"></audio> */}
    </div>
  );
}

// Ensure the Progress component internally uses the value and potentially allows styling the indicator directly.
// If not, the wrapper div approach is necessary as shown above.
// Need to adjust the Progress component UI or usage if it doesn't support direct indicator styling.

// The style for the Progress component's indicator might need adjustment
// based on how `shadcn/ui` Progress is implemented. The above code assumes
// we can style an inner element representing the progress fill. If the
// component uses `ProgressPrimitive.Indicator`'s `style` prop, that would be cleaner:
// <ProgressPrimitive.Indicator style={{ transform: `translateX(...)`, backgroundColor: progressBarColor }} />
// However, the default shadcn/ui Progress doesn't expose this directly in the typical usage.
// The wrapper div approach simulates styling the indicator.
