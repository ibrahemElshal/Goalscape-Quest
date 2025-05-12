// src/components/wake-up-timer.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RotateCcw, Activity, PlayCircle } from 'lucide-react'; // Using Sunrise, Bed, Activity icons removed Sunrise, Bed
import { formatMilliseconds } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const LOCAL_STORAGE_WAKE_UP_TIMER_STATE = 'wakeUpTimerState';

interface WakeUpTimerState {
  // isAwake: boolean; // No longer needed, implicitly awake after firstWakeUpTime is set
  firstWakeUpTime: number | null;
  lastTickTime: number | null; // Time of the last state change or tick
  accumulatedStudiedMs: number;
  accumulatedWastedMs: number;
  lastKnownStudyState: boolean; // Track the study state during the last tick interval
}

interface WakeUpTimerProps {
    isStudyActive: boolean; // Prop indicating if Timer or Stopwatch is active
}

export function WakeUpTimer({ isStudyActive }: WakeUpTimerProps) {
  const [firstWakeUpTime, setFirstWakeUpTime] = useState<number | null>(null);
  const [lastTickTime, setLastTickTime] = useState<number | null>(null);
  const [accumulatedStudiedMs, setAccumulatedStudiedMs] = useState<number>(0);
  const [accumulatedWastedMs, setAccumulatedWastedMs] = useState<number>(0);
  const [lastKnownStudyState, setLastKnownStudyState] = useState<boolean>(false);

  const [displayStudiedMs, setDisplayStudiedMs] = useState<number>(0);
  const [displayWastedMs, setDisplayWastedMs] = useState<number>(0);

  const [isMounted, setIsMounted] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  // Load state from localStorage on mount
  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
      const storedState = localStorage.getItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE);
      if (storedState) {
        try {
          const parsedState: WakeUpTimerState = JSON.parse(storedState);
          setFirstWakeUpTime(parsedState.firstWakeUpTime);
          // Restore lastTickTime to continue accumulation correctly if page reloads mid-interval
          setLastTickTime(parsedState.lastTickTime);
          setAccumulatedStudiedMs(parsedState.accumulatedStudiedMs);
          setAccumulatedWastedMs(parsedState.accumulatedWastedMs);
          setLastKnownStudyState(parsedState.lastKnownStudyState);
          // Set initial display values based on loaded accumulated times
          setDisplayStudiedMs(parsedState.accumulatedStudiedMs);
          setDisplayWastedMs(parsedState.accumulatedWastedMs);
        } catch (error) {
          console.error("Error parsing WakeUpTimer state from localStorage:", error);
          localStorage.removeItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE);
        }
      }
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // Save state to localStorage whenever relevant state changes
   useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;

    const stateToStore: WakeUpTimerState = {
      firstWakeUpTime,
      lastTickTime, // Save the last known tick time
      accumulatedStudiedMs,
      accumulatedWastedMs,
      lastKnownStudyState, // Save the state active during the last interval
    };
    localStorage.setItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE, JSON.stringify(stateToStore));
  }, [isMounted, firstWakeUpTime, lastTickTime, accumulatedStudiedMs, accumulatedWastedMs, lastKnownStudyState]);


  // Core time tracking logic
  useEffect(() => {
    if (!isMounted || !firstWakeUpTime) {
        // If day hasn't started, clear any existing interval
         if (intervalRef.current) clearInterval(intervalRef.current);
        return; // Don't track time if the day hasn't started
    }

    // Initialize lastTickTime if it's null when starting the timer
    // Or if the study state changed since the last tick
    if (lastTickTime === null || lastKnownStudyState !== isStudyActive) {
        setLastTickTime(Date.now());
        setLastKnownStudyState(isStudyActive); // Initialize based on current study state
    }

    if (intervalRef.current) clearInterval(intervalRef.current); // Clear previous interval

    intervalRef.current = setInterval(() => {
        const now = Date.now();
        setLastTickTime(prevTickTime => {
            if (prevTickTime === null) return now; // Should not happen if initialized above, but safety check

            const elapsedMs = now - prevTickTime;
            if (elapsedMs <= 0) return now; // No time passed or clock issue

            // Use the isStudyActive prop passed from the parent to decide accumulation
            if (isStudyActive) {
                setAccumulatedStudiedMs(prev => prev + elapsedMs);
            } else {
                setAccumulatedWastedMs(prev => prev + elapsedMs);
            }
            // Update display values immediately for responsiveness
            setDisplayStudiedMs(prev => isStudyActive ? prev + elapsedMs : prev);
            setDisplayWastedMs(prev => !isStudyActive ? prev + elapsedMs : prev);

            // Update the known state for the *next* interval based on the *current* prop
            setLastKnownStudyState(isStudyActive);

            return now; // Update the last tick time for the next interval calculation
        });

    }, 1000); // Update every second

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  // We depend on isStudyActive now to determine how to track time
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted, firstWakeUpTime, isStudyActive]);


  const handleStartDay = useCallback(() => {
    if (!isMounted || firstWakeUpTime) return; // Don't start if already started
    const now = Date.now();
    setFirstWakeUpTime(now);
    setLastTickTime(now); // Initialize tick time
    setAccumulatedStudiedMs(0); // Ensure clean start
    setAccumulatedWastedMs(0);
    setDisplayStudiedMs(0);
    setDisplayWastedMs(0);
    setLastKnownStudyState(isStudyActive); // Set initial state based on current parent state
    toast({ title: "🌅 Day Started!", description: "Activity tracking initiated.", variant: "default" });
  }, [isMounted, firstWakeUpTime, toast, isStudyActive]);


  const handleReset = useCallback(() => {
    if (!isMounted) return;
    if (intervalRef.current) clearInterval(intervalRef.current);

    setFirstWakeUpTime(null);
    setLastTickTime(null);
    setAccumulatedStudiedMs(0);
    setAccumulatedWastedMs(0);
    setDisplayStudiedMs(0);
    setDisplayWastedMs(0);
    setLastKnownStudyState(false);

    localStorage.removeItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE);
    toast({ title: "🔄 Activity Tracker Reset", description: "All daily activity data cleared." });
  }, [isMounted, toast]);

  const totalTrackedTimeForBar = displayStudiedMs + displayWastedMs;
  const studiedPercentage = totalTrackedTimeForBar > 0 ? Math.max(0, Math.min(100, (displayStudiedMs / totalTrackedTimeForBar) * 100)) : 0;
  // Ensure percentages add up to 100 or slightly less due to float precision
  const finalStudiedPercentage = studiedPercentage;
  const finalWastedPercentage = Math.max(0, 100 - finalStudiedPercentage); // Assign remaining to wasted, ensure non-negative

  if (!isMounted) {
    return (
      <Card className="shadow-xl border-l-4 border-blue-500 transition-all duration-300 bg-card hover:shadow-2xl rounded-xl card-interactive-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl">
            <Activity className="h-7 w-7 text-blue-500 animate-pulse-glow" /> Daily Activity Tracker
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-2 space-y-4 text-center">
          <p className="text-muted-foreground italic">Loading tracker...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-xl border-l-4 border-blue-500 transition-all duration-300 bg-card hover:shadow-2xl rounded-xl card-interactive-hover">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl">
          <Activity className="h-7 w-7 text-blue-500 animate-pulse-glow" /> Daily Activity Tracker
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-2 space-y-6">
        {firstWakeUpTime === null ? (
             <div className="flex flex-col items-center space-y-4">
                 <Button
                     onClick={handleStartDay}
                     size="lg"
                     className="rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-48 py-3 bg-gradient-to-br from-blue-500 to-blue-600 text-white"
                 >
                    <PlayCircle className="h-6 w-6 mr-2" />
                    <span className="font-bold text-base">Start Tracking Day</span>
                 </Button>
                 <p className="text-center text-sm text-muted-foreground italic">
                    Begin tracking your studied vs. wasted time.
                 </p>
            </div>
        ) : (
          <>
            {/* Progress Bar */}
            <div>
              <div className="w-full h-6 flex rounded-full overflow-hidden bg-muted border-2 border-border shadow-inner my-2">
                <div
                  className={cn(
                    "bg-success h-full transition-all duration-500 ease-out flex items-center justify-center text-xs font-bold text-success-foreground",
                     isStudyActive && "animate-pulse" // Pulse green when studying
                  )}
                  style={{ width: `${finalStudiedPercentage}%` }}
                  title={`Studied: ${formatMilliseconds(displayStudiedMs, true)}`}
                >
                  {finalStudiedPercentage > 10 && <span className="truncate px-1">{formatMilliseconds(displayStudiedMs, true)}</span>}
                </div>
                <div
                  className={cn(
                    "bg-destructive/70 h-full transition-all duration-500 ease-out flex items-center justify-center text-xs font-bold text-destructive-foreground",
                    !isStudyActive && firstWakeUpTime !== null && "animate-pulse" // Pulse red when not studying AND day has started
                  )}
                  style={{ width: `${finalWastedPercentage}%` }}
                  title={`Wasted: ${formatMilliseconds(displayWastedMs, true)}`}
                >
                   {finalWastedPercentage > 10 && <span className="truncate px-1">{formatMilliseconds(displayWastedMs, true)}</span>}
                </div>
              </div>
               <div className="flex justify-between text-xs text-muted-foreground mt-1 px-1">
                 <span className="font-semibold text-success">
                    Studied: {formatMilliseconds(displayStudiedMs, true)}
                </span>
                <span className="font-semibold text-destructive/90">
                    Wasted: {formatMilliseconds(displayWastedMs, true)}
                 </span>
               </div>
            </div>

            {/* Reset Button */}
            <div className="flex justify-center">
              <Button
                onClick={handleReset}
                variant="outline"
                size="icon"
                className="rounded-full shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-200 h-12 w-12 border-2 hover:border-primary/70"
                aria-label="Reset activity tracker"
              >
                <RotateCcw className="h-6 w-6 group-hover:animate-spin-slow" />
              </Button>
            </div>
         </>
        )}
      </CardContent>
       <style jsx>{`
           .animate-pulse-glow { animation: pulse-glow-activity 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
           @keyframes pulse-glow-activity {
             0%, 100% { opacity: 1; transform: scale(1); filter: drop-shadow(0 0 2px hsl(var(--primary)/0.5)); }
             50% { opacity: 0.8; transform: scale(1.03); filter: drop-shadow(0 0 4px hsl(var(--primary)/0.7)); }
           }
           .dark .animate-pulse-glow {
            @keyframes pulse-glow-activity {
              0%, 100% { opacity: 1; transform: scale(1); filter: drop-shadow(0 0 2px hsl(var(--primary)/0.7)); }
              50% { opacity: 0.8; transform: scale(1.03); filter: drop-shadow(0 0 4px hsl(var(--primary)/0.9)); }
            }
           }
           /* Standard pulse animation for study/waste indication */
           .animate-pulse {
               animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
           }
           @keyframes pulse {
               0%, 100% {
                   opacity: 1;
               }
               50% {
                   opacity: .7;
               }
           }
       `}</style>
    </Card>
  );
}
