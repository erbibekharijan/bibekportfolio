import React from 'react';

/**
 * Interactive high-craft architectural dot-grid backdrop.
 * Reacts smoothly in 60fps to pointer movement, touch drags, and clicks/taps
 * with expanding crimson & platinum shockwave ripples—zero scroll hijacking.
 */
export const ReactiveGridBackdrop: React.FC = () => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = { x: width * 0.5, y: height * 0.35, active: false };
    const smooth = { x: width * 0.5, y: height * 0.35 };
    const ripples: Array<{ x: number; y: number; born: number }> = [];

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      ripples.push({ x: e.clientX, y: e.clientY, born: performance.now() });
      if (ripples.length > 4) ripples.shift();
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;

    const render = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle ambient radial spotlight behind pointer
      smooth.x += (pointer.x - smooth.x) * 0.12;
      smooth.y += (pointer.y - smooth.y) * 0.12;

      const glowRadius = width < 768 ? 220 : 340;
      const bgGlow = ctx.createRadialGradient(
        smooth.x,
        smooth.y,
        0,
        smooth.x,
        smooth.y,
        glowRadius,
      );
      bgGlow.addColorStop(0, 'rgba(239, 68, 68, 0.08)');
      bgGlow.addColorStop(0.55, 'rgba(239, 68, 68, 0.02)');
      bgGlow.addColorStop(1, 'rgba(4, 6, 10, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      // Architectural grid spacing
      const spacing = width < 640 ? 34 : 38;
      const scrollOffset = (window.scrollY * 0.18) % spacing;

      // Prune expired ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        if (now - ripples[i].born > 1200) ripples.splice(i, 1);
      }

      const influenceRadius = width < 640 ? 150 : 230;

      for (let gx = spacing * 0.5; gx < width; gx += spacing) {
        for (let gy = spacing * 0.5 - scrollOffset; gy < height + spacing; gy += spacing) {
          const dx = gx - smooth.x;
          const dy = gy - smooth.y;
          const dist = Math.hypot(dx, dy);

          let drawX = gx;
          let drawY = gy;
          let energy = 0;

          if (!prefersReducedMotion && dist < influenceRadius && dist > 0.001) {
            const falloff = 1 - dist / influenceRadius;
            const push = falloff * falloff * 10;
            drawX += (dx / dist) * push;
            drawY += (dy / dist) * push;
            energy = falloff;
          }

          // Add click/tap shockwave energy
          if (!prefersReducedMotion) {
            for (const rp of ripples) {
              const age = (now - rp.born) / 1000;
              const waveR = age * 520;
              const rDist = Math.hypot(gx - rp.x, gy - rp.y);
              const band = Math.abs(rDist - waveR);
              if (band < 48) {
                const waveStrength = (1 - band / 48) * Math.max(0, 1 - age / 1.15);
                energy = Math.min(1, energy + waveStrength * 0.9);
                if (rDist > 0.001) {
                  drawX += ((gx - rp.x) / rDist) * waveStrength * 8;
                  drawY += ((gy - rp.y) / rDist) * waveStrength * 8;
                }
              }
            }
          }

          if (energy > 0.12) {
            ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + energy * 0.65})`;
            const size = 1.1 + energy * 1.45;
            ctx.fillRect(drawX - size * 0.5, drawY - size * 0.5, size, size);
          } else {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
            ctx.fillRect(drawX - 0.6, drawY - 0.6, 1.2, 1.2);
          }
        }
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
};
