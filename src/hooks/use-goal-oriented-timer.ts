// src/hooks/use-goal-oriented-timer.ts
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';

const LOCAL_STORAGE_KEY = 'goalOrientedTimerState';

type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

interface TimerState {
  totalBlockMs: number;
  goalStudyMs: number;
  studiedMs: number;
  freeTimeUsedMs: number;
  status: TimerStatus;
  startTime: number | null;
  pauseTime: number | null;
  goalMetNotified: boolean; // New state to track notification
}

interface UseGoalOrientedTimerProps {
  onStudyTick?: (elapsedMsThisTick: number) => void;
}

export function useGoalOrientedTimer({ onStudyTick }: UseGoalOrientedTimerProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isEditing, setIsEditing] = useState(true);
  const { toast } = useToast();
  
  const [inputs, setInputs] = useState({
    totalBlockMinutes: 60,
    goalStudyMinutes: 45,
  });

  const [state, setState] = useState<TimerState>({
    totalBlockMs: inputs.totalBlockMinutes * 60000,
    goalStudyMs: inputs.goalStudyMinutes * 60000,
    studiedMs: 0,
    freeTimeUsedMs: 0,
    status: 'idle',
    startTime: null,
    pauseTime: null,
    goalMetNotified: false,
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load state from local storage on mount
  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
        const savedState = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (savedState) {
          try {
            const parsedState: TimerState = JSON.parse(savedState);
            setState(parsedState);
            setInputs({
                totalBlockMinutes: parsedState.totalBlockMs / 60000,
                goalStudyMinutes: parsedState.goalStudyMs / 60000,
            });
            if (parsedState.status !== 'idle' && parsedState.status !== 'finished') {
                setIsEditing(false);
            }
          } catch (e) {
            console.error('Failed to parse timer state', e);
          }
        }
    }
  }, []);

  // Persist state to local storage
  useEffect(() => {
    if (!isMounted) return;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  }, [state, isMounted]);

  // Main timer tick logic
  const tick = useCallback(() => {
    if (state.status !== 'running' || !state.startTime) return;

    const now = Date.now();
    const elapsedSinceStart = now - state.startTime;
    const totalElapsedTime = elapsedSinceStart + state.freeTimeUsedMs;
    const totalBlockRemainingMs = state.totalBlockMs - totalElapsedTime;
    
    if (totalBlockRemainingMs <= 0) {
      setState(prev => ({ ...prev, status: 'finished' }));
      toast({ title: "Block Finished!", description: "Your allocated time block has ended.", variant: 'destructive' });
      return;
    }

    // Accumulate study time
    const tickDuration = 1000;
    const newStudiedMs = state.studiedMs + tickDuration;
    setState(prev => ({ ...prev, studiedMs: newStudiedMs }));
    onStudyTick?.(tickDuration);
    
    // Check if goal is met and notify only once
    if (newStudiedMs >= state.goalStudyMs && !state.goalMetNotified) {
      toast({ title: "Study Goal Met!", description: "Great job! You can continue studying or take a break.", variant: "default" });
      setState(prev => ({...prev, goalMetNotified: true }));
    }

  }, [state, toast, onStudyTick]);
  
  // Pause tick logic
  const pauseTick = useCallback(() => {
      if (state.status !== 'paused' || !state.pauseTime) return;

      const now = Date.now();
      const elapsedSinceStart = (state.startTime ? now - state.startTime : 0);
      const tickDuration = 1000;

      const totalElapsedTime = elapsedSinceStart + state.freeTimeUsedMs + tickDuration;
      if(totalElapsedTime >= state.totalBlockMs) {
          setState(prev => ({ ...prev, status: 'finished' }));
          toast({ title: "Block Finished!", description: "Your allocated time block has ended.", variant: 'destructive' });
          return;
      }
      
      const freeTimeBudget = state.totalBlockMs - state.goalStudyMs;
      const newFreeTimeUsed = state.freeTimeUsedMs + tickDuration;
      
      if (newFreeTimeUsed >= freeTimeBudget && state.studiedMs < state.goalStudyMs) {
          setState(prev => ({ ...prev, status: 'finished', freeTimeUsedMs: newFreeTimeUsed }));
          toast({ title: "Free Time Exhausted!", description: "You have no free time left but haven't met your study goal.", variant: 'destructive' });
          return;
      }
      
      setState(prev => ({
          ...prev,
          freeTimeUsedMs: newFreeTimeUsed
      }));

  }, [state, toast]);


  // Effect to manage intervals
  useEffect(() => {
    if (!isMounted) return;
    if (timerRef.current) clearInterval(timerRef.current);

    if (state.status === 'running') {
      timerRef.current = setInterval(tick, 1000);
    } else if (state.status === 'paused') {
      timerRef.current = setInterval(pauseTick, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.status, isMounted, tick, pauseTick]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const newMinutes = parseInt(value, 10);

    if (isNaN(newMinutes) || newMinutes < 1) return;

    setInputs(prev => {
        const newInputs = { ...prev, [name]: newMinutes };
        // Ensure goal time is not more than total time
        if (name === 'totalBlockMinutes' && newInputs.goalStudyMinutes > newMinutes) {
            newInputs.goalStudyMinutes = newMinutes;
        }
        if (name === 'goalStudyMinutes' && newMinutes > newInputs.totalBlockMinutes) {
            newInputs.totalBlockMinutes = newMinutes;
        }
        return newInputs;
    });
  };
  
  const toggleEditing = () => {
      if (isEditing) {
          // Exiting edit mode, lock in the values and reset state
          setState({
              totalBlockMs: inputs.totalBlockMinutes * 60000,
              goalStudyMs: inputs.goalStudyMinutes * 60000,
              studiedMs: 0,
              freeTimeUsedMs: 0,
              status: 'idle',
              startTime: null,
              pauseTime: null,
              goalMetNotified: false
          });
      }
      setIsEditing(prev => !prev);
  }

  const handleToggle = () => {
    if (isEditing || state.status === 'finished') return;

    if (state.status === 'running') { // Pause
      setState(prev => ({
        ...prev,
        status: 'paused',
        pauseTime: Date.now(),
        // Persist the elapsed study time by adjusting startTime
        startTime: prev.startTime ? prev.startTime - (Date.now() - (prev.startTime + prev.studiedMs)) : null,
      }));
    } else { // Start or Resume
      let newStartTime = state.startTime;
      if (state.status === 'idle') {
        newStartTime = Date.now() - state.studiedMs;
      } else if (state.status === 'paused' && state.pauseTime) {
        // Adjust start time to account for the pause duration
        const pauseDuration = Date.now() - state.pauseTime;
        newStartTime = (state.startTime || 0) + pauseDuration;
      }
      
      setState(prev => ({
        ...prev,
        status: 'running',
        startTime: newStartTime,
        pauseTime: null,
      }));
    }
  };

  const handleReset = () => {
    setState({
      totalBlockMs: inputs.totalBlockMinutes * 60000,
      goalStudyMs: inputs.goalStudyMinutes * 60000,
      studiedMs: 0,
      freeTimeUsedMs: 0,
      status: 'idle',
      startTime: null,
      pauseTime: null,
      goalMetNotified: false,
    });
    if (!isEditing) {
      setIsEditing(true);
    }
  };
  
  const now = Date.now();
  let elapsedSinceStart = 0;
  if (state.status === 'running' && state.startTime) {
    elapsedSinceStart = now - state.startTime - state.freeTimeUsedMs;
  } else if (state.startTime) {
    elapsedSinceStart = state.studiedMs;
  }

  const totalElapsedTime = state.studiedMs + state.freeTimeUsedMs;
  const totalBlockRemainingMs = state.totalBlockMs - totalElapsedTime;
  
  const freeTimeBudgetMs = state.totalBlockMs - state.goalStudyMs;
  const freeTimeRemainingMs = freeTimeBudgetMs - state.freeTimeUsedMs;
  
  const timers = {
      studiedMs: state.studiedMs,
      freeTimeRemainingMs: Math.max(0, freeTimeRemainingMs),
      totalBlockRemainingMs: Math.max(0, totalBlockRemainingMs),
  };
  
  const progress = {
      studied: state.goalStudyMs > 0 ? Math.min(100, (state.studiedMs / state.goalStudyMs) * 100) : 0,
      freeTime: freeTimeBudgetMs > 0 ? Math.min(100, (timers.freeTimeRemainingMs / freeTimeBudgetMs) * 100) : 100,
  }

  return { state: state.status, inputs, timers, progress, handleInputChange, handleToggle, handleReset, isEditing, toggleEditing };
}
