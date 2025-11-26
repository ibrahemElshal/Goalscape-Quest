
// src/components/distraction-alarm.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Bell, BellOff, Settings, VolumeX, ShieldAlert, ListRestart } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const LOCAL_STORAGE_KEY = 'distractionAlarmState';
const LOCAL_STORAGE_DISTRACTION_COUNT = 'distractionAlarmCount';


interface DistractionAlarmProps {
  isStudyActive: boolean;
}

interface AlarmState {
  isEnabled: boolean;
  timeoutMinutes: number;
}

export function DistractionAlarm({ isStudyActive }: DistractionAlarmProps) {
  const [isEnabled, setIsEnabled] = useState(true);
  const [timeoutMinutes, setTimeoutMinutes] = useState(5);
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [distractionCount, setDistractionCount] = useState<number>(0);


  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();

  // Load state from local storage on mount
  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
      const savedState = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedState) {
        try {
          const parsedState: AlarmState = JSON.parse(savedState);
          setIsEnabled(parsedState.isEnabled);
          setTimeoutMinutes(parsedState.timeoutMinutes);
        } catch (e) {
          console.error('Failed to parse alarm state', e);
        }
      }
      const savedCount = localStorage.getItem(LOCAL_STORAGE_DISTRACTION_COUNT);
        if (savedCount) {
            setDistractionCount(parseInt(savedCount, 10) || 0);
        }
      // Initialize Audio object on client
      audioRef.current = new Audio('/sounds/breakThePattern.mp3');
      audioRef.current.loop = true;
    }
  }, []);

  // Persist state to local storage
  useEffect(() => {
    if (!isMounted) return;
    const stateToSave: AlarmState = { isEnabled, timeoutMinutes };
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(stateToSave));
  }, [isEnabled, timeoutMinutes, isMounted]);

  // Persist distraction count to local storage
    useEffect(() => {
        if (isMounted) {
            localStorage.setItem(LOCAL_STORAGE_DISTRACTION_COUNT, distractionCount.toString());
        }
    }, [distractionCount, isMounted]);

  const stopAlarm = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsAlarmPlaying(false);
  }, []);

  // Main logic for handling inactivity
  useEffect(() => {
    const startInactivityTimer = () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = setTimeout(() => {
        setIsAlarmPlaying(true);
        setDistractionCount(prev => prev + 1);
        audioRef.current?.play().catch(console.error);
        toast({
          title: "⏰ Are you still there?",
          description: "Your focus session is waiting for you!",
          variant: "destructive",
          duration: 10000,
        });
      }, timeoutMinutes * 60 * 1000);
    };

    const clearInactivityTimer = () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
    };

    if (!isMounted || !isEnabled) {
      clearInactivityTimer();
      stopAlarm();
      return;
    }

    if (isStudyActive) {
      // If user becomes active, stop any alarms and clear timers.
      clearInactivityTimer();
      if(isAlarmPlaying) {
        stopAlarm();
        toast({ title: "👍 Welcome back!", description: "Great to see you focusing again." });
      }
    } else {
      // If user is not active, start the inactivity countdown.
      startInactivityTimer();
    }
    
    return () => clearInactivityTimer();

  }, [isStudyActive, isEnabled, timeoutMinutes, isMounted, stopAlarm, toast, isAlarmPlaying]);


  const handleDismissAlarm = () => {
    stopAlarm();
  };

  const handleResetCount = useCallback(() => {
    setDistractionCount(0);
    toast({
        title: "Distraction Counter Reset",
        description: "Your count has been reset to zero.",
    });
  }, [toast]);
  
  if (!isMounted) {
      return (
        <Card className="shadow-xl border-l-4 border-muted-foreground/30 opacity-70 h-[130px] flex items-center justify-center">
            <p className="text-muted-foreground italic">Loading Distraction Alarm...</p>
        </Card>
      );
  }

  return (
    <>
      <Card className={cn(
          "shadow-xl border-l-4 transition-all duration-300 bg-card hover:shadow-2xl rounded-xl card-interactive-hover",
          isEnabled ? "border-yellow-500" : "border-muted-foreground/30 opacity-80"
      )}>
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-card-foreground font-semibold text-xl">
            <button className="flex items-center gap-2 group" onClick={() => setIsEnabled(!isEnabled)} aria-label={isEnabled ? "Disable Distraction Alarm" : "Enable Distraction Alarm"}>
              {isEnabled ? <Bell className="h-7 w-7 text-yellow-500 group-hover:animate-shake" /> : <BellOff className="h-7 w-7 text-muted-foreground group-hover:animate-shake" />}
              Distraction Alarm
            </button>
             <div className="flex items-center gap-4">
                 {isMounted && (
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground group" title="Distractions caught today">
                        <ShieldAlert className="h-5 w-5 text-destructive" />
                        <span className="font-bold text-lg text-foreground">{distractionCount}</span>
                        <Button
                            onClick={handleResetCount}
                            variant="ghost"
                            size="icon"
                            className={cn(
                                "h-6 w-6 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-opacity",
                                distractionCount > 0 ? "opacity-50 group-hover:opacity-100" : "opacity-0"
                            )}
                            disabled={distractionCount === 0}
                            aria-label="Reset distraction counter"
                        >
                            <ListRestart className="h-4 w-4" />
                        </Button>
                    </div>
                )}
                 <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:bg-muted/30 hover:text-foreground">
                        <Settings className="h-5 w-5"/>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-4">
                     <div className="grid gap-4">
                        <div className="space-y-2">
                            <h4 className="font-medium leading-none">Alarm Settings</h4>
                            <p className="text-sm text-muted-foreground">
                               Get a reminder when you're inactive.
                            </p>
                        </div>
                        <div className="grid gap-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="alarm-enabled">Enable Alarm</Label>
                                 <Switch
                                    id="alarm-enabled"
                                    checked={isEnabled}
                                    onCheckedChange={setIsEnabled}
                                  />
                            </div>
                             <div className="grid gap-2">
                                <Label htmlFor="alarm-timeout">Inactivity Timeout (mins)</Label>
                                <Input
                                    id="alarm-timeout"
                                    type="number"
                                    value={timeoutMinutes}
                                    onChange={(e) => setTimeoutMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                    min="1"
                                    className="h-9"
                                    disabled={!isEnabled}
                                />
                            </div>
                        </div>
                     </div>
                  </PopoverContent>
                </Popover>
             </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center">
            <p className="text-sm text-muted-foreground">
                {isEnabled 
                    ? `An alarm will sound after ${timeoutMinutes} minute${timeoutMinutes > 1 ? 's' : ''} of inactivity.`
                    : "The distraction alarm is currently disabled."
                }
            </p>
        </CardContent>
      </Card>
      
      <AlertDialog open={isAlarmPlaying}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle className="flex flex-col items-center gap-4 text-2xl">
                    <div className="h-16 w-16 bg-destructive/10 rounded-full flex items-center justify-center">
                        <Bell className="h-10 w-10 text-destructive animate-shake" />
                    </div>
                    Time to Get Back to Work!
                </AlertDialogTitle>
                <AlertDialogDescription className="text-center pt-2">
                   You've been idle for a while. Dismiss this alarm to get back to your focus session.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogAction onClick={handleDismissAlarm} className="w-full">
                    <VolumeX className="mr-2 h-5 w-5" /> I'm Back!
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
        <style jsx global>{`
            @keyframes shake {
              0%, 100% { transform: rotate(0deg); }
              10%, 30%, 50%, 70%, 90% { transform: rotate(-10deg); }
              20%, 40%, 60%, 80% { transform: rotate(10deg); }
            }
            .animate-shake {
              animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
            }
        `}</style>
    </>
  );
}

    