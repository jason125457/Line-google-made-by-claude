import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { Transaction } from '../types/finance';
import { STANDARD_CATEGORIES } from '../constants/categories';
import { categoryIcon } from '../constants/categoryIcons';
import { formatShortDateTime } from '../utils/dateUtils';
import { categoryColor, categoryTextColor, categoryTint } from '../theme/tokens';

interface TransactionListProps {
  transactions: Transaction[];
  selectedMonth?: string;
  onClearMonth?: () => void;
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  sortBy?: string;
  onSortChange?: (sort: string) => void;
  onlyBigExpenses?: boolean;
  onToggleBigExpenses?: () => void;
}

const WEEKDAY = ['日', '一', '二', '三', '四', '五', '六'];
const fmt = (n: number) => Math.round(n).toLocaleString();
const BIG = 1000;

const control =
  'min-h-11 px-3 bg-surface border border-line-strong rounded-full text-sm text-ink outline-none focus:border-primary transition-colors';

/** The day a record belongs to, e.g. 12/04（五）. */
function dayLabel(t: Transaction, withYear: boolean) {
  const d = new Date(`${t.date.slice(0, 10)}T00:00:00`);
  const md = `${d.getMonth() + 1}/${d.getDate()}`;
  return isNaN(d.getTime()) ? t.date.slice(0, 10) : `${withYear ? `${d.getFullYear()}/` : ''}${md}（${WEEKDAY[d.getDay()]}）`;
}
const timeOf = (t: Transaction) => formatShortDateTime(t.date).split(' ')[1] ?? '';

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  selectedMonth = '',
  onClearMonth,
  selectedCategory = 'all',
  onCategoryChange,
  searchQuery = '',
  onSearchChange,
  sortBy = 'date-desc',
  onSortChange,
  onlyBigExpenses = false,
  onToggleBigExpenses,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => window.matchMedia('(max-width: 639px)').matches ? 8 : 12);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 639px)');
    const updatePageSize = () => setPageSize(media.matches ? 8 : 12);
    updatePageSize();
    media.addEventListener('change', updatePageSize);
    return () => media.removeEventListener('change', updatePageSize);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMonth, selectedCategory, onlyBigExpenses, searchQuery, sortBy]);

  // A keyword search covers every month (see App).
  const isSearching = searchQuery.trim() !== '';
  const showYear = useMemo(() => new Set(transactions.map(t => t.month)).size > 1, [transactions]);
  const total = useMemo(() => transactions.reduce((s, t) => s + t.amount, 0), [transactions]);

  const totalPages = Math.ceil(transactions.length / pageSize) || 1;
  const page = Math.min(currentPage, totalPages);
  const records = transactions.slice((page - 1) * pageSize, page * pageSize);

  const scope = isSearching
    ? '搜尋全部月份'
    : selectedMonth ? `${parseInt(selectedMonth.slice(5), 10)} 月` : '全部月份';
  const hasFilter = selectedCategory !== 'all' || onlyBigExpenses || isSearching;
  const clearAll = () => {
    onCategoryChange?.('all');
    onSearchChange?.('');
    if (onlyBigExpenses) onToggleBigExpenses?.();
  };

  /* ---------- header + controls (shared) ---------- */
  const header = (
    <>
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h3 className="font-bold text-lg text-ink">
          明細
          <span className="ml-2 text-sm font-normal text-ink-muted">
            {scope}・{transactions.length} 筆・共 <span className="tabular-nums tracking-tight">NT$ {fmt(total)}</span>
          </span>
        </h3>
        {hasFilter && (
          <button onClick={clearAll} className="min-h-11 -my-3 text-sm font-bold text-primary hover:underline">清除篩選</button>
        )}
      </div>

      <div className="mt-3 flex flex-col sm:flex-row gap-2">
        {onSearchChange && (
          <label className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              placeholder="搜尋項目或金額（全部月份）"
              aria-label="搜尋交易項目、類別或金額"
              className={`${control} w-full pl-10 text-base sm:text-sm placeholder:text-ink-muted`}
            />
            {isSearching && (
              <button onClick={() => onSearchChange('')} className="absolute right-1 top-1/2 -translate-y-1/2 min-w-11 min-h-11 flex items-center justify-center text-ink-muted" aria-label="清除搜尋">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </label>
        )}
        <div className="flex gap-2">
          {onSortChange && (
            <select value={sortBy} onChange={e => onSortChange(e.target.value)} aria-label="交易排序方式" className={`${control} flex-1 sm:flex-none font-bold`}>
              <option value="date-desc">新到舊</option>
              <option value="date-asc">舊到新</option>
              <option value="amount-desc">金額大到小</option>
              <option value="amount-asc">金額小到大</option>
            </select>
          )}
          {onToggleBigExpenses && (
            <button
              onClick={onToggleBigExpenses}
              aria-pressed={onlyBigExpenses}
              className={`${control} shrink-0 font-bold ${onlyBigExpenses ? '!bg-ink !text-surface !border-ink' : ''}`}
              title="只看單筆 NT$ 1,000 以上"
            >
              大額
            </button>
          )}
        </div>
      </div>

      {onCategoryChange && (
        <div className="mt-3 -mx-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="篩選交易類別">
          {['all', ...STANDARD_CATEGORIES].map(c => {
            const on = selectedCategory === c;
            return (
              <button
                key={c}
                onClick={() => onCategoryChange(c)}
                aria-pressed={on}
                className={`min-h-11 px-4 rounded-full border text-sm font-bold shrink-0 transition-colors ${on ? 'border-ink bg-ink text-surface' : 'border-line-strong text-ink-muted hover:text-ink'}`}
              >
                {c !== 'all' && <span className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle" style={{ backgroundColor: categoryColor(c) }} aria-hidden="true" />}
                {c === 'all' ? '全部' : c}
              </button>
            );
          })}
        </div>
      )}
    </>
  );

  /* ---------- rows ---------- */
  const amount = (t: Transaction, cls = 'text-base') => (
    <span className={`tabular-nums tracking-tight whitespace-nowrap font-semibold text-ink ${cls}`}>
      {t.amount >= BIG && <span className="mr-1.5 align-middle text-xs font-bold text-warn">大額</span>}
      NT$ {fmt(t.amount)}
    </span>
  );

  // Each record: category icon in a tinted circle, item, date and category, amount.
  const rows = (
    <ul className="mt-2">
      {records.map(t => {
        const Icon = categoryIcon(t.category);
        return (
          <li key={t.id} className="flex items-center gap-3 py-3 border-b border-line">
            <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ color: categoryTextColor(t.category), backgroundColor: categoryTint(t.category) }}>
              <Icon className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-base text-ink truncate">{t.item}</span>
              <span className="block text-xs text-ink-muted">{dayLabel(t, showYear)}{timeOf(t) && ` ${timeOf(t)}`}・{t.category}</span>
            </span>
            {amount(t)}
          </li>
        );
      })}
    </ul>
  );

  return (
    <section className="paper-page p-5 pl-9 sm:p-8 sm:pl-12 min-w-0" aria-label="明細">
      {header}

      {records.length > 0 ? (
        rows
      ) : (
        <div className="py-12 text-center text-sm text-ink-muted space-y-2">
          <p>{isSearching ? `找不到「${searchQuery}」` : '這段期間沒有紀錄'}</p>
          {hasFilter && <button onClick={clearAll} className="min-h-11 font-bold text-primary hover:underline">清除篩選</button>}
          {!hasFilter && selectedMonth && onClearMonth && (
            <button onClick={onClearMonth} className="min-h-11 font-bold text-primary hover:underline">看全部月份</button>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-ink-muted">
          <span>第 {page} / {totalPages} 頁</span>
          <div className="flex gap-2">
            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={page === 1} className="min-w-11 min-h-11 rounded-full border border-line-strong flex items-center justify-center hover:bg-surface-hover disabled:opacity-40" aria-label="上一頁">
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="min-w-11 min-h-11 rounded-full border border-line-strong flex items-center justify-center hover:bg-surface-hover disabled:opacity-40" aria-label="下一頁">
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
