// src/components/stopwatch.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Play, Pause, RotateCcw, Flag, Timer as TimerIcon } from 'lucide-react'; // Removed Trash2 - laps handled differently now
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { formatMilliseconds } from '@/lib/utils'; // Import formatting function

// Type for Lap entries
interface Lap {
    lapNumber: number;
    lapTime: number; // in milliseconds
    totalTime: number; // in milliseconds
}

const LOCAL_STORAGE_STOPWATCH_LAPS = 'stopwatchLaps';
const LOCAL_STORAGE_STOPWATCH_TIME = 'stopwatchTime';
const LOCAL_STORAGE_STOPWATCH_ACTIVE = 'stopwatchActive';
const LOCAL_STORAGE_STOPWATCH_START_TIME = 'stopwatchStartTime';
const LOCAL_STORAGE_STOPWATCH_PAUSED_TIME = 'stopwatchPausedTime'; // Track when it was paused


interface StopwatchProps {
    /** Callback function triggered when the stopwatch is stopped (paused or reset). Passes the elapsed time in ms. */
    onStop?: (elapsedTimeMs: number) => void;
}


export function Stopwatch({ onStop }: StopwatchProps) {
    const [time, setTime] = useState<number>(0); // Time in milliseconds
    const [isActive, setIsActive] = useState<boolean>(false);
    const [laps, setLaps] = useState<Lap[]>([]);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number>(0); // Stores the timestamp when the timer last started/resumed
    const lastLapTimeRef = useRef<number>(0); // Stores the total time at the last lap
    const [isMounted, setIsMounted] = useState(false);
    const { toast } = useToast();

    // Handle client-side mount and load state
    useEffect(() => {
        setIsMounted(true);
        if (typeof window === 'undefined') return;

        const storedTime = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_TIME);
        const storedActive = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_ACTIVE);
        const storedLaps = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_LAPS);
        const storedStartTime = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_START_TIME);
        const storedPausedTime = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_PAUSED_TIME);

        let initialTime = 0;
        if (storedTime) {
            const parsedTime = parseInt(storedTime, 10);
            if (!isNaN(parsedTime)) {
                initialTime = parsedTime;
            }
        }

        let shouldBeActive = storedActive === 'true';

        // If it was stored as active, calculate the time elapsed since it was last paused
        if (shouldBeActive && storedPausedTime) {
            const pauseTimestamp = parseInt(storedPausedTime, 10);
            if (!isNaN(pauseTimestamp)) {
                 // This means the browser was closed while active. We need to calculate the time elapsed since pause.
                 // However, typically for a stopwatch, time doesn't accrue offline.
                 // So, we'll just restore the time it had *when* it was paused.
                 shouldBeActive = false; // Treat it as paused upon reload
                 // console.log("Stopwatch was active on close. Restoring paused state.");
            } else {
                 shouldBeActive = false; // Invalid pause timestamp, treat as paused
            }
        } else if (shouldBeActive && storedStartTime) {
            // If it was active and has a start time (but no pause time), calculate current time
            const startTimestamp = parseInt(storedStartTime, 10);
            if (!isNaN(startTimestamp)) {
                initialTime = Date.now() - startTimestamp;
            } else {
                shouldBeActive = false; // Invalid start timestamp
            }
        }


        setTime(initialTime);
        setIsActive(shouldBeActive);

        if (shouldBeActive && storedStartTime) {
            startTimeRef.current = parseInt(storedStartTime, 10);
        }


        if (storedLaps) {
            try {
                const parsedLaps = JSON.parse(storedLaps);
                if (Array.isArray(parsedLaps)) {
                    setLaps(parsedLaps);
                    if (parsedLaps.length > 0) {
                        // Ensure lastLapTimeRef is correct based on the last lap's total time
                        lastLapTimeRef.current = parsedLaps.reduce((max, lap) => Math.max(max, lap.totalTime), 0);
                    } else {
                        lastLapTimeRef.current = 0;
                    }
                }
            } catch (e) {
                console.error("Error parsing laps from localStorage", e);
                localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_LAPS);
            }
        }

        // Cleanup interval on unmount
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, []); // Run only on mount

    // Stopwatch Interval Logic
    useEffect(() => {
        if (isMounted && isActive) {
            // If startTimeRef hasn't been set correctly (e.g., after reload), set it now
             if (startTimeRef.current === 0) {
               startTimeRef.current = Date.now() - time;
            }

            timerRef.current = setInterval(() => {
                setTime(Date.now() - startTimeRef.current);
            }, 10); // Update every 10ms for smoother display

            // Clear paused time when starting
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_PAUSED_TIME);

        } else {
            if (timerRef.current) clearInterval(timerRef.current);
            // If paused explicitly or implicitly (like on reload), store pause time
             if (isMounted && !isActive && time > 0) {
                localStorage.setItem(LOCAL_STORAGE_STOPWATCH_PAUSED_TIME, Date.now().toString());
             }
        }

        // Cleanup interval when isActive changes or component unmounts
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [isActive, isMounted, time]); // Rerun effect if isActive or isMounted changes


    // Save state to localStorage
    useEffect(() => {
        if (isMounted && typeof window !== 'undefined') {
            localStorage.setItem(LOCAL_STORAGE_STOPWATCH_TIME, time.toString());
            localStorage.setItem(LOCAL_STORAGE_STOPWATCH_ACTIVE, isActive.toString());
            localStorage.setItem(LOCAL_STORAGE_STOPWATCH_LAPS, JSON.stringify(laps));
            if (isActive) {
                // Store the definitive start time when active
                localStorage.setItem(LOCAL_STORAGE_STOPWATCH_START_TIME, startTimeRef.current.toString());
            } else {
                // Clear start time if not active
                localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_START_TIME);
            }
        }
    }, [time, isActive, laps, isMounted]);

    const handleStart = useCallback(() => {
         if (!isActive) {
            startTimeRef.current = Date.now() - time; // Calculate start time based on current time
            setIsActive(true);
            toast({ title: "Stopwatch Started", description: "Time is ticking!", variant: "default" });
         }
    }, [isActive, time, toast]);

    const handlePause = useCallback(() => {
         if (isActive) {
            setIsActive(false);
             if (timerRef.current) clearInterval(timerRef.current);
             toast({ title: "Stopwatch Paused", description: `Current time: ${formatMilliseconds(time)}`, variant: "destructive" });
             onStop?.(time); // Trigger onStop callback
         }
    }, [isActive, time, toast, onStop]);

    const handleReset = useCallback(() => {
        const finalTime = time; // Capture time before resetting
        setIsActive(false);
        setTime(0);
        setLaps([]);
        lastLapTimeRef.current = 0;
        startTimeRef.current = 0;
        if (timerRef.current) clearInterval(timerRef.current);
        // Clear specific stopwatch storage
        if (typeof window !== 'undefined') {
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_TIME);
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_ACTIVE);
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_LAPS);
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_START_TIME);
            localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_PAUSED_TIME);
        }
        toast({ title: "Stopwatch Reset", description: "Ready for a new run!" });
        if (finalTime > 0) { // Only trigger onStop if time actually elapsed
            onStop?.(finalTime);
        }
    }, [toast, onStop, time]); // Include time in dependencies for finalTime capture

     const handleLap = useCallback(() => {
        if (!isActive || time === 0) return; // Can only lap while running and after time > 0

        const currentTotalTime = time;
        const lapTime = currentTotalTime - lastLapTimeRef.current;
        const newLap: Lap = {
            lapNumber: laps.length + 1,
            lapTime: lapTime,
            totalTime: currentTotalTime,
        };
        setLaps(prevLaps => [newLap, ...prevLaps]); // Add new lap to the beginning
        lastLapTimeRef.current = currentTotalTime;
        toast({ title: `Lap ${newLap.lapNumber}`, description: `Time: ${formatMilliseconds(lapTime)}` });
    }, [isActive, time, laps, toast]);


    return (
        <div className="flex flex-col items-center space-y-5 p-4 rounded-lg">
            {/* Stopwatch Display - Large and clear */}
            <div className="text-7xl font-mono font-bold text-secondary-foreground tracking-wider tabular-nums shadow-text-glow-secondary">
                {isMounted ? formatMilliseconds(time) : '00:00:00.00'}
            </div>

            {/* Control Buttons */}
            <div className="flex space-x-4 items-center">
                {!isActive ? (
                    <Button onClick={handleStart} variant="default" size="lg" className="rounded-full shadow-lg transform hover:scale-105 transition-transform w-32 bg-gradient-to-r from-success to-green-400 text-success-foreground">
                        <Play className="h-6 w-6 mr-2" />
                        <span>Start</span>
                    </Button>
                ) : (
                    <Button onClick={handlePause} variant="destructive" size="lg" className="rounded-full shadow-lg transform hover:scale-105 transition-transform w-32">
                        <Pause className="h-6 w-6 mr-2" />
                        <span>Pause</span>
                    </Button>
                )}
                 <Button onClick={handleLap} variant="secondary" size="lg" className="rounded-full shadow-lg transform hover:scale-105 transition-transform w-32" disabled={!isActive || time === 0}>
                    <Flag className="h-6 w-6 mr-2" />
                    <span>Lap</span>
                </Button>
                <Button onClick={handleReset} variant="outline" size="lg" className="rounded-full shadow-lg transform hover:scale-105 transition-transform w-32" disabled={time === 0 && !isActive}>
                    <RotateCcw className="h-6 w-6 mr-2" />
                    <span>Reset</span>
                </Button>
            </div>

             {/* Laps Display */}
            {laps.length > 0 && (
                <div className="w-full max-w-md mt-6">
                    <h3 className="text-lg font-semibold mb-2 text-center text-muted-foreground flex items-center justify-center gap-2">
                        <TimerIcon size={18} /> Lap Times {/* Use TimerIcon */}
                    </h3>
                    <Separator className="mb-3 bg-border/50" />
                    <ScrollArea className="h-[150px] w-full rounded-md border border-border bg-background/50 p-3 shadow-inner">
                        <table className="w-full text-sm text-left tabular-nums">
                            <thead className="sticky top-0 bg-background/80 backdrop-blur-sm">
                                <tr className="border-b border-border/30 text-muted-foreground">
                                    <th className="py-2 font-medium text-center">Lap</th>
                                    <th className="py-2 font-medium text-right">Lap Time</th>
                                    <th className="py-2 font-medium text-right">Total Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {laps.map((lap) => (
                                    <tr key={lap.lapNumber} className="border-b border-border/20 last:border-b-0 hover:bg-muted/20">
                                        <td className="py-1.5 text-center font-medium text-foreground">{lap.lapNumber}</td>
                                        <td className="py-1.5 text-right text-foreground/90">+{formatMilliseconds(lap.lapTime)}</td>
                                        <td className="py-1.5 text-right text-foreground">{formatMilliseconds(lap.totalTime)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {laps.length === 0 && <p className="text-center text-muted-foreground italic py-4">No laps recorded yet.</p>}
                    </ScrollArea>
                </div>
            )}

             {/* Add Text Glow Style specific to stopwatch */}
             <style jsx>{`
                 .shadow-text-glow-secondary {
                     text-shadow: 0 0 8px hsla(var(--secondary-foreground), 0.3), 0 0 16px hsla(var(--secondary-foreground), 0.2);
                 }
                 .dark .shadow-text-glow-secondary {
                      text-shadow: 0 0 10px hsla(var(--secondary-foreground), 0.5), 0 0 20px hsla(var(--secondary-foreground), 0.3);
                 }
            `}</style>
        </div>
    );
}
