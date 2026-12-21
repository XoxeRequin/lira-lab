import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Download, FileCode2, FolderArchive } from 'lucide-react';
import { LIRA_LOGO_DATA_URI } from '../assets/embeddedAssets';
import {
  CustomSheetSizeId,
  EDITOR_MODES,
  EditorMode,
  getSheetDimensions,
  Orientation,
  PolaroidBulkExportProgress,
} from '../types/layout';

interface HeaderProps {
  mode: EditorMode;
  onSelectMode: (mode: EditorMode) => void;
  orientation: Orientation;
  customSheetId?: CustomSheetSizeId;
  isPolaroidBulk?: boolean;
  bulkCount?: number;
  bulkExportProgress?: PolaroidBulkExportProgress | null;
  onExportJpeg: () => void;
  onDownloadOfflineHtml: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  mode,
  onSelectMode,
  orientation,
  customSheetId,
  isPolaroidBulk = false,
  bulkCount = 0,
  bulkExportProgress = null,
  onExportJpeg,
  onDownloadOfflineHtml,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const dims = getSheetDimensions(mode, orientation, customSheetId);
  const dimPx = `${dims.w} × ${dims.h} px`;
  const dimCm = dims.cmLabel;
  const activeMode = EDITOR_MODES.find((m) => m.id === mode) ?? EDITOR_MODES[0];

  const openMenu = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setMenuOpen(true);
  };

  const scheduleClose = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setMenuOpen(false);
    }, 120);
  };

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  return (
    <header className="h-16 shrink-0 border-b border-[#232832] bg-[#101318] px-4 lg:px-6 flex items-center justify-between gap-4 relative z-30">
      {/* Zone 1: Hardcoded Lira Fotografias Logo + Hover/Click Mode Dropdown */}
      <div className="flex items-center gap-3 shrink-0 min-w-0">
        <div className="h-11 px-2.5 py-1 rounded-lg bg-[#161B23]/80 border border-white/8 flex items-center shadow-[0_2px_10px_rgba(0,0,0,0.45)] shrink-0">
          <img
            src={LIRA_LOGO_DATA_URI}
            alt="Lira Fotografias"
            referrerPolicy="no-referrer"
            className="h-8 w-auto max-w-[200px] object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)]"
          />
        </div>

        {/* Mode Selector Dropdown (opens on hover, click, or keyboard) */}
        <div
          ref={dropdownRef}
          className="relative"
          onMouseEnter={openMenu}
          onMouseLeave={scheduleClose}
        >
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={openMenu}
            className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              menuOpen
                ? 'bg-[#1D222C] border-amber-500/60 text-zinc-100'
                : 'bg-[#161B23] hover:bg-[#1D222C] border-[#2A303D] text-zinc-200'
            }`}
          >
            <span className="text-amber-400">Modo:</span>
            <span>{activeMode.label}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
                menuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Selecionar modo de montagem"
              className="absolute left-0 top-full pt-1.5 w-76 z-50"
            >
              <div className="rounded-lg bg-[#141820] border border-[#2C3340] shadow-[0_18px_45px_rgba(0,0,0,0.75)] py-1.5">
                {EDITOR_MODES.map((item) => {
                  const selected = item.id === mode;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        onSelectMode(item.id);
                        setMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between gap-2.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-amber-500/12 text-zinc-100'
                          : 'text-zinc-200 hover:bg-[#1C212C]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold flex items-center gap-2">
                          <span className={selected ? 'text-amber-300' : 'text-zinc-100'}>
                            {item.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                          {item.description}
                        </p>
                      </div>
                      {selected && (
                        <Check className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Zone 2: Clean unboxed spec summary */}
      <div className="hidden xl:flex items-center gap-2.5 text-xs text-zinc-400 font-mono tabular-nums whitespace-nowrap">
        <span className="text-zinc-200 font-medium">
          {isPolaroidBulk
            ? `${activeMode.shortLabel} Lote (${bulkCount})`
            : activeMode.shortLabel}
        </span>
        <span aria-hidden="true">·</span>
        <span>{dimCm}</span>
        <span aria-hidden="true">·</span>
        <span className="text-amber-400 font-medium">300 ppcm</span>
        <span aria-hidden="true">·</span>
        <span>{dimPx}</span>
      </div>

      {/* Zone 3: Actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onDownloadOfflineHtml}
          title="Baixar versão completa em arquivo HTML único para usar offline no laboratório"
          className="hidden sm:inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-200 bg-[#1A1E26] hover:bg-[#232834] border border-[#2A303D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <FileCode2 className="w-4 h-4 text-zinc-400" />
          <span>HTML Único Offline</span>
        </button>

        <button
          type="button"
          onClick={onExportJpeg}
          disabled={Boolean(bulkExportProgress)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 disabled:opacity-70 disabled:cursor-wait rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          {isPolaroidBulk ? (
            <>
              <FolderArchive className="w-4 h-4" />
              <span>
                {bulkExportProgress
                  ? bulkExportProgress.phase === 'fonts'
                    ? 'Carregando fontes...'
                    : bulkExportProgress.phase === 'zipping'
                      ? `Compactando ZIP (${bulkExportProgress.total})...`
                      : `Gerando JPEG ${bulkExportProgress.current}/${bulkExportProgress.total}...`
                  : `Exportar Lote (.ZIP) — 300 ppcm`}
              </span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Exportar JPEG 300 ppcm (Qualidade Máxima)</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
