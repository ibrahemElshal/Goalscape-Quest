// src/types/dopamine.ts

export interface DopamineSource {
    id: string;
    name: string;
    intensity: number; // 1-5
    icon: string; // Emoji
}

export interface DopamineLog {
    id: string;
    sourceId: string;
    timestamp: number;
    note?: string;
}
