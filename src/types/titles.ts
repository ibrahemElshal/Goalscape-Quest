// src/types/titles.ts

/**
 * Represents the definition of a title earned based on time.
 */
export interface TitleDefinition {
    /** Minimum time threshold in milliseconds to earn this title. */
    minTimeMs: number;
    /** The name of the title. */
    title: string;
    /** Emoji or icon representation for the title. */
    icon: string;
}

// Titles sorted by ascending minTimeMs

/** Titles earned based on continuous study time in a single session. */
export const SESSION_TITLES: TitleDefinition[] = [
    { minTimeMs: 10 * 60 * 1000, title: 'Focused Starter', icon: '🟢' }, // 10 minutes
    { minTimeMs: 25 * 60 * 1000, title: 'Time Sprinter', icon: '🍅' }, // 25 minutes
    { minTimeMs: 45 * 60 * 1000, title: 'Consistency Builder', icon: '🔷' }, // 45 minutes
    { minTimeMs: 1 * 60 * 60 * 1000, title: 'Deep Diver', icon: '💠' }, // 1 hour
    { minTimeMs: 1.5 * 60 * 60 * 1000, title: 'Brain Warrior', icon: '🧠⚔️' }, // 1.5 hours
    { minTimeMs: 2 * 60 * 60 * 1000, title: 'Mental Marathoner', icon: '🏃‍♂️🧠' }, // 2 hours
    { minTimeMs: 3 * 60 * 60 * 1000, title: 'Study Beast', icon: '🐉' }, // 3+ hours
];

/** Titles earned based on total accumulated study time across all sessions. */
export const TOTAL_TIME_TITLES: TitleDefinition[] = [
    { minTimeMs: 1 * 60 * 60 * 1000, title: 'Rookie Learner', icon: '👶' }, // 1 hour
    { minTimeMs: 5 * 60 * 60 * 1000, title: 'Rising Scholar', icon: '🎓' }, // 5 hours
    { minTimeMs: 10 * 60 * 60 * 1000, title: 'Knowledge Seeker', icon: '🔍' }, // 10 hours
    { minTimeMs: 20 * 60 * 60 * 1000, title: 'Academic Climber', icon: '⛰️' }, // 20 hours
    { minTimeMs: 40 * 60 * 60 * 1000, title: 'Study Pro', icon: '🧑‍🏫' }, // 40 hours
    { minTimeMs: 80 * 60 * 60 * 1000, title: 'Brain Architect', icon: '🏛️' }, // 80 hours
    { minTimeMs: 150 * 60 * 60 * 1000, title: 'Mastermind', icon: '🧠👑' }, // 150 hours
    { minTimeMs: 250 * 60 * 60 * 1000, title: 'Legendary Learner', icon: '🌟📘' }, // 250+ hours
];

/**
 * Represents an earned badge/title.
 */
export interface EarnedBadge {
    id: string; // Unique identifier (e.g., timestamp + title)
    title: string;
    icon: string;
    type: 'session' | 'total';
    timestamp: number; // When the badge was earned
    sessionDurationMs?: number; // Duration for session badges
    totalDurationMs?: number; // Total duration at the time for total badges
}

/**
 * Finds the highest applicable title for a given time from a sorted list of definitions.
 * @param timeMs The time achieved in milliseconds.
 * @param titles A list of TitleDefinition sorted by minTimeMs ascending.
 * @returns The highest applicable TitleDefinition or null if none apply.
 */
export function getHighestTitle(timeMs: number, titles: TitleDefinition[]): TitleDefinition | null {
  let applicableTitle: TitleDefinition | null = null;
  // Iterate backwards to find the highest applicable title efficiently
  for (let i = titles.length - 1; i >= 0; i--) {
    if (timeMs >= titles[i].minTimeMs) {
      applicableTitle = titles[i];
      break; // Found the highest one
    }
  }
  return applicableTitle;
}
