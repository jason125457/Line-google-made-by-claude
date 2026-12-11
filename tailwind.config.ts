import type { Config } from 'tailwindcss';
import { palette as p, fonts as f } from './src/theme/tokens';

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  // Hover styles only on devices that really hover, so a tap on a phone does not leave them stuck.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      // Strong ease-out by default; transition-colors also carries scale so press feedback eases back.
      transitionTimingFunction: { DEFAULT: 'cubic-bezier(0.23, 1, 0.32, 1)', out: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      transitionProperty: { colors: 'color, background-color, border-color, text-decoration-color, fill, stroke, box-shadow, transform, scale' },
      // Plus Jakarta Sans for Latin and digits; Chinese uses each platform's own UI font.
      fontFamily: {
        sans: [...f.sans],
      },
      // Semantic tokens from src/theme/tokens.ts — use these instead of raw hex values.
      colors: {
        canvas: p.canvas,
        surface: { DEFAULT: p.surface, hover: p.surfaceHover },
        line: { DEFAULT: p.line, strong: p.lineStrong },
        margin: p.margin,
        good: { DEFAULT: p.good, tint: p.goodTint },
        warn: { DEFAULT: p.warn, tint: p.warnTint },
        bad: { DEFAULT: p.bad, tint: p.badTint },
        ink: { DEFAULT: p.ink, muted: p.inkMuted, subtle: p.inkSubtle },
        primary: { DEFAULT: p.primary, strong: p.primaryStrong, deep: p.primaryDeep, soft: p.primarySoft },
        gold: { DEFAULT: p.gold, strong: p.goldStrong, deep: p.goldDeep },
        night: { DEFAULT: p.night, raised: p.nightRaised, card: p.nightCard, line: p.nightLine },
      },
    },
  },
  plugins: [],
} satisfies Config;
