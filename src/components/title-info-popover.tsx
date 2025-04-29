// src/components/title-info-popover.tsx
'use client';

import React from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { HelpCircle, Clock, BookOpen, Trophy } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { SESSION_TITLES, TOTAL_TIME_TITLES } from '@/types/titles';
import { formatMilliseconds } from '@/lib/utils';

export function TitleInfoPopover() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full w-8 h-8 text-muted-foreground hover:bg-accent/20 hover:text-accent" aria-label="Show title requirements">
          <HelpCircle className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 max-h-[400px] p-4 bg-popover rounded-lg shadow-xl border border-border">
        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-popover-foreground">
            <Trophy className="h-5 w-5 text-accent" /> Title Requirements
        </h3>
        <ScrollArea className="h-[300px] pr-3">
            <div className="space-y-4">
                {/* Session Titles */}
                <div>
                    <h4 className="font-semibold text-sm mb-2 flex items-center gap-1.5 text-primary">
                       <Clock size={14} /> Session Titles (Continuous Time)
                    </h4>
                    <ul className="space-y-1.5 text-xs text-muted-foreground list-disc list-inside pl-2">
                        {SESSION_TITLES.map((title, index) => (
                            <li key={`session-${index}`} className="flex items-center gap-2">
                                <span className="font-medium text-popover-foreground">{title.icon} {title.title}:</span>
                                <span>≥ {formatMilliseconds(title.minTimeMs, true)}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <Separator className="bg-border/50 my-3" />

                {/* Total Time Titles */}
                <div>
                    <h4 className="font-semibold text-sm mb-2 flex items-center gap-1.5 text-success">
                        <BookOpen size={14} /> Overall Ranks (Total Time)
                    </h4>
                    <ul className="space-y-1.5 text-xs text-muted-foreground list-disc list-inside pl-2">
                        {TOTAL_TIME_TITLES.map((title, index) => (
                            <li key={`total-${index}`} className="flex items-center gap-2">
                                <span className="font-medium text-popover-foreground">{title.icon} {title.title}:</span>
                                <span>≥ {formatMilliseconds(title.minTimeMs, true)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
