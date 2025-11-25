
'use client';
import { useCallback } from 'react';

/**
 * A custom hook to play a sound effect.
 * @param soundUrl The path to the sound file (e.g., '/sounds/click.mp3').
 * @param volume The volume to play the sound at (0.0 to 1.0).
 * @returns A function that, when called, will play the sound.
 */
export const useSound = (soundUrl: string, volume: number = 0.5) => {
    
    const playSound = useCallback(() => {
        try {
            const audio = new Audio(soundUrl);
            audio.volume = volume;
            audio.play().catch(error => {
                // Autoplay was prevented. This is common in browsers.
                // You can log this for debugging if needed, but it's not a critical error.
                // console.warn(`Sound play interrupted: ${error}`);
            });
        } catch (error) {
            console.error(`Failed to play sound: ${soundUrl}`, error);
        }

    }, [soundUrl, volume]);

    return playSound;
};
