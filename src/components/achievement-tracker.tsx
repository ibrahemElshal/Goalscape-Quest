// src/components/achievement-tracker.tsx
'use client';

import React from 'react';
import type { EarnedBadge, TitleDefinition } from '@/types/titles';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Trophy, Clock, BookOpen, Star } from 'lucide-react';
import { formatMilliseconds } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface AchievementTrackerProps {
    currentSessionTitle: TitleDefinition | null;
    currentTotalTitle: TitleDefinition | null;
    earnedBadges: EarnedBadge[];
    totalStudyTimeMs: number;
}

export function AchievementTracker({
    currentSessionTitle,
    currentTotalTitle,
    earnedBadges,
    totalStudyTimeMs,
}: AchievementTrackerProps) {
    const { toast } = useToast();

    // This is a simplified example. In a real app, you might want to avoid
    // calling toast directly within the render method like this, but for
    // demonstrating the concept based on props change, it's illustrative.
    // A better approach would be to call this from the parent component
    // when the session completes. We will add this logic to the parent.

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 my-6 md:my-8">
            {/* Current Titles Card */}
            <Card className="shadow-xl border-l-4 border-accent transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2.5 text-card-foreground font-semibold text-xl">
                        <Trophy className="h-7 w-7 text-accent animate-pulse-glow" /> Current Titles
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5 pt-2">
                    <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
                            <Clock size={16} className="text-primary" /> Session Peak
                        </h3>
                        {currentSessionTitle ? (
                            <p className="text-lg font-bold text-primary text-shadow-sm flex items-center gap-1.5">
                                <span className="text-2xl">{currentSessionTitle.icon}</span> {currentSessionTitle.title}
                            </p>
                        ) : (
                            <p className="text-sm italic text-muted-foreground">No session title yet. Keep focusing!</p>
                        )}
                    </div>
                     <div>
                        <h3 className="text-sm font-semibold text-muted-foreground mb-1.5 flex items-center gap-1.5">
                            <BookOpen size={16} className="text-success"/> Overall Rank
                        </h3>
                        {currentTotalTitle ? (
                            <p className="text-lg font-bold text-success text-shadow-sm flex items-center gap-1.5">
                                <span className="text-2xl">{currentTotalTitle.icon}</span> {currentTotalTitle.title}
                            </p>
                        ) : (
                            <p className="text-sm italic text-muted-foreground">Keep studying to rank up!</p>
                        )}
                         <p className="text-xs text-muted-foreground mt-1.5 font-medium">
                            Total Time: <span className="font-semibold text-foreground">{formatMilliseconds(totalStudyTimeMs, true)}</span>
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Earned Badges Card */}
            <Card className="shadow-xl border-l-4 border-secondary-foreground/50 transition-all duration-300 bg-card hover:shadow-2xl transform hover:scale-[1.02] rounded-xl">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2.5 text-card-foreground font-semibold text-xl">
                         <Star className="h-7 w-7 text-secondary-foreground animate-pulse-glow" /> Badge Collection ({earnedBadges.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="pt-2">
                    {earnedBadges.length > 0 ? (
                        <ScrollArea className="h-[220px] w-full rounded-lg border border-border/50 bg-background/50 p-3 shadow-inner">
                            <div className="grid grid-cols-1 gap-3.5">
                                {earnedBadges.sort((a, b) => b.timestamp - a.timestamp).map((badge) => (
                                    <div key={badge.id} className={cn(
                                        "flex items-center gap-3.5 p-3 bg-card rounded-lg shadow-md border border-border/60 hover:bg-muted/30 transition-colors duration-150",
                                        badge.type === 'session' ? 'border-l-4 border-primary/70' : 'border-l-4 border-success/70'
                                        )}>
                                        <span className="text-3xl flex-shrink-0 transform group-hover:scale-110 transition-transform">{badge.icon}</span>
                                        <div className="flex-grow">
                                            <p className="font-semibold text-base text-card-foreground">{badge.title}</p>
                                            <p className="text-xs text-muted-foreground">
                                                Earned: {new Date(badge.timestamp).toLocaleDateString()}
                                                {badge.type === 'session' && badge.sessionDurationMs && (
                                                    <span className="block text-primary/90 font-medium">Session: {formatMilliseconds(badge.sessionDurationMs, true)}</span>
                                                )}
                                                {badge.type === 'total' && badge.totalDurationMs && (
                                                     <span className="block text-success/90 font-medium">Total: {formatMilliseconds(badge.totalDurationMs, true)}</span>
                                                )}
                                            </p>
                                        </div>
                                        {badge.type === 'session' ? <Clock size={16} className="text-primary/70 flex-shrink-0" /> : <BookOpen size={16} className="text-success/70 flex-shrink-0" />}
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    ) : (
                        <p className="text-muted-foreground italic text-center py-8 text-lg">
                            No badges earned yet. Complete quests and focus sessions to collect them!
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
