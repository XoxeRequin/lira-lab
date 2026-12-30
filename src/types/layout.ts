export const PPCM = 300; // Strictly 300 pixels per centimeter
export const PPMM = 30;  // Strictly 30 pixels per millimeter

export const SHEET_PORTRAIT_W = 3000;
export const SHEET_PORTRAIT_H = 4500;

export const SHEET_POLAROID_W = 2700; // 9.00 cm @ 300 ppcm
export const SHEET_POLAROID_H = 3600; // 12.00 cm @ 300 ppcm

export const PHOTO_3X4_W = 900;  // 3.00 cm @ 300 ppcm
export const PHOTO_3X4_H = 1200; // 4.00 cm @ 300 ppcm

export const PHOTO_5X5_W = 1500; // 5.00 cm @ 300 ppcm
export const PHOTO_5X5_H = 1500; // 5.00 cm @ 300 ppcm

export const PHOTO_5X7_W = 1500; // 5.00 cm @ 300 ppcm
export const PHOTO_5X7_H = 2100; // 7.00 cm @ 300 ppcm

export const PHOTO_POLAROID_DEFAULT_CM = 7.55; // 2265 × 2265 px (margins 0.725 cm = 218 px)
export const PHOTO_POLAROID_W = Math.round(PHOTO_POLAROID_DEFAULT_CM * PPCM); // 2265 px
export const PHOTO_POLAROID_H = Math.round(PHOTO_POLAROID_DEFAULT_CM * PPCM); // 2265 px

export const BOLA_NATAL_PRESET_CMS = [6, 6.5, 7] as const;
export const BOLA_NATAL_DEFAULT_SIZE_CM = 6.5; // 1950 px @ 300 ppcm
export const BOLA_NATAL_DEFAULT_GAP_CM = 0.15; // 45 px @ 300 ppcm
export const BOLA_NATAL_MIN_SIZE_CM = 4.0;
export const BOLA_NATAL_MAX_SIZE_CM = 7.4;
export const BOLA_NATAL_DEFAULT_SCALE_PERCENT = 97;
export const BOLA_NATAL_MIN_SCALE_PERCENT = 85;
export const BOLA_NATAL_MAX_SCALE_PERCENT = 110;
export const BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX = 3;
export const BOLA_NATAL_MIN_GUIDE_WIDTH_PX = 1;
export const BOLA_NATAL_MAX_GUIDE_WIDTH_PX = 24;

export const PRINT_SCALE_DEFAULT_PERCENT = 97;
export const PRINT_SCALE_3X4_CAL_DEFAULT_PERCENT = 98;
export const PRINT_SCALE_MIN_PERCENT = 85;
export const PRINT_SCALE_MAX_PERCENT = 110;

export type CustomSheetSizeId = '9x12' | '10x15' | '13x18' | '15x21' | '20x25' | '20x30';

export interface CustomSheetSizeOption {
  id: CustomSheetSizeId;
  wCm: number;
  hCm: number;
  portraitW: number;
  portraitH: number;
  label: string;
}

export const CUSTOM_SHEET_SIZES: CustomSheetSizeOption[] = [
  { id: '9x12', wCm: 9, hCm: 12, portraitW: 2700, portraitH: 3600, label: '9×12 cm' },
  { id: '10x15', wCm: 10, hCm: 15, portraitW: 3000, portraitH: 4500, label: '10×15 cm' },
  { id: '13x18', wCm: 13, hCm: 18, portraitW: 3900, portraitH: 5400, label: '13×18 cm' },
  { id: '15x21', wCm: 15, hCm: 21, portraitW: 4500, portraitH: 6300, label: '15×21 cm' },
  { id: '20x25', wCm: 20, hCm: 25, portraitW: 6000, portraitH: 7500, label: '20×25 cm' },
  { id: '20x30', wCm: 20, hCm: 30, portraitW: 6000, portraitH: 9000, label: '20×30 cm' },
];

export const CUSTOM_DEFAULT_SHEET_ID: CustomSheetSizeId = '10x15';
export const CUSTOM_DEFAULT_PHOTO_W_CM = 3;
export const CUSTOM_DEFAULT_PHOTO_H_CM = 4;
export const CUSTOM_DEFAULT_COLS = 3;
export const CUSTOM_DEFAULT_ROWS = 3;
export const CUSTOM_DEFAULT_GAP_CM = 0.2;
export const CUSTOM_DEFAULT_SCALE_PERCENT = 97;
export const CUSTOM_MIN_SCALE_PERCENT = 85;
export const CUSTOM_MAX_SCALE_PERCENT = 110;

export const MONTAGEM_DEFAULT_SHEET_ID: CustomSheetSizeId = '10x15';
export const MONTAGEM_DEFAULT_GAP_CM = 0.3;
export const MONTAGEM_MAX_GAP_CM = 3.0;
export const MONTAGEM_DEFAULT_SCALE_PERCENT = 100;
export const MONTAGEM_MIN_SCALE_PERCENT = 85;
export const MONTAGEM_MAX_SCALE_PERCENT = 110;
export const MONTAGEM_DEFAULT_BG_COLOR = '#FFFFFF';
export const MONTAGEM_DEFAULT_BG_BLUR_PX = 18;
export const MONTAGEM_MAX_BG_BLUR_PX = 60;
export const MONTAGEM_DEFAULT_BG_OPACITY = 100;

export const MONTAGEM_PASTEL_SWATCHES: { hex: string; label: string }[] = [
  { hex: '#FFFFFF', label: 'Branco puro' },
  { hex: '#FAF6F0', label: 'Off-white / Creme' },
  { hex: '#FDE2E4', label: 'Rosa pastel' },
  { hex: '#DBEAFE', label: 'Azul bebê' },
  { hex: '#DCFCE7', label: 'Verde menta' },
  { hex: '#EDE9FE', label: 'Lavanda' },
  { hex: '#FFEDD5', label: 'Pêssego' },
  { hex: '#E5E7EB', label: 'Cinza claro' },
];

export const SVG_VIEWBOX_W = 283.46;
export const SVG_VIEWBOX_H = 425.2;

export const POLAROID_SVG_VIEWBOX_W = 255.12; // 9.00 cm in pt
export const POLAROID_SVG_VIEWBOX_H = 340.16; // 12.00 cm in pt

export const DEFAULT_CALENDAR_ASSET_URL = `${import.meta.env.BASE_URL}assets/aistudio/2027_f53459db.png`;

export type EditorMode = '3x4_cal' | '5x5' | '5x7' | 'polaroid' | 'bola_natal' | '3x4_cliente' | 'custom' | 'montagem';

export type PolaroidFontFamily = string;

export interface PolaroidFontOption {
  id: string;
  label: string;
  hint: string;
}

export const POLAROID_FONTS: PolaroidFontOption[] = [
  { id: 'Caveat', label: 'Caveat', hint: 'Manuscrita clássica' },
  { id: 'Patrick Hand', label: 'Patrick Hand', hint: 'Caneta marcador' },
  { id: 'Indie Flower', label: 'Indie Flower', hint: 'Leve e descontraída' },
  { id: 'Shadows Into Light', label: 'Shadows Into Light', hint: 'Traço fino elegante' },
];

export const POLAROID_EXTRA_FONTS: PolaroidFontOption[] = [
  { id: 'Dancing Script', label: 'Dancing Script', hint: 'Cursiva elegante' },
  { id: 'Pacifico', label: 'Pacifico', hint: 'Pincel retrô' },
  { id: 'Kalam', label: 'Kalam', hint: 'Caneta esferográfica' },
  { id: 'Gloria Hallelujah', label: 'Gloria Hallelujah', hint: 'Manuscrita divertida' },
  { id: 'Homemade Apple', label: 'Homemade Apple', hint: 'Letra corrida natural' },
  { id: 'Architects Daughter', label: 'Architects Daughter', hint: 'Traço técnico à mão' },
  { id: 'Satisfy', label: 'Satisfy', hint: 'Caligrafia fluida' },
  { id: 'Gochi Hand', label: 'Gochi Hand', hint: 'Marcador suave' },
  { id: 'Reenie Beanie', label: 'Reenie Beanie', hint: 'Caneta fina solta' },
  { id: 'Covered By Your Grace', label: 'Covered By Your Grace', hint: 'Caderno espontâneo' },
  { id: 'Permanent Marker', label: 'Permanent Marker', hint: 'Marcador grosso' },
  { id: 'Bad Script', label: 'Bad Script', hint: 'Manuscrita delicada' },
];

export const POLAROID_ALL_PRELOADED_FONTS: PolaroidFontOption[] = [
  ...POLAROID_FONTS,
  ...POLAROID_EXTRA_FONTS,
];

export const EDITOR_MODES: {
  id: EditorMode;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: '3x4_cal',
    label: '3×4 + Calendário',
    shortLabel: '3×4 + Calendário',
    description: '6 fotos 3×4 cm + calendário 2027 e mini-foto',
  },
  {
    id: '5x5',
    label: '5×5 (Folha 10×15)',
    shortLabel: '5×5 (10×15)',
    description: '4 fotos 5×5 cm (2×2) · sem calendário',
  },
  {
    id: '5x7',
    label: '5×7 (Folha 10×15)',
    shortLabel: '5×7 (10×15)',
    description: '4 fotos 5×7 cm (2×2) · sem calendário',
  },
  {
    id: 'polaroid',
    label: 'Polaroid (Folha 9×12)',
    shortLabel: 'Polaroid',
    description: 'Folha 9×12 cm · foto 1:1 centralizada e legenda',
  },
  {
    id: 'bola_natal',
    label: 'Bola de Natal (10×15)',
    shortLabel: 'Bola de Natal',
    description: '2 fotos 1:1 duplicadas (6 / 6,5 / 7 cm) · guia circular',
  },
  {
    id: '3x4_cliente',
    label: '3×4 (enviado pelo cliente)',
    shortLabel: '3×4 Cliente',
    description: '9 fotos 3×4 cm (3×3) · recorte 3:4 e modo Chaveiro (5+4)',
  },
  {
    id: 'custom',
    label: 'Cartela Personalizada',
    shortLabel: 'Personalizada',
    description: 'Folha livre (9×12 até 20×30), tamanho, repetições e calibração',
  },
  {
    id: 'montagem',
    label: 'Montagem Personalizada',
    shortLabel: 'Montagem',
    description: 'Colagem dinâmica com várias fotos, span 2×, drag & drop e fundo desfocado',
  },
];

export const STORAGE_KEYS = {
  CALENDAR_DATA_URL: 'lira_lab_calendar_2027_v1',
  CALENDAR_NAME: 'lira_lab_calendar_name_v1',
  LEGACY_PRESET_3X4: 'lira_lab_preset_config_v1',
  BOLA_NATAL_SCALE_PERCENT: 'lira_lab_bola_natal_scale_percent_v1',
  BOLA_NATAL_GUIDE_WIDTH_PX: 'lira_lab_bola_natal_guide_width_px_v1',
  printScaleForMode: (mode: EditorMode) => `lira_lab_scale_percent_${mode}_v1`,
  cornerCropMarksForMode: (mode: EditorMode) => `lira_lab_corner_crop_marks_${mode}_v1`,
  presetForMode: (mode: EditorMode) => `lira_lab_preset_${mode}_v1`,
} as const;

export type Orientation = 'portrait' | 'landscape';
export type CutLinesMode = 'off' | 'preview' | 'both';
export type ZoomMode = 'fit' | '50' | '100';

export interface LayoutConfig {
  orientation: Orientation;
  sheetBgColor: string;
  guideOpacity: number; // 0 to 100 (preview only)

  // Photo grid adjustments
  gridOffsetXMm: number; // delta from SVG base X (in mm)
  gridOffsetYMm: number; // delta from SVG base Y (in mm)
  gridGapHMm: number;    // gap between columns in mm
  gridGapVMm: number;    // gap between rows in mm
  cutLinesMode: CutLinesMode;
  cornerCropMarksMode: CutLinesMode; // outer guillotine crop marks used in '3x4_cal' and '3x4_cliente'
  printScalePercent: number; // calibration scale (%) used in '3x4_cal', '5x5', '5x7', '3x4_cliente'

  // Pocket calendar (2027) — used only in '3x4_cal'
  calXCm: number;
  calYCm: number;
  calWCm: number;
  calHCm: number;
  calKeepAspect: boolean;
  calNaturalAspect: number; // w / h

  // Mini 3x4 photo over calendar — used only in '3x4_cal'
  showMiniPhoto: boolean;
  miniXCm: number;
  miniYCm: number;
  miniWCm: number; // height is always miniWCm * (4/3)
  miniBorderMm: number;

  // Polaroid 9x12 settings — used only in 'polaroid'
  polaroidPhotoSizeCm: number;
  polaroidCaption: string;
  polaroidFont: PolaroidFontFamily;
  polaroidFontSizeMm: number;
  polaroidTextColor: string;
  polaroidCaptionOffsetYMm: number;

  // Bola de Natal 10x15 settings — used only in 'bola_natal'
  bolaSizeCm: number;
  bolaGapCm: number;
  bolaScalePercent: number;
  bolaGuideWidthPx: number;

  // 3x4 (enviado pelo cliente) settings — used only in '3x4_cliente'
  clienteChaveiroMode: boolean;
  clienteSwapCounts: boolean; // false = A(5) + B(4), true = A(4) + B(5)

  // Cartela Personalizada settings — used only in 'custom'
  customSheetId: CustomSheetSizeId;
  customPhotoWCm: number;
  customPhotoHCm: number;
  customKeepAspect: boolean;
  customAspectRatio: number; // w / h locked when customKeepAspect is true
  customCols: number;
  customRows: number;
  customGapXCm: number;
  customGapYCm: number;
  customScalePercent: number;

  // Montagem Personalizada settings — used only in 'montagem'
  montagemSheetId: CustomSheetSizeId;
  montagemGapXCm: number;
  montagemGapYCm: number;
  montagemScalePercent: number;
  montagemBgColor: string;
  montagemBgBlurPx: number;
  montagemBgOpacity: number; // 0 to 100
}

export interface ChaveiroPhotoSlot {
  fileName: string;
  sourceImg: CanvasImageSource;
  sourceDimensions: { w: number; h: number };
  objectUrl: string;
  cropZoom: number;
  cropOffset: { x: number; y: number };
}

export interface ChaveiroBulkItem {
  id: string;
  photoA: ChaveiroPhotoSlot | null;
  photoB: ChaveiroPhotoSlot | null;
  swapCounts: boolean; // false = A(5) + B(4), true = A(4) + B(5)
}

export interface PolaroidBulkItem {
  id: string;
  fileName: string;
  sourceImg: CanvasImageSource;
  sourceDimensions: { w: number; h: number };
  objectUrl: string;
  croppedPreviewUrl?: string | null;
  cropZoom: number;
  cropOffset: { x: number; y: number };
  caption: string;
  font: PolaroidFontFamily;
  fontSizeMm: number;
  textColor: string;
  captionOffsetYMm: number;
}

export interface MontagemPhotoItem {
  id: string;
  fileName: string;
  sourceImg: CanvasImageSource;
  sourceDimensions: { w: number; h: number };
  objectUrl: string;
  croppedPreviewUrl?: string | null;
  cropZoom: number;
  cropOffset: { x: number; y: number };
  span2: boolean;
}

export interface PolaroidBulkExportProgress {
  current: number;
  total: number;
  phase: 'fonts' | 'rendering' | 'zipping';
}

export const SVG_DEFAULT_CONFIG: LayoutConfig = {
  orientation: 'portrait',
  sheetBgColor: '#FFFFFF',
  guideOpacity: 0,

  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 10 / PPMM, // 0.3333... mm -> 10 px
  gridGapVMm: 8 / PPMM,  // 0.2666... mm -> 8 px
  cutLinesMode: 'preview',
  cornerCropMarksMode: 'both',
  printScalePercent: PRINT_SCALE_3X4_CAL_DEFAULT_PERCENT,

  calXCm: 87 / PPCM,     // 0.29 cm -> 87 px
  calYCm: 2509 / PPCM,   // 8.3633 cm -> 2509 px
  calWCm: 2842 / PPCM,   // 9.4733 cm -> 2842 px
  calHCm: 1895 / PPCM,   // 6.3167 cm -> 1895 px
  calKeepAspect: true,
  calNaturalAspect: 2842 / 1895,

  showMiniPhoto: true,
  miniXCm: 2171 / PPCM,  // 7.2367 cm -> 2171 px
  miniYCm: 2833 / PPCM,  // 9.4433 cm -> 2833 px
  miniWCm: 676 / PPCM,   // 2.2533 cm -> 676 px (h = 901 px)
  miniBorderMm: 0,

  polaroidPhotoSizeCm: PHOTO_POLAROID_DEFAULT_CM,
  polaroidCaption: '',
  polaroidFont: 'Caveat',
  polaroidFontSizeMm: 5.5,
  polaroidTextColor: '#18181B',
  polaroidCaptionOffsetYMm: 0,

  bolaSizeCm: BOLA_NATAL_DEFAULT_SIZE_CM,
  bolaGapCm: BOLA_NATAL_DEFAULT_GAP_CM,
  bolaScalePercent: BOLA_NATAL_DEFAULT_SCALE_PERCENT,
  bolaGuideWidthPx: BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX,

  clienteChaveiroMode: false,
  clienteSwapCounts: false,

  customSheetId: CUSTOM_DEFAULT_SHEET_ID,
  customPhotoWCm: CUSTOM_DEFAULT_PHOTO_W_CM,
  customPhotoHCm: CUSTOM_DEFAULT_PHOTO_H_CM,
  customKeepAspect: false,
  customAspectRatio: CUSTOM_DEFAULT_PHOTO_W_CM / CUSTOM_DEFAULT_PHOTO_H_CM,
  customCols: CUSTOM_DEFAULT_COLS,
  customRows: CUSTOM_DEFAULT_ROWS,
  customGapXCm: CUSTOM_DEFAULT_GAP_CM,
  customGapYCm: CUSTOM_DEFAULT_GAP_CM,
  customScalePercent: CUSTOM_DEFAULT_SCALE_PERCENT,

  montagemSheetId: MONTAGEM_DEFAULT_SHEET_ID,
  montagemGapXCm: MONTAGEM_DEFAULT_GAP_CM,
  montagemGapYCm: MONTAGEM_DEFAULT_GAP_CM,
  montagemScalePercent: MONTAGEM_DEFAULT_SCALE_PERCENT,
  montagemBgColor: MONTAGEM_DEFAULT_BG_COLOR,
  montagemBgBlurPx: MONTAGEM_DEFAULT_BG_BLUR_PX,
  montagemBgOpacity: MONTAGEM_DEFAULT_BG_OPACITY,
};

export const SVG_DEFAULT_5X5_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 0,
  gridGapVMm: 0,
  showMiniPhoto: false,
  cornerCropMarksMode: 'off',
  printScalePercent: PRINT_SCALE_DEFAULT_PERCENT,
};

export const SVG_DEFAULT_5X7_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 0,
  gridGapVMm: 0,
  showMiniPhoto: false,
  cornerCropMarksMode: 'off',
  printScalePercent: PRINT_SCALE_DEFAULT_PERCENT,
};

export const SVG_DEFAULT_POLAROID_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 0,
  gridGapVMm: 0,
  showMiniPhoto: false,
  cutLinesMode: 'preview',
  cornerCropMarksMode: 'off',
  polaroidPhotoSizeCm: PHOTO_POLAROID_DEFAULT_CM, // 7.55 cm = 2265 px
  polaroidCaption: '',
  polaroidFont: 'Caveat',
  polaroidFontSizeMm: 5.5,
  polaroidTextColor: '#18181B',
  polaroidCaptionOffsetYMm: 0,
};

export const SVG_DEFAULT_BOLA_NATAL_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  orientation: 'portrait',
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 0,
  gridGapVMm: 0,
  showMiniPhoto: false,
  cutLinesMode: 'both',
  cornerCropMarksMode: 'off',
  bolaSizeCm: BOLA_NATAL_DEFAULT_SIZE_CM,
  bolaGapCm: BOLA_NATAL_DEFAULT_GAP_CM,
  bolaScalePercent: BOLA_NATAL_DEFAULT_SCALE_PERCENT,
  bolaGuideWidthPx: BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX,
};

export const SVG_DEFAULT_3X4_CLIENTE_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  orientation: 'portrait',
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 10 / PPMM, // 0.33 mm -> 10 px
  gridGapVMm: 8 / PPMM,  // 0.27 mm -> 8 px
  showMiniPhoto: false,
  cutLinesMode: 'preview',
  cornerCropMarksMode: 'both',
  printScalePercent: PRINT_SCALE_DEFAULT_PERCENT,
  clienteChaveiroMode: false,
  clienteSwapCounts: false,
};

export const SVG_DEFAULT_CUSTOM_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  orientation: 'portrait',
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 0,
  gridGapVMm: 0,
  showMiniPhoto: false,
  cutLinesMode: 'preview',
  cornerCropMarksMode: 'off',
  customSheetId: CUSTOM_DEFAULT_SHEET_ID,
  customPhotoWCm: CUSTOM_DEFAULT_PHOTO_W_CM,
  customPhotoHCm: CUSTOM_DEFAULT_PHOTO_H_CM,
  customKeepAspect: false,
  customAspectRatio: CUSTOM_DEFAULT_PHOTO_W_CM / CUSTOM_DEFAULT_PHOTO_H_CM,
  customCols: CUSTOM_DEFAULT_COLS,
  customRows: CUSTOM_DEFAULT_ROWS,
  customGapXCm: CUSTOM_DEFAULT_GAP_CM,
  customGapYCm: CUSTOM_DEFAULT_GAP_CM,
  customScalePercent: CUSTOM_DEFAULT_SCALE_PERCENT,
};

export const SVG_DEFAULT_MONTAGEM_CONFIG: LayoutConfig = {
  ...SVG_DEFAULT_CONFIG,
  orientation: 'portrait',
  gridOffsetXMm: 0,
  gridOffsetYMm: 0,
  gridGapHMm: 0,
  gridGapVMm: 0,
  showMiniPhoto: false,
  cutLinesMode: 'preview',
  cornerCropMarksMode: 'off',
  montagemSheetId: MONTAGEM_DEFAULT_SHEET_ID,
  montagemGapXCm: MONTAGEM_DEFAULT_GAP_CM,
  montagemGapYCm: MONTAGEM_DEFAULT_GAP_CM,
  montagemScalePercent: MONTAGEM_DEFAULT_SCALE_PERCENT,
  montagemBgColor: MONTAGEM_DEFAULT_BG_COLOR,
  montagemBgBlurPx: MONTAGEM_DEFAULT_BG_BLUR_PX,
  montagemBgOpacity: MONTAGEM_DEFAULT_BG_OPACITY,
};

export function getDefaultConfigForMode(mode: EditorMode): LayoutConfig {
  if (mode === '5x5') return { ...SVG_DEFAULT_5X5_CONFIG };
  if (mode === '5x7') return { ...SVG_DEFAULT_5X7_CONFIG };
  if (mode === 'polaroid') return { ...SVG_DEFAULT_POLAROID_CONFIG };
  if (mode === 'bola_natal') return { ...SVG_DEFAULT_BOLA_NATAL_CONFIG };
  if (mode === '3x4_cliente') return { ...SVG_DEFAULT_3X4_CLIENTE_CONFIG };
  if (mode === 'custom') return { ...SVG_DEFAULT_CUSTOM_CONFIG };
  if (mode === 'montagem') return { ...SVG_DEFAULT_MONTAGEM_CONFIG };
  return { ...SVG_DEFAULT_CONFIG };
}

export interface SheetDimensions {
  portraitW: number;
  portraitH: number;
  w: number;
  h: number;
  cmLabel: string;
  portraitCmLabel: string;
  landscapeCmLabel: string;
  svgViewBoxW: number;
  svgViewBoxH: number;
}

export function getSheetDimensions(
  mode: EditorMode,
  orientation: Orientation,
  customSheetId?: CustomSheetSizeId
): SheetDimensions {
  if (mode === 'custom' || mode === 'montagem') {
    const preset =
      CUSTOM_SHEET_SIZES.find((s) => s.id === customSheetId) ??
      CUSTOM_SHEET_SIZES[1]; // default 10x15
    const isLandscape = orientation === 'landscape';
    return {
      portraitW: preset.portraitW,
      portraitH: preset.portraitH,
      w: isLandscape ? preset.portraitH : preset.portraitW,
      h: isLandscape ? preset.portraitW : preset.portraitH,
      cmLabel: isLandscape
        ? `${preset.hCm} × ${preset.wCm} cm`
        : `${preset.wCm} × ${preset.hCm} cm`,
      portraitCmLabel: `${preset.wCm}×${preset.hCm}`,
      landscapeCmLabel: `${preset.hCm}×${preset.wCm}`,
      svgViewBoxW: preset.portraitW,
      svgViewBoxH: preset.portraitH,
    };
  }
  const isPolaroid = mode === 'polaroid';
  const portraitW = isPolaroid ? SHEET_POLAROID_W : SHEET_PORTRAIT_W;
  const portraitH = isPolaroid ? SHEET_POLAROID_H : SHEET_PORTRAIT_H;
  const isLandscape =
    mode !== 'bola_natal' && mode !== '3x4_cliente' && orientation === 'landscape';
  const portraitCmLabel = isPolaroid ? '9×12' : '10×15';
  const landscapeCmLabel = isPolaroid ? '12×9' : '15×10';
  return {
    portraitW,
    portraitH,
    w: isLandscape ? portraitH : portraitW,
    h: isLandscape ? portraitW : portraitH,
    cmLabel: isLandscape
      ? isPolaroid
        ? '12 × 9 cm'
        : '15 × 10 cm'
      : isPolaroid
        ? '9 × 12 cm'
        : '10 × 15 cm',
    portraitCmLabel,
    landscapeCmLabel,
    svgViewBoxW: isPolaroid ? POLAROID_SVG_VIEWBOX_W : SVG_VIEWBOX_W,
    svgViewBoxH: isPolaroid ? POLAROID_SVG_VIEWBOX_H : SVG_VIEWBOX_H,
  };
}

export interface ModeGridSpec {
  cols: number;
  rows: number;
  baseX: number;
  baseY: number;
  photoW: number;
  photoH: number;
  labelShort: string;
}

export function getModeGridSpec(mode: EditorMode): ModeGridSpec {
  if (mode === '5x5') {
    return {
      cols: 2,
      rows: 2,
      baseX: 0,
      baseY: 91, // 8.57 * (4500 / 425.2) = 90.70 -> 91 px
      photoW: PHOTO_5X5_W,
      photoH: PHOTO_5X5_H,
      labelShort: '5×5',
    };
  }
  if (mode === '5x7') {
    return {
      cols: 2,
      rows: 2,
      baseX: 0,
      baseY: 91, // 8.57 * (4500 / 425.2) = 90.70 -> 91 px
      photoW: PHOTO_5X7_W,
      photoH: PHOTO_5X7_H,
      labelShort: '5×7',
    };
  }
  if (mode === 'polaroid') {
    return {
      cols: 1,
      rows: 1,
      baseX: 218,
      baseY: 668,
      photoW: PHOTO_POLAROID_W,
      photoH: PHOTO_POLAROID_H,
      labelShort: 'Polaroid',
    };
  }
  if (mode === 'bola_natal') {
    const sizePx = Math.round(BOLA_NATAL_DEFAULT_SIZE_CM * PPCM);
    const gapPx = Math.round(BOLA_NATAL_DEFAULT_GAP_CM * PPCM);
    return {
      cols: 1,
      rows: 2,
      baseX: Math.round((SHEET_PORTRAIT_W - sizePx) / 2),
      baseY: Math.round((SHEET_PORTRAIT_H - (2 * sizePx + gapPx)) / 2),
      photoW: sizePx,
      photoH: sizePx,
      labelShort: 'Bola de Natal',
    };
  }
  if (mode === '3x4_cliente') {
    const gapX = 10;
    const gapY = 8;
    const totalW = 3 * PHOTO_3X4_W + 2 * gapX;
    const totalH = 3 * PHOTO_3X4_H + 2 * gapY;
    return {
      cols: 3,
      rows: 3,
      baseX: Math.round((SHEET_PORTRAIT_W - totalW) / 2),
      baseY: Math.round((SHEET_PORTRAIT_H - totalH) / 2),
      photoW: PHOTO_3X4_W,
      photoH: PHOTO_3X4_H,
      labelShort: '3×4 Cliente',
    };
  }
  if (mode === 'custom') {
    const photoW = Math.round(CUSTOM_DEFAULT_PHOTO_W_CM * PPCM);
    const photoH = Math.round(CUSTOM_DEFAULT_PHOTO_H_CM * PPCM);
    const gap = Math.round(CUSTOM_DEFAULT_GAP_CM * PPCM);
    const totalW = CUSTOM_DEFAULT_COLS * photoW + (CUSTOM_DEFAULT_COLS - 1) * gap;
    const totalH = CUSTOM_DEFAULT_ROWS * photoH + (CUSTOM_DEFAULT_ROWS - 1) * gap;
    return {
      cols: CUSTOM_DEFAULT_COLS,
      rows: CUSTOM_DEFAULT_ROWS,
      baseX: Math.round((SHEET_PORTRAIT_W - totalW) / 2),
      baseY: Math.round((SHEET_PORTRAIT_H - totalH) / 2),
      photoW,
      photoH,
      labelShort: 'Personalizada',
    };
  }
  if (mode === 'montagem') {
    return {
      cols: 2,
      rows: 2,
      baseX: 0,
      baseY: 0,
      photoW: Math.round(4.5 * PPCM),
      photoH: Math.round(6.8 * PPCM),
      labelShort: 'Montagem',
    };
  }
  return {
    cols: 3,
    rows: 2,
    baseX: 87,
    baseY: 91,
    photoW: PHOTO_3X4_W,
    photoH: PHOTO_3X4_H,
    labelShort: '3×4',
  };
}
