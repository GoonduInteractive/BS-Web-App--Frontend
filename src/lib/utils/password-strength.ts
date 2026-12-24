export type PasswordStrength = "weak" | "fair" | "good" | "strong";

export function passwordStrength(password: string, minLength: number): PasswordStrength | null {
  if (!password) return null;
  if (password.length < minLength) return "weak";

  const score =
    1 +
    Number(password.length >= 12) +
    Number(/[a-z]/.test(password) && /[A-Z]/.test(password)) +
    Number(/\d/.test(password)) +
    Number(/[^A-Za-z0-9]/.test(password));

  if (score <= 1) return "weak";
  if (score === 2) return "fair";
  if (score === 3) return "good";
  return "strong";
}
