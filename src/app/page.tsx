'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { generateMotivationalQuote } from '@/ai/flows/motivational-quote';
import type { Quote } from '@/services/quote';
import { GoalList } from '@/components/goal-list';
import { AddGoalForm } from '@/components/add-goal-form';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Moon, Sun, CheckCircle, Circle, PlusCircle } from 'lucide-react';
import { useTheme } from 'next-themes';
import { DailyResetDialog } from '@/components/daily-reset-dialog';
import type { Goal } from '@/types/goal';

export default function Home() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [completedGoals, setCompletedGoals] = useState<Goal[]>([]);
  const [motivationalQuote, setMotivationalQuote] = useState<Quote | null>(
    null
  );
  const [isLoadingQuote, setIsLoadingQuote] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [lastVisitDate, setLastVisitDate] = useState<string | null>(null);
  const { theme, setTheme } = useTheme();

  // Load data from localStorage on initial render
  useEffect(() => {
    const storedGoals = localStorage.getItem('goals');
    const storedCompletedGoals = localStorage.getItem('completedGoals');
    const storedLastVisit = localStorage.getItem('lastVisitDate');
    const storedQuote = localStorage.getItem('dailyQuote');
    const storedQuoteDate = localStorage.getItem('quoteDate');

    if (storedGoals) {
      setGoals(JSON.parse(storedGoals));
    }
    if (storedCompletedGoals) {
      setCompletedGoals(JSON.parse(storedCompletedGoals));
    }
    if (storedLastVisit) {
      setLastVisitDate(storedLastVisit);
    }

    const today = new Date().toDateString();

    // Check for daily reset
    if (storedLastVisit && storedLastVisit !== today) {
      setShowResetDialog(true);
    }
    localStorage.setItem('lastVisitDate', today);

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
    updateProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals]);

  // Update localStorage whenever completed goals change
  useEffect(() => {
    localStorage.setItem('completedGoals', JSON.stringify(completedGoals));
    updateProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedGoals]);

  // Fetch motivational quote
  const fetchQuote = useCallback(async () => {
    setIsLoadingQuote(true);
    try {
      const result = await generateMotivationalQuote({});
      setMotivationalQuote(result.quote);
      localStorage.setItem('dailyQuote', JSON.stringify(result.quote));
      localStorage.setItem('quoteDate', new Date().toDateString());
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
  const updateProgress = useCallback(() => {
    const totalGoals = goals.length + completedGoals.length;
    if (totalGoals === 0) {
      setProgress(0);
      return;
    }
    const completedCount = completedGoals.length;
    const newProgress = Math.round((completedCount / totalGoals) * 100);
    setProgress(newProgress);
  }, [goals, completedGoals]);

  // Goal management functions
  const addGoal = (text: string) => {
    const newGoal = { id: Date.now().toString(), text, completed: false };
    setGoals([newGoal, ...goals]);
  };

  const toggleGoal = (id: string) => {
    // Check if the goal is in the 'Today's Goals' list
    const goalIndex = goals.findIndex((goal) => goal.id === id);
    if (goalIndex !== -1) {
      const goalToComplete = goals[goalIndex];
      goalToComplete.completed = true;
      setCompletedGoals([goalToComplete, ...completedGoals]);
      setGoals(goals.filter((goal) => goal.id !== id));
    } else {
      // Check if the goal is in the 'Completed Goals' list
      const completedGoalIndex = completedGoals.findIndex(
        (goal) => goal.id === id
      );
      if (completedGoalIndex !== -1) {
        const goalToUncomplete = completedGoals[completedGoalIndex];
        goalToUncomplete.completed = false;
        setGoals([goalToUncomplete, ...goals]);
        setCompletedGoals(completedGoals.filter((goal) => goal.id !== id));
      }
    }
  };

  const deleteGoal = (id: string, listType: 'today' | 'completed') => {
    if (listType === 'today') {
      setGoals(goals.filter((goal) => goal.id !== id));
    } else {
      setCompletedGoals(completedGoals.filter((goal) => goal.id !== id));
    }
  };

  const editGoal = (id: string, newText: string, listType: 'today' | 'completed') => {
    if (listType === 'today') {
      setGoals(
        goals.map((goal) => (goal.id === id ? { ...goal, text: newText } : goal))
      );
    } else {
       setCompletedGoals(
        completedGoals.map((goal) => (goal.id === id ? { ...goal, text: newText } : goal))
      );
    }
  };

  // Daily reset actions
  const handleReviewGoals = () => {
    // Move completed goals back to today's list
    const goalsToReview = completedGoals.map(goal => ({...goal, completed: false}));
    setGoals([...goalsToReview, ...goals]);
    setCompletedGoals([]);
    setShowResetDialog(false);
  };

  const handleClearGoals = () => {
    setCompletedGoals([]);
    setShowResetDialog(false);
  };

  const handleKeepGoals = () => {
    setShowResetDialog(false);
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
          {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
        </Button>
      </header>

      <Card className="mb-6 md:mb-8 shadow-md transition-shadow duration-300">
        <CardContent className="p-4 text-center">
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

      <div className="mt-6 md:mt-8">
        <h2 className="text-xl font-semibold mb-2">Progress</h2>
        <Progress value={progress} className="w-full h-3 mb-4" />
        <p className="text-sm text-muted-foreground text-right">{progress}% Complete</p>
      </div>


      <div className="flex-grow mt-6 md:mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        <Card className="shadow-md transition-shadow duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Circle className="h-5 w-5 text-primary" /> Today's Goals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <GoalList
              goals={goals}
              onToggleGoal={toggleGoal}
              onDeleteGoal={(id) => deleteGoal(id, 'today')}
              onEditGoal={(id, text) => editGoal(id, text, 'today')}
              listType="today"
            />
             {goals.length === 0 && (
              <p className="text-muted-foreground italic text-center py-4">No goals for today yet. Add some!</p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-md transition-shadow duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" /> Completed Goals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <GoalList
              goals={completedGoals}
              onToggleGoal={toggleGoal}
              onDeleteGoal={(id) => deleteGoal(id, 'completed')}
               onEditGoal={(id, text) => editGoal(id, text, 'completed')}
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
