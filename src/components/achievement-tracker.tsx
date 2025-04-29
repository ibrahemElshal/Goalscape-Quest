// src/components/achievement-tracker.tsx
'use client';

import React from 'react';
import type { EarnedBadge, TitleDefinition } from '@/types/titles';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Trophy, Clock, BookOpen } from 'lucide-react';
import { formatMilliseconds } from '@/lib/utils'; // Import formatting function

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

    // Filter and sort badges for display (newest first)
    const sessionBadges = earnedBadges
        .filter(b => b.type === 'session')
        .sort((a, b) => b.timestamp - a.timestamp);
    const totalTimeBadges = earnedBadges
        .filter(b => b.type === 'total')
        .sort((a, b) => b.timestamp - a.timestamp);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 my-6 md:my-8">
            {/* Current Titles Card */}
            <Card className="shadow-lg border-l-4 border-accent transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
                        <Trophy className="h-6 w-6 text-accent animate-pulse" /> Current Titles
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <h3 className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-1.5">
                            <Clock size={14} /> Session Peak
                        </h3>
                        {currentSessionTitle ? (
                            <p className="text-lg font-semibold text-primary">
                                {currentSessionTitle.icon} {currentSessionTitle.title}
                            </p>
                        ) : (
                            <p className="text-sm italic text-muted-foreground">No session title yet.</p>
                        )}
                    </div>
                     <div>
                        <h3 className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-1.5">
                            <BookOpen size={14}/> Overall Rank
                        </h3>
                        {currentTotalTitle ? (
                            <p className="text-lg font-semibold text-success">
                                {currentTotalTitle.icon} {currentTotalTitle.title}
                            </p>
                        ) : (
                            <p className="text-sm italic text-muted-foreground">Keep studying to rank up!</p>
                        )}
                         <p className="text-xs text-muted-foreground mt-1">
                            Total Time: {formatMilliseconds(totalStudyTimeMs, true)} {/* Show hours/minutes/seconds */}
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Earned Badges Card */}
            <Card className="shadow-lg border-l-4 border-secondary transition-shadow duration-300 bg-card transform hover:scale-[1.01]">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-card-foreground font-semibold">
                         <Trophy className="h-6 w-6 text-secondary-foreground" /> Badge Collection ({earnedBadges.length})
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {earnedBadges.length > 0 ? (
                        <ScrollArea className="h-[200px] w-full rounded-md border border-border bg-background/30 p-3 shadow-inner">
                            <div className="grid grid-cols-1 gap-3">
                                {earnedBadges.sort((a, b) => b.timestamp - a.timestamp).map((badge) => (
                                    <div key={badge.id} className="flex items-center gap-3 p-2 bg-card rounded shadow-sm border border-border/50">
                                        <span className="text-2xl flex-shrink-0">{badge.icon}</span>
                                        <div className="flex-grow">
                                            <p className="font-medium text-sm text-card-foreground">{badge.title}</p>
                                            <p className="text-xs text-muted-foreground">
                                                Earned: {new Date(badge.timestamp).toLocaleDateString()}
                                                {badge.type === 'session' && badge.sessionDurationMs && ` (Session: ${formatMilliseconds(badge.sessionDurationMs, true)})`}
                                                {badge.type === 'total' && badge.totalDurationMs && ` (Total: ${formatMilliseconds(badge.totalDurationMs, true)})`}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    ) : (
                        <p className="text-muted-foreground italic text-center py-4">
                            No badges earned yet. Keep studying!
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
