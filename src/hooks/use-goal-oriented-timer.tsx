// src/hooks/use-goal-oriented-timer.tsx
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import React from 'react';

const LOCAL_STORAGE_KEY = 'goalOrientedTimerState';

type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

interface TimerState {
  totalBlockMs: number;
  goalStudyMs: number;
  studiedMs: number;
  freeTimeUsedMs: number;
  status: TimerStatus;
  lastTickTime: number | null;
  goalMetNotified: boolean;
  prize?: string;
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
    prize: '',
  });

  const [state, setState] = useState<TimerState>({
    totalBlockMs: inputs.totalBlockMinutes * 60000,
    goalStudyMs: inputs.goalStudyMinutes * 60000,
    studiedMs: 0,
    freeTimeUsedMs: 0,
    status: 'idle',
    lastTickTime: null,
    goalMetNotified: false,
    prize: '',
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
            const now = Date.now();
            
            // If the app was closed while the timer was running, catch up the time.
            if (parsedState.lastTickTime && (parsedState.status === 'running' || parsedState.status === 'paused')) {
                const elapsedMs = now - parsedState.lastTickTime;
                if (elapsedMs > 0) {
                    if (parsedState.status === 'running') {
                        parsedState.studiedMs += elapsedMs;
                        onStudyTick?.(elapsedMs);
                    } else if (parsedState.status === 'paused') {
                        parsedState.freeTimeUsedMs += elapsedMs;
                    }
                }
            }

            setState(parsedState);
            setInputs({
                totalBlockMinutes: parsedState.totalBlockMs / 60000,
                goalStudyMinutes: parsedState.goalStudyMs / 60000,
                prize: parsedState.prize || '',
            });
            if (parsedState.status !== 'idle' && parsedState.status !== 'finished') {
                setIsEditing(false);
            }
          } catch (e) {
            console.error('Failed to parse timer state', e);
          }
        }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist state to local storage
  useEffect(() => {
    if (!isMounted) return;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  }, [state, isMounted]);

  // Main timer tick logic
  const tick = useCallback(() => {
    setState(prev => {
      if (prev.status !== 'running' && prev.status !== 'paused') return prev;
      
      const now = Date.now();
      const elapsedMs = prev.lastTickTime ? now - prev.lastTickTime : 1000;
      
      let newStudiedMs = prev.studiedMs;
      let newFreeTimeUsedMs = prev.freeTimeUsedMs;
      
      if (prev.status === 'running') {
          newStudiedMs += elapsedMs;
          onStudyTick?.(elapsedMs);
      } else { // paused
          newFreeTimeUsedMs += elapsedMs;
      }
      
      const totalElapsedTime = newStudiedMs + newFreeTimeUsedMs;
      
      if (totalElapsedTime >= prev.totalBlockMs) {
          const prizeDescription = prev.prize ? (
            <span className="block mt-2 font-bold text-accent">Your Prize: {prev.prize}</span>
          ) : null;
          toast({ 
              title: "Block Finished!", 
              description: (<>
                <span>Your allocated time block has ended.</span>
                {prizeDescription}
              </>), 
              variant: 'destructive' 
          });
          return { ...prev, studiedMs: newStudiedMs, freeTimeUsedMs: newFreeTimeUsedMs, status: 'finished', lastTickTime: now };
      }

      const freeTimeBudget = prev.totalBlockMs - prev.goalStudyMs;
      if (newFreeTimeUsedMs >= freeTimeBudget && newStudiedMs < prev.goalStudyMs && prev.status === 'paused') {
           toast({ title: "Free Time Exhausted!", description: "You have no free time left but haven't met your study goal.", variant: 'destructive' });
           return { ...prev, studiedMs: newStudiedMs, freeTimeUsedMs: newFreeTimeUsedMs, status: 'finished', lastTickTime: now };
      }

      let goalMetNotified = prev.goalMetNotified;
      if (newStudiedMs >= prev.goalStudyMs && !prev.goalMetNotified) {
        toast({ title: "Study Goal Met!", description: "Great job! You can continue studying or take a break.", variant: "default" });
        goalMetNotified = true;
      }

      return {
          ...prev,
          studiedMs: newStudiedMs,
          freeTimeUsedMs: newFreeTimeUsedMs,
          goalMetNotified,
          lastTickTime: now,
      };
    });
  }, [onStudyTick, toast]);


  // Effect to manage intervals
  useEffect(() => {
    if (!isMounted || (state.status !== 'running' && state.status !== 'paused')) {
        if(timerRef.current) clearInterval(timerRef.current);
        return;
    };
   
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(tick, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state.status, isMounted, tick]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === 'prize') {
      setInputs(prev => ({ ...prev, prize: value }));
      return;
    }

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
              prize: inputs.prize,
              studiedMs: 0,
              freeTimeUsedMs: 0,
              status: 'idle',
              lastTickTime: null,
              goalMetNotified: false
          });
      }
      setIsEditing(prev => !prev);
  }

  const handleToggle = () => {
    if (isEditing || state.status === 'finished') return;

    setState(prev => {
        const now = Date.now();
        if (prev.status === 'running') { // Pause
            return { ...prev, status: 'paused', lastTickTime: now };
        } else { // Start or Resume
            return { ...prev, status: 'running', lastTickTime: now };
        }
    });
  };

  const handleReset = () => {
    setState({
      totalBlockMs: inputs.totalBlockMinutes * 60000,
      goalStudyMs: inputs.goalStudyMinutes * 60000,
      prize: inputs.prize,
      studiedMs: 0,
      freeTimeUsedMs: 0,
      status: 'idle',
      lastTickTime: null,
      goalMetNotified: false,
    });
    if (!isEditing) {
      setIsEditing(true);
    }
  };
  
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
