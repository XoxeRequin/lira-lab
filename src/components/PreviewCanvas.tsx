import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crop,
  Download,
  Eye,
  FolderArchive,
  Maximize2,
  Move,
  Plus,
  RotateCw,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ChaveiroBulkItem,
  EditorMode,
  getModeGridSpec,
  getSheetDimensions,
  LayoutConfig,
  MontagemPhotoItem,
  PolaroidBulkExportProgress,
  PolaroidBulkItem,
  PPCM,
  SHEET_PORTRAIT_H,
  SHEET_PORTRAIT_W,
  ZoomMode,
} from '../types/layout';
import {
  buildBulkItemLayoutConfig,
  clientToSheetCoords,
  computeBolaNatalMetrics,
  computeCustomLayoutMetrics,
  computeMontagemLayoutMetrics,
  computeSheetGeometry,
  formatBytes,
  getClampedPrintScalePercent,
  renderSheetToCanvas,
} from '../utils/canvasRenderer';
import { ensureGoogleFontLoaded } from '../utils/googleFonts';

export interface LastExportInfo {
  filename: string;
  bytes: number;
  width: number;
  height: number;
  count?: number;
}

const VIEWPORT_FIT_PADDING = 48;
const VIEWPORT_MAX_ZOOM = 4;

function computeViewportFitZoom(vpW: number, vpH: number, cW: number, cH: number): number {
  if (vpW <= 0 || vpH <= 0 || cW <= 0 || cH <= 0) return 0.2;
  const availW = Math.max(40, vpW - VIEWPORT_FIT_PADDING);
  const availH = Math.max(40, vpH - VIEWPORT_FIT_PADDING);
  return Math.max(0.05, Math.min(VIEWPORT_MAX_ZOOM, Math.min(availW / cW, availH / cH)));
}

function clampViewportPan(
  rawPan: { x: number; y: number },
  zoom: number,
  vpW: number,
  vpH: number,
  cW: number,
  cH: number
): { x: number; y: number } {
  const scaledW = cW * zoom;
  const scaledH = cH * zoom;
  let x = rawPan.x;
  let y = rawPan.y;

  if (scaledW <= vpW) {
    x = (vpW - scaledW) / 2;
  } else {
    const padX = Math.min(vpW * 0.15, 60);
    x = Math.max(vpW - scaledW - padX, Math.min(padX, rawPan.x));
  }

  if (scaledH <= vpH) {
    y = (vpH - scaledH) / 2;
  } else {
    const padY = Math.min(vpH * 0.15, 60);
    y = Math.max(vpH - scaledH - padY, Math.min(padY, rawPan.y));
  }

  return { x, y };
}

interface PolaroidBulkCardProps {
  mode: 'polaroid' | 'bola_natal';
  item: PolaroidBulkItem;
  index: number;
  baseConfig: LayoutConfig;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onOpenCrop: (id: string) => void;
  onRemove: (id: string) => void;
}

const PolaroidBulkCard: React.FC<PolaroidBulkCardProps> = React.memo(
  ({ mode, item, index, baseConfig, isSelected, onSelect, onOpenCrop, onRemove }) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [fontRev, setFontRev] = useState(0);

    const isBolaNatal = mode === 'bola_natal';
    const isLandscape = !isBolaNatal && baseConfig.orientation === 'landscape';
    const dims = getSheetDimensions(mode, baseConfig.orientation);
    const bolaMetrics = isBolaNatal
      ? computeBolaNatalMetrics(
          baseConfig.bolaSizeCm,
          baseConfig.bolaGapCm,
          baseConfig.bolaScalePercent
        )
      : null;

    useEffect(() => {
      if (isBolaNatal) return;
      let cancelled = false;
      const weight = item.font === 'Caveat' ? 500 : 400;
      ensureGoogleFontLoaded(item.font, weight)
        .then(() => {
          if (!cancelled) setFontRev((v) => v + 1);
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [isBolaNatal, item.font]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const mergedConfig = isBolaNatal
        ? { ...baseConfig, orientation: 'portrait' as const }
        : buildBulkItemLayoutConfig(baseConfig, item);
      renderSheetToCanvas(canvas, {
        mode,
        config: mergedConfig,
        photoImg: item.sourceImg,
        polaroidCropTransform: {
          zoom: item.cropZoom,
          offset: item.cropOffset,
        },
        calendarImg: null,
        isExport: false,
        renderScale: 0.28,
      });
    }, [mode, isBolaNatal, baseConfig, item, fontRev]);

    useEffect(() => {
      if (isSelected && cardRef.current) {
        cardRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'nearest',
        });
      }
    }, [isSelected]);

    return (
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => onSelect(item.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(item.id);
          }
        }}
        className={`group rounded-xl border p-2.5 transition-all cursor-pointer select-none flex flex-col gap-2 ${
          isSelected
            ? 'bg-[#171C25] border-amber-400 ring-2 ring-amber-400/70 shadow-[0_12px_36px_rgba(245,158,11,0.18)]'
            : 'bg-[#11151C] border-[#232832] hover:border-zinc-500'
        }`}
      >
        {/* Card header */}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                isSelected
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-[#1D232E] text-zinc-300'
              }`}
            >
              #{index + 1}
            </span>
            <span className="text-xs font-medium text-zinc-200 truncate">
              {item.fileName}
            </span>
          </div>

          <button
            type="button"
            title="Remover esta foto do lote"
            aria-label={`Remover ${isBolaNatal ? 'folha' : 'Polaroid'} #${index + 1}`}
            onClick={(e) => {
              e.stopPropagation();
              onRemove(item.id);
            }}
            className="p-1 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scaled 300 ppcm Sheet Preview */}
        <div
          className="relative w-full overflow-hidden rounded-md shadow-lg ring-1 ring-white/10 bg-white"
          style={{
            aspectRatio: isBolaNatal ? '2 / 3' : isLandscape ? '4 / 3' : '3 / 4',
          }}
        >
          <canvas
            ref={canvasRef}
            className="block w-full h-full"
          />

          {baseConfig.guideOpacity > 0 && (
            <svg
              viewBox={
                isBolaNatal
                  ? `0 0 ${SHEET_PORTRAIT_W} ${SHEET_PORTRAIT_H}`
                  : isLandscape
                    ? `0 0 ${dims.svgViewBoxH} ${dims.svgViewBoxW}`
                    : `0 0 ${dims.svgViewBoxW} ${dims.svgViewBoxH}`
              }
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ opacity: baseConfig.guideOpacity / 100 }}
              aria-hidden="true"
            >
              {isBolaNatal && bolaMetrics ? (
                <>
                  <rect
                    x="4"
                    y="4"
                    width={SHEET_PORTRAIT_W - 8}
                    height={SHEET_PORTRAIT_H - 8}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="8"
                  />
                  {[bolaMetrics.y1, bolaMetrics.y2].map((by, bi) => {
                    const cx = bolaMetrics.x + bolaMetrics.sizePx / 2;
                    const cy = by + bolaMetrics.sizePx / 2;
                    const r = bolaMetrics.sizePx / 2;
                    return (
                      <g key={bi}>
                        <rect
                          x={bolaMetrics.x}
                          y={by}
                          width={bolaMetrics.sizePx}
                          height={bolaMetrics.sizePx}
                          fill="rgba(6,182,212,0.10)"
                          stroke="#06B6D4"
                          strokeWidth="6"
                          strokeDasharray="36 22"
                        />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill="rgba(245,158,11,0.08)"
                          stroke="#F59E0B"
                          strokeWidth="10"
                        />
                      </g>
                    );
                  })}
                </>
              ) : (
                <g
                  transform={
                    isLandscape
                      ? `translate(0, ${dims.svgViewBoxW}) rotate(-90)`
                      : undefined
                  }
                >
                  <rect
                    x="0.35"
                    y="0.35"
                    width="254.42"
                    height="339.46"
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="0.7"
                  />
                  <line
                    x1="0"
                    y1="42.52"
                    x2="255.12"
                    y2="42.52"
                    stroke="#F59E0B"
                    strokeWidth="0.7"
                    strokeDasharray="4 2.5"
                  />
                  <rect
                    x="17.01"
                    y="59.53"
                    width="221.1"
                    height="221.1"
                    fill="rgba(6,182,212,0.14)"
                    stroke="#06B6D4"
                    strokeWidth="0.8"
                  />
                  <rect
                    x="17.01"
                    y="286"
                    width="221.1"
                    height="48"
                    fill="rgba(245,158,11,0.10)"
                    stroke="#F59E0B"
                    strokeWidth="0.7"
                    strokeDasharray="3 2"
                  />
                </g>
              )}
            </svg>
          )}
        </div>

        {/* Card Footer: Quick crop button + info */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[11px] text-zinc-400 truncate">
            {isBolaNatal
              ? `2 bolas Ø ${String(Number(baseConfig.bolaSizeCm.toFixed(2))).replace('.', ',')} cm${bolaMetrics ? ` · ${bolaMetrics.sizePx}px` : ''}`
              : item.caption.trim()
                ? item.caption.trim().replace(/\s+/g, ' ')
                : 'Sem legenda'}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(item.id);
              onOpenCrop(item.id);
            }}
            className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
              isSelected
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/50 hover:bg-amber-500/25'
                : 'bg-[#181D26] text-zinc-300 border-[#28303E] hover:border-zinc-500'
            }`}
          >
            <Crop className="w-3 h-3" />
            <span>Recortar / Ajustar 1:1</span>
          </button>
        </div>
      </div>
    );
  }
);

PolaroidBulkCard.displayName = 'PolaroidBulkCard';

interface ChaveiroBulkCardProps {
  item: ChaveiroBulkItem;
  index: number;
  totalCount: number;
  baseConfig: LayoutConfig;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onOpenCrop: (id: string, slot: 'A' | 'B') => void;
  onRemove: (id: string) => void;
}

const ChaveiroBulkCard: React.FC<ChaveiroBulkCardProps> = React.memo(
  ({ item, index, totalCount, baseConfig, isSelected, onSelect, onOpenCrop, onRemove }) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const geom = computeSheetGeometry(
      { ...baseConfig, orientation: 'portrait', clienteChaveiroMode: true },
      '3x4_cliente'
    );

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      renderSheetToCanvas(canvas, {
        mode: '3x4_cliente',
        config: {
          ...baseConfig,
          orientation: 'portrait',
          clienteChaveiroMode: true,
          clienteSwapCounts: item.swapCounts,
        },
        photoImg: item.photoA ? item.photoA.sourceImg : null,
        polaroidCropTransform: item.photoA
          ? { zoom: item.photoA.cropZoom, offset: item.photoA.cropOffset }
          : undefined,
        clientePhotoBImg: item.photoB ? item.photoB.sourceImg : null,
        clientePhotoBTransform: item.photoB
          ? { zoom: item.photoB.cropZoom, offset: item.photoB.cropOffset }
          : undefined,
        clienteSwapCounts: item.swapCounts,
        calendarImg: null,
        isExport: false,
        renderScale: 0.28,
      });
    }, [baseConfig, item]);

    useEffect(() => {
      if (isSelected && cardRef.current) {
        cardRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'nearest',
        });
      }
    }, [isSelected]);

    const countA = item.swapCounts ? 4 : 5;
    const countB = item.swapCounts ? 5 : 4;

    return (
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => onSelect(item.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(item.id);
          }
        }}
        className={`group rounded-xl border p-2.5 transition-all cursor-pointer select-none flex flex-col gap-2 ${
          isSelected
            ? 'bg-[#171C25] border-amber-400 ring-2 ring-amber-400/70 shadow-[0_12px_36px_rgba(245,158,11,0.18)]'
            : 'bg-[#11151C] border-[#232832] hover:border-zinc-500'
        }`}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                isSelected
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-[#1D232E] text-zinc-300'
              }`}
            >
              #{index + 1}
            </span>
            <span className="text-xs font-medium text-zinc-200 truncate">
              {item.photoB ? `Par A (${countA}) + B (${countB})` : `Falta Foto B (${countA}+${countB})`}
            </span>
          </div>

          {totalCount > 1 && (
            <button
              type="button"
              title="Remover esta folha Chaveiro do lote"
              aria-label={`Remover Chaveiro #${index + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                onRemove(item.id);
              }}
              className="p-1 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          className="relative w-full overflow-hidden rounded-md shadow-lg ring-1 ring-white/10 bg-white"
          style={{ aspectRatio: '2 / 3' }}
        >
          <canvas ref={canvasRef} className="block w-full h-full" />

          {baseConfig.guideOpacity > 0 && (
            <svg
              viewBox={`0 0 ${SHEET_PORTRAIT_W} ${SHEET_PORTRAIT_H}`}
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ opacity: baseConfig.guideOpacity / 100 }}
              aria-hidden="true"
            >
              <rect
                x="4"
                y="4"
                width={SHEET_PORTRAIT_W - 8}
                height={SHEET_PORTRAIT_H - 8}
                fill="none"
                stroke="#94A3B8"
                strokeWidth="8"
              />
              {geom.photoRects.map((rect, ri) => (
                <rect
                  key={ri}
                  x={rect.x}
                  y={rect.y}
                  width={rect.w}
                  height={rect.h}
                  fill="rgba(6,182,212,0.10)"
                  stroke="#06B6D4"
                  strokeWidth="6"
                  strokeDasharray="30 18"
                />
              ))}
            </svg>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            type="button"
            disabled={!item.photoA}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(item.id);
              onOpenCrop(item.id, 'A');
            }}
            className="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-md text-[10px] font-medium border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-[#181D26] text-cyan-300 border-cyan-500/35 hover:border-cyan-400"
          >
            <Crop className="w-3 h-3" />
            <span>Recortar A (3:4)</span>
          </button>
          <button
            type="button"
            disabled={!item.photoB}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(item.id);
              onOpenCrop(item.id, 'B');
            }}
            className="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-md text-[10px] font-medium border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-[#181D26] text-amber-300 border-amber-500/35 hover:border-amber-400"
          >
            <Crop className="w-3 h-3" />
            <span>{item.photoB ? 'Recortar B (3:4)' : 'Sem Foto B'}</span>
          </button>
        </div>
      </div>
    );
  }
);

ChaveiroBulkCard.displayName = 'ChaveiroBulkCard';

interface PreviewCanvasProps {
  mode: EditorMode;
  config: LayoutConfig;
  onChangeConfig: (updater: (prev: LayoutConfig) => LayoutConfig) => void;
  photoImg: CanvasImageSource | null;
  polaroidCroppedImg: CanvasImageSource | null;
  clientePhotoBImg?: CanvasImageSource | null;
  clientePhotoBCroppedImg?: CanvasImageSource | null;
  calendarImg: CanvasImageSource | null;
  polaroidBulkItems?: PolaroidBulkItem[];
  selectedBulkId?: string | null;
  onSelectBulkItem?: (id: string) => void;
  onRemoveBulkItem?: (id: string) => void;
  onOpenBulkItemCrop?: (id: string) => void;
  chaveiroBulkItems?: ChaveiroBulkItem[];
  selectedChaveiroBulkId?: string | null;
  onSelectChaveiroBulkItem?: (id: string) => void;
  onRemoveChaveiroBulkItem?: (id: string) => void;
  onOpenChaveiroBulkCrop?: (id: string, slot: 'A' | 'B') => void;
  onAddChaveiroSheet?: () => void;
  onOpenClienteCrop?: (slot: 'A' | 'B') => void;
  customCropTransform?: { zoom: number; offset: { x: number; y: number } } | null;
  onOpenCustomCrop?: () => void;
  montagemItems?: MontagemPhotoItem[];
  montagemBgImg?: CanvasImageSource | null;
  onSelectMontagemFiles?: (files: File[]) => void;
  onOpenMontagemCrop?: (id: string) => void;
  bulkExportProgress?: PolaroidBulkExportProgress | null;
  onSelectPhotoFile: (file: File) => void;
  onSelectPhotoFiles?: (files: File[]) => void;
  onOpenPolaroidCrop: () => void;
  onExportJpeg: () => void;
  lastExport: LastExportInfo | null;
}

export const PreviewCanvas: React.FC<PreviewCanvasProps> = ({
  mode,
  config,
  onChangeConfig,
  photoImg,
  polaroidCroppedImg,
  clientePhotoBImg = null,
  clientePhotoBCroppedImg = null,
  calendarImg,
  polaroidBulkItems = [],
  selectedBulkId = null,
  onSelectBulkItem,
  onRemoveBulkItem,
  onOpenBulkItemCrop,
  chaveiroBulkItems = [],
  selectedChaveiroBulkId = null,
  onSelectChaveiroBulkItem,
  onRemoveChaveiroBulkItem,
  onOpenChaveiroBulkCrop,
  onAddChaveiroSheet,
  onOpenClienteCrop,
  customCropTransform = null,
  onOpenCustomCrop,
  montagemItems = [],
  montagemBgImg = null,
  onSelectMontagemFiles,
  onOpenMontagemCrop,
  bulkExportProgress = null,
  onSelectPhotoFile,
  onSelectPhotoFiles,
  onOpenPolaroidCrop,
  onExportJpeg,
  lastExport,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    offsetXpx: number;
    offsetYpx: number;
  }>({ active: false, offsetXpx: 0, offsetYpx: 0 });
  const panDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
  }>({ active: false, pointerId: null, startX: 0, startY: 0, originPanX: 0, originPanY: 0 });
  const isSpaceDownRef = useRef(false);
  const vpSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const lastFitKeyRef = useRef<string>('');

  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');
  const [viewportView, setViewportView] = useState<{
    zoom: number;
    pan: { x: number; y: number };
  }>({ zoom: 0.2, pan: { x: 0, y: 0 } });
  const viewportViewRef = useRef(viewportView);
  viewportViewRef.current = viewportView;

  const [isPanning, setIsPanning] = useState(false);
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const [isDraggingMini, setIsDraggingMini] = useState(false);
  const [isHoveringMini, setIsHoveringMini] = useState(false);
  const [isHoveringMontagemPhoto, setIsHoveringMontagemPhoto] = useState(false);
  const [isFileDropOver, setIsFileDropOver] = useState(false);
  const [fontRevision, setFontRevision] = useState(0);

  const isCalMode = mode === '3x4_cal';
  const isPolaroid = mode === 'polaroid';
  const isBolaNatal = mode === 'bola_natal';
  const isClienteMode = mode === '3x4_cliente';
  const isCustom = mode === 'custom';
  const isMontagem = mode === 'montagem';
  const isVariableSheet = isCustom || isMontagem;
  const isChaveiroMode = isClienteMode && config.clienteChaveiroMode;
  const isFixedPortraitMode = isBolaNatal || isClienteMode;
  const isSquareCropMode = isPolaroid || isBolaNatal;
  const isLandscape = !isFixedPortraitMode && config.orientation === 'landscape';
  const isChaveiroBulk = isChaveiroMode && chaveiroBulkItems.length > 0;
  const isSquareBulk = isSquareCropMode && polaroidBulkItems.length >= 2;
  const isBulkMode = isSquareBulk || isChaveiroBulk;
  const usesViewportZoom = !isBulkMode && !isSquareCropMode;
  const singleSquareItem =
    isSquareCropMode && polaroidBulkItems.length === 1
      ? polaroidBulkItems[0]
      : null;
  const effectiveSinglePhotoImg = isSquareCropMode
    ? singleSquareItem?.sourceImg ?? null
    : photoImg;
  const spec = getModeGridSpec(mode);
  const dims = getSheetDimensions(
    mode,
    config.orientation,
    isMontagem ? config.montagemSheetId : config.customSheetId
  );
  const canvasW = dims.w;
  const canvasH = dims.h;
  const bolaMetrics = isBolaNatal
    ? computeBolaNatalMetrics(
        config.bolaSizeCm,
        config.bolaGapCm,
        config.bolaScalePercent
      )
    : null;
  const clienteGeom = isClienteMode
    ? computeSheetGeometry({ ...config, orientation: 'portrait' }, '3x4_cliente')
    : null;
  const customMetrics = isCustom ? computeCustomLayoutMetrics(config) : null;
  const customGeom = isCustom ? computeSheetGeometry(config, 'custom') : null;
  const montagemMetrics = isMontagem
    ? computeMontagemLayoutMetrics(config, montagemItems)
    : null;

  const selectedBulkIndex = isChaveiroBulk
    ? chaveiroBulkItems.findIndex((it) => it.id === selectedChaveiroBulkId)
    : isSquareBulk
      ? polaroidBulkItems.findIndex((it) => it.id === selectedBulkId)
      : -1;

  const activeSinglePolaroidFont = singleSquareItem
    ? singleSquareItem.font
    : config.polaroidFont;

  // Ensure Google Fonts (preloaded or dynamic custom fonts) trigger a canvas redraw as soon as loaded
  useEffect(() => {
    if (!isPolaroid || isBulkMode || typeof document === 'undefined' || !('fonts' in document)) return;
    let cancelled = false;
    const weight = activeSinglePolaroidFont === 'Caveat' ? 500 : 400;
    ensureGoogleFontLoaded(activeSinglePolaroidFont, weight)
      .then(() => {
        if (!cancelled) setFontRevision((v) => v + 1);
      })
      .catch(() => {});

    const onLoadingDone = () => {
      if (!cancelled) setFontRevision((v) => v + 1);
    };
    document.fonts.addEventListener?.('loadingdone', onLoadingDone);
    return () => {
      cancelled = true;
      document.fonts.removeEventListener?.('loadingdone', onLoadingDone);
    };
  }, [isPolaroid, isBulkMode, activeSinglePolaroidFont]);

  // Render preview via requestAnimationFrame for single-sheet modes
  useEffect(() => {
    if (isBulkMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }

    const effectiveConfig =
      isPolaroid && singleSquareItem
        ? buildBulkItemLayoutConfig(config, singleSquareItem)
        : isFixedPortraitMode
          ? { ...config, orientation: 'portrait' as const }
          : config;

    rafRef.current = requestAnimationFrame(() => {
      renderSheetToCanvas(canvas, {
        mode,
        config: effectiveConfig,
        photoImg: effectiveSinglePhotoImg,
        polaroidCroppedImg: isSquareCropMode || isCustom ? null : polaroidCroppedImg,
        polaroidCropTransform: isCustom
          ? customCropTransform
          : singleSquareItem
            ? {
                zoom: singleSquareItem.cropZoom,
                offset: singleSquareItem.cropOffset,
              }
            : null,
        clientePhotoBImg,
        clientePhotoBCroppedImg,
        clienteSwapCounts: config.clienteSwapCounts,
        montagemItems,
        montagemBgImg,
        calendarImg,
        isExport: false,
        renderScale: isVariableSheet ? Math.min(1, 2400 / Math.max(canvasW, canvasH)) : 1,
        isDraggingMini,
        isHoveringMini,
      });
    });

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [
    isBulkMode,
    isFixedPortraitMode,
    isPolaroid,
    isSquareCropMode,
    isCustom,
    isVariableSheet,
    canvasW,
    canvasH,
    mode,
    config,
    singleSquareItem,
    effectiveSinglePhotoImg,
    polaroidCroppedImg,
    customCropTransform,
    clientePhotoBImg,
    clientePhotoBCroppedImg,
    montagemItems,
    montagemBgImg,
    calendarImg,
    isDraggingMini,
    isHoveringMini,
    fontRevision,
  ]);

  const handleFitToScreen = useCallback(() => {
    const vp = vpSizeRef.current;
    const fitZoom = computeViewportFitZoom(vp.w, vp.h, canvasW, canvasH);
    const pan = clampViewportPan({ x: 0, y: 0 }, fitZoom, vp.w, vp.h, canvasW, canvasH);
    const next = { zoom: fitZoom, pan };
    viewportViewRef.current = next;
    setViewportView(next);
  }, [canvasW, canvasH]);

  const applyZoomAtPoint = useCallback(
    (targetZoom: number, cursorX: number, cursorY: number) => {
      const vp = vpSizeRef.current;
      const fitZoom = computeViewportFitZoom(vp.w, vp.h, canvasW, canvasH);
      const minZoom = Math.min(0.04, fitZoom * 0.5);
      const newZoom = Math.max(minZoom, Math.min(VIEWPORT_MAX_ZOOM, targetZoom));
      const prev = viewportViewRef.current;
      if (Math.abs(newZoom - prev.zoom) < 1e-6) return;

      const ratio = newZoom / prev.zoom;
      const rawPan = {
        x: cursorX - (cursorX - prev.pan.x) * ratio,
        y: cursorY - (cursorY - prev.pan.y) * ratio,
      };
      const pan = clampViewportPan(rawPan, newZoom, vp.w, vp.h, canvasW, canvasH);
      const next = { zoom: newZoom, pan };
      viewportViewRef.current = next;
      setViewportView(next);
    },
    [canvasW, canvasH]
  );

  const handleZoomByFactor = useCallback(
    (factor: number) => {
      const vp = vpSizeRef.current;
      applyZoomAtPoint(viewportViewRef.current.zoom * factor, vp.w / 2, vp.h / 2);
    },
    [applyZoomAtPoint]
  );

  const handleZoomTo100 = useCallback(() => {
    const vp = vpSizeRef.current;
    applyZoomAtPoint(1, vp.w / 2, vp.h / 2);
  }, [applyZoomAtPoint]);

  // Measure viewport & fit sheet on mount or when mode/dimensions change
  useEffect(() => {
    if (!usesViewportZoom) return;
    const el = viewportRef.current;
    if (!el) return;

    const fitKey = `${mode}_${canvasW}x${canvasH}`;

    const syncSize = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      vpSizeRef.current = { w, h };

      if (lastFitKeyRef.current !== fitKey) {
        lastFitKeyRef.current = fitKey;
        const fitZoom = computeViewportFitZoom(w, h, canvasW, canvasH);
        const pan = clampViewportPan({ x: 0, y: 0 }, fitZoom, w, h, canvasW, canvasH);
        const next = { zoom: fitZoom, pan };
        viewportViewRef.current = next;
        setViewportView(next);
      } else {
        const cur = viewportViewRef.current;
        const pan = clampViewportPan(cur.pan, cur.zoom, w, h, canvasW, canvasH);
        if (Math.abs(pan.x - cur.pan.x) > 0.25 || Math.abs(pan.y - cur.pan.y) > 0.25) {
          const next = { zoom: cur.zoom, pan };
          viewportViewRef.current = next;
          setViewportView(next);
        }
      }
    };

    const rect = el.getBoundingClientRect();
    syncSize(rect.width, rect.height);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      syncSize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [usesViewportZoom, mode, canvasW, canvasH]);

  // Non-passive wheel listener for smooth zoom anchored at cursor
  useEffect(() => {
    if (!usesViewportZoom) return;
    const el = viewportRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      vpSizeRef.current = { w: rect.width, h: rect.height };
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;
      const factor = Math.max(0.75, Math.min(1.35, Math.exp(-e.deltaY * 0.0018)));
      applyZoomAtPoint(viewportViewRef.current.zoom * factor, cursorX, cursorY);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [usesViewportZoom, applyZoomAtPoint]);

  // Spacebar hold for Pan + Ctrl+0 to Fit to Screen
  useEffect(() => {
    if (!usesViewportZoom) return;

    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        handleFitToScreen();
        return;
      }
      if (e.code === 'Space' && !e.repeat && !isEditable(e.target)) {
        e.preventDefault();
        isSpaceDownRef.current = true;
        setIsSpaceDown(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpaceDownRef.current = false;
        setIsSpaceDown(false);
      }
    };

    const onBlur = () => {
      isSpaceDownRef.current = false;
      setIsSpaceDown(false);
      panDragRef.current.active = false;
      setIsPanning(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [usesViewportZoom, handleFitToScreen]);

  const handleViewportMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // Prevent native middle-click auto-scroll icon
    if (usesViewportZoom && e.button === 1) {
      e.preventDefault();
    }
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!usesViewportZoom) return;
    const isMiddleBtn = e.button === 1;
    const isSpaceLeftBtn = e.button === 0 && isSpaceDownRef.current;
    if (!isMiddleBtn && !isSpaceLeftBtn) return;

    e.preventDefault();
    e.stopPropagation();
    const cur = viewportViewRef.current;
    panDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: cur.pan.x,
      originPanY: cur.pan.y,
    };
    setIsPanning(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!panDragRef.current.active) return;
    const dx = e.clientX - panDragRef.current.startX;
    const dy = e.clientY - panDragRef.current.startY;
    const vp = vpSizeRef.current;
    const cur = viewportViewRef.current;
    const pan = clampViewportPan(
      {
        x: panDragRef.current.originPanX + dx,
        y: panDragRef.current.originPanY + dy,
      },
      cur.zoom,
      vp.w,
      vp.h,
      canvasW,
      canvasH
    );
    const next = { zoom: cur.zoom, pan };
    viewportViewRef.current = next;
    setViewportView(next);
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!panDragRef.current.active) return;
    panDragRef.current.active = false;
    setIsPanning(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
  };

  const hitTestMini = (sheetX: number, sheetY: number): boolean => {
    if (!isCalMode || !config.showMiniPhoto) return false;
    const geom = computeSheetGeometry(config, mode);
    const m = geom.miniPhotoRect;
    const b = geom.miniBorderPx + 20;
    return (
      sheetX >= m.x - b &&
      sheetX <= m.x + m.w + b &&
      sheetY >= m.y - b &&
      sheetY <= m.y + m.h + b
    );
  };

  const hitTestMontagemPhoto = (clientX: number, clientY: number): string | null => {
    if (!isMontagem || !montagemMetrics || montagemItems.length === 0) return null;
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((clientX - rect.left) / rect.width) * canvasW;
    const y = ((clientY - rect.top) / rect.height) * canvasH;
    for (const p of montagemMetrics.placements) {
      if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
        return p.itemId;
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Let middle-click and Space+left-click bubble up to the viewport pan handler
    if (e.button !== 0 || (usesViewportZoom && isSpaceDownRef.current)) return;

    if (isMontagem) {
      const hitId = hitTestMontagemPhoto(e.clientX, e.clientY);
      if (hitId && onOpenMontagemCrop) {
        onOpenMontagemCrop(hitId);
      }
      return;
    }

    if (!isCalMode || !config.showMiniPhoto) return;

    const pt = clientToSheetCoords(e.clientX, e.clientY, canvas, config.orientation, mode);
    if (hitTestMini(pt.x, pt.y)) {
      const geom = computeSheetGeometry(config, mode);
      dragStateRef.current = {
        active: true,
        offsetXpx: pt.x - geom.miniPhotoRect.x,
        offsetYpx: pt.y - geom.miniPhotoRect.y,
      };
      setIsDraggingMini(true);
      canvas.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (isMontagem) {
      const hitId = hitTestMontagemPhoto(e.clientX, e.clientY);
      const hovering = Boolean(hitId);
      if (hovering !== isHoveringMontagemPhoto) {
        setIsHoveringMontagemPhoto(hovering);
      }
      return;
    }

    const pt = clientToSheetCoords(e.clientX, e.clientY, canvas, config.orientation, mode);

    if (dragStateRef.current.active) {
      const rawXpx = pt.x - dragStateRef.current.offsetXpx;
      const rawYpx = pt.y - dragStateRef.current.offsetYpx;
      const factor = getClampedPrintScalePercent(config.printScalePercent) / 100;
      const cx = SHEET_PORTRAIT_W / 2;
      const cy = SHEET_PORTRAIT_H / 2;
      const nominalXpx = cx + (rawXpx - cx) / factor;
      const nominalYpx = cy + (rawYpx - cy) / factor;

      const clampedXpx = Math.max(-300, Math.min(SHEET_PORTRAIT_W - 60, nominalXpx));
      const clampedYpx = Math.max(-300, Math.min(SHEET_PORTRAIT_H - 60, nominalYpx));

      onChangeConfig((prev) => ({
        ...prev,
        miniXCm: Number((clampedXpx / PPCM).toFixed(2)),
        miniYCm: Number((clampedYpx / PPCM).toFixed(2)),
      }));
      return;
    }

    const hovering = hitTestMini(pt.x, pt.y);
    if (hovering !== isHoveringMini) {
      setIsHoveringMini(hovering);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragStateRef.current.active) {
      dragStateRef.current.active = false;
      setIsDraggingMini(false);
      try {
        canvasRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
    }
  };

  const handleDropOnPreview = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFileDropOver(false);
    const files = Array.from(e.dataTransfer.files || []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (files.length === 0) return;
    if (isMontagem && onSelectMontagemFiles) {
      onSelectMontagemFiles(files);
    } else if (isSquareCropMode && onSelectPhotoFiles) {
      onSelectPhotoFiles(files);
    } else if (!isChaveiroBulk) {
      onSelectPhotoFile(files[0]);
    }
  };

  // Compute CSS display sizing based on zoom mode (single-sheet preview)
  const getCanvasStyle = (): React.CSSProperties => {
    if (zoomMode === 'fit') {
      if (isVariableSheet) {
        return isLandscape
          ? {
              width: 'min(100%, 880px)',
              maxHeight: 'calc(100vh - 210px)',
              aspectRatio: `${canvasW} / ${canvasH}`,
            }
          : {
              height: 'min(calc(100vh - 210px), 780px)',
              maxWidth: '100%',
              aspectRatio: `${canvasW} / ${canvasH}`,
            };
      }
      if (isPolaroid) {
        return isLandscape
          ? { width: 'min(100%, 840px)', maxHeight: 'calc(100vh - 210px)', aspectRatio: '4 / 3' }
          : { height: 'min(calc(100vh - 210px), 780px)', maxWidth: '100%', aspectRatio: '3 / 4' };
      }
      return isLandscape
        ? { width: 'min(100%, 880px)', maxHeight: 'calc(100vh - 210px)', aspectRatio: '3 / 2' }
        : { height: 'min(calc(100vh - 210px), 780px)', maxWidth: '100%', aspectRatio: '2 / 3' };
    }
    const baseScale = zoomMode === '50' ? 0.22 : 0.42;
    const scale = isVariableSheet ? baseScale * (4500 / Math.max(canvasW, canvasH)) : baseScale;
    return {
      width: `${Math.round(canvasW * scale)}px`,
      height: `${Math.round(canvasH * scale)}px`,
    };
  };

  const getBulkGridMinWidth = (): string => {
    if (zoomMode === 'fit') return isLandscape ? '270px' : '230px';
    if (zoomMode === '50') return isLandscape ? '360px' : '310px';
    return isLandscape ? '480px' : '420px';
  };

  const specSummary = isChaveiroBulk
    ? `${chaveiroBulkItems.length} ${chaveiroBulkItems.length === 1 ? 'folha Chaveiro' : 'folhas Chaveiro'} · ${dims.w} × ${dims.h} px (${dims.cmLabel} @ 300 ppcm)`
    : isBulkMode
      ? `${polaroidBulkItems.length} ${isBolaNatal ? 'folhas Bola de Natal' : 'Polaroids'} · ${dims.w} × ${dims.h} px (${dims.cmLabel} @ 300 ppcm)`
      : `${dims.w} × ${dims.h} px (${dims.cmLabel} @ 300 ppcm)`;

  return (
    <main className="flex-1 min-w-0 flex flex-col bg-[#080A0D] overflow-hidden">
      {/* Top workspace toolbar */}
      <div className="h-12 shrink-0 border-b border-[#1E232C] bg-[#0D1015] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {/* Orientation toggle (hidden in fixed portrait 10x15 modes) */}
          {!isFixedPortraitMode && (
            <button
              type="button"
              onClick={() =>
                onChangeConfig((prev) => ({
                  ...prev,
                  orientation:
                    prev.orientation === 'portrait' ? 'landscape' : 'portrait',
                }))
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-zinc-200 bg-[#171B22] hover:bg-[#202630] border border-[#272D38] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5 text-amber-400" />
              <span>
                {isLandscape
                  ? `Paisagem ${dims.landscapeCmLabel}`
                  : `Retrato ${dims.portraitCmLabel}`}
              </span>
            </button>
          )}

          {/* Guide quick toggle */}
          <button
            type="button"
            onClick={() =>
              onChangeConfig((prev) => ({
                ...prev,
                guideOpacity: prev.guideOpacity > 0 ? 0 : 45,
              }))
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
              config.guideOpacity > 0
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                : 'bg-[#171B22] text-zinc-300 border-[#272D38] hover:bg-[#202630]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>
              {config.guideOpacity > 0
                ? `Guia SVG ${config.guideOpacity}%`
                : 'Mostrar Guia SVG'}
            </span>
          </button>

          {isSquareCropMode && !isBulkMode && effectiveSinglePhotoImg && (
            <button
              type="button"
              onClick={onOpenPolaroidCrop}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/40 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>Recortar 1:1</span>
            </button>
          )}

          {isCustom && photoImg && (
            <button
              type="button"
              onClick={() => onOpenCustomCrop?.()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/40 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>
                Recortar (
                {String(Number(config.customPhotoWCm.toFixed(2))).replace('.', ',')}×
                {String(Number(config.customPhotoHCm.toFixed(2))).replace('.', ',')})
              </span>
            </button>
          )}

          {isClienteMode && !isChaveiroMode && photoImg && (
            <button
              type="button"
              onClick={() => onOpenClienteCrop?.('A')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/40 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>Recortar 3:4</span>
            </button>
          )}

          {isChaveiroMode && !isChaveiroBulk && (photoImg || clientePhotoBImg) && (
            <div className="flex items-center gap-1.5">
              {photoImg && (
                <button
                  type="button"
                  onClick={() => onOpenClienteCrop?.('A')}
                  className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-cyan-300 bg-cyan-500/12 hover:bg-cyan-500/20 border border-cyan-500/40 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Recortar A (3:4)</span>
                </button>
              )}
              {clientePhotoBImg && (
                <button
                  type="button"
                  onClick={() => onOpenClienteCrop?.('B')}
                  className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/40 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Recortar B (3:4)</span>
                </button>
              )}
            </div>
          )}

          {isBulkMode && !isChaveiroBulk && selectedBulkId && onOpenBulkItemCrop && (
            <button
              type="button"
              onClick={() => onOpenBulkItemCrop(selectedBulkId)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/40 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>
                Recortar / Ajustar 1:1 (
                {selectedBulkIndex >= 0 ? `#${selectedBulkIndex + 1}` : 'Selecionada'})
              </span>
            </button>
          )}

          {isCalMode && config.showMiniPhoto && (
            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-zinc-400 whitespace-nowrap">
              <Move className="w-3.5 h-3.5 text-zinc-500" />
              <span>Arraste a mini-foto no preview</span>
            </span>
          )}

          {isMontagem && montagemItems.length > 0 && (
            <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-zinc-400 whitespace-nowrap">
              <Crop className="w-3.5 h-3.5 text-amber-400" />
              <span>Clique em qualquer foto no canvas para recortar ou ativar 2×</span>
            </span>
          )}
        </div>

        {/* Zoom controls */}
        {usesViewportZoom ? (
          <div className="flex items-center gap-1 p-0.5 bg-[#141820] border border-[#232832] rounded-md shrink-0">
            <button
              type="button"
              onClick={() => handleZoomByFactor(1 / 1.25)}
              title="Diminuir zoom"
              aria-label="Diminuir zoom"
              className="p-1 text-zinc-300 hover:text-zinc-100 hover:bg-[#232834] rounded transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span
              className="px-1.5 min-w-[44px] text-center text-[11px] font-mono tabular-nums text-amber-300 font-semibold select-none"
              title="Zoom atual (scroll do mouse para ajustar · botão do meio ou Espaço+arrastar para mover)"
            >
              {Math.round(viewportView.zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => handleZoomByFactor(1.25)}
              title="Aumentar zoom"
              aria-label="Aumentar zoom"
              className="p-1 text-zinc-300 hover:text-zinc-100 hover:bg-[#232834] rounded transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <span aria-hidden="true" className="w-px h-4 bg-[#262C37] mx-0.5" />
            <button
              type="button"
              onClick={handleFitToScreen}
              title="Ajustar folha na tela (Ctrl+0 ou duplo clique no fundo)"
              className="px-2 py-1 text-[11px] font-medium text-zinc-300 hover:text-zinc-100 hover:bg-[#232834] rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              Ajustar na tela
            </button>
            <button
              type="button"
              onClick={handleZoomTo100}
              title="Zoom real 1:1 (100%)"
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap font-mono ${
                Math.abs(viewportView.zoom - 1) < 0.01
                  ? 'bg-[#262C37] text-amber-300'
                  : 'text-zinc-300 hover:text-zinc-100 hover:bg-[#232834]'
              }`}
            >
              100%
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 p-0.5 bg-[#141820] border border-[#232832] rounded-md shrink-0">
            {(
              [
                ['fit', 'Ajustar'],
                ['50', 'Médio'],
                ['100', 'Detalhe'],
              ] as [ZoomMode, string][]
            ).map(([z, label]) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoomMode(z)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  zoomMode === z
                    ? 'bg-[#262C37] text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Darkroom Preview Area */}
      <div
        ref={viewportRef}
        onDragOver={(e) => {
          e.preventDefault();
          setIsFileDropOver(true);
        }}
        onDragLeave={() => setIsFileDropOver(false)}
        onDrop={handleDropOnPreview}
        onMouseDown={handleViewportMouseDown}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerCancel={handleViewportPointerUp}
        onDoubleClick={(e) => {
          if (usesViewportZoom && e.target === e.currentTarget) {
            handleFitToScreen();
          }
        }}
        className={`relative flex-1 ${
          isBulkMode
            ? 'overflow-y-auto overflow-x-hidden scroll-smooth p-4 sm:p-6'
            : usesViewportZoom
              ? 'overflow-hidden select-none touch-none'
              : 'overflow-auto scroll-smooth p-4 sm:p-6 flex items-center justify-center'
        }`}
        style={{
          cursor: usesViewportZoom
            ? isPanning
              ? 'grabbing'
              : isSpaceDown
                ? 'grab'
                : 'default'
            : undefined,
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.045) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      >
        {isBulkMode ? (
          <div className="w-full max-w-[1600px] mx-auto space-y-4 pb-6">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#10141C]/90 border border-[#232832] text-xs">
              <div className="flex items-center gap-2 text-zinc-200">
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-semibold">
                  {isChaveiroBulk
                    ? 'Modo Lote Chaveiro (5 + 4)'
                    : isBolaNatal
                      ? 'Modo Lote Bola de Natal'
                      : 'Modo Lote Polaroid'}
                </span>
                <span className="text-zinc-400">
                  {isChaveiroBulk
                    ? 'Clique em qualquer folha para editar os recortes 3:4 ou inverter 5 ↔ 4 no menu lateral.'
                    : isBolaNatal
                      ? 'Clique em qualquer folha para ajustar o recorte 1:1 individual das 2 bolas.'
                      : 'Clique em qualquer Polaroid para editar legenda, estilo ou recorte 1:1 no menu lateral.'}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono tabular-nums text-zinc-300">
                  {isChaveiroBulk
                    ? `${chaveiroBulkItems.length} ${chaveiroBulkItems.length === 1 ? 'folha' : 'folhas'} no lote`
                    : `${polaroidBulkItems.length} ${polaroidBulkItems.length === 1 ? 'foto' : 'fotos'} no lote`}
                </span>
                {isChaveiroBulk && onAddChaveiroSheet && (
                  <button
                    type="button"
                    onClick={onAddChaveiroSheet}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar folha</span>
                  </button>
                )}
              </div>
            </div>

            <div
              className="grid gap-4 items-start"
              style={{
                gridTemplateColumns: `repeat(auto-fill, minmax(${getBulkGridMinWidth()}, 1fr))`,
              }}
            >
              {isChaveiroBulk ? (
                <>
                  {chaveiroBulkItems.map((item, idx) => (
                    <ChaveiroBulkCard
                      key={item.id}
                      item={item}
                      index={idx}
                      totalCount={chaveiroBulkItems.length}
                      baseConfig={config}
                      isSelected={item.id === selectedChaveiroBulkId}
                      onSelect={(id) => onSelectChaveiroBulkItem?.(id)}
                      onOpenCrop={(id, slot) => onOpenChaveiroBulkCrop?.(id, slot)}
                      onRemove={(id) => onRemoveChaveiroBulkItem?.(id)}
                    />
                  ))}
                  {onAddChaveiroSheet && (
                    <button
                      type="button"
                      onClick={onAddChaveiroSheet}
                      title="Adicionar folha"
                      aria-label="Adicionar nova folha Chaveiro 10×15"
                      className="rounded-xl border border-dashed border-[#343C4C] hover:border-amber-400 bg-[#0E1116]/80 hover:bg-amber-500/8 p-4 transition-all cursor-pointer flex flex-col items-center justify-center gap-2.5 text-zinc-400 hover:text-amber-300"
                      style={{ aspectRatio: '2 / 3', minHeight: '220px' }}
                    >
                      <span className="w-12 h-12 rounded-full bg-[#171C25] border border-[#2C3340] flex items-center justify-center">
                        <Plus className="w-6 h-6" />
                      </span>
                      <span className="text-xs font-semibold">Adicionar folha</span>
                      <span className="text-[11px] text-zinc-500">10×15 · 5 + 4</span>
                    </button>
                  )}
                </>
              ) : (
                polaroidBulkItems.map((item, idx) => (
                  <PolaroidBulkCard
                    key={item.id}
                    mode={isBolaNatal ? 'bola_natal' : 'polaroid'}
                    item={item}
                    index={idx}
                    baseConfig={config}
                    isSelected={item.id === selectedBulkId}
                    onSelect={(id) => onSelectBulkItem?.(id)}
                    onOpenCrop={(id) => onOpenBulkItemCrop?.(id)}
                    onRemove={(id) => onRemoveBulkItem?.(id)}
                  />
                ))
              )}
            </div>
          </div>
        ) : (
          /* Single Sheet Frame + Canvas + SVG Guide Overlay (+ compact add button in Chaveiro mode) */
          <div
            className={
              usesViewportZoom
                ? 'absolute inset-0 pointer-events-none'
                : 'flex items-center justify-center gap-4'
            }
          >
          <div
            className={
              usesViewportZoom
                ? 'pointer-events-auto select-none will-change-transform'
                : 'relative shadow-[0_24px_70px_rgba(0,0,0,0.75)] ring-1 ring-white/10 select-none'
            }
            style={
              usesViewportZoom
                ? {
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: `${canvasW}px`,
                    height: `${canvasH}px`,
                    transformOrigin: '0 0',
                    transform: `translate(${viewportView.pan.x}px, ${viewportView.pan.y}px) scale(${viewportView.zoom})`,
                    boxShadow: `0 0 0 ${1 / Math.max(0.08, viewportView.zoom)}px rgba(255,255,255,0.12), 0 ${Math.round(
                      18 / Math.max(0.08, viewportView.zoom)
                    )}px ${Math.round(
                      52 / Math.max(0.08, viewportView.zoom)
                    )}px rgba(0,0,0,0.68)`,
                  }
                : getCanvasStyle()
            }
          >
            <canvas
              ref={canvasRef}
              width={canvasW}
              height={canvasH}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={() => {
                if (!dragStateRef.current.active) setIsHoveringMini(false);
                setIsHoveringMontagemPhoto(false);
              }}
              className="block w-full h-full touch-none"
              style={{
                cursor:
                  usesViewportZoom && isPanning
                    ? 'grabbing'
                    : usesViewportZoom && isSpaceDown
                      ? 'grab'
                      : isDraggingMini
                        ? 'grabbing'
                        : isHoveringMini
                          ? 'grab'
                          : isHoveringMontagemPhoto
                            ? 'pointer'
                            : 'default',
              }}
            />

            {/* Preview-only SVG template overlay for the active mode */}
            {config.guideOpacity > 0 && (
              <svg
                viewBox={
                  isVariableSheet
                    ? `0 0 ${canvasW} ${canvasH}`
                    : isFixedPortraitMode
                      ? `0 0 ${SHEET_PORTRAIT_W} ${SHEET_PORTRAIT_H}`
                      : isLandscape
                        ? `0 0 ${dims.svgViewBoxH} ${dims.svgViewBoxW}`
                        : `0 0 ${dims.svgViewBoxW} ${dims.svgViewBoxH}`
                }
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{ opacity: config.guideOpacity / 100 }}
                aria-hidden="true"
              >
                <g
                  transform={
                    isLandscape && !isVariableSheet
                      ? `translate(0, ${dims.svgViewBoxW}) rotate(-90)`
                      : undefined
                  }
                >
                  {mode === '3x4_cal' && (
                    <>
                      <rect x="8.25" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="94.23" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="180.21" y="8.57" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="8.25" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="94.23" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="180.21" y="122.74" width="85.04" height="113.39" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect
                        x="53"
                        y="192.3"
                        width="179.03"
                        height="268.54"
                        transform="translate(-184.05 469.09) rotate(-90)"
                        fill="rgba(245,158,11,0.10)"
                        stroke="#F59E0B"
                        strokeWidth="0.7"
                      />
                      <rect
                        x="205.14"
                        y="267.66"
                        width="63.83"
                        height="85.11"
                        fill="rgba(244,63,94,0.18)"
                        stroke="#F43F5E"
                        strokeWidth="0.8"
                      />
                    </>
                  )}

                  {mode === '5x5' && (
                    <>
                      <rect x="0" y="8.57" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="0" y="150.31" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="141.73" y="8.57" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="141.73" y="150.31" width="141.73" height="141.73" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    </>
                  )}

                  {mode === '5x7' && (
                    <>
                      <rect x="0" y="8.57" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="141.73" y="8.57" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="0" y="207" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                      <rect x="141.73" y="207" width="141.73" height="198.43" fill="rgba(6,182,212,0.14)" stroke="#06B6D4" strokeWidth="0.7" />
                    </>
                  )}

                  {mode === 'polaroid' && (
                    <>
                      {/* Outer 9x12 sheet + top guillotine cut reference */}
                      <rect
                        x="0.35"
                        y="0.35"
                        width="254.42"
                        height="339.46"
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth="0.7"
                      />
                      <line
                        x1="0"
                        y1="42.52"
                        x2="255.12"
                        y2="42.52"
                        stroke="#F59E0B"
                        strokeWidth="0.7"
                        strokeDasharray="4 2.5"
                      />
                      {/* Centered 1:1 square photo guide (7.80 x 7.80 cm) */}
                      <rect
                        x="17.01"
                        y="59.53"
                        width="221.1"
                        height="221.1"
                        fill="rgba(6,182,212,0.14)"
                        stroke="#06B6D4"
                        strokeWidth="0.8"
                      />
                      {/* Caption safe zone */}
                      <rect
                        x="17.01"
                        y="286"
                        width="221.1"
                        height="48"
                        fill="rgba(245,158,11,0.10)"
                        stroke="#F59E0B"
                        strokeWidth="0.7"
                        strokeDasharray="3 2"
                      />
                    </>
                  )}
                  {mode === 'bola_natal' && bolaMetrics && (
                    <>
                      <rect
                        x="4"
                        y="4"
                        width={SHEET_PORTRAIT_W - 8}
                        height={SHEET_PORTRAIT_H - 8}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth="6"
                      />
                      <line
                        x1={SHEET_PORTRAIT_W / 2}
                        y1="0"
                        x2={SHEET_PORTRAIT_W / 2}
                        y2={SHEET_PORTRAIT_H}
                        stroke="#94A3B8"
                        strokeWidth="4"
                        strokeDasharray="24 18"
                      />
                      {[bolaMetrics.y1, bolaMetrics.y2].map((by, bi) => {
                        const cx = bolaMetrics.x + bolaMetrics.sizePx / 2;
                        const cy = by + bolaMetrics.sizePx / 2;
                        const r = bolaMetrics.sizePx / 2;
                        return (
                          <g key={bi}>
                            <rect
                              x={bolaMetrics.x}
                              y={by}
                              width={bolaMetrics.sizePx}
                              height={bolaMetrics.sizePx}
                              fill="rgba(6,182,212,0.10)"
                              stroke="#06B6D4"
                              strokeWidth="6"
                              strokeDasharray="36 22"
                            />
                            <circle
                              cx={cx}
                              cy={cy}
                              r={r}
                              fill="rgba(245,158,11,0.08)"
                              stroke="#F59E0B"
                              strokeWidth="10"
                            />
                          </g>
                        );
                      })}
                    </>
                  )}
                  {mode === '3x4_cliente' && clienteGeom && (
                    <>
                      <rect
                        x="4"
                        y="4"
                        width={SHEET_PORTRAIT_W - 8}
                        height={SHEET_PORTRAIT_H - 8}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth="6"
                      />
                      {clienteGeom.photoRects.map((rect, ri) => {
                        const aCount = config.clienteSwapCounts ? 4 : 5;
                        const isSlotB = config.clienteChaveiroMode && ri >= aCount;
                        return (
                          <rect
                            key={ri}
                            x={rect.x}
                            y={rect.y}
                            width={rect.w}
                            height={rect.h}
                            fill={isSlotB ? 'rgba(245,158,11,0.12)' : 'rgba(6,182,212,0.12)'}
                            stroke={isSlotB ? '#F59E0B' : '#06B6D4'}
                            strokeWidth="6"
                            strokeDasharray="28 16"
                          />
                        );
                      })}
                    </>
                  )}
                  {mode === 'custom' && customMetrics && customGeom && (
                    <>
                      <rect
                        x="4"
                        y="4"
                        width={canvasW - 8}
                        height={canvasH - 8}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth={Math.max(6, Math.round(Math.max(canvasW, canvasH) * 0.0015))}
                      />
                      {customGeom.photoRects.map((rect, ri) => {
                        const strokeW = Math.max(5, Math.round(Math.max(canvasW, canvasH) * 0.0015));
                        const dash = Math.max(20, Math.round(strokeW * 4.5));
                        return (
                          <rect
                            key={ri}
                            x={rect.x}
                            y={rect.y}
                            width={rect.w}
                            height={rect.h}
                            fill="rgba(6,182,212,0.12)"
                            stroke="#06B6D4"
                            strokeWidth={strokeW}
                            strokeDasharray={`${dash} ${Math.round(dash * 0.6)}`}
                          />
                        );
                      })}
                    </>
                  )}
                  {mode === 'montagem' && montagemMetrics && (
                    <>
                      <rect
                        x="4"
                        y="4"
                        width={canvasW - 8}
                        height={canvasH - 8}
                        fill="none"
                        stroke="#94A3B8"
                        strokeWidth={Math.max(6, Math.round(Math.max(canvasW, canvasH) * 0.0015))}
                      />
                      {montagemMetrics.placements.map((p) => {
                        const strokeW = Math.max(5, Math.round(Math.max(canvasW, canvasH) * 0.0015));
                        const dash = Math.max(20, Math.round(strokeW * 4.5));
                        return (
                          <rect
                            key={p.itemId}
                            x={p.x}
                            y={p.y}
                            width={p.w}
                            height={p.h}
                            fill={p.span === 2 ? 'rgba(245,158,11,0.14)' : 'rgba(6,182,212,0.12)'}
                            stroke={p.span === 2 ? '#F59E0B' : '#06B6D4'}
                            strokeWidth={strokeW}
                            strokeDasharray={`${dash} ${Math.round(dash * 0.6)}`}
                          />
                        );
                      })}
                    </>
                  )}
                </g>
              </svg>
            )}
          </div>

          {isChaveiroMode && !isChaveiroBulk && onAddChaveiroSheet && (
            <button
              type="button"
              onClick={onAddChaveiroSheet}
              title="Adicionar folha"
              aria-label="Adicionar folha"
              className={`pointer-events-auto shrink-0 w-11 h-11 rounded-full bg-[#151A22] hover:bg-amber-500 border border-[#2F3746] hover:border-amber-400 text-zinc-200 hover:text-zinc-950 shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                usesViewportZoom ? 'absolute right-5 top-1/2 -translate-y-1/2 z-10' : ''
              }`}
            >
              <Plus className="w-5 h-5" />
            </button>
          )}
          </div>
        )}

        {/* Full-viewport file drop overlay */}
        {isFileDropOver && (
          <div className="fixed inset-4 sm:absolute rounded-xl border-2 border-dashed border-amber-400 bg-[#0B0D10]/85 backdrop-blur-xs flex flex-col items-center justify-center gap-3 pointer-events-none z-20">
            <Upload className="w-10 h-10 text-amber-400" />
            <p className="text-base font-semibold text-zinc-100">
              {isChaveiroMode
                ? isChaveiroBulk
                  ? 'Selecione uma folha no menu lateral para enviar Foto A e Foto B'
                  : 'Solte a foto para aplicar na Foto A (3:4)'
                : isSquareCropMode
                  ? isBulkMode
                    ? `Solte as fotos para adicionar ao lote ${spec.labelShort}`
                    : singleSquareItem
                      ? `Solte para adicionar fotos junto da atual (ativa Lote ${spec.labelShort})`
                      : `Solte 1 foto para recorte único ou várias para Lote ${spec.labelShort}`
                  : isClienteMode
                    ? 'Solte a foto do cliente para recortar em 3:4'
                    : isCustom
                      ? 'Solte 1 foto para abrir o recorte proporcional'
                      : isMontagem
                        ? 'Solte uma ou mais fotos para adicionar à montagem'
                        : `Solte a foto ${spec.labelShort} para preencher a folha`}
            </p>
            <p className="text-xs text-zinc-400">
              {isCalMode
                ? 'Preenchimento automático das 6 fotos + mini-foto do calendário'
                : isChaveiroMode
                  ? 'Use o botão + para adicionar mais folhas 10×15 (5 + 4) ao lote (.ZIP)'
                  : isClienteMode
                    ? 'Abre recorte 3:4 com travamento simétrico e replica 9 vezes (grade 3×3)'
                    : isCustom && customMetrics
                      ? `Replica ${customMetrics.cols}×${customMetrics.rows} (${customMetrics.cols * customMetrics.rows} fotos) em ${dims.cmLabel} a 300 ppcm`
                      : isMontagem
                        ? `Grade automática uniforme em ${dims.cmLabel} a 300 ppcm`
                        : isSquareCropMode
                          ? polaroidBulkItems.length >= 1
                            ? 'As fotos já carregadas serão preservadas · exportação automática em .ZIP (300 ppcm)'
                            : '1 foto abre recorte 1:1 · 2+ fotos entram no modo Lote (.ZIP)'
                          : `Preenchimento automático das ${spec.cols * spec.rows} posições ${spec.labelShort} na folha 10×15`}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Export Confirmation & Specs Bar */}
      <footer className="shrink-0 border-t border-[#1E232C] bg-[#0D1015] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono tabular-nums text-zinc-300">
          <Maximize2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-medium text-zinc-100">{specSummary}</span>
          {bulkExportProgress ? (
            <>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="text-amber-400 font-medium">
                {bulkExportProgress.phase === 'fonts'
                  ? 'Preparando fontes Google Fonts...'
                  : bulkExportProgress.phase === 'zipping'
                    ? `Compactando ${bulkExportProgress.total} JPEGs no .ZIP...`
                    : `Gerando JPEG ${bulkExportProgress.current}/${bulkExportProgress.total}...`}
              </span>
            </>
          ) : lastExport ? (
            <>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="text-emerald-400 font-medium">
                Exportado: {lastExport.filename} ({formatBytes(lastExport.bytes)})
              </span>
            </>
          ) : (
            <>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="text-zinc-500">
                Atalhos: Ctrl+Enter ou Ctrl+S para exportar
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onExportJpeg}
          disabled={Boolean(bulkExportProgress)}
          className="sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-950 bg-amber-500 disabled:opacity-70 rounded-md"
        >
          {isBulkMode ? (
            <>
              <FolderArchive className="w-3.5 h-3.5" />
              <span>
                {bulkExportProgress
                  ? `${bulkExportProgress.current}/${bulkExportProgress.total}`
                  : 'Exportar Lote (.ZIP)'}
              </span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>Exportar JPEG</span>
            </>
          )}
        </button>
      </footer>
    </main>
  );
};
