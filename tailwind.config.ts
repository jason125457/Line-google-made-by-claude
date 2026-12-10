import type { Config } from 'tailwindcss';
import { palette as p, fonts as f } from './src/theme/tokens';

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // 手帳 theme: Chinese headings in a serif (Noto Serif TC, loaded non-blocking, weight 700 only),
      // numbers in Newsreader, body text in each platform's own Traditional Chinese UI font.
      fontFamily: {
        sans: [...f.sans],
        serif: [...f.serif],
        number: [...f.number],
      },
      // Semantic tokens from src/theme/tokens.ts — use these instead of raw hex values.
      colors: {
        canvas: p.canvas,
        surface: { DEFAULT: p.surface, hover: p.surfaceHover },
        line: { DEFAULT: p.line, strong: p.lineStrong },
        dot: p.dot,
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
