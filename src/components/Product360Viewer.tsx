import { useState, useEffect, useRef, useCallback } from 'react';
import { Pause, Play, RotateCw, MoveHorizontal } from 'lucide-react';
import { ProductAngle } from '../data/catalog';

interface Product360ViewerProps {
  angles: ProductAngle[];
  productName: string;
  variant?: 'card' | 'modal';
  priority?: boolean;
  onOpenDetails?: () => void;
}

function normalizeDeg(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

function shortestSignedDiff(fromDeg: number, toDeg: number): number {
  let diff = normalizeDeg(toDeg - fromDeg);
  if (diff > 180) diff -= 360;
  return diff;
}

export function Product360Viewer({
  angles,
  productName,
  variant = 'card',
  priority = false,
  onOpenDetails,
}: Product360ViewerProps) {
  const [angleDeg, setAngleDeg] = useState(0);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [anglesMounted, setAnglesMounted] = useState(variant === 'modal');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragStartXRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const dragStartAngleRef = useRef<number>(0);
  const didDragRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const nearestAngle = angles.reduce((best, curr) => {
    const currDist = Math.abs(shortestSignedDiff(angleDeg, curr.angleDeg));
    const bestDist = Math.abs(shortestSignedDiff(angleDeg, best.angleDeg));
    return currDist < bestDist ? curr : best;
  }, angles[0]);

  useEffect(() => {
    if (!isAutoRotating) return;

    const handleVisibility = () => {
      if (document.hidden) setIsAutoRotating(false);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let observer: IntersectionObserver | null = null;
    if (variant === 'card' && containerRef.current && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0] && !entries[0].isIntersecting) {
            setIsAutoRotating(false);
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(containerRef.current);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      observer?.disconnect();
    };
  }, [isAutoRotating, variant]);

  useEffect(() => {
    if (!isAutoRotating) {
      lastFrameTimeRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const speedDegPerSec = variant === 'modal' ? 52 : 60;

    const tick = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const deltaSec = Math.min((now - lastFrameTimeRef.current) / 1000, 0.1);
      lastFrameTimeRef.current = now;

      setAngleDeg((prev) => normalizeDeg(prev + speedDegPerSec * deltaSec));
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isAutoRotating, variant]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if ((e.target as HTMLElement).closest('button')) return;
      setAnglesMounted(true);
      dragStartXRef.current = e.clientX;
      dragStartYRef.current = e.clientY;
      dragStartAngleRef.current = angleDeg;
      didDragRef.current = false;
      setIsDragging(true);
      setIsAutoRotating(false);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [angleDeg]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStartXRef.current === null) return;
      const dx = e.clientX - dragStartXRef.current;
      const dy = dragStartYRef.current !== null ? e.clientY - dragStartYRef.current : 0;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        didDragRef.current = true;
      }
      const sensitivity = variant === 'modal' ? 0.65 : 0.9;
      setAngleDeg(normalizeDeg(dragStartAngleRef.current + dx * sensitivity));
    },
    [variant]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStartXRef.current === null) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      const wasDrag = didDragRef.current;
      dragStartXRef.current = null;
      dragStartYRef.current = null;
      setIsDragging(false);

      if (!wasDrag && variant === 'card' && onOpenDetails) {
        onOpenDetails();
      }
    },
    [onOpenDetails, variant]
  );

  const handlePointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStartXRef.current === null) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragStartXRef.current = null;
      dragStartYRef.current = null;
      didDragRef.current = true;
      setIsDragging(false);
    },
    []
  );

  const jumpToAngle = (targetDeg: number) => {
    setAnglesMounted(true);
    setIsAutoRotating(false);
    setAngleDeg(targetDeg);
  };

  const stepNextAngle = () => {
    const nextStep = normalizeDeg(Math.round(angleDeg / 90) * 90 + 90);
    jumpToAngle(nextStep);
  };

  const toggleAutoRotate = () => {
    setAnglesMounted(true);
    if (prefersReducedMotion && !isAutoRotating) {
      stepNextAngle();
      return;
    }
    setIsAutoRotating((prev) => !prev);
  };

  const roundedDisplayDeg = Math.round(angleDeg) % 360;
  const visibleAngles = anglesMounted ? angles : angles.slice(0, 1);

  return (
    <div ref={containerRef} className="flex flex-col w-full select-none">
      {/* Studio Turntable Stage */}
      <div
        onMouseEnter={() => {
          if (!anglesMounted) setAnglesMounted(true);
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        role={variant === 'card' ? 'button' : 'region'}
        tabIndex={variant === 'card' ? 0 : undefined}
        onKeyDown={(e) => {
          if (variant === 'card' && (e.key === 'Enter' || e.key === ' ') && onOpenDetails) {
            e.preventDefault();
            onOpenDetails();
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            stepNextAngle();
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            jumpToAngle(normalizeDeg(Math.round(angleDeg / 90) * 90 - 90));
          }
        }}
        aria-label={
          variant === 'card'
            ? `Visualizador 360 graus de ${productName}. Arraste para girar ou clique para ver detalhes.`
            : `Palco interativo 360 graus de ${productName}. Arraste horizontalmente para girar.`
        }
        className={`relative w-full overflow-hidden bg-gradient-to-b from-[#EDF4FC] via-[#FBFDFF] to-[#F3EFFE]/60 touch-pan-y ${
          variant === 'card'
            ? 'aspect-[4/3] border-b border-[#D4E0EE]'
            : 'aspect-[4/3] md:aspect-[1/1] max-h-[260px] md:max-h-[380px] border-b border-[#D4E0EE]'
        } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 bottom-3 h-6 rounded-[100%] bg-[radial-gradient(ellipse_at_center,rgba(11,31,66,0.14)_0%,rgba(11,31,66,0)_72%)]"
        />

        <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-5">
          {visibleAngles.map((angle, idx) => {
            const diff = shortestSignedDiff(angleDeg, angle.angleDeg);
            const absDiff = Math.abs(diff);

            const opacity =
              absDiff >= 78 ? 0 : absDiff <= 22 ? 1 : 1 - (absDiff - 22) / 56;
            const tiltY = Math.max(-18, Math.min(18, diff * 0.28));
            const scale = 1 - Math.min(absDiff / 90, 1) * 0.04;
            const flipX = angle.mirrorX ? -1 : 1;
            const isPrimary = idx === 0;

            return (
              <img
                key={`${angle.angleDeg}-${angle.label}`}
                src={angle.src}
                alt={`${productName} - ${angle.label}`}
                draggable={false}
                loading={isPrimary && priority ? 'eager' : isPrimary ? 'lazy' : 'eager'}
                decoding="async"
                referrerPolicy="no-referrer"
                style={{
                  opacity,
                  transform: `perspective(1050px) rotateY(${tiltY}deg) scale(${scale}) scaleX(${flipX})`,
                  zIndex: absDiff < 45 ? 2 : 1,
                }}
                className="pointer-events-none absolute inset-0 w-full h-full object-contain p-4 sm:p-5 will-change-transform"
              />
            );
          })}
        </div>

        {/* Bottom Overlay Controls on Stage */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2 flex items-center justify-between gap-1.5 z-10">
          <div className="pointer-events-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#0B1F42]/88 backdrop-blur-xs text-white text-[11px] font-semibold shadow-sm max-w-[54%]">
            <span className="tabular-nums truncate">{nearestAngle.shortLabel}</span>
            <span aria-hidden="true" className="text-white/40 shrink-0">·</span>
            <div className="flex items-center" role="group" aria-label="Selecionar ângulo">
              {angles.map((a) => {
                const isActive = a.angleDeg === nearestAngle.angleDeg;
                return (
                  <button
                    key={a.angleDeg}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      jumpToAngle(a.angleDeg);
                    }}
                    aria-label={a.label}
                    title={a.label}
                    className="min-w-[18px] min-h-[26px] flex items-center justify-center px-0.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#A78BFA] rounded"
                  >
                    <span
                      className={`h-2 rounded-full transition-all ${
                        isActive
                          ? 'w-3.5 bg-[#F7B519]'
                          : 'w-2 bg-white/50 hover:bg-white/85'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepNextAngle();
              }}
              aria-label={`Próximo ângulo de ${productName}`}
              title="Girar +90°"
              className="min-h-[30px] px-2 py-1 rounded-lg bg-white/95 hover:bg-[#F3EFFE] border border-[#C2D3E8] text-[#0B1F42] text-[11px] font-extrabold transition-colors shadow-sm"
            >
              +90°
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleAutoRotate();
              }}
              aria-pressed={isAutoRotating}
              aria-label={
                isAutoRotating
                  ? `Pausar rotação 360° de ${productName}`
                  : `Girar ${productName} em 360°`
              }
              className={`min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wide transition-colors shadow-sm border whitespace-nowrap ${
                isAutoRotating
                  ? 'bg-[#6D28D9] border-[#5B21B6] text-white'
                  : 'bg-white/95 hover:bg-[#F3EFFE] border-[#C4B5FD] text-[#2E1065]'
              }`}
            >
              {isAutoRotating ? (
                <Pause className="w-3 h-3 shrink-0" aria-hidden="true" />
              ) : (
                <RotateCw className="w-3 h-3 shrink-0 text-[#6D28D9]" aria-hidden="true" />
              )}
              <span>{isAutoRotating ? 'Pausar' : '360°'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Extended Controls Toolbar inside Modal */}
      {variant === 'modal' && (
        <div className="px-4 py-3 bg-[#EDF3FB] border-b border-[#C2D3E8] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={toggleAutoRotate}
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border whitespace-nowrap ${
                isAutoRotating
                  ? 'bg-[#EA580C] border-[#C2410C] text-white'
                  : 'bg-[#6D28D9] border-[#5B21B6] text-white hover:bg-[#5B21B6]'
              }`}
            >
              {isAutoRotating ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pausar giro</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Girar 360°</span>
                </>
              )}
            </button>

            {angles.map((angle) => {
              const isCurrent = angle.angleDeg === nearestAngle.angleDeg;
              return (
                <button
                  key={angle.angleDeg}
                  type="button"
                  onClick={() => jumpToAngle(angle.angleDeg)}
                  className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                    isCurrent
                      ? 'bg-white border-[#1A4BB8] text-[#1A4BB8] shadow-2xs'
                      : 'bg-white/80 border-[#C2D3E8] text-[#384B65] hover:text-[#0B1F42] hover:bg-white'
                  }`}
                >
                  {angle.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#384B65]">
            <MoveHorizontal className="w-3.5 h-3.5 text-[#6D28D9]" aria-hidden="true" />
            <span>Arraste na foto</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#0B1F42] tabular-nums">
              {roundedDisplayDeg}°
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
