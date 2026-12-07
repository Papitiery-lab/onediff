import { useTranslations } from "next-intl";
import { forgotPassword, passwordSignIn, passwordSignUp, resetPassword, changePassword, changeUsername } from "./auth-actions";
import { PASSWORD_MIN } from "@/core/account/password";

const input = "h-10 w-full rounded-xl border border-border bg-card px-3 text-base sm:text-sm";
const button = "inline-flex h-10 items-center rounded-lg border border-border bg-card px-4 text-sm font-medium hover:border-info hover:bg-muted";
const primary = "inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press";

function Field({ name, type = "text", label, autoComplete, minLength, maxLength, defaultValue, pattern }: {
  name: string; type?: string; label: string; autoComplete?: string; minLength?: number; maxLength?: number; defaultValue?: string; pattern?: string;
}) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <input name={name} type={type} required autoComplete={autoComplete} minLength={minLength} maxLength={maxLength} defaultValue={defaultValue} pattern={pattern} className={input} />
    </label>
  );
}

const USERNAME_PATTERN = "[A-Za-z0-9][A-Za-z0-9_.\\-]{2,19}";

/** Signed out: sign in with e-mail or pseudo + password, create an account, or reset a forgotten password. */
export function PasswordSignIn({ canMail }: { canMail: boolean }) {
  const t = useTranslations("Account.password");
  return (
    <div className="grid max-w-3xl gap-8 sm:grid-cols-2">
      <form action={passwordSignIn} className="space-y-3">
        <h2 className="text-lg font-semibold">{t("signInTitle")}</h2>
        <Field name="identifiant" label={t("login")} autoComplete="username" maxLength={200} />
        <Field name="mot-de-passe" type="password" label={t("password")} autoComplete="current-password" maxLength={200} />
        <button className={primary}>{t("signIn")}</button>
        {canMail && (
          <details className="text-sm">
            <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{t("forgot")}</summary>
            <div className="space-y-2 pt-2">
              <p className="text-muted-foreground">{t("forgotHint")}</p>
              <input name="email" type="email" autoComplete="email" aria-label={t("email")} placeholder={t("email")} className={input} form="forgot" />
              <button className={button} form="forgot">{t("sendReset")}</button>
            </div>
          </details>
        )}
      </form>
      {canMail && <form id="forgot" action={forgotPassword} />}
      {canMail && (
        <form action={passwordSignUp} className="space-y-3">
          <h2 className="text-lg font-semibold">{t("signUpTitle")}</h2>
          <Field name="email" type="email" label={t("email")} autoComplete="email" maxLength={254} />
          <Field name="pseudo" label={t("username")} autoComplete="nickname" minLength={3} maxLength={20} pattern={USERNAME_PATTERN} />
          <p className="-mt-1 text-xs text-muted-foreground">{t("usernameHint")}</p>
          <Field name="mot-de-passe" type="password" label={t("newPassword", { min: PASSWORD_MIN })} autoComplete="new-password" minLength={PASSWORD_MIN} maxLength={128} />
          <button className={button}>{t("signUp")}</button>
          <p className="text-xs text-muted-foreground">{t("signUpHint")}</p>
        </form>
      )}
    </div>
  );
}

/** The page the reset e-mail leads to (/compte?reinit=…). */
export function ResetForm({ token }: { token: string }) {
  const t = useTranslations("Account.password");
  return (
    <form action={resetPassword} className="max-w-sm space-y-3">
      <h2 className="text-lg font-semibold">{t("resetTitle")}</h2>
      <input type="hidden" name="jeton" value={token} />
      <Field name="mot-de-passe" type="password" label={t("newPassword", { min: PASSWORD_MIN })} autoComplete="new-password" minLength={PASSWORD_MIN} maxLength={128} />
      <Field name="confirmation" type="password" label={t("confirm")} autoComplete="new-password" minLength={PASSWORD_MIN} maxLength={128} />
      <button className={primary}>{t("resetSave")}</button>
    </form>
  );
}

/** Signed in: pick or change the pseudo, set or change the password. */
export function ProfileSecurity({ username, hasPassword, hasEmail }: { username: string | null; hasPassword: boolean; hasEmail: boolean }) {
  const t = useTranslations("Account.password");
  return (
    <>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">{t("usernameTitle")}</h2>
        <p className="text-sm text-muted-foreground">{username ? t("usernameChange") : t("usernameCreate")}</p>
        <form action={changeUsername} className="flex max-w-xl flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field name="pseudo" label={t("username")} defaultValue={username ?? ""} minLength={3} maxLength={20} pattern={USERNAME_PATTERN} autoComplete="nickname" />
          </div>
          <button className={button}>{username ? t("rename") : t("choose")}</button>
        </form>
        <p className="text-xs text-muted-foreground">{t("usernameHint")}</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">{t("passwordTitle")}</h2>
        {!hasEmail ? (
          <p className="text-sm text-muted-foreground">{t("needEmail")}</p>
        ) : (
          <form action={changePassword} className="max-w-sm space-y-3">
            <p className="text-sm text-muted-foreground">{hasPassword ? t("passwordSet") : t("passwordNone")}</p>
            {hasPassword && <Field name="actuel" type="password" label={t("current")} autoComplete="current-password" maxLength={200} />}
            <Field name="mot-de-passe" type="password" label={t("newPassword", { min: PASSWORD_MIN })} autoComplete="new-password" minLength={PASSWORD_MIN} maxLength={128} />
            <Field name="confirmation" type="password" label={t("confirm")} autoComplete="new-password" minLength={PASSWORD_MIN} maxLength={128} />
            <button className={button}>{hasPassword ? t("changePassword") : t("setPassword")}</button>
          </form>
        )}
      </section>
    </>
  );
}
