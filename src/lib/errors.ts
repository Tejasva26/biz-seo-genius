// Only PublicError messages are meant to be shown to users.
export class PublicError extends Error {}

export const GENERIC_ERROR = "Something went wrong while generating. Please try again.";

// Runs a server task. Unexpected errors are logged on the server and replaced
// with a generic message, so internal details never reach the browser.
export async function safely<T>(label: string, task: () => Promise<T>): Promise<T> {
  try {
    return await task();
  } catch (error) {
    if (error instanceof PublicError) throw error;
    console.error(`[${label}]`, error instanceof Error ? error.message : "Unknown error");
    throw new PublicError(GENERIC_ERROR);
  }
}
