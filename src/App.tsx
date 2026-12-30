import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { PolaroidCropModal } from './components/PolaroidCropModal';
import { LastExportInfo, PreviewCanvas } from './components/PreviewCanvas';
import { SidebarControls } from './components/SidebarControls';
import {
  BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX,
  BOLA_NATAL_DEFAULT_SCALE_PERCENT,
  BOLA_NATAL_MAX_GUIDE_WIDTH_PX,
  BOLA_NATAL_MAX_SCALE_PERCENT,
  BOLA_NATAL_MIN_GUIDE_WIDTH_PX,
  BOLA_NATAL_MIN_SCALE_PERCENT,
  ChaveiroBulkItem,
  ChaveiroPhotoSlot,
  CutLinesMode,
  DEFAULT_CALENDAR_ASSET_URL,
  EDITOR_MODES,
  EditorMode,
  getDefaultConfigForMode,
  getModeGridSpec,
  LayoutConfig,
  MontagemPhotoItem,
  PolaroidBulkExportProgress,
  PolaroidBulkItem,
  PRINT_SCALE_MAX_PERCENT,
  PRINT_SCALE_MIN_PERCENT,
  STORAGE_KEYS,
  SVG_DEFAULT_CONFIG,
} from './types/layout';
import {
  buildBulkItemLayoutConfig,
  computeMontagemLayoutMetrics,
  createDefaultCalendar2027Canvas,
  createSamplePortraitCanvas,
  drawImageWithAspectTransform,
  exportBolaNatalBulkAsZip,
  exportChaveiroBulkAsZip,
  exportPolaroidBulkAsZip,
  exportSheetAsJpeg,
  getAspectCoverZoom,
  getSquareCoverZoom,
  normalizeCustomConfig,
} from './utils/canvasRenderer';
import { ensureGoogleFontLoaded } from './utils/googleFonts';
import {
  buildStandaloneOfflineHtml,
  readEmbeddedOfflineSeed,
} from './utils/offlineHtmlGenerator';

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

function safeRevokeBlobUrl(url?: string | null) {
  if (!url || !url.startsWith('blob:')) return;
  try {
    URL.revokeObjectURL(url);
  } catch {
    // Ignore
  }
}

function renderAspectCropCanvas(
  sourceImg: CanvasImageSource,
  ratioW: number,
  ratioH: number,
  zoom: number,
  offset: { x: number; y: number }
): HTMLCanvasElement | null {
  const srcW =
    sourceImg instanceof HTMLImageElement
      ? sourceImg.naturalWidth || sourceImg.width
      : sourceImg instanceof HTMLCanvasElement
        ? sourceImg.width
        : typeof ImageBitmap !== 'undefined' && sourceImg instanceof ImageBitmap
          ? sourceImg.width
          : 0;
  const srcH =
    sourceImg instanceof HTMLImageElement
      ? sourceImg.naturalHeight || sourceImg.height
      : sourceImg instanceof HTMLCanvasElement
        ? sourceImg.height
        : typeof ImageBitmap !== 'undefined' && sourceImg instanceof ImageBitmap
          ? sourceImg.height
          : 0;
  if (!srcW || !srcH) return null;

  const outW = ratioW === 3 && ratioH === 4 ? 1800 : 1800;
  const outH = Math.round((outW * ratioH) / ratioW);
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  drawImageWithAspectTransform(ctx, sourceImg, srcW, srcH, 0, 0, outW, outH, zoom, offset);
  return canvas;
}

function canvasSourceToDataUrl(src: CanvasImageSource): string | null {
  try {
    const w =
      src instanceof HTMLImageElement
        ? src.naturalWidth || src.width
        : src instanceof HTMLCanvasElement
          ? src.width
          : 0;
    const h =
      src instanceof HTMLImageElement
        ? src.naturalHeight || src.height
        : src instanceof HTMLCanvasElement
          ? src.height
          : 0;
    if (!w || !h) return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(src, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.96);
  } catch {
    return null;
  }
}

function generateCropThumbDataUrl(src: HTMLCanvasElement, maxSize = 220): string | null {
  try {
    const w = src.width;
    const h = src.height;
    if (!w || !h) return null;
    const scale = Math.min(1, maxSize / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * scale));
    c.height = Math.max(1, Math.round(h * scale));
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.88);
  } catch {
    return null;
  }
}

function readStoredConfigForMode(mode: EditorMode): LayoutConfig {
  const defaults = getDefaultConfigForMode(mode);
  let merged = defaults;
  try {
    const raw =
      localStorage.getItem(STORAGE_KEYS.presetForMode(mode)) ??
      (mode === '3x4_cal'
        ? localStorage.getItem(STORAGE_KEYS.LEGACY_PRESET_3X4)
        : null);
    if (raw) {
      merged = { ...defaults, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore malformed stored preset
  }
  if (mode === 'bola_natal') {
    try {
      const savedScale = localStorage.getItem(STORAGE_KEYS.BOLA_NATAL_SCALE_PERCENT);
      if (savedScale !== null) {
        const parsed = parseFloat(savedScale);
        if (Number.isFinite(parsed)) {
          merged = {
            ...merged,
            bolaScalePercent: Math.max(
              BOLA_NATAL_MIN_SCALE_PERCENT,
              Math.min(BOLA_NATAL_MAX_SCALE_PERCENT, parsed)
            ),
          };
        }
      }
      const savedGuideWidth = localStorage.getItem(STORAGE_KEYS.BOLA_NATAL_GUIDE_WIDTH_PX);
      if (savedGuideWidth !== null) {
        const parsedWidth = parseFloat(savedGuideWidth);
        if (Number.isFinite(parsedWidth)) {
          merged = {
            ...merged,
            bolaGuideWidthPx: Math.max(
              BOLA_NATAL_MIN_GUIDE_WIDTH_PX,
              Math.min(BOLA_NATAL_MAX_GUIDE_WIDTH_PX, Math.round(parsedWidth))
            ),
          };
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }
  if (
    mode === '3x4_cal' ||
    mode === '5x5' ||
    mode === '5x7' ||
    mode === '3x4_cliente'
  ) {
    try {
      const savedPrintScale = localStorage.getItem(STORAGE_KEYS.printScaleForMode(mode));
      if (savedPrintScale !== null) {
        const parsed = parseFloat(savedPrintScale);
        if (Number.isFinite(parsed)) {
          merged = {
            ...merged,
            printScalePercent: Math.max(
              PRINT_SCALE_MIN_PERCENT,
              Math.min(PRINT_SCALE_MAX_PERCENT, parsed)
            ),
          };
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }
  if (mode === '3x4_cal' || mode === '3x4_cliente') {
    try {
      const savedCornerMarks = localStorage.getItem(STORAGE_KEYS.cornerCropMarksForMode(mode));
      if (
        savedCornerMarks === 'off' ||
        savedCornerMarks === 'preview' ||
        savedCornerMarks === 'both'
      ) {
        merged = {
          ...merged,
          cornerCropMarksMode: savedCornerMarks as CutLinesMode,
        };
      }
    } catch {
      // Ignore storage access errors
    }
  }
  if (mode === 'custom') {
    merged = normalizeCustomConfig(merged);
  }
  return merged;
}

function readAllInitialConfigs(): Record<EditorMode, LayoutConfig> {
  return {
    '3x4_cal': readStoredConfigForMode('3x4_cal'),
    '5x5': readStoredConfigForMode('5x5'),
    '5x7': readStoredConfigForMode('5x7'),
    polaroid: readStoredConfigForMode('polaroid'),
    bola_natal: readStoredConfigForMode('bola_natal'),
    '3x4_cliente': readStoredConfigForMode('3x4_cliente'),
    custom: readStoredConfigForMode('custom'),
    montagem: readStoredConfigForMode('montagem'),
  };
}

export default function App() {
  // Always start in '3x4_cal' mode on page open/reload
  const [mode, setMode] = useState<EditorMode>('3x4_cal');
  const [configsByMode, setConfigsByMode] = useState<Record<EditorMode, LayoutConfig>>(
    readAllInitialConfigs
  );

  const config = configsByMode[mode];

  const handleChangeConfig = useCallback(
    (updater: (prev: LayoutConfig) => LayoutConfig) => {
      setConfigsByMode((prevAll) => {
        const prevModeConfig = prevAll[mode];
        const rawNext = updater(prevModeConfig);
        const nextModeConfig =
          mode === 'custom' ? normalizeCustomConfig(rawNext) : rawNext;
        if (
          mode === 'bola_natal' &&
          nextModeConfig.bolaScalePercent !== prevModeConfig.bolaScalePercent
        ) {
          try {
            localStorage.setItem(
              STORAGE_KEYS.BOLA_NATAL_SCALE_PERCENT,
              String(nextModeConfig.bolaScalePercent)
            );
          } catch {
            // Ignore storage access errors
          }
        }
        if (
          mode === 'bola_natal' &&
          nextModeConfig.bolaGuideWidthPx !== prevModeConfig.bolaGuideWidthPx
        ) {
          try {
            localStorage.setItem(
              STORAGE_KEYS.BOLA_NATAL_GUIDE_WIDTH_PX,
              String(nextModeConfig.bolaGuideWidthPx)
            );
          } catch {
            // Ignore storage access errors
          }
        }
        if (
          (mode === '3x4_cal' ||
            mode === '5x5' ||
            mode === '5x7' ||
            mode === '3x4_cliente') &&
          nextModeConfig.printScalePercent !== prevModeConfig.printScalePercent
        ) {
          try {
            localStorage.setItem(
              STORAGE_KEYS.printScaleForMode(mode),
              String(nextModeConfig.printScalePercent)
            );
          } catch {
            // Ignore storage access errors
          }
        }
        if (
          (mode === '3x4_cal' || mode === '3x4_cliente') &&
          nextModeConfig.cornerCropMarksMode !== prevModeConfig.cornerCropMarksMode
        ) {
          try {
            localStorage.setItem(
              STORAGE_KEYS.cornerCropMarksForMode(mode),
              nextModeConfig.cornerCropMarksMode
            );
          } catch {
            // Ignore storage access errors
          }
        }
        if (mode === 'custom' || mode === 'montagem') {
          try {
            localStorage.setItem(
              STORAGE_KEYS.presetForMode(mode),
              JSON.stringify(nextModeConfig)
            );
          } catch {
            // Ignore storage access errors
          }
        }
        return {
          ...prevAll,
          [mode]: nextModeConfig,
        };
      });
    },
    [mode]
  );

  // Customer photo state
  const [photoImg, setPhotoImg] = useState<CanvasImageSource | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoDimensions, setPhotoDimensions] = useState<{ w: number; h: number } | null>(null);

  // 3x4_cliente 3:4 cropped canvas state (Polaroid & Bola de Natal live inside their unified items[] arrays)
  const [clienteACroppedCanvas, setClienteACroppedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [clienteACroppedPreviewUrl, setClienteACroppedPreviewUrl] = useState<string | null>(null);
  const [clienteACropState, setClienteACropState] = useState<{
    zoom: number;
    offset: { x: number; y: number };
  } | null>(null);

  // 3x4_cliente Chaveiro Foto B (single mode)
  const [clienteBImg, setClienteBImg] = useState<CanvasImageSource | null>(null);
  const [clienteBName, setClienteBName] = useState<string | null>(null);
  const [clienteBPreviewUrl, setClienteBPreviewUrl] = useState<string | null>(null);
  const [clienteBDimensions, setClienteBDimensions] = useState<{ w: number; h: number } | null>(null);
  const [clienteBCroppedCanvas, setClienteBCroppedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [clienteBCroppedPreviewUrl, setClienteBCroppedPreviewUrl] = useState<string | null>(null);
  const [clienteBCropState, setClienteBCropState] = useState<{
    zoom: number;
    offset: { x: number; y: number };
  } | null>(null);

  // Cartela Personalizada dynamic crop state (re-framed live when photo W×H changes)
  const [customCropState, setCustomCropState] = useState<{
    zoom: number;
    offset: { x: number; y: number };
  } | null>(null);
  const [customCropThumbUrl, setCustomCropThumbUrl] = useState<string | null>(null);

  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [cropTargetMode, setCropTargetMode] = useState<
    'polaroid' | 'bola_natal' | 'cliente_a' | 'cliente_b' | 'custom' | 'montagem'
  >('polaroid');

  // Bulk mode states (isolated per mode so switching modes preserves batches)
  const [polaroidBulkItems, setPolaroidBulkItems] = useState<PolaroidBulkItem[]>([]);
  const [selectedBulkId, setSelectedBulkId] = useState<string | null>(null);
  const [bolaBulkItems, setBolaBulkItems] = useState<PolaroidBulkItem[]>([]);
  const [selectedBolaBulkId, setSelectedBolaBulkId] = useState<string | null>(null);
  const [chaveiroBulkItems, setChaveiroBulkItems] = useState<ChaveiroBulkItem[]>([]);
  const [selectedChaveiroBulkId, setSelectedChaveiroBulkId] = useState<string | null>(null);
  const [cropTargetBulkId, setCropTargetBulkId] = useState<string | null>(null);
  const [bulkExportProgress, setBulkExportProgress] =
    useState<PolaroidBulkExportProgress | null>(null);

  // Montagem Personalizada states
  const [montagemItems, setMontagemItems] = useState<MontagemPhotoItem[]>([]);
  const [montagemBgImg, setMontagemBgImg] = useState<CanvasImageSource | null>(null);
  const [montagemBgName, setMontagemBgName] = useState<string | null>(null);
  const [montagemBgPreviewUrl, setMontagemBgPreviewUrl] = useState<string | null>(null);
  const [cropTargetMontagemId, setCropTargetMontagemId] = useState<string | null>(null);

  const bulkItemsRef = useRef<PolaroidBulkItem[]>([]);
  bulkItemsRef.current = polaroidBulkItems;
  const bolaBulkItemsRef = useRef<PolaroidBulkItem[]>([]);
  bolaBulkItemsRef.current = bolaBulkItems;
  const chaveiroBulkItemsRef = useRef<ChaveiroBulkItem[]>([]);
  chaveiroBulkItemsRef.current = chaveiroBulkItems;
  const montagemItemsRef = useRef<MontagemPhotoItem[]>([]);
  montagemItemsRef.current = montagemItems;
  const montagemBgUrlRef = useRef<string | null>(null);
  montagemBgUrlRef.current = montagemBgPreviewUrl;

  useEffect(() => {
    return () => {
      [...bulkItemsRef.current, ...bolaBulkItemsRef.current].forEach((it) => {
        safeRevokeBlobUrl(it.objectUrl);
      });
      chaveiroBulkItemsRef.current.forEach((it) => {
        safeRevokeBlobUrl(it.photoA?.objectUrl);
        safeRevokeBlobUrl(it.photoB?.objectUrl);
      });
      montagemItemsRef.current.forEach((it) => {
        safeRevokeBlobUrl(it.objectUrl);
      });
      safeRevokeBlobUrl(montagemBgUrlRef.current);
    };
  }, []);

  // Pocket calendar: starts with synchronous fallback canvas while 2027.png / cached image loads
  const [calendarImg, setCalendarImg] = useState<CanvasImageSource>(() =>
    createDefaultCalendar2027Canvas()
  );
  const [defaultCalendarImg, setDefaultCalendarImg] = useState<HTMLImageElement | null>(null);
  const [calendarDataUrl, setCalendarDataUrl] = useState<string | null>(null);
  const [calendarName, setCalendarName] = useState<string | null>(null);
  const [isCustomCalendar, setIsCustomCalendar] = useState(false);

  const [lastExport, setLastExport] = useState<LastExportInfo | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const handleSelectMode = useCallback(
    (nextMode: EditorMode) => {
      if (nextMode === mode) return;
      setMode(nextMode);
      const item = EDITOR_MODES.find((m) => m.id === nextMode);
      if (item) {
        showToast(`Modo alterado para ${item.label}.`);
      }
    },
    [mode, showToast]
  );

  // Load embedded 2027.png default (or offline Base64 seed) + check localStorage cached calendar on mount
  useEffect(() => {
    let cancelled = false;
    const offlineSeed = readEmbeddedOfflineSeed();
    const defaultCalSrc = offlineSeed?.defaultCalendarDataUrl || DEFAULT_CALENDAR_ASSET_URL;

    loadImageFromUrl(defaultCalSrc)
      .then((defaultImg) => {
        if (cancelled) return;
        setDefaultCalendarImg(defaultImg);

        let savedCalUrl: string | null = null;
        try {
          savedCalUrl = localStorage.getItem(STORAGE_KEYS.CALENDAR_DATA_URL);
        } catch {
          savedCalUrl = null;
        }
        if (!savedCalUrl && !offlineSeed?.customCalendarDataUrl) {
          setCalendarImg(defaultImg);
          setIsCustomCalendar(false);
          setConfigsByMode((prevAll) => ({
            ...prevAll,
            '3x4_cal': {
              ...prevAll['3x4_cal'],
              calNaturalAspect: defaultImg.naturalWidth / defaultImg.naturalHeight,
            },
          }));
        }
      })
      .catch(() => {
        // Keep procedural fallback if asset fails to load
      });

    try {
      const savedCalUrl =
        localStorage.getItem(STORAGE_KEYS.CALENDAR_DATA_URL) ||
        offlineSeed?.customCalendarDataUrl ||
        null;
      const savedCalName =
        localStorage.getItem(STORAGE_KEYS.CALENDAR_NAME) ||
        offlineSeed?.customCalendarName ||
        null;
      if (savedCalUrl) {
        loadImageFromUrl(savedCalUrl)
          .then((img) => {
            if (cancelled) return;
            setCalendarImg(img);
            setCalendarDataUrl(savedCalUrl);
            setCalendarName(savedCalName || 'Calendário salvo');
            setIsCustomCalendar(true);
            setConfigsByMode((prevAll) => ({
              ...prevAll,
              '3x4_cal': {
                ...prevAll['3x4_cal'],
                calNaturalAspect: img.naturalWidth / img.naturalHeight,
              },
            }));
          })
          .catch(() => {
            // Fallback to default 2027.png if cached entry is corrupted
          });
      }
    } catch {
      // Ignore storage access errors
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const createBulkItemFromFile = useCallback(
    async (file: File, baseConfig: LayoutConfig): Promise<PolaroidBulkItem> => {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await loadImageFromUrl(objectUrl);
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const coverZoom = getSquareCoverZoom(w, h);
        return {
          id: `pol_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
          fileName: file.name,
          sourceImg: img,
          sourceDimensions: { w, h },
          objectUrl,
          croppedPreviewUrl: null,
          cropZoom: coverZoom,
          cropOffset: { x: 0, y: 0 },
          caption: '',
          font: baseConfig.polaroidFont,
          fontSizeMm: baseConfig.polaroidFontSizeMm,
          textColor: baseConfig.polaroidTextColor,
          captionOffsetYMm: baseConfig.polaroidCaptionOffsetYMm,
        };
      } catch (err) {
        safeRevokeBlobUrl(objectUrl);
        throw err;
      }
    },
    []
  );

  const handleReplaceSquarePhoto = useCallback(
    async (file: File) => {
      const isBola = mode === 'bola_natal';
      const currentItems = isBola ? bolaBulkItemsRef.current : bulkItemsRef.current;
      const prevItem = currentItems[0] ?? null;

      const basePolaroidConfig: LayoutConfig =
        !isBola && prevItem
          ? {
              ...configsByMode.polaroid,
              polaroidFont: prevItem.font,
              polaroidFontSizeMm: prevItem.fontSizeMm,
              polaroidTextColor: prevItem.textColor,
              polaroidCaptionOffsetYMm: prevItem.captionOffsetYMm,
            }
          : configsByMode.polaroid;

      try {
        const created = await createBulkItemFromFile(file, basePolaroidConfig);
        if (!isBola && prevItem) {
          created.caption = prevItem.caption;
        }
        if (currentItems.length > 0) {
          currentItems.forEach((it) => safeRevokeBlobUrl(it.objectUrl));
        }
        const setItems = isBola ? setBolaBulkItems : setPolaroidBulkItems;
        const setSelected = isBola ? setSelectedBolaBulkId : setSelectedBulkId;
        setItems([created]);
        setSelected(created.id);
        setCropTargetMode(isBola ? 'bola_natal' : 'polaroid');
        setCropTargetBulkId(created.id);
        setIsCropModalOpen(true);
      } catch {
        showToast('Não foi possível ler a imagem selecionada.');
      }
    },
    [mode, configsByMode.polaroid, createBulkItemFromFile, showToast]
  );

  const handleSelectPhotoFile = useCallback(
    async (file: File) => {
      if (mode === 'polaroid' || mode === 'bola_natal') {
        await handleReplaceSquarePhoto(file);
        return;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const img = await loadImageFromUrl(dataUrl);
        const spec = getModeGridSpec(mode);
        setPhotoImg(img);
        setPhotoName(file.name);
        setPhotoPreviewUrl(dataUrl);
        setPhotoDimensions({ w: img.naturalWidth, h: img.naturalHeight });
        setClienteACroppedCanvas(null);
        setClienteACroppedPreviewUrl(null);
        setClienteACropState(null);
        setCustomCropState(null);
        setCustomCropThumbUrl(null);

        if (mode === '3x4_cliente') {
          setCropTargetMode('cliente_a');
          setCropTargetBulkId(null);
          setIsCropModalOpen(true);
        } else if (mode === 'custom') {
          setCropTargetMode('custom');
          setCropTargetBulkId(null);
          setIsCropModalOpen(true);
        } else {
          showToast(
            mode === '3x4_cal'
              ? `Foto "${file.name}" aplicada às 6 posições + mini-foto.`
              : `Foto "${file.name}" aplicada às ${spec.cols * spec.rows} posições ${spec.labelShort}.`
          );
        }
      } catch {
        showToast('Não foi possível ler a imagem selecionada.');
      }
    },
    [mode, handleReplaceSquarePhoto, showToast]
  );

  const handleSelectClienteBFile = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const img = await loadImageFromUrl(dataUrl);
        setClienteBImg(img);
        setClienteBName(file.name);
        setClienteBPreviewUrl(dataUrl);
        setClienteBDimensions({ w: img.naturalWidth, h: img.naturalHeight });
        setClienteBCroppedCanvas(null);
        setClienteBCroppedPreviewUrl(null);
        setClienteBCropState(null);
        setCropTargetMode('cliente_b');
        setCropTargetBulkId(null);
        setIsCropModalOpen(true);
      } catch {
        showToast('Não foi possível ler a Foto B selecionada.');
      }
    },
    [showToast]
  );

  const handleClearClienteB = useCallback(() => {
    setClienteBImg(null);
    setClienteBName(null);
    setClienteBPreviewUrl(null);
    setClienteBDimensions(null);
    setClienteBCroppedCanvas(null);
    setClienteBCroppedPreviewUrl(null);
    setClienteBCropState(null);
  }, []);

  const createChaveiroSlotFromFile = useCallback(
    async (file: File): Promise<ChaveiroPhotoSlot> => {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await loadImageFromUrl(objectUrl);
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const coverZoom = getAspectCoverZoom(w, h, 3, 4);
        return {
          fileName: file.name,
          sourceImg: img,
          sourceDimensions: { w, h },
          objectUrl,
          cropZoom: coverZoom,
          cropOffset: { x: 0, y: 0 },
        };
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        throw err;
      }
    },
    []
  );

  const demoteChaveiroSheetToSingle = useCallback((item: ChaveiroBulkItem) => {
    if (item.photoA) {
      const slotA = item.photoA;
      setPhotoImg(slotA.sourceImg);
      setPhotoName(slotA.fileName);
      setPhotoPreviewUrl(slotA.objectUrl);
      setPhotoDimensions(slotA.sourceDimensions);
      setClienteACropState({ zoom: slotA.cropZoom, offset: slotA.cropOffset });
      const croppedA = renderAspectCropCanvas(
        slotA.sourceImg,
        3,
        4,
        slotA.cropZoom,
        slotA.cropOffset
      );
      setClienteACroppedCanvas(croppedA);
      setClienteACroppedPreviewUrl(
        croppedA ? croppedA.toDataURL('image/jpeg', 0.94) : null
      );
    } else {
      setPhotoImg(null);
      setPhotoName(null);
      setPhotoPreviewUrl(null);
      setPhotoDimensions(null);
      setClienteACropState(null);
      setClienteACroppedCanvas(null);
      setClienteACroppedPreviewUrl(null);
    }

    if (item.photoB) {
      const slotB = item.photoB;
      setClienteBImg(slotB.sourceImg);
      setClienteBName(slotB.fileName);
      setClienteBPreviewUrl(slotB.objectUrl);
      setClienteBDimensions(slotB.sourceDimensions);
      setClienteBCropState({ zoom: slotB.cropZoom, offset: slotB.cropOffset });
      const croppedB = renderAspectCropCanvas(
        slotB.sourceImg,
        3,
        4,
        slotB.cropZoom,
        slotB.cropOffset
      );
      setClienteBCroppedCanvas(croppedB);
      setClienteBCroppedPreviewUrl(
        croppedB ? croppedB.toDataURL('image/jpeg', 0.94) : null
      );
    } else {
      setClienteBImg(null);
      setClienteBName(null);
      setClienteBPreviewUrl(null);
      setClienteBDimensions(null);
      setClienteBCropState(null);
      setClienteBCroppedCanvas(null);
      setClienteBCroppedPreviewUrl(null);
    }

    setConfigsByMode((prevAll) => ({
      ...prevAll,
      '3x4_cliente': {
        ...prevAll['3x4_cliente'],
        clienteSwapCounts: item.swapCounts,
      },
    }));
  }, []);

  const handleAddChaveiroSheet = useCallback(() => {
    const newId = `chv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const emptySheet: ChaveiroBulkItem = {
      id: newId,
      photoA: null,
      photoB: null,
      swapCounts: false,
    };

    const currentBulk = chaveiroBulkItemsRef.current;
    if (currentBulk.length === 0) {
      // Promote current single sheet into Sheet #1, preserving its photos, crops & swap state
      const slotA: ChaveiroPhotoSlot | null =
        photoImg && photoDimensions
          ? {
              fileName: photoName || 'foto_a.jpg',
              sourceImg: photoImg,
              sourceDimensions: photoDimensions,
              objectUrl: photoPreviewUrl || canvasSourceToDataUrl(photoImg) || '',
              cropZoom:
                clienteACropState?.zoom ??
                getAspectCoverZoom(photoDimensions.w, photoDimensions.h, 3, 4),
              cropOffset: clienteACropState?.offset ?? { x: 0, y: 0 },
            }
          : null;

      const slotB: ChaveiroPhotoSlot | null =
        clienteBImg && clienteBDimensions
          ? {
              fileName: clienteBName || 'foto_b.jpg',
              sourceImg: clienteBImg,
              sourceDimensions: clienteBDimensions,
              objectUrl: clienteBPreviewUrl || canvasSourceToDataUrl(clienteBImg) || '',
              cropZoom:
                clienteBCropState?.zoom ??
                getAspectCoverZoom(clienteBDimensions.w, clienteBDimensions.h, 3, 4),
              cropOffset: clienteBCropState?.offset ?? { x: 0, y: 0 },
            }
          : null;

      const sheet1: ChaveiroBulkItem = {
        id: `chv_${Date.now()}_init_${Math.random().toString(36).slice(2, 7)}`,
        photoA: slotA,
        photoB: slotB,
        swapCounts: configsByMode['3x4_cliente'].clienteSwapCounts,
      };

      setIsCropModalOpen(false);
      setCropTargetBulkId(null);
      setChaveiroBulkItems([sheet1, emptySheet]);
      setSelectedChaveiroBulkId(newId);
      showToast('Folha #2 adicionada. Modo lote visual ativado.');
      return;
    }

    setChaveiroBulkItems((prev) => [...prev, emptySheet]);
    setSelectedChaveiroBulkId(newId);
    showToast(`Folha #${currentBulk.length + 1} adicionada ao lote Chaveiro.`);
  }, [
    photoImg,
    photoDimensions,
    photoName,
    photoPreviewUrl,
    clienteACropState,
    clienteBImg,
    clienteBDimensions,
    clienteBName,
    clienteBPreviewUrl,
    clienteBCropState,
    configsByMode,
    showToast,
  ]);

  const handleReplaceChaveiroSlotFile = useCallback(
    async (id: string, slot: 'A' | 'B', file: File) => {
      try {
        const newSlot = await createChaveiroSlotFromFile(file);
        const existing = chaveiroBulkItemsRef.current.find((it) => it.id === id);
        const old = existing ? (slot === 'A' ? existing.photoA : existing.photoB) : null;
        safeRevokeBlobUrl(old?.objectUrl);

        setChaveiroBulkItems((prev) =>
          prev.map((item) => {
            if (item.id !== id) return item;
            return slot === 'A'
              ? { ...item, photoA: newSlot }
              : { ...item, photoB: newSlot };
          })
        );
        showToast(`Foto ${slot} atualizada na folha Chaveiro.`);
      } catch {
        showToast('Não foi possível ler a imagem selecionada.');
      }
    },
    [createChaveiroSlotFromFile, showToast]
  );

  const handleClearChaveiroSlot = useCallback(
    (id: string, slot: 'A' | 'B') => {
      const existing = chaveiroBulkItemsRef.current.find((it) => it.id === id);
      if (!existing) return;
      const old = slot === 'A' ? existing.photoA : existing.photoB;
      safeRevokeBlobUrl(old?.objectUrl);

      setChaveiroBulkItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          return slot === 'A' ? { ...item, photoA: null } : { ...item, photoB: null };
        })
      );
      if (
        cropTargetBulkId === id &&
        ((slot === 'A' && cropTargetMode === 'cliente_a') ||
          (slot === 'B' && cropTargetMode === 'cliente_b'))
      ) {
        setIsCropModalOpen(false);
        setCropTargetBulkId(null);
      }
      showToast(`Foto ${slot} removida da folha.`);
    },
    [cropTargetBulkId, cropTargetMode, showToast]
  );

  const handleRemoveChaveiroBulkItem = useCallback(
    (id: string) => {
      const prev = chaveiroBulkItemsRef.current;
      const idx = prev.findIndex((it) => it.id === id);
      if (idx === -1) return;

      const target = prev[idx];
      safeRevokeBlobUrl(target.photoA?.objectUrl);
      safeRevokeBlobUrl(target.photoB?.objectUrl);

      const next = prev.filter((it) => it.id !== id);

      if (cropTargetBulkId === id) {
        setIsCropModalOpen(false);
        setCropTargetBulkId(null);
      }

      if (next.length === 1) {
        // Seamlessly return to single-sheet view preserving the remaining sheet
        demoteChaveiroSheetToSingle(next[0]);
        setChaveiroBulkItems([]);
        setSelectedChaveiroBulkId(null);
        showToast('Voltou para o modo de 1 folha mantendo as fotos.');
        return;
      }

      setChaveiroBulkItems(next);
      setSelectedChaveiroBulkId((cur) => {
        if (cur !== id) return cur;
        if (next.length === 0) return null;
        return next[Math.min(idx, next.length - 1)].id;
      });
    },
    [cropTargetBulkId, demoteChaveiroSheetToSingle, showToast]
  );

  const handleClearChaveiroBulkItems = useCallback(() => {
    const prev = chaveiroBulkItemsRef.current;
    const keep =
      prev.find((it) => it.id === selectedChaveiroBulkId) ?? prev[0] ?? null;

    prev.forEach((it) => {
      if (keep && it.id === keep.id) return;
      safeRevokeBlobUrl(it.photoA?.objectUrl);
      safeRevokeBlobUrl(it.photoB?.objectUrl);
    });

    if (keep) {
      demoteChaveiroSheetToSingle(keep);
    }

    setChaveiroBulkItems([]);
    setSelectedChaveiroBulkId(null);
    setCropTargetBulkId(null);
    setIsCropModalOpen(false);
    showToast('Voltou para o modo de 1 folha mantendo a folha selecionada.');
  }, [selectedChaveiroBulkId, demoteChaveiroSheetToSingle, showToast]);

  const handleToggleChaveiroBulkSwap = useCallback((id: string) => {
    setChaveiroBulkItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, swapCounts: !it.swapCounts } : it))
    );
  }, []);

  const handleOpenChaveiroBulkCrop = useCallback((id: string, slot: 'A' | 'B') => {
    setSelectedChaveiroBulkId(id);
    setCropTargetBulkId(id);
    setCropTargetMode(slot === 'A' ? 'cliente_a' : 'cliente_b');
    setIsCropModalOpen(true);
  }, []);

  const handleSelectPhotoFiles = useCallback(
    async (files: File[]) => {
      const imageFiles = files.filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;

      if (mode !== 'polaroid' && mode !== 'bola_natal') {
        await handleSelectPhotoFile(imageFiles[0]);
        return;
      }

      const isBola = mode === 'bola_natal';
      const currentItems = isBola ? bolaBulkItemsRef.current : bulkItemsRef.current;
      const activeSelId = isBola ? selectedBolaBulkId : selectedBulkId;
      const modeLabel = isBola ? 'Bola de Natal' : 'Polaroid';

      const refItem =
        !isBola && currentItems.length > 0
          ? currentItems.find((it) => it.id === activeSelId) ?? currentItems[0]
          : null;
      const basePolaroidConfig: LayoutConfig = refItem
        ? {
            ...configsByMode.polaroid,
            polaroidFont: refItem.font,
            polaroidFontSizeMm: refItem.fontSizeMm,
            polaroidTextColor: refItem.textColor,
            polaroidCaptionOffsetYMm: refItem.captionOffsetYMm,
          }
        : configsByMode.polaroid;

      const settled = await Promise.allSettled(
        imageFiles.map((file) => createBulkItemFromFile(file, basePolaroidConfig))
      );
      const created: PolaroidBulkItem[] = [];
      for (const res of settled) {
        if (res.status === 'fulfilled') created.push(res.value);
      }

      if (created.length === 0) {
        showToast('Não foi possível ler as imagens selecionadas.');
        return;
      }

      const setItems = isBola ? setBolaBulkItems : setPolaroidBulkItems;
      const setSelected = isBola ? setSelectedBolaBulkId : setSelectedBulkId;

      if (currentItems.length === 0) {
        setItems(created);
        setSelected(created[0].id);
        if (created.length === 1) {
          setCropTargetMode(isBola ? 'bola_natal' : 'polaroid');
          setCropTargetBulkId(created[0].id);
          setIsCropModalOpen(true);
        } else {
          setIsCropModalOpen(false);
          setCropTargetBulkId(null);
          showToast(
            `Modo Lote ${modeLabel} ativado com ${created.length} fotos (corte 1:1 centralizado).`
          );
        }
        return;
      }

      // Already had 1+ items -> append preserving existing photos, crops & captions
      setItems((prev) => [...prev, ...created]);
      setSelected((cur) => cur || currentItems[0].id);
      setIsCropModalOpen(false);
      setCropTargetBulkId(null);
      const totalAfter = currentItems.length + created.length;
      if (currentItems.length === 1) {
        showToast(
          `${created.length} ${created.length === 1 ? 'foto adicionada' : 'fotos adicionadas'}. Modo Lote ${modeLabel} ativado (${totalAfter} fotos).`
        );
      } else {
        showToast(
          `${created.length} ${created.length === 1 ? 'foto adicionada' : 'fotos adicionadas'} ao lote ${modeLabel} (${totalAfter} fotos).`
        );
      }
    },
    [
      mode,
      selectedBolaBulkId,
      selectedBulkId,
      configsByMode.polaroid,
      createBulkItemFromFile,
      handleSelectPhotoFile,
      showToast,
    ]
  );

  const handleRemoveBulkItem = useCallback(
    (id: string) => {
      const isBola = mode === 'bola_natal';
      const current = isBola ? bolaBulkItemsRef.current : bulkItemsRef.current;
      const idx = current.findIndex((it) => it.id === id);
      if (idx === -1) return;

      safeRevokeBlobUrl(current[idx].objectUrl);
      const next = current.filter((it) => it.id !== id);

      const setItems = isBola ? setBolaBulkItems : setPolaroidBulkItems;
      const setSelected = isBola ? setSelectedBolaBulkId : setSelectedBulkId;

      setItems(next);
      if (next.length === 0) {
        setSelected(null);
      } else if (next.length === 1) {
        setSelected(next[0].id);
        showToast(
          isBola
            ? 'Voltou para a folha única mantendo a foto restante.'
            : 'Voltou para a Polaroid única mantendo a foto e a legenda.'
        );
      } else {
        setSelected((curSelected) =>
          curSelected !== id
            ? curSelected
            : next[Math.min(idx, next.length - 1)].id
        );
      }

      if (cropTargetBulkId === id) {
        setIsCropModalOpen(false);
        setCropTargetBulkId(null);
      }
    },
    [mode, cropTargetBulkId, showToast]
  );

  const handleClearBulkItems = useCallback(() => {
    const isBola = mode === 'bola_natal';
    const current = isBola ? bolaBulkItemsRef.current : bulkItemsRef.current;
    const wasBulk = current.length >= 2;
    current.forEach((it) => safeRevokeBlobUrl(it.objectUrl));

    const setItems = isBola ? setBolaBulkItems : setPolaroidBulkItems;
    const setSelected = isBola ? setSelectedBolaBulkId : setSelectedBulkId;
    setItems([]);
    setSelected(null);
    setCropTargetBulkId(null);
    setIsCropModalOpen(false);
    if (wasBulk) {
      showToast(isBola ? 'Lote Bola de Natal limpo.' : 'Lote Polaroid limpo.');
    }
  }, [mode, showToast]);

  const handleUpdateSelectedBulkItem = useCallback(
    (patch: Partial<PolaroidBulkItem>) => {
      const targetId = selectedBulkId ?? bulkItemsRef.current[0]?.id;
      if (!targetId) return;
      setPolaroidBulkItems((prev) =>
        prev.map((item) =>
          item.id === targetId ? { ...item, ...patch } : item
        )
      );
      // Mirror style fields into mode default when editing single Polaroid
      if (bulkItemsRef.current.length === 1) {
        const hasStylePatch =
          patch.font !== undefined ||
          patch.fontSizeMm !== undefined ||
          patch.textColor !== undefined ||
          patch.captionOffsetYMm !== undefined;
        if (hasStylePatch) {
          setConfigsByMode((prevAll) => ({
            ...prevAll,
            polaroid: {
              ...prevAll.polaroid,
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
            },
          }));
        }
      }
    },
    [selectedBulkId]
  );

  const handleApplyStyleToAllBulk = useCallback(() => {
    if (!selectedBulkId) return;
    setPolaroidBulkItems((prev) => {
      const source = prev.find((it) => it.id === selectedBulkId);
      if (!source) return prev;
      return prev.map((it) => ({
        ...it,
        font: source.font,
        fontSizeMm: source.fontSizeMm,
        textColor: source.textColor,
        captionOffsetYMm: source.captionOffsetYMm,
      }));
    });
    showToast(`Estilo da legenda aplicado a todas as ${polaroidBulkItems.length} fotos.`);
  }, [polaroidBulkItems.length, selectedBulkId, showToast]);

  const handleOpenBulkItemCrop = useCallback(
    (id: string) => {
      if (mode === 'bola_natal') {
        setSelectedBolaBulkId(id);
        setCropTargetMode('bola_natal');
      } else {
        setSelectedBulkId(id);
        setCropTargetMode('polaroid');
      }
      setCropTargetBulkId(id);
      setIsCropModalOpen(true);
    },
    [mode]
  );

  // Montagem Personalizada handlers
  const handleSelectMontagemFiles = useCallback(
    async (files: File[]) => {
      const imageFiles = files.filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;

      const settled = await Promise.allSettled(
        imageFiles.map(async (file): Promise<MontagemPhotoItem> => {
          const objectUrl = URL.createObjectURL(file);
          try {
            const img = await loadImageFromUrl(objectUrl);
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            return {
              id: `mtg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
              fileName: file.name,
              sourceImg: img,
              sourceDimensions: { w, h },
              objectUrl,
              croppedPreviewUrl: null,
              cropZoom: 1,
              cropOffset: { x: 0, y: 0 },
              span2: false,
            };
          } catch (err) {
            safeRevokeBlobUrl(objectUrl);
            throw err;
          }
        })
      );

      const created: MontagemPhotoItem[] = [];
      for (const res of settled) {
        if (res.status === 'fulfilled') created.push(res.value);
      }
      if (created.length === 0) {
        showToast('Não foi possível ler as imagens selecionadas.');
        return;
      }

      const nextList = [...montagemItemsRef.current, ...created];
      const nextMetrics = computeMontagemLayoutMetrics(configsByMode.montagem, nextList);
      const createdWithCover = created.map((it) => {
        const placement = nextMetrics.placements.find((p) => p.itemId === it.id);
        const tw = placement ? placement.w : nextMetrics.cellW;
        const th = placement ? placement.h : nextMetrics.cellH;
        return {
          ...it,
          cropZoom: getAspectCoverZoom(it.sourceDimensions.w, it.sourceDimensions.h, tw, th),
        };
      });

      setMontagemItems((prev) => [...prev, ...createdWithCover]);
      showToast(
        `${createdWithCover.length} ${createdWithCover.length === 1 ? 'foto adicionada' : 'fotos adicionadas'} à Montagem.`
      );
    },
    [configsByMode.montagem, showToast]
  );

  const handleRemoveMontagemItem = useCallback(
    (id: string) => {
      const target = montagemItemsRef.current.find((it) => it.id === id);
      if (target) safeRevokeBlobUrl(target.objectUrl);
      setMontagemItems((prev) => prev.filter((it) => it.id !== id));
      if (cropTargetMontagemId === id) {
        setIsCropModalOpen(false);
        setCropTargetMontagemId(null);
      }
    },
    [cropTargetMontagemId]
  );

  const handleClearMontagemItems = useCallback(() => {
    montagemItemsRef.current.forEach((it) => safeRevokeBlobUrl(it.objectUrl));
    setMontagemItems([]);
    setCropTargetMontagemId(null);
    if (cropTargetMode === 'montagem') setIsCropModalOpen(false);
    showToast('Fotos da Montagem limpas.');
  }, [cropTargetMode, showToast]);

  const handleReorderMontagemItems = useCallback((fromIndex: number, toIndex: number) => {
    setMontagemItems((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const handleOpenMontagemCrop = useCallback((id: string) => {
    setCropTargetMontagemId(id);
    setCropTargetBulkId(null);
    setCropTargetMode('montagem');
    setIsCropModalOpen(true);
  }, []);

  const handleToggleMontagemSpan2 = useCallback(
    (nextSpan2: boolean) => {
      if (!cropTargetMontagemId) return;
      setMontagemItems((prev) =>
        prev.map((it) =>
          it.id === cropTargetMontagemId
            ? { ...it, span2: nextSpan2, cropOffset: { x: 0, y: 0 } }
            : it
        )
      );
    },
    [cropTargetMontagemId]
  );

  const handleSelectMontagemBgFile = useCallback(
    async (file: File) => {
      const objectUrl = URL.createObjectURL(file);
      try {
        const img = await loadImageFromUrl(objectUrl);
        safeRevokeBlobUrl(montagemBgUrlRef.current);
        setMontagemBgImg(img);
        setMontagemBgName(file.name);
        setMontagemBgPreviewUrl(objectUrl);
        showToast(`Foto de fundo "${file.name}" aplicada à Montagem.`);
      } catch {
        safeRevokeBlobUrl(objectUrl);
        showToast('Não foi possível ler a imagem de fundo.');
      }
    },
    [showToast]
  );

  const handleClearMontagemBg = useCallback(() => {
    safeRevokeBlobUrl(montagemBgUrlRef.current);
    setMontagemBgImg(null);
    setMontagemBgName(null);
    setMontagemBgPreviewUrl(null);
  }, []);

  const handleLoadSamplePhoto = useCallback(() => {
    const sample = createSamplePortraitCanvas(mode);
    const spec = getModeGridSpec(mode);
    const nameSlug = mode === '3x4_cal' ? '3x4' : mode;
    const dataUrl = sample.toDataURL('image/png');

    if (mode === 'polaroid' || mode === 'bola_natal') {
      const isBola = mode === 'bola_natal';
      const current = isBola ? bolaBulkItemsRef.current : bulkItemsRef.current;
      current.forEach((it) => safeRevokeBlobUrl(it.objectUrl));
      const basePol = configsByMode.polaroid;
      const sampleItem: PolaroidBulkItem = {
        id: `pol_sample_${Date.now()}`,
        fileName: `retrato_teste_${nameSlug}.png`,
        sourceImg: sample,
        sourceDimensions: { w: sample.width, h: sample.height },
        objectUrl: dataUrl,
        croppedPreviewUrl: dataUrl,
        cropZoom: getSquareCoverZoom(sample.width, sample.height),
        cropOffset: { x: 0, y: 0 },
        caption: '',
        font: basePol.polaroidFont,
        fontSizeMm: basePol.polaroidFontSizeMm,
        textColor: basePol.polaroidTextColor,
        captionOffsetYMm: basePol.polaroidCaptionOffsetYMm,
      };
      if (isBola) {
        setBolaBulkItems([sampleItem]);
        setSelectedBolaBulkId(sampleItem.id);
      } else {
        setPolaroidBulkItems([sampleItem]);
        setSelectedBulkId(sampleItem.id);
      }
      showToast(`Foto de teste ${spec.labelShort} carregada.`);
      return;
    }

    setPhotoImg(sample);
    setPhotoName(`retrato_teste_${nameSlug}.png`);
    setPhotoPreviewUrl(dataUrl);
    setPhotoDimensions({ w: sample.width, h: sample.height });
    if (mode === '3x4_cliente') {
      setClienteACroppedCanvas(sample);
      setClienteACroppedPreviewUrl(dataUrl);
      setClienteACropState(null);
      setCustomCropState(null);
      setCustomCropThumbUrl(null);
    } else if (mode === 'custom') {
      setClienteACroppedCanvas(null);
      setClienteACroppedPreviewUrl(null);
      setClienteACropState(null);
      setCustomCropState(null);
      setCustomCropThumbUrl(dataUrl);
    } else {
      setClienteACroppedCanvas(null);
      setClienteACroppedPreviewUrl(null);
      setClienteACropState(null);
      setCustomCropState(null);
      setCustomCropThumbUrl(null);
    }
    showToast(`Foto de teste ${spec.labelShort} carregada.`);
  }, [mode, configsByMode.polaroid, showToast]);

  const handleClearPhoto = useCallback(() => {
    if (mode === 'polaroid' || mode === 'bola_natal') {
      handleClearBulkItems();
      return;
    }
    setPhotoImg(null);
    setPhotoName(null);
    setPhotoPreviewUrl(null);
    setPhotoDimensions(null);
    setClienteACroppedCanvas(null);
    setClienteACroppedPreviewUrl(null);
    setClienteACropState(null);
    setCustomCropState(null);
    setCustomCropThumbUrl(null);
  }, [mode, handleClearBulkItems]);

  const handleConfirmPolaroidCrop = useCallback(
    (
      cropped: HTMLCanvasElement,
      cropState: { zoom: number; offset: { x: number; y: number } }
    ) => {
      if (cropTargetBulkId) {
        if (cropTargetMode === 'cliente_a' || cropTargetMode === 'cliente_b') {
          const isSlotA = cropTargetMode === 'cliente_a';
          setChaveiroBulkItems((prev) =>
            prev.map((item) => {
              if (item.id !== cropTargetBulkId) return item;
              if (isSlotA && item.photoA) {
                return {
                  ...item,
                  photoA: {
                    ...item.photoA,
                    cropZoom: cropState.zoom,
                    cropOffset: cropState.offset,
                  },
                };
              }
              if (!isSlotA && item.photoB) {
                return {
                  ...item,
                  photoB: {
                    ...item.photoB,
                    cropZoom: cropState.zoom,
                    cropOffset: cropState.offset,
                  },
                };
              }
              return item;
            })
          );
          setIsCropModalOpen(false);
          setCropTargetBulkId(null);
          showToast(
            `Recorte 3:4 da Foto ${isSlotA ? 'A' : 'B'} atualizado no lote Chaveiro.`
          );
          return;
        }

        const isBolaTarget = cropTargetMode === 'bola_natal';
        const currentList = isBolaTarget
          ? bolaBulkItemsRef.current
          : bulkItemsRef.current;
        const thumbUrl = generateCropThumbDataUrl(cropped);
        const setItems = isBolaTarget ? setBolaBulkItems : setPolaroidBulkItems;
        setItems((prev) =>
          prev.map((item) =>
            item.id === cropTargetBulkId
              ? {
                  ...item,
                  cropZoom: cropState.zoom,
                  cropOffset: cropState.offset,
                  ...(thumbUrl ? { croppedPreviewUrl: thumbUrl } : {}),
                }
              : item
          )
        );
        setIsCropModalOpen(false);
        setCropTargetBulkId(null);
        if (currentList.length === 1) {
          showToast(
            isBolaTarget
              ? 'Recorte 1:1 aplicado às 2 bolas de Natal (10×15).'
              : 'Recorte 1:1 aplicado à Polaroid 9×12.'
          );
        } else {
          showToast(
            isBolaTarget
              ? 'Recorte 1:1 atualizado para a folha selecionada.'
              : 'Recorte 1:1 atualizado para a Polaroid selecionada.'
          );
        }
        return;
      }

      if (cropTargetMode === 'cliente_a') {
        setClienteACroppedCanvas(cropped);
        setClienteACroppedPreviewUrl(cropped.toDataURL('image/png'));
        setClienteACropState(cropState);
        setIsCropModalOpen(false);
        showToast('Recorte 3:4 aplicado à Foto A.');
        return;
      }

      if (cropTargetMode === 'cliente_b') {
        setClienteBCroppedCanvas(cropped);
        setClienteBCroppedPreviewUrl(cropped.toDataURL('image/png'));
        setClienteBCropState(cropState);
        setIsCropModalOpen(false);
        showToast('Recorte 3:4 aplicado à Foto B.');
        return;
      }

      if (cropTargetMode === 'custom') {
        setCustomCropState(cropState);
        setCustomCropThumbUrl(generateCropThumbDataUrl(cropped));
        setIsCropModalOpen(false);
        showToast('Recorte proporcional aplicado à Cartela Personalizada.');
        return;
      }

      if (cropTargetMode === 'montagem' && cropTargetMontagemId) {
        const thumbUrl = generateCropThumbDataUrl(cropped);
        setMontagemItems((prev) =>
          prev.map((it) =>
            it.id === cropTargetMontagemId
              ? {
                  ...it,
                  cropZoom: cropState.zoom,
                  cropOffset: cropState.offset,
                  ...(thumbUrl ? { croppedPreviewUrl: thumbUrl } : {}),
                }
              : it
          )
        );
        setIsCropModalOpen(false);
        setCropTargetMontagemId(null);
        showToast('Recorte aplicado à foto da Montagem.');
      }
    },
    [cropTargetBulkId, cropTargetMode, cropTargetMontagemId, showToast]
  );

  const handleSelectCalendarFile = useCallback(
    async (file: File) => {
      try {
        const dataUrl = await readFileAsDataUrl(file);
        const img = await loadImageFromUrl(dataUrl);
        const aspect = img.naturalWidth / img.naturalHeight;

        setCalendarImg(img);
        setCalendarDataUrl(dataUrl);
        setCalendarName(file.name);
        setIsCustomCalendar(true);
        setConfigsByMode((prevAll) => {
          const cur = prevAll['3x4_cal'];
          return {
            ...prevAll,
            '3x4_cal': {
              ...cur,
              calNaturalAspect: aspect,
              calHCm: cur.calKeepAspect
                ? Number((cur.calWCm / aspect).toFixed(4))
                : cur.calHCm,
            },
          };
        });

        try {
          localStorage.setItem(STORAGE_KEYS.CALENDAR_DATA_URL, dataUrl);
          localStorage.setItem(STORAGE_KEYS.CALENDAR_NAME, file.name);
          showToast(`Calendário "${file.name}" salvo no navegador.`);
        } catch {
          showToast(
            `Calendário "${file.name}" carregado (arquivo grande demais para salvar no navegador).`
          );
        }
      } catch {
        showToast('Erro ao carregar a imagem do calendário.');
      }
    },
    [showToast]
  );

  const handleClearCalendar = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEYS.CALENDAR_DATA_URL);
      localStorage.removeItem(STORAGE_KEYS.CALENDAR_NAME);
    } catch {
      // Ignore
    }

    if (defaultCalendarImg) {
      const aspect = defaultCalendarImg.naturalWidth / defaultCalendarImg.naturalHeight;
      setCalendarImg(defaultCalendarImg);
      setConfigsByMode((prevAll) => {
        const cur = prevAll['3x4_cal'];
        return {
          ...prevAll,
          '3x4_cal': {
            ...cur,
            calNaturalAspect: aspect,
            calWCm: SVG_DEFAULT_CONFIG.calWCm,
            calHCm: cur.calKeepAspect
              ? Number((SVG_DEFAULT_CONFIG.calWCm / aspect).toFixed(4))
              : SVG_DEFAULT_CONFIG.calHCm,
          },
        };
      });
    } else {
      setCalendarImg(createDefaultCalendar2027Canvas());
      loadImageFromUrl(DEFAULT_CALENDAR_ASSET_URL)
        .then((img) => {
          setDefaultCalendarImg(img);
          setCalendarImg(img);
        })
        .catch(() => {});
      setConfigsByMode((prevAll) => ({
        ...prevAll,
        '3x4_cal': {
          ...prevAll['3x4_cal'],
          calNaturalAspect: SVG_DEFAULT_CONFIG.calNaturalAspect,
          calWCm: SVG_DEFAULT_CONFIG.calWCm,
          calHCm: SVG_DEFAULT_CONFIG.calHCm,
        },
      }));
    }

    setCalendarDataUrl(null);
    setCalendarName(null);
    setIsCustomCalendar(false);
    showToast('Cache limpo. Calendário 2027.png padrão restaurado.');
  }, [defaultCalendarImg, showToast]);

  const handleSavePreset = useCallback(() => {
    try {
      let configToSave = config;
      if (mode === 'polaroid' && polaroidBulkItems.length === 1) {
        const only = polaroidBulkItems[0];
        configToSave = {
          ...config,
          polaroidFont: only.font,
          polaroidFontSizeMm: only.fontSizeMm,
          polaroidTextColor: only.textColor,
          polaroidCaptionOffsetYMm: only.captionOffsetYMm,
        };
        setConfigsByMode((prevAll) => ({ ...prevAll, polaroid: configToSave }));
      }
      localStorage.setItem(STORAGE_KEYS.presetForMode(mode), JSON.stringify(configToSave));
      if (mode === 'bola_natal') {
        localStorage.setItem(
          STORAGE_KEYS.BOLA_NATAL_SCALE_PERCENT,
          String(configToSave.bolaScalePercent)
        );
        localStorage.setItem(
          STORAGE_KEYS.BOLA_NATAL_GUIDE_WIDTH_PX,
          String(configToSave.bolaGuideWidthPx)
        );
      }
      if (
        mode === '3x4_cal' ||
        mode === '5x5' ||
        mode === '5x7' ||
        mode === '3x4_cliente'
      ) {
        localStorage.setItem(
          STORAGE_KEYS.printScaleForMode(mode),
          String(configToSave.printScalePercent)
        );
      }
      if (mode === '3x4_cal' || mode === '3x4_cliente') {
        localStorage.setItem(
          STORAGE_KEYS.cornerCropMarksForMode(mode),
          configToSave.cornerCropMarksMode
        );
      }
      const item = EDITOR_MODES.find((m) => m.id === mode);
      showToast(`Padrão salvo para o modo ${item?.shortLabel || mode}.`);
    } catch {
      showToast('Não foi possível salvar a configuração no navegador.');
    }
  }, [config, mode, polaroidBulkItems, showToast]);

  const handleRestoreSvgDefaults = useCallback(() => {
    const base = getDefaultConfigForMode(mode);
    if (mode === 'bola_natal') {
      try {
        localStorage.setItem(
          STORAGE_KEYS.BOLA_NATAL_SCALE_PERCENT,
          String(BOLA_NATAL_DEFAULT_SCALE_PERCENT)
        );
        localStorage.setItem(
          STORAGE_KEYS.BOLA_NATAL_GUIDE_WIDTH_PX,
          String(BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX)
        );
      } catch {
        // Ignore storage access errors
      }
    }
    if (
      mode === '3x4_cal' ||
      mode === '5x5' ||
      mode === '5x7' ||
      mode === '3x4_cliente'
    ) {
      try {
        localStorage.setItem(
          STORAGE_KEYS.printScaleForMode(mode),
          String(base.printScalePercent)
        );
      } catch {
        // Ignore storage access errors
      }
    }
    if (mode === '3x4_cal' || mode === '3x4_cliente') {
      try {
        localStorage.setItem(
          STORAGE_KEYS.cornerCropMarksForMode(mode),
          base.cornerCropMarksMode
        );
      } catch {
        // Ignore storage access errors
      }
    }
    if (mode === 'custom' || mode === 'montagem') {
      try {
        localStorage.setItem(
          STORAGE_KEYS.presetForMode(mode),
          JSON.stringify(base)
        );
      } catch {
        // Ignore storage access errors
      }
    }
    setConfigsByMode((prevAll) => {
      const cur = prevAll[mode];
      return {
        ...prevAll,
        [mode]: {
          ...base,
          orientation:
            mode === 'custom' || mode === 'montagem' ? base.orientation : cur.orientation,
          polaroidCaption: mode === 'polaroid' ? cur.polaroidCaption : base.polaroidCaption,
          calNaturalAspect:
            mode === '3x4_cal'
              ? isCustomCalendar
                ? cur.calNaturalAspect
                : defaultCalendarImg
                  ? defaultCalendarImg.naturalWidth / defaultCalendarImg.naturalHeight
                  : SVG_DEFAULT_CONFIG.calNaturalAspect
              : base.calNaturalAspect,
        },
      };
    });
    const spec = getModeGridSpec(mode);
    showToast(`Coordenadas originais do SVG (${spec.labelShort}) restauradas.`);
  }, [defaultCalendarImg, isCustomCalendar, mode, showToast]);

  const isPolaroidBulk = mode === 'polaroid' && polaroidBulkItems.length >= 2;
  const isBolaBulk = mode === 'bola_natal' && bolaBulkItems.length >= 2;
  const isChaveiroBulk =
    mode === '3x4_cliente' &&
    config.clienteChaveiroMode &&
    chaveiroBulkItems.length > 0;
  const isActiveBulk = isPolaroidBulk || isBolaBulk || isChaveiroBulk;
  const activeBulkItems = mode === 'bola_natal' ? bolaBulkItems : polaroidBulkItems;
  const activeBulkCount = isChaveiroBulk
    ? chaveiroBulkItems.length
    : activeBulkItems.length;
  const activeSelectedBulkId = mode === 'bola_natal' ? selectedBolaBulkId : selectedBulkId;
  const activeCroppedCanvas =
    mode === '3x4_cliente' ? clienteACroppedCanvas : null;
  const activeCroppedPreviewUrl =
    mode === '3x4_cliente'
      ? clienteACroppedPreviewUrl
      : mode === 'custom'
        ? customCropThumbUrl
        : null;
  const activeCustomCropTransform =
    mode === 'custom' && photoImg
      ? customCropState ??
        (photoDimensions
          ? {
              zoom: getAspectCoverZoom(
                photoDimensions.w,
                photoDimensions.h,
                config.customPhotoWCm,
                config.customPhotoHCm
              ),
              offset: { x: 0, y: 0 },
            }
          : null)
      : null;

  const handleExportJpeg = useCallback(async () => {
    if (isChaveiroBulk) {
      if (bulkExportProgress) return;
      try {
        const result = await exportChaveiroBulkAsZip({
          items: chaveiroBulkItems,
          baseConfig: config,
          onProgress: setBulkExportProgress,
        });
        setLastExport(result);
        showToast(`Lote ZIP exportado: ${result.filename} (${result.count} folhas).`);
      } catch {
        showToast('Erro ao gerar o arquivo .ZIP do lote Chaveiro.');
      } finally {
        setBulkExportProgress(null);
      }
      return;
    }

    if (isPolaroidBulk) {
      if (bulkExportProgress) return;
      try {
        const result = await exportPolaroidBulkAsZip({
          items: polaroidBulkItems,
          baseConfig: config,
          onProgress: setBulkExportProgress,
        });
        setLastExport(result);
        showToast(`Lote ZIP exportado: ${result.filename} (${result.count} fotos).`);
      } catch {
        showToast('Erro ao gerar o arquivo .ZIP do lote Polaroid.');
      } finally {
        setBulkExportProgress(null);
      }
      return;
    }

    if (isBolaBulk) {
      if (bulkExportProgress) return;
      try {
        const result = await exportBolaNatalBulkAsZip({
          items: bolaBulkItems,
          baseConfig: config,
          onProgress: setBulkExportProgress,
        });
        setLastExport(result);
        showToast(`Lote ZIP exportado: ${result.filename} (${result.count} folhas).`);
      } catch {
        showToast('Erro ao gerar o arquivo .ZIP do lote Bola de Natal.');
      } finally {
        setBulkExportProgress(null);
      }
      return;
    }

    if (mode === 'polaroid') {
      const singleItem = polaroidBulkItems.length === 1 ? polaroidBulkItems[0] : null;
      if (singleItem && singleItem.caption.trim()) {
        const weight = singleItem.font === 'Caveat' ? 500 : 400;
        await ensureGoogleFontLoaded(singleItem.font, weight).catch(() => {});
      }
      const result = exportSheetAsJpeg({
        mode: 'polaroid',
        config: singleItem ? buildBulkItemLayoutConfig(config, singleItem) : config,
        photoImg: singleItem ? singleItem.sourceImg : null,
        polaroidCropTransform: singleItem
          ? { zoom: singleItem.cropZoom, offset: singleItem.cropOffset }
          : null,
        calendarImg: null,
      });
      setLastExport(result);
      showToast(`Exportado: ${result.filename}`);
      return;
    }

    if (mode === 'bola_natal') {
      const singleItem = bolaBulkItems.length === 1 ? bolaBulkItems[0] : null;
      const result = exportSheetAsJpeg({
        mode: 'bola_natal',
        config: { ...config, orientation: 'portrait' },
        photoImg: singleItem ? singleItem.sourceImg : null,
        polaroidCropTransform: singleItem
          ? { zoom: singleItem.cropZoom, offset: singleItem.cropOffset }
          : null,
        calendarImg: null,
      });
      setLastExport(result);
      showToast(`Exportado: ${result.filename}`);
      return;
    }

    if (mode === 'custom') {
      const result = exportSheetAsJpeg({
        mode: 'custom',
        config,
        photoImg,
        polaroidCroppedImg: null,
        polaroidCropTransform: activeCustomCropTransform,
        calendarImg: null,
      });
      setLastExport(result);
      showToast(`Exportado: ${result.filename}`);
      return;
    }

    if (mode === 'montagem') {
      const result = exportSheetAsJpeg({
        mode: 'montagem',
        config,
        photoImg: null,
        montagemItems,
        montagemBgImg,
        calendarImg: null,
      });
      setLastExport(result);
      showToast(`Exportado: ${result.filename}`);
      return;
    }

    const result = exportSheetAsJpeg({
      mode,
      config:
        mode === '3x4_cliente' ? { ...config, orientation: 'portrait' } : config,
      photoImg,
      polaroidCroppedImg: activeCroppedCanvas,
      clientePhotoBImg: mode === '3x4_cliente' ? clienteBImg : null,
      clientePhotoBCroppedImg: mode === '3x4_cliente' ? clienteBCroppedCanvas : null,
      calendarImg,
    });
    setLastExport(result);
    showToast(`Exportado: ${result.filename}`);
  }, [
    isChaveiroBulk,
    isPolaroidBulk,
    isBolaBulk,
    bulkExportProgress,
    chaveiroBulkItems,
    polaroidBulkItems,
    bolaBulkItems,
    montagemItems,
    montagemBgImg,
    mode,
    config,
    photoImg,
    activeCroppedCanvas,
    activeCustomCropTransform,
    clienteBImg,
    clienteBCroppedCanvas,
    calendarImg,
    showToast,
  ]);

  const handleDownloadOfflineHtml = useCallback(async () => {
    showToast('Gerando HTML único offline atualizado...');
    try {
      const defaultCalUri = defaultCalendarImg
        ? canvasSourceToDataUrl(defaultCalendarImg)
        : canvasSourceToDataUrl(calendarImg);

      const html = await buildStandaloneOfflineHtml({
        defaultCalendarDataUrl: defaultCalUri,
        customCalendarDataUrl: calendarDataUrl,
        customCalendarName: calendarName,
      });
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'lira-lab-montagem-offline.html';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(
        `Arquivo HTML único offline baixado com os ${EDITOR_MODES.length} modos atualizados.`
      );
    } catch {
      showToast('Não foi possível gerar o arquivo HTML único offline.');
    }
  }, [calendarDataUrl, calendarImg, calendarName, defaultCalendarImg, showToast]);

  // Global keyboard shortcuts: Ctrl+Enter and Ctrl+S (disabled while crop modal is open)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isCropModalOpen) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.key.toLowerCase() === 's')) {
        e.preventDefault();
        void handleExportJpeg();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleExportJpeg, isCropModalOpen]);

  const isClienteCrop = cropTargetMode === 'cliente_a' || cropTargetMode === 'cliente_b';
  const cropTargetList =
    cropTargetMode === 'bola_natal' ? bolaBulkItems : polaroidBulkItems;
  const cropTargetBulkItem =
    cropTargetBulkId && !isClienteCrop
      ? cropTargetList.find((it) => it.id === cropTargetBulkId) ?? null
      : null;
  const cropTargetChaveiroSlot =
    cropTargetBulkId && isClienteCrop
      ? (() => {
          const item = chaveiroBulkItems.find((it) => it.id === cropTargetBulkId);
          if (!item) return null;
          return cropTargetMode === 'cliente_a' ? item.photoA : item.photoB;
        })()
      : null;

  const cropTargetMontagemItem =
    cropTargetMode === 'montagem' && cropTargetMontagemId
      ? montagemItems.find((it) => it.id === cropTargetMontagemId) ?? null
      : null;
  const cropMontagemMetrics =
    cropTargetMode === 'montagem'
      ? computeMontagemLayoutMetrics(configsByMode.montagem, montagemItems)
      : null;
  const cropMontagemPlacement =
    cropMontagemMetrics && cropTargetMontagemId
      ? cropMontagemMetrics.placements.find((p) => p.itemId === cropTargetMontagemId) ?? null
      : null;

  const cropModalSourceImg = cropTargetMontagemItem
    ? cropTargetMontagemItem.sourceImg
    : cropTargetChaveiroSlot
      ? cropTargetChaveiroSlot.sourceImg
      : cropTargetBulkItem
        ? cropTargetBulkItem.sourceImg
        : cropTargetMode === 'cliente_b'
          ? clienteBImg
          : photoImg;
  const cropModalFileName = cropTargetMontagemItem
    ? cropTargetMontagemItem.fileName
    : cropTargetChaveiroSlot
      ? cropTargetChaveiroSlot.fileName
      : cropTargetBulkItem
        ? cropTargetBulkItem.fileName
        : cropTargetMode === 'cliente_b'
          ? clienteBName
          : photoName;
  const cropModalInitialZoom = cropTargetMontagemItem
    ? cropTargetMontagemItem.cropZoom
    : cropTargetChaveiroSlot
      ? cropTargetChaveiroSlot.cropZoom
      : cropTargetBulkItem
        ? cropTargetBulkItem.cropZoom
        : cropTargetMode === 'custom'
          ? customCropState?.zoom
          : undefined;
  const cropModalInitialOffset = cropTargetMontagemItem
    ? cropTargetMontagemItem.cropOffset
    : cropTargetChaveiroSlot
      ? cropTargetChaveiroSlot.cropOffset
      : cropTargetBulkItem
        ? cropTargetBulkItem.cropOffset
        : cropTargetMode === 'custom'
          ? customCropState?.offset
          : undefined;

  const handleOpenSingleCrop = useCallback(() => {
    if (mode === 'bola_natal' || mode === 'polaroid') {
      const list = mode === 'bola_natal' ? bolaBulkItemsRef.current : bulkItemsRef.current;
      const target = list[0];
      if (!target) return;
      setCropTargetMode(mode);
      setCropTargetBulkId(target.id);
      setIsCropModalOpen(true);
      return;
    }
    if (!photoImg) return;
    if (mode === '3x4_cliente') {
      setCropTargetMode('cliente_a');
    } else if (mode === 'custom') {
      setCropTargetMode('custom');
    }
    setCropTargetBulkId(null);
    setIsCropModalOpen(true);
  }, [mode, photoImg]);

  const handleOpenClienteCrop = useCallback(
    (slot: 'A' | 'B') => {
      if (slot === 'A' && !photoImg) return;
      if (slot === 'B' && !clienteBImg) return;
      setCropTargetMode(slot === 'A' ? 'cliente_a' : 'cliente_b');
      setCropTargetBulkId(null);
      setIsCropModalOpen(true);
    },
    [photoImg, clienteBImg]
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0B0D10] text-zinc-100">
      <Header
        mode={mode}
        onSelectMode={handleSelectMode}
        orientation={config.orientation}
        customSheetId={mode === 'montagem' ? config.montagemSheetId : config.customSheetId}
        isPolaroidBulk={isActiveBulk}
        bulkCount={activeBulkCount}
        bulkExportProgress={bulkExportProgress}
        onExportJpeg={() => void handleExportJpeg()}
        onDownloadOfflineHtml={handleDownloadOfflineHtml}
      />

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        <SidebarControls
          mode={mode}
          config={config}
          onChangeConfig={handleChangeConfig}
          photoName={photoName}
          photoPreviewUrl={photoPreviewUrl}
          polaroidCroppedPreviewUrl={activeCroppedPreviewUrl}
          photoDimensions={photoDimensions}
          polaroidBulkItems={activeBulkItems}
          selectedBulkId={activeSelectedBulkId}
          onSelectPhotoFile={handleSelectPhotoFile}
          onSelectPhotoFiles={handleSelectPhotoFiles}
          onLoadSamplePhoto={handleLoadSamplePhoto}
          onClearPhoto={handleClearPhoto}
          onOpenPolaroidCrop={handleOpenSingleCrop}
          onSelectBulkItem={
            mode === 'bola_natal' ? setSelectedBolaBulkId : setSelectedBulkId
          }
          onRemoveBulkItem={handleRemoveBulkItem}
          onClearBulkItems={handleClearBulkItems}
          onUpdateSelectedBulkItem={handleUpdateSelectedBulkItem}
          onApplyStyleToAllBulk={handleApplyStyleToAllBulk}
          onOpenBulkItemCrop={handleOpenBulkItemCrop}
          clienteBName={clienteBName}
          clienteBPreviewUrl={clienteBPreviewUrl}
          clienteBCroppedPreviewUrl={clienteBCroppedPreviewUrl}
          clienteBDimensions={clienteBDimensions}
          onOpenClienteCrop={handleOpenClienteCrop}
          onOpenCustomCrop={handleOpenSingleCrop}
          onSelectClienteBFile={handleSelectClienteBFile}
          onClearClienteB={handleClearClienteB}
          chaveiroBulkItems={chaveiroBulkItems}
          selectedChaveiroBulkId={selectedChaveiroBulkId}
          onSelectChaveiroBulkItem={setSelectedChaveiroBulkId}
          onRemoveChaveiroBulkItem={handleRemoveChaveiroBulkItem}
          onClearChaveiroBulkItems={handleClearChaveiroBulkItems}
          onAddChaveiroSheet={handleAddChaveiroSheet}
          onClearChaveiroSlot={handleClearChaveiroSlot}
          onOpenChaveiroBulkCrop={handleOpenChaveiroBulkCrop}
          onReplaceChaveiroSlotFile={handleReplaceChaveiroSlotFile}
          onToggleChaveiroBulkSwap={handleToggleChaveiroBulkSwap}
          montagemItems={montagemItems}
          onSelectMontagemFiles={handleSelectMontagemFiles}
          onRemoveMontagemItem={handleRemoveMontagemItem}
          onClearMontagemItems={handleClearMontagemItems}
          onReorderMontagemItems={handleReorderMontagemItems}
          onOpenMontagemCrop={handleOpenMontagemCrop}
          montagemBgName={montagemBgName}
          montagemBgPreviewUrl={montagemBgPreviewUrl}
          onSelectMontagemBgFile={handleSelectMontagemBgFile}
          onClearMontagemBg={handleClearMontagemBg}
          calendarName={calendarName}
          isCustomCalendar={isCustomCalendar}
          onSelectCalendarFile={handleSelectCalendarFile}
          onClearCalendar={handleClearCalendar}
          onSavePreset={handleSavePreset}
          onRestoreSvgDefaults={handleRestoreSvgDefaults}
        />

        <PreviewCanvas
          mode={mode}
          config={config}
          onChangeConfig={handleChangeConfig}
          photoImg={photoImg}
          polaroidCroppedImg={activeCroppedCanvas}
          clientePhotoBImg={clienteBImg}
          clientePhotoBCroppedImg={clienteBCroppedCanvas}
          calendarImg={calendarImg}
          polaroidBulkItems={activeBulkItems}
          selectedBulkId={activeSelectedBulkId}
          onSelectBulkItem={
            mode === 'bola_natal' ? setSelectedBolaBulkId : setSelectedBulkId
          }
          onRemoveBulkItem={handleRemoveBulkItem}
          onOpenBulkItemCrop={handleOpenBulkItemCrop}
          chaveiroBulkItems={chaveiroBulkItems}
          selectedChaveiroBulkId={selectedChaveiroBulkId}
          onSelectChaveiroBulkItem={setSelectedChaveiroBulkId}
          onRemoveChaveiroBulkItem={handleRemoveChaveiroBulkItem}
          onOpenChaveiroBulkCrop={handleOpenChaveiroBulkCrop}
          onAddChaveiroSheet={handleAddChaveiroSheet}
          onOpenClienteCrop={handleOpenClienteCrop}
          customCropTransform={activeCustomCropTransform}
          onOpenCustomCrop={handleOpenSingleCrop}
          montagemItems={montagemItems}
          montagemBgImg={montagemBgImg}
          onSelectMontagemFiles={handleSelectMontagemFiles}
          onOpenMontagemCrop={handleOpenMontagemCrop}
          bulkExportProgress={bulkExportProgress}
          onSelectPhotoFile={handleSelectPhotoFile}
          onSelectPhotoFiles={handleSelectPhotoFiles}
          onOpenPolaroidCrop={handleOpenSingleCrop}
          onExportJpeg={() => void handleExportJpeg()}
          lastExport={lastExport}
        />
      </div>

      <PolaroidCropModal
        isOpen={isCropModalOpen}
        aspectRatio={
          isClienteCrop
            ? { w: 3, h: 4 }
            : cropTargetMode === 'custom'
              ? { w: config.customPhotoWCm, h: config.customPhotoHCm }
              : cropTargetMode === 'montagem' && cropMontagemPlacement
                ? { w: cropMontagemPlacement.w, h: cropMontagemPlacement.h }
                : { w: 1, h: 1 }
        }
        aspectLabel={
          cropTargetMode === 'custom'
            ? `${String(Number(config.customPhotoWCm.toFixed(2))).replace('.', ',')}×${String(Number(config.customPhotoHCm.toFixed(2))).replace('.', ',')} cm`
            : cropTargetMode === 'montagem' && cropMontagemPlacement
              ? `${(cropMontagemPlacement.w / 300).toFixed(1).replace('.', ',')}×${(cropMontagemPlacement.h / 300).toFixed(1).replace('.', ',')} cm${cropMontagemPlacement.span === 2 ? ' (2×)' : ''}`
              : undefined
        }
        title={
          cropTargetMode === 'cliente_a'
            ? config.clienteChaveiroMode
              ? 'Recorte 3:4 — Foto A (Chaveiro)'
              : 'Recorte 3:4 (Enviado pelo cliente)'
            : cropTargetMode === 'cliente_b'
              ? 'Recorte 3:4 — Foto B (Chaveiro)'
              : cropTargetMode === 'custom'
                ? 'Recorte Proporcional (Cartela Personalizada)'
                : cropTargetMode === 'montagem'
                  ? `Recorte da Foto #${cropMontagemPlacement ? cropMontagemPlacement.index + 1 : 1} (Montagem)`
                  : cropTargetMode === 'bola_natal'
                    ? 'Recorte Quadrado 1:1 (Bola de Natal)'
                    : 'Recorte Quadrado 1:1 (Polaroid)'
        }
        sourceImg={cropModalSourceImg}
        fileName={cropModalFileName}
        initialZoom={cropModalInitialZoom}
        initialOffset={cropModalInitialOffset}
        span2Enabled={cropTargetMontagemItem?.span2}
        onToggleSpan2={cropTargetMode === 'montagem' ? handleToggleMontagemSpan2 : undefined}
        onCancel={() => {
          setIsCropModalOpen(false);
          setCropTargetBulkId(null);
          setCropTargetMontagemId(null);
        }}
        onConfirm={handleConfirmPolaroidCrop}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-14 right-5 z-50 px-3.5 py-2.5 rounded-lg bg-[#181C24] border border-[#2F3645] text-xs font-medium text-zinc-100 shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
