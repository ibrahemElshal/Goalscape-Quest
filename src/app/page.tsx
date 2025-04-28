'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { generateMotivationalQuote } from '@/ai/flows/motivational-quote';
import type { Quote } from '@/services/quote';
import { GoalList } from '@/components/goal-list';
import { AddGoalForm } from '@/components/add-goal-form';
import { Timer } from '@/components/timer'; // Import the Timer component
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Moon, Sun, CheckCircle, Circle, TimerIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { DailyResetDialog } from '@/components/daily-reset-dialog';
import type { Goal, Subtask } from '@/types/goal';

export default function Home() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [completedGoals, setCompletedGoals] = useState<Goal[]>([]);
  const [motivationalQuote, setMotivationalQuote] = useState<Quote | null>(
    null
  );
  const [isLoadingQuote, setIsLoadingQuote] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [isMounted, setIsMounted] = useState(false); // State to track component mount
  // Removed lastVisitDate state as it's only used locally in useEffect
  const { theme, setTheme } = useTheme();

  // Handle mounting state for hydration fix
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Load data from localStorage on initial render
  useEffect(() => {
    const storedGoals = localStorage.getItem('goals');
    const storedCompletedGoals = localStorage.getItem('completedGoals');
    const storedLastVisit = localStorage.getItem('lastVisitDate');
    const storedQuote = localStorage.getItem('dailyQuote');
    const storedQuoteDate = localStorage.getItem('quoteDate');

    let loadedGoals: Goal[] = [];
    let loadedCompletedGoals: Goal[] = [];

    if (storedGoals) {
      loadedGoals = JSON.parse(storedGoals);
      setGoals(loadedGoals);
    }
    if (storedCompletedGoals) {
       loadedCompletedGoals = JSON.parse(storedCompletedGoals);
      setCompletedGoals(loadedCompletedGoals);
    }
    // Initialize progress based on loaded goals
    updateProgress(loadedGoals, loadedCompletedGoals);


    const today = new Date().toDateString();

    // Check for daily reset
    if (storedLastVisit && storedLastVisit !== today) {
      setShowResetDialog(true);
    } else {
      // Only update lastVisitDate if it's not the first visit of the day
      // Or if it's the very first visit ever
       if (!storedLastVisit || storedLastVisit === today) {
         localStorage.setItem('lastVisitDate', today);
       }
    }


    // Fetch or load quote
    if (storedQuote && storedQuoteDate === today) {
      setMotivationalQuote(JSON.parse(storedQuote));
      setIsLoadingQuote(false);
    } else {
      fetchQuote();
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array ensures this runs only once on mount

  // Update localStorage whenever goals change
  useEffect(() => {
    localStorage.setItem('goals', JSON.stringify(goals));
    updateProgress(goals, completedGoals);
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals]);

  // Update localStorage whenever completed goals change
  useEffect(() => {
    localStorage.setItem('completedGoals', JSON.stringify(completedGoals));
    updateProgress(goals, completedGoals);
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedGoals]);

  // Fetch motivational quote
  const fetchQuote = useCallback(async () => {
    setIsLoadingQuote(true);
    try {
      const result = await generateMotivationalQuote({});
      if (result?.quote) {
        setMotivationalQuote(result.quote);
        localStorage.setItem('dailyQuote', JSON.stringify(result.quote));
        localStorage.setItem('quoteDate', new Date().toDateString());
      } else {
         throw new Error("No quote returned");
      }
    } catch (error) {
      console.error('Error fetching motivational quote:', error);
      // Use a default quote in case of error
      setMotivationalQuote({
        text: 'Keep pushing forward!',
        author: 'Goalscape',
      });
    } finally {
      setIsLoadingQuote(false);
    }
  }, []);

  // Update progress bar
  const updateProgress = useCallback((currentGoals: Goal[], currentCompletedGoals: Goal[]) => {
    let totalItems = 0;
    let completedItems = 0;

    const countItems = (goalList: Goal[], countCompleted: boolean = false) => {
      goalList.forEach(goal => {
        if (goal.subtasks && goal.subtasks.length > 0) {
          totalItems += goal.subtasks.length;
          if(countCompleted) {
             completedItems += goal.subtasks.filter(st => st.completed).length;
          }
        } else {
          totalItems += 1;
           if(countCompleted && goal.completed) {
             completedItems += 1;
           }
        }
      });
    };

    countItems(currentGoals);
    countItems(currentCompletedGoals, true); // Count completed items only from the completed list

    // Recalculate completed items across both lists based on actual status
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
       const newProgress = Math.round((completedItems / totalItems) * 100);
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
    let sourceList: 'today' | 'completed';

    // Find goal in today's list
    const todayIndex = goals.findIndex((goal) => goal.id === id);
    if (todayIndex !== -1) {
      goalToMove = { ...goals[todayIndex] };
      sourceList = 'today';
    } else {
      // Find goal in completed list
      const completedIndex = completedGoals.findIndex((goal) => goal.id === id);
      if (completedIndex !== -1) {
        goalToMove = { ...completedGoals[completedIndex] };
        sourceList = 'completed';
      }
    }

    if (!goalToMove) return; // Goal not found

    const isCompleting = sourceList === 'today';
    goalToMove.completed = isCompleting;

    // Toggle all subtasks based on parent goal's new status
    if (goalToMove.subtasks) {
      goalToMove.subtasks = goalToMove.subtasks.map(st => ({ ...st, completed: isCompleting }));
    }

    if (isCompleting) {
      // Move from today to completed
      setGoals(prev => prev.filter((goal) => goal.id !== id));
      setCompletedGoals(prev => [goalToMove!, ...prev]);
    } else {
      // Move from completed to today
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
             // Add the new subtask
             const updatedSubtasks = [...(goal.subtasks || []), newSubtask];
             // If adding the first subtask, mark parent as incomplete
             // Ensure parent is incomplete if it has open subtasks
            const parentCompleted = updatedSubtasks.length > 0 ? updatedSubtasks.every(st => st.completed) : goal.completed;
            return { ...goal, subtasks: updatedSubtasks, completed: parentCompleted };
         }
         return goal;
     };

     setGoals(prevGoals => prevGoals.map(updateGoalWithSubtask));
     setCompletedGoals(prevCompleted => prevCompleted.map(updateGoalWithSubtask));

     // Ensure parent goal is in the correct list after adding subtask
     const parentGoal = goals.find(g => g.id === goalId) || completedGoals.find(g => g.id === goalId);
     if (parentGoal && parentGoal.completed && parentGoal.subtasks?.some(st => !st.completed)) {
         // If parent was completed but now has an incomplete subtask, move it back to 'today'
         if (completedGoals.some(g => g.id === goalId)) {
             const goalToMove = completedGoals.find(g => g.id === goalId)!;
             goalToMove.completed = false; // Mark as incomplete
              goalToMove.subtasks = goalToMove.subtasks?.map(st => st.id === newSubtask.id ? newSubtask : st) ?? [newSubtask];

             setCompletedGoals(prev => prev.filter(g => g.id !== goalId));
             setGoals(prev => [goalToMove, ...prev]);
         }
     }
 };


 const toggleSubtask = (goalId: string, subtaskId: string) => {
    const updateGoal = (goal: Goal): Goal => {
        if (goal.id === goalId) {
            const updatedSubtasks = goal.subtasks?.map(st =>
                st.id === subtaskId ? { ...st, completed: !st.completed } : st
            ) || [];
            // Parent goal is complete only if ALL subtasks are complete
            const allSubtasksCompleted = updatedSubtasks.every(st => st.completed);
            return { ...goal, subtasks: updatedSubtasks, completed: allSubtasksCompleted };
        }
        return goal;
    };

    // Apply the update to both lists first
    const updatedGoals = goals.map(updateGoal);
    const updatedCompletedGoals = completedGoals.map(updateGoal);

    // Find the potentially affected goal
    let affectedGoal = updatedGoals.find(g => g.id === goalId) || updatedCompletedGoals.find(g => g.id === goalId);

    if (affectedGoal) {
        // Check if the goal needs to move list
        const isInTodayList = updatedGoals.some(g => g.id === goalId);

        if (affectedGoal.completed && isInTodayList) {
            // Move from today to completed
            setGoals(updatedGoals.filter(g => g.id !== goalId));
            setCompletedGoals(prev => [affectedGoal!, ...prev]);
        } else if (!affectedGoal.completed && !isInTodayList) {
            // Move from completed to today
            setCompletedGoals(updatedCompletedGoals.filter(g => g.id !== goalId));
            setGoals(prev => [affectedGoal!, ...prev]);
        } else {
            // Goal stays in its current list, just update state
            setGoals(updatedGoals);
            setCompletedGoals(updatedCompletedGoals);
        }
    } else {
       // If goal wasn't found (shouldn't happen), just update lists
       setGoals(updatedGoals);
       setCompletedGoals(updatedCompletedGoals);
    }
};


 const deleteSubtask = (goalId: string, subtaskId: string) => {
     const updateGoal = (goal: Goal): Goal => {
         if (goal.id === goalId) {
             const updatedSubtasks = goal.subtasks?.filter(st => st.id !== subtaskId) || [];
             // Recalculate parent completion status if necessary
             const parentCompleted = updatedSubtasks.length > 0
                ? updatedSubtasks.every(st => st.completed)
                : goal.completed; // Maintain original completion if no subtasks left
                // If removing the last subtask, parent completion depends on its original state OR if it was auto-completed
                const finalCompleted = updatedSubtasks.length === 0 ? (completedGoals.some(g => g.id === goalId)) : parentCompleted;

             return { ...goal, subtasks: updatedSubtasks, completed: finalCompleted };
         }
         return goal;
     };

     const updatedGoals = goals.map(updateGoal);
     const updatedCompletedGoals = completedGoals.map(updateGoal);

      // Find the potentially affected goal
     let affectedGoal = updatedGoals.find(g => g.id === goalId) || updatedCompletedGoals.find(g => g.id === goalId);

     if(affectedGoal) {
        const isInTodayList = updatedGoals.some(g => g.id === goalId);
        const hasRemainingSubtasks = affectedGoal.subtasks && affectedGoal.subtasks.length > 0;

        // If goal is complete AND has no subtasks left AND is in today list, move to completed
        if(affectedGoal.completed && !hasRemainingSubtasks && isInTodayList) {
             setGoals(updatedGoals.filter(g => g.id !== goalId));
             setCompletedGoals(prev => [affectedGoal!, ...prev]);
        }
        // If goal is incomplete AND has no subtasks left AND is in completed list, move to today (shouldn't normally happen unless manually moved before)
        else if (!affectedGoal.completed && !hasRemainingSubtasks && !isInTodayList) {
             setCompletedGoals(updatedCompletedGoals.filter(g => g.id !== goalId));
             setGoals(prev => [affectedGoal!, ...prev]);
        }
        // If goal becomes complete due to subtask deletion and is in today, move it
        else if (affectedGoal.completed && isInTodayList && hasRemainingSubtasks && affectedGoal.subtasks?.every(st => st.completed)) {
            setGoals(updatedGoals.filter(g => g.id !== goalId));
             setCompletedGoals(prev => [affectedGoal!, ...prev]);
        }
        // If goal becomes incomplete due to subtask deletion (shouldn't happen?) and is in completed, move it
         else if (!affectedGoal.completed && !isInTodayList && hasRemainingSubtasks) {
             setCompletedGoals(updatedCompletedGoals.filter(g => g.id !== goalId));
             setGoals(prev => [affectedGoal!, ...prev]);
         }
        else {
            // No list change needed, just update state
            setGoals(updatedGoals);
            setCompletedGoals(updatedCompletedGoals);
        }

     } else {
       setGoals(updatedGoals);
       setCompletedGoals(updatedCompletedGoals);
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
    // Move *all* completed goals back to today's list, marking them and their subtasks as incomplete
    const goalsToReview = completedGoals.map(goal => ({
      ...goal,
      completed: false,
      subtasks: goal.subtasks?.map(st => ({...st, completed: false }))
    }));
    setGoals(prevGoals => [...goalsToReview, ...prevGoals]);
    setCompletedGoals([]);
    setShowResetDialog(false);
    localStorage.setItem('lastVisitDate', new Date().toDateString()); // Update visit date
  };

  const handleClearGoals = () => {
    setCompletedGoals([]); // Only clear the completed list
    setShowResetDialog(false);
     localStorage.setItem('lastVisitDate', new Date().toDateString()); // Update visit date
  };

  const handleKeepGoals = () => {
    // Keep completed goals as they are
    setShowResetDialog(false);
     localStorage.setItem('lastVisitDate', new Date().toDateString()); // Update visit date
  };


  // Render null or a placeholder during server render / initial client render before mount
  const renderThemeToggle = () => {
    if (!isMounted) {
      return <div className="h-5 w-5" />; // Placeholder to prevent layout shift
    }
    return theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />;
  };


  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 bg-background text-foreground transition-colors duration-300">
      <header className="flex justify-between items-center mb-6 md:mb-10">
        <h1 className="text-3xl md:text-4xl font-bold text-primary">Goalscape</h1>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          aria-label="Toggle theme"
        >
           {renderThemeToggle()} {/* Use the conditional rendering function */}
        </Button>
      </header>

      <Card className="mb-6 md:mb-8 shadow-md transition-shadow duration-300 bg-card">
        <CardContent className="p-4 text-center text-card-foreground">
          {isLoadingQuote ? (
            <p className="italic text-muted-foreground">Loading quote...</p>
          ) : motivationalQuote ? (
            <>
              <p className="italic text-lg mb-1">"{motivationalQuote.text}"</p>
              {motivationalQuote.author && (
                <p className="text-sm text-muted-foreground">
                  - {motivationalQuote.author}
                </p>
              )}
            </>
          ) : (
             <p className="italic text-muted-foreground">Could not load quote.</p>
          )}
        </CardContent>
      </Card>

      <AddGoalForm onAddGoal={addGoal} />

      {/* Timer Section */}
      <Card className="my-6 md:my-8 shadow-md transition-shadow duration-300 bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-card-foreground">
            <TimerIcon className="h-5 w-5 text-accent" /> Focus Timer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Timer />
        </CardContent>
      </Card>

      <div className="mt-6 md:mt-8">
        <h2 className="text-xl font-semibold mb-2 text-secondary-foreground">Progress</h2>
        <Progress value={progress} className="w-full h-3 mb-4" />
        <p className="text-sm text-muted-foreground text-right">{progress}% Complete</p>
      </div>


      <div className="flex-grow mt-6 md:mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        <Card className="shadow-md transition-shadow duration-300 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-card-foreground">
              <Circle className="h-5 w-5 text-primary" /> Today's Goals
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
              <p className="text-muted-foreground italic text-center py-4">No goals for today yet. Add some!</p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-md transition-shadow duration-300 bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-card-foreground">
              {/* Use text-green-500 equivalent based on theme */}
              <CheckCircle className="h-5 w-5 text-[hsl(var(--chart-2))]" /> Completed Goals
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
              <p className="text-muted-foreground italic text-center py-4">No completed goals today.</p>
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
    </div>
  );
}
