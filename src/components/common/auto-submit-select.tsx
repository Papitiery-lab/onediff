"use client";

import type { ComponentProps } from "react";

/** A `<select>` that sends its form as soon as it changes (the options of other fields depend on it). */
export function AutoSubmitSelect(props: ComponentProps<"select">) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
