import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, CircleHelp, LogOut, Plus } from "lucide-react";
import { RemoveButton } from "@/components/common/remove-button";
import { Autocomplete } from "@/components/common/autocomplete";
import { readSession } from "@/core/auth/cookies";
import { profileIds, secret } from "@/core/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { hasDatabase } from "@/core/db";
import { AccountWithDb } from "./account-db";
import { ResetForm } from "./password-forms";
import { addManualAccount, removeLinkedAccount, signOut } from "./actions";
import type { Messages } from "next-intl";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Account");
  return { title: t("title") };
}

type Search = { ajout?: string; erreur?: string; reinit?: string };

type NoticeKey = keyof Messages["Account"]["notices"];

/** Messages after a sign-in step (?ajout=… or ?erreur=…). All "ajout" are good news except a Steam account without AoE IV. */
async function accountNotice(sp: Search): Promise<{ ok: boolean; text: string } | undefined> {
  const key = sp.ajout ? `ajout:${sp.ajout}` : sp.erreur ? `erreur:${sp.erreur}` : undefined;
  const t = await getTranslations("Account.notices");
  if (!key || !t.has(key as NoticeKey)) return undefined;
  return { ok: key.startsWith("ajout:") && key !== "ajout:steam-sans-profil", text: t(key as NoticeKey) };
}

function SteamButton({ label }: { label: string }) {
  return (
    // eslint-disable-next-line @next/next/no-html-link-for-pages -- route handler that redirects to the provider
    <a
      href="/connexion/steam"
      className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press"
    >
      <Plus className="size-4" /> {label}
    </a>
  );
}

function ManualForm() {
  const t = useTranslations("Account");
  return (
    <form action={addManualAccount} className="flex max-w-xl flex-wrap gap-2 pt-2">
      <Autocomplete
        source="joueurs-aoe4"
        quick={false}
        name="profil"
        pick="submit"
        firstOnEnter
        type="text"
        label={t("manualLabel")}
        placeholder={t("manualPlaceholder")}
        className="min-w-0 flex-1"
        inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
      />
      <button className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted">{t("add")}</button>
    </form>
  );
}

async function Account({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const notice = await accountNotice(sp);
  const t = await getTranslations("Account");
  if (hasDatabase()) {
    return (
      <>
        {notice && (
          <p role="status" className={`rounded-lg border px-3 py-2 text-sm ${notice.ok ? "border-success/50 text-success" : "border-brand/40 text-brand-text"}`}>
            {notice.text}
          </p>
        )}
        {sp.reinit ? <ResetForm token={sp.reinit} /> : <AccountWithDb />}
      </>
    );
  }
  const session = await readSession();
  const ids = profileIds(session);
  const empty = session.steam.length === 0 && session.manual.length === 0;

  return (
    <>
      {notice && (
        <p role="status" className={`rounded-md border px-3 py-2 text-sm ${notice.ok ? "border-success/50 text-success" : "border-brand/40 text-brand-text"}`}>
          {notice.text}
        </p>
      )}

      {!secret() ? (
        <p className="text-muted-foreground">{t("soon")}</p>
      ) : empty ? (
        <section className="max-w-xl space-y-4">
          <p className="text-muted-foreground">{t("steamIntro")}</p>
          <SteamButton label={t("steamSignIn")} />
          <p className="pt-2 text-sm text-muted-foreground">{t("xboxHint")}</p>
          <ManualForm />
        </section>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t("myGameAccounts")}</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {session.steam.map((a) => (
                <div key={a.steamId} data-removable className="flex items-center gap-3 py-2.5">
                  {a.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.avatar} alt="" width={32} height={32} className="size-8 rounded" />
                  ) : (
                    <span className="grid size-8 place-items-center rounded-lg bg-brand/15 text-sm font-semibold text-brand-text">{a.name.slice(0, 1).toUpperCase()}</span>
                  )}
                  <div className="min-w-0 flex-1">
                    {a.profileId ? (
                      <Link href={`/aoe4/joueurs/${a.profileId}`} className="font-medium hover:text-brand-text">
                        {a.name}
                      </Link>
                    ) : (
                      <span className="font-medium">{a.name}</span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-success">
                      <BadgeCheck className="size-3.5" /> {t("verifiedSteam")}
                      {!a.profileId && <span className="text-muted-foreground">{t("noAoe4")}</span>}
                    </span>
                  </div>
                  <form action={removeLinkedAccount}>
                    <input type="hidden" name="steamId" value={a.steamId} />
                    <RemoveButton label={t("remove", { name: a.name })} done={t("removed", { name: a.name })} />
                  </form>
                </div>
              ))}
              {session.manual.map((m) => (
                <div key={m.profileId} data-removable className="flex items-center gap-3 py-2.5">
                  <span className="grid size-8 place-items-center rounded-lg bg-brand/15 text-sm font-semibold text-brand-text">{m.name.slice(0, 1).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/aoe4/joueurs/${m.profileId}`} className="font-medium hover:text-brand-text">
                      {m.name}
                    </Link>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CircleHelp className="size-3.5" /> {t("unverified")}
                    </span>
                  </div>
                  <form action={removeLinkedAccount}>
                    <input type="hidden" name="profileId" value={m.profileId} />
                    <RemoveButton label={t("remove", { name: m.name })} done={t("removed", { name: m.name })} />
                  </form>
                </div>
              ))}
            </CardContent>
          </Card>

          {ids.length > 0 && (
            <Link href={`/aoe4/comptes?ids=${ids.join(",")}`} className="inline-flex items-center gap-1 text-brand-text hover:underline">
              {t("cumulatedStats")} <ArrowRight className="size-4" />
            </Link>
          )}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("addAccount")}</h2>
            <p className="max-w-xl text-sm text-muted-foreground">{t("otherSteamHint")}</p>
            <SteamButton label={t("linkOtherSteam")} />
            <ManualForm />
          </section>

          <form action={signOut}>
            <button className="inline-flex min-h-10 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <LogOut className="size-4" /> {t("signOutForget")}
            </button>
          </form>
        </>
      )}
    </>
  );
}

export default async function AccountPage({ searchParams }: PageProps<"/[locale]/compte">) {
  const t = await getTranslations("Account");
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Account searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
