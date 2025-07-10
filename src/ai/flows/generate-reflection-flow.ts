// src/ai/flows/generate-reflection-flow.ts
'use server';

/**
 * @fileOverview An AI agent that provides gentle reflections on user regrets.
 *
 * - generateReflection - A function that generates a supportive message based on a user's logged regret.
 * - GenerateReflectionInput - The input type for the generateReflection function.
 * - GenerateReflectionOutput - The return type for the generateReflection function.
 */

import {ai} from '@/ai/ai-instance';
import {z} from 'genkit';

const GenerateReflectionInputSchema = z.object({
  regretTitle: z.string().describe('The title or summary of the regret.'),
  regretEmotion: z.string().describe("The emoji representing the user's feeling about the regret."),
});
export type GenerateReflectionInput = z.infer<typeof GenerateReflectionInputSchema>;

const GenerateReflectionOutputSchema = z.object({
    reflection: z.string().describe("A short, gentle, non-judgmental, and forward-looking reflection for the user. It should be one or two sentences."),
});
export type GenerateReflectionOutput = z.infer<typeof GenerateReflectionOutputSchema>;

export async function generateReflection(
  input: GenerateReflectionInput
): Promise<GenerateReflectionOutput> {
  return generateReflectionFlow(input);
}

const reflectionPrompt = ai.definePrompt({
  name: 'reflectionPrompt',
  input: {schema: GenerateReflectionInputSchema},
  output: {schema: GenerateReflectionOutputSchema},
  prompt: `You are a gentle and wise mindfulness coach. A user is logging something they regret.
Your task is to provide a brief, kind, and non-judgmental reflection.
Focus on acknowledging the feeling, normalizing the experience of making mistakes, and gently encouraging a forward look.
Do not be overly positive or dismissive. Keep it to one or two sentences.

User's regret: "{{regretTitle}}"
User's emotion: {{regretEmotion}}

Generate a reflection.`,
});

const generateReflectionFlow = ai.defineFlow(
  {
    name: 'generateReflectionFlow',
    inputSchema: GenerateReflectionInputSchema,
    outputSchema: GenerateReflectionOutputSchema,
  },
  async input => {
    const {output} = await reflectionPrompt(input);
    return output!;
  }
);
