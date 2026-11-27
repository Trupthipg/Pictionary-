import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Eraser, RotateCcw, Trash2 } from 'lucide-react';
import type { DrawEventPayload, DrawStroke, PublicPlayer } from '../types/game';

const PALETTE_COLORS = [
  { hex: '#1E293B', label: 'Ink Black' },
  { hex: '#EF4444', label: 'Red' },
  { hex: '#F97316', label: 'Orange' },
  { hex: '#EAB308', label: 'Yellow' },
  { hex: '#22C55E', label: 'Green' },
  { hex: '#3B82F6', label: 'Blue' },
  { hex: '#8B5CF6', label: 'Purple' },
  { hex: '#EC4899', label: 'Pink' },
  { hex: '#92400E', label: 'Brown' },
];

const BRUSH_SIZES = [
  { size: 5, dotPx: 6, label: 'Small' },
  { size: 10, dotPx: 11, label: 'Medium' },
  { size: 20, dotPx: 17, label: 'Large' },
];

export interface DrawingCanvasHandle {
  resetCanvas: () => void;
  applyRemoteDraw: (payload: DrawEventPayload) => void;
  syncStrokes: (strokes: DrawStroke[]) => void;
}

interface DrawingCanvasProps {
  isDrawer: boolean;
  intermission: { reason: string; word: string } | null;
  drawerNickname: string;
  players: PublicPlayer[];
  isPolling?: boolean;
  onEmitDraw: (payload: DrawEventPayload) => void;
}

export const DrawingCanvas = React.forwardRef<DrawingCanvasHandle, DrawingCanvasProps>(
  ({ isDrawer, intermission, drawerNickname, players, isPolling = false, onEmitDraw }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
    const strokesRef = useRef<DrawStroke[]>([]);
    const isDrawingRef = useRef(false);
    const lastLocalPointRef = useRef<{ x: number; y: number } | null>(null);
    const pendingPointsRef = useRef<{ x: number; y: number }[]>([]);
    const flushTimerRef = useRef<number | null>(null);
    const lastEmitAtRef = useRef(0);

    const remoteLastPointRef = useRef<{ x: number; y: number } | null>(null);
    const remoteColorRef = useRef('#1E293B');
    const remoteSizeRef = useRef(10);

    const [selectedColor, setSelectedColor] = useState('#1E293B');
    const [brushSize, setBrushSize] = useState(10);
    const selectedColorRef = useRef(selectedColor);
    const brushSizeRef = useRef(brushSize);
    selectedColorRef.current = selectedColor;
    brushSizeRef.current = brushSize;

    const getCtx = () => {
      if (ctxRef.current) return ctxRef.current;
      const canvas = canvasRef.current;
      if (!canvas) return null;
      ctxRef.current = canvas.getContext('2d');
      return ctxRef.current;
    };

    const flushPendingPoints = () => {
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      if (pendingPointsRef.current.length === 0) return;
      const points = pendingPointsRef.current;
      pendingPointsRef.current = [];
      lastEmitAtRef.current = performance.now();
      onEmitDraw({
        type: 'batch',
        points,
        color: selectedColorRef.current,
        size: brushSizeRef.current,
      });
    };

    const clearLocalCanvas = () => {
      const canvas = canvasRef.current;
      const ctx = getCtx();
      if (!canvas || !ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    const drawDot = (x: number, y: number, color: string, size: number) => {
      const canvas = canvasRef.current;
      const ctx = getCtx();
      if (!canvas || !ctx) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x * canvas.width, y * canvas.height, size / 2, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawSegment = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      size: number
    ) => {
      const canvas = canvasRef.current;
      const ctx = getCtx();
      if (!canvas || !ctx) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x1 * canvas.width, y1 * canvas.height);
      ctx.lineTo(x2 * canvas.width, y2 * canvas.height);
      ctx.stroke();
    };

    const drawBatchSegments = (
      startPt: { x: number; y: number } | null,
      points: { x: number; y: number }[],
      color: string,
      size: number
    ): { x: number; y: number } | null => {
      const canvas = canvasRef.current;
      const ctx = getCtx();
      if (!canvas || !ctx || points.length === 0) return startPt;

      if (!startPt && points.length === 1) {
        drawDot(points[0].x, points[0].y, color, size);
        return points[0];
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();

      const first = startPt || points[0];
      ctx.moveTo(first.x * canvas.width, first.y * canvas.height);
      const startIdx = startPt ? 0 : 1;
      for (let i = startIdx; i < points.length; i++) {
        ctx.lineTo(points[i].x * canvas.width, points[i].y * canvas.height);
      }
      ctx.stroke();

      return points[points.length - 1];
    };

    const redrawAll = (strokes: DrawStroke[]) => {
      clearLocalCanvas();
      for (const stroke of strokes) {
        if (!stroke.points.length) continue;
        if (stroke.points.length === 1) {
          drawDot(stroke.points[0].x, stroke.points[0].y, stroke.color, stroke.size);
        } else {
          for (let i = 1; i < stroke.points.length; i++) {
            drawSegment(
              stroke.points[i - 1].x,
              stroke.points[i - 1].y,
              stroke.points[i].x,
              stroke.points[i].y,
              stroke.color,
              stroke.size
            );
          }
        }
      }
    };

    useEffect(() => {
      clearLocalCanvas();
      return () => {
        if (flushTimerRef.current !== null) {
          window.clearTimeout(flushTimerRef.current);
        }
      };
    }, []);

    useImperativeHandle(ref, () => ({
      resetCanvas() {
        strokesRef.current = [];
        isDrawingRef.current = false;
        lastLocalPointRef.current = null;
        pendingPointsRef.current = [];
        if (flushTimerRef.current !== null) {
          window.clearTimeout(flushTimerRef.current);
          flushTimerRef.current = null;
        }
        remoteLastPointRef.current = null;
        clearLocalCanvas();
      },
      applyRemoteDraw(payload) {
        if (payload.type === 'start') {
          remoteColorRef.current = payload.color;
          remoteSizeRef.current = payload.size;
          remoteLastPointRef.current = { x: payload.x, y: payload.y };
          drawDot(payload.x, payload.y, payload.color, payload.size);
        } else if (payload.type === 'move') {
          if (remoteLastPointRef.current) {
            drawSegment(
              remoteLastPointRef.current.x,
              remoteLastPointRef.current.y,
              payload.x,
              payload.y,
              remoteColorRef.current,
              remoteSizeRef.current
            );
          } else {
            drawDot(payload.x, payload.y, remoteColorRef.current, remoteSizeRef.current);
          }
          remoteLastPointRef.current = { x: payload.x, y: payload.y };
        } else if (payload.type === 'batch') {
          if (payload.color) remoteColorRef.current = payload.color;
          if (payload.size) remoteSizeRef.current = payload.size;
          remoteLastPointRef.current = drawBatchSegments(
            remoteLastPointRef.current,
            payload.points,
            remoteColorRef.current,
            remoteSizeRef.current
          );
        } else if (payload.type === 'end') {
          remoteLastPointRef.current = null;
        }
      },
      syncStrokes(strokes) {
        strokesRef.current = strokes;
        redrawAll(strokes);
      },
    }));

    const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
      };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDrawer || intermission) return;
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if browser does not support pointer capture for this input
      }
      isDrawingRef.current = true;
      const pt = getNormalizedPoint(e);
      lastLocalPointRef.current = pt;
      lastEmitAtRef.current = performance.now();

      strokesRef.current.push({
        color: selectedColor,
        size: brushSize,
        points: [pt],
      });
      drawDot(pt.x, pt.y, selectedColor, brushSize);
      onEmitDraw({
        type: 'start',
        x: pt.x,
        y: pt.y,
        color: selectedColor,
        size: brushSize,
      });
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDrawer || !isDrawingRef.current || intermission) return;
      e.preventDefault();
      const pt = getNormalizedPoint(e);
      if (lastLocalPointRef.current) {
        const dx = pt.x - lastLocalPointRef.current.x;
        const dy = pt.y - lastLocalPointRef.current.y;
        if (dx * dx + dy * dy < 0.00001) {
          return;
        }
        drawSegment(
          lastLocalPointRef.current.x,
          lastLocalPointRef.current.y,
          pt.x,
          pt.y,
          selectedColor,
          brushSize
        );
      }
      lastLocalPointRef.current = pt;
      const currentStroke = strokesRef.current[strokesRef.current.length - 1];
      if (currentStroke) {
        currentStroke.points.push(pt);
      }

      pendingPointsRef.current.push(pt);
      const intervalMs = isPolling ? 45 : 10;
      const elapsed = performance.now() - lastEmitAtRef.current;

      if (elapsed >= intervalMs) {
        flushPendingPoints();
      } else if (flushTimerRef.current === null) {
        flushTimerRef.current = window.setTimeout(
          flushPendingPoints,
          Math.max(1, intervalMs - elapsed)
        );
      }
    };

    const finishStroke = () => {
      if (!isDrawingRef.current) return;
      flushPendingPoints();
      isDrawingRef.current = false;
      lastLocalPointRef.current = null;
      onEmitDraw({ type: 'end' });
    };

    const handleUndo = () => {
      if (!isDrawer || intermission || strokesRef.current.length === 0) return;
      strokesRef.current.pop();
      redrawAll(strokesRef.current);
      onEmitDraw({ type: 'undo' });
    };

    const handleClear = () => {
      if (!isDrawer || intermission) return;
      strokesRef.current = [];
      clearLocalCanvas();
      onEmitDraw({ type: 'clear' });
    };

    return (
      <div className="flex flex-col gap-2.5 w-full">
        {/* Canvas Stage */}
        <div className="relative w-full aspect-[4/3] lg:max-h-[560px] bg-white rounded-2xl border-2 border-slate-900/10 shadow-[0_8px_24px_rgba(15,23,42,0.06)] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={800}
            height={600}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className={`w-full h-full block bg-white touch-none ${
              isDrawer && !intermission ? 'cursor-crosshair' : 'cursor-default'
            }`}
          />

          {/* Subtle role caption in corner when guessing */}
          {!isDrawer && !intermission && (
            <div className="pointer-events-none absolute top-2.5 left-3 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-xs font-semibold">
              {drawerNickname} is drawing
            </div>
          )}

          {/* Round End Intermission Overlay */}
          {intermission && (
            <div className="absolute inset-0 bg-slate-900/75 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl px-6 py-5 text-center shadow-xl max-w-sm w-full space-y-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#FF4D6D]">{intermission.reason}</p>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    The word was
                  </p>
                  <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-wide uppercase">
                    {intermission.word}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-2.5 space-y-1.5 text-left">
                  {[...players]
                    .sort((a, b) => b.score - a.score)
                    .slice(0, 4)
                    .map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-700 truncate">{p.nickname}</span>
                        <span className="font-mono-num text-slate-900 shrink-0">{p.score} pts</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawing Toolbar (only visible to active drawer) */}
        {isDrawer && (
          <div className="bg-white rounded-2xl border border-slate-200 px-3 py-2 shadow-xs flex flex-wrap items-center justify-between gap-2">
            {/* Colors + Eraser */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {PALETTE_COLORS.map((c) => {
                const active = selectedColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setSelectedColor(c.hex)}
                    aria-label={c.label}
                    title={c.label}
                    className={`w-9 h-9 rounded-full transition-transform cursor-pointer flex items-center justify-center ${
                      active
                        ? 'scale-110 ring-2 ring-slate-900 ring-offset-2'
                        : 'border border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}

              <button
                type="button"
                onClick={() => setSelectedColor('#FFFFFF')}
                aria-label="Eraser"
                title="Eraser"
                className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                  selectedColor === '#FFFFFF'
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Eraser className="w-4 h-4" />
                <span className="hidden sm:inline">Eraser</span>
              </button>
            </div>

            {/* Brush Sizes + Undo / Clear */}
            <div className="flex items-center gap-1.5 ml-auto">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {BRUSH_SIZES.map((b) => {
                  const active = brushSize === b.size;
                  return (
                    <button
                      key={b.size}
                      type="button"
                      onClick={() => setBrushSize(b.size)}
                      aria-label={`${b.label} brush`}
                      title={`${b.label} brush`}
                      className={`w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                        active ? 'bg-white shadow-xs ring-1 ring-slate-300' : 'hover:bg-white/60'
                      }`}
                    >
                      <span
                        className="rounded-full bg-slate-800 block"
                        style={{ width: b.dotPx, height: b.dotPx }}
                      />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleUndo}
                aria-label="Undo stroke"
                title="Undo"
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span className="hidden sm:inline">Undo</span>
              </button>

              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear canvas"
                title="Clear"
                className="min-h-[40px] px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

DrawingCanvas.displayName = 'DrawingCanvas';

export const MemoizedDrawingCanvas = React.memo(DrawingCanvas);
