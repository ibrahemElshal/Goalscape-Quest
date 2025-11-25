
'use client';
import { useCallback } from 'react';

/**
 * A custom hook to play a sound effect.
 * @param soundUrl The path to the sound file (e.g., '/sounds/click.mp3').
 * @param volume The volume to play the sound at (0.0 to 1.0).
 * @returns A function that, when called, will play the sound.
 */
export const useSound = (soundUrl: string, volume: number = 0.5) => {
    // This is now a no-op function to prevent any audio-related issues.
    const playSound = useCallback(() => {
        // Do nothing.
    }, []);

    return playSound;
};
