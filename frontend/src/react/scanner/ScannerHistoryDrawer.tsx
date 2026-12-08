import React from 'react';
import { History, Download, Trash2, Search, X, Copy } from 'lucide-react';
import { getHistoryTagLabel } from './scannerUtils';
import type { QRScannerEngine } from './useQRScannerEngine';

export function ScannerHistoryDrawer({ engine }: { engine: QRScannerEngine }) {
  const {
    t,
    showHistory,
    setShowHistory,
    scanHistory,
    filteredHistory,
    historySearch,
    setHistorySearch,
    exportHistoryCsv,
    exportHistoryTxt,
    clearHistory,
    restoreFromHistory,
    deleteHistoryItem,
    copyToClipboard,
    getHistoryItemTitle,
  } = engine;

  if (!showHistory) return null;

  return (
          <div id="scan-history-drawer" className="border-b border-outline-variant bg-surface-bright px-4 sm:px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
                {t('scanner.recentDecodes')}
                {scanHistory.length > 0 && ` · ${scanHistory.length}`}
              </span>

              <div className="flex flex-wrap items-center gap-3">
                {scanHistory.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={exportHistoryCsv}
                      className="inline-flex items-center gap-1 text-xs font-medium text-on-surface hover:underline cursor-pointer"
                    >
                      <Download size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>{t('scanner.exportCsv')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportHistoryTxt}
                      className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant hover:text-on-surface hover:underline cursor-pointer"
                    >
                      <span>{t('scanner.exportTxt')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer"
                    >
                      <Trash2 size={12} strokeWidth={1.75} aria-hidden="true" />
                      <span>{t('scanner.clearAll')}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  aria-label={t('scanner.closeHistory')}
                  title={t('scanner.closeHistory')}
                  className="p-1 rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                >
                  <X size={15} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {scanHistory.length > 3 && (
              <div className="relative mb-2.5">
                <Search
                  size={13}
                  strokeWidth={1.75}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder={t('scanner.searchHistoryPlaceholder')}
                  aria-label={t('scanner.searchHistoryPlaceholder')}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-container-lowest border border-outline-variant rounded-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                />
              </div>
            )}

            {scanHistory.length === 0 ? (
              <p className="py-4 text-center text-xs text-on-surface-variant">
                {t('scanner.noHistory')}
              </p>
            ) : filteredHistory.length === 0 ? (
              <p className="py-4 text-center text-xs text-on-surface-variant">
                {t('scanner.noMatchingHistory')}
              </p>
            ) : (
              <ul className="bg-surface-container-lowest border border-outline-variant rounded-md divide-y divide-outline-variant max-h-60 overflow-y-auto custom-scrollbar">
                {filteredHistory.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 px-3 py-2.5 hover:bg-surface-bright transition-colors">
                    <button
                      type="button"
                      onClick={() => restoreFromHistory(item)}
                      title={t('scanner.aria.restoreItemAria')}
                      className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] rounded-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-surface-bright border border-outline-variant text-on-surface-variant shrink-0">
                          {getHistoryTagLabel(item.type, item.format, item.isJson)}
                        </span>
                        <span className="text-xs font-medium text-on-surface truncate">
                          {getHistoryItemTitle(item, t)}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-on-surface-variant truncate mt-0.5">
                        {item.raw}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyToClipboard(item.raw, t('scanner.toasts.itemCopiedFromHistory'))}
                        title={t('scanner.aria.copyItemAria')}
                        aria-label={t('scanner.aria.copyItemAria')}
                        className="p-1.5 rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                      >
                        <Copy size={13} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteHistoryItem(item.id)}
                        title={t('scanner.aria.deleteItemAria')}
                        aria-label={t('scanner.aria.deleteItemAria')}
                        className="p-1.5 rounded-sm text-on-surface-variant hover:text-red-700 hover:bg-surface-container transition-colors cursor-pointer"
                      >
                        <Trash2 size={13} strokeWidth={1.75} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
  );
}
