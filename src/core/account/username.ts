/** Pseudos: 3 to 20 letters, digits, "_", "-" or ".", unique whatever the case. */
export const USERNAME_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{2,19}$/;

const RESERVED = ["admin", "administrator", "moderator", "moderateur", "support", "staff", "system", "root", "null", "undefined", "1diff", "onediff", "claude", "anonymous", "anonyme"];

export type UsernameProblem = "invalid" | "reserved";

export function usernameProblem(raw: string): UsernameProblem | null {
  const u = raw.trim();
  if (!USERNAME_RE.test(u) || /[_.-]{2}/.test(u)) return "invalid";
  if (RESERVED.includes(u.toLowerCase())) return "reserved";
  return null;
}
