// src/ai/flows/motivational-quote.ts
'use server';

/**
 * @fileOverview A motivational quote generator AI agent.
 *
 * - generateMotivationalQuote - A function that generates a motivational quote.
 * - MotivationalQuoteInput - The input type for the generateMotivationalQuote function.
 * - MotivationalQuoteOutput - The return type for the generateMotivationalQuote function.
 */

import {ai} from '@/ai/ai-instance';
import {z} from 'genkit';
import {getQuote, Quote} from '@/services/quote';

const MotivationalQuoteInputSchema = z.object({
  topic: z
    .string()
    .optional()
    .describe('The topic or theme for the motivational quote.'),
});
export type MotivationalQuoteInput = z.infer<typeof MotivationalQuoteInputSchema>;

const MotivationalQuoteOutputSchema = z.object({
  quote: z.object({
    text: z.string().describe('The text of the motivational quote.'),
    author: z.string().optional().describe('The author of the quote.'),
  }),
});
export type MotivationalQuoteOutput = z.infer<typeof MotivationalQuoteOutputSchema>;

export async function generateMotivationalQuote(
  input: MotivationalQuoteInput
): Promise<MotivationalQuoteOutput> {
  return generateMotivationalQuoteFlow(input);
}

const getQuoteTool = ai.defineTool({
  name: 'getQuote',
  description: 'Retrieves a motivational quote from an internal service.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    text: z.string(),
    author: z.string().optional(),
  }),
},
async () => {
  return getQuote();
}
);

const prompt = ai.definePrompt({
  name: 'motivationalQuotePrompt',
  tools: [getQuoteTool],
  input: {
    schema: z.object({
      topic: z
        .string()
        .optional()
        .describe('The topic or theme for the motivational quote.'),
    }),
  },
  output: {
    schema: z.object({
      quote: z.object({
        text: z.string().describe('The text of the motivational quote.'),
        author: z.string().optional().describe('The author of the quote.'),
      }),
    }),
  },
  prompt: `You are a motivational quote generator. Your job is to provide users with a quote that will inspire them to work on their goals.

{{#if topic}}
The user is looking for a quote about the following topic: {{{topic}}}
{{/if}}

Call the getQuote tool to get the quote.
`,
});

const generateMotivationalQuoteFlow = ai.defineFlow<
  typeof MotivationalQuoteInputSchema,
  typeof MotivationalQuoteOutputSchema
>(
  {
    name: 'generateMotivationalQuoteFlow',
    inputSchema: MotivationalQuoteInputSchema,
    outputSchema: MotivationalQuoteOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
