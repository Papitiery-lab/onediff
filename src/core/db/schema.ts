/**
 * 1DIFF accounts. One user, many ways to sign in (identities), many game accounts:
 * kind "mine" for the player's own accounts, "favorite" for players they follow, and the
 * platform each own account comes from (see src/core/account/platforms.ts).
 */
import { NEUTRALIZE_EMAIL_NAMES } from "@/core/account/public-name";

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
  // Platform of an own game account (steam, xbox…); null for favorites and older rows.
  `ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS platform text`,
  `UPDATE game_accounts SET platform = 'steam' WHERE platform IS NULL AND steam_id IS NOT NULL`,
  // A player can open their own verified profile to search engines (Martin, 15/12).
  `ALTER TABLE game_accounts ADD COLUMN IF NOT EXISTS public_profile boolean NOT NULL DEFAULT false`,
  // Accounts on a platform that are not an aoe4world profile, e.g. a Riot ID used for LoL and TFT.
  `CREATE TABLE IF NOT EXISTS platform_accounts (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    platform text NOT NULL CHECK (platform IN ('steam', 'xbox', 'riot', 'battlenet', 'faceit')),
    external_id text NOT NULL,
    label text NOT NULL,
    verified boolean NOT NULL DEFAULT false,
    added_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, platform, external_id)
  )`,
  // WoW characters read from the player's Battle.net account when they sign in (scope wow.profile): "my characters".
  `CREATE TABLE IF NOT EXISTS wow_characters (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    region text NOT NULL,
    realm_slug text NOT NULL,
    name text NOT NULL,
    level integer NOT NULL DEFAULT 0,
    class text NOT NULL DEFAULT '',
    faction text NOT NULL DEFAULT '',
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, region, realm_slug, name)
  )`,
  `CREATE TABLE IF NOT EXISTS wow_favorites (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    href text NOT NULL,
    label text NOT NULL,
    sub text NOT NULL DEFAULT '',
    position integer NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, href)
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
  // Pseudo: unique whatever the case (users.name keeps the displayed copy). Null until the player picks one.
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS username text`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower ON users (lower(username))`,
  // Password (scrypt hash) of an account, for sign-in with an e-mail or a pseudo.
  `CREATE TABLE IF NOT EXISTS passwords (
    user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    hash text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  // E-mail tokens come in three kinds: a sign-in link, a sign-up confirmation (pseudo + password hash
  // wait here until the address is proven) and a password reset.
  `ALTER TABLE email_tokens ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'login'`,
  `ALTER TABLE email_tokens ADD COLUMN IF NOT EXISTS username text`,
  `ALTER TABLE email_tokens ADD COLUMN IF NOT EXISTS pwd_hash text`,
  // Attempts counted per key (e-mail, IP, action) to slow down guessing and mail bombing.
  `CREATE TABLE IF NOT EXISTS rate_events (
    key text NOT NULL,
    at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS rate_events_key ON rate_events (key, at)`,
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
  // One row per game that counted toward a tiered badge (an opening seen in an analysed game), so a
  // count only grows and a game never counts twice, whichever account or visit read it.
  `CREATE TABLE IF NOT EXISTS badge_hits (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game text NOT NULL,
    badge text NOT NULL,
    game_id bigint NOT NULL,
    profile_id bigint NOT NULL,
    played_at timestamptz NOT NULL,
    PRIMARY KEY (user_id, game, badge, game_id)
  )`,
  // Shared pacing for outside APIs (Liquipedia: one parse request every 30 s for the whole site),
  // since each Vercel instance would otherwise keep its own clock.
  `CREATE TABLE IF NOT EXISTS api_gate (
    name text PRIMARY KEY,
    next_at timestamptz NOT NULL
  )`,
  // Last good answer of an outside API, shown when it is busy or down (Liquipedia tournaments).
  `CREATE TABLE IF NOT EXISTS api_snapshot (
    name text PRIMARY KEY,
    data jsonb NOT NULL,
    saved_at timestamptz NOT NULL DEFAULT now()
  )`,
  // WoW Forever items filed by class, subclass and slot (read once from Blizzard, they almost never change). cls -1 = unknown to Blizzard.
  `CREATE TABLE IF NOT EXISTS wow_item_meta (
    id integer PRIMARY KEY,
    cls smallint NOT NULL,
    sub smallint NOT NULL,
    inv text NOT NULL DEFAULT ''
  )`,
  // Name, quality and icon of the items shown on the auction house page, per language (read once, then kept).
  `CREATE TABLE IF NOT EXISTS wow_item_label (
    id integer NOT NULL,
    lang text NOT NULL,
    name text NOT NULL,
    quality text NOT NULL DEFAULT 'COMMON',
    icon text,
    PRIMARY KEY (id, lang)
  )`,
  // One snapshot per day of the WoW PvP meta (spec shares, win rates, tiers per ladder), a few KB: days not recorded cannot be recovered.
  `CREATE TABLE IF NOT EXISTS wow_pvp_history (
    day date NOT NULL,
    bracket text NOT NULL,
    region text NOT NULL,
    data jsonb NOT NULL,
    PRIMARY KEY (day, bracket, region)
  )`,
  // E-sport predictions (pronostics): one vote per user per match, for every game. pick = side (1 or 2)
  // of the match, pick_name = the player or team picked, kept to void the vote if the draw changes.
  `CREATE TABLE IF NOT EXISTS predictions (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game text NOT NULL,
    tournament text NOT NULL,
    match_key text NOT NULL,
    pick smallint NOT NULL CHECK (pick IN (1, 2)),
    pick_name text NOT NULL,
    side1 text NOT NULL,
    side2 text NOT NULL,
    starts_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'won', 'lost', 'void')),
    points integer NOT NULL DEFAULT 0,
    settled_at timestamptz,
    PRIMARY KEY (user_id, game, tournament, match_key)
  )`,
  // 1Coins: a fictional currency (no real money). stake = coins bet on the pick, payout = coins given back at settlement.
  `ALTER TABLE predictions ADD COLUMN IF NOT EXISTS stake integer NOT NULL DEFAULT 0`,
  `ALTER TABLE predictions ADD COLUMN IF NOT EXISTS payout integer NOT NULL DEFAULT 0`,
  `CREATE INDEX IF NOT EXISTS predictions_pending ON predictions(game, tournament) WHERE status = 'pending'`,
  // 1Coins given outside bets: the weekly bonus and the coins of badge tiers. One row per grant, so none is paid twice.
  `CREATE TABLE IF NOT EXISTS coin_grants (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind text NOT NULL CHECK (kind IN ('weekly', 'badge', 'quiz')),
    ref text NOT NULL,
    amount integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, kind, ref)
  )`,
  // The AoE IV daily quiz pays a few 1Coins (kind 'quiz'): the check of older databases is widened once.
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname IN ('coin_grants_kind_v2', 'coin_grants_kind_v3')) THEN
       ALTER TABLE coin_grants DROP CONSTRAINT IF EXISTS coin_grants_kind_check;
       ALTER TABLE coin_grants ADD CONSTRAINT coin_grants_kind_v2 CHECK (kind IN ('weekly', 'badge', 'quiz'));
     END IF;
   END $$`,
  // Season rewards (kind 'season', one per player and season, 23/12): the check is widened once more.
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'coin_grants_kind_v3') THEN
       ALTER TABLE coin_grants DROP CONSTRAINT IF EXISTS coin_grants_kind_check;
       ALTER TABLE coin_grants DROP CONSTRAINT IF EXISTS coin_grants_kind_v2;
       ALTER TABLE coin_grants ADD CONSTRAINT coin_grants_kind_v3 CHECK (kind IN ('weekly', 'badge', 'quiz', 'season'));
     END IF;
   END $$`,
  // AoE IV daily quiz: one score per player and day (the first try counts), for the day's ranking.
  `CREATE TABLE IF NOT EXISTS quiz_daily (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day date NOT NULL,
    score integer NOT NULL,
    ms integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, day)
  )`,
  `CREATE INDEX IF NOT EXISTS quiz_daily_rank ON quiz_daily(day, score DESC, ms ASC)`,
  // AoE IV draft rooms (maps, bans, secret picks and snipes, scores): the whole state as JSON, saved at each move, with a version
  // so two moves at the same instant never overwrite each other. Kept 30 days after the last move.
  `CREATE TABLE IF NOT EXISTS draft_rooms (
    id text PRIMARY KEY,
    host_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    guest_id uuid REFERENCES users(id) ON DELETE CASCADE,
    state jsonb NOT NULL,
    version integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS draft_rooms_host ON draft_rooms(host_id, updated_at DESC)`,
  `CREATE INDEX IF NOT EXISTS draft_rooms_guest ON draft_rooms(guest_id, updated_at DESC)`,
  `CREATE INDEX IF NOT EXISTS draft_rooms_updated ON draft_rooms(updated_at)`,
  // Tournament results on the AoE IV profile (Martin, 22/12): only series played with the 1DIFF draft. Each player says which of
  // their own verified profiles they play with; a series shows on that profile only, never on the account's other profiles.
  `ALTER TABLE draft_rooms ADD COLUMN IF NOT EXISTS tournament text`,
  `ALTER TABLE draft_rooms ADD COLUMN IF NOT EXISTS host_profile bigint`,
  `ALTER TABLE draft_rooms ADD COLUMN IF NOT EXISTS guest_profile bigint`,
  `ALTER TABLE draft_rooms ADD COLUMN IF NOT EXISTS finished_at timestamptz`,
  `CREATE INDEX IF NOT EXISTS draft_rooms_host_profile ON draft_rooms(host_profile, finished_at DESC) WHERE finished_at IS NOT NULL`,
  `CREATE INDEX IF NOT EXISTS draft_rooms_guest_profile ON draft_rooms(guest_profile, finished_at DESC) WHERE finished_at IS NOT NULL`,
  // Teams (2v2, 3v3): team names and the teammates who joined each side, with the profile each one plays with.
  `ALTER TABLE draft_rooms ADD COLUMN IF NOT EXISTS teams jsonb`,
  // Builds written by players in the AoE IV build editor: the editor's lines as JSON, reached by link (not listed, not indexed).
  `CREATE TABLE IF NOT EXISTS user_builds (
    id text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    civ text NOT NULL,
    title text NOT NULL,
    data jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS user_builds_owner ON user_builds(user_id, updated_at DESC)`,
  // Favourite builds of a player (aoe4guides ids, 1DIFF video builds, editor builds), with the civ and title shown in the list.
  `CREATE TABLE IF NOT EXISTS build_favorites (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    build_id text NOT NULL,
    civ text NOT NULL,
    title text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, build_id)
  )`,
  // AoE IV tournaments: the organizer's settings, the entrants and the scores entered as JSON; the tree is computed from them.
  // A draft room opened for a match carries the tournament and the match, so its final score fills the tree.
  `CREATE TABLE IF NOT EXISTS tournaments (
    id text PRIMARY KEY,
    owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    state jsonb NOT NULL,
    version integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS tournaments_owner ON tournaments(owner_id, updated_at DESC)`,
  `ALTER TABLE draft_rooms ADD COLUMN IF NOT EXISTS tourney text`,
  `ALTER TABLE draft_rooms ADD COLUMN IF NOT EXISTS tourney_match text`,
  // End of a pronostics season: the final ranking is copied here before points and 1Coins restart (src/core/predictions/season.ts).
  `CREATE TABLE IF NOT EXISTS prediction_seasons (
    season text NOT NULL,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    rank integer NOT NULL,
    points integer NOT NULL,
    coins integer NOT NULL,
    won integer NOT NULL,
    lost integer NOT NULL,
    PRIMARY KEY (season, user_id)
  )`,
  // One row per season already closed, so a season is never reset twice.
  `CREATE TABLE IF NOT EXISTS prediction_season_resets (
    season text PRIMARY KEY,
    closed_at timestamptz NOT NULL DEFAULT now(),
    players integer NOT NULL DEFAULT 0
  )`,
  // Pokémon Champions battles between two 1DIFF players, through a link: the seed, both teams and every choice, so the
  // server replays the battle on each call (src/games/pokemon/arena/duel.ts). Old ones are cleared after 7 days.
  `CREATE TABLE IF NOT EXISTS pkm_duels (
    id text PRIMARY KEY,
    mode text NOT NULL CHECK (mode IN ('double', 'solo')),
    seed text NOT NULL,
    host_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    host_name text NOT NULL,
    host_team jsonb NOT NULL,
    host_title text NOT NULL DEFAULT '',
    guest_id uuid REFERENCES users(id) ON DELETE CASCADE,
    guest_name text,
    guest_team jsonb,
    guest_title text NOT NULL DEFAULT '',
    choices jsonb NOT NULL DEFAULT '[]',
    version integer NOT NULL DEFAULT 0,
    status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'ended')),
    winner text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS pkm_duels_host ON pkm_duels(host_id, updated_at)`,
  `CREATE INDEX IF NOT EXISTS pkm_duels_guest ON pkm_duels(guest_id, updated_at)`,
  // TFT teams kept by a player (board units as JSON), shared between their devices.
  `CREATE TABLE IF NOT EXISTS tft_teams (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id text NOT NULL,
    name text NOT NULL,
    units jsonb NOT NULL,
    saved_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, id)
  )`,
  // Pokémon Champions teams and battle log kept by a player (whole entry as JSON), shared between their devices; deletions are remembered (deleted_at).
  `CREATE TABLE IF NOT EXISTS pkm_teams (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id text NOT NULL,
    data jsonb NOT NULL,
    saved_at timestamptz NOT NULL DEFAULT now(),
    -- Set when the player deleted it: the row stays (without data worth reading) so that a device that still has it does not bring it back.
    deleted_at timestamptz,
    PRIMARY KEY (user_id, id)
  )`,
  `CREATE TABLE IF NOT EXISTS pkm_battles (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id text NOT NULL,
    data jsonb NOT NULL,
    saved_at timestamptz NOT NULL DEFAULT now(),
    -- Set when the player deleted it: the row stays (without data worth reading) so that a device that still has it does not bring it back.
    deleted_at timestamptz,
    PRIMARY KEY (user_id, id)
  )`,
  // Dofus PvP builds and Kolizéum fights kept by a player (whole entry as JSON), same shape as the Pokémon teams: shared between devices, deletions remembered.
  `CREATE TABLE IF NOT EXISTS dofus_builds (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id text NOT NULL,
    data jsonb NOT NULL,
    saved_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz,
    PRIMARY KEY (user_id, id)
  )`,
  // Public Dofus builds: a player publishes one of their builds (a copy, they can withdraw it), others reuse it. A build with 3 reports from 3 different players is hidden until a person looks at it.
  `CREATE TABLE IF NOT EXISTS dofus_gallery (
    id text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author text NOT NULL,
    data jsonb NOT NULL,
    source jsonb,
    published_at timestamptz NOT NULL DEFAULT now(),
    withdrawn_at timestamptz,
    hidden boolean NOT NULL DEFAULT false
  )`,
  `CREATE TABLE IF NOT EXISTS dofus_gallery_reports (
    build_id text NOT NULL REFERENCES dofus_gallery(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (build_id, user_id)
  )`,
  // Short share links of Dofus builds (/d/<code>): the build as its long link carries it. The same build shared twice by a player keeps its link; links go with the account.
  `CREATE TABLE IF NOT EXISTS dofus_links (
    code text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    hash text NOT NULL,
    data text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, hash)
  )`,
  `CREATE TABLE IF NOT EXISTS dofus_fights (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    id text NOT NULL,
    data jsonb NOT NULL,
    saved_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz,
    PRIMARY KEY (user_id, id)
  )`,
  // Personal goals a player sets on the progress page, e.g. "50 games of Joan of Arc from 14/12" (Martin, 14/12).
  // kind "civ_games": `target` games of `civ` played since `since`, every mode and ladder, on all own accounts.
  `CREATE TABLE IF NOT EXISTS user_goals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game text NOT NULL,
    kind text NOT NULL DEFAULT 'civ_games' CHECK (kind IN ('civ_games')),
    civ text NOT NULL,
    target integer NOT NULL CHECK (target BETWEEN 1 AND 1000),
    since timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS user_goals_user ON user_goals(user_id, game)`,
  // Which games a civilization goal counts: all, solo (1v1) or team (Martin, 15/12).
  `ALTER TABLE user_goals ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'all'`,
  // « Mon plan » (Martin, 24/12): a civilization goal is one of the plan's civilizations, to work on or kept as a backup.
  `ALTER TABLE user_goals ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'work'`,
  // The weekly goals a player picked instead of the automatic ones (keys of PICKABLE_GOALS, comma-separated, at most 3).
  `CREATE TABLE IF NOT EXISTS user_goal_picks (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game text NOT NULL,
    keys text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, game)
  )`,
  // AoE IV custom games (lobbies between players): aoe4world does not keep them and the game's service lists about the last
  // 10 only, so each one read is kept. players = [{ profileId, name, civ, team, won }]. Never counted in ranked figures.
  `CREATE TABLE IF NOT EXISTS aoe4_custom_games (
    id bigint PRIMARY KEY,
    started_at timestamptz NOT NULL,
    duration integer NOT NULL,
    map text,
    map_name text NOT NULL DEFAULT '',
    profile_ids bigint[] NOT NULL,
    players jsonb NOT NULL,
    saved_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS aoe4_custom_games_profiles ON aoe4_custom_games USING gin (profile_ids)`,
  // AoE IV "My progress": the few figures kept of one finished game of one player (review facts, habits, style), computed
  // once from the aoe4world summary. `version` is the version of the calculations: rows of an older one are read again.
  `CREATE TABLE IF NOT EXISTS aoe4_game_reads (
    profile_id bigint NOT NULL,
    game_id bigint NOT NULL,
    version integer NOT NULL,
    data jsonb NOT NULL,
    saved_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (profile_id, game_id)
  )`,
  // AoE IV masteries: a player's games per civilization at `as_of` ([[civ, count], …]), topped up with the games played since.
  `CREATE TABLE IF NOT EXISTS aoe4_civ_counts (
    profile_id bigint PRIMARY KEY,
    as_of timestamptz NOT NULL,
    counts jsonb NOT NULL
  )`,
  // Older accounts named after their e-mail address get the neutral public name (idempotent, matches without case).
  NEUTRALIZE_EMAIL_NAMES,
];
