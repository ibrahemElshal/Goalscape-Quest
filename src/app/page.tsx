


// src/app/page.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { generateMotivationalQuote } from '@/ai/flows/motivational-quote';
import { generateReflection } from '@/ai/flows/generate-reflection-flow';
import type { Quote } from '@/services/quote';
import { GoalList } from '@/components/goal-list';
import { AddGoalForm } from '@/components/add-goal-form';
import { Timer } from '@/components/timer';
import { Stopwatch } from '@/components/stopwatch';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Moon, Sun, CheckCircle, Circle, TimerIcon, Star, Award, Trophy, HelpCircle, Target, RefreshCcw, Activity, BarChart3, Undo2, Flame, Heart, BookHeart, Gauge, DollarSign, Rocket, TrendingUp, ListTodo, LayoutGrid, Zap as SkillIcon, GitBranch, PlusCircle, Store, Gem, RotateCcw, BrainCircuit, Bed, FolderKanban } from 'lucide-react';
import { useTheme } from 'next-themes';
import { DailyResetDialog } from '@/components/daily-reset-dialog';
import type { Goal, Subtask, GoalPriority } from '@/types/goal';
import { cn, formatMilliseconds } from '@/lib/utils';
import type { TitleDefinition, EarnedBadge } from '@/types/titles';
import { SESSION_TITLES, TOTAL_TIME_TITLES, getHighestTitle } from '@/types/titles';
import { AchievementTracker } from '@/components/achievement-tracker';
import { useToast } from '@/hooks/use-toast';
import { TitleInfoPopover } from '@/components/title-info-popover';
import { WakeUpTimer } from '@/components/wake-up-timer';
import { HourlyActivityBar } from '@/components/hourly-activity-bar';
import { TooltipProvider, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ADHDCheckpointTimer } from '@/components/ADHD-checkpoint-timer';
import { RegretLog } from '@/components/regret-log';
import type { RegretEntry } from '@/types/regret';
import { GoalOrientedTimer } from '@/components/goal-oriented-timer';
import { CostOfDistraction } from '@/components/cost-of-distraction';
import { ConcentrationTimer } from '@/components/concentration-timer';
import { MissionTimer } from '@/components/mission-timer';
import { ProductivityBalance } from '@/components/productivity-balance';
import { TaskScheduler } from '@/components/task-scheduler';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Skill, Condition } from '@/types/skill';
import { SkillTree } from '@/components/skill-tree';
import type { StoreItem, Purchase } from '@/types/store';
import { RewardsStore } from '@/components/rewards-store';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { DistractionAlarm } from '@/components/distraction-alarm';
import type { DopamineSource, DopamineLog } from '@/types/dopamine';
import { DopamineTracker } from '@/components/dopamine-tracker';
import type { SleepProudItem } from '@/types/sleep-proud';
import { SleepProudList } from '@/components/sleep-proud-list';
import { LongTaskManager } from '@/components/long-task-manager';
import type { LongTask } from '@/types/long-task';


const LOCAL_STORAGE_GOALS = 'goals';
const LOCAL_STORAGE_COMPLETED_GOALS = 'completedGoals';
const LOCAL_STORAGE_LAST_VISIT = 'lastVisitDate'; // For goals reset
const LOCAL_STORAGE_QUOTE = 'dailyQuote';
const LOCAL_STORAGE_QUOTE_DATE = 'quoteDate';
const LOCAL_STORAGE_TOTAL_STUDY_TIME = 'totalStudyTimeMs';
const LOCAL_STORAGE_EARNED_BADGES = 'earnedBadges';
const LOCAL_STORAGE_DAILY_GOAL_STUDY_TIME = 'dailyGoalStudyTime';
const LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY = 'achievedStudyTimeTodayMs';
const LOCAL_STORAGE_HOURLY_STUDY_DATA = 'goalscapeHourlyStudyData';
const LOCAL_STORAGE_HOURLY_STUDY_DATE = 'goalscapeHourlyStudyDate';
const LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATA = 'goalscapeBackedUpHourlyStudyData';
const LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATE = 'goalscapeBackedUpHourlyStudyDate';
const LOCAL_STORAGE_PRODUCTIVITY_MODE = 'goalscapeProductivityMode';
const LOCAL_STORAGE_REGRETS = 'goalscapeRegrets';
const LOCAL_STORAGE_REMIND_WITH_REGRETS = 'goalscapeRemindWithRegrets';
const LOCAL_STORAGE_HOURLY_RATE = 'goalscapeHourlyRate';
const LOCAL_STORAGE_SKILLS = 'goalscapeSkills';
const LOCAL_STORAGE_STORE_ITEMS = 'goalscapeStoreItems';
const LOCAL_STORAGE_PURCHASE_HISTORY = 'goalscapePurchaseHistory';
const LOCAL_STORAGE_DOPAMINE_SOURCES = 'goalscapeDopamineSources';
const LOCAL_STORAGE_DOPAMINE_LOGS = 'goalscapeDopamineLogs';
const LOCAL_STORAGE_SLEEP_PROUD_ITEMS = 'goalscapeSleepProudItems';
const LOCAL_STORAGE_LONG_TASKS = 'goalscapeLongTasks';


const DEFAULT_DAILY_GOAL_STUDY_TIME = 60;
const DEFAULT_HOURLY_RATE = 20;
type ProductivityMode = 'guilt' | 'motivational';

// Static data for initial skill tree setup
const initialSkills: Skill[] = [
  {
    id: 'os_concepts',
    name: 'Operating Systems Basics',
    description: 'Understand core OS concepts by completing textbook chapters.',
    conditions: [
      {
        type: 'task_completion',
        description: 'Finish chapters of "Operating System Concepts"',
        target: 13,
        current: 0,
      },
    ],
    reward: { badge: 'OS Novice', skillPoints: 100 },
    status: 'locked',
    level: 'Beginner',
  },
  {
    id: 'js_mastery',
    name: 'JavaScript Fundamentals',
    description: 'Master the fundamentals of JavaScript by solving coding challenges.',
    conditions: [
        {
            type: 'task_completion',
            description: 'Solve JS coding problems',
            target: 20,
            current: 0,
        }
    ],
    reward: { badge: 'JS Apprentice', skillPoints: 150 },
    status: 'locked',
    level: 'Beginner',
  },
   {
    id: 'advanced_os',
    name: 'Advanced OS',
    description: 'Dive deep into advanced topics like distributed systems and security.',
    dependencies: ['os_concepts'],
    conditions: [
        {
            type: 'task_completion',
            description: 'Complete advanced OS assignments',
            target: 5,
            current: 0,
        },
    ],
    reward: { badge: 'OS Adept', skillPoints: 250 },
    status: 'locked',
    level: 'Intermediate',
  },
];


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

  const [totalStudyTimeMs, setTotalStudyTimeMs] = useState<number>(0);
  const [earnedBadges, setEarnedBadges] = useState<EarnedBadge[]>([]);
  const [currentSessionTitle, setCurrentSessionTitle] = useState<TitleDefinition | null>(null);
  const [currentTotalTitle, setCurrentTotalTitle] = useState<TitleDefinition | null>(null);

  const [dailyGoalStudyTime, setDailyGoalStudyTime] = useState<number>(DEFAULT_DAILY_GOAL_STUDY_TIME);
  const [achievedStudyTimeTodayMs, setAchievedStudyTimeTodayMs] = useState<number>(0);

  const [isTimerActive, setIsTimerActive] = useState<boolean>(false);
  const [isStopwatchActive, setIsStopwatchActive] = useState<boolean>(false);
  const [isADHDTimerActive, setIsADHDTimerActive] = useState<boolean>(false);
  const isStudyActive = isTimerActive || isStopwatchActive || isADHDTimerActive;

  const [studyMinutesPerHour, setStudyMinutesPerHour] = useState<number[]>(new Array(24).fill(0));
  const [lastHourlyDataResetDate, setLastHourlyDataResetDate] = useState<string | null>(null); 

  const [backedUpStudyMinutesPerHour, setBackedUpStudyMinutesPerHour] = useState<number[] | null>(null);
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(null);

  const [productivityMode, setProductivityMode] = useState<ProductivityMode>('motivational');
  const [firstWakeUpTime, setFirstWakeUpTime] = useState<number | null>(null);
  const [wakeUpLastTickTime, setWakeUpLastTickTime] = useState<number | null>(null);
  const [accumulatedStudiedMs, setAccumulatedStudiedMs] = useState<number>(0);
  const [accumulatedWastedMs, setAccumulatedWastedMs] = useState<number>(0);

  // Regret Log State
  const [regrets, setRegrets] = useState<RegretEntry[]>([]);
  const [reflection, setReflection] = useState<string | null>(null);
  const [isReflectionLoading, setIsReflectionLoading] = useState<boolean>(false);
  const [remindWithRegrets, setRemindWithRegrets] = useState<boolean>(false);
  const [hourlyRate, setHourlyRate] = useState<number>(DEFAULT_HOURLY_RATE);
  const [skills, setSkills] = useState<Skill[]>([]);
  
  // Store State
  const [storeItems, setStoreItems] = useState<StoreItem[]>([]);
  const [purchaseHistory, setPurchaseHistory] = useState<Purchase[]>([]);
  const [showResetPointsDialog, setShowResetPointsDialog] = useState(false);

  // Dopamine Tracker State
  const [dopamineSources, setDopamineSources] = useState<DopamineSource[]>([]);
  const [dopamineLogs, setDopamineLogs] = useState<DopamineLog[]>([]);

  // Sleep Proud List State
  const [sleepProudItems, setSleepProudItems] = useState<SleepProudItem[]>([]);
  
  // Long Task Manager State
  const [longTasks, setLongTasks] = useState<LongTask[]>([]);


  const points = Math.floor(totalStudyTimeMs / 60000);


  const updateProgress = useCallback((currentGoals: Goal[], currentCompletedGoals: Goal[]) => {
    let totalItems = 0; let completedItems = 0;
    [...currentGoals, ...currentCompletedGoals].forEach(goal => {
        if (goal.subtasks && goal.subtasks.length > 0) { totalItems += goal.subtasks.length; completedItems += goal.subtasks.filter(st => st.completed).length; }
        else { totalItems += 1; if (goal.completed) { completedItems +=1; } }
    });
    const newProgress = totalItems === 0 ? 0 : Math.min(100, Math.max(0, Math.round((completedItems / totalItems) * 100)));
    setProgress(newProgress);
  }, []);

  const fetchQuote = useCallback(async (mode: ProductivityMode) => {
    setIsLoadingQuote(true);
    try {
      const result = await generateMotivationalQuote({ mode });
      const quote = result?.quote;
      if (quote) {
        setMotivationalQuote(quote);
        if (typeof window !== 'undefined') {
          localStorage.setItem(LOCAL_STORAGE_QUOTE, JSON.stringify(quote));
          localStorage.setItem(LOCAL_STORAGE_QUOTE_DATE, new Date().toDateString());
        }
      } else {
        throw new Error("No quote returned");
      }
    } catch (error) {
      console.error('Error fetching quote:', error);
      setMotivationalQuote({
        text: 'Keep pushing forward!',
        author: 'Goalscape'
      });
    } finally {
      setIsLoadingQuote(false);
    }
  }, []);

  useEffect(() => { setIsMounted(true); }, []);

  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    
    const today = new Date().toDateString();

    const storedGoals = localStorage.getItem(LOCAL_STORAGE_GOALS);
    const storedCompletedGoals = localStorage.getItem(LOCAL_STORAGE_COMPLETED_GOALS);
    let loadedGoals: Goal[] = []; let loadedCompletedGoals: Goal[] = [];
    try { if (storedGoals) loadedGoals = JSON.parse(storedGoals); if (storedCompletedGoals) loadedCompletedGoals = JSON.parse(storedCompletedGoals); } catch (error) { console.error("Error parsing goals:", error); }
    setGoals(loadedGoals); setCompletedGoals(loadedCompletedGoals); updateProgress(loadedGoals, loadedCompletedGoals);
    
    const storedRegrets = localStorage.getItem(LOCAL_STORAGE_REGRETS);
    if(storedRegrets) { try { setRegrets(JSON.parse(storedRegrets)); } catch (e) { console.error("Error parsing regrets:", e); }}
    
    const storedRemindWithRegrets = localStorage.getItem(LOCAL_STORAGE_REMIND_WITH_REGRETS);
    setRemindWithRegrets(storedRemindWithRegrets === 'true');

    const storedSkills = localStorage.getItem(LOCAL_STORAGE_SKILLS);
    if (storedSkills) {
      try { 
        const parsedSkills = JSON.parse(storedSkills);
        setSkills(parsedSkills.length > 0 ? parsedSkills : initialSkills);
      } catch (e) { 
        console.error("Error parsing skills:", e); 
        setSkills(initialSkills);
      }
    } else {
      setSkills(initialSkills);
    }

    const storedStoreItems = localStorage.getItem(LOCAL_STORAGE_STORE_ITEMS);
    if (storedStoreItems) {
      try { setStoreItems(JSON.parse(storedStoreItems)); }
      catch (e) { console.error("Error parsing store items:", e); }
    }
    const storedPurchaseHistory = localStorage.getItem(LOCAL_STORAGE_PURCHASE_HISTORY);
    if (storedPurchaseHistory) {
        try { setPurchaseHistory(JSON.parse(storedPurchaseHistory)); }
        catch (e) { console.error("Error parsing purchase history:", e); }
    }

    const storedDopamineSources = localStorage.getItem(LOCAL_STORAGE_DOPAMINE_SOURCES);
    if (storedDopamineSources) {
        try { setDopamineSources(JSON.parse(storedDopamineSources)); }
        catch (e) { console.error("Error parsing dopamine sources:", e); }
    }
    const storedDopamineLogs = localStorage.getItem(LOCAL_STORAGE_DOPAMINE_LOGS);
    if (storedDopamineLogs) {
        try { setDopamineLogs(JSON.parse(storedDopamineLogs)); }
        catch (e) { console.error("Error parsing dopamine logs:", e); }
    }

    const storedSleepProudItems = localStorage.getItem(LOCAL_STORAGE_SLEEP_PROUD_ITEMS);
    if (storedSleepProudItems) {
        try { setSleepProudItems(JSON.parse(storedSleepProudItems)); }
        catch (e) { console.error("Error parsing sleep proud items:", e); }
    }
    
    const storedLongTasks = localStorage.getItem(LOCAL_STORAGE_LONG_TASKS);
    if (storedLongTasks) {
        try { setLongTasks(JSON.parse(storedLongTasks)); }
        catch (e) { console.error("Error parsing long tasks:", e); }
    }


    const storedLastVisit = localStorage.getItem(LOCAL_STORAGE_LAST_VISIT);
    if (storedLastVisit && storedLastVisit !== today) { 
        setShowResetDialog(true); 
        setAchievedStudyTimeTodayMs(0); localStorage.setItem(LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY, '0'); 
        // Reset sleep proud items for the new day
        setSleepProudItems(prev => prev.map(item => ({...item, completed: false})));
    } else if (!storedLastVisit) { 
        localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, today); 
    }
    const storedAchievedStudyTimeToday = localStorage.getItem(LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY);
     if (storedAchievedStudyTimeToday) {
        const parsedAchievedTime = parseInt(storedAchievedStudyTimeToday, 10);
        if (storedLastVisit === today) { setAchievedStudyTimeTodayMs(parsedAchievedTime); } else {setAchievedStudyTimeTodayMs(0);} 
    }

    const storedHourlyDate = localStorage.getItem(LOCAL_STORAGE_HOURLY_STUDY_DATE);
    let loadedStudyMinutesPerHour = new Array(24).fill(0);
    if (storedHourlyDate === today) {
        const storedHourlyData = localStorage.getItem(LOCAL_STORAGE_HOURLY_STUDY_DATA);
        if (storedHourlyData) { try { loadedStudyMinutesPerHour = JSON.parse(storedHourlyData); } catch (e) { console.error("Error parsing hourly data", e); } }
    } else {
        localStorage.setItem(LOCAL_STORAGE_HOURLY_STUDY_DATA, JSON.stringify(loadedStudyMinutesPerHour)); 
        localStorage.setItem(LOCAL_STORAGE_HOURLY_STUDY_DATE, today);
        localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATA); 
        localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATE);
        setBackedUpStudyMinutesPerHour(null);
        setLastBackupDate(null);
    }
    setStudyMinutesPerHour(loadedStudyMinutesPerHour);
    setLastHourlyDataResetDate(today);

    const storedBackupDate = localStorage.getItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATE);
    if (storedBackupDate === today) {
      const storedBackupData = localStorage.getItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATA);
      if (storedBackupData) { try { setBackedUpStudyMinutesPerHour(JSON.parse(storedBackupData)); setLastBackupDate(today); } catch (e) { console.error("Error parsing backed up hourly data", e); } }
    } else { 
        localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATA);
        localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATE);
        setBackedUpStudyMinutesPerHour(null);
        setLastBackupDate(null);
    }

    const storedMode = localStorage.getItem(LOCAL_STORAGE_PRODUCTIVITY_MODE);
    const initialMode = storedMode === 'guilt' || storedMode === 'motivational' ? storedMode : 'motivational';
    setProductivityMode(initialMode);

    const storedQuote = localStorage.getItem(LOCAL_STORAGE_QUOTE); const storedQuoteDate = localStorage.getItem(LOCAL_STORAGE_QUOTE_DATE);
    let parsedQuote: Quote | null = null; try { if (storedQuote && storedQuoteDate === today) parsedQuote = JSON.parse(storedQuote); } catch (error) { console.error("Error parsing quote:", error); }
    if (parsedQuote) { setMotivationalQuote(parsedQuote); setIsLoadingQuote(false); } else { fetchQuote(initialMode); }
    
    const storedTotalTime = localStorage.getItem(LOCAL_STORAGE_TOTAL_STUDY_TIME); const storedBadges = localStorage.getItem(LOCAL_STORAGE_EARNED_BADGES);
    let loadedTotalTime = 0; let loadedBadges: EarnedBadge[] = [];
    try { if (storedTotalTime) loadedTotalTime = parseInt(storedTotalTime, 10); if (storedBadges) loadedBadges = JSON.parse(storedBadges); } catch(error) { console.error("Error parsing gamification data:", error); }
    setTotalStudyTimeMs(loadedTotalTime || 0); setEarnedBadges(loadedBadges);
    
    const storedDailyGoalStudyTime = localStorage.getItem(LOCAL_STORAGE_DAILY_GOAL_STUDY_TIME);
    if (storedDailyGoalStudyTime) setDailyGoalStudyTime(parseInt(storedDailyGoalStudyTime, 10)); else setDailyGoalStudyTime(DEFAULT_DAILY_GOAL_STUDY_TIME);
    
    setCurrentTotalTitle(getHighestTitle(loadedTotalTime || 0, TOTAL_TIME_TITLES));

    const storedHourlyRate = localStorage.getItem(LOCAL_STORAGE_HOURLY_RATE);
    if (storedHourlyRate) setHourlyRate(parseFloat(storedHourlyRate)); else setHourlyRate(DEFAULT_HOURLY_RATE);

  }, [isMounted, fetchQuote, updateProgress]); 

  // Effect to save productivity mode
  useEffect(() => {
      if (!isMounted || typeof window === 'undefined') return;
      localStorage.setItem(LOCAL_STORAGE_PRODUCTIVITY_MODE, productivityMode);
  }, [productivityMode, isMounted]);
  
  // Effect to save remind with regrets mode
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    localStorage.setItem(LOCAL_STORAGE_REMIND_WITH_REGRETS, JSON.stringify(remindWithRegrets));
  }, [remindWithRegrets, isMounted]);

  // Effect to save hourly rate
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    localStorage.setItem(LOCAL_STORAGE_HOURLY_RATE, hourlyRate.toString());
  }, [hourlyRate, isMounted]);


  // Effect to re-fetch quote when mode changes
  useEffect(() => {
    if (!isMounted) return;
    const storedQuoteDate = localStorage.getItem(LOCAL_STORAGE_QUOTE_DATE);
    const today = new Date().toDateString();
    // Fetch a new quote if the date is old OR if the mode has just been toggled.
    // The second condition is implicit because this effect runs when productivityMode changes.
    if(storedQuoteDate !== today) {
        fetchQuote(productivityMode);
    }
  }, [productivityMode, isMounted, fetchQuote]);


  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_GOALS, JSON.stringify(goals)); updateProgress(goals, completedGoals); } catch (error) { console.error("Error saving goals:", error); } }, [goals, isMounted, completedGoals, updateProgress]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_COMPLETED_GOALS, JSON.stringify(completedGoals)); updateProgress(goals, completedGoals); } catch (error) { console.error("Error saving completed goals:", error); } }, [completedGoals, isMounted, goals, updateProgress]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_REGRETS, JSON.stringify(regrets)); } catch (error) { console.error("Error saving regrets:", error); } }, [regrets, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_SKILLS, JSON.stringify(skills)); } catch (error) { console.error("Error saving skills:", error); } }, [skills, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_STORE_ITEMS, JSON.stringify(storeItems)); } catch (error) { console.error("Error saving store items:", error); } }, [storeItems, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_PURCHASE_HISTORY, JSON.stringify(purchaseHistory)); } catch (error) { console.error("Error saving purchase history:", error); } }, [purchaseHistory, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; localStorage.setItem(LOCAL_STORAGE_TOTAL_STUDY_TIME, totalStudyTimeMs.toString()); }, [totalStudyTimeMs, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_EARNED_BADGES, JSON.stringify(earnedBadges)); } catch (error) { console.error("Error saving badges:", error); } }, [earnedBadges, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; localStorage.setItem(LOCAL_STORAGE_DAILY_GOAL_STUDY_TIME, dailyGoalStudyTime.toString()); }, [dailyGoalStudyTime, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; localStorage.setItem(LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY, achievedStudyTimeTodayMs.toString()); }, [achievedStudyTimeTodayMs, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined' || !lastHourlyDataResetDate) return; localStorage.setItem(LOCAL_STORAGE_HOURLY_STUDY_DATA, JSON.stringify(studyMinutesPerHour)); localStorage.setItem(LOCAL_STORAGE_HOURLY_STUDY_DATE, lastHourlyDataResetDate); }, [studyMinutesPerHour, lastHourlyDataResetDate, isMounted]);
  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') return;
    if (backedUpStudyMinutesPerHour && lastBackupDate) {
      localStorage.setItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATA, JSON.stringify(backedUpStudyMinutesPerHour));
      localStorage.setItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATE, lastBackupDate);
    } else {
      localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATA);
      localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATE);
    }
  }, [backedUpStudyMinutesPerHour, lastBackupDate, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_DOPAMINE_SOURCES, JSON.stringify(dopamineSources)); } catch (error) { console.error("Error saving dopamine sources:", error); } }, [dopamineSources, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_DOPAMINE_LOGS, JSON.stringify(dopamineLogs)); } catch (error) { console.error("Error saving dopamine logs:", error); } }, [dopamineLogs, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_SLEEP_PROUD_ITEMS, JSON.stringify(sleepProudItems)); } catch (error) { console.error("Error saving sleep proud items:", error); } }, [sleepProudItems, isMounted]);
  useEffect(() => { if (!isMounted || typeof window === 'undefined') return; try { localStorage.setItem(LOCAL_STORAGE_LONG_TASKS, JSON.stringify(longTasks)); } catch (error) { console.error("Error saving long tasks:", error); } }, [longTasks, isMounted]);

  // Effect for dynamic background brightness based on productivity
  useEffect(() => {
    if (!isMounted) return;

    if (!firstWakeUpTime) {
      document.documentElement.style.removeProperty('--background');
      document.documentElement.style.removeProperty('--secondary');
      document.documentElement.style.removeProperty('--card');
      return;
    }

    const totalTime = accumulatedStudiedMs + accumulatedWastedMs;
    // Set a neutral color ratio (0.5) if no time is tracked yet to avoid NaN.
    const productivityRatio = totalTime > 0 ? Math.min(1, Math.max(0, accumulatedStudiedMs / totalTime)) : 0.5;

    const isDark = theme === 'dark';

    const lerp = (min: number, max: number, ratio: number) => min + (max - min) * ratio;

    const bgConfig = isDark 
      ? { h: 222, s: { min: 30, max: 45 }, l: { min: 8, max: 15 } }
      : { h: 220, s: { min: 15, max: 25 }, l: { min: 92, max: 100 } };
    
    const secConfig = isDark
      ? { h: 222, s: { min: 20, max: 35 }, l: { min: 20, max: 30 } }
      : { h: 220, s: { min: 8, max: 15 }, l: { min: 88, max: 94 } };
      
    const cardConfig = isDark
      ? { h: 222, s: { min: 30, max: 40 }, l: { min: 14, max: 20 } }
      : { h: 0, s: { min: 0, max: 0 }, l: { min: 97, max: 100 } };

    const calculateHsl = (config: typeof bgConfig) => {
      const s = lerp(config.s.min, config.s.max, productivityRatio);
      const l = lerp(config.l.min, config.l.max, productivityRatio);
      return `${config.h} ${s}% ${l}%`;
    };

    document.documentElement.style.setProperty('--background', calculateHsl(bgConfig));
    document.documentElement.style.setProperty('--secondary', calculateHsl(secConfig));
    document.documentElement.style.setProperty('--card', calculateHsl(cardConfig));

  }, [accumulatedStudiedMs, accumulatedWastedMs, firstWakeUpTime, theme, isMounted]);

  const handleIncrementSkillCondition = useCallback((skillId: string, conditionIndex: number) => {
    setSkills(prevSkills => {
        const newSkills = JSON.parse(JSON.stringify(prevSkills));
        const skillToUpdateIndex = newSkills.findIndex((s: Skill) => s.id === skillId);

        if (skillToUpdateIndex === -1) return prevSkills;
        
        const skillToUpdate = newSkills[skillToUpdateIndex];
        const conditionToUpdate = skillToUpdate.conditions[conditionIndex];

        if (conditionToUpdate.current < conditionToUpdate.target) {
            conditionToUpdate.current += 1;

            const dependenciesMet = !skillToUpdate.dependencies || skillToUpdate.dependencies.every((depId: string) => {
                const dependencySkill = newSkills.find((s: Skill) => s.id === depId);
                return dependencySkill && dependencySkill.status === 'unlocked';
            });

            if (dependenciesMet && skillToUpdate.status === 'locked') {
                skillToUpdate.status = 'in_progress';
            }

            const allConditionsMet = skillToUpdate.conditions.every((c: Condition) => c.current >= c.target);
            if (allConditionsMet && skillToUpdate.status !== 'unlocked') {
                skillToUpdate.status = 'unlocked';
                toast({
                    title: '🎉 Skill Unlocked!',
                    description: `You've mastered "${skillToUpdate.name}" and earned ${skillToUpdate.reward.skillPoints} points!`,
                });
            }

            newSkills[skillToUpdateIndex] = skillToUpdate;
            return newSkills;
        }

        return prevSkills;
    });
  }, [toast]);

  const updateSkillOnGoalCompletion = useCallback((goalText: string) => {
      const lowerCaseGoalText = goalText.toLowerCase();
      
      const skillsToUpdate: { skillId: string; conditionIndex: number }[] = [];

      skills.forEach(skill => {
          if (skill.status === 'unlocked') return;

          const dependenciesMet = !skill.dependencies || skill.dependencies.every(depId => {
              const dependencySkill = skills.find(s => s.id === depId);
              return dependencySkill && dependencySkill.status === 'unlocked';
          });

          if (!dependenciesMet) return;

          skill.conditions.forEach((condition, index) => {
              if (
                  condition.type === 'task_completion' &&
                  lowerCaseGoalText.includes(condition.description.toLowerCase()) &&
                  condition.current < condition.target
              ) {
                  skillsToUpdate.push({ skillId: skill.id, conditionIndex: index });
              }
          });
      });

      if (skillsToUpdate.length > 0) {
        skillsToUpdate.forEach(update => {
            handleIncrementSkillCondition(update.skillId, update.conditionIndex);
        });
      }
  }, [skills, handleIncrementSkillCondition]);


  const addGoal = (text: string, approximateTimeMinutes?: number) => {
    const newGoal: Goal = { 
        id: Date.now().toString(), 
        text, 
        completed: false, 
        subtasks: [], 
        approximateTimeMs: approximateTimeMinutes ? approximateTimeMinutes * 60 * 1000 : undefined,
        priority: 'medium' // Default priority
    };
    setGoals(prev => [newGoal, ...prev]);
  };

  const toggleGoal = (id: string) => {
    let goalToMove: Goal | undefined; let sourceList: 'today' | 'completed' | undefined;
    const todayGoal = goals.find(g => g.id === id); if (todayGoal) { goalToMove = { ...todayGoal }; sourceList = 'today'; }
    else { const completedGoal = completedGoals.find(g => g.id === id); if (completedGoal) { goalToMove = { ...completedGoal }; sourceList = 'completed'; } }
    if (!goalToMove || !sourceList) return; const isCompleting = sourceList === 'today'; goalToMove.completed = isCompleting;
    if (goalToMove.subtasks) { goalToMove.subtasks = goalToMove.subtasks.map(st => ({ ...st, completed: isCompleting })); }
    
    if (isCompleting) { 
      setGoals(prev => prev.filter(g => g.id !== id)); 
      setCompletedGoals(prev => [goalToMove!, ...prev]); 
      updateSkillOnGoalCompletion(goalToMove.text);
      if (goalToMove.subtasks) {
        goalToMove.subtasks.forEach(st => updateSkillOnGoalCompletion(st.text));
      }
    } else { 
      setCompletedGoals(prev => prev.filter(g => g.id !== id)); 
      setGoals(prev => [goalToMove!, ...prev]); 
    }
  };
  const deleteGoal = (id: string, listType: 'today' | 'completed') => {
    if (listType === 'today') setGoals(prev => prev.filter(g => g.id !== id)); else setCompletedGoals(prev => prev.filter(g => g.id !== id));
  };

  const editGoal = (id: string, updates: Partial<Omit<Goal, 'id' | 'subtasks'>>, listType: 'today' | 'completed') => {
    const updateList = (list: Goal[]) => list.map(g => g.id === id ? { ...g, ...updates } : g );
    if (listType === 'today') setGoals(updateList); else setCompletedGoals(updateList);
  };

  const addSubtask = (goalId: string, text: string, approximateTimeMinutes?: number) => {
    const newSubtask: Subtask = { id: Date.now().toString(), text, completed: false, approximateTimeMs: approximateTimeMinutes ? approximateTimeMinutes * 60 * 1000 : undefined };
    let parentGoalListType: 'today' | 'completed' | null = null; let parentGoal = goals.find(g => g.id === goalId);
    if (parentGoal) parentGoalListType = 'today'; else { parentGoal = completedGoals.find(g => g.id === goalId); if (parentGoal) parentGoalListType = 'completed'; }
    if (!parentGoal || !parentGoalListType) return; const updatedParentGoal: Goal = { ...parentGoal, subtasks: [...(parentGoal.subtasks || []), newSubtask], completed: false };
    if (parentGoalListType === 'today') { setGoals(prev => prev.map(g => g.id === goalId ? updatedParentGoal : g)); }
    else { setCompletedGoals(prev => prev.filter(g => g.id !== goalId)); setGoals(prev => [updatedParentGoal, ...prev]); }
  };
  const toggleSubtask = (goalId: string, subtaskId: string) => {
    let parentGoal: Goal | undefined; let parentListType: 'today' | 'completed' | undefined;
    parentGoal = goals.find(g => g.id === goalId); if (parentGoal) parentListType = 'today'; else { parentGoal = completedGoals.find(g => g.id === goalId); if (parentGoal) parentListType = 'completed'; }
    if (!parentGoal || !parentListType) return; 
    
    let toggledSubtask: Subtask | undefined;
    const updatedSubtasks = parentGoal.subtasks?.map(st => {
      if (st.id === subtaskId) {
        toggledSubtask = { ...st, completed: !st.completed };
        return toggledSubtask;
      }
      return st;
    }) || [];

    if (toggledSubtask?.completed) {
      updateSkillOnGoalCompletion(toggledSubtask.text);
    }

    const allSubtasksCompleted = updatedSubtasks.length > 0 && updatedSubtasks.every(st => st.completed); const updatedGoal: Goal = { ...parentGoal, subtasks: updatedSubtasks, completed: allSubtasksCompleted };
    if (allSubtasksCompleted && parentListType === 'today') { setGoals(prev => prev.filter(g => g.id !== goalId)); setCompletedGoals(prev => [updatedGoal, ...prev]); }
    else if (!allSubtasksCompleted && parentListType === 'completed') { setCompletedGoals(prev => prev.filter(g => g.id !== goalId)); setGoals(prev => [updatedGoal, ...prev]); }
    else { if (parentListType === 'today') setGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g)); else setCompletedGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g)); }
  };
  const deleteSubtask = (goalId: string, subtaskId: string) => {
    let parentGoal: Goal | undefined; let parentListType: 'today' | 'completed' | undefined;
    parentGoal = goals.find(g => g.id === goalId); if (parentGoal) parentListType = 'today'; else { parentGoal = completedGoals.find(g => g.id === goalId); if (parentGoal) parentListType = 'completed'; }
    if (!parentGoal || !parentListType) return; const updatedSubtasks = parentGoal.subtasks?.filter(st => st.id !== subtaskId) || [];
    const hasRemainingSubtasks = updatedSubtasks.length > 0; const allRemainingSubtasksCompleted = hasRemainingSubtasks ? updatedSubtasks.every(st => st.completed) : false;
    const newParentCompletedStatus = hasRemainingSubtasks ? allRemainingSubtasksCompleted : (updatedSubtasks.length === 0 ? parentGoal.completed : false) ;
    const updatedGoal: Goal = { ...parentGoal, subtasks: updatedSubtasks, completed: newParentCompletedStatus };
    if (newParentCompletedStatus && parentListType === 'today' && hasRemainingSubtasks) { setGoals(prev => prev.filter(g => g.id !== goalId)); setCompletedGoals(prev => [updatedGoal, ...prev]); }
    else if (!newParentCompletedStatus && parentListType === 'completed') { setCompletedGoals(prev => prev.filter(g => g.id !== goalId)); setGoals(prev => [updatedGoal, ...prev]); }
    else { if (parentListType === 'today') setGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g)); else setCompletedGoals(prev => prev.map(g => g.id === goalId ? updatedGoal : g)); }
  };
  const editSubtask = (goalId: string, subtaskId: string, newText: string, newApproxTimeMinutes?: number) => {
    const updateGoalList = (list: Goal[]) => list.map(goal => { if (goal.id === goalId) { const updatedSubtasks = goal.subtasks?.map(st => st.id === subtaskId ? { ...st, text: newText, approximateTimeMs: newApproxTimeMinutes !== undefined ? newApproxTimeMinutes * 60 * 1000 : undefined } : st ) || []; return { ...goal, subtasks: updatedSubtasks }; } return goal; });
    setGoals(prevGoals => updateGoalList(prevGoals)); setCompletedGoals(prevCompleted => updateGoalList(prevCompleted));
  };

  const addRegret = useCallback(async (title: string, description: string | undefined, emotion: string) => {
    const newRegret: RegretEntry = { id: Date.now().toString(), title, description, emotion, timestamp: Date.now() };
    setRegrets(prev => [newRegret, ...prev]);
    setIsReflectionLoading(true);
    try {
      const result = await generateReflection({ regretTitle: title, regretEmotion: emotion });
      setReflection(result.reflection);
    } catch (error) {
      console.error("Error generating reflection:", error);
      setReflection("It's okay to feel this way. What matters is how we move forward.");
    } finally {
      setIsReflectionLoading(false);
    }
  }, []);

  const deleteRegret = (id: string) => {
    setRegrets(prev => prev.filter(r => r.id !== id));
  };

  const addSkill = (newSkill: Omit<Skill, 'id' | 'status' | 'conditions'> & { conditions: Omit<Skill['conditions'][0], 'current'>[] }) => {
    const skillToAdd: Skill = {
      ...newSkill,
      id: newSkill.name.toLowerCase().replace(/\s+/g, '_') + '_' + Date.now(),
      status: 'locked',
      conditions: newSkill.conditions.map(c => ({...c, current: 0})),
    };
    setSkills(prev => [...prev, skillToAdd]);
  };

  const updateSkill = (updatedSkill: Skill) => {
    setSkills(prev => prev.map(s => s.id === updatedSkill.id ? updatedSkill : s));
  };

  const deleteSkill = (skillId: string) => {
    setSkills(prev => prev.filter(s => s.id !== skillId));
  }

  const saveStoreItem = (itemData: Omit<StoreItem, 'id'>, id?: string) => {
      if (id) {
          setStoreItems(prev => prev.map(item => item.id === id ? { ...item, ...itemData} : item));
          toast({ title: "✅ Reward Updated!", description: `"${itemData.name}" has been updated.`});
      } else {
          const newItem: StoreItem = { id: Date.now().toString(), ...itemData };
          setStoreItems(prev => [...prev, newItem]);
          toast({ title: "✨ New Reward Added!", description: `"${itemData.name}" is now available in the store.`});
      }
  }

  const deleteStoreItem = (id: string) => {
      const itemToDelete = storeItems.find(item => item.id === id);
      if (itemToDelete) {
        setStoreItems(prev => prev.filter(item => item.id !== id));
        toast({ title: "🗑️ Reward Removed", description: `"${itemToDelete.name}" has been removed from the store.`, variant: 'destructive'});
      }
  }

  const redeemStoreItem = (item: StoreItem) => {
      const costInMs = item.price * 60000;
      if (totalStudyTimeMs >= costInMs) {
          setTotalStudyTimeMs(prev => prev - costInMs);
          const newPurchase: Purchase = {
              id: Date.now().toString(),
              itemId: item.id,
              name: item.name,
              price: item.price,
              timestamp: Date.now()
          };
          setPurchaseHistory(prev => [newPurchase, ...prev]);
          toast({ title: "🎉 Reward Redeemed!", description: `You've successfully purchased "${item.name}". Enjoy!`});
      } else {
          toast({ title: "⚠️ Not Enough Points", description: `You need ${item.price} points, but you only have ${points}.`, variant: 'destructive'});
      }
  }

  const handleResetPoints = () => {
      setTotalStudyTimeMs(0);
      setPurchaseHistory([]); // Also clear purchase history
      setEarnedBadges(prev => prev.filter(b => b.type !== 'total')); // Clear total time badges
      toast({ title: "✨ Points Reset!", description: "Your points balance has been reset to zero." });
      setShowResetPointsDialog(false);
  }

  // Dopamine Tracker Functions
  const saveDopamineSource = (sourceData: Omit<DopamineSource, 'id'>, id?: string) => {
    if (id) {
        setDopamineSources(prev => prev.map(s => s.id === id ? { ...s, ...sourceData} : s));
        toast({ title: "✅ Source Updated", description: `"${sourceData.name}" has been updated.`});
    } else {
        const newSource = { id: Date.now().toString(), ...sourceData };
        setDopamineSources(prev => [...prev, newSource]);
        toast({ title: "✨ Source Added", description: `"${sourceData.name}" is now being tracked.`});
    }
  };

  const deleteDopamineSource = (id: string) => {
      const sourceToDelete = dopamineSources.find(s => s.id === id);
      if (sourceToDelete) {
        setDopamineSources(prev => prev.filter(s => s.id !== id));
        // Optional: also remove logs associated with this source
        setDopamineLogs(prev => prev.filter(log => log.sourceId !== id));
        toast({ title: "🗑️ Source Removed", description: `"${sourceToDelete.name}" has been removed.`, variant: 'destructive'});
      }
  };

  const logDopamineHit = (sourceId: string, note?: string) => {
      const newLog: DopamineLog = {
          id: Date.now().toString(),
          sourceId,
          timestamp: Date.now(),
          note: note,
      };
      setDopamineLogs(prev => [newLog, ...prev]);
      const source = dopamineSources.find(s => s.id === sourceId);
      toast({ title: `Hit logged for ${source?.name || 'source'}`});
  };
  
  const resetDopamineData = () => {
    setDopamineLogs([]);
    toast({ title: "Dopamine logs have been reset." });
  }

  // Sleep Proud List Functions
  const addSleepProudItem = (text: string) => {
    if (!text.trim()) return;
    const newItem: SleepProudItem = { id: Date.now().toString(), text, completed: false };
    setSleepProudItems(prev => [...prev, newItem]);
  };
  
  const toggleSleepProudItem = (id: string) => {
    setSleepProudItems(prev => prev.map(item => item.id === id ? { ...item, completed: !item.completed } : item));
  };
  
  const deleteSleepProudItem = (id: string) => {
    setSleepProudItems(prev => prev.filter(item => item.id !== id));
  };


  const resetAllDailyData = () => {
    const today = new Date().toDateString();
    const currentHourlyDataIsMeaningful = studyMinutesPerHour.some(minutes => minutes > 0);
    if (lastHourlyDataResetDate === today && currentHourlyDataIsMeaningful) {
        setBackedUpStudyMinutesPerHour([...studyMinutesPerHour]);
        setLastBackupDate(today);
        toast({ title: "Hourly Data Backed Up", description: "You can restore it if this reset was accidental.", variant: "default" });
    } else {
        setBackedUpStudyMinutesPerHour(null);
        setLastBackupDate(null);
    }
    setAchievedStudyTimeTodayMs(0);
    localStorage.setItem(LOCAL_STORAGE_ACHIEVED_STUDY_TIME_TODAY, '0');
    setStudyMinutesPerHour(new Array(24).fill(0));
    localStorage.setItem(LOCAL_STORAGE_HOURLY_STUDY_DATA, JSON.stringify(new Array(24).fill(0)));
    localStorage.setItem(LOCAL_STORAGE_HOURLY_STUDY_DATE, today);
    setLastHourlyDataResetDate(today); 
    localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, today);
    
    // Also reset the sleep proud list for the new day
    setSleepProudItems(prev => prev.map(item => ({...item, completed: false})));
  };

  const handleReviewGoals = () => {
    const goalsToReview = completedGoals.map(g => ({ ...g, completed: false, subtasks: g.subtasks?.map(st => ({ ...st, completed: false })) }));
    setGoals(prev => [...goalsToReview, ...prev]); setCompletedGoals([]); setShowResetDialog(false);
    resetAllDailyData();
  };
  const handleClearGoals = () => {
    setCompletedGoals([]); setShowResetDialog(false);
    resetAllDailyData();
  };
   const handleKeepGoals = () => { 
    setShowResetDialog(false); 
    const today = new Date().toDateString();
    if (typeof window !== 'undefined') { 
        localStorage.setItem(LOCAL_STORAGE_LAST_VISIT, today); 
        // Also reset sleep proud items if they choose to keep goals but it's a new day
        setSleepProudItems(prev => prev.map(item => ({...item, completed: false})));
    }
    const storedHourlyDate = localStorage.getItem(LOCAL_STORAGE_HOURLY_STUDY_DATE);
    if (storedHourlyDate !== today) {
        localStorage.setItem(LOCAL_STORAGE_HOURLY_STUDY_DATE, today);
        setLastHourlyDataResetDate(today); 
    }
    const storedBackupDate = localStorage.getItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATE);
    if (storedBackupDate && storedBackupDate !== today) {
        setBackedUpStudyMinutesPerHour(null);
        setLastBackupDate(null);
        localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATA);
        localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATE);
    }
 };

  const handleRestoreHourlyData = useCallback(() => {
    if (backedUpStudyMinutesPerHour && lastBackupDate === new Date().toDateString()) {
        setStudyMinutesPerHour([...backedUpStudyMinutesPerHour]);
        setLastHourlyDataResetDate(lastBackupDate); 
        setBackedUpStudyMinutesPerHour(null);
        setLastBackupDate(null);
        if (typeof window !== 'undefined') {
            localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATA);
            localStorage.removeItem(LOCAL_STORAGE_BACKED_UP_HOURLY_STUDY_DATE);
        }
        toast({ title: "Hourly Data Restored", description: "Your previous hourly study focus has been restored.", variant: "default" });
    } else {
        toast({ title: "Restore Failed", description: "No valid backup found for today.", variant: "destructive" });
    }
  }, [backedUpStudyMinutesPerHour, lastBackupDate, toast]);


  const checkAndAwardTotalTimeTitle = useCallback((newTotalTimeMs: number) => {
    const previousTotalTitle = currentTotalTitle;
    const newTotalTitle = getHighestTitle(newTotalTimeMs, TOTAL_TIME_TITLES);
    setCurrentTotalTitle(newTotalTitle);
    if (newTotalTitle && newTotalTitle.title !== previousTotalTitle?.title) {
      setEarnedBadges(prevBadges => {
        // Check against the most up-to-date state
        if (prevBadges.some(b => b.title === newTotalTitle.title && b.type === 'total')) {
          return prevBadges; // Do nothing if badge already exists
        }
        const badgeId = `total-${newTotalTitle.title}-${Date.now()}`;
        const newBadge: EarnedBadge = { id: badgeId, title: newTotalTitle.title, icon: newTotalTitle.icon, type: 'total', timestamp: Date.now(), totalDurationMs: newTotalTimeMs };
        toast({ title: `🌟 Rank Up!`, description: (<span className="flex items-center gap-1">You've achieved the rank of {newTotalTitle.icon} {newTotalTitle.title}! (Total: {formatMilliseconds(newTotalTimeMs, true)})</span>), variant: "default" });
        return [newBadge, ...prevBadges];
      });
    }
  }, [currentTotalTitle, toast]);

  const distributeStudyTimeAcrossHours = useCallback((durationMs: number, endTimestamp: number) => {
    setStudyMinutesPerHour(prevHourlyData => {
        const newHourlyData = [...prevHourlyData];
        const startTimestamp = endTimestamp - durationMs;
        let currentTimePointer = startTimestamp;

        while (currentTimePointer < endTimestamp) {
            const currentHourDate = new Date(currentTimePointer);
            const hour = currentHourDate.getHours();
            
            const endOfThisHour = new Date(currentHourDate);
            endOfThisHour.setHours(hour + 1, 0, 0, 0);

            const msInThisHourSegment = Math.min(endTimestamp, endOfThisHour.getTime()) - currentTimePointer;
            if (msInThisHourSegment <= 0) break;

            const minutesInThisHourSegment = msInThisHourSegment / (60 * 1000);
            newHourlyData[hour] = Math.min(60, (newHourlyData[hour] || 0) + minutesInThisHourSegment);
            
            currentTimePointer += msInThisHourSegment;
        }
        return newHourlyData;
    });
  }, []);

  const handleTimerTick = useCallback((tickMs: number) => {
    if (!isMounted || tickMs <= 0) return;
    const now = Date.now();
    setAchievedStudyTimeTodayMs(prev => prev + tickMs);
    setTotalStudyTimeMs(prevTotalTime => prevTotalTime + tickMs);
    distributeStudyTimeAcrossHours(tickMs, now);
  }, [isMounted, distributeStudyTimeAcrossHours]);

  const handleSessionGamification = useCallback((sessionDurationMs: number, sourceType: 'timer' | 'stopwatch') => {
    if (!isMounted || sessionDurationMs <= 0) return;
    const sessionTitle = getHighestTitle(sessionDurationMs, SESSION_TITLES);
    setCurrentSessionTitle(sessionTitle); 
    if (sessionTitle) {
      setEarnedBadges(prevBadges => {
        // Check against the most up-to-date state to prevent duplicates
        if (prevBadges.some(b => b.title === sessionTitle.title && b.type === 'session')) {
            return prevBadges; 
        }
        const badgeId = `${sourceType}-session-${sessionTitle.title}-${Date.now()}`;
        const newBadge: EarnedBadge = { id: badgeId, title: sessionTitle.title, icon: sessionTitle.icon, type: 'session', timestamp: Date.now(), sessionDurationMs: sessionDurationMs };
        
        toast({
            duration: 10000, // Make it last longer
            title: '🏆 Achievement Unlocked! 🏆',
            description: (
            <div className="mt-2 w-full text-center p-4 rounded-lg bg-background border-2 border-accent/50 shadow-lg">
                <p className="text-sm text-muted-foreground">You have earned the title of</p>
                <p className="text-2xl font-bold text-accent game-text-glow-accent my-2 flex items-center justify-center gap-2">
                    {sessionTitle.icon} {sessionTitle.title}
                </p>
                <p className="text-xs text-muted-foreground">
                    For a continuous focus session of <span className="font-semibold text-foreground">{formatMilliseconds(sessionDurationMs, true)}</span> on {new Date().toLocaleDateString()}.
                </p>
            </div>
            ),
        });

        return [newBadge, ...prevBadges];
      });
    }
  }, [isMounted, toast]);

  const handleStopwatchCompletion = useCallback((sessionData: { durationMs: number; actualSessionStartTimeMs: number}) => {
    if (!isMounted || sessionData.durationMs <= 0) return;
    const { durationMs, actualSessionStartTimeMs } = sessionData;
    const endTimeMs = actualSessionStartTimeMs + durationMs;
    setAchievedStudyTimeTodayMs(prev => prev + durationMs);
    setTotalStudyTimeMs(prevTotalTime => prevTotalTime + durationMs);
    handleSessionGamification(durationMs, 'stopwatch');
    distributeStudyTimeAcrossHours(durationMs, endTimeMs);
  }, [isMounted, handleSessionGamification, distributeStudyTimeAcrossHours]);

  // Effect to check for new total time titles when the total study time changes.
  useEffect(() => {
    if (!isMounted) return;
    checkAndAwardTotalTimeTitle(totalStudyTimeMs);
  }, [totalStudyTimeMs, isMounted, checkAndAwardTotalTimeTitle]);

  const handleTimerStateChange = useCallback((isActive: boolean) => { setIsTimerActive(isActive); }, []);
  const handleStopwatchStateChange = useCallback((isActive: boolean) => { setIsStopwatchActive(isActive); }, []);
  const handleADHDTimerStateChange = useCallback((isActive: boolean) => { setIsADHDTimerActive(isActive); }, []);

  const handleResetDailyStudyGoal = useCallback(() => {
    setDailyGoalStudyTime(DEFAULT_DAILY_GOAL_STUDY_TIME);
    if (achievedStudyTimeTodayMs > 0) {
        setAchievedStudyTimeTodayMs(0);
         toast({ title: "Daily Study Goal Reset", description: `Target reset to ${DEFAULT_DAILY_GOAL_STUDY_TIME} minutes. Today's achieved time also reset.`, variant: "default" });
    } else {
        toast({ title: "Daily Study Goal Reset", description: `Target reset to ${DEFAULT_DAILY_GOAL_STUDY_TIME} minutes.`, variant: "default" });
    }
  }, [toast, achievedStudyTimeTodayMs]);
  
  const handleTimerSessionEnd = useCallback((duration: number) => {
    handleSessionGamification(duration, 'timer');
  }, [handleSessionGamification]);


  const renderThemeToggle = () => {
    if (!isMounted) return <div className="h-5 w-5 animate-pulse bg-muted rounded-full" />; 
    return theme === 'light' ? <Moon className="h-5 w-5 text-accent" /> : <Sun className="h-5 w-5 text-accent" />;
  };
  const getProgressBarColor = (value: number): string => {
    const p = Math.max(0, Math.min(100, value)) / 100;
    // From red (0) to yellow (50) to green (100)
    const hue = p * 120;
    const saturation = p < 0.1 ? 70 : 60 + p * 30; // Desaturate at low values
    const lightness = 50 - (p * 5); // Slightly darken as it progresses
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  };
  const studyTimeProgress = dailyGoalStudyTime > 0 ? Math.min(100, Math.round((achievedStudyTimeTodayMs / (dailyGoalStudyTime * 60 * 1000)) * 100)) : 0;

  const canRestoreHourlyData = !!backedUpStudyMinutesPerHour && lastBackupDate === new Date().toDateString() && studyMinutesPerHour.every(m => m === 0);


  if (!isMounted) {
    return (
      <div className="min-h-screen flex flex-col p-4 md:p-8 bg-gradient-to-br from-background to-secondary/50 text-foreground transition-all duration-1500 ease-out items-center justify-center">
        <p className="text-lg text-muted-foreground">Loading Goalscape...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col p-4 md:p-8 bg-gradient-to-br from-background to-secondary/50 text-foreground transition-all duration-1500 ease-out">
      <header className="flex justify-between items-center mb-6 md:mb-10 border-b-2 border-primary/70 pb-4 shadow-md px-2 rounded-b-lg bg-card/50 backdrop-blur-sm">
        <div className="flex items-center gap-4">
            <h1 className="text-3xl md:text-4xl font-extrabold text-primary tracking-tight flex items-center gap-2 game-text-glow-primary">
              <Star className="h-7 w-7 text-accent animate-pulse-glow" /> Goalscape Quest
            </h1>
            <div className="flex items-center gap-2 font-bold text-lg text-amber-500 bg-amber-500/10 px-3 py-1.5 rounded-full border-2 border-amber-500/30 shadow-md">
                <Gem className="h-5 w-5" />
                <span>{points}</span>
                <span className="sr-only">Points</span>
            </div>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                         <Button onClick={() => setShowResetPointsDialog(true)} variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                           <RotateCcw className="h-4 w-4" />
                         </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Reset Points</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
        <TooltipProvider>
          <div className="flex items-center gap-1 md:gap-2">
              <TitleInfoPopover />
              <Tooltip>
                  <TooltipTrigger asChild>
                       <Button variant="ghost" size="icon" onClick={() => {
                          const newMode = productivityMode === 'guilt' ? 'motivational' : 'guilt';
                          setProductivityMode(newMode);
                          fetchQuote(newMode);
                        }} aria-label="Toggle productivity mode" className="rounded-full hover:bg-accent/20 transition-colors duration-200 transform hover:scale-110 hover:shadow-lg">
                         {productivityMode === 'guilt' ? <Flame className="h-5 w-5 text-destructive" /> : <Heart className="h-5 w-5 text-pink-500" />}
                       </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                      <p>Switch to {productivityMode === 'guilt' ? 'Supportive' : 'Tough Love'} Mode</p>
                  </TooltipContent>
              </Tooltip>
               <Tooltip>
                  <TooltipTrigger asChild>
                       <Button variant="ghost" size="icon" onClick={() => setRemindWithRegrets(!remindWithRegrets)} aria-label="Toggle regret reminders" className="rounded-full hover:bg-accent/20 transition-colors duration-200 transform hover:scale-110 hover:shadow-lg">
                         <BookHeart className={cn("h-5 w-5", remindWithRegrets ? "text-purple-500" : "text-muted-foreground")} />
                       </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                      <p>{remindWithRegrets ? "Disable" : "Enable"} Regret Reminders on Pause</p>
                  </TooltipContent>
              </Tooltip>
              <Tooltip>
                  <TooltipTrigger asChild>
                       <Button variant="ghost" size="icon" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label="Toggle theme" className="rounded-full hover:bg-accent/20 transition-colors duration-200 transform hover:scale-110 hover:shadow-lg">
                         {renderThemeToggle()}
                       </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                      <p>Toggle Theme</p>
                  </TooltipContent>
              </Tooltip>
          </div>
        </TooltipProvider>
      </header>

      <Card className="mb-6 md:mb-8 shadow-xl border-l-4 border-accent transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
        <CardContent className="p-5 text-center text-card-foreground">
          {isLoadingQuote ? ( <p className="italic text-muted-foreground animate-pulse">Fetching inspiration...</p> )
          : motivationalQuote ? ( <> <p className="italic text-xl mb-1 font-semibold text-shadow-sm">"{motivationalQuote.text}"</p> {motivationalQuote.author && ( <p className="text-md text-muted-foreground font-bold">- {motivationalQuote.author}</p> )} </> )
          : ( <p className="italic text-muted-foreground">Could not load quote.</p> )}
        </CardContent>
      </Card>
      
      {/* This component is now outside the tabs to run persistently */}
      <WakeUpTimer 
          isStudyActive={isStudyActive}
          onStateChange={(state) => {
              setFirstWakeUpTime(state.firstWakeUpTime);
              setWakeUpLastTickTime(state.lastTickTime);
              setAccumulatedStudiedMs(state.accumulatedStudiedMs);
              setAccumulatedWastedMs(state.accumulatedWastedMs);
          }}
      />


      <Tabs defaultValue="dashboard" className="w-full">
        <TabsList className="grid w-full grid-cols-7 mb-6">
          <TabsTrigger value="dashboard"><LayoutGrid className="h-4 w-4 mr-2" />Dashboard & Quests</TabsTrigger>
          <TabsTrigger value="long-tasks"><FolderKanban className="h-4 w-4 mr-2" />Long Tasks</TabsTrigger>
          <TabsTrigger value="focus"><TimerIcon className="h-4 w-4 mr-2" />Focus Tools</TabsTrigger>
          <TabsTrigger value="dopamine"><BrainCircuit className="h-4 w-4 mr-2" />Dopamine</TabsTrigger>
          <TabsTrigger value="skills"><GitBranch className="h-4 w-4 mr-2" />Skill Tree</TabsTrigger>
          <TabsTrigger value="store"><Store className="h-4 w-4 mr-2" />Rewards Store</TabsTrigger>
          <TabsTrigger value="analytics"><BarChart3 className="h-4 w-4 mr-2" />Analytics & Planning</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <AddGoalForm onAddGoal={addGoal} />

          <div className="mt-6 md:mt-8 p-5 bg-card rounded-xl shadow-xl border border-border/50">
              <h2 className="text-xl font-semibold mb-4 text-card-foreground flex items-center gap-2"><Award className="h-6 w-6 text-accent animate-pulse-glow" /> Overall Quest Progress</h2>
              <div className="flex items-center gap-4">
                <Progress value={progress} className="w-full h-5 bg-muted rounded-full overflow-hidden border-2 border-border shadow-inner" indicatorStyle={{ backgroundColor: getProgressBarColor(progress),  boxShadow: `0 0 10px ${getProgressBarColor(progress)}` }} indicatorClassName="transition-all duration-500 ease-out rounded-full" />
                <span className="text-xl font-bold text-primary tabular-nums text-shadow-sm">{progress}%</span>
              </div>
          </div>
          
          <div className="flex-grow mt-6 md:mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <Card className="shadow-xl border-l-4 border-primary transition-all duration-300 bg-card hover:shadow-2xl transform hover:-translate-y-1.5 rounded-xl card-interactive-hover">
              <CardHeader><CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl"><Circle className="h-6 w-6 text-primary animate-pulse-glow" /> Active Quests (Today)</CardTitle></CardHeader>
              <CardContent className="pt-2">
                <GoalList goals={goals} onToggleGoal={toggleGoal} onDeleteGoal={(id) => deleteGoal(id, 'today')} onEditGoal={(id, updates) => editGoal(id, updates, 'today')} onAddSubtask={addSubtask} onToggleSubtask={toggleSubtask} onDeleteSubtask={deleteSubtask} onEditSubtask={editSubtask} listType="today" listId="goals" />
                {goals.length === 0 && ( <p className="text-muted-foreground italic text-center py-6 text-lg">No active quests. Embark on a new challenge!</p> )}
              </CardContent>
            </Card>
            <Card className="shadow-xl border-l-4 border-success transition-all duration-300 bg-card hover:shadow-2xl transform hover:-translate-y-1.5 rounded-xl card-interactive-hover">
              <CardHeader><CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl"><CheckCircle className="h-6 w-6 text-success" /> Completed Quests</CardTitle></CardHeader>
              <CardContent className="pt-2">
                <GoalList goals={completedGoals} onToggleGoal={toggleGoal} onDeleteGoal={(id) => deleteGoal(id, 'completed')} onEditGoal={(id, updates) => editGoal(id, updates, 'completed')} onAddSubtask={addSubtask} onToggleSubtask={toggleSubtask} onDeleteSubtask={deleteSubtask} onEditSubtask={editSubtask} listType="completed" listId="completedGoals" />
                {completedGoals.length === 0 && ( <p className="text-muted-foreground italic text-center py-6 text-lg">No quests conquered yet today.</p> )}
              </CardContent>
            </Card>
            <SleepProudList
                items={sleepProudItems}
                onAddItem={addSleepProudItem}
                onToggleItem={toggleSleepProudItem}
                onDeleteItem={deleteSleepProudItem}
            />
          </div>
        </TabsContent>
        
        <TabsContent value="long-tasks">
            <LongTaskManager tasks={longTasks} setTasks={setLongTasks} />
        </TabsContent>

        <TabsContent value="focus">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              <Card className="shadow-xl border-l-4 border-primary transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
                <CardHeader><CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl"><TimerIcon className="h-7 w-7 text-primary animate-spin-slow" /> Focus Zone Timer</CardTitle></CardHeader>
                <CardContent>
                  <Timer 
                    productivityMode={productivityMode}
                    onTick={handleTimerTick} 
                    onSessionEnd={handleTimerSessionEnd} 
                    onStateChange={handleTimerStateChange} 
                  />
                </CardContent>
              </Card>
              <Card className="shadow-xl border-l-4 border-secondary-foreground/50 transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
                  <CardHeader><CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl"><Activity className="h-7 w-7 text-secondary-foreground" /> Free Run Stopwatch</CardTitle></CardHeader>
                  <CardContent><Stopwatch onStop={(sessionData) => handleStopwatchCompletion(sessionData)} onStateChange={handleStopwatchStateChange} /></CardContent>
              </Card>
              <div className="md:col-span-2">
                <ADHDCheckpointTimer 
                    onTick={handleTimerTick} 
                    onSessionEnd={handleTimerSessionEnd} 
                    onStateChange={handleADHDTimerStateChange}
                    remindWithRegrets={remindWithRegrets}
                    regrets={regrets}
                />
              </div>
              <div className="md:col-span-2">
                 <GoalOrientedTimer onStudyTick={handleTimerTick} />
              </div>
               <div className="md:col-span-2">
                  <MissionTimer />
               </div>
               <div className="md:col-span-2">
                  <ConcentrationTimer />
               </div>
                <div className="md:col-span-2">
                    <DistractionAlarm isStudyActive={isStudyActive} />
                </div>
          </div>
        </TabsContent>

        <TabsContent value="dopamine">
            <DopamineTracker 
                sources={dopamineSources}
                logs={dopamineLogs}
                onSaveSource={saveDopamineSource}
                onDeleteSource={deleteDopamineSource}
                onLogHit={logDopamineHit}
                onResetData={resetDopamineData}
            />
        </TabsContent>
        
        <TabsContent value="skills">
          <SkillTree 
            skills={skills} 
            addSkill={addSkill}
            updateSkill={updateSkill}
            deleteSkill={deleteSkill}
            existingSkillNames={skills.map(s => s.name)}
            onIncrementCondition={handleIncrementSkillCondition}
          />
        </TabsContent>
        
        <TabsContent value="store">
            <RewardsStore
                items={storeItems}
                points={points}
                purchaseHistory={purchaseHistory}
                onSave={saveStoreItem}
                onDelete={deleteStoreItem}
                onRedeem={redeemStoreItem}
            />
        </TabsContent>

        <TabsContent value="analytics">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              <div className="md:col-span-2">
                <TaskScheduler />
              </div>

               <AchievementTracker currentSessionTitle={currentSessionTitle} currentTotalTitle={currentTotalTitle} earnedBadges={earnedBadges} totalStudyTimeMs={totalStudyTimeMs} />
              
              <ProductivityBalance
                  studiedMs={accumulatedStudiedMs}
                  wastedMs={accumulatedWastedMs}
                  isTimerActive={firstWakeUpTime !== null}
              />
              <CostOfDistraction
                  wastedMs={accumulatedWastedMs}
                  hourlyRate={hourlyRate}
                  onRateChange={setHourlyRate}
                  isTimerActive={firstWakeUpTime !== null}
              />

              <div className="md:col-span-2">
                  <Card className="shadow-xl border-l-4 border-[hsl(var(--warning))] transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
                    <CardHeader><CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl"><Target className="h-7 w-7 text-[hsl(var(--warning))] animate-pulse-glow" /> Daily Study Goal</CardTitle></CardHeader>
                    <CardContent className="space-y-4 pt-2">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                        <Label htmlFor="goal-study-time-input" className="whitespace-nowrap text-sm font-medium text-muted-foreground">Set Goal (minutes):</Label>
                        <Input id="goal-study-time-input" type="number" value={dailyGoalStudyTime} onChange={(e) => setDailyGoalStudyTime(Math.max(0, parseInt(e.target.value, 10) || 0))} className="w-full sm:w-28 h-10 bg-input/70 rounded-lg shadow-inner border-border/70 text-center font-semibold text-lg" min="0" aria-label="Set daily study goal in minutes" />
                        <Button onClick={handleResetDailyStudyGoal} variant="outline" size="icon" className="rounded-full h-10 w-10 shadow-md hover:bg-muted/30 transform hover:scale-110 hover:rotate-12 transition-all duration-200" aria-label="Reset daily study goal"><RefreshCcw className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" /></Button>
                      </div>
                      <div className="flex items-center gap-3 pt-2">
                          <Progress value={studyTimeProgress} className="w-full h-4 bg-muted rounded-full overflow-hidden border-2 border-border shadow-inner" indicatorStyle={{ backgroundColor: getProgressBarColor(studyTimeProgress), boxShadow: `0 0 8px ${getProgressBarColor(studyTimeProgress)}` }} indicatorClassName="transition-all duration-500 ease-out rounded-full" />
                          <span className="text-md font-bold text-[hsl(var(--warning))] tabular-nums whitespace-nowrap text-shadow-sm">{studyTimeProgress}%</span>
                      </div>
                      <p className="text-sm text-muted-foreground text-center font-medium">Achieved Today: <span className="font-bold text-foreground">{formatMilliseconds(achievedStudyTimeTodayMs, true)}</span> / <span className="font-bold text-foreground">{formatMilliseconds(dailyGoalStudyTime * 60 * 1000, true)}</span></p>
                    </CardContent>
                  </Card>
              </div>

               <div className="md:col-span-2">
                  <HourlyActivityBar 
                      studyMinutesPerHour={studyMinutesPerHour} 
                      canRestore={canRestoreHourlyData}
                      onRestore={handleRestoreHourlyData}
                  />
               </div>

              <div className="md:col-span-2">
                  <RegretLog 
                      regrets={regrets} 
                      onAddRegret={addRegret} 
                      onDeleteRegret={deleteRegret}
                      reflection={reflection}
                      isReflectionLoading={isReflectionLoading}
                  />
              </div>
           </div>
        </TabsContent>
      </Tabs>

      <DailyResetDialog isOpen={showResetDialog} onReview={handleReviewGoals} onClear={handleClearGoals} onKeep={handleKeepGoals} />
       <AlertDialog open={showResetPointsDialog} onOpenChange={setShowResetPointsDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This will reset your points to zero. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleResetPoints} className={cn("bg-destructive text-destructive-foreground hover:bg-destructive/90")}>
                Reset Points
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
      <style jsx global>{`
        .text-shadow-sm { text-shadow: 1px 1px 2px hsl(var(--foreground) / 0.1); }
        .dark .text-shadow-sm { text-shadow: 1px 1px 2px hsl(var(--background) / 0.2); }
        @keyframes fade-in-fast { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        .animate-fade-in-fast { animation: fade-in-fast 0.25s ease-out forwards; }
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up { animation: fade-in-up 0.5s ease-out forwards; }
      `}</style>
    </div>
  );
}

    
