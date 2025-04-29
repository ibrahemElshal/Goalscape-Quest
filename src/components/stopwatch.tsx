// src/components/stopwatch.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Play, Pause, RotateCcw, Flag, Trash2, Timer as TimerIcon } from 'lucide-react'; // Renamed imported Timer icon
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

// Type for Lap entries
interface Lap {
    lapNumber: number;
    lapTime: number; // in milliseconds
    totalTime: number; // in milliseconds
}

// Helper to format milliseconds to HH:MM:SS.ms
const formatMilliseconds = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const milliseconds = Math.floor((ms % 1000) / 10); // Get two digits for milliseconds
    const seconds = totalSeconds % 60;
    const totalMinutes = Math.floor(totalSeconds / 60);
    const minutes = totalMinutes % 60;
    const hours = Math.floor(totalMinutes / 60);

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
};

const LOCAL_STORAGE_STOPWATCH_LAPS = 'stopwatchLaps';
const LOCAL_STORAGE_STOPWATCH_TIME = 'stopwatchTime';
const LOCAL_STORAGE_STOPWATCH_ACTIVE = 'stopwatchActive';


export function Stopwatch() {
    const [time, setTime] = useState<number>(0); // Time in milliseconds
    const [isActive, setIsActive] = useState<boolean>(false);
    const [laps, setLaps] = useState<Lap[]>([]);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number>(0);
    const lastLapTimeRef = useRef<number>(0);
    const [isMounted, setIsMounted] = useState(false);
    const { toast } = useToast();

    // Handle client-side mount and load state
    useEffect(() => {
        setIsMounted(true);
        if (typeof window !== 'undefined') {
            const storedTime = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_TIME);
            const storedActive = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_ACTIVE);
            const storedLaps = localStorage.getItem(LOCAL_STORAGE_STOPWATCH_LAPS);

            if (storedTime) {
                const parsedTime = parseInt(storedTime, 10);
                if (!isNaN(parsedTime)) {
                    setTime(parsedTime);
                }
            }
            if (storedActive === 'true') {
                 // Recalculate time based on stored start time if it was active
                const storedStartTime = localStorage.getItem('stopwatchStartTime');
                const storedPausedTime = localStorage.getItem('stopwatchPausedTime');
                if (storedStartTime && storedPausedTime) {
                    const elapsedSincePause = Date.now() - parseInt(storedPausedTime, 10);
                    const previousTime = parseInt(storedTime || '0', 10);
                    setTime(previousTime + elapsedSincePause);
                    startTimeRef.current = Date.now() - (previousTime + elapsedSincePause); // Adjust start time
                    setIsActive(true); // Start the interval
                } else {
                    // Fallback if pause/start times aren't stored correctly
                    setIsActive(false);
                }

            } else {
                 setIsActive(false);
            }

             if (storedLaps) {
                 try {
                    const parsedLaps = JSON.parse(storedLaps);
                    if (Array.isArray(parsedLaps)) {
                        setLaps(parsedLaps);
                        if (parsedLaps.length > 0) {
                            lastLapTimeRef.current = parsedLaps[parsedLaps.length - 1].totalTime;
                        }
                    }
                 } catch (e) {
                     console.error("Error parsing laps from localStorage", e);
                     localStorage.removeItem(LOCAL_STORAGE_STOPWATCH_LAPS);
                 }
             }
        }

         return () => {
            if (timerRef.current) clearInterval(timerRef.current);
         };
    }, []);

    // Stopwatch Interval Logic
    useEffect(() => {
        if (isMounted && isActive) {
            // If starting fresh or resuming after page load without specific start time logic
            if (startTimeRef.current === 0 || localStorage.getItem('stopwatchPausedTime')) {
                 const storedPausedTime = localStorage.getItem('stopwatchPausedTime');
                 const offset = storedPausedTime ? (Date.now() - parseInt(storedPausedTime, 10)) : 0;
                 startTimeRef.current = Date.now() - (time - offset);
                 localStorage.removeItem('stopwatchPausedTime'); // Clear pause time once resumed
            }


            timerRef.current = setInterval(() => {
                setTime(Date.now() - startTimeRef.current);
            }, 10); // Update every 10ms for smoother display
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
             if (isMounted && !isActive && time > 0) { // Store pause time if paused
                localStorage.setItem('stopwatchPausedTime', Date.now().toString());
             }
        }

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
                localStorage.setItem('stopwatchStartTime', startTimeRef.current.toString());
             } else {
                 localStorage.removeItem('stopwatchStartTime'); // Remove start time if not active
             }
        }
    }, [time, isActive, laps, isMounted]);

    const handleStart = useCallback(() => {
         if (!isActive) {
            startTimeRef.current = Date.now() - time;
            setIsActive(true);
            toast({ title: "Stopwatch Started", description: "Time is ticking!", variant: "default" });
         }
    }, [isActive, time, toast]);

    const handlePause = useCallback(() => {
         if (isActive) {
            setIsActive(false);
             if (timerRef.current) clearInterval(timerRef.current);
             toast({ title: "Stopwatch Paused", description: `Current time: ${formatMilliseconds(time)}`, variant: "destructive" });
         }
    }, [isActive, time, toast]);

    const handleReset = useCallback(() => {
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
            localStorage.removeItem('stopwatchStartTime');
            localStorage.removeItem('stopwatchPausedTime');
        }
        toast({ title: "Stopwatch Reset", description: "Ready for a new run!" });
    }, [toast]);

     const handleLap = useCallback(() => {
        if (!isActive) return; // Can only lap while running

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
                 <Button onClick={handleLap} variant="secondary" size="lg" className="rounded-full shadow-lg transform hover:scale-105 transition-transform w-32" disabled={!isActive && time === 0}>
                    <Flag className="h-6 w-6 mr-2" />
                    <span>Lap</span>
                </Button>
                <Button onClick={handleReset} variant="outline" size="lg" className="rounded-full shadow-lg transform hover:scale-105 transition-transform w-32" disabled={!isActive && time === 0}>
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
                            <thead>
                                <tr className="border-b border-border/30 text-muted-foreground">
                                    <th className="pb-1 font-medium text-center">Lap</th>
                                    <th className="pb-1 font-medium text-right">Lap Time</th>
                                    <th className="pb-1 font-medium text-right">Total Time</th>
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
