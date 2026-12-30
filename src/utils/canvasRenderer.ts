import JSZip from 'jszip';
import {
  BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX,
  BOLA_NATAL_DEFAULT_SCALE_PERCENT,
  BOLA_NATAL_MAX_GUIDE_WIDTH_PX,
  BOLA_NATAL_MAX_SCALE_PERCENT,
  BOLA_NATAL_MAX_SIZE_CM,
  BOLA_NATAL_MIN_GUIDE_WIDTH_PX,
  BOLA_NATAL_MIN_SCALE_PERCENT,
  BOLA_NATAL_MIN_SIZE_CM,
  ChaveiroBulkItem,
  CUSTOM_DEFAULT_PHOTO_H_CM,
  CUSTOM_DEFAULT_PHOTO_W_CM,
  CUSTOM_DEFAULT_SCALE_PERCENT,
  CUSTOM_MAX_SCALE_PERCENT,
  CUSTOM_MIN_SCALE_PERCENT,
  CustomSheetSizeId,
  EditorMode,
  getModeGridSpec,
  getSheetDimensions,
  LayoutConfig,
  MONTAGEM_DEFAULT_BG_BLUR_PX,
  MONTAGEM_DEFAULT_BG_COLOR,
  MONTAGEM_DEFAULT_BG_OPACITY,
  MONTAGEM_DEFAULT_GAP_CM,
  MONTAGEM_DEFAULT_SCALE_PERCENT,
  MONTAGEM_MAX_BG_BLUR_PX,
  MONTAGEM_MAX_GAP_CM,
  MONTAGEM_MAX_SCALE_PERCENT,
  MONTAGEM_MIN_SCALE_PERCENT,
  MontagemPhotoItem,
  PHOTO_3X4_H,
  PHOTO_3X4_W,
  PolaroidBulkExportProgress,
  PolaroidBulkItem,
  PPCM,
  PPMM,
  PRINT_SCALE_DEFAULT_PERCENT,
  PRINT_SCALE_MAX_PERCENT,
  PRINT_SCALE_MIN_PERCENT,
  SHEET_POLAROID_H,
  SHEET_POLAROID_W,
  SHEET_PORTRAIT_H,
  SHEET_PORTRAIT_W,
} from '../types/layout';
import { ensureGoogleFontLoaded } from './googleFonts';

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ComputedSheetGeometry {
  photoRects: PixelRect[];
  calendarRect: PixelRect;
  miniPhotoRect: PixelRect;
  miniBorderPx: number;
}

export interface BolaNatalMetrics {
  nominalSizePx: number;
  scalePercent: number;
  sizePx: number;
  sizeCm: number;
  gapPx: number;
  gapCm: number;
  maxGapPx: number;
  maxGapCm: number;
  x: number;
  y1: number;
  y2: number;
  marginPx: number;
  marginCm: number;
}

export function computeBolaNatalMetrics(
  rawSizeCm: number,
  rawGapCm: number,
  rawScalePercent: number = BOLA_NATAL_DEFAULT_SCALE_PERCENT
): BolaNatalMetrics {
  const safeSizeCm = Math.max(
    BOLA_NATAL_MIN_SIZE_CM,
    Math.min(BOLA_NATAL_MAX_SIZE_CM, Number.isFinite(rawSizeCm) ? rawSizeCm : 6.5)
  );
  const scalePercent = Math.max(
    BOLA_NATAL_MIN_SCALE_PERCENT,
    Math.min(
      BOLA_NATAL_MAX_SCALE_PERCENT,
      Number.isFinite(rawScalePercent) ? rawScalePercent : BOLA_NATAL_DEFAULT_SCALE_PERCENT
    )
  );
  const nominalSizePx = safeSizeCm * PPCM;
  const sizePx = Math.max(
    300,
    Math.min(
      Math.floor(SHEET_PORTRAIT_H / 2),
      Math.round(nominalSizePx * (scalePercent / 100))
    )
  );
  const maxGapPx = Math.max(0, SHEET_PORTRAIT_H - 2 * sizePx);
  const rawGapPx = Math.round((Number.isFinite(rawGapCm) ? rawGapCm : 0) * PPCM);
  const gapPx = Math.max(0, Math.min(maxGapPx, rawGapPx));
  const x = (SHEET_PORTRAIT_W - sizePx) / 2;
  const y1 = (SHEET_PORTRAIT_H - (2 * sizePx + gapPx)) / 2;
  const y2 = y1 + sizePx + gapPx;

  return {
    nominalSizePx,
    scalePercent,
    sizePx,
    sizeCm: sizePx / PPCM,
    gapPx,
    gapCm: gapPx / PPCM,
    maxGapPx,
    maxGapCm: maxGapPx / PPCM,
    x,
    y1,
    y2,
    marginPx: y1,
    marginCm: y1 / PPCM,
  };
}

export interface CustomLayoutMetrics {
  sheetW: number;
  sheetH: number;
  nominalPhotoWCm: number;
  nominalPhotoHCm: number;
  scalePercent: number;
  photoWPx: number;
  photoHPx: number;
  cols: number;
  rows: number;
  maxCols: number;
  maxRows: number;
  gapXPx: number;
  gapYPx: number;
  gapXCm: number;
  gapYCm: number;
  maxGapXCm: number;
  maxGapYCm: number;
  totalWPx: number;
  totalHPx: number;
  baseX: number;
  baseY: number;
  marginXCm: number;
  marginYCm: number;
}

export function computeCustomLayoutMetrics(config: LayoutConfig): CustomLayoutMetrics {
  const dims = getSheetDimensions('custom', config.orientation, config.customSheetId);
  const sheetW = dims.w;
  const sheetH = dims.h;

  const scalePercent = Math.max(
    CUSTOM_MIN_SCALE_PERCENT,
    Math.min(
      CUSTOM_MAX_SCALE_PERCENT,
      Number.isFinite(config.customScalePercent)
        ? config.customScalePercent
        : CUSTOM_DEFAULT_SCALE_PERCENT
    )
  );
  const factor = scalePercent / 100;

  const maxNominalWCm = Math.max(0.5, Number((sheetW / (PPCM * factor)).toFixed(2)));
  const maxNominalHCm = Math.max(0.5, Number((sheetH / (PPCM * factor)).toFixed(2)));

  const nominalPhotoWCm = Math.max(
    0.5,
    Math.min(
      maxNominalWCm,
      Number.isFinite(config.customPhotoWCm)
        ? config.customPhotoWCm
        : CUSTOM_DEFAULT_PHOTO_W_CM
    )
  );
  const nominalPhotoHCm = Math.max(
    0.5,
    Math.min(
      maxNominalHCm,
      Number.isFinite(config.customPhotoHCm)
        ? config.customPhotoHCm
        : CUSTOM_DEFAULT_PHOTO_H_CM
    )
  );

  const photoWPx = Math.max(60, Math.min(sheetW, Math.round(nominalPhotoWCm * PPCM * factor)));
  const photoHPx = Math.max(60, Math.min(sheetH, Math.round(nominalPhotoHCm * PPCM * factor)));

  // Max gap allowed when placing at least 2 photos; capped at 5 cm for clean slider UX
  const maxGapXPxForSlider = Math.max(0, Math.min(5 * PPCM, sheetW - 2 * photoWPx));
  const maxGapYPxForSlider = Math.max(0, Math.min(5 * PPCM, sheetH - 2 * photoHPx));

  const rawGapXPx = Math.round(
    (Number.isFinite(config.customGapXCm) ? Math.max(0, config.customGapXCm) : 0) * PPCM
  );
  const rawGapYPx = Math.round(
    (Number.isFinite(config.customGapYCm) ? Math.max(0, config.customGapYCm) : 0) * PPCM
  );

  const gapXPx = Math.min(rawGapXPx, maxGapXPxForSlider);
  const gapYPx = Math.min(rawGapYPx, maxGapYPxForSlider);

  const maxCols = Math.max(1, Math.floor((sheetW + gapXPx) / (photoWPx + gapXPx)));
  const maxRows = Math.max(1, Math.floor((sheetH + gapYPx) / (photoHPx + gapYPx)));

  const cols = Math.max(
    1,
    Math.min(maxCols, Math.round(Number.isFinite(config.customCols) ? config.customCols : 1))
  );
  const rows = Math.max(
    1,
    Math.min(maxRows, Math.round(Number.isFinite(config.customRows) ? config.customRows : 1))
  );

  const effectiveGapX = cols > 1 ? gapXPx : 0;
  const effectiveGapY = rows > 1 ? gapYPx : 0;

  const totalWPx = cols * photoWPx + (cols - 1) * effectiveGapX;
  const totalHPx = rows * photoHPx + (rows - 1) * effectiveGapY;
  const baseX = Math.round((sheetW - totalWPx) / 2);
  const baseY = Math.round((sheetH - totalHPx) / 2);

  return {
    sheetW,
    sheetH,
    nominalPhotoWCm,
    nominalPhotoHCm,
    scalePercent,
    photoWPx,
    photoHPx,
    cols,
    rows,
    maxCols,
    maxRows,
    gapXPx,
    gapYPx,
    gapXCm: gapXPx / PPCM,
    gapYCm: gapYPx / PPCM,
    maxGapXCm: maxGapXPxForSlider / PPCM,
    maxGapYCm: maxGapYPxForSlider / PPCM,
    totalWPx,
    totalHPx,
    baseX,
    baseY,
    marginXCm: baseX / PPCM,
    marginYCm: baseY / PPCM,
  };
}

export function normalizeCustomConfig(config: LayoutConfig): LayoutConfig {
  const m = computeCustomLayoutMetrics(config);
  return {
    ...config,
    customPhotoWCm: m.nominalPhotoWCm,
    customPhotoHCm: m.nominalPhotoHCm,
    customScalePercent: m.scalePercent,
    customGapXCm: Number(m.gapXCm.toFixed(2)),
    customGapYCm: Number(m.gapYCm.toFixed(2)),
    customCols: m.cols,
    customRows: m.rows,
  };
}

export function getClampedPrintScalePercent(raw?: number): number {
  return Math.max(
    PRINT_SCALE_MIN_PERCENT,
    Math.min(
      PRINT_SCALE_MAX_PERCENT,
      Number.isFinite(raw) ? (raw as number) : PRINT_SCALE_DEFAULT_PERCENT
    )
  );
}

export interface MontagemPlacement {
  itemId: string;
  index: number;
  row: number;
  col: number;
  span: 1 | 2;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MontagemLayoutMetrics {
  sheetW: number;
  sheetH: number;
  cols: number;
  rows: number;
  totalSlots: number;
  cellW: number;
  cellH: number;
  cellWCm: number;
  cellHCm: number;
  gapXPx: number;
  gapYPx: number;
  gapXCm: number;
  gapYCm: number;
  maxGapXCm: number;
  maxGapYCm: number;
  scalePercent: number;
  placements: MontagemPlacement[];
}

function simulateMontagemRows(
  cols: number,
  items: Pick<MontagemPhotoItem, 'id' | 'span2'>[]
): { rows: number; slots: Array<{ itemId: string; index: number; row: number; col: number; span: 1 | 2 }> } {
  const slots: Array<{ itemId: string; index: number; row: number; col: number; span: 1 | 2 }> = [];
  let row = 0;
  let col = 0;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const span: 1 | 2 = it.span2 && cols >= 2 ? 2 : 1;
    if (span === 2 && col > cols - 2) {
      row += 1;
      col = 0;
    }
    slots.push({ itemId: it.id, index: i, row, col, span });
    col += span;
    if (col >= cols) {
      col = 0;
      row += 1;
    }
  }
  const rows = slots.length === 0 ? 1 : Math.max(...slots.map((s) => s.row)) + 1;
  return { rows, slots };
}

function pickOptimalMontagemCols(
  totalSlots: number,
  isLandscape: boolean,
  hasSpan2: boolean
): number {
  const minCols = hasSpan2 ? 2 : 1;
  if (totalSlots <= 1) return Math.max(minCols, 1);
  if (totalSlots === 2) return isLandscape ? 2 : Math.max(minCols, 1);
  if (totalSlots <= 4) return 2;
  if (totalSlots <= 6) return isLandscape ? 3 : 2;
  if (totalSlots <= 9) return 3;
  if (totalSlots <= 12) return isLandscape ? 4 : 3;
  const approx = Math.ceil(Math.sqrt(totalSlots));
  return Math.max(minCols, isLandscape ? approx + 1 : approx);
}

export function computeMontagemLayoutMetrics(
  config: LayoutConfig,
  items: Pick<MontagemPhotoItem, 'id' | 'span2'>[]
): MontagemLayoutMetrics {
  const dims = getSheetDimensions('montagem', config.orientation, config.montagemSheetId);
  const sheetW = dims.w;
  const sheetH = dims.h;
  const isLandscape = sheetW > sheetH;

  const scalePercent = Math.max(
    MONTAGEM_MIN_SCALE_PERCENT,
    Math.min(
      MONTAGEM_MAX_SCALE_PERCENT,
      Number.isFinite(config.montagemScalePercent)
        ? config.montagemScalePercent
        : MONTAGEM_DEFAULT_SCALE_PERCENT
    )
  );
  const factor = scalePercent / 100;

  const hasSpan2 = items.some((it) => it.span2);
  const totalSlots =
    items.length === 0
      ? 4
      : items.reduce((sum, it) => sum + (it.span2 ? 2 : 1), 0);

  let cols = 2;
  let rows = 2;
  let simulated: Array<{ itemId: string; index: number; row: number; col: number; span: 1 | 2 }> = [];

  if (items.length === 0) {
    cols = isLandscape ? 2 : 2;
    rows = 2;
    for (let i = 0; i < 4; i++) {
      simulated.push({
        itemId: `__empty_${i}`,
        index: i,
        row: Math.floor(i / 2),
        col: i % 2,
        span: 1,
      });
    }
  } else {
    cols = pickOptimalMontagemCols(totalSlots, isLandscape, hasSpan2);
    const sim = simulateMontagemRows(cols, items);
    rows = sim.rows;
    simulated = sim.slots;
  }

  const maxGapXPx = Math.max(
    0,
    Math.min(Math.round(MONTAGEM_MAX_GAP_CM * PPCM), Math.floor((sheetW - cols * 80) / (cols + 1)))
  );
  const maxGapYPx = Math.max(
    0,
    Math.min(Math.round(MONTAGEM_MAX_GAP_CM * PPCM), Math.floor((sheetH - rows * 80) / (rows + 1)))
  );

  const rawGapXPx = Math.round(
    (Number.isFinite(config.montagemGapXCm)
      ? Math.max(0, config.montagemGapXCm)
      : MONTAGEM_DEFAULT_GAP_CM) * PPCM
  );
  const rawGapYPx = Math.round(
    (Number.isFinite(config.montagemGapYCm)
      ? Math.max(0, config.montagemGapYCm)
      : MONTAGEM_DEFAULT_GAP_CM) * PPCM
  );

  const gapXPx = Math.min(rawGapXPx, maxGapXPx);
  const gapYPx = Math.min(rawGapYPx, maxGapYPx);

  const usableW = Math.max(cols * 60, sheetW - (cols + 1) * gapXPx);
  const usableH = Math.max(rows * 60, sheetH - (rows + 1) * gapYPx);

  // Unscaled uniform cell dimensions (outer margin = spacing)
  const rawCellW = usableW / cols;
  const rawCellH = usableH / rows;

  const cx = sheetW / 2;
  const cy = sheetH / 2;

  const placements: MontagemPlacement[] = simulated.map((slot) => {
    const rawX = gapXPx + slot.col * (rawCellW + gapXPx);
    const rawY = gapYPx + slot.row * (rawCellH + gapYPx);
    const rawW = slot.span === 2 ? rawCellW * 2 + gapXPx : rawCellW;
    const rawH = rawCellH;

    return {
      itemId: slot.itemId,
      index: slot.index,
      row: slot.row,
      col: slot.col,
      span: slot.span,
      x: cx + (rawX - cx) * factor,
      y: cy + (rawY - cy) * factor,
      w: rawW * factor,
      h: rawH * factor,
    };
  });

  const cellW = rawCellW * factor;
  const cellH = rawCellH * factor;

  return {
    sheetW,
    sheetH,
    cols,
    rows,
    totalSlots,
    cellW,
    cellH,
    cellWCm: cellW / PPCM,
    cellHCm: cellH / PPCM,
    gapXPx,
    gapYPx,
    gapXCm: gapXPx / PPCM,
    gapYCm: gapYPx / PPCM,
    maxGapXCm: maxGapXPx / PPCM,
    maxGapYCm: maxGapYPx / PPCM,
    scalePercent,
    placements,
  };
}

function drawBlurredBackgroundCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  targetW: number,
  targetH: number,
  blurPx: number,
  opacityPercent: number
) {
  const { w: srcW, h: srcH } = getSourceDimensions(img);
  if (!srcW || !srcH || targetW <= 0 || targetH <= 0) return;

  const alpha = Math.max(0, Math.min(1, opacityPercent / 100));
  if (alpha <= 0) return;

  const safeBlur = Math.max(
    0,
    Math.min(MONTAGEM_MAX_BG_BLUR_PX, Number.isFinite(blurPx) ? blurPx : MONTAGEM_DEFAULT_BG_BLUR_PX)
  );

  ctx.save();
  ctx.globalAlpha = alpha;

  if (safeBlur <= 0.01) {
    drawImageCover(ctx, img, srcW, srcH, 0, 0, targetW, targetH);
    ctx.restore();
    return;
  }

  // Render on a fixed normalized offscreen resolution so preview & 300 ppcm export
  // produce identical Gaussian blur strength without slow full-res convolution.
  const refLong = 900;
  const refScale = refLong / Math.max(targetW, targetH);
  const offW = Math.max(1, Math.round(targetW * refScale));
  const offH = Math.max(1, Math.round(targetH * refScale));
  const effectiveBlur = safeBlur * (refLong / 1000);
  const pad = Math.ceil(effectiveBlur * 2.5);

  const off = document.createElement('canvas');
  off.width = offW;
  off.height = offH;
  const octx = off.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.filter = `blur(${effectiveBlur.toFixed(1)}px)`;
    drawImageCover(octx, img, srcW, srcH, -pad, -pad, offW + pad * 2, offH + pad * 2);
    octx.filter = 'none';
    ctx.drawImage(off, 0, 0, targetW, targetH);
  } else {
    drawImageCover(ctx, img, srcW, srcH, 0, 0, targetW, targetH);
  }

  ctx.restore();
}

export function computeSheetGeometry(
  config: LayoutConfig,
  mode: EditorMode = '3x4_cal'
): ComputedSheetGeometry {
  if (mode === 'polaroid') {
    const sizePx = Math.max(
      300,
      Math.min(SHEET_POLAROID_W, Math.round(config.polaroidPhotoSizeCm * PPCM))
    );
    const x = Math.round((SHEET_POLAROID_W - sizePx) / 2);
    const y = Math.round((SHEET_POLAROID_H - sizePx) / 2);
    return {
      photoRects: [{ x, y, w: sizePx, h: sizePx }],
      calendarRect: { x: 0, y: 0, w: 0, h: 0 },
      miniPhotoRect: { x: 0, y: 0, w: 0, h: 0 },
      miniBorderPx: 0,
    };
  }

  if (mode === 'bola_natal') {
    const m = computeBolaNatalMetrics(
      config.bolaSizeCm,
      config.bolaGapCm,
      config.bolaScalePercent
    );
    return {
      photoRects: [
        { x: m.x, y: m.y1, w: m.sizePx, h: m.sizePx },
        { x: m.x, y: m.y2, w: m.sizePx, h: m.sizePx },
      ],
      calendarRect: { x: 0, y: 0, w: 0, h: 0 },
      miniPhotoRect: { x: 0, y: 0, w: 0, h: 0 },
      miniBorderPx: 0,
    };
  }

  if (mode === '3x4_cliente') {
    const scalePercent = getClampedPrintScalePercent(config.printScalePercent);
    const factor = scalePercent / 100;
    const photoW = Math.round(PHOTO_3X4_W * factor);
    const photoH = Math.round(PHOTO_3X4_H * factor);
    const gapX = Math.max(0, Math.round(config.gridGapHMm * PPMM));
    const gapY = Math.max(0, Math.round(config.gridGapVMm * PPMM));
    const totalW = 3 * photoW + 2 * gapX;
    const totalH = 3 * photoH + 2 * gapY;
    const baseX = Math.round((SHEET_PORTRAIT_W - totalW) / 2);
    const baseY = Math.round((SHEET_PORTRAIT_H - totalH) / 2);
    const startX = baseX + Math.round(config.gridOffsetXMm * PPMM);
    const startY = baseY + Math.round(config.gridOffsetYMm * PPMM);

    const photoRects: PixelRect[] = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        photoRects.push({
          x: startX + col * (photoW + gapX),
          y: startY + row * (photoH + gapY),
          w: photoW,
          h: photoH,
        });
      }
    }
    return {
      photoRects,
      calendarRect: { x: 0, y: 0, w: 0, h: 0 },
      miniPhotoRect: { x: 0, y: 0, w: 0, h: 0 },
      miniBorderPx: 0,
    };
  }

  if (mode === 'custom') {
    const m = computeCustomLayoutMetrics(config);
    const startX = m.baseX + Math.round(config.gridOffsetXMm * PPMM);
    const startY = m.baseY + Math.round(config.gridOffsetYMm * PPMM);
    const photoRects: PixelRect[] = [];
    for (let row = 0; row < m.rows; row++) {
      for (let col = 0; col < m.cols; col++) {
        photoRects.push({
          x: startX + col * (m.photoWPx + (m.cols > 1 ? m.gapXPx : 0)),
          y: startY + row * (m.photoHPx + (m.rows > 1 ? m.gapYPx : 0)),
          w: m.photoWPx,
          h: m.photoHPx,
        });
      }
    }
    return {
      photoRects,
      calendarRect: { x: 0, y: 0, w: 0, h: 0 },
      miniPhotoRect: { x: 0, y: 0, w: 0, h: 0 },
      miniBorderPx: 0,
    };
  }

  const spec = getModeGridSpec(mode);
  const scalePercent = getClampedPrintScalePercent(config.printScalePercent);
  const factor = scalePercent / 100;
  const photoW = Math.round(spec.photoW * factor);
  const photoH = Math.round(spec.photoH * factor);
  const gapX = Math.round(config.gridGapHMm * PPMM * factor);
  const gapY = Math.round(config.gridGapVMm * PPMM * factor);

  if (mode === '3x4_cal') {
    const cx = SHEET_PORTRAIT_W / 2;
    const cy = SHEET_PORTRAIT_H / 2;
    const nominalStartX = spec.baseX + config.gridOffsetXMm * PPMM;
    const nominalStartY = spec.baseY + config.gridOffsetYMm * PPMM;
    const startX = Math.round(cx + (nominalStartX - cx) * factor);
    const startY = Math.round(cy + (nominalStartY - cy) * factor);

    const photoRects: PixelRect[] = [];
    for (let row = 0; row < spec.rows; row++) {
      for (let col = 0; col < spec.cols; col++) {
        photoRects.push({
          x: startX + col * (photoW + gapX),
          y: startY + row * (photoH + gapY),
          w: photoW,
          h: photoH,
        });
      }
    }

    const calNomX = config.calXCm * PPCM;
    const calNomY = config.calYCm * PPCM;
    const calendarRect: PixelRect = {
      x: Math.round(cx + (calNomX - cx) * factor),
      y: Math.round(cy + (calNomY - cy) * factor),
      w: Math.round(config.calWCm * PPCM * factor),
      h: Math.round(config.calHCm * PPCM * factor),
    };

    const miniNomX = config.miniXCm * PPCM;
    const miniNomY = config.miniYCm * PPCM;
    const miniW = Math.max(30, Math.round(config.miniWCm * PPCM * factor));
    const miniH = Math.round(miniW * (4 / 3));
    const miniPhotoRect: PixelRect = {
      x: Math.round(cx + (miniNomX - cx) * factor),
      y: Math.round(cy + (miniNomY - cy) * factor),
      w: miniW,
      h: miniH,
    };

    return {
      photoRects,
      calendarRect,
      miniPhotoRect,
      miniBorderPx: Math.max(0, Math.round(config.miniBorderMm * PPMM * factor)),
    };
  }

  // 5x5 and 5x7: horizontally centered with calibrated photo sizes and gaps
  const totalW = spec.cols * photoW + (spec.cols - 1) * gapX;
  const baseX = Math.round((SHEET_PORTRAIT_W - totalW) / 2);
  const startX = baseX + Math.round(config.gridOffsetXMm * PPMM);
  const startY = spec.baseY + Math.round(config.gridOffsetYMm * PPMM);

  const photoRects: PixelRect[] = [];
  for (let row = 0; row < spec.rows; row++) {
    for (let col = 0; col < spec.cols; col++) {
      photoRects.push({
        x: startX + col * (photoW + gapX),
        y: startY + row * (photoH + gapY),
        w: photoW,
        h: photoH,
      });
    }
  }

  return {
    photoRects,
    calendarRect: { x: 0, y: 0, w: 0, h: 0 },
    miniPhotoRect: { x: 0, y: 0, w: 0, h: 0 },
    miniBorderPx: 0,
  };
}

/**
 * Draws an image into target rect using centered cover-fit (aspect-fill)
 * so pre-cropped photos fill the exact target box without distortion.
 */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  if (!srcW || !srcH || dw <= 0 || dh <= 0) return;

  const srcRatio = srcW / srcH;
  const dstRatio = dw / dh;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (Math.abs(srcRatio - dstRatio) > 0.002) {
    if (srcRatio > dstRatio) {
      sw = srcH * dstRatio;
      sx = (srcW - sw) / 2;
    } else {
      sh = srcW / dstRatio;
      sy = (srcH - sh) / 2;
    }
  }

  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

/**
 * Draws an image centered inside target rect with white padding (#FFFFFF)
 * when no manual 1:1 crop has been applied yet in Polaroid mode.
 */
function drawImageContainWhite(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  if (!srcW || !srcH || dw <= 0 || dh <= 0) return;
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(dx, dy, dw, dh);
  const scale = Math.min(dw / srcW, dh / srcH);
  const w = srcW * scale;
  const h = srcH * scale;
  ctx.drawImage(img, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
  ctx.restore();
}

/**
 * Returns the exact zoom factor (relative to contain-fit = 1.0) that fills
 * a target aspect box (targetW × targetH) completely with zero white borders (cover).
 */
export function getAspectCoverZoom(
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number
): number {
  if (!srcW || !srcH || !targetW || !targetH) return 1;
  const containScale = Math.min(targetW / srcW, targetH / srcH);
  const coverScale = Math.max(targetW / srcW, targetH / srcH);
  return coverScale / containScale;
}

/**
 * Returns the exact zoom factor (relative to contain-fit = 1.0) that fills
 * the 1:1 square completely with zero white borders (cover).
 */
export function getSquareCoverZoom(srcW: number, srcH: number): number {
  return getAspectCoverZoom(srcW, srcH, 1, 1);
}

/**
 * Clamps normalized crop offsets (relative to boxW / boxH) so any axis with
 * white borders (scaled <= box) is strictly locked at 0 (symmetric borders),
 * and any overflowing axis (scaled > box) stays strictly within [-max, +max]
 * where max = (scaled - box) / 2.
 */
export function clampAspectCropOffset(
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number,
  zoom: number,
  offset: { x: number; y: number }
): { x: number; y: number } {
  if (!srcW || !srcH || !targetW || !targetH || !Number.isFinite(zoom) || zoom <= 0) {
    return { x: 0, y: 0 };
  }
  const containScale = Math.min(targetW / srcW, targetH / srcH);
  const normW = (srcW * containScale * zoom) / targetW;
  const normH = (srcH * containScale * zoom) / targetH;

  const eps = 1e-6;
  let x = 0;
  if (normW > 1 + eps) {
    const maxX = (normW - 1) / 2;
    x = Math.max(-maxX, Math.min(maxX, offset.x));
  }

  let y = 0;
  if (normH > 1 + eps) {
    const maxY = (normH - 1) / 2;
    y = Math.max(-maxY, Math.min(maxY, offset.y));
  }

  return { x, y };
}

/**
 * Clamps normalized square-crop offsets (backward-compatible 1:1 wrapper).
 */
export function clampSquareCropOffset(
  srcW: number,
  srcH: number,
  zoom: number,
  offset: { x: number; y: number }
): { x: number; y: number } {
  return clampAspectCropOffset(srcW, srcH, 1, 1, zoom, offset);
}

/**
 * Draws a photo into a target rect (1:1 or 3:4) using clamped crop zoom & pan offset,
 * filling any exposed edges with white (#FFFFFF) identically to PolaroidCropModal.
 */
export function drawImageWithAspectTransform(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom: number,
  offset: { x: number; y: number }
) {
  if (!srcW || !srcH || dw <= 0 || dh <= 0) return;
  const clamped = clampAspectCropOffset(srcW, srcH, dw, dh, zoom, offset);

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(dx, dy, dw, dh);

  const containScale = Math.min(dw / srcW, dh / srcH);
  const drawW = srcW * containScale * zoom;
  const drawH = srcH * containScale * zoom;
  const imgX = dx + (dw - drawW) / 2 + clamped.x * dw;
  const imgY = dy + (dh - drawH) / 2 + clamped.y * dh;

  ctx.drawImage(img, imgX, imgY, drawW, drawH);
  ctx.restore();
}

function getSourceDimensions(img: CanvasImageSource): { w: number; h: number } {
  if (img instanceof HTMLImageElement) {
    return { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
  }
  if (img instanceof HTMLCanvasElement) {
    return { w: img.width, h: img.height };
  }
  if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
    return { w: img.width, h: img.height };
  }
  return { w: 0, h: 0 };
}

function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const SegmenterCtor = (
      Intl as unknown as {
        Segmenter: new (
          locale: string,
          opts: { granularity: 'grapheme' }
        ) => { segment: (input: string) => Iterable<{ segment: string }> };
      }
    ).Segmenter;
    const seg = new SegmenterCtor('pt-BR', { granularity: 'grapheme' });
    return Array.from(seg.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/(\s+)/);
    let current = '';

    for (const token of words) {
      const candidate = current + token;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else if (current.trim().length > 0) {
        lines.push(current.trimEnd());
        const trimmed = token.trimStart();
        if (ctx.measureText(trimmed).width <= maxWidth) {
          current = trimmed;
        } else {
          // Break single very long word by grapheme clusters (emoji-safe)
          let chunk = '';
          for (const g of splitGraphemes(trimmed)) {
            if (ctx.measureText(chunk + g).width <= maxWidth) {
              chunk += g;
            } else {
              if (chunk) lines.push(chunk);
              chunk = g;
            }
          }
          current = chunk;
        }
      } else {
        let chunk = '';
        for (const g of splitGraphemes(token)) {
          if (ctx.measureText(chunk + g).width <= maxWidth) {
            chunk += g;
          } else {
            if (chunk) lines.push(chunk);
            chunk = g;
          }
        }
        current = chunk;
      }
    }

    if (current.length > 0) {
      lines.push(current.trimEnd());
    }
  }

  return lines;
}

function drawPolaroidCaption(
  ctx: CanvasRenderingContext2D,
  config: LayoutConfig,
  photoRect: PixelRect,
  isExport: boolean
) {
  const caption = config.polaroidCaption;
  const bandTop = photoRect.y + photoRect.h;
  const bandHeight = Math.max(240, SHEET_POLAROID_H - bandTop);
  const centerX = photoRect.x + photoRect.w / 2;
  const offsetYPx = Math.round(config.polaroidCaptionOffsetYMm * PPMM);
  const centerY = bandTop + bandHeight / 2 + offsetYPx;

  if (!caption.trim()) {
    if (!isExport) {
      ctx.save();
      ctx.fillStyle = 'rgba(100, 116, 139, 0.45)';
      ctx.font = '500 54px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Legenda Polaroid (opcional · aceita emojis)', centerX, centerY);
      ctx.restore();
    }
    return;
  }

  const fontPx = Math.round(Math.max(45, config.polaroidFontSizeMm * PPMM));
  const weight = config.polaroidFont === 'Caveat' ? 500 : 400;
  const fontFamily = `"${config.polaroidFont}", "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;

  ctx.save();
  ctx.font = `${weight} ${fontPx}px ${fontFamily}`;
  ctx.fillStyle = config.polaroidTextColor || '#18181B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const maxTextWidth = Math.max(900, Math.min(SHEET_POLAROID_W - 240, photoRect.w + 160));
  const lines = wrapTextLines(ctx, caption, maxTextWidth);
  const lineHeight = fontPx * 1.24;
  const totalHeight = lines.length * lineHeight;
  const firstLineY = centerY - totalHeight / 2 + lineHeight / 2;

  lines.forEach((line, idx) => {
    if (line.length > 0) {
      ctx.fillText(line, centerX, firstLineY + idx * lineHeight);
    }
  });

  ctx.restore();
}

export interface RenderOptions {
  mode: EditorMode;
  config: LayoutConfig;
  photoImg: CanvasImageSource | null;
  polaroidCroppedImg?: CanvasImageSource | null;
  polaroidCropTransform?: { zoom: number; offset: { x: number; y: number } } | null;
  clientePhotoBImg?: CanvasImageSource | null;
  clientePhotoBCroppedImg?: CanvasImageSource | null;
  clientePhotoBTransform?: { zoom: number; offset: { x: number; y: number } } | null;
  clienteSwapCounts?: boolean;
  montagemItems?: MontagemPhotoItem[];
  montagemBgImg?: CanvasImageSource | null;
  calendarImg: CanvasImageSource | null;
  isExport: boolean;
  isDraggingMini?: boolean;
  isHoveringMini?: boolean;
  renderScale?: number;
}

export function buildBulkItemLayoutConfig(
  baseConfig: LayoutConfig,
  item: PolaroidBulkItem
): LayoutConfig {
  return {
    ...baseConfig,
    polaroidCaption: item.caption,
    polaroidFont: item.font,
    polaroidFontSizeMm: item.fontSizeMm,
    polaroidTextColor: item.textColor,
    polaroidCaptionOffsetYMm: item.captionOffsetYMm,
  };
}

function drawCornerCropMarks(
  ctx: CanvasRenderingContext2D,
  photoRects: PixelRect[],
  cols: number,
  rows: number,
  isExport: boolean,
  calendarRect?: PixelRect
): void {
  if (photoRects.length === 0 || cols <= 0 || rows <= 0) return;

  const colBounds: { left: number; right: number }[] = [];
  for (let col = 0; col < cols; col++) {
    const r = photoRects[col];
    if (!r) continue;
    colBounds.push({ left: r.x, right: r.x + r.w });
  }

  const rowBounds: { top: number; bottom: number }[] = [];
  for (let row = 0; row < rows; row++) {
    const r = photoRects[row * cols];
    if (!r) continue;
    rowBounds.push({ top: r.y, bottom: r.y + r.h });
  }

  if (colBounds.length === 0 || rowBounds.length === 0) return;

  const minX = colBounds[0].left;
  const maxX = colBounds[colBounds.length - 1].right;
  const minY = rowBounds[0].top;
  const maxY = rowBounds[rowBounds.length - 1].bottom;

  // At 300 ppcm (30 px/mm): ~1.5 mm offset, ~5 mm mark length
  const offset = Math.round(1.5 * PPMM);
  const len = Math.round(5 * PPMM);

  // In 3x4 + Calendário, avoid stamping vertical bottom marks over the dark-green calendar art
  // by placing them on the white margin below the calendar when the calendar sits right below row 2.
  const calOverlapsBottomTicks =
    Boolean(calendarRect && calendarRect.w > 0 && calendarRect.h > 0) &&
    (calendarRect!.x < maxX + offset + len) &&
    (calendarRect!.x + calendarRect!.w > minX - offset - len) &&
    (calendarRect!.y < maxY + offset + len) &&
    (calendarRect!.y + calendarRect!.h > maxY);

  const bottomTickStartY = calOverlapsBottomTicks
    ? Math.max(maxY, calendarRect!.y + calendarRect!.h) + offset
    : maxY + offset;

  ctx.save();
  ctx.strokeStyle = isExport ? '#262930' : '#1E293B';
  ctx.lineWidth = isExport ? 3 : 4;
  ctx.lineCap = 'square';
  ctx.setLineDash([]);
  ctx.beginPath();

  const drawH = (x1: number, x2: number, y: number) => {
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
  };
  const drawV = (x: number, y1: number, y2: number) => {
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y2);
  };

  // 1. 4 outer corners (L-shaped ticks pointing strictly outward from the photo block)
  // Top-left
  drawH(minX - offset, minX - offset - len, minY);
  drawV(minX, minY - offset, minY - offset - len);
  // Top-right
  drawH(maxX + offset, maxX + offset + len, minY);
  drawV(maxX, minY - offset, minY - offset - len);
  // Bottom-left
  drawH(minX - offset, minX - offset - len, maxY);
  drawV(minX, bottomTickStartY, bottomTickStartY + len);
  // Bottom-right
  drawH(maxX + offset, maxX + offset + len, maxY);
  drawV(maxX, bottomTickStartY, bottomTickStartY + len);

  // 2. Between columns (top & bottom outer edges)
  for (let col = 0; col < colBounds.length - 1; col++) {
    const prevRight = colBounds[col].right;
    const nextLeft = colBounds[col + 1].left;
    if (Math.abs(nextLeft - prevRight) <= 1) {
      const seamX = Math.round((prevRight + nextLeft) / 2);
      drawV(seamX, minY - offset, minY - offset - len);
      drawV(seamX, bottomTickStartY, bottomTickStartY + len);
    } else {
      drawV(prevRight, minY - offset, minY - offset - len);
      drawV(nextLeft, minY - offset, minY - offset - len);
      drawV(prevRight, bottomTickStartY, bottomTickStartY + len);
      drawV(nextLeft, bottomTickStartY, bottomTickStartY + len);
    }
  }

  // 3. Between rows (left & right outer edges)
  for (let row = 0; row < rowBounds.length - 1; row++) {
    const prevBottom = rowBounds[row].bottom;
    const nextTop = rowBounds[row + 1].top;
    if (Math.abs(nextTop - prevBottom) <= 1) {
      const seamY = Math.round((prevBottom + nextTop) / 2);
      drawH(minX - offset, minX - offset - len, seamY);
      drawH(maxX + offset, maxX + offset + len, seamY);
    } else {
      drawH(minX - offset, minX - offset - len, prevBottom);
      drawH(minX - offset, minX - offset - len, nextTop);
      drawH(maxX + offset, maxX + offset + len, prevBottom);
      drawH(maxX + offset, maxX + offset + len, nextTop);
    }
  }

  ctx.stroke();
  ctx.restore();
}

export function renderSheetToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderOptions
): void {
  const {
    mode,
    config,
    photoImg,
    polaroidCroppedImg,
    polaroidCropTransform,
    clientePhotoBImg = null,
    clientePhotoBCroppedImg = null,
    clientePhotoBTransform = null,
    clienteSwapCounts = config.clienteSwapCounts,
    montagemItems = [],
    montagemBgImg = null,
    calendarImg,
    isExport,
    isDraggingMini,
    isHoveringMini,
    renderScale = 1,
  } = options;

  const isPolaroid = mode === 'polaroid';
  const isBolaNatal = mode === 'bola_natal';
  const isCliente = mode === '3x4_cliente';
  const isCustom = mode === 'custom';
  const isMontagem = mode === 'montagem';
  const isChaveiro = isCliente && Boolean(config.clienteChaveiroMode);
  const isCropMode = isPolaroid || isBolaNatal || isCliente || isCustom;
  const isLandscape =
    !isBolaNatal && !isCliente && !isCustom && !isMontagem && config.orientation === 'landscape';
  const hasCalendar = mode === '3x4_cal';
  const spec = getModeGridSpec(mode);
  const dims = getSheetDimensions(
    mode,
    config.orientation,
    isMontagem ? config.montagemSheetId : config.customSheetId
  );

  const targetW = dims.w;
  const targetH = dims.h;
  const outW = Math.max(1, Math.round(targetW * renderScale));
  const outH = Math.max(1, Math.round(targetH * renderScale));

  if (canvas.width !== outW) canvas.width = outW;
  if (canvas.height !== outH) canvas.height = outH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Sheet background
  ctx.save();
  if (renderScale !== 1) {
    ctx.scale(renderScale, renderScale);
  }
  ctx.fillStyle = isMontagem
    ? config.montagemBgColor || MONTAGEM_DEFAULT_BG_COLOR
    : config.sheetBgColor || '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);

  // Special full-canvas collage branch for Montagem Personalizada
  if (isMontagem) {
    if (montagemBgImg) {
      drawBlurredBackgroundCover(
        ctx,
        montagemBgImg,
        targetW,
        targetH,
        config.montagemBgBlurPx,
        config.montagemBgOpacity ?? MONTAGEM_DEFAULT_BG_OPACITY
      );
    }

    const mMetrics = computeMontagemLayoutMetrics(config, montagemItems);

    mMetrics.placements.forEach((p, idx) => {
      const item = montagemItems.length > 0 ? montagemItems[p.index] : null;
      if (item) {
        const { w: sw, h: sh } = getSourceDimensions(item.sourceImg);
        drawImageWithAspectTransform(
          ctx,
          item.sourceImg,
          sw,
          sh,
          p.x,
          p.y,
          p.w,
          p.h,
          item.cropZoom,
          item.cropOffset
        );
      } else if (!isExport) {
        ctx.save();
        ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.65)';
        ctx.lineWidth = Math.max(4, Math.round(Math.max(targetW, targetH) * 0.0014));
        ctx.setLineDash([20, 14]);
        ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
        ctx.setLineDash([]);

        const fontSize = Math.max(36, Math.round(Math.min(p.w, p.h) * 0.075));
        ctx.fillStyle = '#475569';
        ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Foto #${idx + 1}`, p.x + p.w / 2, p.y + p.h / 2 - fontSize * 0.55);

        ctx.fillStyle = '#64748B';
        ctx.font = `500 ${Math.round(fontSize * 0.6)}px "JetBrains Mono", monospace`;
        ctx.fillText(
          `${(p.w / PPCM).toFixed(1).replace('.', ',')}×${(p.h / PPCM).toFixed(1).replace('.', ',')} cm`,
          p.x + p.w / 2,
          p.y + p.h / 2 + fontSize * 0.5
        );
        ctx.restore();
      }
    });

    ctx.restore();
    return;
  }

  // Rotate coordinate space if Landscape
  if (isLandscape) {
    ctx.translate(0, targetH);
    ctx.rotate(-Math.PI / 2);
  }

  const geom = computeSheetGeometry(config, mode);
  // In Chaveiro mode: default A gets 5 (indices 0..4), B gets 4 (indices 5..8); when swapped, A gets 4 (0..3), B gets 5 (4..8)
  const slotACount = clienteSwapCounts ? 4 : 5;

  // 2. Photo grid (or square/3:4 photo(s))
  geom.photoRects.forEach((rect, idx) => {
    const isSlotB = isChaveiro && idx >= slotACount;
    const rawSlotImg = isSlotB ? clientePhotoBImg : photoImg;
    const croppedSlotImg = isSlotB ? clientePhotoBCroppedImg : polaroidCroppedImg;
    const transformSlot = isSlotB ? clientePhotoBTransform : polaroidCropTransform;
    const activePhotoImg = isCropMode ? croppedSlotImg || rawSlotImg : photoImg;

    if (activePhotoImg) {
      const { w, h } = getSourceDimensions(activePhotoImg);
      if (isCropMode && croppedSlotImg) {
        drawImageCover(ctx, croppedSlotImg, w, h, rect.x, rect.y, rect.w, rect.h);
      } else if (isCropMode && transformSlot) {
        drawImageWithAspectTransform(
          ctx,
          activePhotoImg,
          w,
          h,
          rect.x,
          rect.y,
          rect.w,
          rect.h,
          transformSlot.zoom,
          transformSlot.offset
        );
      } else if (isCropMode) {
        drawImageContainWhite(ctx, activePhotoImg, w, h, rect.x, rect.y, rect.w, rect.h);
      } else {
        drawImageCover(ctx, activePhotoImg, w, h, rect.x, rect.y, rect.w, rect.h);
      }
    } else if (!isExport) {
      ctx.save();
      ctx.fillStyle = isSlotB ? '#FEF3C7' : '#F3F4F6';
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      ctx.strokeStyle = isSlotB ? '#F59E0B' : '#CBD5E1';
      ctx.lineWidth = 4;
      ctx.setLineDash([18, 14]);
      ctx.strokeRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
      ctx.setLineDash([]);

      ctx.fillStyle = isSlotB ? '#92400E' : '#64748B';
      ctx.font = '600 58px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        isPolaroid
          ? 'Foto Polaroid 1:1'
          : isBolaNatal
            ? `Bola de Natal #${idx + 1}`
            : isChaveiro
              ? isSlotB
                ? 'Foto B (3×4)'
                : 'Foto A (3×4)'
              : isCliente
                ? `3×4 Cliente #${idx + 1}`
                : isCustom
                  ? `Foto #${idx + 1}`
                  : `Foto ${spec.labelShort} #${idx + 1}`,
        rect.x + rect.w / 2,
        rect.y + rect.h / 2 - 38
      );

      ctx.fillStyle = isSlotB ? '#B45309' : '#94A3B8';
      ctx.font = '500 36px "JetBrains Mono", monospace';
      ctx.fillText(
        isBolaNatal
          ? `Ø ${String(Number(config.bolaSizeCm.toFixed(2))).replace('.', ',')} cm · ${rect.w} px`
          : isCustom
            ? `${String(Number(config.customPhotoWCm.toFixed(2))).replace('.', ',')}×${String(Number(config.customPhotoHCm.toFixed(2))).replace('.', ',')} cm · ${rect.w}×${rect.h} px`
            : `${rect.w} × ${rect.h} px`,
        rect.x + rect.w / 2,
        rect.y + rect.h / 2 + 30
      );
      ctx.restore();
    }
  });

  // 3. Polaroid Caption (only in 'polaroid' mode)
  if (isPolaroid && geom.photoRects[0]) {
    drawPolaroidCaption(ctx, config, geom.photoRects[0], isExport);
  }

  // 4. Cut / frame lines around the photos (inscribed circles for Bola de Natal)
  const shouldDrawCutLines =
    config.cutLinesMode === 'both' || (!isExport && config.cutLinesMode === 'preview');

  if (shouldDrawCutLines) {
    ctx.save();
    if (isBolaNatal) {
      const baseWidth = Math.max(
        BOLA_NATAL_MIN_GUIDE_WIDTH_PX,
        Math.min(
          BOLA_NATAL_MAX_GUIDE_WIDTH_PX,
          Number.isFinite(config.bolaGuideWidthPx)
            ? Math.round(config.bolaGuideWidthPx)
            : BOLA_NATAL_DEFAULT_GUIDE_WIDTH_PX
        )
      );
      const outerStrokeW = Math.max(1, baseWidth);
      const innerStrokeW =
        outerStrokeW >= 3
          ? Math.max(1, Math.round(outerStrokeW * 0.35))
          : outerStrokeW === 2
            ? 0.7
            : 1;
      const useDashOnInner = outerStrokeW === 1;

      geom.photoRects.forEach((rect) => {
        const cx = rect.x + rect.w / 2;
        const cy = rect.y + rect.h / 2;
        const r = rect.w / 2;

        // Pass 1: continuous dark-gray outer border (width = E)
        ctx.beginPath();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#262626';
        ctx.lineWidth = outerStrokeW;
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        // Pass 2: centered white core (forms dark / white / dark sandwich)
        ctx.beginPath();
        ctx.setLineDash(useDashOnInner ? [12, 12] : []);
        ctx.strokeStyle = useDashOnInner ? '#F5F5F5' : '#FFFFFF';
        ctx.lineWidth = innerStrokeW;
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = isExport ? 'rgba(120, 120, 120, 0.45)' : 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = isExport ? 2 : 3;
      geom.photoRects.forEach((rect) => {
        ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      });
    }
    ctx.restore();
  }

  // 5. Pocket Calendar & Mini-Photo (only in '3x4_cal' mode)
  if (hasCalendar) {
    const cal = geom.calendarRect;
    if (calendarImg) {
      const { w, h } = getSourceDimensions(calendarImg);
      if (w && h) {
        ctx.drawImage(calendarImg, cal.x, cal.y, cal.w, cal.h);
      }
    } else if (!isExport) {
      ctx.save();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(cal.x, cal.y, cal.w, cal.h);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4;
      ctx.setLineDash([20, 16]);
      ctx.strokeRect(cal.x + 2, cal.y + 2, cal.w - 4, cal.h - 4);
      ctx.setLineDash([]);
      ctx.fillStyle = '#64748B';
      ctx.font = '600 56px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Área do Calendário de Bolso (2027)', cal.x + cal.w / 2, cal.y + cal.h / 2 - 36);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 36px "JetBrains Mono", monospace';
      ctx.fillText('2842 × 1895 px · 9,47 × 6,32 cm', cal.x + cal.w / 2, cal.y + cal.h / 2 + 34);
      ctx.restore();
    }

    if (config.showMiniPhoto) {
      const mini = geom.miniPhotoRect;
      const border = geom.miniBorderPx;

      if (border > 0 && (photoImg || !isExport)) {
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(
          mini.x - border,
          mini.y - border,
          mini.w + border * 2,
          mini.h + border * 2
        );
        ctx.restore();
      }

      if (photoImg) {
        const { w, h } = getSourceDimensions(photoImg);
        drawImageCover(ctx, photoImg, w, h, mini.x, mini.y, mini.w, mini.h);
      } else if (!isExport) {
        ctx.save();
        ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
        ctx.fillRect(mini.x, mini.y, mini.w, mini.h);
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 10]);
        ctx.strokeRect(mini.x + 2, mini.y + 2, mini.w - 4, mini.h - 4);
        ctx.setLineDash([]);

        ctx.fillStyle = '#334155';
        ctx.font = '600 40px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Mini 3×4', mini.x + mini.w / 2, mini.y + mini.h / 2 - 22);
        ctx.fillStyle = '#64748B';
        ctx.font = '500 28px "JetBrains Mono", monospace';
        ctx.fillText(`${mini.w}×${mini.h}`, mini.x + mini.w / 2, mini.y + mini.h / 2 + 26);
        ctx.restore();
      }

      if (!isExport && (isDraggingMini || isHoveringMini)) {
        ctx.save();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 8;
        ctx.strokeRect(mini.x - border, mini.y - border, mini.w + border * 2, mini.h + border * 2);

        const handleSize = 24;
        ctx.fillStyle = '#F59E0B';
        const corners = [
          [mini.x - border, mini.y - border],
          [mini.x + mini.w + border, mini.y - border],
          [mini.x - border, mini.y + mini.h + border],
          [mini.x + mini.w + border, mini.y + mini.h + border],
        ];
        corners.forEach(([cx, cy]) => {
          ctx.fillRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
        });
        ctx.restore();
      }
    }
  }

  // 6. Outer corner crop marks (independent of cutLinesMode; only in '3x4_cal' and '3x4_cliente')
  const supportsCornerCropMarks = mode === '3x4_cal' || mode === '3x4_cliente';
  const cornerCropMode = config.cornerCropMarksMode ?? 'both';
  const shouldDrawCornerCropMarks =
    supportsCornerCropMarks &&
    (cornerCropMode === 'both' || (!isExport && cornerCropMode === 'preview'));

  if (shouldDrawCornerCropMarks) {
    drawCornerCropMarks(
      ctx,
      geom.photoRects,
      spec.cols,
      spec.rows,
      isExport,
      hasCalendar ? geom.calendarRect : undefined
    );
  }

  ctx.restore();
}

/**
 * Generates an accurate built-in 2027 pocket calendar (2842 x 1895 px @ 300 ppcm)
 * as immediate synchronous fallback while 2027.png loads.
 */
export function createDefaultCalendar2027Canvas(): HTMLCanvasElement {
  const calW = 2842;
  const calH = 1895;
  const c = document.createElement('canvas');
  c.width = calW;
  c.height = calH;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, calW, calH);

  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, calW - 36, calH - 36);

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(28, 28, calW - 56, 210);

  ctx.fillStyle = '#F59E0B';
  ctx.font = '700 108px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('2027', 74, 134);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 46px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CALENDÁRIO DE BOLSO · MODELO PADRÃO', 380, 118);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Carregue seu arquivo 2027.jpg na barra lateral para substituir esta arte', 380, 174);

  const months = [
    { name: 'JANEIRO', days: 31, start: 5 },
    { name: 'FEVEREIRO', days: 28, start: 1 },
    { name: 'MARÇO', days: 31, start: 1 },
    { name: 'ABRIL', days: 30, start: 4 },
    { name: 'MAIO', days: 31, start: 6 },
    { name: 'JUNHO', days: 30, start: 2 },
    { name: 'JULHO', days: 31, start: 4 },
    { name: 'AGOSTO', days: 31, start: 0 },
    { name: 'SETEMBRO', days: 30, start: 3 },
    { name: 'OUTUBRO', days: 31, start: 5 },
    { name: 'NOVEMBRO', days: 30, start: 1 },
    { name: 'DEZEMBRO', days: 31, start: 3 },
  ];

  const cols = 4;
  const gridLeft = 64;
  const gridTop = 282;
  const cellW = 472;
  const cellH = 510;

  months.forEach((m, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const mx = gridLeft + col * cellW;
    const my = gridTop + row * cellH;

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(mx, my, cellW - 28, 52);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.name, mx + 14, my + 27);

    const week = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
    const colStep = (cellW - 28) / 7;
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    week.forEach((wd, wi) => {
      ctx.fillStyle = wi === 0 ? '#DC2626' : '#475569';
      ctx.fillText(wd, mx + colStep * wi + colStep / 2, my + 84);
    });

    ctx.font = '500 26px "JetBrains Mono", monospace';
    for (let d = 1; d <= m.days; d++) {
      const slot = m.start + d - 1;
      const dCol = slot % 7;
      const dRow = Math.floor(slot / 7);
      const dx = mx + dCol * colStep + colStep / 2;
      const dy = my + 132 + dRow * 58;
      ctx.fillStyle = dCol === 0 ? '#DC2626' : '#0F172A';
      ctx.fillText(String(d), dx, dy);
    }
  });

  const miniLocalX = 2171 - 87;
  const miniLocalY = 2833 - 2509;
  const miniW = 676;
  const miniH = 901;

  ctx.save();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 12]);
  ctx.strokeRect(miniLocalX, miniLocalY, miniW, miniH);
  ctx.setLineDash([]);

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('LIRA', miniLocalX + miniW / 2, miniLocalY + miniH + 120);
  ctx.fillStyle = '#475569';
  ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('FOTOGRAFIAS', miniLocalX + miniW / 2, miniLocalY + miniH + 170);
  ctx.restore();

  return c;
}

/**
 * Generates a studio sample portrait canvas sized for the active mode
 * so operators can test alignment immediately without external URLs.
 */
export function createSamplePortraitCanvas(mode: EditorMode = '3x4_cal'): HTMLCanvasElement {
  const spec = getModeGridSpec(mode);
  const w = spec.photoW;
  const h = spec.photoH;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const scale = w / 900;
  const grad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.42,
    80 * scale,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.68
  );
  grad.addColorStop(0, '#F8FAFC');
  grad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.98, 340 * scale, h * 0.25, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(w * 0.37, h * 0.72);
  ctx.lineTo(w * 0.5, h * 0.86);
  ctx.lineTo(w * 0.63, h * 0.72);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#E2A988';
  ctx.fillRect(w * 0.42, h * 0.6, w * 0.16, h * 0.16);

  ctx.fillStyle = '#F1C2A5';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.44, 155 * scale, h * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.31, 165 * scale, h * 0.095, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.36, 158 * scale, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, h - 78 * scale, w, 78 * scale);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = `600 ${Math.round(28 * scale)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`TESTE ${spec.labelShort.toUpperCase()} · ${w} × ${h} px`, w / 2, h - 39 * scale);

  return c;
}

export function formatExportFilename(
  mode: EditorMode = '3x4_cal',
  now = new Date(),
  customSheetId?: CustomSheetSizeId
): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = now.getFullYear();
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const hh = pad(now.getHours());
  const min = pad(now.getMinutes());
  const prefix =
    mode === '5x5'
      ? '5x5_10x15'
      : mode === '5x7'
        ? '5x7_10x15'
        : mode === 'polaroid'
          ? 'polaroid_9x12'
          : mode === 'bola_natal'
            ? 'bola_natal_10x15'
            : mode === '3x4_cliente'
              ? '3x4_cliente_10x15'
              : mode === 'custom'
                ? `personalizada_${customSheetId || '10x15'}`
                : mode === 'montagem'
                  ? `montagem_${customSheetId || '10x15'}`
                  : '3x4_calendario';
  return `${prefix}_${yyyy}-${mm}-${dd}_${hh}-${min}.jpg`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1).replace('.', ',')} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2).replace('.', ',')} MB`;
}

export function exportSheetAsJpeg(options: {
  mode: EditorMode;
  config: LayoutConfig;
  photoImg: CanvasImageSource | null;
  polaroidCroppedImg?: CanvasImageSource | null;
  polaroidCropTransform?: { zoom: number; offset: { x: number; y: number } } | null;
  clientePhotoBImg?: CanvasImageSource | null;
  clientePhotoBCroppedImg?: CanvasImageSource | null;
  montagemItems?: MontagemPhotoItem[];
  montagemBgImg?: CanvasImageSource | null;
  calendarImg: CanvasImageSource | null;
}): { filename: string; bytes: number; width: number; height: number } {
  const offscreen = document.createElement('canvas');
  renderSheetToCanvas(offscreen, {
    mode: options.mode,
    config: options.config,
    photoImg: options.photoImg,
    polaroidCroppedImg: options.polaroidCroppedImg,
    polaroidCropTransform: options.polaroidCropTransform,
    clientePhotoBImg: options.clientePhotoBImg,
    clientePhotoBCroppedImg: options.clientePhotoBCroppedImg,
    montagemItems: options.montagemItems,
    montagemBgImg: options.montagemBgImg,
    calendarImg: options.calendarImg,
    isExport: true,
  });

  const dataUrl = offscreen.toDataURL('image/jpeg', 1.0);
  const base64 = dataUrl.split(',')[1] || '';
  const binaryStr = atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }

  const blob = new Blob([bytes], { type: 'image/jpeg' });
  const blobUrl = URL.createObjectURL(blob);
  const filename = formatExportFilename(
    options.mode,
    new Date(),
    options.mode === 'montagem' ? options.config.montagemSheetId : options.config.customSheetId
  );

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

  return {
    filename,
    bytes: blob.size,
    width: offscreen.width,
    height: offscreen.height,
  };
}

export async function exportPolaroidBulkAsZip(options: {
  items: PolaroidBulkItem[];
  baseConfig: LayoutConfig;
  onProgress?: (progress: PolaroidBulkExportProgress) => void;
}): Promise<{
  filename: string;
  bytes: number;
  width: number;
  height: number;
  count: number;
}> {
  const { items, baseConfig, onProgress } = options;
  if (items.length === 0) {
    throw new Error('Nenhuma Polaroid no lote para exportar.');
  }

  // Ensure all fonts used in the batch are loaded before sequential rendering
  onProgress?.({ current: 0, total: items.length, phase: 'fonts' });
  const uniqueFonts = Array.from(new Set(items.map((it) => it.font).filter(Boolean)));
  for (const fontName of uniqueFonts) {
    const weight = fontName === 'Caveat' ? 500 : 400;
    await ensureGoogleFontLoaded(fontName, weight);
  }

  const zip = new JSZip();
  const offscreen = document.createElement('canvas');
  const digits = Math.max(2, String(items.length).length);

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    onProgress?.({ current: i + 1, total: items.length, phase: 'rendering' });

    const itemConfig = buildBulkItemLayoutConfig(baseConfig, item);
    renderSheetToCanvas(offscreen, {
      mode: 'polaroid',
      config: itemConfig,
      photoImg: item.sourceImg,
      polaroidCropTransform: {
        zoom: item.cropZoom,
        offset: item.cropOffset,
      },
      calendarImg: null,
      isExport: true,
    });

    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      offscreen.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(`Falha ao gerar JPEG ${i + 1}`))),
        'image/jpeg',
        1.0
      );
    });

    const entryName = `polaroid_${String(i + 1).padStart(digits, '0')}.jpg`;
    zip.file(entryName, jpegBlob);

    // Yield briefly to keep UI responsive and allow progress updates on large batches
    await new Promise((resolve) => setTimeout(resolve, 12));
  }

  onProgress?.({ current: items.length, total: items.length, phase: 'zipping' });
  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'STORE',
  });

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const zipFilename = `polaroid_lote_9x12_${now.getFullYear()}-${pad(
    now.getMonth() + 1
  )}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}.zip`;

  const blobUrl = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = zipFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);

  return {
    filename: zipFilename,
    bytes: zipBlob.size,
    width: offscreen.width,
    height: offscreen.height,
    count: items.length,
  };
}

export async function exportBolaNatalBulkAsZip(options: {
  items: PolaroidBulkItem[];
  baseConfig: LayoutConfig;
  onProgress?: (progress: PolaroidBulkExportProgress) => void;
}): Promise<{
  filename: string;
  bytes: number;
  width: number;
  height: number;
  count: number;
}> {
  const { items, baseConfig, onProgress } = options;
  if (items.length === 0) {
    throw new Error('Nenhuma folha Bola de Natal no lote para exportar.');
  }

  const zip = new JSZip();
  const offscreen = document.createElement('canvas');
  const digits = Math.max(2, String(items.length).length);

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    onProgress?.({ current: i + 1, total: items.length, phase: 'rendering' });

    renderSheetToCanvas(offscreen, {
      mode: 'bola_natal',
      config: { ...baseConfig, orientation: 'portrait' },
      photoImg: item.sourceImg,
      polaroidCropTransform: {
        zoom: item.cropZoom,
        offset: item.cropOffset,
      },
      calendarImg: null,
      isExport: true,
    });

    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      offscreen.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(`Falha ao gerar JPEG ${i + 1}`))),
        'image/jpeg',
        1.0
      );
    });

    const entryName = `bola_natal_${String(i + 1).padStart(digits, '0')}.jpg`;
    zip.file(entryName, jpegBlob);

    await new Promise((resolve) => setTimeout(resolve, 12));
  }

  onProgress?.({ current: items.length, total: items.length, phase: 'zipping' });
  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'STORE',
  });

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const zipFilename = `bola_natal_lote_10x15_${now.getFullYear()}-${pad(
    now.getMonth() + 1
  )}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}.zip`;

  const blobUrl = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = zipFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);

  return {
    filename: zipFilename,
    bytes: zipBlob.size,
    width: offscreen.width,
    height: offscreen.height,
    count: items.length,
  };
}

export async function exportChaveiroBulkAsZip(options: {
  items: ChaveiroBulkItem[];
  baseConfig: LayoutConfig;
  onProgress?: (progress: PolaroidBulkExportProgress) => void;
}): Promise<{
  filename: string;
  bytes: number;
  width: number;
  height: number;
  count: number;
}> {
  const { items, baseConfig, onProgress } = options;
  if (items.length === 0) {
    throw new Error('Nenhuma folha Chaveiro no lote para exportar.');
  }

  const zip = new JSZip();
  const offscreen = document.createElement('canvas');
  const digits = Math.max(2, String(items.length).length);

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    onProgress?.({ current: i + 1, total: items.length, phase: 'rendering' });

    renderSheetToCanvas(offscreen, {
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
      isExport: true,
    });

    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      offscreen.toBlob(
        (b) => (b ? resolve(b) : reject(new Error(`Falha ao gerar JPEG ${i + 1}`))),
        'image/jpeg',
        1.0
      );
    });

    const entryName = `chaveiro_${String(i + 1).padStart(digits, '0')}.jpg`;
    zip.file(entryName, jpegBlob);

    await new Promise((resolve) => setTimeout(resolve, 12));
  }

  onProgress?.({ current: items.length, total: items.length, phase: 'zipping' });
  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'STORE',
  });

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const zipFilename = `chaveiro_lote_10x15_${now.getFullYear()}-${pad(
    now.getMonth() + 1
  )}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}.zip`;

  const blobUrl = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = zipFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);

  return {
    filename: zipFilename,
    bytes: zipBlob.size,
    width: offscreen.width,
    height: offscreen.height,
    count: items.length,
  };
}

/**
 * Converts pointer coordinates on the displayed preview canvas
 * back into portrait sheet coordinates, supporting both Portrait and Landscape.
 */
export function clientToSheetCoords(
  clientX: number,
  clientY: number,
  canvasEl: HTMLCanvasElement,
  orientation: 'portrait' | 'landscape',
  mode: EditorMode = '3x4_cal'
): { x: number; y: number } {
  const rect = canvasEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: 0, y: 0 };

  const dims = getSheetDimensions(mode, orientation);
  const normX = (clientX - rect.left) / rect.width;
  const normY = (clientY - rect.top) / rect.height;

  if (orientation === 'portrait') {
    return {
      x: normX * dims.portraitW,
      y: normY * dims.portraitH,
    };
  }

  const cx = normX * dims.portraitH;
  const cy = normY * dims.portraitW;
  return {
    x: dims.portraitW - cy,
    y: cx,
  };
}
