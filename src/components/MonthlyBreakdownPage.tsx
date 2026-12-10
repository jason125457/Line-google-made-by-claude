import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  ReferenceLine,
} from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Transaction, TransactionCategory, IrregularExpense } from '../types/finance';
import { TransactionList } from './TransactionList';
import { compareTransactionDates } from '../utils/dateUtils';
import { palette, categoryColor, categoryTextColor } from '../theme/tokens';
import { STANDARD_CATEGORIES } from '../constants/categories';
import { categoryIcon } from '../constants/categoryIcons';
import {
  buildMonthCategoryRows,
  averageCompletedMonths,
  MonthCategoryRow,
  buildYearSummary,
  irregularYear,
} from '../utils/financeCalculations';

interface MonthlyBreakdownPageProps {
  transactions: Transaction[];
  irregular?: IrregularExpense[];
}

// Rolling windows, a calendar year ("y2026"), or everything.
type Range = '6' | '12' | 'all' | `y${number}`;
const ROLLING_RANGES: { key: Range; label: string }[] = [
  { key: '6', label: '近 6 月' },
  { key: '12', label: '近 12 月' },
];

const fmt = (n: number) => `NT$ ${Math.round(n).toLocaleString()}`;
const monthShort = (m: string) => `${parseInt(m.slice(5), 10)}月`;
const monthLong = (m: string) => `${m.slice(0, 4)} 年 ${parseInt(m.slice(5), 10)} 月`;
const pctChange = (value: number, base: number) => (base > 0 ? Math.round(((value - base) / base) * 100) : null);
const PAGE = 'paper-page p-5 pl-9 sm:p-8 sm:pl-12 min-w-0';
const Amt: React.FC<{ v: number; className?: string }> = ({ v, className = '' }) => (
  <span className={`tabular-nums tracking-tight whitespace-nowrap ${className}`}>{fmt(v)}</span>
);

/** Change against the average: up = spent more (bad), down = less (good). Icon + text, never color alone. */
const Delta: React.FC<{ pct: number | null; suffix?: string }> = ({ pct, suffix = '較平均' }) => {
  if (pct === null) return null;
  const flat = Math.abs(pct) < 3;
  const Icon = flat ? Minus : pct > 0 ? TrendingUp : TrendingDown;
  const tone = flat ? 'text-ink-muted' : pct > 0 ? 'text-bad' : 'text-good';
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums whitespace-nowrap ${tone}`}>
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      {suffix} {flat ? '持平' : `${pct > 0 ? '+' : ''}${pct}%`}
    </span>
  );
};

const InProgress = () => <span className="text-xs font-bold text-warn whitespace-nowrap">進行中</span>;

const LedgerRow: React.FC<{ label: string; note?: React.ReactNode; children: React.ReactNode }> = ({ label, note, children }) => (
  <div className="flex items-baseline gap-2 py-3 border-b border-line">
    <dt className="font-bold text-base text-ink shrink-0">{label}</dt>
    <span className="flex-1 min-w-4 border-b-[1.5px] border-dotted border-line-strong -translate-y-1" aria-hidden="true" />
    <dd className="text-right text-xl text-ink">
      {children}
      {note && <span className="block text-xs text-ink-muted">{note}</span>}
    </dd>
  </div>
);

/**
 * One-off large expenses from the 「不固定大額支出」 sheet. Shown on their own and never added
 * to monthly totals, averages or charts, so they don't distort the regular monthly picture.
 */
const IrregularExpensesCard: React.FC<{ items: IrregularExpense[]; monthlyAvg: number; year: string | null }> = ({ items, monthlyAvg, year }) => {
  const total = items.reduce((sum, x) => sum + x.amount, 0);
  const max = items[0]?.amount ?? 0;
  const monthsEquivalent = monthlyAvg > 0 ? total / monthlyAvg : 0;
  return (
    <section className={PAGE} aria-label="不固定大額支出">
      <h3 className="font-bold text-lg text-ink">{year ? `${year} 年不固定大額支出` : '不固定大額支出'}</h3>
      <p className="mt-1 text-[15px] text-ink-muted leading-relaxed">
        共 <Amt v={total} className="font-semibold text-ink" />・{items.length} 筆
        {monthsEquivalent > 0 && <>，約等於 <span className="tabular-nums font-semibold text-ink">{monthsEquivalent.toFixed(1)}</span> 個月的日常花費</>}。
        <span className="block text-xs">來自試算表「不固定大額支出」分頁，不算進每月統計。</span>
      </p>
      <ul className="mt-3">
        {items.map(x => (
          <li key={x.id} className="py-3 border-b border-line">
            <div className="flex items-baseline gap-2">
              <span className="text-base text-ink truncate">{x.item}</span>
              <span className="text-xs text-ink-muted shrink-0">{x.date || <span className="text-warn">未填日期・暫計入今年</span>}</span>
              <span className="flex-1 min-w-4 border-b-[1.5px] border-dotted border-line-strong -translate-y-1" aria-hidden="true" />
              <Amt v={x.amount} className="font-semibold text-ink" />
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-line">
              <div className="h-full rounded-full bg-warn" style={{ width: `${max > 0 ? (x.amount / max) * 100 : 0}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

/** One small chart per category so each can be compared across months from a shared baseline. */
const CategoryTrend: React.FC<{
  category: TransactionCategory;
  rows: MonthCategoryRow[];
  active: boolean;
  onSelect: () => void;
}> = ({ category, rows, active, onSelect }) => {
  const color = categoryColor(category);
  const Icon = categoryIcon(category);
  const avg = averageCompletedMonths(rows, category);
  const lastDone = [...rows].reverse().find(r => !r.isInProgress);
  const lastValue = lastDone ? lastDone.byCategory[category] : 0;
  const data = rows.map(r => ({ month: r.month, value: r.byCategory[category], isInProgress: r.isInProgress }));
  return (
    <button
      onClick={onSelect}
      aria-pressed={active}
      className={`text-left min-w-0 p-3 rounded-lg border transition-colors active:scale-[0.99] ${active ? 'border-ink bg-surface-hover' : 'border-line hover:bg-surface-hover'}`}
    >
      <span className="flex items-center gap-1.5 font-bold text-base text-ink">
        <Icon className="w-4 h-4" style={{ color: categoryTextColor(category) }} aria-hidden="true" />
        {category}
      </span>
      <span className="block mt-1 text-xs text-ink-muted">月平均 <Amt v={avg} className="font-semibold text-ink" /></span>
      {lastDone && <span className="block mt-0.5"><Delta pct={pctChange(lastValue, avg)} suffix={monthShort(lastDone.month)} /></span>}
      <span className="block h-12 mt-1.5 -mx-1" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 2, right: 2, bottom: 0, left: 2 }}>
            <ReferenceLine y={avg} stroke={palette.inkSubtle} strokeDasharray="3 3" />
            <Bar dataKey="value" radius={[3, 3, 0, 0]} isAnimationActive={false}>
              {data.map(d => <Cell key={d.month} fill={color} fillOpacity={d.isInProgress ? 0.35 : 1} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </span>
    </button>
  );
};

export const MonthlyBreakdownPage: React.FC<MonthlyBreakdownPageProps> = ({ transactions, irregular = [] }) => {
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [range, setRange] = useState<Range>('12');
  const [isolated, setIsolated] = useState<TransactionCategory | null>(null);
  const selectedDetailRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<HTMLElement | null>(null);

  const allRows = useMemo(() => buildMonthCategoryRows(transactions), [transactions]);
  const years = useMemo(() => {
    const set = new Set<string>(allRows.map(r => r.month.slice(0, 4)));
    irregular.forEach(x => set.add(irregularYear(x)));
    return [...set].sort();
  }, [allRows, irregular]);
  const selectedYear = range.startsWith('y') ? range.slice(1) : null;
  const rangeOptions: { key: Range; label: string }[] = [
    ...ROLLING_RANGES,
    ...years.map(y => ({ key: `y${y}` as Range, label: `${y} 年` })),
    { key: 'all', label: '全部' },
  ];

  const rows = useMemo(
    () => (selectedYear
      ? allRows.filter(r => r.month.startsWith(selectedYear))
      : range === 'all' ? allRows : allRows.slice(-Number(range))),
    [allRows, range, selectedYear]
  );

  const avgTotal = averageCompletedMonths(rows);
  const showIsolated = isolated;
  const avgShown = showIsolated ? averageCompletedMonths(rows, showIsolated) : avgTotal;
  const periodTotal = rows.reduce((sum, r) => sum + r.total, 0);
  const yearSummary = selectedYear ? buildYearSummary(allRows, irregular, selectedYear) : null;
  const yearChange = yearSummary?.previousTotal
    ? Math.round(((yearSummary.total - yearSummary.previousTotal) / yearSummary.previousTotal) * 100)
    : null;
  const yearIrregular = selectedYear ? irregular.filter(x => irregularYear(x) === selectedYear) : [];
  const shownIrregular = selectedYear ? yearIrregular : irregular;
  const completed = rows.filter(r => !r.isInProgress);
  const highest = completed.reduce<MonthCategoryRow | null>((m, r) => (!m || r.total > m.total ? r : m), null);
  const lowest = completed.reduce<MonthCategoryRow | null>((m, r) => (!m || r.total < m.total ? r : m), null);
  // Full bar width = the largest month of what is shown (the total, or the isolated category).
  const maxShown = Math.max(...rows.map(r => (isolated ? r.byCategory[isolated] : r.total)), 1);


  const selectedTxns = useMemo(() => {
    if (!selectedMonth) return [];
    return transactions
      .filter(t => t.month === selectedMonth)
      .sort((a, b) => compareTransactionDates(a.date, b.date, false));
  }, [transactions, selectedMonth]);

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (!selectedMonth) return;
    const timer = window.setTimeout(() => {
      selectedDetailRef.current?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [selectedMonth]);

  const toggleMonth = (m: string) => setSelectedMonth(prev => (prev === m ? null : m));
  const toggleIsolate = (cat: TransactionCategory, scroll = false) => {
    setIsolated(prev => (prev === cat ? null : cat));
    if (scroll) chartRef.current?.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  if (transactions.length === 0) {
    return <div className="py-20 text-center text-ink-muted text-sm">還沒有記帳資料，先連線 Google 試算表，或透過 LINE 記一筆。</div>;
  }

  const rangeLabel = selectedYear
    ? `${selectedYear} 年全年`
    : rows.length > 0 ? `${monthLong(rows[0].month)} – ${monthLong(rows[rows.length - 1].month)}` : '';

  /* ---------- shared: header ---------- */
  const header = (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div>
        <h2 className="font-bold text-xl sm:text-2xl text-ink">每月花費分析</h2>
        <p className="text-sm text-ink-muted mt-0.5">{rangeLabel}</p>
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="分析期間">
        {rangeOptions.map(r => (
          <button
            key={r.key}
            role="tab"
            aria-selected={range === r.key}
            onClick={() => setRange(r.key)}
            className={`min-h-11 px-4 rounded-full border text-sm font-bold shrink-0 transition-colors ${
              range === r.key ? 'border-ink bg-ink text-surface' : 'border-line-strong text-ink-muted hover:text-ink'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );

  /* ---------- shared: summary page ---------- */
  const summary = (
    <section className={PAGE} aria-label="期間摘要">
      {yearSummary ? (
        <>
          <h3 className="font-bold text-base text-ink">{yearSummary.year} 年一共花了</h3>
          <p className="mt-1 text-ink"><span className="tabular-nums tracking-tight font-semibold text-5xl sm:text-6xl leading-none">{Math.round(yearSummary.total).toLocaleString()}</span> <span className="font-bold text-lg text-ink-muted">元</span></p>
          {yearChange !== null && <p className="mt-3"><Delta pct={yearChange} suffix={`比 ${Number(yearSummary.year) - 1} 年`} /></p>}
          <dl className="mt-4">
            <LedgerRow label="日常支出" note={<>月平均 <Amt v={yearSummary.monthlyAvg} /></>}><Amt v={yearSummary.regular} /></LedgerRow>
            <LedgerRow label="不固定大額" note={`${yearIrregular.length} 筆`}><Amt v={yearSummary.irregular} /></LedgerRow>
            {yearSummary.projected !== null && <LedgerRow label="年底推估" note="其餘月份照月平均估"><Amt v={yearSummary.projected} /></LedgerRow>}
          </dl>
        </>
      ) : (
        <>
          <h3 className="font-bold text-base text-ink">平均每個月花</h3>
          <p className="mt-1 text-ink"><span className="tabular-nums tracking-tight font-semibold text-5xl sm:text-6xl leading-none">{Math.round(avgTotal).toLocaleString()}</span> <span className="font-bold text-lg text-ink-muted">元</span></p>
          <p className="mt-2 text-xs text-ink-muted">不含進行中的月份</p>
          <dl className="mt-4">
            <LedgerRow label="最高" note={highest ? monthLong(highest.month) : undefined}>{highest ? <Amt v={highest.total} /> : '—'}</LedgerRow>
            <LedgerRow label="最低" note={lowest ? monthLong(lowest.month) : undefined}>{lowest ? <Amt v={lowest.total} /> : '—'}</LedgerRow>
            <LedgerRow label="期間合計" note={`${rows.length} 個月`}><Amt v={periodTotal} /></LedgerRow>
          </dl>
        </>
      )}
    </section>
  );

  /* ---------- shared: category legend / isolate chips ---------- */
  const categoryChips = (
    <div className="-mx-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="單獨比較類別">
      {STANDARD_CATEGORIES.map(cat => {
        const on = isolated === cat;
        return (
          <button
            key={cat}
            onClick={() => toggleIsolate(cat)}
            aria-pressed={on}
            className={`min-h-11 px-4 rounded-full border text-sm font-bold shrink-0 transition-colors ${on ? 'border-ink bg-ink text-surface' : 'border-line-strong text-ink-muted hover:text-ink'} ${isolated && !on ? 'opacity-50' : ''}`}
          >
            <span className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle" style={{ backgroundColor: categoryColor(cat) }} aria-hidden="true" />
            {cat}
          </button>
        );
      })}
    </div>
  );

  const trends = (
    <section className={PAGE} aria-label="各類別趨勢">
      <h3 className="font-bold text-lg text-ink">各類別趨勢</h3>
      <p className="mt-1 text-sm text-ink-muted">虛線＝該類別月平均・點選可在上方單獨比較</p>
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-5 gap-3">
        {STANDARD_CATEGORIES.map(cat => (
          <CategoryTrend key={cat} category={cat} rows={rows} active={isolated === cat} onSelect={() => toggleIsolate(cat, true)} />
        ))}
      </div>
    </section>
  );

  /* ---------- one row per month with a horizontal stacked bar ---------- */
  const avgPct = (avgShown / maxShown) * 100;
  const monthBars = (
    <section ref={chartRef} className={`${PAGE} scroll-mt-4`} aria-label="每月花在哪">
      <h3 className="font-bold text-lg text-ink">每月花在哪</h3>
      <p className="mt-1 text-sm text-ink-muted">長條＝當月總額，依類別分段・虛線＝月平均 <Amt v={avgShown} className="font-semibold text-ink" /></p>
      <div className="mt-3">{categoryChips}</div>
      <ul className="mt-3">
        {[...rows].reverse().map(row => {
          const value = showIsolated ? row.byCategory[showIsolated] : row.total;
          const open = selectedMonth === row.month;
          return (
            <li key={row.month}>
              <button onClick={() => toggleMonth(row.month)} aria-expanded={open} className={`w-full text-left py-2.5 border-b border-line hover:bg-surface-hover/60 ${open ? 'bg-surface-hover/80' : ''}`}>
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-sm text-ink"><span className="font-bold">{monthShort(row.month)}</span> {row.isInProgress && <InProgress />}</span>
                  <span className="flex items-baseline gap-2">
                    {!row.isInProgress && <Delta pct={pctChange(value, avgShown)} suffix="" />}
                    <Amt v={value} className="text-base font-semibold text-ink" />
                  </span>
                </span>
                <span className="relative mt-1.5 flex h-3 gap-[2px]" style={{ opacity: row.isInProgress ? 0.5 : 1 }} aria-hidden="true">
                  {(showIsolated ? [showIsolated] : STANDARD_CATEGORIES).map(c => row.byCategory[c] > 0 && (
                    <span key={c} className="h-full first:rounded-l last:rounded-r" style={{ width: `${(row.byCategory[c] / maxShown) * 100}%`, backgroundColor: categoryColor(c) }} />
                  ))}
                  {avgShown > 0 && <span className="absolute -inset-y-1 border-l-2 border-dashed border-ink" style={{ left: `${avgPct}%` }} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  /* ---------- shared: selected month details ---------- */
  const details = selectedMonth && selectedTxns.length > 0 && (
    <div ref={selectedDetailRef} className="scroll-mt-4">
      <TransactionList transactions={selectedTxns} selectedMonth={selectedMonth} />
    </div>
  );
  const irregularCard = shownIrregular.length > 0 && <IrregularExpensesCard items={shownIrregular} monthlyAvg={avgTotal} year={selectedYear} />;

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      {header}
      <div className="grid gap-5 sm:gap-6 xl:grid-cols-12">
        <div className="xl:col-span-4">{summary}</div>
        <div className="xl:col-span-8">{monthBars}</div>
      </div>
      {details}
      {trends}
      {irregularCard}
    </div>
  );
};
