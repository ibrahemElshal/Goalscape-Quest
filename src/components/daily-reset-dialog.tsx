'use client';

import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from './ui/button'; // Ensure Button is imported if used directly

interface DailyResetDialogProps {
  isOpen: boolean;
  onReview: () => void;
  onClear: () => void;
  onKeep: () => void;
}

export function DailyResetDialog({ isOpen, onReview, onClear, onKeep }: DailyResetDialogProps) {
  // We control the open state from the parent component (page.tsx)
  // We don't need internal state management here.

  return (
    <AlertDialog open={isOpen} onOpenChange={() => { /* Controlled externally */ }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Good Morning!</AlertDialogTitle>
          <AlertDialogDescription>
            It's a new day! What would you like to do with yesterday's completed goals?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex flex-col sm:flex-row gap-2">
           {/* Using standard Buttons styled similarly to AlertDialogAction/Cancel */}
           {/* Note: AlertDialogAction/Cancel automatically close the dialog */}
           {/* We need custom behavior, so we use Buttons */}
          <Button variant="outline" onClick={onKeep}>Keep As Is</Button>
          <Button variant="destructive" onClick={onClear}>Clear Completed</Button>
           <Button onClick={onReview}>Review & Move to Today</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
