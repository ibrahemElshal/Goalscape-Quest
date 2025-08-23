// src/components/concentration-timer.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Play, Pause, RotateCcw, Dot, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export function ConcentrationTimer() {
  const [minutes, setMinutes] = useState(10);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isPopupVisible, setIsPopupVisible] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Initialize audio on the client side
    audioRef.current = new Audio('/sounds/rainSound.mp3');
    audioRef.current.loop = true;

    return () => {
        // Cleanup audio element
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current = null;
        }
    }
  }, []);

  useEffect(() => {
    if (isActive && secondsRemaining > 0) {
      timerRef.current = setInterval(() => {
        setSecondsRemaining(prev => prev - 1);
      }, 1000);
    } else if (secondsRemaining === 0 && isActive) {
      handleStop(true); // Timer finished
      toast({
        title: '🧘‍♂️ Concentration Complete',
        description: 'You finished your focus session.',
      });
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, secondsRemaining, toast]);
  
  const handleStart = () => {
    if (minutes > 0) {
      setSecondsRemaining(minutes * 60);
      setIsActive(true);
      setIsPopupVisible(true);
      audioRef.current?.play().catch(console.error);
    }
  };

  const handleStop = (timerFinished: boolean = false) => {
    setIsActive(false);
    setIsPopupVisible(false);
    if(timerRef.current) clearInterval(timerRef.current);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (!timerFinished) { // Manual close
        setSecondsRemaining(0);
    }
  };

  const handleReset = () => {
    handleStop();
    setMinutes(10);
  }

  const progress = minutes > 0 ? ((minutes * 60 - secondsRemaining) / (minutes * 60)) * 100 : 0;

  return (
    <>
      <Card className="shadow-xl border-l-4 border-red-500 transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl card-interactive-hover">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl">
            <Dot className="h-8 w-8 text-red-500" /> Concentration Timer
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
            {!isActive ? (
                <div className="flex flex-col items-center gap-4">
                    <div className="grid w-full max-w-sm items-center gap-1.5">
                        <Label htmlFor="concentration-minutes">Set Duration (minutes)</Label>
                        <Input
                            id="concentration-minutes"
                            type="number"
                            value={minutes}
                            onChange={(e) => setMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                            className="w-32 mx-auto text-center font-semibold text-lg"
                            min="1"
                        />
                    </div>
                    <Button onClick={handleStart} size="lg" className="bg-red-600 hover:bg-red-700 text-white rounded-full w-36">
                        <Play className="mr-2 h-5 w-5" />
                        Start
                    </Button>
                </div>
            ) : (
                <div className="flex flex-col items-center gap-4">
                    <p className="text-4xl font-mono font-bold text-red-500">
                        {Math.floor(secondsRemaining / 60).toString().padStart(2, '0')}:
                        {(secondsRemaining % 60).toString().padStart(2, '0')}
                    </p>
                     <div className="w-full h-2 bg-muted rounded-full">
                        <div className="h-2 bg-red-500 rounded-full transition-all duration-500" style={{ width: `${progress}%`}} />
                    </div>
                    <Button onClick={() => handleStop(false)} size="lg" variant="destructive" className="rounded-full w-36">
                        <Pause className="mr-2 h-5 w-5" />
                        Stop
                    </Button>
                </div>
            )}
        </CardContent>
      </Card>

        {isPopupVisible && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center bg-white data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0">
                <div className="absolute w-16 h-16 bg-red-600 rounded-full animate-pulse-slow" />
                <Button 
                    onClick={() => handleStop(false)} 
                    variant="ghost" 
                    size="icon" 
                    className="absolute top-4 right-4 h-12 w-12 rounded-full bg-black/10 text-black/50 hover:bg-black/20 hover:text-black"
                    aria-label="Close Concentration Timer"
                >
                    <X className="h-8 w-8" />
                </Button>
                 <style jsx>{`
                    @keyframes pulse-slow {
                        0%, 100% {
                            transform: scale(1);
                            opacity: 0.8;
                        }
                        50% {
                            transform: scale(1.1);
                            opacity: 1;
                        }
                    }
                    .animate-pulse-slow {
                        animation: pulse-slow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
                    }
                 `}</style>
            </div>
        )}
    </>
  );
}
