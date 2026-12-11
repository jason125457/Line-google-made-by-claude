/**
 * Design tokens — single source of truth for colors.
 *
 * Theme「手帳」(2026-12): a plain ledger page, written in blue-black ink.
 * Consumed by tailwind.config.ts (utility classes like `bg-canvas`, `border-line`,
 * `text-ink-muted`, `text-good`) and directly by Recharts, which needs raw hex values.
 * Components should never hard-code hex colors (or raw Tailwind palette colors); add a token here.
 *
 * Contrast notes (WCAG, on `surface` #FBFAF6): ink 13.7 · inkMuted 5.7 · inkSubtle 4.6 ·
 * good 6.0 · warn 5.9 · bad 6.3 — every text token clears 4.5:1, on `canvas` too except inkSubtle.
 */

export const palette = {
  // Paper
  canvas: '#ECE8DF',      // the desk behind the pages
  surface: '#FBFAF6',     // a page / card
  surfaceHover: '#F3F0E8',
  line: '#E4DFD4',        // hairline rules between ledger rows
  lineStrong: '#D9D3C7',  // card edges, control borders
  margin: '#E3B5B5',      // the notebook's red margin line (decoration only, never text)

  // Ink
  ink: '#1F2A44',         // blue-black ink: primary text, big numbers
  inkMuted: '#5B6475',    // secondary text, captions, axis labels
  inkSubtle: '#6B7280',   // least important text; ≥4.5:1 on surface only — never on canvas

  // Brand = the pen
  primary: '#2B4C7E',     // links, focus ring, active nav
  primaryStrong: '#1F2A44',
  primaryDeep: '#141C30', // selected bars
  primarySoft: '#9FB3D6', // in-progress month bars, light fills

  // Status — reserved; always paired with an icon or words
  good: '#2E6B4F',        // on track / spent less
  warn: '#8F530A',        // spending faster than planned
  bad: '#B3261E',         // over budget
  goodTint: '#E4EFE8',
  warnTint: '#F6EAD8',
  badTint: '#F8E3E0',

  // Legacy names kept so older components compile; map onto the theme above.
  gold: '#8F530A',        // was the gold accent; now the pencil-ochre highlight (= warn hue)
  goldStrong: '#7A4608',
  goldDeep: '#653A06',
  warning: '#8F530A',     // averages / large amounts
  danger: '#B3261E',      // over budget
  compare: '#B9B2A3',     // comparison series, e.g. last month (light pencil line)

  // Ink-blue surfaces (the review hero card; was the dark sidebar)
  night: '#1F2A44',
  nightRaised: '#27344F',
  nightCard: '#222E4A',
  nightLine: '#34425F',

  // Chart chrome
  grid: '#E4DFD4',
  axis: '#D9D3C7',
  hover: '#F3F0E8',
  pace: '#8A8F99',        // even-spend budget line (dotted)
  projection: '#8F530A',  // month-end projection (dashed)
} as const;

/**
 * Category colors (chart fills and legend dots), like colored pencils on paper. Validated with the
 * dataviz palette checker in the fixed stack order below (生活 → 雜支) on surface #FBFAF6:
 * lightness band, chroma floor, adjacent CVD separation (worst 家用↔社交 ΔE 8.5 protan, so
 * category marks always carry a text label), normal-vision floor, 3:1 contrast.
 */
export const categoryColors: Record<string, string> = {
  '生活': '#3B7F3A', // leaf green
  '家用': '#2E5C9A', // ink blue
  '社交': '#B5486B', // rose
  '娛樂': '#B7791F', // ochre
  '雜支': '#6A4C93', // violet
};

export const categoryFallback = palette.inkSubtle;

export const categoryColor = (category: string): string =>
  categoryColors[category] ?? categoryFallback;

/** Darker category hues for small text on surface or on the tint below (all ≥5.6:1 on surface). */
export const categoryTextColors: Record<string, string> = {
  '生活': '#2F6A2E',
  '家用': '#2A5490',
  '社交': '#9C3A5B',
  '娛樂': '#8A5A12',
  '雜支': '#5E4285',
};

export const categoryTextColor = (category: string): string =>
  categoryTextColors[category] ?? palette.inkMuted;

/** Category color at 10% opacity — icon chips and tag backgrounds. */
export const categoryTint = (category: string): string => `${categoryColor(category)}1A`;

/**
 * Calendar heat scale (sequential, one ink-blue hue, light → dark). Index = heat level 1–5;
 * index 0 = nothing spent. Validated as ordinal on surface (monotone L, step gaps, light end ≥2:1);
 * text colors keep ≥4.5:1 on each step (white only on the three darkest).
 */
export const heatScale: { bg: string; fg: string }[] = [
  { bg: '#F3F0E8', fg: '#5B6475' }, // 0: nothing spent
  // Teal, as before the 2026-12 refresh (user kept it); steps 1–2 darkened so they clear the empty cell.
  { bg: '#A7EFE1', fg: '#134E4A' },
  { bg: '#6FE0CB', fg: '#134E4A' },
  { bg: '#2DD4BF', fg: '#0F172A' },
  { bg: '#0F766E', fg: '#FFFFFF' },
  { bg: '#134E4A', fg: '#FFFFFF' },
];

/** Lighter category hues for ink-blue surfaces (palette.night). Validated in dark mode on #1F2A44. */
export const categoryColorsOnDark: Record<string, string> = {
  '生活': '#2BA888',
  '家用': '#5A88F0',
  '社交': '#E0648F',
  '娛樂': '#C98A1E',
  '雜支': '#9171F0',
};

/** Typefaces: Plus Jakarta Sans for Latin and digits, the system font for Chinese (no CJK web font). */
export const fonts = {
  sans: [
    '"Plus Jakarta Sans"',   // Latin + digits; CJK falls through to the system font
    '"PingFang TC"',          // iOS / macOS
    '"Noto Sans TC"',         // installed locally (desktop)
    '"Noto Sans CJK TC"',     // Android / Linux
    '"Microsoft JhengHei UI"', // Windows
    '"Microsoft JhengHei"',
    'system-ui',
    '-apple-system',
    'sans-serif',
  ],
};
