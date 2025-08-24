// src/components/mission-timer.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Rocket, Play, RotateCcw, X, Check, ShieldOff, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

const formatTime = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
};

type MissionStatus = 'idle' | 'running' | 'passed' | 'failed';

const ResultPopup = ({ status }: { status: 'passed' | 'failed' }) => {
  const isPassed = status === 'passed';
  const text = isPassed ? 'MISSION PASSED' : 'MISSION FAILED';
  const icon = isPassed ? <ShieldCheck className="h-16 w-16" /> : <ShieldOff className="h-16 w-16" />;
  const colorClass = isPassed ? 'text-green-400' : 'text-red-400';
  const bgColorClass = isPassed ? 'bg-green-500/10' : 'bg-red-500/10';
  const borderColorClass = isPassed ? 'border-green-400/50' : 'border-red-400/50';

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 animate-fade-in">
      <div className={cn(
        "flex flex-col items-center gap-6 rounded-2xl p-8 border-2 shadow-2xl animate-zoom-in",
        bgColorClass,
        borderColorClass
      )}
        style={{
          textShadow: `0 0 15px ${isPassed ? 'rgba(52, 211, 153, 0.5)' : 'rgba(248, 113, 113, 0.5)'}`,
          boxShadow: `0 0 30px -5px ${isPassed ? 'rgba(52, 211, 153, 0.3)' : 'rgba(248, 113, 113, 0.3)'}`
        }}
      >
        <div className={cn("animate-pulse", colorClass)}>
          {icon}
        </div>
        <h2 className={cn("text-4xl font-black tracking-widest uppercase", colorClass)}>
          {text}
        </h2>
      </div>
    </div>
  );
};


export function MissionTimer() {
  const [mission, setMission] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [status, setStatus] = useState<MissionStatus>('idle');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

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
  }, [status, secondsRemaining]);

  const handleStart = () => {
    if (mission.trim() && durationMinutes > 0) {
      setSecondsRemaining(durationMinutes * 60);
      setStatus('running');
    }
  };
  
  const handleCompletion = (success: boolean) => {
    setStatus(success ? 'passed' : 'failed');
    setTimeout(() => {
        setStatus('idle');
        setMission('');
        setDurationMinutes(10);
    }, 3000);
  };
  
  const handleCancel = () => {
      if (timerRef.current) clearInterval(timerRef.current);
      handleCompletion(false);
  }
  
  const handleReset = () => {
      if (timerRef.current) clearInterval(timerRef.current);
      setStatus('idle');
  }

  const renderContent = () => {
    switch(status) {
        case 'running':
            return (
                <div className="flex flex-col items-center gap-4 text-center animate-fade-in">
                    <p className="text-lg font-semibold text-amber-500">{mission}</p>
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
                    </div>
                    <div className="flex gap-4 pt-2">
                        <Button onClick={handleStart} size="lg" className="rounded-full w-48 bg-amber-500 hover:bg-amber-600 text-white">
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

      {(status === 'passed' || status === 'failed') && <ResultPopup status={status} />}
       <style jsx>{`
            @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
            .animate-fade-in { animation: fade-in 0.5s ease-in-out forwards; }
            
            @keyframes zoom-in {
              from { transform: scale(0.8); opacity: 0; }
              to { transform: scale(1); opacity: 1; }
            }
            .animate-zoom-in { animation: zoom-in 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards; }
       `}</style>
    </>
  );
}
