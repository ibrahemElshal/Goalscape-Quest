// src/ai/flows/motivational-quote.ts
'use server';

/**
 * @fileOverview A motivational quote generator AI agent.
 *
 * - generateMotivationalQuote - A function that generates a motivational quote based on a selected mode.
 * - MotivationalQuoteInput - The input type for the generateMotivationalQuote function.
 * - MotivationalQuoteOutput - The return type for the generateMotivationalQuote function.
 */

import {ai} from '@/ai/ai-instance';
import {z} from 'genkit';

const MotivationalQuoteInputSchema = z.object({
  mode: z
    .enum(['guilt', 'motivational'])
    .optional()
    .describe(
      "The desired tone for the quote: 'guilt' for tough love or 'motivational' for encouragement."
    ),
});
export type MotivationalQuoteInput = z.infer<
  typeof MotivationalQuoteInputSchema
>;

const MotivationalQuoteOutputSchema = z.object({
  quote: z.object({
    text: z.string().describe('The text of the motivational quote.'),
    author: z.string().optional().describe('The author of the quote.'),
  }),
});
export type MotivationalQuoteOutput = z.infer<
  typeof MotivationalQuoteOutputSchema
>;

export async function generateMotivationalQuote(
  input: MotivationalQuoteInput
): Promise<MotivationalQuoteOutput> {
  return generateMotivationalQuoteFlow(input);
}

const motivationalPrompt = ai.definePrompt({
  name: 'motivationalQuotePrompt',
  output: {schema: MotivationalQuoteOutputSchema},
  prompt: `You are a warm and supportive motivational coach. Your job is to provide users with an inspiring and gentle quote that will encourage them to work on their goals. The quote should be positive and uplifting. You can attribute it to a famous person or simply "Goalscape". Generate a quote.`,
});

const guiltPrompt = ai.definePrompt({
  name: 'guiltQuotePrompt',
  output: {schema: MotivationalQuoteOutputSchema},
  prompt: `You are a tough-love, no-nonsense accountability coach. Your purpose is to give users a stark reminder of what it takes to succeed. Generate a short, sharp, guilt-inducing or brutally honest quote about discipline, procrastination, or the cost of inaction. Do not be encouraging or gentle. The quote should be attributed to "Tough Love". Generate a quote.`,
});

const generateMotivationalQuoteFlow = ai.defineFlow(
  {
    name: 'generateMotivationalQuoteFlow',
    inputSchema: MotivationalQuoteInputSchema,
    outputSchema: MotivationalQuoteOutputSchema,
  },
  async input => {
    const promptToUse =
      input.mode === 'guilt' ? guiltPrompt : motivationalPrompt;
    const {output} = await promptToUse({});
    return output!;
  }
);
