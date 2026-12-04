import React, { useEffect, useRef } from 'react';

interface ArchitecturalGridBgProps {
  theme: 'light' | 'dark';
  reducedMotion: boolean;
}

export const ArchitecturalGridBg: React.FC<ArchitecturalGridBgProps> = ({
  theme,
  reducedMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isFinePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    ).matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let mouseX = -9999;
    let mouseY = -9999;

    const rgb = theme === 'dark' ? '217, 119, 87' : '154, 72, 42';
    const baseAlpha = theme === 'dark' ? 0.11 : 0.095;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawGrid = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const step = 36;
      const cols = Math.ceil(width / step) + 1;
      const rows = Math.ceil(height / step) + 1;
      const t = reducedMotion ? 0 : now * 0.0005;

      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = c * step;
          const y = r * step;
          const wave = reducedMotion
            ? 0
            : Math.sin(c * 0.35 + t * 2.1) * Math.cos(r * 0.35 - t * 1.5);
          let prox = 0;
          if (isFinePointer && !reducedMotion) {
            const dist = Math.hypot(x - mouseX, y - mouseY);
            if (dist < 170) {
              prox = (1 - dist / 170) * 0.22;
            }
          }

          const alpha = Math.max(0.03, baseAlpha + wave * 0.038 + prox);
          ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          const size = prox > 0.08 ? 2.4 : 1.5;
          ctx.fillRect(x - size / 2, y - size / 2, size, size);

          if (prox > 0.11) {
            ctx.strokeStyle = `rgba(${rgb}, ${(prox * 0.78).toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(x - 5, y);
            ctx.lineTo(x + 5, y);
            ctx.moveTo(x, y - 5);
            ctx.lineTo(x, y + 5);
            ctx.stroke();
          }
        }
      }
    };

    const tick = (now: number) => {
      if (document.visibilityState === 'visible') {
        drawGrid(now);
      }
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') {
        mouseX = event.clientX;
        mouseY = event.clientY;
      }
    };

    const handlePointerLeave = () => {
      mouseX = -9999;
      mouseY = -9999;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && reducedMotion) {
        drawGrid(0);
      }
    };

    resize();
    drawGrid(0);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    if (isFinePointer && !reducedMotion) {
      window.addEventListener('pointermove', handlePointerMove, {
        passive: true,
      });
      document.addEventListener('mouseleave', handlePointerLeave);
    }

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (isFinePointer && !reducedMotion) {
        window.removeEventListener('pointermove', handlePointerMove);
        document.removeEventListener('mouseleave', handlePointerLeave);
      }
    };
  }, [theme, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-bg-grid="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
};
