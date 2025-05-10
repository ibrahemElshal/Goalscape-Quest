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
        <Button variant="ghost" size="icon" className="rounded-full w-10 h-10 text-muted-foreground hover:bg-accent/25 hover:text-accent transform hover:scale-110 transition-all duration-200" aria-label="Show title requirements">
          <HelpCircle className="h-6 w-6" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 md:w-96 max-h-[450px] p-5 bg-popover rounded-xl shadow-2xl border border-border/70">
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2.5 text-popover-foreground text-shadow-sm">
            <Trophy className="h-6 w-6 text-accent animate-pulse-glow" /> Title & Rank Encyclopedia
        </h3>
        <ScrollArea className="h-[340px] pr-3 -mr-3">
            <div className="space-y-5">
                <div>
                    <h4 className="font-semibold text-md mb-2.5 flex items-center gap-2 text-primary">
                       <Clock size={18} /> Session Titles <span className="text-xs text-muted-foreground">(Continuous Focus)</span>
                    </h4>
                    <ul className="space-y-2 text-sm text-muted-foreground list-none pl-1">
                        {SESSION_TITLES.map((title, index) => (
                            <li key={`session-${index}`} className="flex items-center gap-3 p-1.5 hover:bg-muted/20 rounded-md transition-colors">
                                <span className="text-xl flex-shrink-0 w-6 text-center">{title.icon}</span>
                                <div>
                                    <span className="font-semibold text-popover-foreground">{title.title}</span>
                                    <span className="block text-xs text-primary/80">≥ {formatMilliseconds(title.minTimeMs, true)}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>

                <Separator className="bg-border/50 my-4" />

                <div>
                    <h4 className="font-semibold text-md mb-2.5 flex items-center gap-2 text-success">
                        <BookOpen size={18} /> Overall Ranks <span className="text-xs text-muted-foreground">(Total Dedication)</span>
                    </h4>
                    <ul className="space-y-2 text-sm text-muted-foreground list-none pl-1">
                        {TOTAL_TIME_TITLES.map((title, index) => (
                            <li key={`total-${index}`} className="flex items-center gap-3 p-1.5 hover:bg-muted/20 rounded-md transition-colors">
                               <span className="text-xl flex-shrink-0 w-6 text-center">{title.icon}</span>
                               <div>
                                   <span className="font-semibold text-popover-foreground">{title.title}</span>
                                   <span className="block text-xs text-success/80">≥ {formatMilliseconds(title.minTimeMs, true)}</span>
                               </div>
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
