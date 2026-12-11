# DESIGN.md — 記帳本「手帳」設計系統

> Design system for AI coding agents and frontend work. Replaces the earlier Revolut/Stripe-inspired
> fintech look (2026-12 redesign). The previous look is kept only in git history; do not mix the two.
> Chosen from three prototypes (手帳 / 簡潔數字 / 深色) on branch `prototype/overview-styles`.

---

## 1. Idea

**A ledger page you write in, not a banking app.** Plain paper, blue-black ink, colored-pencil
categories, bold system-font headings. Each screen should read like a page of a
personal 手帳: a date at the top, one clear sentence about how the month is going, then the details.

Principles:
- **One verdict before any number.** Every screen that shows money first answers "am I OK?" in
  plain words (進度正常 / 花得比計畫快 / 已經超出預算), with a status color *and* an icon.
- **Say each fact once.** A number appears in one place per screen. Charts never repeat the hero.
- **Paper, not cards.** Content sits on pages separated by hairline rules and dotted leaders, not
  in a grid of identical rounded cards. Use a page/card surface only when it groups a real unit.
- **Spend boldness in one place**: the big spent number and its ruler. Everything else is quiet.

---

## 2. Tokens

**Source of truth: [`src/theme/tokens.ts`](src/theme/tokens.ts)**, consumed by `tailwind.config.ts`
(utility classes) and by Recharts (raw hex). Components never hard-code hex values **or raw Tailwind
palette colors** (`slate-*`, `teal-*`, `violet-*`…): add a token instead.

### 2.1 Color

| Role | Class | Value | Notes |
|---|---|---|---|
| Desk (page background) | `bg-canvas` | `#ECE8DF` | behind the pages |
| Page / card surface | `bg-surface`, `hover:bg-surface-hover` | `#FBFAF6` / `#F3F0E8` | |
| Hairline rule | `border-line` | `#E4DFD4` | between ledger rows |
| Card edge / control border | `border-line-strong` | `#D9D3C7` | |
| Ink (text, big numbers) | `text-ink` | `#1F2A44` | 13.7:1 on surface |
| Secondary text | `text-ink-muted` | `#5B6475` | 5.7:1 on surface, 4.9:1 on canvas |
| Least important text | `text-ink-subtle` | `#6B7280` | 4.6:1 **on surface only** — never on canvas |
| Pen (links, focus, active nav) | `primary`, `primary-strong/deep/soft` | `#2B4C7E` / `#1F2A44` / `#141C30` / `#9FB3D6` | |
| Status: on track | `text-good`, `bg-good-tint` | `#2E6B4F` / `#E4EFE8` | |
| Status: faster than plan | `text-warn`, `bg-warn-tint` | `#8F530A` / `#F6EAD8` | |
| Status: over budget | `text-bad`, `bg-bad-tint` | `#B3261E` / `#F8E3E0` | |
| Ink-blue surface (review hero) | `bg-night`, `night-raised/card/line` | `#1F2A44` / `#27344F` / `#222E4A` / `#34425F` | |

- **Good / bad are one pair everywhere.** "Spent less" is always `good`, "spent more / faster" is
  `warn`, "over budget" is `bad`. Never teal for one and emerald for another.
- Status colors are reserved for status. They never color a category or a chart series.
- Legacy tokens `gold*`, `warning`, `danger`, `compare` still exist so old components compile; they
  map onto ochre/`warn`, `bad` and a light pencil gray. Do not use them in new code; they go away as
  each component is redesigned.

### 2.1a Dark theme「暖炭」

Moon/sun button in the top bar. Default follows the system (`prefers-color-scheme`); once pressed,
the choice is saved per device (`finance_dashboard_theme` in localStorage).

- Palette: `darkPalette` in `tokens.ts`. Charcoal with a faint warm stone tint (canvas `#121110`,
  surface `#1C1A18`, ink `#EEECE8`), the calendar's teal `#7DD3C0` as the pen. Status colors are
  lifted for a dark page (good `#6CC495`, warn `#E3A857`, bad `#F08A80`).
- How it works: Tailwind colors are `rgb(var(--c-…) / <alpha-value>)`; `applyTheme()` writes the CSS
  variables **and** mutates `palette` / `categoryColors` / `heatScale` for Recharts and inline styles.
  `<main key={theme}>` remounts charts on switch. So new colors only ever go in `tokens.ts`.
- Category colors switch to `categoryColorsOnDark`; the heat scale keeps teal but runs dark → light
  (brighter = more spent).
- `index.html` paints the dark canvas before JS loads (no light flash); keep that hex in step with
  `darkPalette.canvas`.
- Overlays use `bg-black/50`, not `bg-ink/…` (ink is light in dark mode). Never `bg-white`.
- Rejected candidates (2026-12): 墨藍夜, 暖夜手帳 (brown + gold), 炭黑, 純黑, 石墨.

### 2.2 Category colors (colored pencils)

`categoryColor()` for fills and dots, `categoryTextColor()` for small text, `categoryTint()` for chip
backgrounds. Fixed order, bottom → top in stacks: **生活 → 家用 → 社交 → 娛樂 → 雜支**.

| | Fill | Text (≥5.6:1) | On ink-blue (`categoryColorsOnDark`) |
|---|---|---|---|
| 生活 | `#3B7F3A` leaf green | `#2F6A2E` | `#2BA888` |
| 家用 | `#2E5C9A` ink blue | `#2A5490` | `#5A88F0` |
| 社交 | `#B5486B` rose | `#9C3A5B` | `#E0648F` |
| 娛樂 | `#B7791F` ochre | `#8A5A12` | `#C98A1E` |
| 雜支 | `#6A4C93` violet | `#5E4285` | `#9171F0` |

Validated with the dataviz palette checker (light on `#FBFAF6`, dark on `#1F2A44`): lightness band,
chroma floor, adjacent CVD separation, normal-vision floor, 3:1 contrast. The weakest pair is
家用↔社交 under protanopia (ΔE 8.5), so **a category mark is always next to its name** — never color alone.

### 2.3 Sequential (calendar heat)

`heatScale`: one teal hue, `#F3F0E8` (nothing spent) → `#A7EFE1` → `#6FE0CB` → `#2DD4BF` →
`#0F766E` → `#134E4A`. Kept from before the refresh by choice (an ink-blue scale was tried and
rejected, 2026-12); steps 1–2 darkened so they separate from the empty cell. Each step has its own text color.
Future days are not filled at all (blank paper), so they never look like "spent nothing".

### 2.4 Typography

| Role | Family | Class | Size / weight |
|---|---|---|---|
| Headings, verdicts, labels next to big numbers | system Traditional Chinese UI font, bold | `font-bold` | 20–34px |
| Money and other numbers | Plus Jakarta Sans 600, tabular figures | `font-semibold tabular-nums` | hero 64–72px, row 18–24px |
| Body, captions, controls | Plus Jakarta Sans (Latin) + system Chinese font | `font-sans` | 13–16px |

- **Minimum text size is 12px** (`text-xs`). 11px is allowed only for chart axis ticks. No 9–10px text.
- Body text 15–16px on phones; inputs are 16px on phones so iOS does not zoom.
- Numbers use `tracking-tight`.
- Only Plus Jakarta Sans 400–700 is loaded. No CJK web fonts (2026-12: a serif 明體 + Newsreader
  was tried and rejected as ugly). Do not use `font-extrabold` / `font-black`: big numbers look
  too heavy.
- No all-caps eyebrow labels, no greeting line ("晚安，理財達人"), no "PRO" badge.

### 2.5 Surfaces, rules and radius

- **Page**: plain `bg-surface`, same padding on both sides (`paper-page p-5 sm:p-8`). No dot grid and no red margin line: both tried and rejected as ugly on phones, 2026-12;
  radius 8px (`rounded-lg`). On desktop the overview is a **two-page spread** (left page = this
  month, right page = details) with a soft gutter shadow.
- **Ledger rows**: label · dotted leader · number, separated by `border-line` hairlines.
- **Controls**: 44px minimum touch target on phones (`min-h-11`), radius 22px pills or 50% circles.
- **Card**: only for a self-contained unit (a modal, a toast). No stacks of identical cards.

### 2.6 Money and privacy

- Every amount: `tabular-nums tracking-tight`.
- **Privacy mode blurs the `.amount` class**, wrapped tightly around the amount only (never the
  label, never counts like 「5 筆」 or 「3 天」). Percentages of budget are not blurred.
  (Migration: components still using `tabular-nums` as the blur hook move to `.amount` as they are redesigned.)
- Chart axes and value labels hide in privacy mode (see `src/index.css`).

---

## 3. Components and patterns

### 3.1 First screen (overview hero)
Order, top to bottom: month header (‹ 12 月 ›, date and "第 N 天") → **「這個月已經花了」 + big number**
→ **verdict line** (status icon + 進度正常 / 花得比計畫快 / 已經超出預算, then one sentence with the
month-end estimate) → **budget ruler** → ledger rows: 預算還剩 · 每天可花 (還有 N 天) · 月底推估.
Nothing else: no last-month comparison, no recent records, no banners above it (demo / sync notices
go below the hero or into the header).

### 3.2 Budget ruler
A ruler with one tick per day (longer every 5 days). Ink fill = share of the budget used, colored
by status. A labelled 「今天」 mark shows where an even pace would be. Category bars use the same
idea: thin bar in the category color + a small ink tick for today.

### 3.3 Categories
One list, sorted by amount spent: dot + name · dotted leader · 「spent / budget」, a thin progress
bar with the today tick, then 「占本月 X%」 and 「用了 X%」 or **「超支 X%」** (text, not color alone).
This replaces the donut chart (removed).

### 3.4 Charts
- **Cumulative spend**: this month = solid 2.5px ink line ending in a dot labelled 「本月」;
  month-end projection = dashed `palette.projection`; budget pace = dotted `palette.pace`;
  last month = thin light `palette.compare` line labelled 「上月」. Names are written at the line
  ends (no legend box). Y domain stops near max(budget, projection). Tick labels are real values
  (2.5k, not "3k").
- **Monthly stacks**: fixed category order, 2px surface gap between segments, every month labelled,
  the in-progress month marked 「進行中」 at ≥12px.
- One y-axis only. Tooltips: `bg-surface`, `border-line-strong`, ink text, 8px radius.
- Every chart has `role="img"` and a text summary.

### 3.5 Navigation
- Phones/tablets: bottom bar (`BottomNav`), labels ≥12px. Desktop: a light paper sidebar
  (no dark sidebar, no gold gradient pill). Pages come from `constants/navigation.ts`.
- **One month switcher everywhere**: ‹ month › buttons, ≥44px, plus ← / → keys on desktop.

---

## 4. Interaction
- Press: every `<button>` scales to 0.97 while pressed (global rule in `index.css`, `scale`
  property so it composes with translate utilities). Wide rows opt out with their own
  `active:scale-[0.99]`; any `active:scale-*` class turns the global rule off for that button.
- Hover only on devices that hover (`future.hoverOnlyWhenSupported` in `tailwind.config.ts`).
- Easing: one strong ease-out, `cubic-bezier(0.23, 1, 0.32, 1)`, is Tailwind's default;
  `transition-colors` also carries `transform`/`scale` so presses ease back.
- Focus: 2px `primary` outline on `:focus-visible`.
- Motion is quiet and opacity-only where numbers are involved (numbers never slide or count up):
  page switch and the hero number on a month change fade in over 180ms; privacy blur 150ms;
  bars grow 300ms; toasts drop 8px in over 220ms. `prefers-reduced-motion` turns all of it off.
  No bounce.
