import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Transaction, MonthlySummary } from '../types/finance';
import { STANDARD_CATEGORIES } from '../constants/categories';
import { topItems, weekdayTotals, loggingStreak } from '../utils/calendarReview';
import { calculateSixMonthAverage, getCurrentMonthString, getPreviousMonth, sumMonthUpToDay } from '../utils/financeCalculations';
import { formatShortDateTime } from '../utils/dateUtils';
import { categoryColorsOnDark } from '../theme/tokens';

interface ReviewPageProps {
  transactions: Transaction[];
  monthlySummaries: MonthlySummary[];
  selectedMonth: string;
  availableMonths: string[]; // newest first
  onSelectMonth: (month: string) => void;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const PAGE = 'paper-page p-5 pl-9 sm:p-8 sm:pl-12 min-w-0';
const fmt = (n: number) => `NT$ ${Math.round(n).toLocaleString()}`;
const Amt: React.FC<{ v: number; className?: string }> = ({ v, className = '' }) => (
  <span className={`tabular-nums tracking-tight whitespace-nowrap ${className}`}>{fmt(v)}</span>
);
const Leader = () => <span className="flex-1 min-w-4 border-b-[1.5px] border-dotted border-line-strong -translate-y-1" aria-hidden="true" />;

export const ReviewPage: React.FC<ReviewPageProps> = ({ transactions, monthlySummaries, selectedMonth, availableMonths, onSelectMonth }) => {
  const month = selectedMonth || availableMonths[0] || '';
  const monthTxns = useMemo(() => transactions.filter(t => t.month === month), [transactions, month]);
  const total = monthTxns.reduce((s, t) => s + t.amount, 0);
  const isCurrent = month === getCurrentMonthString();
  const today = new Date();

  // Completed month: compare with the six-month average. In progress: compare with last month's same days.
  const base = isCurrent
    ? sumMonthUpToDay(transactions, getPreviousMonth(month), today.getDate())
    : calculateSixMonthAverage(monthlySummaries, month);
  const diff = total - base;
  const pct = base > 0 ? Math.round((diff / base) * 100) : null;
  const baseLabel = isCurrent ? '上月同期' : '近 6 個月平均';

  const byCategory = STANDARD_CATEGORIES
    .map(c => ({ name: c, amount: monthTxns.filter(t => t.category === c).reduce((s, t) => s + t.amount, 0) }))
    .filter(c => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const tops = useMemo(() => topItems(transactions, month, 5), [transactions, month]);
  const week = useMemo(() => weekdayTotals(transactions, month), [transactions, month]);
  const weekMax = Math.max(...week, 1);
  const busiest = week.indexOf(Math.max(...week));
  const biggest = monthTxns.reduce<Transaction | null>((m, t) => (!m || t.amount > m.amount ? t : m), null);
  const streak = useMemo(() => loggingStreak(transactions), [transactions]);

  const idx = availableMonths.indexOf(month);
  const prevMonth = idx >= 0 ? availableMonths[idx + 1] : undefined;
  const nextMonth = idx > 0 ? availableMonths[idx - 1] : undefined;
  const m = parseInt(month.slice(5), 10);

  if (!month) return <div className="py-20 text-center text-ink-muted text-sm">還沒有記帳資料。</div>;

  const share = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);
  const streakNote = streak.loggedToday ? '今天記過了' : streak.streak > 0 ? `今天記一筆就 ${streak.streak + 1} 天` : '今天記一筆開始累積';

  /* ---------- header ---------- */
  const navBtn = 'min-w-11 min-h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover disabled:opacity-40';
  const header = (
    <div className="flex items-center gap-1 -ml-2">
      <button onClick={() => prevMonth && onSelectMonth(prevMonth)} disabled={!prevMonth} aria-label="上個月" className={navBtn}>
        <ChevronLeft className="w-5 h-5" aria-hidden="true" />
      </button>
      <div className="min-w-0">
        <h2 className="font-bold text-xl sm:text-2xl text-ink">{m} 月回顧</h2>
        <p className="text-sm text-ink-muted">{isCurrent ? `到 ${m}/${today.getDate()} 為止` : `${month.slice(0, 4)} 年 ${m} 月整月`}</p>
      </div>
      <button onClick={() => nextMonth && onSelectMonth(nextMonth)} disabled={!nextMonth} aria-label="下個月" className={navBtn}>
        <ChevronRight className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  );

  /* ---------- shared blocks ---------- */
  const splitBar = (colors: (c: string) => string) => total > 0 && (
    <div className="flex h-2.5 gap-[2px]" aria-hidden="true">
      {byCategory.map(c => <span key={c.name} className="first:rounded-l-full last:rounded-r-full" style={{ flex: c.amount, backgroundColor: colors(c.name) }} />)}
    </div>
  );
  const weekChart = (barMax = 56) => (
    <div className="flex items-end gap-1.5" style={{ height: barMax + 24 }} aria-hidden="true">
      {week.map((v, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <div className={`w-full rounded-t ${i === busiest ? 'bg-ink' : 'bg-line-strong'}`} style={{ height: `${Math.max(2, Math.round((v / weekMax) * barMax))}px` }} />
          <span className={`text-xs ${i === busiest ? 'font-bold text-ink' : 'text-ink-muted'}`}>{WEEKDAYS[i]}</span>
        </div>
      ))}
    </div>
  );
  const topList = tops.length === 0 ? <p className="text-sm text-ink-muted">這個月還沒有紀錄。</p> : (
    <ol>
      {tops.map((t, i) => (
        <li key={t.item} className="flex items-baseline gap-2 py-2.5 border-b border-line last:border-0">
          <span className="w-5 text-sm text-ink-muted tabular-nums shrink-0">{i + 1}.</span>
          <span className="text-base text-ink truncate">{t.item}</span>
          <span className="text-xs text-ink-muted shrink-0">{t.count} 次</span>
          <Leader />
          <Amt v={t.total} className="font-semibold text-ink" />
        </li>
      ))}
    </ol>
  );
  const biggestText = biggest
    ? <>{biggest.item}<span className="ml-1.5 text-xs text-ink-muted">{formatShortDateTime(biggest.date).slice(0, 5)}・{biggest.category}</span></>
    : '—';

  /* ---------- dark summary card (kept from before by choice), paper for the rest ---------- */
  const body = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
      <section className="lg:col-span-7 rounded-lg bg-night text-white p-6 sm:p-8 min-w-0" aria-label="本月總結">
        <p className="text-base text-white/70">{isCurrent ? '這個月到目前花了' : '這個月一共花了'}</p>
        <p className="mt-1 font-semibold text-5xl sm:text-6xl tabular-nums tracking-tight">{Math.round(total).toLocaleString()}<span className="ml-1 text-xl text-white/60">元</span></p>
        {pct !== null && (
          <p className="mt-2 text-base font-bold text-white/90">
            比{baseLabel}{diff > 0 ? '多' : '少'} {Math.abs(pct)}%（<Amt v={Math.abs(diff)} />）
          </p>
        )}
        <div className="mt-6">{splitBar(c => categoryColorsOnDark[c])}</div>
        <ul className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-sm">
          {byCategory.map(c => (
            <li key={c.name} className="flex items-baseline gap-1.5">
              <span className="w-2 h-2 rounded-full self-center" style={{ backgroundColor: categoryColorsOnDark[c.name] }} aria-hidden="true" />
              {c.name}<span className="font-bold tabular-nums">{share(c.amount)}%</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="lg:col-span-5 grid grid-cols-2 gap-4 content-start">
        <section className={`col-span-2 ${PAGE}`}>
          <p className="text-sm text-ink-muted">最大一筆</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-ink truncate">{biggestText}</span>
            <Leader />
            {biggest && <Amt v={biggest.amount} className="text-lg font-semibold text-ink" />}
          </div>
        </section>
        <section className="paper-page p-4 pl-8 min-w-0">
          <p className="text-sm text-ink-muted">最花錢的星期</p>
          <p className="font-bold text-xl text-ink">{week[busiest] > 0 ? `星期${WEEKDAYS[busiest]}` : '—'}</p>
          <div className="mt-2">{weekChart(36)}</div>
        </section>
        <section className="paper-page p-4 pl-8 min-w-0">
          <p className="text-sm text-ink-muted">連續記帳</p>
          <p className="font-semibold text-4xl text-ink tabular-nums">{streak.streak}<span className="ml-1 text-base text-ink-muted">天</span></p>
          <p className="mt-1 text-xs text-ink-muted">{streakNote}</p>
        </section>
      </div>
      <section className={`lg:col-span-7 ${PAGE}`} aria-label="最常記的項目">
        <h3 className="font-bold text-lg text-ink">最常記的</h3>
        <div className="mt-2">{topList}</div>
      </section>
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-6 min-w-0">
      {header}
      {body}
    </div>
  );
};
