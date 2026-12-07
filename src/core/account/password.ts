import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

/**
 * Password hashing with scrypt (Node's built-in, memory-hard): `scrypt$N$r$p$salt$hash`.
 * Cost parameters are stored with each hash, so they can be raised later without breaking old ones.
 */
const N = 2 ** 16;
const R = 8;
const P = 1;
const KEYLEN = 32;

const derive = (password: string, salt: Buffer, n: number, r: number, p: number) =>
  new Promise<Buffer>((resolve, reject) => {
    const opts: ScryptOptions = { N: n, r, p, maxmem: 256 * n * r };
    scrypt(password.normalize("NFKC"), salt, KEYLEN, opts, (err, key) => (err ? reject(err) : resolve(key)));
  });

export async function hashPassword(password: string, cost = N): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, cost, R, P);
  return ["scrypt", cost, R, P, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  try {
    const expected = Buffer.from(hash, "base64url");
    const key = await derive(password, Buffer.from(salt, "base64url"), Number(n), Number(r), Number(p));
    return key.length === expected.length && timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

let dummy: Promise<string> | undefined;
/** Costs the same as a real check: used when the account does not exist, so timing does not reveal it. */
export async function fakeVerify(password: string): Promise<null> {
  dummy ??= hashPassword("not-a-real-password");
  await verifyPassword(password, await dummy);
  return null;
}

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

/** null when fine, otherwise the reason. */
export function passwordProblem(password: string, avoid: string[] = []): "short" | "long" | "weak" | null {
  if (password.length < PASSWORD_MIN) return "short";
  if (password.length > PASSWORD_MAX) return "long";
  const low = password.toLowerCase();
  if (avoid.some((a) => a && a.length >= 3 && low.includes(a.toLowerCase()))) return "weak";
  if (new Set(password).size < 5 || ["password", "motdepasse", "1234567890", "azertyuiop", "qwertyuiop"].some((c) => low.includes(c))) return "weak";
  return null;
}
