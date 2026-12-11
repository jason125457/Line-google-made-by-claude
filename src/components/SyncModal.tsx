import React, { useEffect, useRef, useState } from 'react';
import { X, ShieldCheck, Link2, Key, CheckCircle2, AlertCircle, Loader2, RotateCcw, Search } from 'lucide-react';
import { GasConfig } from '../types/finance';
import { fetchFromGas } from '../utils/gasApi';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: GasConfig;
  onSave: (newConfig: GasConfig) => Promise<boolean>;
  onResetToLocal: () => void;
}

export const SyncModal: React.FC<SyncModalProps> = ({
  isOpen,
  onClose,
  config,
  onSave,
  onResetToLocal
}) => {
  const [url, setUrl] = useState(config.webAppUrl || '');
  const [token, setToken] = useState(config.secretToken || '');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setUrl(config.webAppUrl || '');
    setToken(config.secretToken || '');
    setTestResult(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => closeButtonRef.current?.focus(), 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    if (!url.trim()) {
      setTestResult({ success: false, message: '請輸入 Google Apps Script 網頁應用程式 URL' });
      return;
    }
    setIsTesting(true);
    setTestResult(null);

    const res = await fetchFromGas(url.trim(), token.trim());
    setIsTesting(false);

    if (res.success) {
      const detailCount = res.details?.length || 0;
      const summaryCount = res.summary?.length || 0;
      setTestResult({
        success: true,
        message: `連線成功！已成功擷取 ${detailCount} 筆明細、${summaryCount} 個月份彙總資料。`
      });
    } else {
      setTestResult({
        success: false,
        message: res.message || '連線失敗，請檢查網址或金鑰。'
      });
    }
  };

  const handleSaveAndSync = async () => {
    setIsSaving(true);
    const success = await onSave({
      webAppUrl: url.trim(),
      secretToken: token.trim(),
      lastSyncTime: new Date().toLocaleString('zh-TW')
    });
    setIsSaving(false);
    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))] bg-black/50 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sync-modal-title"
        className="bg-surface rounded-lg max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-line-strong space-y-5 relative my-auto"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          ref={closeButtonRef}
          className="absolute right-4 top-4 w-11 h-11 flex items-center justify-center text-ink-muted hover:text-ink rounded-full hover:bg-surface-hover transition-colors"
          aria-label="關閉連線設定"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start space-x-3">
          <div className="w-10 h-10 rounded-full bg-surface-hover text-primary flex items-center justify-center shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h3 id="sync-modal-title" className="text-lg font-bold text-ink pr-10">Google 試算表連線設定</h3>
            <p className="text-xs text-ink-muted">
              連線至您的 Google Apps Script Web App，載入 LINE Bot 記帳資料
            </p>
          </div>
        </div>

        {/* Form Inputs */}
        <div className="space-y-4 text-sm">
          {/* Web App URL */}
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-primary" />
              網頁應用程式 URL (Web App URL)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setTestResult(null);
              }}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              autoComplete="off"
              spellCheck={false}
              className="w-full px-3.5 py-2.5 bg-surface border border-line-strong rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-xs font-mono transition-colors placeholder:text-ink-subtle"
            />
          </div>

          {/* Secret Token */}
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-primary" />
              專屬防盜密鑰 (API_SECRET_TOKEN)
            </label>
            <input
              type="password"
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                setTestResult(null);
              }}
              placeholder="您在「指令碼屬性」設定的暗號密碼"
              autoComplete="off"
              spellCheck={false}
              className="w-full px-3.5 py-2.5 bg-surface border border-line-strong rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-xs font-mono transition-colors placeholder:text-ink-subtle"
            />
          </div>

          {/* Test connection action */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting || !url.trim()}
              className="inline-flex items-center space-x-1.5 min-h-11 sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-surface-hover hover:bg-line text-ink transition-colors disabled:opacity-50"
            >
              {isTesting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  <span>測試連線中...</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>測試連線</span>
                </>
              )}
            </button>
            {config.lastSyncTime && (
              <span className="text-xs text-ink-muted">上次同步：{config.lastSyncTime}</span>
            )}
          </div>

          {/* Test Result Box */}
          {testResult && (
            <div
              className={`p-3 rounded-xl text-xs flex items-start space-x-2 ${
                testResult.success
                  ? 'bg-good-tint text-good border border-good/30'
                  : 'bg-bad-tint text-bad border border-bad/30'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-good shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-bad shrink-0 mt-0.5" />
              )}
              <p className="leading-relaxed">{testResult.message}</p>
            </div>
          )}

          {/* Security Notice */}
          <div className="p-3 bg-surface-hover rounded-xl border border-line flex items-start space-x-2 text-xs text-ink-muted leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p>
              <strong>資料說明：</strong>網址與金鑰只保存在這台裝置的瀏覽器，連線時會透過 HTTPS 傳送到您指定的 Google Apps Script，不會儲存在本站伺服器。
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-line">
          <button
            type="button"
            onClick={() => {
              onResetToLocal();
              onClose();
            }}
            className="min-h-11 sm:min-h-0 text-xs text-ink-muted hover:text-ink font-medium flex items-center justify-center sm:justify-start gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            切換回 Demo 示範資料
          </button>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 text-xs font-semibold text-ink-muted hover:bg-surface-hover rounded-xl transition-colors"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleSaveAndSync}
              disabled={isSaving || !url.trim()}
              className="min-h-11 px-4 py-2 text-xs font-semibold text-surface bg-primary hover:bg-primary-strong rounded-xl shadow-sm transition-colors disabled:opacity-50"
            >
              {isSaving ? '同步儲存中...' : '儲存並同步'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
