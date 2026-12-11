import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Transaction } from '../types/finance';
import { buildCalendarMonth, dailyBaseline, weekendVsWeekday, CalendarDay } from '../utils/calendarReview';
import { compareTransactionDates, formatShortDateTime } from '../utils/dateUtils';
import { categoryColor, heatScale } from '../theme/tokens';

interface CalendarPageProps {
  transactions: Transaction[];
  selectedMonth: string;
  availableMonths: string[]; // newest first
  onSelectMonth: (month: string) => void;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const PAGE = 'paper-page p-5 pl-9 sm:p-8 sm:pl-12 min-w-0';
const fmt = (n: number) => `NT$ ${Math.round(n).toLocaleString()}`;
const compact = (n: number) => (n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : `${Math.round(n)}`);
const Amt: React.FC<{ v: number; className?: string }> = ({ v, className = '' }) => (
  <span className={`tabular-nums tracking-tight whitespace-nowrap ${className}`}>{fmt(v)}</span>
);

const defaultDay = (days: CalendarDay[]) =>
  days.find(d => d.isToday)?.day ??
  [...days].filter(d => !d.isFuture).sort((a, b) => b.amount - a.amount)[0]?.day ??
  1;

export const CalendarPage: React.FC<CalendarPageProps> = ({ transactions, selectedMonth, availableMonths, onSelectMonth }) => {
  const month = selectedMonth || availableMonths[0] || '';
  const baseline = useMemo(() => dailyBaseline(transactions, month), [transactions, month]);
  const { leading, days } = useMemo(() => buildCalendarMonth(transactions, month, baseline), [transactions, month, baseline]);
  const [selectedDay, setSelectedDay] = useState<number>(() => defaultDay(days));

  // Re-pick the focus day whenever the month changes.
  useEffect(() => setSelectedDay(defaultDay(days)), [month]); // eslint-disable-line react-hooks/exhaustive-deps

  const monthTotal = days.reduce((s, d) => s + d.amount, 0);
  const loggedDays = days.filter(d => d.count > 0).length;
  const split = weekendVsWeekday(days);
  const focus = days.find(d => d.day === selectedDay);
  const focusTxns = useMemo(
    () => transactions
      .filter(t => t.month === month && parseInt(t.date.slice(8, 10), 10) === selectedDay)
      .sort((a, b) => compareTransactionDates(a.date, b.date, true)),
    [transactions, month, selectedDay]
  );

  const idx = availableMonths.indexOf(month);
  const prevMonth = idx >= 0 ? availableMonths[idx + 1] : undefined;
  const nextMonth = idx > 0 ? availableMonths[idx - 1] : undefined;
  const [y, mo] = month.split('-');
  const m = parseInt(mo, 10);

  if (!month) return <div className="py-20 text-center text-ink-muted text-sm">還沒有記帳資料。</div>;

  const dayLabel = (d: CalendarDay) => d.isFuture
    ? `${m}月${d.day}日，還沒到`
    : `${m}月${d.day}日 ${fmt(d.amount)}${baseline > 0 && d.amount > 0 ? `，平常一天的 ${d.ratio.toFixed(1)} 倍` : ''}`;
  const isWeekend = (w: number) => w === 0 || w === 6;

  /* ---------- header ---------- */
  const navBtn = 'min-w-11 min-h-11 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover disabled:opacity-40';
  const header = (
    <div className="flex items-center gap-1 -ml-2">
      <button onClick={() => prevMonth && onSelectMonth(prevMonth)} disabled={!prevMonth} aria-label="上個月" className={navBtn}>
        <ChevronLeft className="w-5 h-5" aria-hidden="true" />
      </button>
      <div className="min-w-0">
        <h2 className="font-bold text-xl sm:text-2xl text-ink">{y} 年 {m} 月</h2>
        <p className="text-sm text-ink-muted">
          花了 <Amt v={monthTotal} className="font-semibold text-ink" />・記帳 {loggedDays} 天
        </p>
      </div>
      <button onClick={() => nextMonth && onSelectMonth(nextMonth)} disabled={!nextMonth} aria-label="下個月" className={navBtn}>
        <ChevronRight className="w-5 h-5" aria-hidden="true" />
      </button>
    </div>
  );

  const weekdayRow = (
    <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mb-1.5">
      {WEEKDAYS.map((w, i) => (
        <div key={w} className={`text-center text-xs font-bold ${isWeekend(i) ? 'text-ink' : 'text-ink-muted'}`}>{w}</div>
      ))}
    </div>
  );
  const blanks = Array.from({ length: leading }, (_, i) => <div key={`blank-${i}`} aria-hidden="true" />);

  /* ---------- heat map ---------- */
  const heatGrid = (
    <>
      {weekdayRow}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {blanks}
        {days.map(d => {
          const tone = d.isFuture ? null : heatScale[d.level];
          const selected = d.day === selectedDay;
          return (
            <button
              key={d.day}
              onClick={() => setSelectedDay(d.day)}
              aria-label={dayLabel(d)}
              aria-pressed={selected}
              className={`h-14 sm:h-[72px] rounded-md flex flex-col items-center justify-center gap-0.5 transition-colors ${
                selected ? 'ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''
              } ${d.isFuture ? 'text-ink-muted border border-dashed border-line' : ''} ${d.isToday ? 'outline outline-2 outline-warn outline-offset-[-2px]' : ''}`}
              style={tone ? { backgroundColor: tone.bg, color: tone.fg } : undefined}
            >
              <span className="text-sm font-bold">{d.day}</span>
              {!d.isFuture && d.amount > 0 && (
                <span className="text-xs tabular-nums">
                  <span className="sm:hidden">{compact(d.amount)}</span>
                  <span className="hidden sm:inline">{Math.round(d.amount).toLocaleString()}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-xs text-ink-muted">
        <span>顏色＝和平常一天 <Amt v={baseline} className="font-semibold text-ink" /> 比（近 3 個月）</span>
        <span className="flex items-center gap-1" aria-hidden="true">
          少{heatScale.slice(1).map(h => <span key={h.bg} className="w-3.5 h-3.5 rounded-sm" style={{ backgroundColor: h.bg }} />)}多
        </span>
      </div>
    </>
  );

  /* ---------- shared: selected day + weekend split ---------- */
  const dayPage = focus && (
    <section className={PAGE} aria-live="polite" aria-label="當天明細">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-bold text-lg text-ink">{m}/{focus.day}（{WEEKDAYS[focus.weekday]}）</h3>
        <Amt v={focus.amount} className="text-xl font-semibold text-ink" />
      </div>
      {baseline > 0 && focus.amount > 0 && (
        <p className={`mt-0.5 text-sm font-bold ${focus.ratio >= 1.3 ? 'text-bad' : focus.ratio < 0.9 ? 'text-good' : 'text-ink-muted'}`}>
          平常一天的 {focus.ratio.toFixed(1)} 倍
        </p>
      )}
      {focusTxns.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">{focus.isFuture ? '這天還沒到。' : '這天沒有記帳。'}</p>
      ) : (
        <ul className="mt-3">
          {focusTxns.map(t => (
            <li key={t.id} className="flex items-baseline gap-2 py-2.5 border-b border-line">
              <span className="w-2 h-2 rounded-full shrink-0 self-center" style={{ backgroundColor: categoryColor(t.category) }} aria-hidden="true" />
              <span className="text-base text-ink truncate">{t.item}</span>
              <span className="text-xs text-ink-muted shrink-0">{formatShortDateTime(t.date).slice(6) || t.category}</span>
              <span className="flex-1 min-w-4 border-b-[1.5px] border-dotted border-line-strong -translate-y-1" aria-hidden="true" />
              <span className="tabular-nums tracking-tight font-semibold text-ink">{Math.round(t.amount).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-5">
        {[['週末平均一天', split.weekend], ['平日平均一天', split.weekday]].map(([label, v]) => (
          <div key={label as string} className="flex items-baseline gap-2 py-2.5 border-b border-line last:border-0">
            <dt className="font-bold text-sm text-ink shrink-0">{label}</dt>
            <span className="flex-1 min-w-4 border-b-[1.5px] border-dotted border-line-strong -translate-y-1" aria-hidden="true" />
            <dd><Amt v={v as number} className="text-base text-ink" /></dd>
          </div>
        ))}
      </dl>
    </section>
  );

  return (
    <div className="space-y-4 sm:space-y-6 min-w-0">
      {header}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <section className={`lg:col-span-8 ${PAGE}`} aria-label="消費月曆">
          {heatGrid}
        </section>
        <div className="lg:col-span-4 min-w-0">{dayPage}</div>
      </div>
    </div>
  );
};
