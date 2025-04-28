/**
 * Represents a motivational quote.
 */
export interface Quote {
  /**
   * The text of the quote.
   */
  text: string;
  /**
   * The author of the quote (optional).
   */
  author?: string;
}

/**
 * Asynchronously retrieves a motivational quote.
 *
 * @returns A promise that resolves to a Quote object.
 */
export async function getQuote(): Promise<Quote> {
  // TODO: Implement this by calling an API.

  return {
    text: 'The only way to do great work is to love what you do.',
    author: 'Steve Jobs',
  };
}
