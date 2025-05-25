// src/app/api/genkit/[...path]/route.ts
import { genkitNextHandler } from '@genkit-ai/next';
import '@/ai/ai-instance'; // Ensures AI configuration is loaded
import '@/ai/dev';         // Ensures flows (like motivational-quote) are defined and registered

// Expose Genkit flows via this Next.js API route
export const POST = genkitNextHandler();

// You can also expose other methods if needed by Genkit for specific functionalities,
// but POST is the primary one for flow execution.
// export const GET = genkitNextHandler();
// export const PUT = genkitNextHandler();
// export const DELETE = genkitNextHandler();
