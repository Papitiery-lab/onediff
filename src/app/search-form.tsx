export function SearchForm({ defaultValue }: { defaultValue?: string }) {
  return (
    <form action="/aoe4/recherche" className="flex gap-2">
      <input
        name="q"
        defaultValue={defaultValue}
        placeholder="Pseudo ou identifiant aoe4world"
        className="flex-1 rounded border border-zinc-700 bg-zinc-900 px-3 py-2"
        required
        minLength={3}
      />
      <button className="rounded bg-amber-500 px-4 py-2 font-medium text-zinc-950">Chercher</button>
    </form>
  );
}
