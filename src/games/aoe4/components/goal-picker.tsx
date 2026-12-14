"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

type Choice = { key: string; title: string; group: string };

/**
 * Weekly goals picked from a drop-down list, one line per goal, with "+" at the end of the
 * last line to add one (Martin, 14/12: no grid of check boxes). Each line posts a "pick" field.
 */
export function GoalPicker({
  choices,
  groups,
  initial,
  max,
  placeholder,
  addLabel,
  removeLabel,
}: {
  choices: Choice[];
  groups: { key: string; label: string }[];
  initial: string[];
  max: number;
  placeholder: string;
  addLabel: string;
  removeLabel: string;
}) {
  const [rows, setRows] = useState<string[]>(initial.length ? initial.slice(0, max) : [""]);
  const set = (i: number, v: string) => setRows((r) => r.map((x, j) => (j === i ? v : x)));
  return (
    <ul className="max-w-2xl space-y-2">
      {rows.map((value, i) => {
        const last = i === rows.length - 1;
        return (
          <li key={i} className="flex items-center gap-2">
            <select
              name="pick"
              value={value}
              onChange={(e) => set(i, e.target.value)}
              aria-label={`${placeholder} ${i + 1}`}
              className="h-10 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm"
            >
              <option value="">{placeholder}</option>
              {groups.map((g) => {
                const items = choices.filter((c) => c.group === g.key);
                return items.length === 0 ? null : (
                  <optgroup key={g.key} label={g.label}>
                    {items.map((c) => (
                      <option key={c.key} value={c.key} disabled={c.key !== value && rows.includes(c.key)}>
                        {c.title}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
            {rows.length > 1 && (
              <button
                type="button"
                onClick={() => setRows((r) => r.filter((_, j) => j !== i))}
                aria-label={removeLabel}
                title={removeLabel}
                className="grid size-10 shrink-0 place-items-center rounded-lg border hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            )}
            {!(last && rows.length < max) && max > 1 && <span aria-hidden className="size-10 shrink-0" />}
            {last && rows.length < max && (
              <button
                type="button"
                onClick={() => setRows((r) => [...r, ""])}
                disabled={!value}
                aria-label={addLabel}
                title={addLabel}
                className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand text-on-brand btn-press disabled:opacity-40"
              >
                <Plus className="size-4" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
