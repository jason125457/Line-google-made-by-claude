import React, { useMemo } from 'react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  TooltipProps,
  ReferenceLine,
  ReferenceDot,
} from 'recharts';
import { Transaction, MonthlySummary, CategoryBudgets } from '../types/finance';
import {
  buildCumulativeSeries,
  CumulativePoint,
  getCurrentMonthString,
  totalMonthlyBudget,
} from '../utils/financeCalculations';
import { palette } from '../theme/tokens';

interface MonthCumulativeChartProps {
  transactions: Transaction[];
  monthlySummaries: MonthlySummary[];
  selectedMonth: string;
  budgets: CategoryBudgets;
}

const SERIES = {
  cumulative: { label: '本月累計', end: '本月', color: palette.ink },
  lastMonth: { label: '上月同期', end: '上月', color: palette.compare },
  pace: { label: '預算進度', end: '預算', color: palette.pace },
  projection: { label: '月底推估', end: '推估', color: palette.projection },
} as const;

// Text inks for the end labels (text never wears the light series colors).
const END_LABEL_INK = { cumulative: palette.ink, lastMonth: palette.inkMuted, pace: palette.inkMuted, projection: palette.warn };

/** Plot height in px (h-56 minus axis); used to keep end labels at least LABEL_GAP px apart. */
const PLOT_PX = 190;
const LABEL_GAP = 15;

const fmt = (n: number) => `NT$ ${Math.round(n).toLocaleString()}`;
const fmtAxis = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n));

/** Round a max up to a step of 1, 2, 2.5 or 5 × 10^n so ticks read as real values (2.5k, not 3k). */
function niceStep(max: number, count = 4): number {
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  return ([1, 2, 2.5, 5, 10].find(m => m * mag >= raw) ?? 10) * mag;
}

/** Spread label y-values (data units) so no two are closer than `gap`, keeping their order. */
function spreadLabels<T extends { y: number }>(items: T[], gap: number): T[] {
  const sorted = [...items].sort((a, b) => a.y - b.y).map(i => ({ ...i }));
  for (let i = 1; i < sorted.length; i++) sorted[i].y = Math.max(sorted[i].y, sorted[i - 1].y + gap);
  return sorted;
}

const ChartTooltip: React.FC<TooltipProps<number, string> & { month: string }> = ({ active, payload, month }) => {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload as CumulativePoint;
  const rows: Array<[string, string, number | null]> = [
    [SERIES.cumulative.label, SERIES.cumulative.color, p.cumulative],
    [SERIES.lastMonth.label, SERIES.lastMonth.color, p.lastMonth],
    [SERIES.pace.label, SERIES.pace.color, p.pace],
    [SERIES.projection.label, SERIES.projection.color, p.cumulative === null ? p.projection : null],
  ];
  return (
    <div className="bg-surface border border-line-strong rounded-lg shadow-md px-3 py-2.5 text-xs space-y-1.5 min-w-[160px]">
      <p className="font-bold text-ink">
        {parseInt(month.slice(5), 10)}/{p.day}
        {p.daily !== null && <span className="ml-2 font-semibold text-ink-muted">當日 <span className="tabular-nums">{fmt(p.daily)}</span></span>}
      </p>
      {rows.map(([label, color, value]) =>
        value === null ? null : (
          <div key={label} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-ink-muted font-medium">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
              {label}
            </span>
            <span className="font-bold text-ink tabular-nums">{fmt(value)}</span>
          </div>
        )
      )}
    </div>
  );
};

/**
 * Running total for the selected month vs. the same day last month and an even budget pace.
 * One y-axis (NT$); the in-progress month stops at today rather than dropping to zero.
 */
export const MonthCumulativeChart: React.FC<MonthCumulativeChartProps> = ({
  transactions,
  monthlySummaries,
  selectedMonth,
  budgets,
}) => {
  const budget = useMemo(
    () => totalMonthlyBudget(budgets, monthlySummaries, selectedMonth),
    [budgets, monthlySummaries, selectedMonth]
  );
  const series = useMemo(
    () => buildCumulativeSeries(transactions, selectedMonth, budget.amount),
    [transactions, selectedMonth, budget.amount]
  );

  if (!selectedMonth || series.length === 0) return null;

  const isCurrent = selectedMonth === getCurrentMonthString();
  const latest = [...series].reverse().find(p => p.cumulative !== null);
  const monthLabel = `${parseInt(selectedMonth.slice(5), 10)} 月`;
  const hasData = !!latest && latest.cumulative! > 0;

  const last = series[series.length - 1];
  const projectionEnd = last.projection;
  const lastDayLabel = latest ? `${parseInt(selectedMonth.slice(5), 10)}/${latest.day}` : '';
  const vsLastMonth = latest && latest.lastMonth ? latest.cumulative! - latest.lastMonth : null;
  const ticks = [1, 5, 10, 15, 20, 25, series.length];

  // One y-axis that stops near max(budget, projection, last month), with real-value ticks.
  const top = Math.max(budget.amount, projectionEnd ?? 0, last.lastMonth, latest?.cumulative ?? 0);
  const step = niceStep(top);
  const yMax = Math.ceil(top / step) * step;
  const yTicks = Array.from({ length: Math.round(yMax / step) + 1 }, (_, i) => i * step);

  // Series names at the line ends instead of a legend box.
  const endLabels = spreadLabels(
    [
      { key: 'lastMonth', y: last.lastMonth },
      { key: 'pace', y: last.pace },
      ...(projectionEnd !== null ? [{ key: 'projection', y: projectionEnd }] : []),
      ...(latest && latest.day === series.length ? [{ key: 'cumulative', y: latest.cumulative! }] : []),
    ] as { key: keyof typeof SERIES; y: number }[],
    (yMax / PLOT_PX) * LABEL_GAP
  );

  const summary = latest
    ? `${monthLabel}截至 ${lastDayLabel} 累計 ${fmt(latest.cumulative!)}，上月同期 ${latest.lastMonth > 0 ? fmt(latest.lastMonth) : '無資料'}，預算進度 ${fmt(latest.pace)}${projectionEnd !== null ? `，依目前速度月底約 ${fmt(projectionEnd)}` : ''}。`
    : '';

  return (
    <section className="paper-page h-full p-5 pl-9 sm:p-8 sm:pl-12 min-w-0 flex flex-col" aria-label={`${monthLabel}累計花費`}>
      <h3 className="font-bold text-lg text-ink">累計花費</h3>
      {hasData && (
        <p className="mt-1 text-[15px] text-ink-muted leading-relaxed">
          {isCurrent ? `到今天（${lastDayLabel}）` : `${monthLabel}`}累計 <span className="tabular-nums tracking-tight whitespace-nowrap text-ink font-semibold">{fmt(latest!.cumulative!)}</span>
          {vsLastMonth !== null && (
            <>，比上月同期{vsLastMonth > 0 ? '多' : '少'}花 <span className={`tabular-nums tracking-tight whitespace-nowrap font-semibold ${vsLastMonth > 0 ? 'text-warn' : 'text-good'}`}>{fmt(Math.abs(vsLastMonth))}</span></>
          )}
          。
        </p>
      )}

      {!hasData ? (
        <p className="py-12 text-center text-sm text-ink-muted">這個月還沒有支出紀錄。</p>
      ) : (
        <>
          <div className="mt-4 h-56 xl:h-auto xl:flex-1 xl:min-h-56 -ml-2" role="img" aria-label={summary}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={series} margin={{ top: 12, right: 40, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={palette.grid} />
                <XAxis
                  dataKey="day"
                  ticks={ticks}
                  tick={{ fontSize: 11, fill: palette.inkMuted }}
                  tickLine={false}
                  axisLine={{ stroke: palette.axis }}
                  tickFormatter={(d: number) => `${d}日`}
                />
                <YAxis
                  domain={[0, yMax]}
                  ticks={yTicks}
                  tick={{ fontSize: 11, fill: palette.inkMuted }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={fmtAxis}
                  width={40}
                />
                <Tooltip
                  content={<ChartTooltip month={selectedMonth} />}
                  cursor={{ stroke: palette.inkSubtle, strokeWidth: 1, strokeDasharray: '3 3' }}
                />
                <Line type="linear" dataKey="pace" stroke={SERIES.pace.color} strokeWidth={2} strokeDasharray="1 4" strokeLinecap="round" dot={false} activeDot={false} isAnimationActive={false} />
                <Line
                  type="monotone"
                  dataKey="lastMonth"
                  stroke={SERIES.lastMonth.color}
                  strokeWidth={1.5}
                  dot={false}
                  activeDot={{ r: 4, fill: SERIES.lastMonth.color, stroke: palette.surface, strokeWidth: 2 }}
                  isAnimationActive={false}
                />
                {projectionEnd !== null && (
                  <Line type="linear" dataKey="projection" stroke={SERIES.projection.color} strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={false} connectNulls={false} isAnimationActive={false} />
                )}
                <Area
                  type="monotone"
                  dataKey="cumulative"
                  stroke={SERIES.cumulative.color}
                  strokeWidth={2.5}
                  fill={SERIES.cumulative.color}
                  fillOpacity={0.06}
                  dot={false}
                  activeDot={{ r: 5, fill: SERIES.cumulative.color, stroke: palette.surface, strokeWidth: 2 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
                {isCurrent && latest && (
                  <ReferenceLine
                    x={latest.day}
                    stroke={palette.inkSubtle}
                    strokeOpacity={0.6}
                    strokeDasharray="2 3"
                    label={{ value: '今天', position: 'insideTopLeft', fill: palette.inkMuted, fontSize: 11 }}
                  />
                )}
                {latest && (
                  <ReferenceDot
                    x={latest.day}
                    y={latest.cumulative!}
                    r={5}
                    fill={SERIES.cumulative.color}
                    stroke={palette.surface}
                    strokeWidth={2}
                    label={latest.day === series.length ? undefined : { value: SERIES.cumulative.end, position: 'top', fill: palette.ink, fontSize: 12, fontWeight: 700 }}
                  />
                )}
                {endLabels.map(({ key, y }) => (
                  <ReferenceDot
                    key={key}
                    x={series.length}
                    y={y}
                    r={0}
                    ifOverflow="visible"
                    label={{ value: SERIES[key].end, position: 'right', fill: END_LABEL_INK[key], fontSize: 12, fontWeight: 700 }}
                  />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            預算線＝{budget.isCustom ? '預算' : '參考預算'} <span className="tabular-nums">{fmt(budget.amount)}</span> 平均分到每天
            {projectionEnd !== null && <>・推估＝照目前速度到月底 <span className="tabular-nums">{fmt(projectionEnd)}</span></>}
          </p>
        </>
      )}
    </section>
  );
};
