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
    // Guard against running localStorage logic on the server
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
        // Optionally clear corrupted data
        localStorage.removeItem('goals');
        localStorage.removeItem('completedGoals');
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
  }, []); // Empty dependency array ensures this runs only once on mount

  // Update localStorage whenever goals change
  useEffect(() => {
     // Guard against running localStorage logic on the server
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
     // Guard against running localStorage logic on the server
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

  // Fetch motivational quote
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
          // Only count completed subtasks if specified (for the completed list)
          if (countCompleted) {
             completedItems += goal.subtasks.filter(st => st.completed).length;
          }
        } else {
          totalItems += 1;
           // Only count completed goals if specified (for the completed list)
           if (countCompleted && goal.completed) {
             completedItems += 1;
           }
        }
      });
    };

    countItems(currentGoals); // Count all items in today's list
    countItems(currentCompletedGoals, true); // Count all items in completed list, marking completed ones


    // Recalculate completed items across *both* lists based on *actual* completion status
    // This ensures progress reflects toggling items back and forth.
    completedItems = 0;
     [...currentGoals, ...currentCompletedGoals].forEach(goal => {
        if (goal.subtasks && goal.subtasks.length > 0) {
          // Count completed subtasks regardless of which list the parent is in
          completedItems += goal.subtasks.filter(st => st.completed).length;
        } else if (goal.completed) {
           // Count completed parent goals (without subtasks) regardless of which list they are in
          completedItems += 1;
        }
      });


    if (totalItems === 0) {
      setProgress(0);
    } else {
       // Ensure progress is between 0 and 100
       const newProgress = Math.min(100, Math.max(0, Math.round((completedItems / totalItems) * 100)));
       setProgress(newProgress);
    }

  }, []); // Removed completedGoals from dependency list as it's passed directly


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

    // Find goal in today's list
    const todayGoal = goals.find((goal) => goal.id === id);
    if (todayGoal) {
      goalToMove = { ...todayGoal };
      sourceListType = 'today';
    } else {
      // Find goal in completed list
      const completedGoal = completedGoals.find((goal) => goal.id === id);
      if (completedGoal) {
        goalToMove = { ...completedGoal };
        sourceListType = 'completed';
      }
    }

    if (!goalToMove || !sourceListType) return; // Goal not found

    const isCompleting = sourceListType === 'today';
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
             const updatedSubtasks = [...(goal.subtasks || []), newSubtask];
             // Parent is now incomplete because a new (incomplete) subtask was added
             const parentCompleted = false;
             return { ...goal, subtasks: updatedSubtasks, completed: parentCompleted };
         }
         return goal;
     };

     // Update goals in both potential lists
     const updatedGoals = goals.map(updateGoalWithSubtask);
     const updatedCompletedGoals = completedGoals.map(updateGoalWithSubtask);

     // Find the parent goal in either list *after* update attempt
     let parentGoal = updatedGoals.find(g => g.id === goalId);
     const parentWasInCompleted = completedGoals.some(g => g.id === goalId);

     if (parentWasInCompleted && parentGoal) {
         // If the parent was in the completed list, it must move to the today list
         setCompletedGoals(updatedCompletedGoals.filter(g => g.id !== goalId));
         setGoals([parentGoal, ...updatedGoals.filter(g => g.id !== goalId)]);
     } else {
         // Otherwise, just update the lists state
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
            // Parent goal is complete only if ALL subtasks are complete
            const allSubtasksCompleted = updatedSubtasks.every(st => st.completed);
            affectedGoal = { ...goal, subtasks: updatedSubtasks, completed: allSubtasksCompleted };
            return affectedGoal;
        }
        return goal;
    };

    // Check which list the goal is currently in
    if (goals.some(g => g.id === goalId)) {
        wasInTodayList = true;
        setGoals(prevGoals => prevGoals.map(updateGoal));
        // Note: We don't map completedGoals here if found in goals
    } else if (completedGoals.some(g => g.id === goalId)) {
        wasInTodayList = false;
        setCompletedGoals(prevCompleted => prevCompleted.map(updateGoal));
         // Note: We don't map goals here if found in completedGoals
    } else {
        return; // Goal not found in either list
    }

    // Use useEffect to handle the list transition *after* state update
    // We need to wait for the 'affectedGoal' state to be correctly set by the map function
    // Direct manipulation after setState call might use stale data.
    // Let's try a direct move approach based on the calculated 'affectedGoal'

     // Need to re-find the goal *after* the state update has potentially happened
    const currentGoals = goals.map(g => g.id === goalId ? updateGoal(g) : g);
    const currentCompletedGoals = completedGoals.map(g => g.id === goalId ? updateGoal(g) : g);
    affectedGoal = currentGoals.find(g => g.id === goalId) || currentCompletedGoals.find(g => g.id === goalId);


    if (affectedGoal) {
        // Determine if the goal *should* be in the today list based on its new completion status
        const shouldBeInTodayList = !affectedGoal.completed;

        if (shouldBeInTodayList && !wasInTodayList) {
            // Move from completed to today
            setCompletedGoals(currentCompletedGoals.filter(g => g.id !== goalId));
            setGoals(prev => [affectedGoal!, ...prev.filter(g => g.id !== goalId)]); // Add updated goal
        } else if (!shouldBeInTodayList && wasInTodayList) {
            // Move from today to completed
            setGoals(currentGoals.filter(g => g.id !== goalId));
            setCompletedGoals(prev => [affectedGoal!, ...prev.filter(g => g.id !== goalId)]); // Add updated goal
        } else {
           // Goal stays in its current list, just ensure the state is updated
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
             // Parent is complete if it has subtasks and all are complete,
             // OR if it has no subtasks left AND it was originally in the completed list.
              const allRemainingSubtasksCompleted = hasSubtasks ? updatedSubtasks.every(st => st.completed) : false;
             const parentCompleted = hasSubtasks ? allRemainingSubtasksCompleted : goal.completed; // Keep original status if no subtasks left

             affectedGoal = { ...goal, subtasks: updatedSubtasks, completed: parentCompleted };
             return affectedGoal;
         }
         return goal;
     };

      // Check which list the goal is currently in
    if (goals.some(g => g.id === goalId)) {
        wasInTodayList = true;
        setGoals(prevGoals => prevGoals.map(updateGoal));
    } else if (completedGoals.some(g => g.id === goalId)) {
        wasInTodayList = false;
        setCompletedGoals(prevCompleted => prevCompleted.map(updateGoal));
    } else {
        return; // Goal not found
    }

     // Re-find the goal *after* the state update has potentially happened
    const currentGoals = goals.map(g => g.id === goalId ? updateGoal(g) : g);
    const currentCompletedGoals = completedGoals.map(g => g.id === goalId ? updateGoal(g) : g);
    affectedGoal = currentGoals.find(g => g.id === goalId) || currentCompletedGoals.find(g => g.id === goalId);

     if (affectedGoal) {
        const hasSubtasks = affectedGoal.subtasks && affectedGoal.subtasks.length > 0;
         // Parent is complete if it has remaining subtasks and they are all complete
        const isNowComplete = hasSubtasks && affectedGoal.subtasks.every(st => st.completed);
        affectedGoal.completed = isNowComplete; // Update completion status based *only* on remaining subtasks

        const shouldBeInTodayList = !affectedGoal.completed;


        if (shouldBeInTodayList && !wasInTodayList) {
            // Move from completed to today
            setCompletedGoals(currentCompletedGoals.filter(g => g.id !== goalId));
            setGoals(prev => [affectedGoal!, ...prev.filter(g => g.id !== goalId)]);
        } else if (!shouldBeInTodayList && wasInTodayList) {
             // Move from today to completed
             setGoals(currentGoals.filter(g => g.id !== goalId));
             setCompletedGoals(prev => [affectedGoal!, ...prev.filter(g => g.id !== goalId)]);
        } else {
           // Goal stays in its current list, ensure state is updated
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
    // Move *all* completed goals back to today's list, marking them and their subtasks as incomplete
    const goalsToReview = completedGoals.map(goal => ({
      ...goal,
      completed: false,
      subtasks: goal.subtasks?.map(st => ({...st, completed: false }))
    }));
    setGoals(prevGoals => [...goalsToReview, ...prevGoals]);
    setCompletedGoals([]);
    setShowResetDialog(false);
    if (typeof window !== 'undefined') {
        localStorage.setItem('lastVisitDate', new Date().toDateString()); // Update visit date
    }
  };

  const handleClearGoals = () => {
    setCompletedGoals([]); // Only clear the completed list
    setShowResetDialog(false);
     if (typeof window !== 'undefined') {
        localStorage.setItem('lastVisitDate', new Date().toDateString()); // Update visit date
    }
  };

  const handleKeepGoals = () => {
    // Keep completed goals as they are
    setShowResetDialog(false);
     if (typeof window !== 'undefined') {
        localStorage.setItem('lastVisitDate', new Date().toDateString()); // Update visit date
     }
  };


  // Render null or a placeholder during server render / initial client render before mount
  const renderThemeToggle = () => {
    if (!isMounted) {
      // Return a placeholder matching the button size to prevent layout shifts
      return <div className="h-5 w-5" />;
    }
    // Once mounted, determine the current theme and render the correct icon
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
