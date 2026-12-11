import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Lightbulb, Sparkles } from 'lucide-react';
import { Transaction, MonthlySummary, TransactionCategory, CategoryBudgets } from '../types/finance';
import { calculateSixMonthAverage, resolveCategoryBudgets } from '../utils/financeCalculations';
import { buildMonthInsights, monthProgress, pickTopInsights, Insight } from '../utils/insights';
import { STANDARD_CATEGORIES } from '../constants/categories';
import { categoryIcon } from '../constants/categoryIcons';
import { categoryColor, categoryTextColor } from '../theme/tokens';

interface BudgetProgressPanelProps {
  transactions: Transaction[];
  monthlySummaries: MonthlySummary[];
  selectedMonth: string;
  budgets: CategoryBudgets;
  selectedCategory: string;
  onCategoryClick: (category: string) => void;
}

const INSIGHT_ICON: Record<Insight['tone'], { Icon: typeof Sparkles; className: string }> = {
  good: { Icon: CheckCircle2, className: 'text-good' },
  warn: { Icon: AlertTriangle, className: 'text-warn' },
  info: { Icon: Sparkles, className: 'text-ink-muted' },
};
const fmt = (n: number) => Math.round(n).toLocaleString();

export const BudgetProgressPanel: React.FC<BudgetProgressPanelProps> = ({
  transactions,
  monthlySummaries,
  selectedMonth,
  budgets,
  selectedCategory,
  onCategoryClick,
}) => {
  // Determine reference month for budget progress (if 'all', default to latest active month)
  const targetMonth = useMemo(() => {
    if (selectedMonth) return selectedMonth;
    const allMonths = [...new Set(transactions.map((t) => t.month).filter(Boolean))].sort();
    return allMonths[allMonths.length - 1] || '';
  }, [transactions, selectedMonth]);

  const targetMonthTxns = useMemo(() => {
    return transactions.filter((t) => t.month === targetMonth);
  }, [transactions, targetMonth]);

  // Compute category totals for the target month
  const categoryTotals = useMemo(() => {
    const map: Record<TransactionCategory, number> = {
      '生活': 0,
      '家用': 0,
      '社交': 0,
      '娛樂': 0,
      '雜支': 0,
    };
    targetMonthTxns.forEach((t) => {
      map[t.category] += t.amount;
    });
    return map;
  }, [targetMonthTxns]);

  // Six month average baseline
  const sixMonthAvg = useMemo(() => {
    return calculateSixMonthAverage(monthlySummaries, targetMonth);
  }, [monthlySummaries, targetMonth]);

  const categoryBudgets = useMemo(
    () => resolveCategoryBudgets(budgets, sixMonthAvg),
    [budgets, sixMonthAvg]
  );
  const customCount = STANDARD_CATEGORIES.filter(cat => categoryBudgets[cat].isCustom).length;

  const insights = useMemo(
    () => pickTopInsights(buildMonthInsights(transactions, targetMonth, categoryBudgets)),
    [transactions, targetMonth, categoryBudgets]
  );

  // Where an even budget would be today; only drawn for the month in progress.
  const { isCurrent, fraction } = monthProgress(targetMonth);
  const todayPct = Math.round(fraction * 100);

  const monthTotal = STANDARD_CATEGORIES.reduce((sum, cat) => sum + categoryTotals[cat], 0);
  const filtering = selectedCategory !== 'all';

  return (
    <section className="paper-page p-5 pl-9 sm:p-8 sm:pl-12 min-w-0" aria-label="各類別花費">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-bold text-lg text-ink">各類別</h3>
        {filtering ? (
          <button onClick={() => onCategoryClick(selectedCategory)} className="min-h-11 -my-3 text-sm font-bold text-primary hover:underline">
            顯示全部明細
          </button>
        ) : (
          <span className="text-xs text-ink-muted">{customCount === 0 ? '參考預算・點類別看明細' : '點類別看明細'}</span>
        )}
      </div>

      <ul className="mt-3">
        {STANDARD_CATEGORIES.map((cat) => {
          const spent = categoryTotals[cat];
          const Icon = categoryIcon(cat);
          const { amount: budget, isCustom } = categoryBudgets[cat];
          const rawPct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
          const isOver = spent > budget;
          const share = monthTotal > 0 ? Math.round((spent / monthTotal) * 100) : 0;
          const selected = selectedCategory === cat;

          return (
            <li key={cat} className={filtering && !selected ? 'opacity-45' : ''}>
              <button
                onClick={() => onCategoryClick(cat)}
                aria-pressed={selected}
                className={`w-full text-left py-3 border-b border-line transition-colors hover:bg-surface-hover/60 active:scale-[0.99] ${selected ? 'bg-surface-hover/80' : ''}`}
              >
                <span className="flex items-baseline gap-2 min-w-0">
                  <Icon className="w-4 h-4 self-center shrink-0" style={{ color: categoryTextColor(cat) }} aria-hidden="true" />
                  <span className="font-bold text-base text-ink shrink-0">{cat}</span>
                  {!isCustom && customCount > 0 && <span className="text-xs text-ink-muted shrink-0">參考</span>}
                  <span className="flex-1 min-w-4 border-b-[1.5px] border-dotted border-line-strong -translate-y-1" aria-hidden="true" />
                  <span className="text-ink-muted text-sm whitespace-nowrap">
                    <span className="tabular-nums tracking-tight text-base font-semibold text-ink">{fmt(spent)}</span>
                    {' / '}<span className="tabular-nums tracking-tight">{fmt(budget)}</span>
                  </span>
                </span>

                {/* Thin bar with a tick where an even pace would be today */}
                <span className="relative block mt-2 h-1.5 rounded-full bg-line">
                  <span
                    className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none ${isOver ? 'bg-bad' : ''}`}
                    style={{ width: `${Math.min(rawPct, 100)}%`, backgroundColor: isOver ? undefined : categoryColor(cat) }}
                  />
                  {isCurrent && (
                    <span className="absolute -inset-y-1 w-0.5 -ml-px bg-ink" style={{ left: `${todayPct}%` }} aria-hidden="true" />
                  )}
                </span>

                <span className="mt-1.5 flex justify-between text-xs text-ink-muted">
                  <span>占本月 {share}%</span>
                  <span className={isOver ? 'text-bad font-bold' : ''}>{isOver ? `超支 ${rawPct - 100}%` : `用了 ${rawPct}%`}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {isCurrent && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
          <span className="w-0.5 h-3 bg-ink" aria-hidden="true" />
          直線＝今天應到的位置（本月已過 {todayPct}%）
        </p>
      )}

      {/* 本月洞察：由當月明細即時算出 */}
      <h3 className="mt-7 flex items-center gap-2 font-bold text-lg text-ink">
        <Lightbulb className="w-4 h-4 text-warn" aria-hidden="true" />
        本月提醒
      </h3>
      {insights.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted leading-relaxed">這個月還沒有紀錄，記幾筆之後這裡會出現分析。</p>
      ) : (
        <ul className="mt-1">
          {insights.map(({ id, tone, text, amount, suffix }) => {
            const { Icon, className } = INSIGHT_ICON[tone];
            return (
              <li key={id} className="flex items-start gap-2.5 py-2.5 border-b border-line last:border-0">
                <Icon className={`w-4 h-4 mt-1 shrink-0 ${className}`} aria-hidden="true" />
                <p className="text-[15px] text-ink leading-relaxed">
                  {text}
                  {amount !== undefined && <span className="font-semibold tracking-tight tabular-nums">NT$ {fmt(amount)}</span>}
                  {suffix}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
