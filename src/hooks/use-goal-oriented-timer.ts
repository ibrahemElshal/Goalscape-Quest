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
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load state from local storage on mount
  useEffect(() => {
    setIsMounted(true);
    const savedState = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (savedState) {
      try {
        const parsedState: TimerState = JSON.parse(savedState);
        setState(parsedState);
        setInputs({
            totalBlockMinutes: parsedState.totalBlockMs / 60000,
            goalStudyMinutes: parsedState.goalStudyMs / 60000,
        });
        if (parsedState.status !== 'idle') {
            setIsEditing(false);
        }
      } catch (e) {
        console.error('Failed to parse timer state', e);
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
    const totalBlockRemainingMs = state.totalBlockMs - elapsedSinceStart;

    if (totalBlockRemainingMs <= 0) {
      setState(prev => ({ ...prev, status: 'finished' }));
      toast({ title: "Block Finished!", description: "Your allocated time block has ended.", variant: 'destructive' });
      return;
    }

    // Accumulate study time
    const tickDuration = 1000;
    setState(prev => ({
      ...prev,
      studiedMs: prev.studiedMs + tickDuration,
    }));
    onStudyTick?.(tickDuration);

    // Check if goal is met
    if (state.studiedMs + tickDuration >= state.goalStudyMs) {
      toast({ title: "Study Goal Met!", description: "Great job! You can continue studying or take a break.", variant: "default" });
    }

  }, [state.status, state.startTime, state.totalBlockMs, state.goalStudyMs, state.studiedMs, toast, onStudyTick]);
  
  // Pause tick logic
  const pauseTick = useCallback(() => {
      if (state.status !== 'paused' || !state.pauseTime) return;

      const now = Date.now();
      const elapsedOnPause = now - state.pauseTime;
      const tickDuration = 1000;
      
      const freeTimeBudget = state.totalBlockMs - state.goalStudyMs;
      const freeTimeLeft = freeTimeBudget - state.freeTimeUsedMs;
      
      if (freeTimeLeft <= 0 && state.studiedMs < state.goalStudyMs) {
          setState(prev => ({ ...prev, status: 'finished' }));
          toast({ title: "Free Time Exhausted!", description: "You have no free time left but haven't met your study goal.", variant: 'destructive' });
          return;
      }
      
      setState(prev => ({
          ...prev,
          freeTimeUsedMs: prev.freeTimeUsedMs + tickDuration
      }));

  }, [state.status, state.pauseTime, state.totalBlockMs, state.goalStudyMs, state.freeTimeUsedMs, state.studiedMs, toast]);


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
          // Exiting edit mode, lock in the values
          setState(prev => ({
              ...prev,
              totalBlockMs: inputs.totalBlockMinutes * 60000,
              goalStudyMs: inputs.goalStudyMinutes * 60000,
          }));
      }
      setIsEditing(prev => !prev);
  }

  const handleToggle = () => {
    if (isEditing) return;

    if (state.status === 'running') { // Pause
      setState(prev => ({
        ...prev,
        status: 'paused',
        pauseTime: Date.now(),
      }));
    } else { // Start or Resume
      let newStartTime = state.startTime;
      if (state.status === 'idle') {
        newStartTime = Date.now();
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
    });
    setIsEditing(true);
  };
  
  // Calculate display values
  const now = Date.now();
  const elapsedMs = state.status === 'running' && state.startTime ? now - state.startTime : 0;
  const totalBlockRemainingMs = state.totalBlockMs - elapsedMs - state.freeTimeUsedMs;
  
  const freeTimeBudgetMs = state.totalBlockMs - state.goalStudyMs;
  const freeTimeRemainingMs = freeTimeBudgetMs - state.freeTimeUsedMs;
  
  const timers = {
      studiedMs: state.studiedMs,
      freeTimeRemainingMs: Math.max(0, freeTimeRemainingMs),
      totalBlockRemainingMs: Math.max(0, totalBlockRemainingMs),
  };
  
  const progress = {
      studied: state.goalStudyMs > 0 ? Math.min(100, (state.studiedMs / state.goalStudyMs) * 100) : 0,
      freeTime: freeTimeBudgetMs > 0 ? Math.min(100, (timers.freeTimeRemainingMs / freeTimeBudgetMs) * 100) : 0,
  }

  return { state: state.status, inputs, timers, progress, handleInputChange, handleToggle, handleReset, isEditing, toggleEditing };
}
