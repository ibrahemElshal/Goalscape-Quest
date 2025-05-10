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
import { Input } from '@/components/ui/input'; // Added Input import
import { Label } from '@/components/ui/label'; // Added Label import
import { Moon, Sun, CheckCircle, Circle, TimerIcon, Star, Award, Trophy, HelpCircle, Target, Layers } from 'lucide-react'; // Added Target, Layers
import { useTheme } from 'next-themes';
import { DailyResetDialog } from '@/components/daily-reset-dialog';
import type { Goal, Subtask } from '@/types/goal';
import { cn, formatMilliseconds } from '@/lib/utils';
import type { TitleDefinition, EarnedBadge } from '@/types/titles';
import { SESSION_TITLES, TOTAL_TIME_TITLES, getHighestTitle } from '@/types/titles';
import { AchievementTracker } from '@/components/achievement-tracker';
import { useToast } from '@/hooks/use-toast';
import { TitleInfoPopover } from '@/components/title-info-popover';

// Local Storage Keys
const LOCAL_STORAGE_GOALS = 'goals';
const LOCAL_STORAGE_COMPLETED_GOALS = 'completedGoals';
const LOCAL_STORAGE_LAST_VISIT = 'lastVisitDate';
const LOCAL_STORAGE_QUOTE = 'dailyQuote';
const LOCAL_STORAGE_QUOTE_DATE = 'quoteDate';
const LOCAL_STORAGE_TOTAL_STUDY_TIME = 'totalStudyTimeMs';
const LOCAL_STORAGE_EARNED_BADGES = 'earnedBadges';
const LOCAL_STORAGE_DAILY_GOAL_STUDY_TIME = 'dailyGoalStudyTime';
const LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY = 'achievedStudyTimeTodayMs';
const LOCAL_STORAGE_DEVELOPMENT_PROGRESS = 'developmentProgressValue';


export default function Home() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [completedGoals, setCompletedGoals] = useState<Goal[]>([]);
  const [motivationalQuote, setMotivationalQuote] = useState<Quote | null>(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  // Gamification State
  const [totalStudyTimeMs, setTotalStudyTimeMs] = useState<number>(0);
  const [earnedBadges, setEarnedBadges] = useState<EarnedBadge[]>([]);
  const [currentSessionTitle, setCurrentSessionTitle] = useState<TitleDefinition | null>(null);
  const [currentTotalTitle, setCurrentTotalTitle] = useState<TitleDefinition | null>(null);

  // New state for goal study time and development progress
  const [dailyGoalStudyTime, setDailyGoalStudyTime] = useState<number>(60); // Default 60 minutes
  const [achievedStudyTimeTodayMs, setAchievedStudyTimeTodayMs] = useState<number>(0); // Default 0 ms
  const [developmentProgressValue, setDevelopmentProgressValue] = useState<number>(25); // Default 25%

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
      // Reset achieved study time for the new day
      setAchievedStudyTimeTodayMs(0);
      localStorage.setItem(LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY, '0');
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
    setTotalStudyTimeMs(loadedTotalTime || 0);
    setEarnedBadges(loadedBadges);

    // Load new state values
    const storedDailyGoalStudyTime = localStorage.getItem(LOCAL_STORAGE_DAILY_GOAL_STUDY_TIME);
    if (storedDailyGoalStudyTime) setDailyGoalStudyTime(parseInt(storedDailyGoalStudyTime, 10));

    const storedAchievedStudyTimeToday = localStorage.getItem(LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY);
     if (storedAchievedStudyTimeToday) {
        const parsedAchievedTime = parseInt(storedAchievedStudyTimeToday, 10);
        // Only update if the visit is for today, otherwise it's reset above
        if (storedLastVisit === today) {
            setAchievedStudyTimeTodayMs(parsedAchievedTime);
        }
    }


    const storedDevProgress = localStorage.getItem(LOCAL_STORAGE_DEVELOPMENT_PROGRESS);
    if (storedDevProgress) setDevelopmentProgressValue(parseInt(storedDevProgress, 10));


    // Calculate initial titles based on loaded data
    setCurrentTotalTitle(getHighestTitle(loadedTotalTime || 0, TOTAL_TIME_TITLES));
    // Session title is ephemeral, so it starts as null on load

     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted]);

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

  // Save new state values
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    localStorage.setItem(LOCAL_STORAGE_DAILY_GOAL_STUDY_TIME, dailyGoalStudyTime.toString());
  }, [dailyGoalStudyTime, isMounted]);

  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    localStorage.setItem(LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY, achievedStudyTimeTodayMs.toString());
  }, [achievedStudyTimeTodayMs, isMounted]);

  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    localStorage.setItem(LOCAL_STORAGE_DEVELOPMENT_PROGRESS, developmentProgressValue.toString());
  }, [developmentProgressValue, isMounted]);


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
          // Check if the goal is in currentGoals AND marked completed, or if it's in completedGoals
          if ((currentGoals.some(cg => cg.id === goal.id && cg.completed) && !goal.subtasks?.length) || currentCompletedGoals.some(cg => cg.id === goal.id) ) {
            completedItems += 1;
          }
        }
      });
    };
    countItems(currentGoals); // Count items in the 'today' list (some might be completed main goals without subtasks)
    
    // Add items from the 'completed' list to totals, ensuring they are counted correctly
    currentCompletedGoals.forEach(goal => {
       if (goal.subtasks && goal.subtasks.length > 0) {
           // If it has subtasks, it means it was moved here because all subtasks were done.
           // These were already counted by countItems if it was in `goals` before moving.
           // To avoid double counting, we only add to totalItems if it wasn't in `goals` originally
           // For simplicity and correctness, let's adjust the logic:
           // The `totalItems` should be the sum of all actionable items (goals or subtasks).
           // `completedItems` is the sum of those that are done.
           // This logic gets complex with moves between lists.
           // A simpler way: recalculate total and completed from scratch.
       } else {
           // This goal was completed directly.
           // If it wasn't already counted (e.g. if it was directly added to completed or somehow missed)
       }
    });

    // Recalculate total and completed from scratch for clarity
    totalItems = 0;
    completedItems = 0;
    [...currentGoals, ...currentCompletedGoals].forEach(goal => {
        if (goal.subtasks && goal.subtasks.length > 0) {
            totalItems += goal.subtasks.length;
            completedItems += goal.subtasks.filter(st => st.completed).length;
        } else {
            totalItems += 1;
            if (goal.completed) {
                completedItems +=1;
            }
        }
    });


    const newProgress = totalItems === 0 ? 0 : Math.min(100, Math.max(0, Math.round((completedItems / totalItems) * 100)));
    setProgress(newProgress);
  }, []);

  // --- Goal Management Functions ---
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

  // --- Subtask Management Functions ---
   const addSubtask = (goalId: string, text: string) => {
    const newSubtask: Subtask = { id: Date.now().toString(), text, completed: false };
    let parentGoalListType: 'today' | 'completed' | null = null;
    let parentGoal = goals.find(g => g.id === goalId);
    if (parentGoal) parentGoalListType = 'today';
    else { parentGoal = completedGoals.find(g => g.id === goalId); if (parentGoal) parentGoalListType = 'completed'; }
    if (!parentGoal || !parentGoalListType) return;
    const updatedParentGoal: Goal = { ...parentGoal, subtasks: [...(parentGoal.subtasks || []), newSubtask], completed: false }; // Parent is not completed if new subtask added
    if (parentGoalListType === 'today') {
        setGoals(prev => prev.map(g => g.id === goalId ? updatedParentGoal : g));
    } else { // If parent was in completed, adding subtask means it's no longer fully complete
        setCompletedGoals(prev => prev.filter(g => g.id !== goalId));
        setGoals(prev => [updatedParentGoal, ...prev]);
    }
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
    // A goal is completed if it has no subtasks and is marked completed OR if it has subtasks and ALL are completed.
    const allRemainingSubtasksCompleted = hasRemainingSubtasks ? updatedSubtasks.every(st => st.completed) : false;
    const newParentCompletedStatus = hasRemainingSubtasks ? allRemainingSubtasksCompleted : (updatedSubtasks.length === 0 ? parentGoal.completed : false) ;

    const updatedGoal: Goal = { ...parentGoal, subtasks: updatedSubtasks, completed: newParentCompletedStatus };

    // Logic to move parent goal if its completion status changes due to subtask deletion
    if (newParentCompletedStatus && parentListType === 'today' && hasRemainingSubtasks) { // All subtasks now complete
        setGoals(prev => prev.filter(g => g.id !== goalId));
        setCompletedGoals(prev => [updatedGoal, ...prev]);
    } else if (!newParentCompletedStatus && parentListType === 'completed') { // Was complete, now not (e.g. last subtask deleted or one became incomplete)
        setCompletedGoals(prev => prev.filter(g => g.id !== goalId));
        setGoals(prev => [updatedGoal, ...prev]);
    } else { // Stays in the same list
        if (parentListType === 'today') setGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g));
        else setCompletedGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g));
    }
  };
  const editSubtask = (goalId: string, subtaskId: string, newText: string) => {
    const updateGoalList = (list: Goal[]) => list.map(goal => { if (goal.id === goalId) { const updatedSubtasks = goal.subtasks?.map(st => st.id === subtaskId ? { ...st, text: newText } : st) || []; return { ...goal, subtasks: updatedSubtasks }; } return goal; });
    setGoals(prevGoals => updateGoalList(prevGoals));
    setCompletedGoals(prevCompleted => updateGoalList(prevCompleted));
  };


  // --- Daily Reset Actions ---
  const handleReviewGoals = () => {
    const goalsToReview = completedGoals.map(g => ({ ...g, completed: false, subtasks: g.subtasks?.map(st => ({ ...st, completed: false })) }));
    setGoals(prev => [...goalsToReview, ...prev]);
    setCompletedGoals([]); setShowResetDialog(false);
    if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, new Date().toDateString());
        setAchievedStudyTimeTodayMs(0); // Reset daily study time
        localStorage.setItem(LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY, '0');
    }
  };
  const handleClearGoals = () => {
    setCompletedGoals([]); setShowResetDialog(false);
     if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, new Date().toDateString());
        setAchievedStudyTimeTodayMs(0); // Reset daily study time
        localStorage.setItem(LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY, '0');
    }
  };
   const handleKeepGoals = () => {
    setShowResetDialog(false);
     if (typeof window !== 'undefined') {
        localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, new Date().toDateString());
        // Keep achievedStudyTimeTodayMs as is, since it's for "today" which is now current.
    }
  };


  // --- Gamification Logic ---
    const handleStopwatchStop = useCallback((sessionDurationMs: number) => {
        if (!isMounted || sessionDurationMs <= 0) return;

        // 1. Update Total Study Time (Cumulative)
        const newTotalTimeMs = totalStudyTimeMs + sessionDurationMs;
        setTotalStudyTimeMs(newTotalTimeMs);

        // 2. Update Achieved Study Time for Today
        setAchievedStudyTimeTodayMs(prev => prev + sessionDurationMs);


        // 3. Check for New Session Title & Badge
        const sessionTitle = getHighestTitle(sessionDurationMs, SESSION_TITLES);
        setCurrentSessionTitle(sessionTitle);
        if (sessionTitle) {
            const badgeId = `session-${sessionTitle.title}-${Date.now()}`;
            if (!earnedBadges.some(b => b.title === sessionTitle.title && b.type === 'session' && (Date.now() - b.timestamp < 5000))) {
                const newBadge: EarnedBadge = {
                    id: badgeId,
                    title: sessionTitle.title,
                    icon: sessionTitle.icon,
                    type: 'session',
                    timestamp: Date.now(),
                    sessionDurationMs: sessionDurationMs,
                };
                setEarnedBadges(prev => [newBadge, ...prev]);
                toast({
                    title: `🏆 Session Title Unlocked!`,
                    description: `${sessionTitle.icon} ${sessionTitle.title} (${formatMilliseconds(sessionDurationMs, true)})`,
                    variant: "default"
                });
            }
        }

        // 4. Check for New Total Time Title & Badge
        const previousTotalTitle = currentTotalTitle;
        const newTotalTitle = getHighestTitle(newTotalTimeMs, TOTAL_TIME_TITLES);
        setCurrentTotalTitle(newTotalTitle);
        if (newTotalTitle && newTotalTitle.title !== previousTotalTitle?.title) {
             const badgeId = `total-${newTotalTitle.title}-${Date.now()}`;
             if (!earnedBadges.some(b => b.title === newTotalTitle.title && b.type === 'total')) {
                 const newBadge: EarnedBadge = {
                    id: badgeId,
                    title: newTotalTitle.title,
                    icon: newTotalTitle.icon,
                    type: 'total',
                    timestamp: Date.now(),
                    totalDurationMs: newTotalTimeMs,
                 };
                 setEarnedBadges(prev => [newBadge, ...prev]);
                 toast({
                    title: `🌟 Rank Up!`,
                    description: `You've achieved the rank of ${newTotalTitle.icon} ${newTotalTitle.title}! (Total: ${formatMilliseconds(newTotalTimeMs, true)})`,
                    variant: "default"
                 });
             }
        }

     // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isMounted, totalStudyTimeMs, earnedBadges, currentTotalTitle, toast, achievedStudyTimeTodayMs]);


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

  const studyTimeProgress = dailyGoalStudyTime > 0 ? Math.min(100, Math.round((achievedStudyTimeTodayMs / (dailyGoalStudyTime * 60 * 1000)) * 100)) : 0;


  // --- Component Return ---
  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 bg-gradient-to-br from-background to-secondary text-foreground transition-colors duration-300">
      {/* Header */}
      <header className="flex justify-between items-center mb-6 md:mb-10 border-b-2 border-primary pb-3">
        <h1 className="text-3xl md:text-4xl font-extrabold text-primary tracking-tight flex items-center gap-2">
          <Star className="h-6 w-6 text-accent animate-pulse" /> Goalscape Quest
        </h1>
        <div className="flex items-center gap-2">
            <TitleInfoPopover />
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

          <Card className="shadow-lg border-l-4 border-secondary transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
                  <TimerIcon className="h-6 w-6 text-secondary-foreground" /> Free Run Stopwatch
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Stopwatch onStop={handleStopwatchStop} />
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

        {/* Study Time Target Card */}
        <Card className="shadow-lg border-l-4 border-purple-500 transition-shadow duration-300 bg-card transform hover:scale-[1.01] mt-6 md:mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
              <Target className="h-6 w-6 text-purple-500" /> Daily Study Goal
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
              <Label htmlFor="goal-study-time-input" className="whitespace-nowrap text-sm font-medium">Set Goal (minutes):</Label>
              <Input
                id="goal-study-time-input"
                type="number"
                value={dailyGoalStudyTime}
                onChange={(e) => setDailyGoalStudyTime(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full sm:w-24 h-9 bg-input/50 rounded-md"
                min="0"
                aria-label="Set daily study goal in minutes"
              />
            </div>
            <Progress value={studyTimeProgress} className="w-full h-3 bg-muted rounded-full overflow-hidden border border-border" indicatorClassName={cn("transition-all duration-500 ease-out", getProgressBarColor(studyTimeProgress))} />
            <p className="text-xs sm:text-sm text-muted-foreground text-center">
              Achieved Today: {formatMilliseconds(achievedStudyTimeTodayMs, true)} / {formatMilliseconds(dailyGoalStudyTime * 60 * 1000, true)}
            </p>
          </CardContent>
        </Card>

        {/* Development Progress Card */}
        <Card className="shadow-lg border-l-4 border-teal-500 transition-shadow duration-300 bg-card transform hover:scale-[1.01] mt-6 md:mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
              <Layers className="h-6 w-6 text-teal-500" /> Development Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Progress value={developmentProgressValue} className="w-full h-3 bg-muted rounded-full overflow-hidden border border-border" indicatorClassName={cn("transition-all duration-500 ease-out", getProgressBarColor(developmentProgressValue))} />
            <p className="text-xs sm:text-sm text-muted-foreground text-center">
              Current project phase: {developmentProgressValue}%
            </p>
             {/* Example control - you can remove or adapt this */}
            <div className="flex justify-center gap-2 mt-2">
                <Button size="sm" variant="outline" onClick={() => setDevelopmentProgressValue(prev => Math.max(0, prev - 10))}>-10%</Button>
                <Button size="sm" variant="outline" onClick={() => setDevelopmentProgressValue(prev => Math.min(100, prev + 10))}>+10%</Button>
            </div>
          </CardContent>
        </Card>


      {/* Goal Lists */}
      <div className="flex-grow mt-6 md:mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        <Card className="shadow-lg border-l-4 border-primary transition-shadow duration-300 bg-card transform hover:-translate-y-1">
          <CardHeader><CardTitle className="flex items-center gap-2 text-card-foreground font-semibold"><Circle className="h-5 w-5 text-primary animate-pulse" /> Active Quests (Today)</CardTitle></CardHeader>
          <CardContent>
            <GoalList goals={goals} onToggleGoal={toggleGoal} onDeleteGoal={(id) => deleteGoal(id, 'today')} onEditGoal={(id, text) => editGoal(id, text, 'today')} onAddSubtask={addSubtask} onToggleSubtask={toggleSubtask} onDeleteSubtask={deleteSubtask} onEditSubtask={editSubtask} listType="today" />
            {goals.length === 0 && ( <p className="text-muted-foreground italic text-center py-4">No active quests. Add a new challenge!</p> )}
          </CardContent>
        </Card>

        <Card className="shadow-lg border-l-4 border-success transition-shadow duration-300 bg-card transform hover:-translate-y-1">
          <CardHeader><CardTitle className="flex items-center gap-2 text-card-foreground font-semibold"><CheckCircle className="h-5 w-5 text-success" /> Completed Quests</CardTitle></CardHeader>
          <CardContent>
            <GoalList goals={completedGoals} onToggleGoal={toggleGoal} onDeleteGoal={(id) => deleteGoal(id, 'completed')} onEditGoal={(id, text) => editGoal(id, text, 'completed')} onAddSubtask={addSubtask} onToggleSubtask={toggleSubtask} onDeleteSubtask={deleteSubtask} onEditSubtask={editSubtask} listType="completed" />
            {completedGoals.length === 0 && ( <p className="text-muted-foreground italic text-center py-4">No quests completed yet today.</p> )}
          </CardContent>
        </Card>
      </div>

       <DailyResetDialog isOpen={showResetDialog} onReview={handleReviewGoals} onClear={handleClearGoals} onKeep={handleKeepGoals} />

       <style jsx>{`
         @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
         .animate-spin-slow { animation: spin-slow 5s linear infinite; }
         @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.7; transform: scale(1.1); } }
         .animate-pulse { animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
       `}</style>
    </div>
  );
}
