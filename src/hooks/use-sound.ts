
'use client';
import { useCallback, useEffect, useState } from 'react';

/**
 * A custom hook to play a sound effect.
 * @param soundUrl The path to the sound file (e.g., '/sounds/click.mp3').
 * @param volume The volume to play the sound at (0.0 to 1.0).
 * @returns A function that, when called, will play the sound.
 */
export const useSound = (soundUrl: string, volume: number = 0.5) => {
    const [audio, setAudio] = useState<HTMLAudioElement | null>(null);

    useEffect(() => {
        // This effect runs only on the client side
        if (typeof window !== 'undefined') {
            const audioInstance = new Audio(soundUrl);
            audioInstance.volume = volume;
            setAudio(audioInstance);
    
            // Preload the audio file to reduce delay on the first play
            audioInstance.preload = 'auto';
    
            return () => {
                // Cleanup function to pause the audio and release resources
                // when the component unmounts.
                if (audioInstance) {
                    audioInstance.pause();
                }
                setAudio(null);
            };
        }
    }, [soundUrl, volume]);

    const playSound = useCallback(() => {
        if (audio) {
            // Rewind to the start before playing to allow for rapid, overlapping plays
            audio.currentTime = 0;
            audio.play().catch(error => {
                // Autoplay was prevented by the browser. This is a common restriction
                // to prevent websites from playing sound without user interaction.
                // It should work fine on a click event.
                console.error("Audio play failed:", error);
            });
        }
    }, [audio]);

    return playSound;
};

