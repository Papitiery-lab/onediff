import { localRedirect } from "@/i18n/local-redirect";

// The civilizations are listed on the encyclopedia's home page.
export default async function CivsIndex() {
  await localRedirect("/aoe4/encyclopedie#civilisations");
}
