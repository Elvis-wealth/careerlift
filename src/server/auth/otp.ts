import { randomInt } from "node:crypto";

/**
 * Generates a cryptographically strong 6-digit login code.
 */
export function generateLoginCode(): string {
  return randomInt(100000, 1000000).toString();
}
