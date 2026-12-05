import { redirect } from "next/navigation";

// The civilizations are listed on the encyclopedia's home page.
export default function CivsIndex() {
  redirect("/aoe4/encyclopedie#civilisations");
}
