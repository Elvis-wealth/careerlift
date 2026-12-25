const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(rawValue: string): string {
  return rawValue.trim().toLowerCase();
}

export function validateEmail(rawValue: string): string | null {
  const value = normalizeEmail(rawValue);
  if (!value) {
    return "Enter your email address.";
  }
  if (!EMAIL_PATTERN.test(value)) {
    return "Enter a valid email address.";
  }
  return null;
}
