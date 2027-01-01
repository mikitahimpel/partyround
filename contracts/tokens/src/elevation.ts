import type { ThemeName } from "./color/themes.ts";

export type ElevationLevel = "xs" | "sm" | "md" | "lg" | "xl";

type ThemeElevation = {
  readonly shadows: Readonly<Record<ElevationLevel, string>>;
  readonly edgeHighlight: string;
  /** A bar docked to the screen's foot casts its shadow upwards, over the content it rests on. */
  readonly dockShadow: string;
};

// Dark surfaces separate by lightness plus a lit top edge; shadows only add depth below.
const dark: ThemeElevation = {
  shadows: {
    xs: "0 1px 1px oklch(0 0 0 / 0.24)",
    sm: "0 1px 2px oklch(0 0 0 / 0.32), 0 1px 1px oklch(0 0 0 / 0.2)",
    md: "0 4px 12px oklch(0 0 0 / 0.36), 0 1px 3px oklch(0 0 0 / 0.28)",
    lg: "0 12px 32px oklch(0 0 0 / 0.44), 0 2px 6px oklch(0 0 0 / 0.3)",
    xl: "0 24px 64px oklch(0 0 0 / 0.52), 0 4px 12px oklch(0 0 0 / 0.32)",
  },
  edgeHighlight: "inset 0 1px 0 oklch(1 0 0 / 0.06)",
  dockShadow: "0 -10px 30px -10px oklch(0 0 0 / 0.5), 0 -1px 3px oklch(0 0 0 / 0.3)",
};

const light: ThemeElevation = {
  shadows: {
    xs: "0 1px 1px oklch(0.2 0.01 75 / 0.05)",
    sm: "0 1px 2px oklch(0.2 0.01 75 / 0.07), 0 1px 1px oklch(0.2 0.01 75 / 0.04)",
    md: "0 4px 12px oklch(0.2 0.01 75 / 0.08), 0 1px 3px oklch(0.2 0.01 75 / 0.06)",
    lg: "0 12px 32px oklch(0.2 0.01 75 / 0.12), 0 2px 6px oklch(0.2 0.01 75 / 0.06)",
    xl: "0 24px 64px oklch(0.2 0.01 75 / 0.18), 0 4px 12px oklch(0.2 0.01 75 / 0.08)",
  },
  edgeHighlight: "inset 0 1px 0 oklch(1 0 0 / 0.7)",
  dockShadow: "0 -10px 30px -12px oklch(0.2 0.01 75 / 0.22), 0 -1px 3px oklch(0.2 0.01 75 / 0.06)",
};

export const elevation: Readonly<Record<ThemeName, ThemeElevation>> = { dark, light };
