// src/components/productivity-balance.tsx
'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { TrendingUp, Settings, Check, X, History } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn, formatMilliseconds } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const LOCAL_STORAGE_BALANCE_HISTORY = 'productivityBalanceHistory';
const LOCAL_STORAGE_BALANCE_RATE = 'productivityBalanceRate';
const DEFAULT_HOURLY_RATE = 20;

interface DailyBalance {
  date: string; // YYYY-MM-DD
  balance: number;
  focusMs: number;
  distractionMs: number;
}

interface ProductivityBalanceProps {
  studiedMs: number;
  wastedMs: number;
  isTimerActive: boolean;
}

export function ProductivityBalance({ studiedMs, wastedMs, isTimerActive }: ProductivityBalanceProps) {
  const [hourlyRate, setHourlyRate] = useState<number>(DEFAULT_HOURLY_RATE);
  const [history, setHistory] = useState<DailyBalance[]>([]);
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  const calculateBalance = (focus: number, distraction: number) => {
    const ratePerMs = hourlyRate / (60 * 60 * 1000);
    return (focus - distraction) * ratePerMs;
  };
  
  const currentBalance = calculateBalance(studiedMs, wastedMs);

  const getTodayString = () => new Date().toISOString().split('T')[0];

  useEffect(() => {
    setIsMounted(true);
    if (typeof window !== 'undefined') {
      const savedRate = localStorage.getItem(LOCAL_STORAGE_BALANCE_RATE);
      const savedHistory = localStorage.getItem(LOCAL_STORAGE_BALANCE_HISTORY);
      
      if (savedRate) {
        setHourlyRate(parseFloat(savedRate) || DEFAULT_HOURLY_RATE);
      }
      
      if (savedHistory) {
        try {
          const parsedHistory: DailyBalance[] = JSON.parse(savedHistory);
          setHistory(parsedHistory);
        } catch (e) {
          console.error("Failed to parse balance history:", e);
        }
      }
    }
  }, []);

  const saveState = useCallback(() => {
    if (!isMounted) return;
    localStorage.setItem(LOCAL_STORAGE_BALANCE_RATE, hourlyRate.toString());
    localStorage.setItem(LOCAL_STORAGE_BALANCE_HISTORY, JSON.stringify(history));
  }, [isMounted, hourlyRate, history]);

  useEffect(() => {
    saveState();
  }, [saveState]);

  useEffect(() => {
    if (!isMounted) return;

    const todayStr = getTodayString();
    const lastEntry = history.length > 0 ? history[history.length - 1] : null;

    if (lastEntry && lastEntry.date !== todayStr && isTimerActive) {
      const finalBalance = lastEntry.balance;
      const toastMessage = finalBalance >= 0 ? "Profitable Day ✅" : "Loss Day ❌";
      const toastVariant = finalBalance >= 0 ? "default" : "destructive";
      
      toast({
        title: "Yesterday's Productivity Summary",
        description: `Your final balance was $${finalBalance.toFixed(2)}. Today is a new day!`,
        variant: toastVariant,
      });

      const todayEntry: DailyBalance = {
        date: todayStr,
        balance: 0,
        focusMs: 0,
        distractionMs: 0
      };
      setHistory(prev => [...prev, todayEntry]);
    } else if (!lastEntry && isTimerActive) {
        // First time running
        const todayEntry: DailyBalance = {
            date: todayStr,
            balance: 0,
            focusMs: 0,
            distractionMs: 0
        };
        setHistory([todayEntry]);
    }

  }, [isMounted, isTimerActive, history, toast]);

  useEffect(() => {
      if (!isTimerActive) return;
      const todayStr = getTodayString();
      setHistory(prev => {
          const newHistory = [...prev];
          const todayIndex = newHistory.findIndex(d => d.date === todayStr);

          if (todayIndex > -1) {
              newHistory[todayIndex] = {
                  date: todayStr,
                  balance: currentBalance,
                  focusMs: studiedMs,
                  distractionMs: wastedMs
              };
              return newHistory;
          }
          return prev;
      });
  }, [studiedMs, wastedMs, currentBalance, isTimerActive]);


  const balanceColor = currentBalance >= 0 ? 'text-green-500' : 'text-red-500';
  
  const chartData = history.slice(-7).map(item => ({
    name: new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' }),
    balance: item.balance,
  }));

  return (
    <Card className="shadow-xl border-l-4 border-emerald-500 transition-all duration-300 bg-card/70 backdrop-blur-sm hover:shadow-2xl rounded-xl card-interactive-hover">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-card-foreground font-semibold text-xl">
          <span className="flex items-center gap-2">
            <TrendingUp className="h-7 w-7 text-emerald-500" />
            Productivity Balance
          </span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:bg-muted/30 hover:text-foreground">
                <Settings className="h-5 w-5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-4">
              <div className="grid gap-4">
                <div className="space-y-2">
                  <h4 className="font-medium leading-none">Hourly Rate</h4>
                  <p className="text-sm text-muted-foreground">Set the value of one hour of your focus.</p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="hourly-rate-balance">Rate ($)</Label>
                  <Input
                    id="hourly-rate-balance"
                    type="number"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(Math.max(0, parseFloat(e.target.value) || 0))}
                    min="0"
                    className="h-9"
                  />
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-center">
        {isTimerActive ? (
          <>
            <p className={cn("text-5xl md:text-6xl font-extrabold tabular-nums", balanceColor)}>
              {currentBalance >= 0 ? '+' : '-'}${Math.abs(currentBalance).toFixed(2)}
            </p>
            <div className="flex justify-around text-sm text-muted-foreground">
                <div className="text-green-500">
                    <p className="font-bold">Focus</p>
                    <p>{formatMilliseconds(studiedMs, true)}</p>
                </div>
                <div className="text-red-500">
                    <p className="font-bold">Distraction</p>
                    <p>{formatMilliseconds(wastedMs, true)}</p>
                </div>
            </div>
            
            <div className="pt-4">
                <h4 className="font-semibold text-lg mb-2 text-muted-foreground flex items-center justify-center gap-2"><History size={18}/> Last 7 Days</h4>
                <div className="h-[150px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false}/>
                            <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`}/>
                            <Tooltip
                                contentStyle={{
                                    background: "hsl(var(--card))",
                                    border: "1px solid hsl(var(--border))",
                                    borderRadius: "var(--radius)",
                                }}
                                labelStyle={{ fontWeight: 'bold' }}
                                formatter={(value: number) => [`$${value.toFixed(2)}`, 'Balance']}
                            />
                            <Bar dataKey="balance">
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.balance >= 0 ? '#10B981' : '#EF4444'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
          </>
        ) : (
          <p className="text-muted-foreground italic py-8">Start the Daily Activity Tracker to begin balancing your productivity.</p>
        )}
      </CardContent>
    </Card>
  );
}
