// src/components/wake-up-timer.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RotateCcw, Activity, PlayCircle } from 'lucide-react';
import { formatMilliseconds } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const LOCAL_STORAGE_WAKE_UP_TIMER_STATE = 'wakeUpTimerState';

interface WakeUpTimerState {
  firstWakeUpTime: number | null;
  lastTickTime: number | null;
  accumulatedStudiedMs: number;
  accumulatedWastedMs: number;
}

interface WakeUpTimerProps {
    isStudyActive: boolean;
    onStateChange: (state: WakeUpTimerState) => void;
}

export function WakeUpTimer({ isStudyActive, onStateChange }: WakeUpTimerProps) {
  const [firstWakeUpTime, setFirstWakeUpTime] = useState<number | null>(null);
  const [lastTickTime, setLastTickTime] = useState<number | null>(null);
  const [accumulatedStudiedMs, setAccumulatedStudiedMs] = useState<number>(0);
  const [accumulatedWastedMs, setAccumulatedWastedMs] = useState<number>(0);

  const [displayStudiedMs, setDisplayStudiedMs] = useState<number>(0);
  const [displayWastedMs, setDisplayWastedMs] = useState<number>(0);

  const [isMounted, setIsMounted] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
      const storedState = localStorage.getItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE);
      if (storedState) {
        try {
          const parsedState: WakeUpTimerState = JSON.parse(storedState);
          const now = Date.now();
          let loadedAccumulatedStudied = parsedState.accumulatedStudiedMs || 0;
          let loadedAccumulatedWasted = parsedState.accumulatedWastedMs || 0;
          let loadedLastTick = parsedState.lastTickTime;

          if (parsedState.firstWakeUpTime && parsedState.lastTickTime) {
              const elapsedSinceLastTick = now - parsedState.lastTickTime;
              if (elapsedSinceLastTick > 0) {
                  if (isStudyActive) {
                      loadedAccumulatedStudied += elapsedSinceLastTick;
                  } else {
                      loadedAccumulatedWasted += elapsedSinceLastTick;
                  }
                  loadedLastTick = now;
              }
          }
          setFirstWakeUpTime(parsedState.firstWakeUpTime);
          setLastTickTime(loadedLastTick);
          setAccumulatedStudiedMs(loadedAccumulatedStudied);
          setAccumulatedWastedMs(loadedAccumulatedWasted);
          setDisplayStudiedMs(loadedAccumulatedStudied);
          setDisplayWastedMs(loadedAccumulatedWasted);
          onStateChange({
              firstWakeUpTime: parsedState.firstWakeUpTime,
              lastTickTime: loadedLastTick,
              accumulatedStudiedMs: loadedAccumulatedStudied,
              accumulatedWastedMs: loadedAccumulatedWasted,
          });
        } catch (error) {
          console.error("Error parsing WakeUpTimer state from localStorage:", error);
          localStorage.removeItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE);
        }
      }
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isMounted || !firstWakeUpTime) return;

    const stateToStore: WakeUpTimerState = {
      firstWakeUpTime,
      lastTickTime,
      accumulatedStudiedMs,
      accumulatedWastedMs,
    };
    localStorage.setItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE, JSON.stringify(stateToStore));
    onStateChange(stateToStore);
  }, [isMounted, firstWakeUpTime, lastTickTime, accumulatedStudiedMs, accumulatedWastedMs, onStateChange]);

  useEffect(() => {
    if (!isMounted || !firstWakeUpTime) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    if (intervalRef.current) clearInterval(intervalRef.current);

    let previousTick = lastTickTime ?? Date.now();
    intervalRef.current = setInterval(() => {
      const now = Date.now();
      const elapsedMs = now - previousTick;

      if (elapsedMs <= 0) {
        previousTick = now;
        return;
      }

      if (isStudyActive) {
        setAccumulatedStudiedMs(prev => prev + elapsedMs);
      } else {
        setAccumulatedWastedMs(prev => prev + elapsedMs);
      }
      previousTick = now;
      setLastTickTime(now);
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isMounted, firstWakeUpTime, isStudyActive, lastTickTime]);

  useEffect(() => {
    setDisplayStudiedMs(accumulatedStudiedMs);
    setDisplayWastedMs(accumulatedWastedMs);
  }, [accumulatedStudiedMs, accumulatedWastedMs]);

  const handleStartDay = useCallback(() => {
    if (!isMounted || firstWakeUpTime) return;
    const now = Date.now();
    setFirstWakeUpTime(now);
    setLastTickTime(now);
    setAccumulatedStudiedMs(0);
    setAccumulatedWastedMs(0);
    setDisplayStudiedMs(0);
    setDisplayWastedMs(0);
    toast({ title: "🌅 Day Started!", description: "Activity tracking initiated.", variant: "default" });
  }, [isMounted, firstWakeUpTime, toast]);

  const handleReset = useCallback(() => {
    if (!isMounted) return;
    if (intervalRef.current) clearInterval(intervalRef.current);

    setFirstWakeUpTime(null);
    setLastTickTime(null);
    setAccumulatedStudiedMs(0);
    setAccumulatedWastedMs(0);
    setDisplayStudiedMs(0);
    setDisplayWastedMs(0);

    if (typeof window !== 'undefined') {
        localStorage.removeItem(LOCAL_STORAGE_WAKE_UP_TIMER_STATE);
    }
    onStateChange({ firstWakeUpTime: null, lastTickTime: null, accumulatedStudiedMs: 0, accumulatedWastedMs: 0 });
    toast({ title: "🔄 Activity Tracker Reset", description: "All daily activity data cleared." });
  }, [isMounted, toast, onStateChange]);

  const totalTrackedTimeForBar = displayStudiedMs + displayWastedMs;
  const studiedPercentage = totalTrackedTimeForBar > 0 ? Math.max(0, Math.min(100, (displayStudiedMs / totalTrackedTimeForBar) * 100)) : 0;
  const wastedPercentage = totalTrackedTimeForBar > 0 ? Math.max(0, 100 - studiedPercentage) : 0;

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
             <div className="flex flex-col items-center space-y-4 py-6">
                 <Button
                     onClick={handleStartDay}
                     size="lg"
                     className="rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-48 py-3 bg-gradient-to-br from-blue-500 to-blue-600 text-white"
                 >
                    <PlayCircle className="h-6 w-6 mr-2" />
                    <span className="font-bold text-base">Start Tracking Day</span>
                 </Button>
                 <p className="text-center text-sm text-muted-foreground italic pt-2">
                    Begin tracking your studied vs. idle time.
                 </p>
            </div>
        ) : (
          <>
            <div>
              <div className="w-full h-6 flex rounded-full overflow-hidden bg-muted border-2 border-border shadow-inner my-2">
                <div
                  className={cn(
                    "bg-success h-full transition-all duration-500 ease-out flex items-center justify-center text-xs font-bold text-success-foreground",
                     isStudyActive && "animate-pulse"
                  )}
                  style={{ width: `${studiedPercentage}%` }}
                  title={`Studied: ${formatMilliseconds(displayStudiedMs, true)}`}
                >
                  {studiedPercentage > 15 && <span className="truncate px-1">{formatMilliseconds(displayStudiedMs, true)}</span>}
                </div>
                <div
                  className={cn(
                    "bg-destructive/70 h-full transition-all duration-500 ease-out flex items-center justify-center text-xs font-bold text-destructive-foreground",
                    !isStudyActive && firstWakeUpTime !== null && "animate-pulse"
                  )}
                  style={{ width: `${wastedPercentage}%` }}
                  title={`Idle: ${formatMilliseconds(displayWastedMs, true)}`}
                >
                   {wastedPercentage > 15 && <span className="truncate px-1">{formatMilliseconds(displayWastedMs, true)}</span>}
                </div>
              </div>
               <div className="flex justify-between text-xs text-muted-foreground mt-1 px-1">
                 <span className="font-semibold text-success">
                    Studied: {formatMilliseconds(displayStudiedMs, true)}
                </span>
                <span className="font-semibold text-destructive/90">
                    Idle: {formatMilliseconds(displayWastedMs, true)}
                 </span>
               </div>
            </div>

            <div className="flex justify-center pt-2">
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
