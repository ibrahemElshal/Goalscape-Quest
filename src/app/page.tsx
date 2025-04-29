// src/app/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { generateMotivationalQuote } from '@/ai/flows/motivational-quote';
import type { Quote } from '@/services/quote';
import { GoalList } from '@/components/goal-list';
import { AddGoalForm } from '@/components/add-goal-form';
import { Timer } from '@/components/timer';
import { Stopwatch } from '@/components/stopwatch';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Moon, Sun, CheckCircle, Circle, TimerIcon, Star, Award, Trophy, HelpCircle } from 'lucide-react'; // Added Trophy, HelpCircle
import { useTheme } from 'next-themes';
import { DailyResetDialog } from '@/components/daily-reset-dialog';
import type { Goal, Subtask } from '@/types/goal';
import { cn, formatMilliseconds } from '@/lib/utils'; // Import formatMilliseconds
import type { TitleDefinition, EarnedBadge } from '@/types/titles'; // Import title types
import { SESSION_TITLES, TOTAL_TIME_TITLES, getHighestTitle } from '@/types/titles'; // Import title definitions and helper
import { AchievementTracker } from '@/components/achievement-tracker'; // Import the new component
import { useToast } from '@/hooks/use-toast'; // Import useToast
import { TitleInfoPopover } from '@/components/title-info-popover'; // Import the new popover

// Local Storage Keys
const LOCAL_STORAGE_GOALS = 'goals';
const LOCAL_STORAGE_COMPLETED_GOALS = 'completedGoals';
const LOCAL_STORAGE_LAST_VISIT = 'lastVisitDate';
const LOCAL_STORAGE_QUOTE = 'dailyQuote';
const LOCAL_STORAGE_QUOTE_DATE = 'quoteDate';
const LOCAL_STORAGE_TOTAL_STUDY_TIME = 'totalStudyTimeMs';
const LOCAL_STORAGE_EARNED_BADGES = 'earnedBadges';


export default function Home() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [completedGoals, setCompletedGoals] = useState<Goal[]>([]);
  const [motivationalQuote, setMotivationalQuote] = useState<Quote | null>(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { theme, setTheme } = useTheme();
  const { toast } = useToast(); // Initialize toast

  // Gamification State
  const [totalStudyTimeMs, setTotalStudyTimeMs] = useState<number>(0);
  const [earnedBadges, setEarnedBadges] = useState<EarnedBadge[]>([]);
  const [currentSessionTitle, setCurrentSessionTitle] = useState<TitleDefinition | null>(null);
  const [currentTotalTitle, setCurrentTotalTitle] = useState<TitleDefinition | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // --- Load Data and Initial Setup ---
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;

    // Load Goals
    const storedGoals = localStorage.getItem(LOCAL_STORAGE_GOALS);
    const storedCompletedGoals = localStorage.getItem(LOCAL_STORAGE_COMPLETED_GOALS);
    let loadedGoals: Goal[] = [];
    let loadedCompletedGoals: Goal[] = [];
    try {
      if (storedGoals) loadedGoals = JSON.parse(storedGoals);
      if (storedCompletedGoals) loadedCompletedGoals = JSON.parse(storedCompletedGoals);
    } catch (error) { console.error("Error parsing goals:", error); }
    setGoals(loadedGoals);
    setCompletedGoals(loadedCompletedGoals);
    updateProgress(loadedGoals, loadedCompletedGoals);

    // Check Daily Reset
    const storedLastVisit = localStorage.getItem(LOCAL_STORAGE_LAST_VISIT);
    const today = new Date().toDateString();
    if (storedLastVisit && storedLastVisit !== today) {
      setShowResetDialog(true);
    } else {
       localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, today);
    }

    // Load Quote
    const storedQuote = localStorage.getItem(LOCAL_STORAGE_QUOTE);
    const storedQuoteDate = localStorage.getItem(LOCAL_STORAGE_QUOTE_DATE);
    let parsedQuote: Quote | null = null;
    try {
      if (storedQuote && storedQuoteDate === today) parsedQuote = JSON.parse(storedQuote);
    } catch (error) { console.error("Error parsing quote:", error); }
    if (parsedQuote) {
      setMotivationalQuote(parsedQuote);
      setIsLoadingQuote(false);
    } else {
      fetchQuote();
    }

    // Load Gamification Data
    const storedTotalTime = localStorage.getItem(LOCAL_STORAGE_TOTAL_STUDY_TIME);
    const storedBadges = localStorage.getItem(LOCAL_STORAGE_EARNED_BADGES);
    let loadedTotalTime = 0;
    let loadedBadges: EarnedBadge[] = [];
    try {
      if (storedTotalTime) loadedTotalTime = parseInt(storedTotalTime, 10);
      if (storedBadges) loadedBadges = JSON.parse(storedBadges);
    } catch(error) { console.error("Error parsing gamification data:", error); }
    setTotalStudyTimeMs(loadedTotalTime || 0); // Ensure it's a number
    setEarnedBadges(loadedBadges);

    // Calculate initial titles based on loaded data
    setCurrentTotalTitle(getHighestTitle(loadedTotalTime || 0, TOTAL_TIME_TITLES));
    // Session title is ephemeral, so it starts as null on load

     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted]); // Run only once on mount

  // --- Save Data Effects ---
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    try {
      localStorage.setItem(LOCAL_STORAGE_GOALS, JSON.stringify(goals));
      updateProgress(goals, completedGoals);
    } catch (error) { console.error("Error saving goals:", error); }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goals, isMounted]);

  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    try {
      localStorage.setItem(LOCAL_STORAGE_COMPLETED_GOALS, JSON.stringify(completedGoals));
      updateProgress(goals, completedGoals);
    } catch (error) { console.error("Error saving completed goals:", error); }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedGoals, isMounted]);

   // Save Gamification Data
  useEffect(() => {
      if (!isMounted || typeof window === 'undefined') return;
      localStorage.setItem(LOCAL_STORAGE_TOTAL_STUDY_TIME, totalStudyTimeMs.toString());
  }, [totalStudyTimeMs, isMounted]);

  useEffect(() => {
      if (!isMounted || typeof window === 'undefined') return;
      try {
        localStorage.setItem(LOCAL_STORAGE_EARNED_BADGES, JSON.stringify(earnedBadges));
      } catch (error) { console.error("Error saving badges:", error); }
  }, [earnedBadges, isMounted]);

  // --- Fetch Motivational Quote ---
  const fetchQuote = useCallback(async () => {
    setIsLoadingQuote(true);
    try {
      const result = await generateMotivationalQuote({});
      const quote = result?.quote;
      if (quote) {
        setMotivationalQuote(quote);
        if (typeof window !== 'undefined') {
          localStorage.setItem(LOCAL_STORAGE_QUOTE, JSON.stringify(quote));
          localStorage.setItem(LOCAL_STORAGE_QUOTE_DATE, new Date().toDateString());
        }
      } else { throw new Error("No quote returned"); }
    } catch (error) {
      console.error('Error fetching quote:', error);
      setMotivationalQuote({ text: 'Keep pushing forward!', author: 'Goalscape' });
    } finally {
      setIsLoadingQuote(false);
    }
  }, []);

  // --- Update Progress Bar ---
  const updateProgress = useCallback((currentGoals: Goal[], currentCompletedGoals: Goal[]) => {
    let totalItems = 0;
    let completedItems = 0;
    const countItems = (goalList: Goal[]) => {
      goalList.forEach(goal => {
        if (goal.subtasks && goal.subtasks.length > 0) {
          totalItems += goal.subtasks.length;
          completedItems += goal.subtasks.filter(st => st.completed).length;
        } else {
          totalItems += 1;
          if (currentCompletedGoals.some(cg => cg.id === goal.id) || (goal.completed && !goal.subtasks?.length)) {
            completedItems += 1;
          }
        }
      });
    };
    countItems(currentGoals);
    currentCompletedGoals.forEach(goal => { // Count fully completed items
       if (goal.subtasks && goal.subtasks.length > 0) {
           totalItems += goal.subtasks.length;
           completedItems += goal.subtasks.length;
       } else {
           totalItems += 1;
           completedItems += 1;
       }
    });
    const newProgress = totalItems === 0 ? 0 : Math.min(100, Math.max(0, Math.round((completedItems / totalItems) * 100)));
    setProgress(newProgress);
  }, []);

  // --- Goal Management Functions (No changes needed) ---
    const addGoal = (text: string) => {
    const newGoal: Goal = { id: Date.now().toString(), text, completed: false, subtasks: [] };
    setGoals(prev => [newGoal, ...prev]);
  };
   const toggleGoal = (id: string) => {
    let goalToMove: Goal | undefined;
    let sourceList: 'today' | 'completed' | undefined;
    const todayGoal = goals.find(g => g.id === id);
    if (todayGoal) { goalToMove = { ...todayGoal }; sourceList = 'today'; }
    else { const completedGoal = completedGoals.find(g => g.id === id); if (completedGoal) { goalToMove = { ...completedGoal }; sourceList = 'completed'; } }
    if (!goalToMove || !sourceList) return;
    const isCompleting = sourceList === 'today';
    goalToMove.completed = isCompleting;
    if (goalToMove.subtasks) { goalToMove.subtasks = goalToMove.subtasks.map(st => ({ ...st, completed: isCompleting })); }
    if (isCompleting) { setGoals(prev => prev.filter(g => g.id !== id)); setCompletedGoals(prev => [goalToMove!, ...prev]); }
    else { setCompletedGoals(prev => prev.filter(g => g.id !== id)); setGoals(prev => [goalToMove!, ...prev]); }
  };
  const deleteGoal = (id: string, listType: 'today' | 'completed') => {
    if (listType === 'today') setGoals(prev => prev.filter(g => g.id !== id));
    else setCompletedGoals(prev => prev.filter(g => g.id !== id));
  };
  const editGoal = (id: string, newText: string, listType: 'today' | 'completed') => {
    const updateList = (list: Goal[]) => list.map(g => g.id === id ? { ...g, text: newText } : g);
    if (listType === 'today') setGoals(updateList);
    else setCompletedGoals(updateList);
  };

  // --- Subtask Management Functions (No changes needed) ---
   const addSubtask = (goalId: string, text: string) => {
    const newSubtask: Subtask = { id: Date.now().toString(), text, completed: false };
    let parentGoalListType: 'today' | 'completed' | null = null;
    let parentGoal = goals.find(g => g.id === goalId);
    if (parentGoal) parentGoalListType = 'today';
    else { parentGoal = completedGoals.find(g => g.id === goalId); if (parentGoal) parentGoalListType = 'completed'; }
    if (!parentGoal || !parentGoalListType) return;
    const updatedParentGoal: Goal = { ...parentGoal, subtasks: [...(parentGoal.subtasks || []), newSubtask], completed: false };
    if (parentGoalListType === 'today') setGoals(prev => prev.map(g => g.id === goalId ? updatedParentGoal : g));
    else { setCompletedGoals(prev => prev.filter(g => g.id !== goalId)); setGoals(prev => [updatedParentGoal, ...prev]); }
  };
  const toggleSubtask = (goalId: string, subtaskId: string) => {
    let parentGoal: Goal | undefined; let parentListType: 'today' | 'completed' | undefined;
    parentGoal = goals.find(g => g.id === goalId); if (parentGoal) parentListType = 'today';
    else { parentGoal = completedGoals.find(g => g.id === goalId); if (parentGoal) parentListType = 'completed'; }
    if (!parentGoal || !parentListType) return;
    const updatedSubtasks = parentGoal.subtasks?.map(st => st.id === subtaskId ? { ...st, completed: !st.completed } : st) || [];
    const allSubtasksCompleted = updatedSubtasks.length > 0 && updatedSubtasks.every(st => st.completed);
    const updatedGoal: Goal = { ...parentGoal, subtasks: updatedSubtasks, completed: allSubtasksCompleted };
    if (allSubtasksCompleted && parentListType === 'today') { setGoals(prev => prev.filter(g => g.id !== goalId)); setCompletedGoals(prev => [updatedGoal, ...prev]); }
    else if (!allSubtasksCompleted && parentListType === 'completed') { setCompletedGoals(prev => prev.filter(g => g.id !== goalId)); setGoals(prev => [updatedGoal, ...prev]); }
    else { if (parentListType === 'today') setGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g)); else setCompletedGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g)); }
  };
  const deleteSubtask = (goalId: string, subtaskId: string) => {
    let parentGoal: Goal | undefined; let parentListType: 'today' | 'completed' | undefined;
    parentGoal = goals.find(g => g.id === goalId); if (parentGoal) parentListType = 'today';
    else { parentGoal = completedGoals.find(g => g.id === goalId); if (parentGoal) parentListType = 'completed'; }
    if (!parentGoal || !parentListType) return;
    const updatedSubtasks = parentGoal.subtasks?.filter(st => st.id !== subtaskId) || [];
    const hasRemainingSubtasks = updatedSubtasks.length > 0;
    const allRemainingSubtasksCompleted = hasRemainingSubtasks && updatedSubtasks.every(st => st.completed);
    const newParentCompletedStatus = hasRemainingSubtasks ? allRemainingSubtasksCompleted : (parentGoal.subtasks?.length === 1 ? false : parentGoal.completed);
    const updatedGoal: Goal = { ...parentGoal, subtasks: updatedSubtasks, completed: newParentCompletedStatus };
    if (newParentCompletedStatus && parentListType === 'today') { setGoals(prev => prev.filter(g => g.id !== goalId)); setCompletedGoals(prev => [updatedGoal, ...prev]); }
    else if (!newParentCompletedStatus && parentListType === 'completed') { setCompletedGoals(prev => prev.filter(g => g.id !== goalId)); setGoals(prev => [updatedGoal, ...prev]); }
    else { if (parentListType === 'today') setGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g)); else setCompletedGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g)); }
  };
  const editSubtask = (goalId: string, subtaskId: string, newText: string) => {
    const updateGoalList = (list: Goal[]) => list.map(goal => { if (goal.id === goalId) { const updatedSubtasks = goal.subtasks?.map(st => st.id === subtaskId ? { ...st, text: newText } : st) || []; return { ...goal, subtasks: updatedSubtasks }; } return goal; });
    setGoals(prevGoals => updateGoalList(prevGoals));
    setCompletedGoals(prevCompleted => updateGoalList(prevCompleted));
  };


  // --- Daily Reset Actions (No changes needed) ---
  const handleReviewGoals = () => {
    const goalsToReview = completedGoals.map(g => ({ ...g, completed: false, subtasks: g.subtasks?.map(st => ({ ...st, completed: false })) }));
    setGoals(prev => [...goalsToReview, ...prev]);
    setCompletedGoals([]); setShowResetDialog(false);
    if (typeof window !== 'undefined') localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, new Date().toDateString());
  };
  const handleClearGoals = () => {
    setCompletedGoals([]); setShowResetDialog(false);
    if (typeof window !== 'undefined') localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, new Date().toDateString());
  };
   const handleKeepGoals = () => {
    setShowResetDialog(false);
    if (typeof window !== 'undefined') localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, new Date().toDateString());
  };


  // --- Gamification Logic ---
    const handleStopwatchStop = useCallback((sessionDurationMs: number) => {
        if (!isMounted || sessionDurationMs <= 0) return; // Only process if mounted and time > 0

        // 1. Update Total Study Time
        const newTotalTimeMs = totalStudyTimeMs + sessionDurationMs;
        setTotalStudyTimeMs(newTotalTimeMs);

        // 2. Check for New Session Title & Badge
        const sessionTitle = getHighestTitle(sessionDurationMs, SESSION_TITLES);
        setCurrentSessionTitle(sessionTitle); // Update current session title display
        if (sessionTitle) {
            const badgeId = `session-${sessionTitle.title}-${Date.now()}`;
            // Avoid adding duplicate session badges rapidly if stopwatch reset/pause is spammed
            if (!earnedBadges.some(b => b.title === sessionTitle.title && b.type === 'session' && (Date.now() - b.timestamp < 5000))) {
                const newBadge: EarnedBadge = {
                    id: badgeId,
                    title: sessionTitle.title,
                    icon: sessionTitle.icon,
                    type: 'session',
                    timestamp: Date.now(),
                    sessionDurationMs: sessionDurationMs,
                };
                setEarnedBadges(prev => [newBadge, ...prev]); // Add to beginning
                toast({
                    title: `🏆 Session Title Unlocked!`,
                    description: `${sessionTitle.icon} ${sessionTitle.title} (${formatMilliseconds(sessionDurationMs, true)})`,
                    variant: "default"
                });
            }
        }

        // 3. Check for New Total Time Title & Badge
        const previousTotalTitle = currentTotalTitle;
        const newTotalTitle = getHighestTitle(newTotalTimeMs, TOTAL_TIME_TITLES);
        setCurrentTotalTitle(newTotalTitle); // Update current total title display
        if (newTotalTitle && newTotalTitle.title !== previousTotalTitle?.title) {
             const badgeId = `total-${newTotalTitle.title}-${Date.now()}`;
             // Check if this specific total time badge already exists
             if (!earnedBadges.some(b => b.title === newTotalTitle.title && b.type === 'total')) {
                 const newBadge: EarnedBadge = {
                    id: badgeId,
                    title: newTotalTitle.title,
                    icon: newTotalTitle.icon,
                    type: 'total',
                    timestamp: Date.now(),
                    totalDurationMs: newTotalTimeMs,
                 };
                 setEarnedBadges(prev => [newBadge, ...prev]); // Add to beginning
                 toast({
                    title: `🌟 Rank Up!`,
                    description: `You've achieved the rank of ${newTotalTitle.icon} ${newTotalTitle.title}! (Total: ${formatMilliseconds(newTotalTimeMs, true)})`,
                    variant: "default"
                 });
             }
        }

     // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isMounted, totalStudyTimeMs, earnedBadges, currentTotalTitle, toast]);


  // --- UI Rendering Helpers ---
   const renderThemeToggle = () => {
    if (!isMounted) return <div className="h-5 w-5" />;
    return theme === 'light' ? <Moon className="h-5 w-5 text-accent" /> : <Sun className="h-5 w-5 text-accent" />;
  };
  const getProgressBarColor = (value: number): string => {
    if (value < 33) return 'bg-destructive';
    if (value < 66) return 'bg-warning';
    return 'bg-success';
  };


  // --- Component Return ---
  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 bg-gradient-to-br from-background to-secondary text-foreground transition-colors duration-300">
      {/* Header */}
      <header className="flex justify-between items-center mb-6 md:mb-10 border-b-2 border-primary pb-3">
        <h1 className="text-3xl md:text-4xl font-extrabold text-primary tracking-tight flex items-center gap-2">
          <Star className="h-6 w-6 text-accent animate-pulse" /> Goalscape Quest
        </h1>
        <div className="flex items-center gap-2">
            <TitleInfoPopover /> {/* Add the Title Info Popover */}
            <Button variant="ghost" size="icon" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label="Toggle theme" className="rounded-full hover:bg-accent/20 transition-colors">
               {renderThemeToggle()}
            </Button>
        </div>
      </header>

      {/* Motivational Quote */}
      <Card className="mb-6 md:mb-8 shadow-lg border-l-4 border-accent transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
        <CardContent className="p-4 text-center text-card-foreground">
          {isLoadingQuote ? ( <p className="italic text-muted-foreground animate-pulse">Fetching inspiration...</p> )
           : motivationalQuote ? ( <> <p className="italic text-lg mb-1 font-medium">"{motivationalQuote.text}"</p> {motivationalQuote.author && ( <p className="text-sm text-muted-foreground font-semibold">- {motivationalQuote.author}</p> )} </> )
           : ( <p className="italic text-muted-foreground">Could not load quote.</p> )}
        </CardContent>
      </Card>

      {/* Add Goal Form */}
      <AddGoalForm onAddGoal={addGoal} />

      {/* --- Time Management & Gamification --- */}
       <div className="my-6 md:my-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {/* Timer Section */}
          <Card className="shadow-lg border-l-4 border-primary transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
                <TimerIcon className="h-6 w-6 text-primary animate-spin-slow" /> Focus Zone Timer
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Timer /> {/* Timer doesn't need onStop for this gamification */}
            </CardContent>
          </Card>

           {/* Stopwatch Section - Pass onStop handler */}
          <Card className="shadow-lg border-l-4 border-secondary transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
                  <TimerIcon className="h-6 w-6 text-secondary-foreground" /> Free Run Stopwatch
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Stopwatch onStop={handleStopwatchStop} /> {/* Pass the callback here */}
              </CardContent>
            </Card>
        </div>

        {/* Achievement Tracker Display */}
        <AchievementTracker
            currentSessionTitle={currentSessionTitle}
            currentTotalTitle={currentTotalTitle}
            earnedBadges={earnedBadges}
            totalStudyTimeMs={totalStudyTimeMs}
        />

      {/* Progress Section */}
       <div className="mt-6 md:mt-8 p-4 bg-card rounded-lg shadow-md border border-border">
           <h2 className="text-xl font-semibold mb-3 text-secondary-foreground flex items-center gap-2">
             <Award className="h-5 w-5 text-accent" /> Daily Quest Progress
           </h2>
           <div className="flex items-center gap-4">
             <Progress value={progress} className="w-full h-4 bg-muted rounded-full overflow-hidden border border-border" indicatorClassName={cn("transition-all duration-500 ease-out", getProgressBarColor(progress))} />
             <span className="text-lg font-bold text-primary tabular-nums">{progress}%</span>
           </div>
       </div>


      {/* Goal Lists */}
      <div className="flex-grow mt-6 md:mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        {/* Today's Goals */}
        <Card className="shadow-lg border-l-4 border-primary transition-shadow duration-300 bg-card transform hover:-translate-y-1">
          <CardHeader><CardTitle className="flex items-center gap-2 text-card-foreground font-semibold"><Circle className="h-5 w-5 text-primary animate-pulse" /> Active Quests (Today)</CardTitle></CardHeader>
          <CardContent>
            <GoalList goals={goals} onToggleGoal={toggleGoal} onDeleteGoal={(id) => deleteGoal(id, 'today')} onEditGoal={(id, text) => editGoal(id, text, 'today')} onAddSubtask={addSubtask} onToggleSubtask={toggleSubtask} onDeleteSubtask={deleteSubtask} onEditSubtask={editSubtask} listType="today" />
            {goals.length === 0 && ( <p className="text-muted-foreground italic text-center py-4">No active quests. Add a new challenge!</p> )}
          </CardContent>
        </Card>

        {/* Completed Goals */}
        <Card className="shadow-lg border-l-4 border-success transition-shadow duration-300 bg-card transform hover:-translate-y-1">
          <CardHeader><CardTitle className="flex items-center gap-2 text-card-foreground font-semibold"><CheckCircle className="h-5 w-5 text-success" /> Completed Quests</CardTitle></CardHeader>
          <CardContent>
            <GoalList goals={completedGoals} onToggleGoal={toggleGoal} onDeleteGoal={(id) => deleteGoal(id, 'completed')} onEditGoal={(id, text) => editGoal(id, text, 'completed')} onAddSubtask={addSubtask} onToggleSubtask={toggleSubtask} onDeleteSubtask={deleteSubtask} onEditSubtask={editSubtask} listType="completed" />
            {completedGoals.length === 0 && ( <p className="text-muted-foreground italic text-center py-4">No quests completed yet today.</p> )}
          </CardContent>
        </Card>
      </div>

       {/* Daily Reset Dialog */}
       <DailyResetDialog isOpen={showResetDialog} onReview={handleReviewGoals} onClear={handleClearGoals} onKeep={handleKeepGoals} />

      {/* Animation Styles */}
       <style jsx>{`
         @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
         .animate-spin-slow { animation: spin-slow 5s linear infinite; }
         @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.7; transform: scale(1.1); } }
         .animate-pulse { animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
       `}</style>
    </div>
  );
}
