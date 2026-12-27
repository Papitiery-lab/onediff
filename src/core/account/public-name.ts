import type { Db } from "@/core/db";

/**
 * The name other players may see. users.name can hold the start of an e-mail address (older sign-ups kept it), so it is never
 * shown as is: a chosen pseudo comes first, then a neutral name when users.name is only the start of the account's own e-mail
 * address, then users.name. The comparison happens in SQL, so the address never leaves the database.
 */
const NEUTRAL_SQL = (id: string) => `('Joueur-' || substr(replace(${id}::text, '-', ''), 1, 4))`;

/** SQL expression (for a users row aliased `alias`) giving the public name of that user. */
export const publicNameSql = (alias: string) =>
  `(CASE WHEN ${alias}.username IS NOT NULL AND ${alias}.username <> '' THEN ${alias}.username
    WHEN EXISTS (SELECT 1 FROM identities pn WHERE pn.user_id = ${alias}.id AND pn.provider = 'email'
                 AND lower(left(split_part(pn.subject, '@', 1), 60)) = lower(${alias}.name)) THEN ${NEUTRAL_SQL(`${alias}.id`)}
    ELSE ${alias}.name END)`;

/** Same neutral name in TypeScript (from the account id: only its first 4 hex digits are used). */
export const neutralName = (userId: string) => `Joueur-${userId.replace(/-/g, "").slice(0, 4)}`;

/** Creates a user. Without a name (e-mail sign-ups), the neutral name is used, never the address. */
export async function createUser(db: Db, name: string | null): Promise<string> {
  const rows = name
    ? await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ($1) RETURNING id`, [name.slice(0, 60)])
    : await db.query<{ id: string }>(
        `WITH n AS (SELECT gen_random_uuid() AS id) INSERT INTO users (id, name) SELECT id, ${NEUTRAL_SQL("id")} FROM n RETURNING id`,
      );
  return rows[0].id;
}

/** One-off clean-up of older accounts whose stored name is only the start of their e-mail address (case ignored). */
export const NEUTRALIZE_EMAIL_NAMES = `UPDATE users u SET name = ${NEUTRAL_SQL("u.id")}
  WHERE EXISTS (SELECT 1 FROM identities i WHERE i.user_id = u.id AND i.provider = 'email'
                AND lower(left(split_part(i.subject, '@', 1), 60)) = lower(u.name))`;
