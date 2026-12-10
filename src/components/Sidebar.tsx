import React from 'react';
import { Cloud, RefreshCw } from 'lucide-react';
import { DataSource } from '../types/finance';
import { AppTab, NAV_ITEMS } from '../constants/navigation';
import { formatRelativeTime } from '../utils/dateUtils';
import { useNow } from '../hooks/useNow';

interface SidebarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  dataSource: DataSource;
  isSyncing: boolean;
  onRefresh: () => void;
  onOpenSyncModal: () => void;
  lastSyncTime?: string;
  lastSyncAt?: string;
  syncError?: string | null;
}

/** Desktop-only navigation (lg+). Phones and tablets use BottomNav instead. */
export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  dataSource,
  isSyncing,
  onRefresh,
  onOpenSyncModal,
  lastSyncTime,
  lastSyncAt,
  syncError,
}) => {
  const now = useNow();
  const syncLabel = formatRelativeTime(lastSyncAt, now) || lastSyncTime || '';

  const statusMeta = {
    cloud: { label: '已連線 Google 試算表', dot: 'bg-good', description: syncLabel ? `上次同步：${syncLabel}` : '已與 LINE 記帳資料連線' },
    cache: { label: '顯示上次的資料', dot: 'bg-warn', description: syncLabel ? `上次成功：${syncLabel}` : '目前顯示上次保存的資料' },
    error: { label: '同步失敗', dot: 'bg-bad', description: syncError || '請檢查連線設定' },
    demo: { label: '示範資料', dot: 'bg-warn', description: '連線試算表後顯示你的記帳' },
  }[dataSource];

  const item = (active: boolean) =>
    `w-full min-h-11 flex items-center gap-3 px-3.5 rounded-full text-sm transition-colors active:scale-[0.98] ${
      active ? 'bg-surface-hover text-ink font-bold' : 'text-ink-muted hover:text-ink hover:bg-surface-hover'
    }`;

  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-30 bg-surface border-r border-line-strong select-none">
      <div className="px-7 pt-8 pb-6">
        <p className="font-serif font-bold text-2xl text-ink tracking-wide">記帳本</p>
      </div>

      <nav aria-label="主要導覽" className="flex-1 px-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ tab, label, icon: Icon }) => (
          <button
            key={tab}
            onClick={() => onSelectTab(tab)}
            aria-current={activeTab === tab ? 'page' : undefined}
            className={item(activeTab === tab)}
          >
            <Icon className={`w-4 h-4 shrink-0 ${activeTab === tab ? 'text-primary' : ''}`} aria-hidden="true" />
            <span className="flex-1 text-left">{label}</span>
          </button>
        ))}
        <button onClick={onOpenSyncModal} className={`${item(false)} mt-4`}>
          <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="flex-1 text-left">雲端連線設定</span>
        </button>
      </nav>

      <div className="m-4 pt-4 border-t border-line space-y-2">
        <p className="flex items-center gap-2 text-sm font-bold text-ink">
          <span className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dot}`} aria-hidden="true" />
          {statusMeta.label}
        </p>
        <p className="text-xs text-ink-muted truncate" title={statusMeta.description}>{statusMeta.description}</p>
        <button
          onClick={dataSource === 'demo' ? onOpenSyncModal : onRefresh}
          disabled={isSyncing}
          className="w-full min-h-11 flex items-center justify-center gap-2 rounded-full border border-line-strong text-sm font-bold text-ink hover:bg-surface-hover active:scale-[0.98] disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
          {isSyncing ? '同步中…' : dataSource === 'demo' ? '設定雲端連線' : '重新同步'}
        </button>
      </div>
    </aside>
  );
};
