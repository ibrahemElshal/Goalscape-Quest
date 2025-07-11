
// src/components/regret-reminder-dialog.tsx
'use client';

import React from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BookHeart, ShieldQuestion } from 'lucide-react';
import type { RegretEntry } from '@/types/regret';
import { cn } from '@/lib/utils';

interface RegretReminderDialogProps {
  isOpen: boolean;
  onConfirmPause: () => void;
  onContinueFocus: () => void;
  regrets: RegretEntry[];
}

export function RegretReminderDialog({
  isOpen,
  onConfirmPause,
  onContinueFocus,
  regrets,
}: RegretReminderDialogProps) {

  // Get the 3 most recent regrets
  const recentRegrets = regrets.slice(0, 3);

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => {
        if (!open) onContinueFocus();
    }}>
      <AlertDialogContent className="bg-card border-destructive shadow-xl rounded-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive font-bold text-xl">
            <ShieldQuestion className="h-6 w-6" />
            Are you sure you want to pause?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-muted-foreground pt-2">
            Remember these moments? Pausing now might lead to more entries like these.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="py-2.5 my-2">
          {recentRegrets.length > 0 ? (
            <ScrollArea className="max-h-[200px] w-full rounded-lg border border-dashed border-border/50 bg-background/40 p-3 shadow-inner">
                <div className="space-y-3">
                    {recentRegrets.map((regret) => (
                        <div key={regret.id} className="flex items-start gap-3 p-2 bg-card/50 rounded-md">
                           <span className="text-2xl mt-0.5">{regret.emotion}</span>
                           <div>
                                <p className="font-semibold text-sm text-card-foreground">{regret.title}</p>
                                <p className="text-xs text-muted-foreground/80">{new Date(regret.timestamp).toLocaleDateString()}</p>
                           </div>
                        </div>
                    ))}
                </div>
            </ScrollArea>
          ) : (
            <div className="text-center text-muted-foreground italic p-4">
                No regrets logged. Keep up the great work!
            </div>
          )}
        </div>

        <AlertDialogFooter className="flex flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={onContinueFocus} className="w-full sm:w-auto">
            No, I'll Keep Focusing
          </Button>
          <Button variant="destructive" onClick={onConfirmPause} className="w-full sm:w-auto">
            Yes, I Need to Pause
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

