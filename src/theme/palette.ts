/** Brand colors from the Travel Book app icon — pastel Wealthsimple-like shell. */
export const BRAND = {
  /** Deep plum — primary / buttons / active states */
  accent: "#482A68",
  /** Dusty lavender — soft fills / secondary accent */
  lavender: "#A797CE",
  /** Soft wash derived from lavender */
  accentSoft: "#EDE8F5",
  /** Airy canvas (slightly cooler / lighter) */
  canvas: "#F7F5FB",
  ink: "#1A1523",
  muted: "#7A7485",
  line: "#EAE6F0",
  card: "#FFFCFA",
} as const;

export type TripColorPreset = {
  id: string;
  label: string;
  hex: string;
};

/** Presets for per-trip color choice. First is the app default. */
export const TRIP_COLOR_PRESETS: TripColorPreset[] = [
  { id: "plum", label: "Plum", hex: "#482A68" },
  { id: "lavender", label: "Lavender", hex: "#7B5EA7" },
  { id: "ocean", label: "Ocean", hex: "#1F5F7A" },
  { id: "forest", label: "Forest", hex: "#2F5D50" },
  { id: "wine", label: "Wine", hex: "#7A2E4A" },
  { id: "clay", label: "Clay", hex: "#A66A52" },
  { id: "indigo", label: "Indigo", hex: "#3D4A8F" },
  { id: "slate", label: "Slate", hex: "#3D4F5F" },
];

export type ThemePalette = {
  accent: string;
  accentSoft: string;
  /** Space-separated RGB channels for NativeWind / Tailwind alpha */
  accentRgb: string;
  accentSoftRgb: string;
};

/** Pre-trip chrome (home / create / join) — ink on grey, not plum. */
export const NEUTRAL: ThemePalette = {
  accent: "#111111",
  accentSoft: "#F0F0F0",
  accentRgb: "17 17 17",
  accentSoftRgb: "240 240 240",
};

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function normalizeHex(input: string | null | undefined): string | null {
  if (!input) return null;
  const raw = input.trim();
  const hex = raw.startsWith("#") ? raw.slice(1) : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;
  return `#${hex.toUpperCase()}`;
}

export function hexToRgbChannels(hex: string): string {
  const normalized = normalizeHex(hex) ?? BRAND.accent;
  const value = normalized.slice(1);
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

/** Mix a hex color toward white (amount 0–1, higher = lighter). */
export function mixWithWhite(hex: string, amount: number): string {
  const normalized = normalizeHex(hex) ?? BRAND.accent;
  const value = normalized.slice(1);
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  const t = Math.max(0, Math.min(1, amount));
  const nr = clampByte(r + (255 - r) * t);
  const ng = clampByte(g + (255 - g) * t);
  const nb = clampByte(b + (255 - b) * t);
  return `#${nr.toString(16).padStart(2, "0")}${ng
    .toString(16)
    .padStart(2, "0")}${nb.toString(16).padStart(2, "0")}`.toUpperCase();
}

export function resolveAccentColor(
  tripAccent?: string | null
): string {
  return normalizeHex(tripAccent) ?? BRAND.accent;
}

export function derivePalette(tripAccent?: string | null): ThemePalette {
  const accent = resolveAccentColor(tripAccent);
  const accentSoft =
    accent.toUpperCase() === BRAND.accent
      ? BRAND.accentSoft
      : mixWithWhite(accent, 0.88);
  return {
    accent,
    accentSoft,
    accentRgb: hexToRgbChannels(accent),
    accentSoftRgb: hexToRgbChannels(accentSoft),
  };
}

export function themeVars(palette: ThemePalette) {
  return {
    "--color-accent": palette.accentRgb,
    "--color-accent-soft": palette.accentSoftRgb,
  };
}
