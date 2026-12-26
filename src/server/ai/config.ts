export const GEMINI_DEFAULT_MODEL = "gemini-3.1-flash-lite";
export const GEMINI_CLASSIFIER_DEFAULT_MODEL = "gemini-3.1-flash-lite";
export const GEMINI_TEMPERATURE = 0.3;
export const CLASSIFIER_TIMEOUT_MS = 5_000;

export const DEEPSEEK_DEFAULT_MODEL = "deepseek-v4-pro";
export const DEEPSEEK_DEFAULT_BASE_URL = "https://api.deepseek.com";
export const DEEPSEEK_TEMPERATURE = 0.3;

export const AI_REQUEST_TIMEOUT_MS = 45_000;
export const AI_PRIMARY_FALLBACK_MS = 25_000;

export const MIN_WORK_ENTRIES_EASY = 2;
export const MAX_ADVERT_REQUIREMENTS_EASY = 5;
export const COMPLEX_MESSAGE_MIN_CHARS = 350;

export const MONTHLY_USER_LIMITS = {
  reviews: 3,
  coverLetters: 5,
  scannedPages: 10,
  voiceMinutes: 10,
} as const;
