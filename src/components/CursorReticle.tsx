import React from 'react';

/**
 * Lightweight desktop-only precision reticle following the pointer cleanly.
 * Automatically disabled on touch devices and reduced-motion preferences.
 */
export const CursorReticle: React.FC = () => {
  const ringRef = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || reduced) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let activeScale = 1;
    let targetScale = 1;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      setVisible(true);

      const el = e.target as HTMLElement | null;
      const interactive = el?.closest('a, button, [role="button"]');
      targetScale = interactive ? 1.55 : 1;
    };

    const onLeave = () => setVisible(false);

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    const tick = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      activeScale += (targetScale - activeScale) * 0.18;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${currentX - 16}px, ${currentY - 16}px, 0) scale(${activeScale.toFixed(3)})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 w-8 h-8 rounded-full border border-[#EF4444]/60 mix-blend-screen"
      style={{ willChange: 'transform' }}
    />
  );
};
