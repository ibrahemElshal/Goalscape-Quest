// src/app/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { generateMotivationalQuote } from '@/ai/flows/motivational-quote';
import type { Quote } from '@/services/quote';
import { GoalList } from '@/components/goal-list';
import { AddGoalForm } from '@/components/add-goal-form';
import { Timer } from '@/components/timer';
import { Stopwatch } from '@/components/stopwatch'; // Import Stopwatch
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Moon, Sun, CheckCircle, Circle, TimerIcon, Star, Award } from 'lucide-react'; // Removed StopwatchIcon, using TimerIcon for both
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
    if (typeof window === 'undefined' || !isMounted) {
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
  }, [isMounted]); // Add isMounted dependency

  // Update localStorage whenever goals change
  useEffect(() => {
    if (typeof window === 'undefined' || !isMounted) {
      return;
    }
    try {
      localStorage.setItem('goals', JSON.stringify(goals));
      updateProgress(goals, completedGoals);
    } catch (error) {
       console.error("Error saving goals to localStorage:", error);
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals, isMounted]); // Add isMounted dependency

  // Update localStorage whenever completed goals change
  useEffect(() => {
    if (typeof window === 'undefined' || !isMounted) {
      return;
    }
    try {
      localStorage.setItem('completedGoals', JSON.stringify(completedGoals));
      updateProgress(goals, completedGoals);
    } catch (error) {
       console.error("Error saving completed goals to localStorage:", error);
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedGoals, isMounted]); // Add isMounted dependency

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
      // Set a default quote in case of error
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

    // Function to count items (goals or subtasks)
    const countItems = (goalList: Goal[]) => {
        goalList.forEach(goal => {
            if (goal.subtasks && goal.subtasks.length > 0) {
                totalItems += goal.subtasks.length;
                completedItems += goal.subtasks.filter(st => st.completed).length;
            } else {
                totalItems += 1;
                // Check if the goal exists in the completed list to mark it as completed for progress
                 if (currentCompletedGoals.some(cg => cg.id === goal.id) || (goal.completed && !goal.subtasks?.length)) { // Goal itself is complete OR it's in the completed list
                    completedItems += 1;
                }
            }
        });
    };

    // Count items from active goals first
    countItems(currentGoals);

    // Count items from completed goals (they contribute 100% to completion)
    currentCompletedGoals.forEach(goal => {
        if (goal.subtasks && goal.subtasks.length > 0) {
            totalItems += goal.subtasks.length;
            completedItems += goal.subtasks.length; // All subtasks are completed
        } else {
            totalItems += 1;
            completedItems += 1; // Goal is completed
        }
    });


    if (totalItems === 0) {
      setProgress(0);
    } else {
       // Ensure progress is between 0 and 100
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

    // Find the goal in the 'today' list
    const todayGoal = goals.find((goal) => goal.id === id);
    if (todayGoal) {
      goalToMove = { ...todayGoal };
      sourceListType = 'today';
    } else {
      // Find the goal in the 'completed' list
      const completedGoal = completedGoals.find((goal) => goal.id === id);
      if (completedGoal) {
        goalToMove = { ...completedGoal };
        sourceListType = 'completed';
      }
    }

    // If goal not found, exit
    if (!goalToMove || !sourceListType) return;

    // Determine the new completion status
    const isCompleting = sourceListType === 'today';
    goalToMove.completed = isCompleting;

    // Mark all subtasks as completed/incomplete based on the parent goal's new status
    if (goalToMove.subtasks) {
      goalToMove.subtasks = goalToMove.subtasks.map(st => ({ ...st, completed: isCompleting }));
    }

    // Move the goal between lists
    if (isCompleting) {
      setGoals(prev => prev.filter((goal) => goal.id !== id));
      setCompletedGoals(prev => [goalToMove!, ...prev]); // Add to the top of completed
    } else {
      setCompletedGoals(prev => prev.filter((goal) => goal.id !== id));
      setGoals(prev => [goalToMove!, ...prev]); // Add to the top of today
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

     let parentGoalListType: 'today' | 'completed' | null = null;
     let parentGoal: Goal | undefined = goals.find(g => g.id === goalId);

     if (parentGoal) {
         parentGoalListType = 'today';
     } else {
         parentGoal = completedGoals.find(g => g.id === goalId);
         if (parentGoal) {
             parentGoalListType = 'completed';
         }
     }

     if (!parentGoal || !parentGoalListType) return; // Should not happen if called correctly

     // Update the parent goal
     const updatedParentGoal: Goal = {
         ...parentGoal,
         subtasks: [...(parentGoal.subtasks || []), newSubtask],
         completed: false // Adding a subtask makes the parent incomplete
     };

     if (parentGoalListType === 'today') {
         setGoals(prev => prev.map(g => g.id === goalId ? updatedParentGoal : g));
     } else {
         // Move from completed to today
         setCompletedGoals(prev => prev.filter(g => g.id !== goalId));
         setGoals(prev => [updatedParentGoal, ...prev]);
     }
 };


 const toggleSubtask = (goalId: string, subtaskId: string) => {
    let parentGoal: Goal | undefined;
    let parentListType: 'today' | 'completed' | undefined;

    // Find the parent goal and its list type
    parentGoal = goals.find(g => g.id === goalId);
    if (parentGoal) {
      parentListType = 'today';
    } else {
      parentGoal = completedGoals.find(g => g.id === goalId);
      if (parentGoal) {
        parentListType = 'completed';
      }
    }

    if (!parentGoal || !parentListType) return;

    // Update the specific subtask
    const updatedSubtasks = parentGoal.subtasks?.map(st =>
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    ) || [];

    // Check if all subtasks are now completed
    const allSubtasksCompleted = updatedSubtasks.length > 0 && updatedSubtasks.every(st => st.completed);

    // Create the updated goal object
    const updatedGoal: Goal = {
      ...parentGoal,
      subtasks: updatedSubtasks,
      completed: allSubtasksCompleted // Update parent completion status
    };

    // Update the state, potentially moving the goal between lists
    if (allSubtasksCompleted && parentListType === 'today') {
      // Move from today to completed
      setGoals(prev => prev.filter(g => g.id !== goalId));
      setCompletedGoals(prev => [updatedGoal, ...prev]);
    } else if (!allSubtasksCompleted && parentListType === 'completed') {
      // Move from completed to today
      setCompletedGoals(prev => prev.filter(g => g.id !== goalId));
      setGoals(prev => [updatedGoal, ...prev]);
    } else {
      // Update the goal within its current list
      if (parentListType === 'today') {
        setGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g));
      } else {
        setCompletedGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g));
      }
    }
};


 const deleteSubtask = (goalId: string, subtaskId: string) => {
      let parentGoal: Goal | undefined;
      let parentListType: 'today' | 'completed' | undefined;

     // Find the parent goal and its list type
     parentGoal = goals.find(g => g.id === goalId);
     if (parentGoal) {
       parentListType = 'today';
     } else {
       parentGoal = completedGoals.find(g => g.id === goalId);
       if (parentGoal) {
         parentListType = 'completed';
       }
     }

     if (!parentGoal || !parentListType) return;

     // Filter out the subtask to be deleted
     const updatedSubtasks = parentGoal.subtasks?.filter(st => st.id !== subtaskId) || [];
     const hasRemainingSubtasks = updatedSubtasks.length > 0;

     // Determine the parent's new completion status
     // If no subtasks remain, keep the original 'completed' status (or false if it was only completed due to subtasks).
     // If subtasks remain, check if all remaining are completed.
     const allRemainingSubtasksCompleted = hasRemainingSubtasks && updatedSubtasks.every(st => st.completed);
     const newParentCompletedStatus = hasRemainingSubtasks ? allRemainingSubtasksCompleted : (parentGoal.subtasks?.length === 1 ? false : parentGoal.completed); // Special case: if deleting the last subtask, parent becomes incomplete unless it was *already* marked complete independently

     const updatedGoal: Goal = {
         ...parentGoal,
         subtasks: updatedSubtasks,
         completed: newParentCompletedStatus
     };

     // Update state, potentially moving the goal
     if (newParentCompletedStatus && parentListType === 'today') {
       // Move from today to completed
       setGoals(prev => prev.filter(g => g.id !== goalId));
       setCompletedGoals(prev => [updatedGoal, ...prev]);
     } else if (!newParentCompletedStatus && parentListType === 'completed') {
       // Move from completed to today
       setCompletedGoals(prev => prev.filter(g => g.id !== goalId));
       setGoals(prev => [updatedGoal, ...prev]);
     } else {
       // Update within the current list
       if (parentListType === 'today') {
         setGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g));
       } else {
         setCompletedGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g));
       }
     }
 };


 const editSubtask = (goalId: string, subtaskId: string, newText: string) => {
     const updateGoalList = (list: Goal[]) => list.map(goal => {
         if (goal.id === goalId) {
             const updatedSubtasks = goal.subtasks?.map(st =>
                 st.id === subtaskId ? { ...st, text: newText } : st
             ) || [];
             return { ...goal, subtasks: updatedSubtasks };
         }
         return goal;
     });

     setGoals(prevGoals => updateGoalList(prevGoals));
     setCompletedGoals(prevCompleted => updateGoalList(prevCompleted));
 };

  // --- Daily reset actions ---
  const handleReviewGoals = () => {
    // Move completed goals back to today's list, marking them and their subtasks as incomplete
    const goalsToReview = completedGoals.map(goal => ({
      ...goal,
      completed: false, // Mark parent as incomplete
      subtasks: goal.subtasks?.map(st => ({...st, completed: false })) // Mark subtasks as incomplete
    }));
    setGoals(prevGoals => [...goalsToReview, ...prevGoals]); // Add reviewed goals to the top of today's list
    setCompletedGoals([]); // Clear completed list
    setShowResetDialog(false);
    if (typeof window !== 'undefined') {
        localStorage.setItem('lastVisitDate', new Date().toDateString());
    }
  };

  const handleClearGoals = () => {
    setCompletedGoals([]); // Just clear the completed list
    setShowResetDialog(false);
     if (typeof window !== 'undefined') {
        localStorage.setItem('lastVisitDate', new Date().toDateString());
    }
  };

  const handleKeepGoals = () => {
    // Do nothing to the lists, just close the dialog and update visit date
    setShowResetDialog(false);
     if (typeof window !== 'undefined') {
        localStorage.setItem('lastVisitDate', new Date().toDateString());
     }
  };

  // Conditionally render theme toggle icon only on client-side after mount
   const renderThemeToggle = () => {
    if (!isMounted) {
      // Return a placeholder or null during SSR and initial client render
      return <div className="h-5 w-5" />; // Placeholder to prevent layout shift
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

      {/* Time Management Section - Combined Timer and Stopwatch */}
       <div className="my-6 md:my-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {/* Timer Section */}
          <Card className="shadow-lg border-l-4 border-primary transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
                <TimerIcon className="h-6 w-6 text-primary animate-spin-slow" /> Focus Zone Timer
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Timer />
            </CardContent>
          </Card>

           {/* Stopwatch Section */}
          <Card className="shadow-lg border-l-4 border-secondary transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
                   {/* Use TimerIcon for Stopwatch as well */}
                  <TimerIcon className="h-6 w-6 text-secondary-foreground" /> Free Run Stopwatch
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Stopwatch />
              </CardContent>
            </Card>
        </div>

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
               onAddSubtask={addSubtask} // Pass addSubtask here as well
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
