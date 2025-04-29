'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { generateMotivationalQuote } from '@/ai/flows/motivational-quote';
import type { Quote } from '@/services/quote';
import { GoalList } from '@/components/goal-list';
import { AddGoalForm } from '@/components/add-goal-form';
import { Timer } from '@/components/timer';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Moon, Sun, CheckCircle, Circle, TimerIcon, Star, Award } from 'lucide-react'; // Added Award icon
import { useTheme } from 'next-themes';
import { DailyResetDialog } from '@/components/daily-reset-dialog';
import type { Goal, Subtask } from '@/types/goal';
import { cn } from '@/lib/utils';

export default function Home() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [completedGoals, setCompletedGoals] = useState<Goal[]>([]);
  const [motivationalQuote, setMotivationalQuote] = useState<Quote | null>(
    null
  );
  const [isLoadingQuote, setIsLoadingQuote] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Load data from localStorage on initial render
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const storedGoals = localStorage.getItem('goals');
    const storedCompletedGoals = localStorage.getItem('completedGoals');
    const storedLastVisit = localStorage.getItem('lastVisitDate');
    const storedQuote = localStorage.getItem('dailyQuote');
    const storedQuoteDate = localStorage.getItem('quoteDate');

    let loadedGoals: Goal[] = [];
    let loadedCompletedGoals: Goal[] = [];

    try {
      if (storedGoals) {
        loadedGoals = JSON.parse(storedGoals);
        setGoals(loadedGoals);
      }
      if (storedCompletedGoals) {
         loadedCompletedGoals = JSON.parse(storedCompletedGoals);
        setCompletedGoals(loadedCompletedGoals);
      }
    } catch (error) {
        console.error("Error parsing goals from localStorage:", error);
        localStorage.removeItem('goals');
        localStorage.removeItem('completedGoals');
    }
    updateProgress(loadedGoals, loadedCompletedGoals);

    const today = new Date().toDateString();

    if (storedLastVisit && storedLastVisit !== today) {
      setShowResetDialog(true);
    } else {
       if (!storedLastVisit || storedLastVisit === today) {
         localStorage.setItem('lastVisitDate', today);
       }
    }

    let parsedQuote: Quote | null = null;
    try {
        if (storedQuote && storedQuoteDate === today) {
           parsedQuote = JSON.parse(storedQuote);
        }
    } catch (error) {
        console.error("Error parsing quote from localStorage:", error);
        localStorage.removeItem('dailyQuote');
        localStorage.removeItem('quoteDate');
    }

    if (parsedQuote) {
      setMotivationalQuote(parsedQuote);
      setIsLoadingQuote(false);
    } else {
      fetchQuote();
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update localStorage whenever goals change
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      localStorage.setItem('goals', JSON.stringify(goals));
      updateProgress(goals, completedGoals);
    } catch (error) {
       console.error("Error saving goals to localStorage:", error);
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals]);

  // Update localStorage whenever completed goals change
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      localStorage.setItem('completedGoals', JSON.stringify(completedGoals));
      updateProgress(goals, completedGoals);
    } catch (error) {
       console.error("Error saving completed goals to localStorage:", error);
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedGoals]);

  const fetchQuote = useCallback(async () => {
    setIsLoadingQuote(true);
    try {
      const result = await generateMotivationalQuote({});
      if (result?.quote) {
        setMotivationalQuote(result.quote);
        if (typeof window !== 'undefined') {
          localStorage.setItem('dailyQuote', JSON.stringify(result.quote));
          localStorage.setItem('quoteDate', new Date().toDateString());
        }
      } else {
         throw new Error("No quote returned");
      }
    } catch (error) {
      console.error('Error fetching motivational quote:', error);
      setMotivationalQuote({
        text: 'Keep pushing forward!',
        author: 'Goalscape',
      });
    } finally {
      setIsLoadingQuote(false);
    }
  }, []);

  const updateProgress = useCallback((currentGoals: Goal[], currentCompletedGoals: Goal[]) => {
    let totalItems = 0;
    let completedItems = 0;

    const countItems = (goalList: Goal[], countCompleted: boolean = false) => {
      goalList.forEach(goal => {
        if (goal.subtasks && goal.subtasks.length > 0) {
          totalItems += goal.subtasks.length;
          if (countCompleted) {
             completedItems += goal.subtasks.filter(st => st.completed).length;
          }
        } else {
          totalItems += 1;
           if (countCompleted && goal.completed) {
             completedItems += 1;
           }
        }
      });
    };

    countItems(currentGoals);
    countItems(currentCompletedGoals, true);

    completedItems = 0;
     [...currentGoals, ...currentCompletedGoals].forEach(goal => {
        if (goal.subtasks && goal.subtasks.length > 0) {
          completedItems += goal.subtasks.filter(st => st.completed).length;
        } else if (goal.completed) {
          completedItems += 1;
        }
      });

    if (totalItems === 0) {
      setProgress(0);
    } else {
       const newProgress = Math.min(100, Math.max(0, Math.round((completedItems / totalItems) * 100)));
       setProgress(newProgress);
    }

  }, []);


  // --- Goal Management Functions ---
  const addGoal = (text: string) => {
    const newGoal: Goal = {
      id: Date.now().toString(),
      text,
      completed: false,
      subtasks: [],
    };
    setGoals(prevGoals => [newGoal, ...prevGoals]);
  };

 const toggleGoal = (id: string) => {
    let goalToMove: Goal | undefined;
    let sourceListType: 'today' | 'completed' | undefined;

    const todayGoal = goals.find((goal) => goal.id === id);
    if (todayGoal) {
      goalToMove = { ...todayGoal };
      sourceListType = 'today';
    } else {
      const completedGoal = completedGoals.find((goal) => goal.id === id);
      if (completedGoal) {
        goalToMove = { ...completedGoal };
        sourceListType = 'completed';
      }
    }

    if (!goalToMove || !sourceListType) return;

    const isCompleting = sourceListType === 'today';
    goalToMove.completed = isCompleting;

    if (goalToMove.subtasks) {
      goalToMove.subtasks = goalToMove.subtasks.map(st => ({ ...st, completed: isCompleting }));
    }

    if (isCompleting) {
      setGoals(prev => prev.filter((goal) => goal.id !== id));
      setCompletedGoals(prev => [goalToMove!, ...prev]);
    } else {
      setCompletedGoals(prev => prev.filter((goal) => goal.id !== id));
      setGoals(prev => [goalToMove!, ...prev]);
    }
  };

  const deleteGoal = (id: string, listType: 'today' | 'completed') => {
    if (listType === 'today') {
      setGoals(prevGoals => prevGoals.filter((goal) => goal.id !== id));
    } else {
      setCompletedGoals(prevCompletedGoals => prevCompletedGoals.filter((goal) => goal.id !== id));
    }
  };

  const editGoal = (id: string, newText: string, listType: 'today' | 'completed') => {
     const updateList = (list: Goal[]) =>
      list.map((goal) =>
        goal.id === id ? { ...goal, text: newText } : goal
      );

    if (listType === 'today') {
      setGoals(updateList);
    } else {
       setCompletedGoals(updateList);
    }
  };

  // --- Subtask Management Functions ---
  const addSubtask = (goalId: string, text: string) => {
     const newSubtask: Subtask = { id: Date.now().toString(), text, completed: false };

     const updateGoalWithSubtask = (goal: Goal): Goal => {
         if (goal.id === goalId) {
             const updatedSubtasks = [...(goal.subtasks || []), newSubtask];
             const parentCompleted = false;
             return { ...goal, subtasks: updatedSubtasks, completed: parentCompleted };
         }
         return goal;
     };

     const updatedGoals = goals.map(updateGoalWithSubtask);
     const updatedCompletedGoals = completedGoals.map(updateGoalWithSubtask);

     let parentGoal = updatedGoals.find(g => g.id === goalId);
     const parentWasInCompleted = completedGoals.some(g => g.id === goalId);

     if (parentWasInCompleted && parentGoal) {
         setCompletedGoals(updatedCompletedGoals.filter(g => g.id !== goalId));
         setGoals([parentGoal, ...updatedGoals.filter(g => g.id !== goalId)]);
     } else {
         setGoals(updatedGoals);
         setCompletedGoals(updatedCompletedGoals);
     }
 };

 const toggleSubtask = (goalId: string, subtaskId: string) => {
    let affectedGoal: Goal | undefined;
    let wasInTodayList = false;

    const updateGoal = (goal: Goal): Goal => {
        if (goal.id === goalId) {
            const updatedSubtasks = goal.subtasks?.map(st =>
                st.id === subtaskId ? { ...st, completed: !st.completed } : st
            ) || [];
            const allSubtasksCompleted = updatedSubtasks.every(st => st.completed);
            affectedGoal = { ...goal, subtasks: updatedSubtasks, completed: allSubtasksCompleted };
            return affectedGoal;
        }
        return goal;
    };

    if (goals.some(g => g.id === goalId)) {
        wasInTodayList = true;
        setGoals(prevGoals => prevGoals.map(updateGoal));
    } else if (completedGoals.some(g => g.id === goalId)) {
        wasInTodayList = false;
        setCompletedGoals(prevCompleted => prevCompleted.map(updateGoal));
    } else {
        return;
    }

    const currentGoals = goals.map(g => g.id === goalId ? updateGoal(g) : g);
    const currentCompletedGoals = completedGoals.map(g => g.id === goalId ? updateGoal(g) : g);
    affectedGoal = currentGoals.find(g => g.id === goalId) || currentCompletedGoals.find(g => g.id === goalId);

    if (affectedGoal) {
        const shouldBeInTodayList = !affectedGoal.completed;

        if (shouldBeInTodayList && !wasInTodayList) {
            setCompletedGoals(currentCompletedGoals.filter(g => g.id !== goalId));
            setGoals(prev => [affectedGoal!, ...prev.filter(g => g.id !== goalId)]);
        } else if (!shouldBeInTodayList && wasInTodayList) {
            setGoals(currentGoals.filter(g => g.id !== goalId));
            setCompletedGoals(prev => [affectedGoal!, ...prev.filter(g => g.id !== goalId)]);
        } else {
           if (wasInTodayList) {
               setGoals(currentGoals);
           } else {
               setCompletedGoals(currentCompletedGoals);
           }
        }
    }
};

 const deleteSubtask = (goalId: string, subtaskId: string) => {
      let affectedGoal: Goal | undefined;
      let wasInTodayList = false;

     const updateGoal = (goal: Goal): Goal => {
         if (goal.id === goalId) {
             const updatedSubtasks = goal.subtasks?.filter(st => st.id !== subtaskId) || [];
             const hasSubtasks = updatedSubtasks.length > 0;
             const allRemainingSubtasksCompleted = hasSubtasks ? updatedSubtasks.every(st => st.completed) : false;
             const parentCompleted = hasSubtasks ? allRemainingSubtasksCompleted : goal.completed;

             affectedGoal = { ...goal, subtasks: updatedSubtasks, completed: parentCompleted };
             return affectedGoal;
         }
         return goal;
     };

    if (goals.some(g => g.id === goalId)) {
        wasInTodayList = true;
        setGoals(prevGoals => prevGoals.map(updateGoal));
    } else if (completedGoals.some(g => g.id === goalId)) {
        wasInTodayList = false;
        setCompletedGoals(prevCompleted => prevCompleted.map(updateGoal));
    } else {
        return;
    }

    const currentGoals = goals.map(g => g.id === goalId ? updateGoal(g) : g);
    const currentCompletedGoals = completedGoals.map(g => g.id === goalId ? updateGoal(g) : g);
    affectedGoal = currentGoals.find(g => g.id === goalId) || currentCompletedGoals.find(g => g.id === goalId);

     if (affectedGoal) {
        const hasSubtasks = affectedGoal.subtasks && affectedGoal.subtasks.length > 0;
        const isNowComplete = hasSubtasks && affectedGoal.subtasks.every(st => st.completed);
        affectedGoal.completed = isNowComplete;

        const shouldBeInTodayList = !affectedGoal.completed;

        if (shouldBeInTodayList && !wasInTodayList) {
            setCompletedGoals(currentCompletedGoals.filter(g => g.id !== goalId));
            setGoals(prev => [affectedGoal!, ...prev.filter(g => g.id !== goalId)]);
        } else if (!shouldBeInTodayList && wasInTodayList) {
             setGoals(currentGoals.filter(g => g.id !== goalId));
             setCompletedGoals(prev => [affectedGoal!, ...prev.filter(g => g.id !== goalId)]);
        } else {
           if (wasInTodayList) {
               setGoals(currentGoals);
           } else {
               setCompletedGoals(currentCompletedGoals);
           }
        }
     }
 };

 const editSubtask = (goalId: string, subtaskId: string, newText: string) => {
     const updateGoal = (goal: Goal): Goal => {
         if (goal.id === goalId) {
             const updatedSubtasks = goal.subtasks?.map(st =>
                 st.id === subtaskId ? { ...st, text: newText } : st
             ) || [];
             return { ...goal, subtasks: updatedSubtasks };
         }
         return goal;
     };
     setGoals(prevGoals => prevGoals.map(updateGoal));
     setCompletedGoals(prevCompleted => prevCompleted.map(updateGoal));
 };

  // --- Daily reset actions ---
  const handleReviewGoals = () => {
    const goalsToReview = completedGoals.map(goal => ({
      ...goal,
      completed: false,
      subtasks: goal.subtasks?.map(st => ({...st, completed: false }))
    }));
    setGoals(prevGoals => [...goalsToReview, ...prevGoals]);
    setCompletedGoals([]);
    setShowResetDialog(false);
    if (typeof window !== 'undefined') {
        localStorage.setItem('lastVisitDate', new Date().toDateString());
    }
  };

  const handleClearGoals = () => {
    setCompletedGoals([]);
    setShowResetDialog(false);
     if (typeof window !== 'undefined') {
        localStorage.setItem('lastVisitDate', new Date().toDateString());
    }
  };

  const handleKeepGoals = () => {
    setShowResetDialog(false);
     if (typeof window !== 'undefined') {
        localStorage.setItem('lastVisitDate', new Date().toDateString());
     }
  };

  const renderThemeToggle = () => {
    if (!isMounted) {
      return <div className="h-5 w-5" />;
    }
    return theme === 'light' ? <Moon className="h-5 w-5 text-accent" /> : <Sun className="h-5 w-5 text-accent" />;
  };

  // Calculate progress bar color based on percentage
  const getProgressBarColor = (value: number): string => {
    if (value < 33) return 'bg-destructive'; // Red
    if (value < 66) return 'bg-[hsl(var(--warning))]'; // Orange/Yellow
    return 'bg-[hsl(var(--success))]'; // Green
  };


  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 bg-gradient-to-br from-background to-secondary text-foreground transition-colors duration-300">
      {/* Header with a slightly bolder look */}
      <header className="flex justify-between items-center mb-6 md:mb-10 border-b-2 border-primary pb-3">
        <h1 className="text-3xl md:text-4xl font-extrabold text-primary tracking-tight flex items-center gap-2">
          <Star className="h-6 w-6 text-accent animate-pulse" /> Goalscape Quest
        </h1>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          aria-label="Toggle theme"
          className="rounded-full hover:bg-accent/20 transition-colors"
        >
           {renderThemeToggle()}
        </Button>
      </header>

      {/* Motivational Quote Card - Styled like a notification/quest update */}
      <Card className="mb-6 md:mb-8 shadow-lg border-l-4 border-accent transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
        <CardContent className="p-4 text-center text-card-foreground">
          {isLoadingQuote ? (
            <p className="italic text-muted-foreground animate-pulse">Fetching inspiration...</p>
          ) : motivationalQuote ? (
            <>
              <p className="italic text-lg mb-1 font-medium">"{motivationalQuote.text}"</p>
              {motivationalQuote.author && (
                <p className="text-sm text-muted-foreground font-semibold">
                  - {motivationalQuote.author}
                </p>
              )}
            </>
          ) : (
             <p className="italic text-muted-foreground">Could not load quote.</p>
          )}
        </CardContent>
      </Card>

      {/* Add Goal Form - More engaging input */}
      <AddGoalForm onAddGoal={addGoal} />

      {/* Timer Section - Styled like a power-up or ability cooldown */}
      <Card className="my-6 md:my-8 shadow-lg border-l-4 border-primary transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
            <TimerIcon className="h-6 w-6 text-primary animate-spin-slow" /> Focus Zone Timer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Timer />
        </CardContent>
      </Card>

      {/* Progress Section - Styled like an XP bar */}
       <div className="mt-6 md:mt-8 p-4 bg-card rounded-lg shadow-md border border-border">
           <h2 className="text-xl font-semibold mb-3 text-secondary-foreground flex items-center gap-2">
             <Award className="h-5 w-5 text-accent" /> Daily Quest Progress
           </h2>
           <div className="flex items-center gap-4">
             <Progress
                value={progress}
                className="w-full h-4 bg-muted rounded-full overflow-hidden border border-border"
                indicatorClassName={cn("transition-all duration-500 ease-out", getProgressBarColor(progress))}
             />
             <span className="text-lg font-bold text-primary tabular-nums">{progress}%</span>
           </div>
       </div>


      {/* Goal Lists - Styled like quest logs */}
      <div className="flex-grow mt-6 md:mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        {/* Today's Goals Card */}
        <Card className="shadow-lg border-l-4 border-primary transition-shadow duration-300 bg-card transform hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
              <Circle className="h-5 w-5 text-primary animate-pulse" /> Active Quests (Today)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <GoalList
              goals={goals}
              onToggleGoal={toggleGoal}
              onDeleteGoal={(id) => deleteGoal(id, 'today')}
              onEditGoal={(id, text) => editGoal(id, text, 'today')}
              onAddSubtask={addSubtask}
              onToggleSubtask={toggleSubtask}
              onDeleteSubtask={deleteSubtask}
              onEditSubtask={editSubtask}
              listType="today"
            />
             {goals.length === 0 && (
              <p className="text-muted-foreground italic text-center py-4">No active quests. Add a new challenge!</p>
            )}
          </CardContent>
        </Card>

        {/* Completed Goals Card */}
        <Card className="shadow-lg border-l-4 border-[hsl(var(--success))] transition-shadow duration-300 bg-card transform hover:-translate-y-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
              <CheckCircle className="h-5 w-5 text-[hsl(var(--success))]" /> Completed Quests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <GoalList
              goals={completedGoals}
              onToggleGoal={toggleGoal}
              onDeleteGoal={(id) => deleteGoal(id, 'completed')}
               onEditGoal={(id, text) => editGoal(id, text, 'completed')}
               onAddSubtask={addSubtask}
               onToggleSubtask={toggleSubtask}
               onDeleteSubtask={deleteSubtask}
               onEditSubtask={editSubtask}
              listType="completed"
            />
             {completedGoals.length === 0 && (
              <p className="text-muted-foreground italic text-center py-4">No quests completed yet today.</p>
            )}
          </CardContent>
        </Card>
      </div>

       <DailyResetDialog
        isOpen={showResetDialog}
        onReview={handleReviewGoals}
        onClear={handleClearGoals}
        onKeep={handleKeepGoals}
      />

      {/* Add subtle animation styles */}
       <style jsx>{`
         @keyframes spin-slow {
           from { transform: rotate(0deg); }
           to { transform: rotate(360deg); }
         }
         .animate-spin-slow {
           animation: spin-slow 5s linear infinite;
         }
         @keyframes pulse {
           0%, 100% { opacity: 1; transform: scale(1); }
           50% { opacity: 0.7; transform: scale(1.1); }
         }
         .animate-pulse {
            animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
         }
       `}</style>
    </div>
  );
}
