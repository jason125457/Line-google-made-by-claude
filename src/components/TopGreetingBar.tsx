import React from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { DataSource } from '../types/finance';
import { formatRelativeTime } from '../utils/dateUtils';
import { useNow } from '../hooks/useNow';

const STALE_AFTER_MS = 6 * 60 * 60 * 1000;

interface TopGreetingBarProps {
  selectedMonth: string;
  availableMonths: string[]; // newest first
  onSelectMonth: (month: string) => void;
  isSyncing: boolean;
  onRefresh: () => void;
  showMonthSelector?: boolean;
  dataSource: DataSource;
  lastSyncAt?: string;
  lastSyncTime?: string;
  syncError: string | null;
  hideAmounts: boolean;
  onToggleHideAmounts: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const iconButton =
  'min-h-11 min-w-11 flex items-center justify-center rounded-full border border-line-strong bg-surface text-ink-muted hover:text-ink hover:bg-surface-hover active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100 transition-colors';

/**
 * Page header: ‹ month › (the month name itself opens the full list, incl. 全部月份),
 * sync status, privacy and sync buttons. No greeting (DESIGN.md §2.4).
 */
export const TopGreetingBar: React.FC<TopGreetingBarProps> = ({
  selectedMonth,
  availableMonths,
  onSelectMonth,
  isSyncing,
  onRefresh,
  showMonthSelector = true,
  dataSource,
  lastSyncAt,
  lastSyncTime,
  syncError,
  hideAmounts,
  onToggleHideAmounts,
  theme,
  onToggleTheme,
}) => {
  const now = useNow();
  const relative = formatRelativeTime(lastSyncAt, now) || lastSyncTime || '';
  const isStale = !!lastSyncAt && now.getTime() - new Date(lastSyncAt).getTime() > STALE_AFTER_MS;
  const syncStatus = isSyncing
    ? { text: '正在同步…', tone: 'text-ink-muted' }
    : dataSource === 'demo'
      ? { text: '示範資料', tone: 'text-ink-muted' }
      : syncError && dataSource !== 'cloud'
        ? { text: relative ? `同步失敗・顯示${relative}的資料` : '同步失敗', tone: 'text-bad' }
        : relative
          ? { text: `${relative}同步${isStale ? '・可能不是最新' : ''}`, tone: isStale ? 'text-warn' : 'text-ink-muted' }
          : { text: '尚未同步', tone: 'text-ink-muted' };

  const idx = availableMonths.indexOf(selectedMonth);
  const older = idx >= 0 ? availableMonths[idx + 1] : undefined;
  const newer = idx > 0 ? availableMonths[idx - 1] : undefined;
  const label = (m: string) => (m ? `${m.slice(0, 4)} 年 ${parseInt(m.slice(5), 10)} 月` : '全部月份');

  return (
    <header className="flex items-center justify-between gap-3 min-w-0">
      <div className="min-w-0">
        {showMonthSelector ? (
          <div className="flex items-center -ml-2">
            <button onClick={() => older && onSelectMonth(older)} disabled={!older} className={`${iconButton} border-transparent bg-transparent`} aria-label="上個月">
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            {/* The visible title is the label; an invisible select on top makes the whole title tappable. */}
            <label className="relative min-h-11 flex items-center px-1 cursor-pointer">
              <span className="font-bold text-xl sm:text-2xl text-ink whitespace-nowrap">{label(selectedMonth)}</span>
              <select
                value={selectedMonth}
                onChange={e => onSelectMonth(e.target.value)}
                aria-label="選擇月份"
                className="absolute inset-0 w-full opacity-0 cursor-pointer text-base"
              >
                <option value="">全部月份</option>
                {availableMonths.map(m => <option key={m} value={m}>{label(m)}</option>)}
              </select>
            </label>
            <button onClick={() => newer && onSelectMonth(newer)} disabled={!newer} className={`${iconButton} border-transparent bg-transparent`} aria-label="下個月">
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <p className="font-bold text-xl text-ink lg:hidden">記帳本</p>
        )}
        <p className={`text-xs ${showMonthSelector ? 'pl-1' : ''} ${syncStatus.tone}`} role="status">{syncStatus.text}</p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Privacy mode: blurs every amount on every page (remembered on this device) */}
        <button
          onClick={onToggleHideAmounts}
          aria-pressed={hideAmounts}
          aria-label="隱藏金額"
          title={hideAmounts ? '顯示金額' : '隱藏金額'}
          className={hideAmounts ? `${iconButton} !bg-ink !text-surface !border-ink` : iconButton}
        >
          {hideAmounts ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
        </button>
        <button
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? '切換成淺色' : '切換成深色'}
          title={theme === 'dark' ? '切換成淺色' : '切換成深色'}
          className={iconButton}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
        </button>
        <button onClick={onRefresh} disabled={isSyncing} aria-label="重新同步 Google 試算表" title="重新同步 Google 試算表" className={iconButton}>
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
};
