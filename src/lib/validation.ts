// Input rules shared by the forms (maxLength) and the server functions.
// No secrets here: this file is also sent to the browser.
// Keep Zod out of this file (see schemas.ts) so it stays out of the startup bundle.
export const LIMITS = {
  short: 120, // names, industry, places
  medium: 200, // product, audience, topic
  maxRequestBytes: 32 * 1024,
} as const;

export const MISSING_FIELDS_MESSAGE = "Fill all the remaining fields before generating.";

// Takes [label, value] pairs and returns the message to show, or "" when complete.
export function missingFieldsMessage(fields: [string, string | undefined][]) {
  const missing = fields.filter(([, value]) => !value?.trim()).map(([label]) => label);
  return missing.length ? `${MISSING_FIELDS_MESSAGE} Missing: ${missing.join(", ")}.` : "";
}

export function isWebUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
