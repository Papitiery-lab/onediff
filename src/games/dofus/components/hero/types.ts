import type { ReactNode } from "react";
import type { Look } from "../../look";
import type { SlotId } from "../../model";

/** Three colours taken from an item's picture: main, dark, light. */
export type Tint = [main: string, dark: string, light: string];
export type HeroProps = {
  sex: "m" | "f";
  look: Look;
  /** Worn pieces we draw ourselves, in the item's colours: they follow the pose, which a flat picture cannot. */
  tint: { cloak?: Tint; boots?: Tint; belt?: Tint };
  /** The picture of a worn item, laid at its place. */
  worn: (slot: SlotId) => ReactNode;
};
