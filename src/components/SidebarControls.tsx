import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  ArrowLeftRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CopyCheck,
  Crop,
  Grid3X3,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
  Type,
  Upload,
  UserSquare2,
  X,
} from 'lucide-react';
import {
  BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX,
  BOLA_NATAL_DEFAULT_SCALE_PERCENT,
  BOLA_NATAL_MAX_GUIDE_WIDTH_PX,
  BOLA_NATAL_MAX_SCALE_PERCENT,
  BOLA_NATAL_MAX_SIZE_CM,
  BOLA_NATAL_MIN_GUIDE_WIDTH_PX,
  BOLA_NATAL_MIN_SCALE_PERCENT,
  BOLA_NATAL_MIN_SIZE_CM,
  BOLA_NATAL_PRESET_CMS,
  ChaveiroBulkItem,
  CUSTOM_DEFAULT_SCALE_PERCENT,
  CUSTOM_MAX_SCALE_PERCENT,
  CUSTOM_MIN_SCALE_PERCENT,
  CUSTOM_SHEET_SIZES,
  CutLinesMode,
  EditorMode,
  getModeGridSpec,
  getSheetDimensions,
  LayoutConfig,
  MONTAGEM_DEFAULT_BG_BLUR_PX,
  MONTAGEM_DEFAULT_BG_COLOR,
  MONTAGEM_DEFAULT_BG_OPACITY,
  MONTAGEM_DEFAULT_SCALE_PERCENT,
  MONTAGEM_MAX_BG_BLUR_PX,
  MONTAGEM_MAX_SCALE_PERCENT,
  MONTAGEM_MIN_SCALE_PERCENT,
  MONTAGEM_PASTEL_SWATCHES,
  MontagemPhotoItem,
  Orientation,
  POLAROID_ALL_PRELOADED_FONTS,
  POLAROID_EXTRA_FONTS,
  POLAROID_FONTS,
  PolaroidBulkItem,
  PolaroidFontFamily,
  PPCM,
  PPMM,
  PRINT_SCALE_3X4_CAL_DEFAULT_PERCENT,
  PRINT_SCALE_DEFAULT_PERCENT,
  PRINT_SCALE_MAX_PERCENT,
  PRINT_SCALE_MIN_PERCENT,
  SHEET_POLAROID_H,
  SHEET_POLAROID_W,
  SHEET_PORTRAIT_H,
} from '../types/layout';
import {
  computeBolaNatalMetrics,
  computeCustomLayoutMetrics,
  computeMontagemLayoutMetrics,
  computeSheetGeometry,
  getClampedPrintScalePercent,
  normalizeCustomConfig,
} from '../utils/canvasRenderer';
import { ensureGoogleFontLoaded } from '../utils/googleFonts';

interface SidebarControlsProps {
  mode: EditorMode;
  config: LayoutConfig;
  onChangeConfig: (updater: (prev: LayoutConfig) => LayoutConfig) => void;
  photoName: string | null;
  photoPreviewUrl: string | null;
  polaroidCroppedPreviewUrl: string | null;
  photoDimensions: { w: number; h: number } | null;
  polaroidBulkItems?: PolaroidBulkItem[];
  selectedBulkId?: string | null;
  onSelectPhotoFile: (file: File) => void;
  onSelectPhotoFiles?: (files: File[]) => void;
  onLoadSamplePhoto: () => void;
  onClearPhoto: () => void;
  onOpenPolaroidCrop: () => void;
  onSelectBulkItem?: (id: string) => void;
  onRemoveBulkItem?: (id: string) => void;
  onClearBulkItems?: () => void;
  onUpdateSelectedBulkItem?: (patch: Partial<PolaroidBulkItem>) => void;
  onApplyStyleToAllBulk?: () => void;
  onOpenBulkItemCrop?: (id: string) => void;
  // 3x4 (enviado pelo cliente) / Chaveiro props
  clienteBName?: string | null;
  clienteBPreviewUrl?: string | null;
  clienteBCroppedPreviewUrl?: string | null;
  clienteBDimensions?: { w: number; h: number } | null;
  onOpenClienteCrop?: (slot: 'A' | 'B') => void;
  onOpenCustomCrop?: () => void;
  onSelectClienteBFile?: (file: File) => void;
  onClearClienteB?: () => void;
  chaveiroBulkItems?: ChaveiroBulkItem[];
  selectedChaveiroBulkId?: string | null;
  onSelectChaveiroBulkItem?: (id: string) => void;
  onRemoveChaveiroBulkItem?: (id: string) => void;
  onClearChaveiroBulkItems?: () => void;
  onAddChaveiroSheet?: () => void;
  onOpenChaveiroBulkCrop?: (id: string, slot: 'A' | 'B') => void;
  onReplaceChaveiroSlotFile?: (id: string, slot: 'A' | 'B', file: File) => void;
  onClearChaveiroSlot?: (id: string, slot: 'A' | 'B') => void;
  onToggleChaveiroBulkSwap?: (id: string) => void;
  // Montagem Personalizada props
  montagemItems?: MontagemPhotoItem[];
  onSelectMontagemFiles?: (files: File[]) => void;
  onRemoveMontagemItem?: (id: string) => void;
  onClearMontagemItems?: () => void;
  onReorderMontagemItems?: (fromIndex: number, toIndex: number) => void;
  onOpenMontagemCrop?: (id: string) => void;
  montagemBgName?: string | null;
  montagemBgPreviewUrl?: string | null;
  onSelectMontagemBgFile?: (file: File) => void;
  onClearMontagemBg?: () => void;
  calendarName: string | null;
  isCustomCalendar: boolean;
  onSelectCalendarFile: (file: File) => void;
  onClearCalendar: () => void;
  onSavePreset: () => void;
  onRestoreSvgDefaults: () => void;
}

interface SectionProps {
  title: string;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

const AccordionSection: React.FC<SectionProps> = ({
  title,
  icon,
  isOpen,
  onToggle,
  children,
}) => (
  <section className="border-b border-[#232832]">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#171B22] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-amber-400 shrink-0">{icon}</span>
        <span className="text-sm font-semibold text-zinc-100 truncate">{title}</span>
      </div>
      <ChevronDown
        className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-150 ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
    {isOpen && <div className="px-4 pb-4 pt-1 space-y-4">{children}</div>}
  </section>
);

interface NumericSliderRowProps {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  subLabel?: string;
  onChange: (val: number) => void;
}

const NumericSliderRow: React.FC<NumericSliderRowProps> = ({
  label,
  unit,
  value,
  min,
  max,
  step,
  decimals = 2,
  subLabel,
  onChange,
}) => {
  const safeVal = Number.isFinite(value) ? value : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-zinc-300 truncate">{label}</label>
        <div className="flex items-center gap-1.5 shrink-0">
          {subLabel && (
            <span className="text-[11px] font-mono tabular-nums text-zinc-500">
              {subLabel}
            </span>
          )}
          <div className="flex items-center bg-[#0B0D10] border border-[#262C37] rounded px-1.5 py-0.5 focus-within:border-amber-500">
            <input
              type="number"
              value={Number(safeVal.toFixed(decimals))}
              min={min}
              max={max}
              step={step}
              onChange={(e) => {
                const parsed = parseFloat(e.target.value);
                if (!Number.isNaN(parsed)) onChange(parsed);
              }}
              className="w-14 bg-transparent text-right text-xs font-mono tabular-nums text-zinc-100 focus:outline-none"
            />
            <span className="text-[11px] font-mono text-zinc-500 ml-1">{unit}</span>
          </div>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, safeVal))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
    </div>
  );
};

export const SidebarControls: React.FC<SidebarControlsProps> = ({
  mode,
  config,
  onChangeConfig,
  photoName,
  photoPreviewUrl,
  polaroidCroppedPreviewUrl,
  photoDimensions,
  polaroidBulkItems = [],
  selectedBulkId = null,
  onSelectPhotoFile,
  onSelectPhotoFiles,
  onLoadSamplePhoto,
  onClearPhoto,
  onOpenPolaroidCrop,
  onSelectBulkItem,
  onRemoveBulkItem,
  onClearBulkItems,
  onUpdateSelectedBulkItem,
  onApplyStyleToAllBulk,
  onOpenBulkItemCrop,
  clienteBName = null,
  clienteBPreviewUrl = null,
  clienteBCroppedPreviewUrl = null,
  clienteBDimensions = null,
  onOpenClienteCrop,
  onOpenCustomCrop,
  onSelectClienteBFile,
  onClearClienteB,
  chaveiroBulkItems = [],
  selectedChaveiroBulkId = null,
  onSelectChaveiroBulkItem,
  onRemoveChaveiroBulkItem,
  onClearChaveiroBulkItems,
  onAddChaveiroSheet,
  onOpenChaveiroBulkCrop,
  onReplaceChaveiroSlotFile,
  onClearChaveiroSlot,
  onToggleChaveiroBulkSwap,
  montagemItems = [],
  onSelectMontagemFiles,
  onRemoveMontagemItem,
  onClearMontagemItems,
  onReorderMontagemItems,
  onOpenMontagemCrop,
  montagemBgName = null,
  montagemBgPreviewUrl = null,
  onSelectMontagemBgFile,
  onClearMontagemBg,
  calendarName,
  isCustomCalendar,
  onSelectCalendarFile,
  onClearCalendar,
  onSavePreset,
  onRestoreSvgDefaults,
}) => {
  const isCalMode = mode === '3x4_cal';
  const isPolaroid = mode === 'polaroid';
  const isBolaNatal = mode === 'bola_natal';
  const isClienteMode = mode === '3x4_cliente';
  const isCustom = mode === 'custom';
  const isMontagem = mode === 'montagem';
  const isChaveiroMode = isClienteMode && config.clienteChaveiroMode;
  const isFixedPortraitMode = isBolaNatal || isClienteMode;
  const isSquareCropMode = isPolaroid || isBolaNatal;
  const isChaveiroBulk = isChaveiroMode && chaveiroBulkItems.length > 0;
  const isBulkMode = isSquareCropMode && polaroidBulkItems.length >= 2;
  const singleSquareItem =
    isSquareCropMode && polaroidBulkItems.length === 1
      ? polaroidBulkItems[0]
      : null;
  const selectedBulkIndex = isBulkMode
    ? polaroidBulkItems.findIndex((it) => it.id === selectedBulkId)
    : -1;
  const selectedBulkItem = isBulkMode
    ? selectedBulkIndex >= 0
      ? polaroidBulkItems[selectedBulkIndex]
      : null
    : singleSquareItem;
  const selectedChaveiroIndex = isChaveiroBulk
    ? chaveiroBulkItems.findIndex((it) => it.id === selectedChaveiroBulkId)
    : -1;
  const selectedChaveiroItem =
    selectedChaveiroIndex >= 0 ? chaveiroBulkItems[selectedChaveiroIndex] : null;

  const spec = getModeGridSpec(mode);
  const dims = getSheetDimensions(
    mode,
    config.orientation,
    isMontagem ? config.montagemSheetId : config.customSheetId
  );
  const totalPhotos = spec.cols * spec.rows;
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
  const clienteFirstRect = clienteGeom?.photoRects[0] ?? null;
  const customMetrics = isCustom ? computeCustomLayoutMetrics(config) : null;
  const customGeom = isCustom ? computeSheetGeometry(config, 'custom') : null;
  const customFirstRect = customGeom?.photoRects[0] ?? null;
  const montagemMetrics = isMontagem
    ? computeMontagemLayoutMetrics(config, montagemItems)
    : null;
  const printScalePercent = getClampedPrintScalePercent(config.printScalePercent);
  const calibratedPhotoW = Math.round(spec.photoW * (printScalePercent / 100));
  const calibratedPhotoH = Math.round(spec.photoH * (printScalePercent / 100));
  const bolaGuideWidthPx = Math.max(
    BOLA_NATAL_MIN_GUIDE_WIDTH_PX,
    Math.min(
      BOLA_NATAL_MAX_GUIDE_WIDTH_PX,
      Number.isFinite(config.bolaGuideWidthPx)
        ? config.bolaGuideWidthPx
        : BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX
    )
  );

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    files: true,
    caption: true,
    grid: true,
    bg: true,
    calendar: false,
    mini: true,
    presets: true,
  });

  const [photoDragOver, setPhotoDragOver] = useState(false);
  const [photoBDragOver, setPhotoBDragOver] = useState(false);
  const [montagemBgDragOver, setMontagemBgDragOver] = useState(false);
  const [dragMontagemIdx, setDragMontagemIdx] = useState<number | null>(null);
  const [dragOverMontagemIdx, setDragOverMontagemIdx] = useState<number | null>(null);
  const [calDragOver, setCalDragOver] = useState(false);
  const [customFontInput, setCustomFontInput] = useState('');
  const [isLoadingCustomFont, setIsLoadingCustomFont] = useState(false);
  const [customFontStatus, setCustomFontStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [styleAppliedMsg, setStyleAppliedMsg] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const montagemBgInputRef = useRef<HTMLInputElement>(null);
  const photoReplaceInputRef = useRef<HTMLInputElement>(null);
  const photoBInputRef = useRef<HTMLInputElement>(null);
  const chaveiroSlotAInputRef = useRef<HTMLInputElement>(null);
  const chaveiroSlotBInputRef = useRef<HTMLInputElement>(null);
  const calInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCustomFontStatus(null);
  }, [selectedBulkId]);

  const activeCaption = selectedBulkItem
    ? selectedBulkItem.caption
    : config.polaroidCaption;
  const activeFont = selectedBulkItem ? selectedBulkItem.font : config.polaroidFont;
  const activeFontSizeMm = selectedBulkItem
    ? selectedBulkItem.fontSizeMm
    : config.polaroidFontSizeMm;
  const activeTextColor = selectedBulkItem
    ? selectedBulkItem.textColor
    : config.polaroidTextColor;
  const activeCaptionOffsetYMm = selectedBulkItem
    ? selectedBulkItem.captionOffsetYMm
    : config.polaroidCaptionOffsetYMm;

  const updatePolaroidCaptionFields = (patch: {
    caption?: string;
    font?: PolaroidFontFamily;
    fontSizeMm?: number;
    textColor?: string;
    captionOffsetYMm?: number;
  }) => {
    if (isPolaroid && selectedBulkItem && onUpdateSelectedBulkItem) {
      onUpdateSelectedBulkItem(patch);
    } else {
      onChangeConfig((prev) => ({
        ...prev,
        ...(patch.caption !== undefined ? { polaroidCaption: patch.caption } : {}),
        ...(patch.font !== undefined ? { polaroidFont: patch.font } : {}),
        ...(patch.fontSizeMm !== undefined
          ? { polaroidFontSizeMm: patch.fontSizeMm }
          : {}),
        ...(patch.textColor !== undefined
          ? { polaroidTextColor: patch.textColor }
          : {}),
        ...(patch.captionOffsetYMm !== undefined
          ? { polaroidCaptionOffsetYMm: patch.captionOffsetYMm }
          : {}),
      }));
    }
  };

  const isCustomPolaroidFont = !POLAROID_ALL_PRELOADED_FONTS.some(
    (f) => f.id.toLowerCase() === activeFont.toLowerCase()
  );

  const handleLoadCustomFont = async () => {
    const raw = customFontInput.trim();
    if (!raw || isLoadingCustomFont) return;
    setIsLoadingCustomFont(true);
    setCustomFontStatus(null);
    const res = await ensureGoogleFontLoaded(raw, 400);
    setIsLoadingCustomFont(false);
    if (res.ok) {
      updatePolaroidCaptionFields({ font: res.fontName });
      setCustomFontInput(res.fontName);
      setCustomFontStatus({
        type: 'success',
        text: `Fonte "${res.fontName}" carregada e aplicada.`,
      });
    } else {
      setCustomFontStatus({
        type: 'error',
        text: `Não foi possível carregar "${res.fontName || raw}". Verifique o nome exato no Google Fonts.`,
      });
    }
  };

  const handleApplyStyleToAllClick = () => {
    if (!onApplyStyleToAllBulk || !isBulkMode) return;
    onApplyStyleToAllBulk();
    setStyleAppliedMsg(`Estilo aplicado a ${polaroidBulkItems.length} fotos`);
    window.setTimeout(() => {
      setStyleAppliedMsg(null);
    }, 2600);
  };

  const toggle = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleFileDrop = (
    e: React.DragEvent,
    callback: (f: File) => void,
    setOver: (v: boolean) => void
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      callback(file);
    }
  };

  const handlePhotoDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPhotoDragOver(false);
    const files = Array.from(e.dataTransfer.files || []).filter((f) =>
      f.type.startsWith('image/')
    );
    if (files.length === 0) return;
    if (isMontagem && onSelectMontagemFiles) {
      onSelectMontagemFiles(files);
    } else if (isSquareCropMode && onSelectPhotoFiles) {
      onSelectPhotoFiles(files);
    } else {
      onSelectPhotoFile(files[0]);
    }
  };

  const miniWpx = Math.max(30, Math.round(config.miniWCm * PPCM));
  const miniHpx = Math.round(miniWpx * (4 / 3));
  const miniHCm = miniHpx / PPCM;

  const polaroidSizePx = Math.max(
    300,
    Math.min(SHEET_POLAROID_W, Math.round(config.polaroidPhotoSizeCm * PPCM))
  );
  const polaroidXPx = Math.round((SHEET_POLAROID_W - polaroidSizePx) / 2);
  const polaroidYPx = Math.round((SHEET_POLAROID_H - polaroidSizePx) / 2);
  const polaroidBottomPx = Math.max(0, SHEET_POLAROID_H - (polaroidYPx + polaroidSizePx));

  const singleDisplayName = isSquareCropMode
    ? singleSquareItem?.fileName || null
    : photoName;
  const singleDisplayDimensions = isSquareCropMode
    ? singleSquareItem?.sourceDimensions || null
    : photoDimensions;
  const activeThumbUrl = isSquareCropMode
    ? singleSquareItem?.croppedPreviewUrl || singleSquareItem?.objectUrl || null
    : isClienteMode || isCustom
      ? polaroidCroppedPreviewUrl || photoPreviewUrl
      : photoPreviewUrl;
  const activeBThumbUrl = clienteBCroppedPreviewUrl || clienteBPreviewUrl;

  return (
    <aside className="w-full lg:w-[390px] xl:w-[410px] shrink-0 bg-[#13161C] border-b lg:border-b-0 lg:border-r border-[#232832] overflow-y-auto">
      {/* Hidden file inputs */}
      <input
        ref={photoInputRef}
        type="file"
        multiple={isSquareCropMode || isMontagem}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          if (files.length > 0) {
            if (isMontagem && onSelectMontagemFiles) {
              onSelectMontagemFiles(files);
            } else if (isSquareCropMode && onSelectPhotoFiles) {
              onSelectPhotoFiles(files);
            } else {
              onSelectPhotoFile(files[0]);
            }
          }
          e.target.value = '';
        }}
      />
      <input
        ref={montagemBgInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && onSelectMontagemBgFile) onSelectMontagemBgFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={photoReplaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelectPhotoFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={photoBInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && onSelectClienteBFile) onSelectClienteBFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={chaveiroSlotAInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && selectedChaveiroItem && onReplaceChaveiroSlotFile) {
            onReplaceChaveiroSlotFile(selectedChaveiroItem.id, 'A', f);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={chaveiroSlotBInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && selectedChaveiroItem && onReplaceChaveiroSlotFile) {
            onReplaceChaveiroSlotFile(selectedChaveiroItem.id, 'B', f);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={calInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelectCalendarFile(f);
          e.target.value = '';
        }}
      />

      {/* 1. Arquivos & Guia */}
      <AccordionSection
        title="Arquivos & Guia"
        icon={<Layers className="w-4 h-4" />}
        isOpen={openSections.files}
        onToggle={() => toggle('files')}
      >
        {/* Toggle Modo Chaveiro — only in 3x4_cliente */}
        {isClienteMode && (
          <div className="rounded-lg bg-[#0E1116] border border-[#262C37] p-3 space-y-1.5">
            <label className="flex items-center justify-between gap-2 text-xs font-semibold text-zinc-100 cursor-pointer">
              <span>Modo Chaveiro (2 fotos: 5 + 4)</span>
              <input
                type="checkbox"
                checked={config.clienteChaveiroMode}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    clienteChaveiroMode: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </label>
            <p className="text-[11px] text-zinc-400 leading-snug">
              {config.clienteChaveiroMode
                ? 'Monta 5 cópias da Foto A e 4 da Foto B na folha 10×15. Use o botão + no Canvas para montar várias folhas e exportar em .ZIP.'
                : 'Desligado: monta 9 cópias da mesma foto 3×4 na folha 10×15.'}
            </p>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-200">
              {isCalMode
                ? 'Foto 3×4 do Cliente (já cortada)'
                : isChaveiroMode
                  ? isChaveiroBulk
                    ? `Lote Chaveiro (${chaveiroBulkItems.length} ${chaveiroBulkItems.length === 1 ? 'folha' : 'folhas'})`
                    : `Foto A (${config.clienteSwapCounts ? '4' : '5'} cópias · 3×4)`
                  : isClienteMode
                    ? 'Foto do Cliente (Recorte 3:4)'
                    : isCustom
                      ? 'Foto Personalizada (Recorte proporcional)'
                      : isMontagem
                        ? `Fotos da Montagem (${montagemItems.length})`
                        : isSquareCropMode
                          ? isBulkMode
                            ? `Lote ${spec.labelShort} (${polaroidBulkItems.length} fotos)`
                            : singleSquareItem
                              ? `Foto ${spec.labelShort} (Recorte 1:1)`
                              : `Foto ${spec.labelShort} (Recorte 1:1 ou Lote)`
                          : `Foto ${spec.labelShort} do Cliente`}
            </span>
            {!activeThumbUrl && !isBulkMode && !isChaveiroBulk && !isMontagem && (
              <button
                type="button"
                onClick={onLoadSamplePhoto}
                className="text-[11px] font-medium text-amber-400 hover:text-amber-300 underline underline-offset-2 cursor-pointer"
              >
                Carregar foto
              </button>
            )}
          </div>

          {isMontagem ? (
            <div
              onDragOver={(e) => {
                // Only highlight as file dropzone when dragging external files (not internal reorder)
                if (dragMontagemIdx === null) {
                  e.preventDefault();
                  setPhotoDragOver(true);
                }
              }}
              onDragLeave={() => setPhotoDragOver(false)}
              onDrop={(e) => {
                if (dragMontagemIdx === null) {
                  handlePhotoDrop(e);
                }
              }}
              className={`rounded-lg border p-2.5 space-y-2.5 transition-colors ${
                photoDragOver
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-[#262C37] bg-[#0E1116]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar mais fotos</span>
                </button>
                <button
                  type="button"
                  disabled={montagemItems.length === 0}
                  onClick={onClearMontagemItems}
                  className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 disabled:opacity-35 disabled:cursor-not-allowed rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar fotos</span>
                </button>
              </div>

              {montagemItems.length === 0 ? (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => photoInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      photoInputRef.current?.click();
                    }
                  }}
                  className="rounded-md border border-dashed border-[#343C4C] hover:border-amber-400/70 bg-[#0B0D10] p-3.5 flex items-center gap-3 transition-colors cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#1A1E26] flex items-center justify-center shrink-0 text-amber-400">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-200">
                      Envie várias fotos para a colagem
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Arraste arquivos ou clique · reordene arrastando na lista
                    </p>
                  </div>
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-1 pr-0.5">
                  {montagemItems.map((item, idx) => {
                    const isBeingDragged = dragMontagemIdx === idx;
                    const isDragTarget = dragOverMontagemIdx === idx && dragMontagemIdx !== idx;
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          setDragMontagemIdx(idx);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(idx));
                        }}
                        onDragOver={(e) => {
                          if (dragMontagemIdx === null) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverMontagemIdx !== idx) {
                            setDragOverMontagemIdx(idx);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverMontagemIdx === idx) {
                            setDragOverMontagemIdx(null);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (
                            dragMontagemIdx !== null &&
                            dragMontagemIdx !== idx &&
                            onReorderMontagemItems
                          ) {
                            onReorderMontagemItems(dragMontagemIdx, idx);
                          }
                          setDragMontagemIdx(null);
                          setDragOverMontagemIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragMontagemIdx(null);
                          setDragOverMontagemIdx(null);
                        }}
                        className={`flex items-center gap-2 p-1.5 rounded-md border transition-colors ${
                          isBeingDragged
                            ? 'opacity-45 border-amber-500/60 bg-amber-500/10'
                            : isDragTarget
                              ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50'
                              : 'bg-[#0B0D10] border-[#222731] text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        <span
                          title="Arraste para reordenar"
                          className="text-zinc-500 hover:text-zinc-300 cursor-grab active:cursor-grabbing shrink-0"
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </span>
                        <img
                          src={item.croppedPreviewUrl || item.objectUrl}
                          alt={`Foto ${idx + 1}`}
                          className="w-8 h-8 rounded object-cover bg-white shrink-0 border border-[#2C3340] pointer-events-none"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono font-bold px-1 rounded bg-[#1A1F28] text-amber-300 shrink-0">
                              #{idx + 1}
                            </span>
                            {item.span2 && (
                              <span className="text-[9px] font-mono font-bold px-1 rounded bg-amber-500/20 text-amber-200 border border-amber-400/40 shrink-0">
                                2×
                              </span>
                            )}
                            <span className="text-[11px] font-medium truncate text-zinc-200">
                              {item.fileName}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          title="Recortar foto ou ativar Ocupar espaço de 2"
                          aria-label={`Recortar foto #${idx + 1}`}
                          onClick={() => onOpenMontagemCrop?.(item.id)}
                          className="p-1 rounded text-zinc-400 hover:text-amber-300 hover:bg-amber-500/10 cursor-pointer shrink-0"
                        >
                          <Crop className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Remover foto da montagem"
                          aria-label={`Remover foto #${idx + 1}`}
                          onClick={() => onRemoveMontagemItem?.(item.id)}
                          className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              {montagemItems.length > 0 && (
                <p className="text-[10px] text-zinc-500 leading-snug">
                  Arraste pela alça para reordenar · clique na foto no canvas ou no ícone de recorte para ajustar ou ativar <span className="text-zinc-300">2×</span>.
                </p>
              )}
            </div>
          ) : null}

          {isChaveiroBulk ? (
            <div className="space-y-3">
              {/* Compact queue with + Nova folha */}
              <div className="rounded-lg border border-[#262C37] bg-[#0E1116] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onAddChaveiroSheet}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nova folha</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearChaveiroBulkItems}
                    className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Voltar p/ 1 folha</span>
                  </button>
                </div>

                <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5">
                  {chaveiroBulkItems.map((item, idx) => {
                    const active = item.id === selectedChaveiroBulkId;
                    const countA = item.swapCounts ? 4 : 5;
                    const countB = item.swapCounts ? 5 : 4;
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectChaveiroBulkItem?.(item.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectChaveiroBulkItem?.(item.id);
                          }
                        }}
                        className={`flex items-center gap-2 p-1.5 rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-500/50 text-zinc-100'
                            : 'bg-[#0B0D10] border-[#222731] text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        <div className="flex items-center -space-x-1.5 shrink-0">
                          {item.photoA ? (
                            <img
                              src={item.photoA.objectUrl}
                              alt={`A ${idx + 1}`}
                              className="w-6 h-8 rounded object-cover border border-cyan-500/60 bg-white"
                            />
                          ) : (
                            <div className="w-6 h-8 rounded border border-dashed border-cyan-500/50 bg-[#141820]" />
                          )}
                          {item.photoB ? (
                            <img
                              src={item.photoB.objectUrl}
                              alt={`B ${idx + 1}`}
                              className="w-6 h-8 rounded object-cover border border-amber-500/60 bg-white"
                            />
                          ) : (
                            <div className="w-6 h-8 rounded border border-dashed border-amber-500/60 bg-[#141820] flex items-center justify-center text-[9px] text-amber-400">
                              +
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-mono font-bold px-1 rounded ${
                                active
                                  ? 'bg-amber-500 text-zinc-950'
                                  : 'bg-[#1A1F28] text-zinc-400'
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            <span className="text-[11px] font-medium truncate">
                              {item.photoA && item.photoB
                                ? `A (${countA}) + B (${countB})`
                                : item.photoA
                                  ? 'Falta Foto B'
                                  : item.photoB
                                    ? 'Falta Foto A'
                                    : 'Folha vazia'}
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                            {item.photoA?.fileName || 'Sem A'} · {item.photoB?.fileName || 'Sem B'}
                          </p>
                        </div>
                        {chaveiroBulkItems.length > 1 && (
                          <button
                            type="button"
                            title="Remover folha Chaveiro"
                            aria-label={`Remover Chaveiro #${idx + 1}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveChaveiroBulkItem?.(item.id);
                            }}
                            className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Sheet Per-Sheet Editor */}
              {selectedChaveiroItem && (
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/35 p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-amber-300">
                        Editando Folha #{selectedChaveiroIndex + 1} de {chaveiroBulkItems.length}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Fotos e inversão individuais desta folha
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={selectedChaveiroIndex <= 0}
                        onClick={() => {
                          const prev = chaveiroBulkItems[selectedChaveiroIndex - 1];
                          if (prev) onSelectChaveiroBulkItem?.(prev.id);
                        }}
                        title="Folha anterior"
                        className="p-1 rounded bg-[#141820] border border-[#2A303D] text-zinc-300 hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={selectedChaveiroIndex >= chaveiroBulkItems.length - 1}
                        onClick={() => {
                          const next = chaveiroBulkItems[selectedChaveiroIndex + 1];
                          if (next) onSelectChaveiroBulkItem?.(next.id);
                        }}
                        title="Próxima folha"
                        className="p-1 rounded bg-[#141820] border border-[#2A303D] text-zinc-300 hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Per-sheet Swap 5 <-> 4 */}
                  <button
                    type="button"
                    onClick={() => onToggleChaveiroBulkSwap?.(selectedChaveiroItem.id)}
                    className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#131720] hover:bg-[#1B202C] border border-[#2F3746] text-amber-300 cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>
                      Inverter (5 ↔ 4) · A: {selectedChaveiroItem.swapCounts ? 4 : 5} / B:{' '}
                      {selectedChaveiroItem.swapCounts ? 5 : 4}
                    </span>
                  </button>

                  {/* Foto A dropzone + crop */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-cyan-300 block">
                      Foto A ({selectedChaveiroItem.swapCounts ? 4 : 5} cópias · 3×4)
                    </span>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setPhotoDragOver(true);
                      }}
                      onDragLeave={() => setPhotoDragOver(false)}
                      onDrop={(e) =>
                        handleFileDrop(
                          e,
                          (file) =>
                            onReplaceChaveiroSlotFile?.(selectedChaveiroItem.id, 'A', file),
                          setPhotoDragOver
                        )
                      }
                      onClick={() => chaveiroSlotAInputRef.current?.click()}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          chaveiroSlotAInputRef.current?.click();
                        }
                      }}
                      className={`rounded-lg border border-dashed p-2.5 transition-colors cursor-pointer ${
                        photoDragOver
                          ? 'border-cyan-400 bg-cyan-500/10'
                          : 'border-cyan-500/40 bg-[#0E1116] hover:border-cyan-400'
                      }`}
                    >
                      {selectedChaveiroItem.photoA ? (
                        <div className="flex items-center gap-2.5">
                          <img
                            src={selectedChaveiroItem.photoA.objectUrl}
                            alt="Miniatura Foto A"
                            className="w-10 h-14 object-contain bg-white rounded border border-[#2A303D] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-zinc-100 truncate">
                              {selectedChaveiroItem.photoA.fileName}
                            </p>
                            <p className="text-[10px] font-mono tabular-nums text-zinc-400 mt-0.5">
                              {selectedChaveiroItem.photoA.sourceDimensions.w} ×{' '}
                              {selectedChaveiroItem.photoA.sourceDimensions.h} px
                            </p>
                            <div className="flex items-center gap-3 mt-1.5">
                              <span className="text-[11px] font-medium text-cyan-400 hover:underline">
                                Substituir
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onClearChaveiroSlot?.(selectedChaveiroItem.id, 'A');
                                }}
                                className="text-[11px] font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
                              >
                                Limpar
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5 py-0.5">
                          <div className="w-9 h-9 rounded-lg bg-[#1A1E26] flex items-center justify-center shrink-0 text-cyan-400">
                            <Upload className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-zinc-200">
                              Enviar Foto A (recorte 3:4)
                            </p>
                            <p className="text-[10px] text-zinc-500 mt-0.5">
                              Arraste ou clique aqui
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                    {selectedChaveiroItem.photoA && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenChaveiroBulkCrop?.(selectedChaveiroItem.id, 'A')
                        }
                        className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 bg-cyan-500/12 hover:bg-cyan-500/20 border border-cyan-500/35 rounded-lg transition-colors cursor-pointer"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        <span>Recortar Foto A (3:4)</span>
                      </button>
                    )}
                  </div>

                  {/* Foto B dropzone + crop */}
                  <div className="space-y-1.5 pt-2 border-t border-amber-500/20">
                    <span className="text-xs font-medium text-amber-300 block">
                      Foto B ({selectedChaveiroItem.swapCounts ? 5 : 4} cópias · 3×4)
                    </span>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setPhotoBDragOver(true);
                      }}
                      onDragLeave={() => setPhotoBDragOver(false)}
                      onDrop={(e) =>
                        handleFileDrop(
                          e,
                          (file) =>
                            onReplaceChaveiroSlotFile?.(selectedChaveiroItem.id, 'B', file),
                          setPhotoBDragOver
                        )
                      }
                      onClick={() => chaveiroSlotBInputRef.current?.click()}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          chaveiroSlotBInputRef.current?.click();
                        }
                      }}
                      className={`rounded-lg border border-dashed p-2.5 transition-colors cursor-pointer ${
                        photoBDragOver
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-amber-500/45 bg-[#0E1116] hover:border-amber-400'
                      }`}
                    >
                      {selectedChaveiroItem.photoB ? (
                        <div className="flex items-center gap-2.5">
                          <img
                            src={selectedChaveiroItem.photoB.objectUrl}
                            alt="Miniatura Foto B"
                            className="w-10 h-14 object-contain bg-white rounded border border-[#2A303D] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-zinc-100 truncate">
                              {selectedChaveiroItem.photoB.fileName}
                            </p>
                            <p className="text-[10px] font-mono tabular-nums text-zinc-400 mt-0.5">
                              {selectedChaveiroItem.photoB.sourceDimensions.w} ×{' '}
                              {selectedChaveiroItem.photoB.sourceDimensions.h} px
                            </p>
                            <div className="flex items-center gap-3 mt-1.5">
                              <span className="text-[11px] font-medium text-amber-400 hover:underline">
                                Substituir
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onClearChaveiroSlot?.(selectedChaveiroItem.id, 'B');
                                }}
                                className="text-[11px] font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
                              >
                                Limpar
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5 py-0.5">
                          <div className="w-9 h-9 rounded-lg bg-[#1A1E26] flex items-center justify-center shrink-0 text-amber-400">
                            <Upload className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-zinc-200">
                              Enviar Foto B (recorte 3:4)
                            </p>
                            <p className="text-[10px] text-zinc-500 mt-0.5">
                              Arraste ou clique aqui
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                    {selectedChaveiroItem.photoB && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenChaveiroBulkCrop?.(selectedChaveiroItem.id, 'B')
                        }
                        className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/35 rounded-lg transition-colors cursor-pointer"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        <span>Recortar Foto B (3:4)</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {isMontagem || isChaveiroBulk ? null : isBulkMode ? (
            <div className="space-y-2">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setPhotoDragOver(true);
                }}
                onDragLeave={() => setPhotoDragOver(false)}
                onDrop={handlePhotoDrop}
                className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
                  photoDragOver
                    ? 'border-amber-400 bg-amber-500/10'
                    : 'border-[#262C37] bg-[#0E1116]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar mais fotos</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearBulkItems}
                    className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Limpar lote</span>
                  </button>
                </div>

                <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
                  {polaroidBulkItems.map((item, idx) => {
                    const active = item.id === selectedBulkId;
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectBulkItem?.(item.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectBulkItem?.(item.id);
                          }
                        }}
                        className={`flex items-center gap-2 p-1.5 rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-500/50 text-zinc-100'
                            : 'bg-[#0B0D10] border-[#222731] text-zinc-300 hover:border-zinc-600'
                        }`}
                      >
                        <img
                          src={item.objectUrl}
                          alt={`Miniatura ${idx + 1}`}
                          className="w-8 h-8 rounded object-cover bg-white shrink-0 border border-[#2C3340]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-mono font-bold px-1 rounded ${
                                active
                                  ? 'bg-amber-500 text-zinc-950'
                                  : 'bg-[#1A1F28] text-zinc-400'
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            <span className="text-[11px] font-medium truncate">
                              {item.fileName}
                            </span>
                          </div>
                          {isPolaroid && item.caption.trim() && (
                            <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                              {item.caption.trim()}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          title="Remover foto da fila"
                          aria-label={`Remover item #${idx + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveBulkItem?.(item.id);
                          }}
                          className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setPhotoDragOver(true);
              }}
              onDragLeave={() => setPhotoDragOver(false)}
              onDrop={handlePhotoDrop}
              onClick={() => {
                if (isSquareCropMode && activeThumbUrl) {
                  photoReplaceInputRef.current?.click();
                } else {
                  photoInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (isSquareCropMode && activeThumbUrl) {
                    photoReplaceInputRef.current?.click();
                  } else {
                    photoInputRef.current?.click();
                  }
                }
              }}
              className={`rounded-lg border border-dashed p-3 transition-colors cursor-pointer ${
                photoDragOver
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-[#2E3543] bg-[#0E1116] hover:border-zinc-500'
              }`}
            >
              {activeThumbUrl ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3">
                    <img
                      src={activeThumbUrl}
                      alt={isSquareCropMode ? `Miniatura ${spec.labelShort}` : 'Miniatura da foto'}
                      referrerPolicy="no-referrer"
                      className={
                        isSquareCropMode
                          ? 'w-14 h-14 object-contain bg-white rounded border border-[#2A303D] shrink-0'
                          : 'w-12 h-16 object-cover rounded border border-[#2A303D] shrink-0'
                      }
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-zinc-100 truncate">
                        {singleDisplayName || 'Foto carregada'}
                      </p>
                      {singleDisplayDimensions && (
                        <p className="text-[11px] font-mono tabular-nums text-zinc-400 mt-0.5">
                          {singleDisplayDimensions.w} × {singleDisplayDimensions.h} px
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isSquareCropMode) {
                              photoReplaceInputRef.current?.click();
                            } else {
                              photoInputRef.current?.click();
                            }
                          }}
                          className="text-[11px] font-medium text-amber-400 hover:underline cursor-pointer"
                        >
                          Substituir
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClearPhoto();
                          }}
                          className="text-[11px] font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Limpar
                        </button>
                      </div>
                    </div>
                  </div>
                  {isSquareCropMode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        photoInputRef.current?.click();
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-md transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar mais fotos</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-3 py-1">
                  <div className="w-10 h-10 rounded-lg bg-[#1A1E26] flex items-center justify-center shrink-0 text-zinc-400">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-200">
                      {isSquareCropMode
                        ? 'Envie 1 foto (recorte 1:1) ou várias (Lote)'
                        : isCustom
                          ? 'Envie 1 foto (recorte proporcional)'
                          : `Arraste a foto ${spec.labelShort} ou clique aqui`}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {isCalMode
                        ? 'Preenche as 6 fotos + mini-foto (JPG, PNG, WebP)'
                        : isCustom && customMetrics
                          ? `Replica ${customMetrics.cols}×${customMetrics.rows} (${customMetrics.cols * customMetrics.rows} fotos) · JPG, PNG, WebP`
                          : isSquareCropMode
                            ? `1 foto abre recorte 1:1 · 2+ fotos ativam Lote ${spec.labelShort} (.ZIP)`
                            : `Preenche as ${totalPhotos} posições ${spec.labelShort} (JPG, PNG, WebP)`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {isCustom && photoPreviewUrl && (
            <button
              type="button"
              onClick={() => onOpenCustomCrop?.()}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border-amber-500/35"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>
                Recortar Foto (
                {String(Number(config.customPhotoWCm.toFixed(2))).replace('.', ',')}×
                {String(Number(config.customPhotoHCm.toFixed(2))).replace('.', ',')} cm)
              </span>
            </button>
          )}

          {isClienteMode && !isChaveiroBulk && photoPreviewUrl && (
            <button
              type="button"
              onClick={() => onOpenClienteCrop?.('A')}
              className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                isChaveiroMode
                  ? 'text-cyan-300 bg-cyan-500/12 hover:bg-cyan-500/20 border-cyan-500/35'
                  : 'text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border-amber-500/35'
              }`}
            >
              <Crop className="w-3.5 h-3.5" />
              <span>
                {isChaveiroMode
                  ? 'Recortar Foto A (3:4)'
                  : polaroidCroppedPreviewUrl
                    ? 'Reajustar Recorte 3:4 (Zoom / Borda Branca)'
                    : 'Ajustar Recorte 3:4'}
              </span>
            </button>
          )}

          {/* Foto B + Inverter 5↔4 + Lote de Pares (.ZIP) for single Chaveiro mode */}
          {isChaveiroMode && !isChaveiroBulk && (
            <div className="space-y-2 pt-2 border-t border-[#232832]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-200">
                  Foto B ({config.clienteSwapCounts ? '5' : '4'} cópias · 3×4)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      clienteSwapCounts: !prev.clienteSwapCounts,
                    }))
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border border-[#2F3746] bg-[#161B23] hover:bg-[#1E2530] text-amber-300 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>
                    Inverter (5 ↔ 4)
                  </span>
                </button>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setPhotoBDragOver(true);
                }}
                onDragLeave={() => setPhotoBDragOver(false)}
                onDrop={(e) =>
                  handleFileDrop(
                    e,
                    (file) => onSelectClienteBFile?.(file),
                    setPhotoBDragOver
                  )
                }
                onClick={() => photoBInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    photoBInputRef.current?.click();
                  }
                }}
                className={`rounded-lg border border-dashed p-3 transition-colors cursor-pointer ${
                  photoBDragOver
                    ? 'border-amber-400 bg-amber-500/10'
                    : 'border-amber-500/40 bg-[#0E1116] hover:border-amber-400'
                }`}
              >
                {activeBThumbUrl ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={activeBThumbUrl}
                      alt="Miniatura Foto B"
                      className="w-12 h-16 object-contain bg-white rounded border border-[#2A303D] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-zinc-100 truncate">
                        {clienteBName || 'Foto B carregada'}
                      </p>
                      {clienteBDimensions && (
                        <p className="text-[11px] font-mono tabular-nums text-zinc-400 mt-0.5">
                          {clienteBDimensions.w} × {clienteBDimensions.h} px
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        <span className="text-[11px] font-medium text-amber-400 hover:underline">
                          Substituir
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClearClienteB?.();
                          }}
                          className="text-[11px] font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Limpar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 py-1">
                    <div className="w-10 h-10 rounded-lg bg-[#1A1E26] flex items-center justify-center shrink-0 text-amber-400">
                      <Upload className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-200">
                        Enviar Foto B (recorte 3:4)
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">
                        Preenche as {config.clienteSwapCounts ? '5' : '4'} posições restantes da folha
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {clienteBPreviewUrl && (
                <button
                  type="button"
                  onClick={() => onOpenClienteCrop?.('B')}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/35 rounded-lg transition-colors cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Recortar Foto B (3:4)</span>
                </button>
              )}

              <p className="text-[11px] text-zinc-500 text-center pt-0.5">
                Clique em <span className="font-mono font-bold text-zinc-300">+</span> ao lado da folha no Canvas para adicionar mais folhas.
              </p>
            </div>
          )}

          {isSquareCropMode && !isBulkMode && singleSquareItem && (
            <button
              type="button"
              onClick={onOpenPolaroidCrop}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-amber-300 bg-amber-500/12 hover:bg-amber-500/20 border border-amber-500/35 rounded-lg transition-colors cursor-pointer"
            >
              <Crop className="w-3.5 h-3.5" />
              <span>
                {singleSquareItem.croppedPreviewUrl
                  ? 'Reajustar Recorte 1:1 (Zoom / Borda Branca)'
                  : 'Ajustar Recorte 1:1'}
              </span>
            </button>
          )}

          {isBolaNatal && isBulkMode && selectedBulkItem && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/35 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-300">
                    Folha #{selectedBulkIndex + 1} de {polaroidBulkItems.length}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {selectedBulkItem.fileName}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={selectedBulkIndex <= 0}
                    onClick={() => {
                      const prev = polaroidBulkItems[selectedBulkIndex - 1];
                      if (prev) onSelectBulkItem?.(prev.id);
                    }}
                    title="Folha anterior"
                    className="p-1 rounded bg-[#141820] border border-[#2A303D] text-zinc-300 hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedBulkIndex >= polaroidBulkItems.length - 1}
                    onClick={() => {
                      const next = polaroidBulkItems[selectedBulkIndex + 1];
                      if (next) onSelectBulkItem?.(next.id);
                    }}
                    title="Próxima folha"
                    className="p-1 rounded bg-[#141820] border border-[#2A303D] text-zinc-300 hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenBulkItemCrop?.(selectedBulkItem.id)}
                className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-300 bg-[#131720] hover:bg-[#1B202C] border border-amber-500/40 rounded-md transition-colors cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Recortar / Ajustar 1:1 desta foto</span>
              </button>
            </div>
          )}
        </div>

        {/* Pocket Calendar — only in 3x4_cal */}
        {isCalMode && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-200">
                Calendário de Bolso
              </span>
              <span className="text-[11px] font-mono text-zinc-400">
                {isCustomCalendar ? 'Cache localStorage' : 'Padrão 2027.png ativo'}
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setCalDragOver(true);
              }}
              onDragLeave={() => setCalDragOver(false)}
              onDrop={(e) => handleFileDrop(e, onSelectCalendarFile, setCalDragOver)}
              className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                calDragOver
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-[#262C37] bg-[#0E1116]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-200 truncate">
                    {isCustomCalendar
                      ? calendarName || 'Calendário personalizado'
                      : '2027.png (Padrão Embutido)'}
                  </p>
                  <p className="text-[11px] text-zinc-500 truncate">
                    {isCustomCalendar
                      ? 'Salvo automaticamente no navegador'
                      : 'Envie outra imagem para substituir'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => calInputRef.current?.click()}
                  className="px-2.5 py-1.5 text-xs font-medium text-zinc-200 bg-[#1A1E26] hover:bg-[#232934] border border-[#2A303D] rounded transition-colors cursor-pointer"
                >
                  Trocar
                </button>
                {isCustomCalendar && (
                  <button
                    type="button"
                    onClick={onClearCalendar}
                    title="Limpar cache e restaurar o 2027.png padrão"
                    className="p-1.5 text-zinc-400 hover:text-rose-400 bg-[#1A1E26] hover:bg-[#232934] border border-[#2A303D] rounded transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SVG Guide Overlay Opacity */}
        <div className="pt-1 space-y-2">
          <NumericSliderRow
            label={
              isCalMode
                ? 'Guia modelo 3x4.svg (somente preview)'
                : isPolaroid
                  ? 'Guia SVG Polaroid 9×12 (somente preview)'
                  : isCustom || isMontagem
                    ? `Guia da Grade ${dims.cmLabel} (somente preview)`
                    : `Guia SVG ${spec.labelShort} (somente preview)`
            }
            unit="%"
            value={config.guideOpacity}
            min={0}
            max={100}
            step={5}
            decimals={0}
            onChange={(val) =>
              onChangeConfig((prev) => ({
                ...prev,
                guideOpacity: Math.min(100, Math.max(0, val)),
              }))
            }
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onChangeConfig((prev) => ({ ...prev, guideOpacity: 0 }))
              }
              className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                config.guideOpacity === 0
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-[#0E1116] text-zinc-400 border-[#262C37] hover:text-zinc-200'
              }`}
            >
              Ocultar guia
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeConfig((prev) => ({ ...prev, guideOpacity: 45 }))
              }
              className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                config.guideOpacity === 45
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-[#0E1116] text-zinc-400 border-[#262C37] hover:text-zinc-200'
              }`}
            >
              Conferência 45%
            </button>
          </div>
        </div>
      </AccordionSection>

      {/* 2. Polaroid Caption Section — only in 'polaroid' */}
      {isPolaroid && (
        <AccordionSection
          title={
            isBulkMode && selectedBulkIndex >= 0
              ? `Legenda · Polaroid #${selectedBulkIndex + 1} de ${polaroidBulkItems.length}`
              : 'Legenda Polaroid (Texto + Emojis)'
          }
          icon={<Type className="w-4 h-4" />}
          isOpen={openSections.caption}
          onToggle={() => toggle('caption')}
        >
          {isBulkMode && selectedBulkItem && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/35 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-300">
                    Editando Polaroid #{selectedBulkIndex + 1} de {polaroidBulkItems.length}
                  </div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {selectedBulkItem.fileName}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={selectedBulkIndex <= 0}
                    onClick={() => {
                      const prev = polaroidBulkItems[selectedBulkIndex - 1];
                      if (prev) onSelectBulkItem?.(prev.id);
                    }}
                    title="Polaroid anterior"
                    className="p-1 rounded bg-[#141820] border border-[#2A303D] text-zinc-300 hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedBulkIndex >= polaroidBulkItems.length - 1}
                    onClick={() => {
                      const next = polaroidBulkItems[selectedBulkIndex + 1];
                      if (next) onSelectBulkItem?.(next.id);
                    }}
                    title="Próxima Polaroid"
                    className="p-1 rounded bg-[#141820] border border-[#2A303D] text-zinc-300 hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenBulkItemCrop?.(selectedBulkItem.id)}
                className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-300 bg-[#131720] hover:bg-[#1B202C] border border-amber-500/40 rounded-md transition-colors cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Recortar / Ajustar 1:1 desta foto</span>
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="polaroid-caption-input"
                className="text-xs font-medium text-zinc-300"
              >
                Texto abaixo da foto (múltiplas linhas)
              </label>
              {activeCaption && (
                <button
                  type="button"
                  onClick={() => updatePolaroidCaptionFields({ caption: '' })}
                  className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  Limpar texto
                </button>
              )}
            </div>
            <textarea
              id="polaroid-caption-input"
              rows={3}
              value={activeCaption}
              onChange={(e) =>
                updatePolaroidCaptionFields({ caption: e.target.value })
              }
              placeholder="Ex.: Nosso dia especial ✨❤️&#10;17/12/2026"
              className="w-full rounded-lg bg-[#0B0D10] border border-[#262C37] focus:border-amber-500 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none resize-y"
            />
          </div>

          {/* Font family selector */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-zinc-300 block">
              Fonte manuscrita
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {POLAROID_FONTS.map((f) => {
                const active = activeFont === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      updatePolaroidCaptionFields({
                        font: f.id as PolaroidFontFamily,
                      })
                    }
                    className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                        : 'bg-[#0E1116] border-[#262C37] text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    <div
                      className="text-base leading-tight truncate"
                      style={{ fontFamily: `"${f.id}", sans-serif` }}
                    >
                      {f.label}
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-0.5 truncate">
                      {f.hint}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Curated handwritten & marker fonts dropdown */}
            <div className="space-y-1">
              <label
                htmlFor="polaroid-font-select"
                className="text-[11px] text-zinc-400 block"
              >
                Mais fontes estilo Polaroid
              </label>
              <select
                id="polaroid-font-select"
                value={activeFont}
                onChange={(e) => {
                  const nextFont = e.target.value;
                  updatePolaroidCaptionFields({ font: nextFont });
                }}
                className="w-full rounded-lg bg-[#0B0D10] border border-[#262C37] focus:border-amber-500 px-2.5 py-2 text-xs text-zinc-100 focus:outline-none cursor-pointer"
              >
                <optgroup label="Atalhos rápidos">
                  {POLAROID_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label} — {f.hint}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Manuscritas, marcador e caligráficas">
                  {POLAROID_EXTRA_FONTS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label} — {f.hint}
                    </option>
                  ))}
                </optgroup>
                {isCustomPolaroidFont && (
                  <optgroup label="Fonte personalizada">
                    <option value={activeFont}>
                      {activeFont} (Google Fonts)
                    </option>
                  </optgroup>
                )}
              </select>
            </div>

            {/* Free-text Google Fonts loader */}
            <div className="space-y-1">
              <label
                htmlFor="polaroid-custom-font-input"
                className="text-[11px] text-zinc-400 block"
              >
                Nome exato no Google Fonts
              </label>
              <div className="flex gap-1.5">
                <input
                  id="polaroid-custom-font-input"
                  type="text"
                  value={customFontInput}
                  onChange={(e) => {
                    setCustomFontInput(e.target.value);
                    if (customFontStatus) setCustomFontStatus(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleLoadCustomFont();
                    }
                  }}
                  placeholder="Ex.: Courgette ou Rochester"
                  className="flex-1 min-w-0 rounded-lg bg-[#0B0D10] border border-[#262C37] focus:border-amber-500 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleLoadCustomFont()}
                  disabled={isLoadingCustomFont || !customFontInput.trim()}
                  className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#1A1F28] hover:bg-[#232A36] disabled:opacity-50 disabled:cursor-not-allowed border border-[#2E3645] text-xs font-medium text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isLoadingCustomFont ? 'Carregando...' : 'Carregar fonte'}
                </button>
              </div>
              {customFontStatus && (
                <p
                  className={`text-[11px] leading-snug ${
                    customFontStatus.type === 'error'
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {customFontStatus.text}
                </p>
              )}
            </div>
          </div>

          <NumericSliderRow
            label="Tamanho da fonte"
            unit="mm"
            value={activeFontSizeMm}
            min={2.5}
            max={12.0}
            step={0.1}
            decimals={1}
            subLabel={`${Math.round(activeFontSizeMm * PPMM)} px`}
            onChange={(val) =>
              updatePolaroidCaptionFields({
                fontSizeMm: Math.max(2, Math.min(15, val)),
              })
            }
          />

          <NumericSliderRow
            label="Ajuste vertical da legenda (Y)"
            unit="mm"
            value={activeCaptionOffsetYMm}
            min={-15}
            max={15}
            step={0.2}
            decimals={1}
            subLabel={`${Math.round(activeCaptionOffsetYMm * PPMM)} px`}
            onChange={(val) =>
              updatePolaroidCaptionFields({ captionOffsetYMm: val })
            }
          />

          {/* Text Color */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-zinc-300">
              Cor da legenda
            </span>
            <div className="flex items-center gap-1.5">
              {['#18181B', '#475569', '#92400E', '#BE123C', '#1D4ED8'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => updatePolaroidCaptionFields({ textColor: hex })}
                  title={hex}
                  className={`w-5 h-5 rounded border cursor-pointer ${
                    activeTextColor.toUpperCase() === hex
                      ? 'border-amber-400 ring-1 ring-amber-400'
                      : 'border-[#374050]'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <label className="flex items-center gap-1 bg-[#0B0D10] border border-[#262C37] rounded px-1.5 py-0.5 cursor-pointer">
                <input
                  type="color"
                  value={activeTextColor}
                  onChange={(e) =>
                    updatePolaroidCaptionFields({
                      textColor: e.target.value.toUpperCase(),
                    })
                  }
                  className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                />
                <span className="text-[11px] font-mono text-zinc-300">
                  {activeTextColor.toUpperCase()}
                </span>
              </label>
            </div>
          </div>

          {isBulkMode && (
            <div className="pt-1 space-y-1.5 border-t border-[#232832]">
              <button
                type="button"
                onClick={handleApplyStyleToAllClick}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-zinc-100 bg-[#1A1F28] hover:bg-[#232A36] border border-[#323B4C] rounded-lg transition-colors cursor-pointer"
              >
                <CopyCheck className="w-3.5 h-3.5 text-amber-400" />
                <span>Aplicar fonte/estilo desta legenda a todas</span>
              </button>
              {styleAppliedMsg ? (
                <p className="text-[11px] text-emerald-400 text-center font-medium">
                  {styleAppliedMsg}
                </p>
              ) : (
                <p className="text-[10px] text-zinc-500 text-center">
                  Copia fonte, tamanho, cor e posição Y preservando o texto de cada foto.
                </p>
              )}
            </div>
          )}
        </AccordionSection>
      )}

      {/* 3. Grade das Fotos / Enquadramento Polaroid / Bola de Natal */}
      <AccordionSection
        title={
          isCalMode
            ? 'Grade das 6 Fotos 3×4'
            : isClienteMode
              ? 'Grade das 9 Fotos 3×4 (10×15)'
              : isCustom
                ? 'Cartela Personalizada (300 ppcm)'
                : isMontagem
                  ? 'Montagem Personalizada (300 ppcm)'
                  : isPolaroid
                    ? 'Enquadramento 9×12 (EZ Controller)'
                    : isBolaNatal
                      ? 'Tamanho & Espaçamento (10×15)'
                      : `Grade das 4 Fotos ${spec.labelShort}`
        }
        icon={<Grid3X3 className="w-4 h-4" />}
        isOpen={openSections.grid}
        onToggle={() => toggle('grid')}
      >
        {isPolaroid ? (
          <>
            <NumericSliderRow
              label="Tamanho da foto quadrada (1:1)"
              unit="cm"
              value={config.polaroidPhotoSizeCm}
              min={5.0}
              max={8.8}
              step={0.05}
              decimals={2}
              subLabel={`${polaroidSizePx}×${polaroidSizePx} px`}
              onChange={(val) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  polaroidPhotoSizeCm: Math.max(3, Math.min(8.9, val)),
                }))
              }
            />
            <div className="rounded-lg bg-[#0B0D10] border border-[#232832] px-3 py-2 text-[11px] font-mono tabular-nums text-zinc-400 space-y-1">
              <div className="flex items-center justify-between">
                <span>Centralização horizontal</span>
                <span className="text-zinc-200">
                  x={polaroidXPx} px ({(polaroidXPx / PPCM).toFixed(2)} cm)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Centralização vertical</span>
                <span className="text-zinc-200">
                  y={polaroidYPx} px ({(polaroidYPx / PPCM).toFixed(2)} cm)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Faixa inferior para legenda</span>
                <span className="text-zinc-200">
                  {(polaroidBottomPx / PPCM).toFixed(2)} cm ({polaroidBottomPx} px)
                </span>
              </div>
            </div>
          </>
        ) : isBolaNatal && bolaMetrics ? (
          <>
            {/* Quick diameter presets */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-300 block">
                Tamanhos rápidos (diâmetro)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {BOLA_NATAL_PRESET_CMS.map((presetCm) => {
                  const active = Math.abs(config.bolaSizeCm - presetCm) < 0.01;
                  return (
                    <button
                      key={presetCm}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => {
                          const nextMetrics = computeBolaNatalMetrics(
                            presetCm,
                            prev.bolaGapCm,
                            prev.bolaScalePercent
                          );
                          return {
                            ...prev,
                            bolaSizeCm: presetCm,
                            bolaGapCm: Math.min(
                              prev.bolaGapCm,
                              Number(nextMetrics.maxGapCm.toFixed(2))
                            ),
                          };
                        })
                      }
                      className={`px-2 py-2 text-xs rounded-lg border transition-colors cursor-pointer font-mono tabular-nums ${
                        active
                          ? 'bg-amber-500 text-zinc-950 border-amber-400 font-bold'
                          : 'bg-[#0E1116] text-zinc-200 border-[#262C37] hover:border-zinc-500 font-medium'
                      }`}
                    >
                      {String(presetCm).replace('.', ',')} cm
                    </button>
                  );
                })}
              </div>
            </div>

            <NumericSliderRow
              label="Tamanho da bola (1:1)"
              unit="cm"
              value={config.bolaSizeCm}
              min={BOLA_NATAL_MIN_SIZE_CM}
              max={BOLA_NATAL_MAX_SIZE_CM}
              step={0.05}
              decimals={2}
              subLabel={`${bolaMetrics.sizePx}×${bolaMetrics.sizePx} px`}
              onChange={(val) =>
                onChangeConfig((prev) => {
                  const clampedSize = Math.max(
                    BOLA_NATAL_MIN_SIZE_CM,
                    Math.min(BOLA_NATAL_MAX_SIZE_CM, val)
                  );
                  const nextMetrics = computeBolaNatalMetrics(
                    clampedSize,
                    prev.bolaGapCm,
                    prev.bolaScalePercent
                  );
                  return {
                    ...prev,
                    bolaSizeCm: clampedSize,
                    bolaGapCm: Math.min(
                      prev.bolaGapCm,
                      Number(nextMetrics.maxGapCm.toFixed(2))
                    ),
                  };
                })
              }
            />

            <NumericSliderRow
              label="Calibração / Escala de Impressão"
              unit="%"
              value={bolaMetrics.scalePercent}
              min={BOLA_NATAL_MIN_SCALE_PERCENT}
              max={BOLA_NATAL_MAX_SCALE_PERCENT}
              step={0.5}
              decimals={1}
              subLabel={`padrão ${BOLA_NATAL_DEFAULT_SCALE_PERCENT}%`}
              onChange={(val) =>
                onChangeConfig((prev) => {
                  const clampedScale = Math.max(
                    BOLA_NATAL_MIN_SCALE_PERCENT,
                    Math.min(BOLA_NATAL_MAX_SCALE_PERCENT, Number(val.toFixed(1)))
                  );
                  const nextMetrics = computeBolaNatalMetrics(
                    prev.bolaSizeCm,
                    prev.bolaGapCm,
                    clampedScale
                  );
                  return {
                    ...prev,
                    bolaScalePercent: clampedScale,
                    bolaGapCm: Math.min(
                      prev.bolaGapCm,
                      Number(nextMetrics.maxGapCm.toFixed(2))
                    ),
                  };
                })
              }
            />

            <NumericSliderRow
              label="Distância entre as bolas"
              unit="cm"
              value={bolaMetrics.gapCm}
              min={0}
              max={Math.max(0.05, Number(bolaMetrics.maxGapCm.toFixed(2)))}
              step={0.05}
              decimals={2}
              subLabel={`${bolaMetrics.gapPx} px`}
              onChange={(val) =>
                onChangeConfig((prev) => {
                  const m = computeBolaNatalMetrics(
                    prev.bolaSizeCm,
                    val,
                    prev.bolaScalePercent
                  );
                  return {
                    ...prev,
                    bolaGapCm: Math.max(0, Math.min(m.maxGapCm, val)),
                  };
                })
              }
            />

            <div className="rounded-lg bg-[#0B0D10] border border-[#232832] px-3 py-2 text-[11px] font-mono tabular-nums text-zinc-400 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span>Saída calibrada</span>
                <span className="text-amber-300 font-semibold">
                  {String(Number(config.bolaSizeCm.toFixed(2))).replace('.', ',')} cm ·{' '}
                  {String(Number(bolaMetrics.scalePercent.toFixed(1))).replace('.', ',')}% →{' '}
                  {bolaMetrics.sizePx}×{bolaMetrics.sizePx} px
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Centralização X</span>
                <span className="text-zinc-200">
                  x={Math.round(bolaMetrics.x)} px ({(bolaMetrics.x / PPCM).toFixed(2)} cm)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Posições Y (topo / base)</span>
                <span className="text-zinc-200">
                  y1={Math.round(bolaMetrics.y1)} · y2={Math.round(bolaMetrics.y2)} px
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Margens superior e inferior</span>
                <span className="text-emerald-400">
                  {bolaMetrics.marginCm.toFixed(2).replace('.', ',')} cm cada (simétrico)
                </span>
              </div>
            </div>
          </>
        ) : isClienteMode ? (
          <>
            {isChaveiroBulk && (
              <p className="text-[11px] text-zinc-400 leading-snug bg-[#0E1116] border border-[#232832] rounded-md px-2.5 py-1.5">
                Configurações globais: aplicadas igualmente a todas as {chaveiroBulkItems.length} folhas do lote.
              </p>
            )}
            <NumericSliderRow
              label="Espaçamento horizontal"
              unit="mm"
              value={config.gridGapHMm}
              min={0}
              max={4}
              step={0.1}
              decimals={2}
              subLabel={`${Math.round(config.gridGapHMm * PPMM)} px`}
              onChange={(val) =>
                onChangeConfig((prev) => ({ ...prev, gridGapHMm: Math.max(0, val) }))
              }
            />
            <NumericSliderRow
              label="Espaçamento vertical"
              unit="mm"
              value={config.gridGapVMm}
              min={0}
              max={8}
              step={0.1}
              decimals={2}
              subLabel={`${Math.round(config.gridGapVMm * PPMM)} px`}
              onChange={(val) =>
                onChangeConfig((prev) => ({ ...prev, gridGapVMm: Math.max(0, val) }))
              }
            />
            <NumericSliderRow
              label="Deslocamento X da grade"
              unit="mm"
              value={config.gridOffsetXMm}
              min={-8}
              max={8}
              step={0.1}
              decimals={2}
              subLabel={clienteFirstRect ? `x=${Math.round(clienteFirstRect.x)} px` : undefined}
              onChange={(val) =>
                onChangeConfig((prev) => ({ ...prev, gridOffsetXMm: val }))
              }
            />
            <NumericSliderRow
              label="Deslocamento Y da grade"
              unit="mm"
              value={config.gridOffsetYMm}
              min={-15}
              max={15}
              step={0.1}
              decimals={2}
              subLabel={clienteFirstRect ? `y=${Math.round(clienteFirstRect.y)} px` : undefined}
              onChange={(val) =>
                onChangeConfig((prev) => ({ ...prev, gridOffsetYMm: val }))
              }
            />
            <button
              type="button"
              onClick={() =>
                onChangeConfig((prev) => ({
                  ...prev,
                  gridOffsetXMm: 0,
                  gridOffsetYMm: 0,
                }))
              }
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-zinc-100 bg-[#1A1F28] hover:bg-[#232A36] border border-[#2F3746] rounded-lg transition-colors cursor-pointer"
            >
              <AlignCenter className="w-3.5 h-3.5 text-amber-400" />
              <span>Centralizar na folha</span>
            </button>
            <div className="space-y-2.5 pt-2 border-t border-[#232832]">
              <NumericSliderRow
                label="Calibração / Escala de Impressão"
                unit="%"
                value={printScalePercent}
                min={PRINT_SCALE_MIN_PERCENT}
                max={PRINT_SCALE_MAX_PERCENT}
                step={0.5}
                decimals={1}
                subLabel={`padrão ${PRINT_SCALE_DEFAULT_PERCENT}%`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    printScalePercent: Math.max(
                      PRINT_SCALE_MIN_PERCENT,
                      Math.min(PRINT_SCALE_MAX_PERCENT, Number(val.toFixed(1)))
                    ),
                  }))
                }
              />
              <div className="rounded-lg bg-[#0B0D10] border border-[#232832] px-3 py-2 text-[11px] font-mono tabular-nums text-zinc-400 flex items-center justify-between gap-2">
                <span>Saída calibrada</span>
                <span className="text-amber-300 font-semibold">
                  3×4 cm · {String(Number(printScalePercent.toFixed(1))).replace('.', ',')}% →{' '}
                  {calibratedPhotoW}×{calibratedPhotoH} px
                </span>
              </div>
            </div>
          </>
        ) : isCustom && customMetrics ? (
          <>
            {/* Sheet size presets */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">
                  Tamanho da folha (300 ppcm)
                </span>
                <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                  {dims.w}×{dims.h} px
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {CUSTOM_SHEET_SIZES.map((sheet) => {
                  const active = config.customSheetId === sheet.id;
                  return (
                    <button
                      key={sheet.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) =>
                          normalizeCustomConfig({
                            ...prev,
                            customSheetId: sheet.id,
                          })
                        )
                      }
                      className={`px-2 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer font-mono tabular-nums ${
                        active
                          ? 'bg-amber-500 text-zinc-950 border-amber-400 font-bold'
                          : 'bg-[#0E1116] text-zinc-200 border-[#262C37] hover:border-zinc-500 font-medium'
                      }`}
                    >
                      {sheet.wCm}×{sheet.hCm}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Orientation toggle */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0D10] border border-[#232832] rounded-lg">
              {(
                [
                  ['portrait', `Retrato ${dims.portraitCmLabel}`],
                  ['landscape', `Paisagem ${dims.landscapeCmLabel}`],
                ] as [Orientation, string][]
              ).map(([ori, label]) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) =>
                      normalizeCustomConfig({
                        ...prev,
                        orientation: ori,
                      })
                    )
                  }
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    config.orientation === ori
                      ? 'bg-amber-500 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Photo dimensions */}
            <div className="space-y-2.5 pt-2 border-t border-[#232832]">
              <label className="flex items-center justify-between gap-2 text-xs text-zinc-200 cursor-pointer">
                <span>Travar proporção da foto</span>
                <input
                  type="checkbox"
                  checked={config.customKeepAspect}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      customKeepAspect: e.target.checked,
                      customAspectRatio:
                        e.target.checked && prev.customPhotoHCm > 0
                          ? prev.customPhotoWCm / prev.customPhotoHCm
                          : prev.customAspectRatio,
                    }))
                  }
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
              </label>

              <NumericSliderRow
                label="Largura da foto"
                unit="cm"
                value={customMetrics.nominalPhotoWCm}
                min={0.5}
                max={Number((customMetrics.sheetW / (PPCM * (customMetrics.scalePercent / 100))).toFixed(2))}
                step={0.05}
                decimals={2}
                subLabel={`${customMetrics.photoWPx} px`}
                onChange={(newW) =>
                  onChangeConfig((prev) => {
                    const safeW = Math.max(0.5, newW);
                    const ratio =
                      prev.customAspectRatio > 0
                        ? prev.customAspectRatio
                        : prev.customPhotoWCm / Math.max(0.5, prev.customPhotoHCm);
                    const nextH = prev.customKeepAspect
                      ? Number((safeW / ratio).toFixed(2))
                      : prev.customPhotoHCm;
                    return normalizeCustomConfig({
                      ...prev,
                      customPhotoWCm: safeW,
                      customPhotoHCm: Math.max(0.5, nextH),
                    });
                  })
                }
              />

              <NumericSliderRow
                label="Altura da foto"
                unit="cm"
                value={customMetrics.nominalPhotoHCm}
                min={0.5}
                max={Number((customMetrics.sheetH / (PPCM * (customMetrics.scalePercent / 100))).toFixed(2))}
                step={0.05}
                decimals={2}
                subLabel={`${customMetrics.photoHPx} px`}
                onChange={(newH) =>
                  onChangeConfig((prev) => {
                    const safeH = Math.max(0.5, newH);
                    const ratio =
                      prev.customAspectRatio > 0
                        ? prev.customAspectRatio
                        : prev.customPhotoWCm / Math.max(0.5, prev.customPhotoHCm);
                    const nextW = prev.customKeepAspect
                      ? Number((safeH * ratio).toFixed(2))
                      : prev.customPhotoWCm;
                    return normalizeCustomConfig({
                      ...prev,
                      customPhotoWCm: Math.max(0.5, nextW),
                      customPhotoHCm: safeH,
                    });
                  })
                }
              />
            </div>

            {/* Dynamic repetitions & spacing */}
            <div className="space-y-2.5 pt-2 border-t border-[#232832]">
              <NumericSliderRow
                label="Repetições na horizontal (colunas)"
                unit="un"
                value={customMetrics.cols}
                min={1}
                max={customMetrics.maxCols}
                step={1}
                decimals={0}
                subLabel={`máx. ${customMetrics.maxCols}`}
                onChange={(val) =>
                  onChangeConfig((prev) =>
                    normalizeCustomConfig({
                      ...prev,
                      customCols: Math.round(val),
                    })
                  )
                }
              />
              <NumericSliderRow
                label="Repetições na vertical (linhas)"
                unit="un"
                value={customMetrics.rows}
                min={1}
                max={customMetrics.maxRows}
                step={1}
                decimals={0}
                subLabel={`máx. ${customMetrics.maxRows}`}
                onChange={(val) =>
                  onChangeConfig((prev) =>
                    normalizeCustomConfig({
                      ...prev,
                      customRows: Math.round(val),
                    })
                  )
                }
              />
              <NumericSliderRow
                label="Espaçamento horizontal"
                unit="cm"
                value={customMetrics.gapXCm}
                min={0}
                max={Math.max(0.05, Number(customMetrics.maxGapXCm.toFixed(2)))}
                step={0.05}
                decimals={2}
                subLabel={`${customMetrics.gapXPx} px`}
                onChange={(val) =>
                  onChangeConfig((prev) =>
                    normalizeCustomConfig({
                      ...prev,
                      customGapXCm: Math.max(0, val),
                    })
                  )
                }
              />
              <NumericSliderRow
                label="Espaçamento vertical"
                unit="cm"
                value={customMetrics.gapYCm}
                min={0}
                max={Math.max(0.05, Number(customMetrics.maxGapYCm.toFixed(2)))}
                step={0.05}
                decimals={2}
                subLabel={`${customMetrics.gapYPx} px`}
                onChange={(val) =>
                  onChangeConfig((prev) =>
                    normalizeCustomConfig({
                      ...prev,
                      customGapYCm: Math.max(0, val),
                    })
                  )
                }
              />
            </div>

            {/* Calibration */}
            <div className="space-y-2.5 pt-2 border-t border-[#232832]">
              <NumericSliderRow
                label="Calibração / Escala de Impressão"
                unit="%"
                value={customMetrics.scalePercent}
                min={CUSTOM_MIN_SCALE_PERCENT}
                max={CUSTOM_MAX_SCALE_PERCENT}
                step={0.5}
                decimals={1}
                subLabel={`padrão ${CUSTOM_DEFAULT_SCALE_PERCENT}%`}
                onChange={(val) =>
                  onChangeConfig((prev) =>
                    normalizeCustomConfig({
                      ...prev,
                      customScalePercent: Math.max(
                        CUSTOM_MIN_SCALE_PERCENT,
                        Math.min(CUSTOM_MAX_SCALE_PERCENT, Number(val.toFixed(1)))
                      ),
                    })
                  )
                }
              />
            </div>

            {/* Optional X/Y offsets */}
            <div className="space-y-2.5 pt-2 border-t border-[#232832]">
              <NumericSliderRow
                label="Deslocamento X da grade"
                unit="mm"
                value={config.gridOffsetXMm}
                min={-25}
                max={25}
                step={0.5}
                decimals={1}
                subLabel={customFirstRect ? `x=${Math.round(customFirstRect.x)} px` : undefined}
                onChange={(val) =>
                  onChangeConfig((prev) => ({ ...prev, gridOffsetXMm: val }))
                }
              />
              <NumericSliderRow
                label="Deslocamento Y da grade"
                unit="mm"
                value={config.gridOffsetYMm}
                min={-25}
                max={25}
                step={0.5}
                decimals={1}
                subLabel={customFirstRect ? `y=${Math.round(customFirstRect.y)} px` : undefined}
                onChange={(val) =>
                  onChangeConfig((prev) => ({ ...prev, gridOffsetYMm: val }))
                }
              />
              <button
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    gridOffsetXMm: 0,
                    gridOffsetYMm: 0,
                  }))
                }
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-zinc-100 bg-[#1A1F28] hover:bg-[#232A36] border border-[#2F3746] rounded-lg transition-colors cursor-pointer"
              >
                <AlignCenter className="w-3.5 h-3.5 text-amber-400" />
                <span>Centralizar na folha</span>
              </button>
            </div>

            {/* Readout box */}
            <div className="rounded-lg bg-[#0B0D10] border border-[#232832] px-3 py-2 text-[11px] font-mono tabular-nums text-zinc-400 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span>Saída calibrada</span>
                <span className="text-amber-300 font-semibold">
                  {String(Number(customMetrics.nominalPhotoWCm.toFixed(2))).replace('.', ',')}×
                  {String(Number(customMetrics.nominalPhotoHCm.toFixed(2))).replace('.', ',')} cm ·{' '}
                  {String(Number(customMetrics.scalePercent.toFixed(1))).replace('.', ',')}% →{' '}
                  {customMetrics.photoWPx}×{customMetrics.photoHPx} px
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Grade na folha</span>
                <span className="text-zinc-200">
                  {customMetrics.cols}×{customMetrics.rows} ({customMetrics.cols * customMetrics.rows}{' '}
                  {customMetrics.cols * customMetrics.rows === 1 ? 'foto' : 'fotos'})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Margens laterais (X)</span>
                <span className="text-emerald-400">
                  {customMetrics.marginXCm.toFixed(2).replace('.', ',')} cm cada
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Margens topo/base (Y)</span>
                <span className="text-emerald-400">
                  {customMetrics.marginYCm.toFixed(2).replace('.', ',')} cm cada
                </span>
              </div>
            </div>
          </>
        ) : isMontagem && montagemMetrics ? (
          <>
            {/* Sheet size presets */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-300">
                  Tamanho da folha (300 ppcm)
                </span>
                <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                  {dims.w}×{dims.h} px
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {CUSTOM_SHEET_SIZES.map((sheet) => {
                  const active = config.montagemSheetId === sheet.id;
                  return (
                    <button
                      key={sheet.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          montagemSheetId: sheet.id,
                        }))
                      }
                      className={`px-2 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer font-mono tabular-nums ${
                        active
                          ? 'bg-amber-500 text-zinc-950 border-amber-400 font-bold'
                          : 'bg-[#0E1116] text-zinc-200 border-[#262C37] hover:border-zinc-500 font-medium'
                      }`}
                    >
                      {sheet.wCm}×{sheet.hCm}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Orientation toggle */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0D10] border border-[#232832] rounded-lg">
              {(
                [
                  ['portrait', `Retrato ${dims.portraitCmLabel}`],
                  ['landscape', `Paisagem ${dims.landscapeCmLabel}`],
                ] as [Orientation, string][]
              ).map(([ori, label]) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      orientation: ori,
                    }))
                  }
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    config.orientation === ori
                      ? 'bg-amber-500 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Uniform H/V Spacing (also acts as outer margins) */}
            <div className="space-y-2.5 pt-2 border-t border-[#232832]">
              <NumericSliderRow
                label="Espaçamento horizontal (e margens)"
                unit="cm"
                value={montagemMetrics.gapXCm}
                min={0}
                max={Math.max(0.05, Number(montagemMetrics.maxGapXCm.toFixed(2)))}
                step={0.05}
                decimals={2}
                subLabel={`${montagemMetrics.gapXPx} px`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    montagemGapXCm: Math.max(0, val),
                  }))
                }
              />
              <NumericSliderRow
                label="Espaçamento vertical (e margens)"
                unit="cm"
                value={montagemMetrics.gapYCm}
                min={0}
                max={Math.max(0.05, Number(montagemMetrics.maxGapYCm.toFixed(2)))}
                step={0.05}
                decimals={2}
                subLabel={`${montagemMetrics.gapYPx} px`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    montagemGapYCm: Math.max(0, val),
                  }))
                }
              />
            </div>

            {/* Calibration (default & reset 100%) */}
            <div className="space-y-2.5 pt-2 border-t border-[#232832]">
              <NumericSliderRow
                label="Calibração / Escala de Impressão"
                unit="%"
                value={montagemMetrics.scalePercent}
                min={MONTAGEM_MIN_SCALE_PERCENT}
                max={MONTAGEM_MAX_SCALE_PERCENT}
                step={0.5}
                decimals={1}
                subLabel={`padrão ${MONTAGEM_DEFAULT_SCALE_PERCENT}%`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    montagemScalePercent: Math.max(
                      MONTAGEM_MIN_SCALE_PERCENT,
                      Math.min(MONTAGEM_MAX_SCALE_PERCENT, Number(val.toFixed(1)))
                    ),
                  }))
                }
              />
            </div>

            {/* Readout box */}
            <div className="rounded-lg bg-[#0B0D10] border border-[#232832] px-3 py-2 text-[11px] font-mono tabular-nums text-zinc-400 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span>Grade automática</span>
                <span className="text-amber-300 font-semibold">
                  {montagemMetrics.cols}×{montagemMetrics.rows} · {montagemItems.length}{' '}
                  {montagemItems.length === 1 ? 'foto' : 'fotos'} ({montagemMetrics.totalSlots} slots)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Célula (1×)</span>
                <span className="text-zinc-200">
                  {montagemMetrics.cellWCm.toFixed(2).replace('.', ',')}×
                  {montagemMetrics.cellHCm.toFixed(2).replace('.', ',')} cm ·{' '}
                  {Math.round(montagemMetrics.cellW)}×{Math.round(montagemMetrics.cellH)} px
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Fundo da folha</span>
                <span className="text-emerald-400">100% da área (sem borda)</span>
              </div>
            </div>
          </>
        ) : (
          <>
            {!isCalMode && (
              <NumericSliderRow
                label="Margem do topo / deslocamento Y"
                unit="mm"
                value={config.gridOffsetYMm}
                min={-3}
                max={mode === '5x5' ? 45 : 10}
                step={0.1}
                decimals={2}
                subLabel={`y=${spec.baseY + Math.round(config.gridOffsetYMm * PPMM)} px`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({ ...prev, gridOffsetYMm: val }))
                }
              />
            )}
            <NumericSliderRow
              label="Espaçamento horizontal"
              unit="mm"
              value={config.gridGapHMm}
              min={0}
              max={6}
              step={0.1}
              decimals={2}
              subLabel={`${Math.round(config.gridGapHMm * PPMM)} px`}
              onChange={(val) =>
                onChangeConfig((prev) => ({ ...prev, gridGapHMm: Math.max(0, val) }))
              }
            />
            <NumericSliderRow
              label="Espaçamento vertical"
              unit="mm"
              value={config.gridGapVMm}
              min={0}
              max={6}
              step={0.1}
              decimals={2}
              subLabel={`${Math.round(config.gridGapVMm * PPMM)} px`}
              onChange={(val) =>
                onChangeConfig((prev) => ({ ...prev, gridGapVMm: Math.max(0, val) }))
              }
            />
            <NumericSliderRow
              label="Deslocamento X da grade"
              unit="mm"
              value={config.gridOffsetXMm}
              min={-8}
              max={8}
              step={0.1}
              decimals={2}
              subLabel={`x=${spec.baseX + Math.round(config.gridOffsetXMm * PPMM)} px`}
              onChange={(val) =>
                onChangeConfig((prev) => ({ ...prev, gridOffsetXMm: val }))
              }
            />
            {isCalMode && (
              <NumericSliderRow
                label="Deslocamento Y da grade"
                unit="mm"
                value={config.gridOffsetYMm}
                min={-8}
                max={8}
                step={0.1}
                decimals={2}
                subLabel={`y=${spec.baseY + Math.round(config.gridOffsetYMm * PPMM)} px`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({ ...prev, gridOffsetYMm: val }))
                }
              />
            )}
            <div className="space-y-2.5 pt-2 border-t border-[#232832]">
              <NumericSliderRow
                label="Calibração / Escala de Impressão"
                unit="%"
                value={printScalePercent}
                min={PRINT_SCALE_MIN_PERCENT}
                max={PRINT_SCALE_MAX_PERCENT}
                step={0.5}
                decimals={1}
                subLabel={`padrão ${isCalMode ? PRINT_SCALE_3X4_CAL_DEFAULT_PERCENT : PRINT_SCALE_DEFAULT_PERCENT}%`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    printScalePercent: Math.max(
                      PRINT_SCALE_MIN_PERCENT,
                      Math.min(PRINT_SCALE_MAX_PERCENT, Number(val.toFixed(1)))
                    ),
                  }))
                }
              />
              <div className="rounded-lg bg-[#0B0D10] border border-[#232832] px-3 py-2 text-[11px] font-mono tabular-nums text-zinc-400 flex items-center justify-between gap-2">
                <span>Saída calibrada</span>
                <span className="text-amber-300 font-semibold">
                  {spec.labelShort} cm ·{' '}
                  {String(Number(printScalePercent.toFixed(1))).replace('.', ',')}% →{' '}
                  {calibratedPhotoW}×{calibratedPhotoH} px
                </span>
              </div>
            </div>
          </>
        )}

        {!isMontagem && (
        <div className="space-y-1.5 pt-1">
          <span className="text-xs font-medium text-zinc-300 block">
            {isPolaroid
              ? 'Linhas de guia / corte do quadro'
              : isBolaNatal
                ? 'Guias de corte (círculos)'
                : 'Linhas de corte finas'}
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0D10] border border-[#232832] rounded-lg">
            {(
              [
                ['off', 'Desligadas'],
                ['preview', 'Só Preview'],
                ['both', 'Com Exportação'],
              ] as [CutLinesMode, string][]
            ).map(([cutMode, label]) => (
              <button
                key={cutMode}
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, cutLinesMode: cutMode }))
                }
                className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  config.cutLinesMode === cutMode
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {isBolaNatal && config.cutLinesMode !== 'off' && (
            <div className="pt-2">
              <NumericSliderRow
                label="Espessura da linha (guia)"
                unit="px"
                value={bolaGuideWidthPx}
                min={BOLA_NATAL_MIN_GUIDE_WIDTH_PX}
                max={BOLA_NATAL_MAX_GUIDE_WIDTH_PX}
                step={1}
                decimals={0}
                subLabel={`padrão ${BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX} px`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    bolaGuideWidthPx: Math.max(
                      BOLA_NATAL_MIN_GUIDE_WIDTH_PX,
                      Math.min(BOLA_NATAL_MAX_GUIDE_WIDTH_PX, Math.round(val))
                    ),
                  }))
                }
              />
            </div>
          )}
        </div>
        )}

        {(isCalMode || isClienteMode) && (
          <div className="space-y-1.5 pt-1">
            <span className="text-xs font-medium text-zinc-300 block">
              Cantoneiras de corte (externas)
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0D10] border border-[#232832] rounded-lg">
              {(
                [
                  ['off', 'Desligadas'],
                  ['preview', 'Só Preview'],
                  ['both', 'Com Exportação'],
                ] as [CutLinesMode, string][]
              ).map(([cropMode, label]) => (
                <button
                  key={cropMode}
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      cornerCropMarksMode: cropMode,
                    }))
                  }
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    (config.cornerCropMarksMode ?? 'both') === cropMode
                      ? 'bg-amber-500 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-500 leading-snug">
              Guias em L e divisores externos para guilhotina / régua (acompanham a calibração).
            </p>
          </div>
        )}
      </AccordionSection>

      {/* 3b. Fundo da Montagem — only in 'montagem' */}
      {isMontagem && (
        <AccordionSection
          title="Fundo da Montagem"
          icon={<Palette className="w-4 h-4" />}
          isOpen={openSections.bg}
          onToggle={() => toggle('bg')}
        >
          {/* Pastel palette swatches */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-300 block">
              Paleta pastel pré-selecionada
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {MONTAGEM_PASTEL_SWATCHES.map((sw) => {
                const active =
                  (config.montagemBgColor || MONTAGEM_DEFAULT_BG_COLOR).toUpperCase() ===
                  sw.hex.toUpperCase();
                return (
                  <button
                    key={sw.hex}
                    type="button"
                    title={`${sw.label} (${sw.hex})`}
                    onClick={() =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        montagemBgColor: sw.hex,
                      }))
                    }
                    className={`group flex flex-col items-center gap-1 p-1.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/12 ring-1 ring-amber-400/50'
                        : 'border-[#262C37] bg-[#0E1116] hover:border-zinc-500'
                    }`}
                  >
                    <span
                      className="w-full h-6 rounded border border-black/20"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <span className="text-[10px] text-zinc-300 truncate w-full text-center">
                      {sw.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom color picker + HEX input */}
          <div className="space-y-1.5 pt-2 border-t border-[#232832]">
            <label className="text-xs font-medium text-zinc-300 block">
              Cor personalizada
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Selecionar cor personalizada do fundo"
                value={
                  /^#[0-9A-Fa-f]{6}$/.test(config.montagemBgColor || '')
                    ? config.montagemBgColor
                    : MONTAGEM_DEFAULT_BG_COLOR
                }
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    montagemBgColor: e.target.value.toUpperCase(),
                  }))
                }
                className="w-9 h-8 rounded bg-[#0B0D10] border border-[#262C37] p-0.5 cursor-pointer shrink-0"
              />
              <input
                type="text"
                aria-label="Código HEX da cor de fundo"
                value={config.montagemBgColor || MONTAGEM_DEFAULT_BG_COLOR}
                onChange={(e) => {
                  const val = e.target.value.trim();
                  onChangeConfig((prev) => ({
                    ...prev,
                    montagemBgColor: val.startsWith('#') ? val : `#${val}`,
                  }));
                }}
                placeholder="#FFFFFF"
                className="flex-1 bg-[#0B0D10] border border-[#262C37] focus:border-amber-500 rounded-md px-2.5 py-1.5 text-xs font-mono text-zinc-100 uppercase focus:outline-none"
              />
            </div>
          </div>

          {/* Exclusive background photo with Gaussian Blur */}
          <div className="space-y-2.5 pt-2 border-t border-[#232832]">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
              <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
              <span>Foto de fundo (Desfoque Gaussiano)</span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setMontagemBgDragOver(true);
              }}
              onDragLeave={() => setMontagemBgDragOver(false)}
              onDrop={(e) =>
                handleFileDrop(
                  e,
                  (file) => onSelectMontagemBgFile?.(file),
                  setMontagemBgDragOver
                )
              }
              onClick={() => montagemBgInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  montagemBgInputRef.current?.click();
                }
              }}
              className={`rounded-lg border border-dashed p-2.5 transition-colors cursor-pointer ${
                montagemBgDragOver
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-[#2A303D] bg-[#0E1116] hover:border-zinc-500'
              }`}
            >
              {montagemBgPreviewUrl ? (
                <div className="flex items-center gap-2.5">
                  <img
                    src={montagemBgPreviewUrl}
                    alt="Foto de fundo"
                    className="w-10 h-10 rounded object-cover bg-white border border-[#2A303D] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-zinc-100 truncate">
                      {montagemBgName || 'fundo.jpg'}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[11px] font-medium text-amber-400 hover:underline">
                        Substituir
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClearMontagemBg?.();
                        }}
                        className="text-[11px] font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 py-0.5">
                  <div className="w-9 h-9 rounded-lg bg-[#1A1E26] flex items-center justify-center shrink-0 text-zinc-400">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-200">
                      Enviar foto exclusiva de fundo
                    </p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">
                      Preenche 100% da folha atrás da grade
                    </p>
                  </div>
                </div>
              )}
            </div>

            <NumericSliderRow
              label="Força do desfoque (Blur)"
              unit="px"
              value={config.montagemBgBlurPx ?? MONTAGEM_DEFAULT_BG_BLUR_PX}
              min={0}
              max={MONTAGEM_MAX_BG_BLUR_PX}
              step={1}
              decimals={0}
              onChange={(val) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  montagemBgBlurPx: Math.max(0, Math.min(MONTAGEM_MAX_BG_BLUR_PX, Math.round(val))),
                }))
              }
            />
            <NumericSliderRow
              label="Opacidade da foto de fundo"
              unit="%"
              value={config.montagemBgOpacity ?? MONTAGEM_DEFAULT_BG_OPACITY}
              min={0}
              max={100}
              step={1}
              decimals={0}
              onChange={(val) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  montagemBgOpacity: Math.max(0, Math.min(100, Math.round(val))),
                }))
              }
            />
          </div>
        </AccordionSection>
      )}

      {/* 4. Calendário de Bolso — only in 3x4_cal */}
      {isCalMode && (
        <AccordionSection
          title="Calendário de Bolso"
          icon={<Calendar className="w-4 h-4" />}
          isOpen={openSections.calendar}
          onToggle={() => toggle('calendar')}
        >
          <label className="flex items-center justify-between gap-2 text-xs text-zinc-200 cursor-pointer">
            <span>Manter proporção da arte</span>
            <input
              type="checkbox"
              checked={config.calKeepAspect}
              onChange={(e) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  calKeepAspect: e.target.checked,
                }))
              }
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </label>

          <NumericSliderRow
            label="Largura do calendário"
            unit="cm"
            value={config.calWCm}
            min={5}
            max={10}
            step={0.02}
            decimals={2}
            subLabel={`${Math.round(config.calWCm * PPCM)} px`}
            onChange={(newW) =>
              onChangeConfig((prev) => {
                const safeW = Math.max(2, newW);
                const nextH = prev.calKeepAspect
                  ? safeW / prev.calNaturalAspect
                  : prev.calHCm;
                return { ...prev, calWCm: safeW, calHCm: nextH };
              })
            }
          />
          <NumericSliderRow
            label="Altura do calendário"
            unit="cm"
            value={config.calHCm}
            min={3}
            max={8}
            step={0.02}
            decimals={2}
            subLabel={`${Math.round(config.calHCm * PPCM)} px`}
            onChange={(newH) =>
              onChangeConfig((prev) => {
                const safeH = Math.max(2, newH);
                const nextW = prev.calKeepAspect
                  ? safeH * prev.calNaturalAspect
                  : prev.calWCm;
                return { ...prev, calHCm: safeH, calWCm: nextW };
              })
            }
          />
          <NumericSliderRow
            label="Posição X"
            unit="cm"
            value={config.calXCm}
            min={0}
            max={3}
            step={0.01}
            decimals={2}
            subLabel={`${Math.round(config.calXCm * PPCM)} px`}
            onChange={(val) =>
              onChangeConfig((prev) => ({ ...prev, calXCm: val }))
            }
          />
          <NumericSliderRow
            label="Posição Y"
            unit="cm"
            value={config.calYCm}
            min={6}
            max={11}
            step={0.01}
            decimals={2}
            subLabel={`${Math.round(config.calYCm * PPCM)} px`}
            onChange={(val) =>
              onChangeConfig((prev) => ({ ...prev, calYCm: val }))
            }
          />
        </AccordionSection>
      )}

      {/* 5. Mini-Foto (Canto Direito do Calendário) — only in 3x4_cal */}
      {isCalMode && (
        <AccordionSection
          title="Mini-Foto (Canto Direito)"
          icon={<UserSquare2 className="w-4 h-4" />}
          isOpen={openSections.mini}
          onToggle={() => toggle('mini')}
        >
          <label className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
            <span>Exibir mini-foto 3×4 sobre o calendário</span>
            <input
              type="checkbox"
              checked={config.showMiniPhoto}
              onChange={(e) =>
                onChangeConfig((prev) => ({
                  ...prev,
                  showMiniPhoto: e.target.checked,
                }))
              }
              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
            />
          </label>

          {config.showMiniPhoto && (
            <div className="space-y-4">
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Arraste a mini-foto diretamente sobre o preview ou ajuste com precisão abaixo.
              </p>

              <NumericSliderRow
                label="Largura (proporção 3:4 fixa)"
                unit="cm"
                value={config.miniWCm}
                min={1.0}
                max={4.0}
                step={0.01}
                decimals={2}
                subLabel={`${miniWpx}×${miniHpx} px (${miniHCm.toFixed(2)} cm alt.)`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    miniWCm: Math.max(0.5, val),
                  }))
                }
              />
              <NumericSliderRow
                label="Posição X"
                unit="cm"
                value={config.miniXCm}
                min={0}
                max={9.5}
                step={0.01}
                decimals={2}
                subLabel={`${Math.round(config.miniXCm * PPCM)} px`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({ ...prev, miniXCm: val }))
                }
              />
              <NumericSliderRow
                label="Posição Y"
                unit="cm"
                value={config.miniYCm}
                min={6}
                max={14}
                step={0.01}
                decimals={2}
                subLabel={`${Math.round(config.miniYCm * PPCM)} px`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({ ...prev, miniYCm: val }))
                }
              />
              <NumericSliderRow
                label="Borda branca fina opcional"
                unit="mm"
                value={config.miniBorderMm}
                min={0}
                max={3}
                step={0.1}
                decimals={1}
                subLabel={`${Math.round(config.miniBorderMm * PPMM)} px`}
                onChange={(val) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    miniBorderMm: Math.max(0, val),
                  }))
                }
              />
            </div>
          )}
        </AccordionSection>
      )}

      {/* 6. Folha & Presets */}
      <AccordionSection
        title="Folha & Presets"
        icon={<Sliders className="w-4 h-4" />}
        isOpen={openSections.presets}
        onToggle={() => toggle('presets')}
      >
        {/* Orientation */}
        {isFixedPortraitMode ? (
          <div className="rounded-lg bg-[#0B0D10] border border-[#232832] px-3 py-2 flex items-center justify-between text-xs">
            <span className="text-zinc-400">Folha fixa (300 ppcm)</span>
            <span className="font-mono font-medium text-amber-300">
              Retrato 10×15 · 3000×4500 px
            </span>
          </div>
        ) : (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-300 block">
              Orientação da folha (300 ppcm)
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0D10] border border-[#232832] rounded-lg">
              {(
                [
                  ['portrait', `Retrato ${dims.portraitCmLabel}`],
                  ['landscape', `Paisagem ${dims.landscapeCmLabel}`],
                ] as [Orientation, string][]
              ).map(([ori, label]) => (
                <button
                  key={ori}
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({ ...prev, orientation: ori }))
                  }
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    config.orientation === ori
                      ? 'bg-amber-500 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sheet background color (hidden in Montagem Personalizada, controlled by Fundo da Montagem) */}
        {!isMontagem && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-zinc-300">
            Cor de fundo da folha
          </span>
          <div className="flex items-center gap-2">
            {['#FFFFFF', '#F8FAFC', '#000000'].map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() =>
                  onChangeConfig((prev) => ({ ...prev, sheetBgColor: hex }))
                }
                title={hex}
                className={`w-5 h-5 rounded border cursor-pointer ${
                  config.sheetBgColor.toUpperCase() === hex
                    ? 'border-amber-400 ring-1 ring-amber-400'
                    : 'border-[#374050]'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <label className="flex items-center gap-1.5 bg-[#0B0D10] border border-[#262C37] rounded px-1.5 py-0.5 cursor-pointer">
              <input
                type="color"
                value={config.sheetBgColor}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    sheetBgColor: e.target.value.toUpperCase(),
                  }))
                }
                className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
              />
              <span className="text-[11px] font-mono text-zinc-300">
                {config.sheetBgColor.toUpperCase()}
              </span>
            </label>
          </div>
        </div>
        )}

        {/* Preset Actions */}
        <div className="grid grid-cols-1 gap-2 pt-2">
          <button
            type="button"
            onClick={onSavePreset}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-zinc-100 bg-[#1D222C] hover:bg-[#262C38] border border-[#303848] rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-amber-400" />
            <span>Salvar Configuração Atual como Padrão</span>
          </button>
          <button
            type="button"
            onClick={onRestoreSvgDefaults}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-zinc-300 bg-[#0E1116] hover:bg-[#171B22] border border-[#262C37] rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
            <span>Restaurar Coordenadas e Medidas</span>
          </button>
        </div>
      </AccordionSection>
    </aside>
  );
};
