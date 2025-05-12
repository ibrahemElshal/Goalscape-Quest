// src/components/wake-up-timer.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sunrise, Bed, RotateCcw, Activity } from 'lucide-react';
import { formatMilliseconds } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const LOCAL_STORAGE_WAKE_UP_TIMER_STATE = 'wakeUpTimerState';

interface WakeUpTimerState {
  isAwake: boolean;
  firstWakeUpTime: number | null;
  currentIntervalStartTime: number | null;
  accumulatedStudiedMs: number;
  accumulatedWastedMs: number;
}

export function WakeUpTimer() {
  const [isAwake, setIsAwake] = useState<boolean>(false);
  const [firstWakeUpTime, setFirstWakeUpTime] = useState<number | null>(null);
  const [currentIntervalStartTime, setCurrentIntervalStartTime] = useState<number | null>(null);
  const [accumulatedStudiedMs, setAccumulatedStudiedMs] = useState<number>(0);
  const [accumulatedWastedMs, setAccumulatedWastedMs] = useState<number>(0);

  const [displayStudiedMs, setDisplayStudiedMs] = useState<number>(0);
  const [displayWastedMs, setDisplayWastedMs] = useState<number>(0);

  const [isMounted, setIsMounted] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
      const storedState = localStorage.getItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE);
      if (storedState) {
        try {
          const parsedState: WakeUpTimerState = JSON.parse(storedState);
          setIsAwake(parsedState.isAwake);
          setFirstWakeUpTime(parsedState.firstWakeUpTime);
          setCurrentIntervalStartTime(parsedState.currentIntervalStartTime);
          setAccumulatedStudiedMs(parsedState.accumulatedStudiedMs);
          setAccumulatedWastedMs(parsedState.accumulatedWastedMs);
        } catch (error) {
          console.error("Error parsing WakeUpTimer state from localStorage:", error);
          localStorage.removeItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE);
        }
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const stateToStore: WakeUpTimerState = {
      isAwake,
      firstWakeUpTime,
      currentIntervalStartTime,
      accumulatedStudiedMs,
      accumulatedWastedMs,
    };
    localStorage.setItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE, JSON.stringify(stateToStore));

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      const now = Date.now();
      let currentDuration = 0;
      if (currentIntervalStartTime) {
        currentDuration = now - currentIntervalStartTime;
      }

      if (isAwake) {
        setDisplayStudiedMs(accumulatedStudiedMs + currentDuration);
        setDisplayWastedMs(accumulatedWastedMs);
      } else {
        setDisplayStudiedMs(accumulatedStudiedMs);
        if (firstWakeUpTime) { // Only count wasted time if user has woken up at least once
          setDisplayWastedMs(accumulatedWastedMs + currentDuration);
        } else {
          setDisplayWastedMs(0);
        }
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isMounted, isAwake, firstWakeUpTime, currentIntervalStartTime, accumulatedStudiedMs, accumulatedWastedMs]);


  const handleToggleWakeUp = useCallback(() => {
    if (!isMounted) return;
    const now = Date.now();
    let newAccumulatedStudiedMs = accumulatedStudiedMs;
    let newAccumulatedWastedMs = accumulatedWastedMs;

    if (currentIntervalStartTime) {
      const durationInCurrentState = now - currentIntervalStartTime;
      if (isAwake) { // Going to sleep
        newAccumulatedStudiedMs += durationInCurrentState;
      } else { // Waking up
        if (firstWakeUpTime) { // Only count wasted time if they've woken up before
          newAccumulatedWastedMs += durationInCurrentState;
        }
      }
    }
    
    const newIsAwake = !isAwake;
    setAccumulatedStudiedMs(newAccumulatedStudiedMs);
    setAccumulatedWastedMs(newAccumulatedWastedMs);
    setIsAwake(newIsAwake);
    setCurrentIntervalStartTime(now);

    if (newIsAwake && !firstWakeUpTime) {
      setFirstWakeUpTime(now);
      toast({ title: "🌅 Good Morning!", description: "Your day has begun. Time tracking started.", variant: "default" });
    } else if (newIsAwake) {
      toast({ title: "☀️ Back to Action!", description: "Productivity mode re-engaged.", variant: "default" });
    } else {
      toast({ title: "😴 Time to Rest", description: "Sleep mode activated. Wasted time tracking active.", variant: "destructive" });
    }

  }, [isMounted, isAwake, firstWakeUpTime, currentIntervalStartTime, accumulatedStudiedMs, accumulatedWastedMs, toast]);

  const handleReset = useCallback(() => {
    if (!isMounted) return;
    if (timerRef.current) clearInterval(timerRef.current);
    
    setIsAwake(false);
    setFirstWakeUpTime(null);
    setCurrentIntervalStartTime(null);
    setAccumulatedStudiedMs(0);
    setAccumulatedWastedMs(0);
    setDisplayStudiedMs(0);
    setDisplayWastedMs(0);

    localStorage.removeItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE);
    toast({ title: "🔄 Activity Tracker Reset", description: "All daily activity data cleared." });
  }, [isMounted, toast]);

  const totalTrackedTimeForBar = displayStudiedMs + displayWastedMs;
  const studiedPercentage = totalTrackedTimeForBar > 0 ? (displayStudiedMs / totalTrackedTimeForBar) * 100 : 0;
  const wastedPercentage = totalTrackedTimeForBar > 0 ? (displayWastedMs / totalTrackedTimeForBar) * 100 : 0;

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
        <div className="flex space-x-3 items-center justify-center">
          <Button
            onClick={handleToggleWakeUp}
            variant={isAwake ? 'destructive' : 'default'}
            size="lg"
            className={cn(
                "rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-40 py-3",
                !isAwake && "bg-gradient-to-br from-green-500 to-green-600 text-white",
                isAwake && "bg-gradient-to-br from-orange-500 to-orange-600 text-white"
            )}
          >
            {isAwake ? <Bed className="h-6 w-6 mr-2" /> : <Sunrise className="h-6 w-6 mr-2 animate-pulse-glow" />}
            <span className="font-bold text-base">{isAwake ? 'Go to Sleep' : 'Wake Up'}</span>
          </Button>
          <Button
            onClick={handleReset}
            variant="outline"
            size="icon"
            className="rounded-full shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-200 h-12 w-12 border-2 hover:border-primary/70"
            aria-label="Reset activity tracker"
            disabled={!firstWakeUpTime && accumulatedStudiedMs === 0 && accumulatedWastedMs === 0}
          >
            <RotateCcw className="h-6 w-6 group-hover:animate-spin-slow" />
          </Button>
        </div>

        <div>
          <div className="w-full h-6 flex rounded-full overflow-hidden bg-muted border-2 border-border shadow-inner my-2">
            <div
              className="bg-success h-full transition-all duration-500 ease-out flex items-center justify-center text-xs font-bold text-success-foreground"
              style={{ width: `${studiedPercentage}%` }}
              title={`Studied: ${formatMilliseconds(displayStudiedMs, true)}`}
            >
              {studiedPercentage > 10 && <span className="truncate px-1">{formatMilliseconds(displayStudiedMs, true)}</span>}
            </div>
            <div
              className="bg-destructive/70 h-full transition-all duration-500 ease-out flex items-center justify-center text-xs font-bold text-destructive-foreground"
              style={{ width: `${wastedPercentage}%` }}
              title={`Wasted: ${formatMilliseconds(displayWastedMs, true)}`}
            >
               {wastedPercentage > 10 && <span className="truncate px-1">{formatMilliseconds(displayWastedMs, true)}</span>}
            </div>
          </div>
           <div className="flex justify-between text-xs text-muted-foreground mt-1 px-1">
             <span className="font-semibold text-success">
                Studied: {studiedPercentage > 0 ? formatMilliseconds(displayStudiedMs, true) : '0s'}
            </span>
            <span className="font-semibold text-destructive/90">
                Wasted: {wastedPercentage > 0 ? formatMilliseconds(displayWastedMs, true) : '0s'}
             </span>
           </div>
        </div>
        {!firstWakeUpTime && (
            <p className="text-center text-sm text-muted-foreground italic">
                Press "Wake Up" to start your day!
            </p>
        )}
      </CardContent>
    </Card>
  );
}
