import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SearchForm({ defaultValue }: { defaultValue?: string }) {
  return (
    <form action="/aoe4/recherche" className="flex gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          name="q"
          defaultValue={defaultValue}
          placeholder="Pseudo ou identifiant aoe4world"
          className="h-10 pl-9"
          required
          minLength={3}
        />
      </div>
      <Button type="submit" size="lg" className="h-10 rounded-lg bg-brand text-on-brand shadow-hard hover:bg-brand/90">
        Chercher
      </Button>
    </form>
  );
}
