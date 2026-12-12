import { Suspense } from "react";
import { goMine } from "@/games/lol/players/go-mine";

async function Go(): Promise<null> {
  return goMine("");
}

export default function Page() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse border border-border bg-muted" />}>
      <Go />
    </Suspense>
  );
}
