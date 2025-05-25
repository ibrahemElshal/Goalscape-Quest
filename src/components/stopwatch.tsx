
// src/components/stopwatch.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Play, Pause, RotateCcw, Flag, ListChecks, Award } from 'lucide-react'; 
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { formatMilliseconds } from '@/lib/utils';

interface Lap {
    lapNumber: number;
    lapTime: number;
    totalTime: number;
}

const LOCAL_STORAGE_STOPWATCH_LAPS = 'stopwatchLaps';
const LOCAL_STORAGE_STOPWATCH_TIME = 'stopwatchTime';
const LOCAL_STORAGE_STOPWATCH_ACTIVE = 'stopwatchActive';
const LOCAL_STORAGE_STOPWATCH_START_TIME = 'stopwatchStartTime'; // Refers to Date.now() when timer was last started/resumed relative to displayed time
const LOCAL_STORAGE_STOPWATCH_PAUSED_TIME = 'stopwatchPausedTime';
const LOCAL_STORAGE_STOPWATCH_LONGEST_RUN = 'stopwatchLongestRun'; 

interface StopwatchProps {
    onStop?: (sessionData: { durationMs: number; actualSessionStartTimeMs: number }) => void;
    onStateChange?: (isActive: boolean) => void;
}

export function Stopwatch({ onStop, onStateChange }: StopwatchProps) {
    const [time, setTime] = useState<number>(0); // Accumulated time in ms
    const [isActive, setIsActive] = useState<boolean>(false);
    const [laps, setLaps] = useState<Lap[]>([]);
    const [longestRunMs, setLongestRunMs] = useState<number>(0); 
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number>(0); // Stores Date.now() - time when timer starts/resumes, to calculate current display time
    const lastLapTimeRef = useRef<number>(0); // Stores the 'time' value at the last lap
    const [isMounted, setIsMounted] = useState(false);
    const { toast } = useToast();
    
    // This ref will store Date.now() when the current continuous run segment starts
    // It's used to calculate the *actual* wall-clock start time of a session for onStop
    const currentRunStartTimestampRef = useRef<number>(0); 

    useEffect(() => {
        setIsMounted(true);
        if (typeof window === 'undefined') return;

        const storedTime = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_TIME);
        const storedActive = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_ACTIVE);
        const storedLaps = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_LAPS);
        const storedStartTimeVal = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_START_TIME); // This is the persisted startTimeRef value
        const storedPausedTime = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_PAUSED_TIME);
        const storedLongestRun = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_LONGEST_RUN);

        let initialTime = 0;
        if (storedTime) {
            const parsedTime = parseInt(storedTime, 10);
            if (!isNaN(parsedTime)) initialTime = parsedTime;
        }

        let shouldBeActive = storedActive === 'true';

        if (shouldBeActive && storedPausedTime) { // Was active but page closed, treat as paused
            shouldBeActive = false;
            startTimeRef.current = Date.now() - initialTime; // Keep the accumulated time
            // currentRunStartTimestampRef would have been set when it was last started/resumed,
            // but we don't have its persisted value. For simplicity on load, if it was active,
            // we'll assume the current run effectively started (Date.now() - initialTime) if we don't persist it.
            // However, the MOST accurate way would be to persist currentRunStartTimestampRef.
            // For now, let's assume onStop is mainly for fully completed runs.
        } else if (shouldBeActive && storedStartTimeVal) { // Was active and running
            const startTimestamp = parseInt(storedStartTimeVal, 10);
            if (!isNaN(startTimestamp)) {
                initialTime = Date.now() - startTimestamp; // Catch up time
                startTimeRef.current = startTimestamp;
                // Again, currentRunStartTimestampRef would ideally be persisted.
                // If we don't persist it, we might approximate it or handle onStop carefully.
                // For now, we set it when handleStart is called.
            } else {
                shouldBeActive = false; // Invalid start time
            }
        } else { // Was not active or no start time
            startTimeRef.current = Date.now() - initialTime;
        }

        setTime(initialTime);
        setIsActive(shouldBeActive);

        if (storedLaps) {
            try {
                const parsedLaps = JSON.parse(storedLaps);
                if (Array.isArray(parsedLaps)) {
                    setLaps(parsedLaps);
                    lastLapTimeRef.current = parsedLaps.reduce((max, lap) => Math.max(max, lap.totalTime), 0);
                }
            } catch (e) { console.error("Error parsing laps from localStorage", e); }
        }

        if (storedLongestRun) {
            const parsedLongestRun = parseInt(storedLongestRun, 10);
            if (!isNaN(parsedLongestRun)) setLongestRunMs(parsedLongestRun);
        }
        
        onStateChange?.(shouldBeActive);

        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); 

    useEffect(() => {
        if (isMounted && isActive) {
            if (startTimeRef.current === 0 || (Date.now() - startTimeRef.current < time - 50 )) {
               startTimeRef.current = Date.now() - time;
            }
            // If starting a new run segment, record its wall-clock start time
            if(currentRunStartTimestampRef.current === 0 || !isActive) { // If it's a fresh start or resume after being non-active
                 // This needs to be Date.now() if time is 0, or Date.now() - time_since_last_pause if resuming.
                 // The most straightforward for currentRunStartTimestampRef is on handleStart.
            }
            timerRef.current = setInterval(() => setTime(Date.now() - startTimeRef.current), 50);
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_PAUSED_TIME);
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
            if (isMounted && !isActive && time > 0) { // Paused
                localStorage.setItem(LOCAL_STORAGE_STOPWATCH_PAUSED_TIME, Date.now().toString());
            }
        }
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [isActive, isMounted, time]);

    useEffect(() => {
        if (isMounted && typeof window !== 'undefined') {
            localStorage.setItem(LOCAL_STORAGE_STOPWATCH_TIME, time.toString());
            localStorage.setItem(LOCAL_STORAGE_STOPWATCH_ACTIVE, isActive.toString());
            localStorage.setItem(LOCAL_STORAGE_STOPWATCH_LAPS, JSON.stringify(laps));
            localStorage.setItem(LOCAL_STORAGE_STOPWATCH_LONGEST_RUN, longestRunMs.toString());
            if (isActive) localStorage.setItem(LOCAL_STORAGE_STOPWATCH_START_TIME, startTimeRef.current.toString());
            else localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_START_TIME);
        }
    }, [time, isActive, laps, longestRunMs, isMounted]);

    const handleStart = useCallback(() => {
         if (!isActive) {
            startTimeRef.current = Date.now() - time; // Preserve accumulated time if resuming
            // If time is 0, this is a brand new run. Otherwise, it's a resume.
            // currentRunStartTimestampRef should reflect the beginning of the *current continuous timing period*
            // For simplicity with current onStop, we rely on Date.now() - finalTime in handleReset.
            // If we needed to send start/end for *each pause/resume cycle*, this would need more detailed tracking.
             if (time === 0) { // This is a completely new run
                currentRunStartTimestampRef.current = Date.now();
            } else {
                // If resuming, the "actual start" for distribution purposes is more complex.
                // The current onStop in page.tsx expects the overall start.
                // So, we might not need to update currentRunStartTimestampRef here if onStop is only for full resets.
                // Let's assume currentRunStartTimestampRef is set when a totally new run (time=0) starts.
            }

            setIsActive(true);
            onStateChange?.(true);
            toast({ title: "⏱️ Stopwatch Started", description: "Time is racing!", variant: "default" });
         }
    }, [isActive, time, toast, onStateChange]);

    const handlePause = useCallback(() => {
         if (isActive) {
            setIsActive(false);
            onStateChange?.(false);
            if (timerRef.current) clearInterval(timerRef.current);
            // The run continues, but paused. currentRunStartTimestampRef remains from when this segment started.
            toast({ title: "⏸️ Stopwatch Paused", description: `Current time: ${formatMilliseconds(time)}`, variant: "destructive" });
         }
    }, [isActive, time, toast, onStateChange]);

    const handleReset = useCallback(() => {
        const finalTime = time; // This is the total duration in ms for the run just ended
        const wasActive = isActive;
        
        setIsActive(false);
        if (wasActive) onStateChange?.(false);
        
        setTime(0);
        setLaps([]);
        lastLapTimeRef.current = 0;
        
        const actualSessionStartTime = currentRunStartTimestampRef.current; // Start of this specific run
        currentRunStartTimestampRef.current = 0; // Reset for next run
        startTimeRef.current = 0; // For display calculation
        
        if (timerRef.current) clearInterval(timerRef.current);

        if (typeof window !== 'undefined') {
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_TIME);
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_ACTIVE);
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_LAPS);
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_START_TIME);
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_PAUSED_TIME);
        }

        toast({ title: "🔄 Stopwatch Reset", description: "Ready for a new time trial!" });
        
        if (finalTime > 0) {
            // actualSessionStartTime is Date.now() at the point this specific run started.
            // If stopwatch was paused and resumed, currentRunStartTimestampRef should ideally be from the very first start.
            // For now, let's calculate it as Date.now() - finalTime for the hourly bar, assuming a continuous block was reset.
            const effectiveStartTimeForDistribution = Date.now() - finalTime;

            onStop?.({ durationMs: finalTime, actualSessionStartTimeMs: effectiveStartTimeForDistribution });
            if (finalTime > longestRunMs) {
                setLongestRunMs(finalTime);
                toast({ title: "🎉 New Longest Run!", description: `Achieved: ${formatMilliseconds(finalTime)}`, variant: "default" });
            }
        }
    }, [toast, onStop, time, isActive, onStateChange, longestRunMs]);

     const handleLap = useCallback(() => {
        if (!isActive || time === 0) return;
        const currentTotalTime = time;
        const lapTime = currentTotalTime - lastLapTimeRef.current;
        const newLap: Lap = { lapNumber: laps.length + 1, lapTime: lapTime, totalTime: currentTotalTime };
        setLaps(prevLaps => [newLap, ...prevLaps]);
        lastLapTimeRef.current = currentTotalTime;
        toast({ title: `🚩 Lap ${newLap.lapNumber}`, description: `Time: ${formatMilliseconds(lapTime)}` });
    }, [isActive, time, laps, toast]);

    return (
        <div className="flex flex-col items-center space-y-5 p-4 rounded-xl bg-card/50 backdrop-blur-sm shadow-inner border border-border/30">
            <div className="text-7xl md:text-8xl font-mono font-extrabold text-secondary-foreground tracking-wider tabular-nums text-shadow-glow-secondary">
                {isMounted ? formatMilliseconds(time) : '00:00:00.00'}
            </div>
            
            {isMounted && (
                <div className="text-center text-sm font-medium text-muted-foreground mt-1">
                    <span className="flex items-center gap-1.5 justify-center">
                        <Award className="h-4 w-4 text-accent" />
                        Longest Run: 
                        <span className="font-bold text-foreground">
                            {longestRunMs > 0 ? formatMilliseconds(longestRunMs) : 'N/A'}
                        </span>
                    </span>
                </div>
            )}

            <div className="flex space-x-3 md:space-x-4 items-center">
                {!isActive ? (
                    <Button onClick={handleStart} variant="default" size="lg" className="rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-32 md:w-36 py-3 bg-gradient-to-br from-success to-green-500 text-success-foreground">
                        <Play className="h-6 w-6 mr-2" />
                        <span className="font-bold text-base">Start</span>
                    </Button>
                ) : (
                    <Button onClick={handlePause} variant="destructive" size="lg" className="rounded-full shadow-xl transform hover:scale-105 active:scale-95 transition-all duration-200 w-32 md:w-36 py-3">
                        <Pause className="h-6 w-6 mr-2" />
                        <span className="font-bold text-base">Pause</span>
                    </Button>
                )}
                 <Button onClick={handleLap} variant="secondary" size="lg" className="rounded-full shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-200 w-32 md:w-36 py-3 border-2 border-secondary hover:border-secondary-foreground/50" disabled={!isActive}>
                    <Flag className="h-6 w-6 mr-2" />
                    <span className="font-bold text-base">Lap</span>
                </Button>
                <Button onClick={handleReset} variant="outline" size="lg" className="rounded-full shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-200 w-32 md:w-36 py-3 border-2 hover:border-primary/70">
                    <RotateCcw className="h-6 w-6 mr-2 group-hover:animate-spin-slow" />
                    <span className="font-bold text-base">Reset</span>
                </Button>
            </div>

            {laps.length > 0 && (
                <div className="w-full max-w-lg mt-5 bg-card/70 p-4 rounded-lg shadow-lg border border-border/40">
                    <h3 className="text-lg font-semibold mb-3 text-center text-muted-foreground flex items-center justify-center gap-2">
                        <ListChecks size={20} className="text-primary" /> Lap Records
                    </h3>
                    <Separator className="mb-3 bg-border/30" />
                    <ScrollArea className="h-[150px] w-full rounded-md border border-border/30 bg-background/60 p-3 shadow-inner">
                        <table className="w-full text-sm text-left tabular-nums">
                            <thead className="sticky top-0 bg-background/90 backdrop-blur-sm z-10">
                                <tr className="border-b border-border/40 text-muted-foreground">
                                    <th className="py-2.5 px-2 font-semibold text-center text-xs uppercase tracking-wider">Lap No.</th>
                                    <th className="py-2.5 px-2 font-semibold text-right text-xs uppercase tracking-wider">Split Time</th>
                                    <th className="py-2.5 px-2 font-semibold text-right text-xs uppercase tracking-wider">Total Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {laps.map((lap) => (
                                    <tr key={lap.lapNumber} className="border-b border-border/20 last:border-b-0 hover:bg-muted/30 transition-colors duration-150">
                                        <td className="py-2 px-2 text-center font-medium text-foreground/90">{lap.lapNumber}</td>
                                        <td className="py-2 px-2 text-right text-foreground/80 font-mono">+{formatMilliseconds(lap.lapTime)}</td>
                                        <td className="py-2 px-2 text-right text-foreground font-mono font-semibold">{formatMilliseconds(lap.totalTime)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {laps.length === 0 && <p className="text-center text-muted-foreground italic py-5">No laps recorded yet. Start timing!</p>}
                    </ScrollArea>
                </div>
            )}
             <style jsx>{`
                 .text-shadow-glow-secondary {
                     text-shadow: 0 0 10px hsl(var(--secondary-foreground), 0.4), 0 0 20px hsl(var(--secondary-foreground), 0.2);
                 }
                 .dark .text-shadow-glow-secondary {
                      text-shadow: 0 0 12px hsl(var(--secondary-foreground), 0.6), 0 0 24px hsl(var(--secondary-foreground), 0.3);
                 }
            `}</style>
        </div>
    );
}

    
