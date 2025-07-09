import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Formats milliseconds into a human-readable time string (HH:MM:SS.ms or HHh MMm SSs).
 * @param ms Time in milliseconds.
 * @param showUnits If true, shows units (h, m, s). Otherwise, shows HH:MM:SS.ms format. Defaults to false.
 * @returns Formatted time string.
 */
export const formatMilliseconds = (ms: number, showUnits: boolean = false): string => {
    if (typeof ms !== 'number' || ms < 0) {
        return showUnits ? '0s' : '00:00:00.00';
    }
    
    const totalSeconds = Math.floor(ms / 1000);
    const milliseconds = Math.floor((ms % 1000) / 10); // Get two digits for milliseconds
    const seconds = totalSeconds % 60;
    const totalMinutes = Math.floor(totalSeconds / 60);
    const minutes = totalMinutes % 60;
    const hours = Math.floor(totalMinutes / 60);

    if (showUnits) {
        const parts: string[] = [];
        if (hours > 0) parts.push(`${hours}h`);
        if (minutes > 0) parts.push(`${minutes}m`);
        // Show seconds if it's the only unit or if there are no larger units.
        if (seconds > 0 || (hours === 0 && minutes === 0)) parts.push(`${seconds}s`);
        return parts.length > 0 ? parts.join(' ') : '0s';
    } else {
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
    }
};
