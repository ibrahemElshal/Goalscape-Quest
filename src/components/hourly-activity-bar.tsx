
// src/components/hourly-activity-bar.tsx
'use client';
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { BarChart3, Undo2 } from 'lucide-react'; 
import { cn } from '@/lib/utils';

interface HourlyActivityBarProps {
  studyMinutesPerHour: number[]; 
  canRestore: boolean;
  onRestore: () => void;
}

const getIntensityColor = (minutes: number): string => {
  if (minutes <= 0) return 'hsl(var(--muted) / 0.2)'; 
  if (minutes >= 60) return 'hsl(130, 70%, 45%)'; 
  
  const percentage = Math.max(0, Math.min(1, minutes / 60));
  
  const minLightness = 70;
  const maxLightness = 50;
  const lightness = minLightness - (percentage * (minLightness - maxLightness));
  
  const saturation = 60 + (percentage * 10);

  return `hsl(130, ${saturation}%, ${lightness}%)`;
};


export function HourlyActivityBar({ studyMinutesPerHour, canRestore, onRestore }: HourlyActivityBarProps) {
  if (!studyMinutesPerHour || studyMinutesPerHour.length !== 24) {
    return (
        <Card className="shadow-md border-l-4 border-blue-400 bg-card rounded-lg mt-6 md:mt-8">
            <CardHeader>
                <CardTitle className="flex items-center justify-between text-card-foreground font-semibold text-lg">
                    <span className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-blue-400" /> Hourly Study Focus
                    </span>
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
                <div className="text-muted-foreground italic text-center py-4">Loading hourly activity data...</div>
            </CardContent>
        </Card>
    );
  }

  return (
    <Card className="shadow-xl border-l-4 border-blue-400 transition-all duration-300 bg-card hover:shadow-2xl rounded-xl mt-6 md:mt-8 card-interactive-hover">
      <CardHeader>
        <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold text-xl">
            <BarChart3 className="h-6 w-6 text-blue-400 animate-pulse-glow" /> Hourly Study Focus
            </CardTitle>
            {canRestore && (
                <Button onClick={onRestore} variant="outline" size="sm" className="rounded-lg shadow-md hover:bg-accent/20 transform hover:scale-105 transition-all text-xs">
                    <Undo2 className="h-4 w-4 mr-1.5" />
                    Restore Cleared Data
                </Button>
            )}
        </div>
      </CardHeader>
      <CardContent className="pt-3 pb-5">
        <TooltipProvider delayDuration={50}>
          <div className="grid grid-cols-12 md:grid-cols-24 gap-px p-1 bg-muted/10 rounded-md border border-border/20 shadow-inner">
            {studyMinutesPerHour.map((minutes, hour) => {
              const fillPercentage = Math.min(100, Math.max(0, (minutes / 60) * 100));
              const bgColor = getIntensityColor(minutes);
              const displayHour = hour.toString().padStart(2, '0');

              return (
                <Tooltip key={hour}>
                  <TooltipTrigger asChild>
                    <div className="relative h-28 md:h-32 bg-background/30 rounded-[3px] overflow-hidden border border-border/20 group cursor-help flex flex-col items-center justify-end hover:border-primary/50 transition-colors">
                      <div
                        className="absolute bottom-0 left-0 w-full transition-all duration-300 ease-out origin-bottom group-hover:opacity-90"
                        style={{ 
                            height: `${fillPercentage}%`, 
                            backgroundColor: bgColor, 
                            boxShadow: fillPercentage > 0.1 ? `0 0 6px 0px ${bgColor}, inset 0 1px 1px rgba(255,255,255,0.1)` : 'none' 
                        }}
                      />
                      <span className={cn(
                        "relative z-10 text-[10px] md:text-xs font-medium pb-1 transition-colors",
                        minutes > 0 ? "text-foreground/90 group-hover:text-primary" : "text-muted-foreground/70 group-hover:text-foreground/90"
                        )}>
                        {displayHour}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent className="bg-popover text-popover-foreground p-2.5 rounded-lg shadow-xl border border-border/50">
                    <p className="text-sm font-bold">Hour: {displayHour}:00 - {displayHour}:59</p>
                    <p className="text-xs text-muted-foreground">Time Focused: <span className="font-semibold text-foreground">{Math.round(minutes)} min</span></p>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </TooltipProvider>
         <p className="text-xs text-muted-foreground text-center mt-3 italic">Each bar represents one hour of the day. Hover for details.</p>
      </CardContent>
    </Card>
  );
}
