
// src/components/cost-of-distraction.tsx
'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Popover, PopoverTrigger, PopoverContent } from './ui/popover';
import { Button } from './ui/button';
import { Settings } from 'lucide-react';

interface CostOfDistractionProps {
  wastedMs: number;
  hourlyRate: number;
  onRateChange: (rate: number) => void;
  isTimerActive: boolean;
}

export function CostOfDistraction({
  wastedMs,
  hourlyRate,
  onRateChange,
  isTimerActive,
}: CostOfDistractionProps) {
  const wastedMinutes = wastedMs / 60000;
  const costPerMinute = hourlyRate / 60;
  const totalCost = wastedMinutes * costPerMinute;

  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newRate = parseFloat(e.target.value);
    if (!isNaN(newRate) && newRate >= 0) {
      onRateChange(newRate);
    }
  };

  const getCostColor = () => {
    if (totalCost < 1) return 'text-green-500';
    if (totalCost < 5) return 'text-yellow-500';
    if (totalCost < 10) return 'text-orange-500';
    return 'text-red-500';
  };

  return (
    <Card className={cn(
        "shadow-xl border-l-4 transition-all duration-300 bg-card/70 backdrop-blur-sm hover:shadow-2xl rounded-xl card-interactive-hover",
        isTimerActive ? "border-destructive" : "border-gray-500"
    )}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-card-foreground font-semibold text-xl">
            <span className="flex items-center gap-2">
                <DollarSign className={cn("h-7 w-7", isTimerActive ? "text-destructive animate-pulse" : "text-gray-500")} />
                Cost of Distraction
            </span>
             <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:bg-muted/30 hover:text-foreground">
                    <Settings className="h-5 w-5"/>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-4">
                 <div className="grid gap-4">
                    <div className="space-y-2">
                        <h4 className="font-medium leading-none">Hourly Worth</h4>
                        <p className="text-sm text-muted-foreground">
                            Set your hourly rate to calculate the value of your time.
                        </p>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="hourly-rate">Hourly Rate ($)</Label>
                        <Input
                            id="hourly-rate"
                            type="number"
                            value={hourlyRate}
                            onChange={handleRateChange}
                            min="0"
                            className="h-9"
                        />
                    </div>
                 </div>
              </PopoverContent>
            </Popover>
        </CardTitle>
      </CardHeader>
      <CardContent className="text-center space-y-3">
        {isTimerActive ? (
            <>
                <p className="text-4xl md:text-5xl font-extrabold" style={{ color: getCostColor() }}>
                    ${totalCost.toFixed(2)}
                </p>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    This is the potential value you've lost to distraction today. Stay focused, and watch your time and money grow instead of slip away.
                </p>
            </>
        ) : (
             <p className="text-muted-foreground italic py-6">
                Start the Daily Activity Tracker to see the cost of idle time.
            </p>
        )}
      </CardContent>
    </Card>
  );
}

    