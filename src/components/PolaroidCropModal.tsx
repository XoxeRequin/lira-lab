import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Maximize, Minimize, Move, X, ZoomIn, ZoomOut } from 'lucide-react';
import { clampAspectCropOffset, getAspectCoverZoom } from '../utils/canvasRenderer';

interface PolaroidCropModalProps {
  isOpen: boolean;
  sourceImg: CanvasImageSource | null;
  fileName?: string | null;
  title?: string;
  aspectRatio?: { w: number; h: number };
  aspectLabel?: string;
  initialZoom?: number;
  initialOffset?: { x: number; y: number };
  span2Enabled?: boolean;
  onToggleSpan2?: (next: boolean) => void;
  onCancel: () => void;
  onConfirm: (
    croppedCanvas: HTMLCanvasElement,
    cropState: { zoom: number; offset: { x: number; y: number } }
  ) => void;
}

const MIN_ZOOM = 0.35;

function getImgSize(img: CanvasImageSource | null): { w: number; h: number } {
  if (!img) return { w: 0, h: 0 };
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

export const PolaroidCropModal: React.FC<PolaroidCropModalProps> = ({
  isOpen,
  sourceImg,
  fileName,
  title = 'Recorte Quadrado 1:1 (Polaroid)',
  aspectRatio,
  aspectLabel,
  initialZoom,
  initialOffset,
  span2Enabled,
  onToggleSpan2,
  onCancel,
  onConfirm,
}) => {
  const ratioW = Math.max(0.1, aspectRatio?.w ?? 1);
  const ratioH = Math.max(0.1, aspectRatio?.h ?? 1);
  const ratioLabel =
    aspectLabel ??
    (Math.abs(ratioW - ratioH) < 0.001
      ? '1:1'
      : `${Number(ratioW.toFixed(2))}:${Number(ratioH.toFixed(2))}`);

  // Preview canvas pixel box bounded safely to fit modal for any aspect ratio
  const maxPreviewW = 360;
  const maxPreviewH = 340;
  const previewScale = Math.min(maxPreviewW / ratioW, maxPreviewH / ratioH);
  const previewW = Math.max(110, Math.round(ratioW * previewScale));
  const previewH = Math.max(110, Math.round(ratioH * previewScale));
  const maxOutputSide = 2400;
  const outputScale = maxOutputSide / Math.max(ratioW, ratioH);
  const outputW = Math.max(200, Math.round(ratioW * outputScale));
  const outputH = Math.max(200, Math.round(ratioH * outputScale));

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const { w: srcW, h: srcH } = getImgSize(sourceImg);
  const coverZoom = getAspectCoverZoom(srcW, srcH, ratioW, ratioH);
  const maxZoom = Math.max(3.5, Number((coverZoom + 1.5).toFixed(2)));

  // zoom = 1.0 means "contain fit" (entire photo visible with symmetric white borders).
  // zoom = coverZoom means "cover fill" (default: fills frame with zero white borders).
  const [zoom, setZoom] = useState(initialZoom ?? coverZoom);
  const [offset, setOffset] = useState(() =>
    clampAspectCropOffset(
      srcW,
      srcH,
      ratioW,
      ratioH,
      initialZoom ?? coverZoom,
      initialOffset ?? { x: 0, y: 0 }
    )
  );

  const prevOpenSourceRef = useRef<{ isOpen: boolean; sourceImg: CanvasImageSource | null }>({
    isOpen: false,
    sourceImg: null,
  });

  // Initialize framing when modal opens or photo changes; when only aspectRatio changes live
  // (e.g. toggling "Ocupar espaço de 2"), smoothly re-cover to the new aspect ratio.
  useEffect(() => {
    const prev = prevOpenSourceRef.current;
    prevOpenSourceRef.current = { isOpen, sourceImg };

    if (isOpen && sourceImg) {
      const dims = getImgSize(sourceImg);
      const exactCover = getAspectCoverZoom(dims.w, dims.h, ratioW, ratioH);
      const isFreshOpen = !prev.isOpen || prev.sourceImg !== sourceImg;
      const nextZoom = isFreshOpen ? initialZoom ?? exactCover : exactCover;
      const clampedOffset = clampAspectCropOffset(
        dims.w,
        dims.h,
        ratioW,
        ratioH,
        nextZoom,
        isFreshOpen ? initialOffset ?? { x: 0, y: 0 } : { x: 0, y: 0 }
      );
      setZoom(nextZoom);
      setOffset(clampedOffset);
    }
  }, [isOpen, sourceImg, ratioW, ratioH, initialZoom, initialOffset]);

  // Keyboard Escape support
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  const applyZoom = useCallback(
    (nextZoomRaw: number) => {
      const clampedZoom = Math.max(MIN_ZOOM, Math.min(maxZoom, nextZoomRaw));
      setZoom(clampedZoom);
      setOffset((prev) =>
        clampAspectCropOffset(srcW, srcH, ratioW, ratioH, clampedZoom, prev)
      );
    },
    [maxZoom, srcW, srcH, ratioW, ratioH]
  );

  const drawCrop = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      boxW: number,
      boxH: number,
      img: CanvasImageSource,
      z: number,
      off: { x: number; y: number }
    ) => {
      const { w, h } = getImgSize(img);
      const clamped = clampAspectCropOffset(w, h, boxW, boxH, z, off);

      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, boxW, boxH);

      if (w > 0 && h > 0) {
        const containScale = Math.min(boxW / w, boxH / h);
        const drawW = w * containScale * z;
        const drawH = h * containScale * z;
        const dx = (boxW - drawW) / 2 + clamped.x * boxW;
        const dy = (boxH - drawH) / 2 + clamped.y * boxH;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }
      ctx.restore();
    },
    []
  );

  // Render interactive crop preview
  useEffect(() => {
    if (!isOpen || !sourceImg) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(previewW * dpr);
    const targetH = Math.round(previewH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawCrop(ctx, targetW, targetH, sourceImg, zoom, offset);
  }, [isOpen, sourceImg, previewW, previewH, zoom, offset, drawCrop]);

  if (!isOpen || !sourceImg) return null;

  const isFillActive = Math.abs(zoom - coverZoom) < 0.015;
  const isFitActive = !isFillActive && Math.abs(zoom - 1.0) < 0.015;

  const containScaleNorm =
    srcW && srcH ? Math.min(ratioW / srcW, ratioH / srcH) : 1;
  const canPanX = (srcW * containScaleNorm * zoom) / ratioW > 1 + 1e-6;
  const canPanY = (srcH * containScaleNorm * zoom) / ratioH > 1 + 1e-6;
  const canPan = canPanX || canPanY;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !canPan) return;
    const clampedStart = clampAspectCropOffset(
      srcW,
      srcH,
      ratioW,
      ratioH,
      zoom,
      offset
    );
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: clampedStart.x,
      originY: clampedStart.y,
    };
    canvas.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const deltaX = (e.clientX - dragRef.current.startX) / rect.width;
    const deltaY = (e.clientY - dragRef.current.startY) / rect.height;
    const nextOffset = clampAspectCropOffset(srcW, srcH, ratioW, ratioH, zoom, {
      x: dragRef.current.originX + deltaX,
      y: dragRef.current.originY + deltaY,
    });
    setOffset(nextOffset);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      try {
        canvasRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.08 : -0.08;
    applyZoom(Number((zoom + step).toFixed(2)));
  };

  const handleConfirm = () => {
    const clampedOffset = clampAspectCropOffset(
      srcW,
      srcH,
      ratioW,
      ratioH,
      zoom,
      offset
    );
    const out = document.createElement('canvas');
    out.width = outputW;
    out.height = outputH;
    const ctx = out.getContext('2d');
    if (ctx) {
      drawCrop(ctx, outputW, outputH, sourceImg, zoom, clampedOffset);
    }
    onConfirm(out, { zoom, offset: clampedOffset });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="polaroid-crop-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[460px] rounded-xl bg-[#13161C] border border-[#2A303D] shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-[#232832] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="polaroid-crop-title" className="text-sm font-semibold text-zinc-100">
              {title}
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              {fileName ? `${fileName} · ` : ''}
              Bordas brancas travadas no centro (sem assimetria)
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fechar janela de recorte"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-[#1E232D] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crop Stage */}
        <div className="p-4 flex flex-col items-center gap-4 bg-[#0B0D10]">
          <div
            className="relative w-full rounded-lg overflow-hidden ring-1 ring-white/15 shadow-lg bg-white"
            style={{
              maxWidth: `${previewW}px`,
              aspectRatio: `${ratioW} / ${ratioH}`,
            }}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onWheel={handleWheel}
              className={`w-full h-full block touch-none ${
                canPan ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
              }`}
            />
            {/* Subtle rule-of-thirds overlay */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(15,23,42,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.12) 1px, transparent 1px)',
                backgroundSize: '33.333% 33.333%',
              }}
            />
          </div>

          {/* Optional "Ocupar espaço de 2" toggle for Montagem Personalizada */}
          {onToggleSpan2 && (
            <button
              type="button"
              aria-pressed={Boolean(span2Enabled)}
              onClick={() => onToggleSpan2(!span2Enabled)}
              className={`w-full max-w-[360px] flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                span2Enabled
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/70 ring-1 ring-amber-400/40'
                  : 'bg-[#161A22] text-zinc-200 border-[#2A303D] hover:bg-[#1E232D]'
              }`}
            >
              <span>Ocupar espaço de 2 (2 colunas lado a lado)</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                  span2Enabled
                    ? 'bg-amber-500 text-zinc-950'
                    : 'bg-[#232832] text-zinc-400'
                }`}
              >
                {span2Enabled ? '2× ATIVO' : '1×'}
              </span>
            </button>
          )}

          {/* Quick Fit Buttons: Preencher X:Y (primary/default) first, Encaixar Tudo second */}
          <div className="w-full max-w-[360px] grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={isFillActive}
              onClick={() => {
                setZoom(coverZoom);
                setOffset({ x: 0, y: 0 });
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                isFillActive
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/70 ring-1 ring-amber-400/40'
                  : 'bg-[#161A22] text-zinc-200 border-[#2A303D] hover:bg-[#1E232D]'
              }`}
            >
              <Maximize className="w-3.5 h-3.5" />
              <span>Preencher {ratioLabel}</span>
            </button>
            <button
              type="button"
              aria-pressed={isFitActive}
              onClick={() => {
                setZoom(1.0);
                setOffset({ x: 0, y: 0 });
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isFitActive
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/70 ring-1 ring-amber-400/40'
                  : 'bg-[#161A22] text-zinc-300 border-[#2A303D] hover:bg-[#1E232D]'
              }`}
            >
              <Minimize className="w-3.5 h-3.5" />
              <span>Encaixar Tudo</span>
            </button>
          </div>

          {/* Zoom Slider */}
          <div className="w-full max-w-[360px] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-300 font-medium inline-flex items-center gap-1.5">
                <Move className="w-3.5 h-3.5 text-zinc-500" />
                <span>Zoom (In / Out com borda branca)</span>
              </span>
              <span className="font-mono tabular-nums text-amber-400 font-semibold">
                {Math.round(zoom * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyZoom(Number((zoom - 0.1).toFixed(2)))}
                title="Diminuir zoom"
                className="p-1.5 rounded bg-[#161A22] hover:bg-[#222834] border border-[#2A303D] text-zinc-300 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={MIN_ZOOM}
                max={maxZoom}
                step={0.01}
                value={zoom}
                onChange={(e) => applyZoom(parseFloat(e.target.value))}
                className="flex-1"
              />
              <button
                type="button"
                onClick={() => applyZoom(Number((zoom + 0.1).toFixed(2)))}
                title="Aumentar zoom"
                className="p-1.5 rounded bg-[#161A22] hover:bg-[#222834] border border-[#2A303D] text-zinc-300 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t border-[#232832] bg-[#13161C] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium text-zinc-300 bg-[#1A1E26] hover:bg-[#232934] border border-[#2D3442] rounded-lg transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Aplicar Recorte {ratioLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
