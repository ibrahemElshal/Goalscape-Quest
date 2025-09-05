// src/components/mission-timer.tsx
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Rocket, Play, RotateCcw, X, Check, ShieldOff, ShieldCheck, Trash2, ListX, Award, Bomb } from 'lucide-react';
import { cn, formatMilliseconds } from '@/lib/utils';
import { useSound } from '@/hooks/use-sound';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';

const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

type MissionStatus = 'idle' | 'running' | 'passed' | 'failed';

interface CompletedMission {
    id: string;
    description: string;
    durationMs: number;
    timestamp: number;
}

const ResultPopup = ({ status, reward, penalty }: { status: 'passed' | 'failed', reward?: string, penalty?: string }) => {
  const isPassed = status === 'passed';
  const text = isPassed ? 'MISSION PASSED' : 'MISSION FAILED';
  const description = isPassed ? reward : penalty;
  const icon = isPassed ? <ShieldCheck className="h-16 w-16" /> : <ShieldOff className="h-16 w-16" />;
  const colorClass = isPassed ? 'text-green-400' : 'text-red-400';
  const bgColorClass = isPassed ? 'bg-green-500/10' : 'bg-red-500/10';
  const borderColorClass = isPassed ? 'border-green-400/50' : 'border-red-400/50';

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className={cn(
        "flex flex-col items-center gap-6 rounded-2xl p-8 border-2 shadow-2xl animate-enhanced-zoom-in text-center",
        bgColorClass,
        borderColorClass
      )}
        style={{
          textShadow: `0 0 20px ${isPassed ? 'rgba(52, 211, 153, 0.6)' : 'rgba(248, 113, 113, 0.6)'}`,
          boxShadow: `0 0 40px -10px ${isPassed ? 'rgba(52, 211, 153, 0.4)' : 'rgba(248, 113, 113, 0.4)'}`
        }}
      >
        <div className={cn("animate-pulse", colorClass)}>
          {icon}
        </div>
        <h2 className={cn("text-4xl font-black tracking-widest uppercase", colorClass)}>
          {text}
        </h2>
        {description && (
            <p className={cn("text-lg font-semibold mt-2", isPassed ? 'text-green-200' : 'text-red-200')}>
                {description}
            </p>
        )}
      </div>
    </div>
  );
};


export function MissionTimer() {
  const [mission, setMission] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [reward, setReward] = useState('');
  const [penalty, setPenalty] = useState('');
  const [activeMission, setActiveMission] = useState({ description: '', reward: '', penalty: '' });

  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [status, setStatus] = useState<MissionStatus>('idle');
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const playMissionPassedSound = useSound('/sounds/missionPassed.mp3');
  const [completedMissions, setCompletedMissions] = useState<CompletedMission[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if(typeof window !== 'undefined'){
      const savedMissions = localStorage.getItem('completedMissions');
      if (savedMissions) {
        try {
            setCompletedMissions(JSON.parse(savedMissions));
        } catch {
            setCompletedMissions([]);
        }
      }
    }
  }, []);
  
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('completedMissions', JSON.stringify(completedMissions));
    }
  }, [completedMissions, isMounted]);

  const handleCompletion = useCallback((success: boolean) => {
    if (success) {
      playMissionPassedSound();
      setCompletedMissions(prev => [
        {
          id: Date.now().toString(),
          description: activeMission.description,
          durationMs: durationMinutes * 60000,
          timestamp: Date.now()
        },
        ...prev
      ]);
    }
    setStatus(success ? 'passed' : 'failed');
    setTimeout(() => {
        setStatus('idle');
        setMission('');
        setReward('');
        setPenalty('');
        setDurationMinutes(10);
    }, 3000);
  }, [activeMission.description, durationMinutes, playMissionPassedSound]);

  useEffect(() => {
    if (status === 'running' && secondsRemaining > 0) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining(prev => prev - 1);
      }, 1000);
    } else if (secondsRemaining === 0 && status === 'running') {
      if (timerRef.current) clearInterval(timerRef.current);
      handleCompletion(true);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, secondsRemaining, handleCompletion]);

  const handleStart = () => {
    if (mission.trim() && durationMinutes > 0) {
      setSecondsRemaining(durationMinutes * 60);
      setActiveMission({ description: mission, reward, penalty });
      setStatus('running');
    }
  };
  
  const handleCancel = () => {
      if (timerRef.current) clearInterval(timerRef.current);
      handleCompletion(false);
  }
  
  const handleReset = () => {
      if (timerRef.current) clearInterval(timerRef.current);
      setStatus('idle');
  }

  const removeMission = (id: string) => {
    setCompletedMissions(prev => prev.filter(m => m.id !== id));
  };
  
  const clearAllMissions = () => {
    setCompletedMissions([]);
  };

  const renderContent = () => {
    switch(status) {
        case 'running':
            return (
                <div className="flex flex-col items-center gap-4 text-center animate-fade-in">
                    <p className="text-lg font-semibold text-amber-500">{activeMission.description}</p>
                    <p className="text-7xl font-mono font-bold text-foreground tabular-nums">
                        {formatTime(secondsRemaining)}
                    </p>
                    <div className="flex gap-4">
                        <Button onClick={() => handleCompletion(true)} variant="default" size="lg" className="bg-green-600 hover:bg-green-700 text-white rounded-full w-36">
                            <Check className="mr-2 h-5 w-5" /> Done
                        </Button>
                         <Button onClick={handleCancel} variant="destructive" size="lg" className="rounded-full w-36">
                            <X className="mr-2 h-5 w-5" /> Cancel
                        </Button>
                    </div>
                </div>
            );
        case 'idle':
        default:
            return (
                <div className="flex flex-col items-center gap-4 animate-fade-in">
                    <div className="w-full max-w-sm space-y-3 text-left">
                        <div>
                            <Label htmlFor="mission-description">Mission Objective</Label>
                            <Input
                                id="mission-description"
                                type="text"
                                value={mission}
                                onChange={(e) => setMission(e.target.value)}
                                placeholder="e.g., Study Chapter 5"
                                className="mt-1"
                            />
                        </div>
                        <div>
                            <Label htmlFor="mission-duration">Duration (minutes)</Label>
                            <Input
                                id="mission-duration"
                                type="number"
                                value={durationMinutes}
                                onChange={(e) => setDurationMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                className="mt-1 w-32"
                                min="1"
                            />
                        </div>
                         <Separator />
                        <div>
                            <Label htmlFor="mission-reward" className="flex items-center gap-1.5">
                               <Award size={14} className="text-green-500"/> Reward on Success
                            </Label>
                            <Input
                                id="mission-reward"
                                type="text"
                                value={reward}
                                onChange={(e) => setReward(e.target.value)}
                                placeholder="e.g., A 15-minute break"
                                className="mt-1"
                            />
                        </div>
                         <div>
                             <Label htmlFor="mission-penalty" className="flex items-center gap-1.5">
                               <Bomb size={14} className="text-red-500"/> Penalty on Failure
                            </Label>
                            <Input
                                id="mission-penalty"
                                type="text"
                                value={penalty}
                                onChange={(e) => setPenalty(e.target.value)}
                                placeholder="e.g., No phone for an hour"
                                className="mt-1"
                            />
                        </div>
                    </div>
                    <div className="flex gap-4 pt-2">
                        <Button onClick={handleStart} size="lg" className="rounded-full w-48 bg-amber-500 hover:bg-amber-600 text-white" disabled={!mission.trim() || durationMinutes <= 0}>
                            <Play className="mr-2 h-5 w-5" /> Start Mission
                        </Button>
                        <Button onClick={handleReset} variant="outline" size="lg" className="rounded-full">
                            <RotateCcw className="h-5 w-5" />
                        </Button>
                    </div>
                </div>
            );
    }
  }

  return (
    <>
      <Card className="shadow-xl border-l-4 border-amber-500 transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl">
            <Rocket className="h-7 w-7 text-amber-500" /> Mission Timer
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-center p-6">
          {renderContent()}
        </CardContent>
      </Card>
      
      {completedMissions.length > 0 && isMounted && (
        <Card className="shadow-xl border-l-4 border-gray-400 transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover mt-6">
          <CardHeader>
             <CardTitle className="flex items-center justify-between text-card-foreground font-semibold text-xl">
                <span className="flex items-center gap-2">
                  <Check className="h-7 w-7 text-gray-400" /> Missions Accomplished
                </span>
                <Button onClick={clearAllMissions} variant="outline" size="sm" className="text-xs">
                  <ListX className="mr-1.5 h-4 w-4" /> Clear All
                </Button>
              </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px] w-full rounded-md border p-3">
              <ul className="space-y-3">
                {completedMissions.map((m) => (
                  <li key={m.id} className="flex justify-between items-center group p-2 rounded-md hover:bg-muted/50">
                    <div>
                      <p className="font-semibold">{m.description}</p>
                      <p className="text-sm text-muted-foreground">
                        Duration: {formatMilliseconds(m.durationMs, true)}
                      </p>
                    </div>
                    <Button
                      onClick={() => removeMission(m.id)}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {(status === 'passed' || status === 'failed') && <ResultPopup status={status} reward={activeMission.reward} penalty={activeMission.penalty} />}
       <style jsx>{`
            @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
            .animate-fade-in { animation: fade-in 0.5s ease-in-out forwards; }
            
            @keyframes enhanced-zoom-in {
              from { transform: scale(0.7) translateY(20px); opacity: 0; }
              to { transform: scale(1) translateY(0); opacity: 1; }
            }
            .animate-enhanced-zoom-in { animation: enhanced-zoom-in 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; }
       `}</style>
    </>
  );
}
