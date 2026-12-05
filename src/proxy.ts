import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Every page, but not the sign-in callbacks, Next internals or files with an extension.
  matcher: ["/((?!api|connexion|_next|_vercel|.*\\..*).*)"],
};
