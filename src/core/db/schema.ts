/**
 * 1DIFF accounts. One user, many ways to sign in (identities), many game accounts:
 * kind "mine" for the player's own accounts, "favorite" for players they follow.
 */
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS identities (
    provider text NOT NULL CHECK (provider IN ('discord', 'steam', 'email')),
    subject text NOT NULL,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (provider, subject)
  )`,
  `CREATE INDEX IF NOT EXISTS identities_user ON identities(user_id)`,
  `CREATE TABLE IF NOT EXISTS game_accounts (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game text NOT NULL,
    profile_id bigint NOT NULL,
    kind text NOT NULL CHECK (kind IN ('mine', 'favorite')),
    name text NOT NULL,
    steam_id text,
    avatar text,
    verified boolean NOT NULL DEFAULT false,
    added_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, game, profile_id)
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS email_tokens (
    token_hash text PRIMARY KEY,
    email text NOT NULL,
    link_to uuid REFERENCES users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    used_at timestamptz
  )`,
  // Gamification: the last step reached for each badge of each game (mastery tier, style badge…), kept over time.
  `CREATE TABLE IF NOT EXISTS user_badges (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game text NOT NULL,
    badge text NOT NULL,
    step text NOT NULL,
    earned_at timestamptz NOT NULL DEFAULT now(),
    lost_at timestamptz,
    PRIMARY KEY (user_id, game, badge)
  )`,
];
