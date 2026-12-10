import React, { useMemo } from 'react';
import { CircleCheck, TrendingUp, CircleAlert } from 'lucide-react';
import { MonthlySummary, CategoryBudgets, Transaction } from '../types/finance';
import { totalMonthlyBudget, projectMonthEnd, MIN_DAYS_FOR_PROJECTION } from '../utils/financeCalculations';
import { monthProgress, monthVerdict } from '../utils/insights';

interface MonthOverviewCardProps {
  transactions: Transaction[];
  monthlySummaries: MonthlySummary[];
  selectedMonth: string;
  budgets: CategoryBudgets;
}

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六'];
const TONE = {
  good: { text: 'text-good', bg: 'bg-good', Icon: CircleCheck },
  warn: { text: 'text-warn', bg: 'bg-warn', Icon: TrendingUp },
  bad: { text: 'text-bad', bg: 'bg-bad', Icon: CircleAlert },
};

const fmt = (n: number) => Math.round(n).toLocaleString();
const Amount: React.FC<{ v: number; className?: string }> = ({ v, className = '' }) => (
  <span className={`amount font-number tabular-nums tracking-tight whitespace-nowrap ${className}`}>NT$ {fmt(v)}</span>
);

/**
 * The first screen (DESIGN.md §3.1): how much this month has cost, one verdict sentence,
 * a day-by-day budget ruler with a labelled today mark, and three ledger rows.
 */
export const MonthOverviewCard: React.FC<MonthOverviewCardProps> = ({
  transactions,
  monthlySummaries,
  selectedMonth,
  budgets,
}) => {
  const spent = useMemo(
    () => transactions.filter(t => t.month === selectedMonth).reduce((sum, t) => sum + t.amount, 0),
    [transactions, selectedMonth]
  );
  const { amount: budget, isCustom } = useMemo(
    () => totalMonthlyBudget(budgets, monthlySummaries, selectedMonth),
    [budgets, monthlySummaries, selectedMonth]
  );

  const progress = monthProgress(selectedMonth);
  const { isCurrent, daysLeft, elapsedDays, daysInMonth } = progress;
  const remaining = budget - spent;
  const usedPct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
  const todayPct = Math.round(progress.fraction * 100);
  const projected = isCurrent && elapsedDays >= MIN_DAYS_FOR_PROJECTION
    ? projectMonthEnd(spent, elapsedDays, daysInMonth).projected
    : null;
  const verdict = monthVerdict(spent, budget, progress, projected);
  const tone = TONE[verdict.tone];

  const monthNum = parseInt(selectedMonth.slice(5), 10) || '';
  const today = new Date();
  const dateLine = isCurrent
    ? `${today.getMonth() + 1}/${today.getDate()}（${WEEKDAY[today.getDay()]}）・第 ${elapsedDays} 天，還有 ${daysLeft} 天`
    : `${monthNum} 月已結束`;

  return (
    <section className="paper-page p-5 pl-9 sm:p-8 sm:pl-12 min-w-0" aria-label={`${monthNum} 月概況`}>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0">
          <p className="text-sm text-ink-muted">{dateLine}</p>
          <h2 className="mt-4 font-serif font-bold text-base text-ink">
            {isCurrent ? '這個月已經花了' : `${monthNum} 月花了`}
          </h2>
          <p className="mt-1 flex items-baseline gap-2 text-ink">
            <span className="amount font-number font-semibold tabular-nums tracking-tight text-[64px] leading-none sm:text-7xl">
              {fmt(spent)}
            </span>
            <span className="font-serif font-bold text-lg text-ink-muted">元</span>
          </p>

          <p className={`mt-5 flex items-center gap-2.5 font-serif font-bold text-xl ${tone.text}`}>
            <tone.Icon className="w-6 h-6 shrink-0" aria-hidden="true" />
            {verdict.text}
          </p>
          <p className="mt-1 pl-[34px] text-[15px] leading-relaxed text-ink-muted">
            {verdict.before}<Amount v={verdict.amount} className="text-ink" />
          </p>
        </div>

        <div className="min-w-0 lg:pt-10">
          {/* Ruler: one tick per day, ink fill = share of budget used, mark = where an even pace is today */}
          <div
            className={`relative h-9 border-b-[1.5px] border-ink ${isCurrent ? 'mt-6' : ''}`}
            role="img"
            aria-label={`已用預算 ${usedPct}%${isCurrent ? `，今天應到 ${todayPct}%` : ''}`}
          >
            <div
              className={`absolute left-0 bottom-0 h-3 opacity-85 transition-[width] duration-500 motion-reduce:transition-none ${tone.bg}`}
              style={{ width: `${Math.min(usedPct, 100)}%` }}
            />
            {Array.from({ length: daysInMonth }, (_, i) => (
              <i
                key={i}
                className={`absolute bottom-0 w-px bg-ink ${(i + 1) % 5 === 0 ? 'h-3' : 'h-1.5'}`}
                style={{ left: `${((i + 0.5) / daysInMonth) * 100}%` }}
              />
            ))}
            {isCurrent && (
              <span className="absolute -top-1.5 -bottom-1.5 w-0.5 -ml-px bg-ink" style={{ left: `${todayPct}%` }}>
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-bold text-ink whitespace-nowrap">今天</span>
              </span>
            )}
          </div>
          <p className="mt-2 flex justify-between gap-3 text-[13px] text-ink-muted">
            <span>用了 {usedPct}%{isCurrent && `・今天應到 ${todayPct}%`}</span>
            <span className="whitespace-nowrap">{isCustom ? '預算' : '參考預算'} <Amount v={budget} /></span>
          </p>
          {!isCustom && (
            <p className="mt-1 text-xs text-ink-muted">還沒在試算表「預算設定」填預算，先用近 6 個月平均估算。</p>
          )}

          <dl className="mt-6">
            <LedgerRow label={remaining >= 0 ? (isCurrent ? '預算還剩' : '結餘') : '超出預算'}>
              <Amount v={Math.abs(remaining)} className={remaining < 0 ? 'text-bad' : ''} />
            </LedgerRow>
            {isCurrent && remaining > 0 && (
              <LedgerRow label="每天可花" note={`還有 ${daysLeft} 天`}>
                <Amount v={Math.floor(remaining / daysLeft)} />
              </LedgerRow>
            )}
            {isCurrent && (
              <LedgerRow label="月底推估">
                {projected !== null
                  ? <Amount v={projected} className={projected > budget ? 'text-warn' : ''} />
                  : <span className="text-sm text-ink-muted">記滿 {MIN_DAYS_FOR_PROJECTION} 天後顯示</span>}
              </LedgerRow>
            )}
          </dl>
        </div>
      </div>
    </section>
  );
};

const LedgerRow: React.FC<{ label: string; note?: string; children: React.ReactNode }> = ({ label, note, children }) => (
  <div className="flex items-baseline gap-2 py-3 border-b border-line">
    <dt className="font-serif font-bold text-base text-ink shrink-0">{label}</dt>
    <span className="flex-1 border-b-[1.5px] border-dotted border-line-strong -translate-y-1" aria-hidden="true" />
    <dd className="text-right text-2xl text-ink">
      {children}
      {note && <span className="block text-xs text-ink-muted">{note}</span>}
    </dd>
  </div>
);
