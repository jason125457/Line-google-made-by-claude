import type { Config } from 'tailwindcss';
import { fonts as f, cssVar } from './src/theme/tokens';

// Colors come from CSS variables set by applyTheme() (light or dark), keeping /opacity modifiers working.
const c = (key: string) => `rgb(var(${cssVar(key)}) / <alpha-value>)`;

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
        canvas: c('canvas'),
        surface: { DEFAULT: c('surface'), hover: c('surfaceHover') },
        line: { DEFAULT: c('line'), strong: c('lineStrong') },
        good: { DEFAULT: c('good'), tint: c('goodTint') },
        warn: { DEFAULT: c('warn'), tint: c('warnTint') },
        bad: { DEFAULT: c('bad'), tint: c('badTint') },
        ink: { DEFAULT: c('ink'), muted: c('inkMuted'), subtle: c('inkSubtle') },
        primary: { DEFAULT: c('primary'), strong: c('primaryStrong'), deep: c('primaryDeep'), soft: c('primarySoft') },
        gold: { DEFAULT: c('gold'), strong: c('goldStrong'), deep: c('goldDeep') },
        night: { DEFAULT: c('night'), raised: c('nightRaised'), card: c('nightCard'), line: c('nightLine') },
      },
    },
  },
  plugins: [],
} satisfies Config;
