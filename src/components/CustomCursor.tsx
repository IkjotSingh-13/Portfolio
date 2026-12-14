import React, { useEffect, useRef } from 'react';

export const CustomCursor: React.FC = () => {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isTouch || reduced) return;

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let cx = mx;
    let cy = my;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };

    const tick = () => {
      cx += (mx - cx) * 0.18;
      cy += (my - cy) * 0.18;
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${cx - 220}px, ${cy - 220}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="hidden md:block fixed top-0 left-0 w-[440px] h-[440px] rounded-full pointer-events-none z-10 will-change-transform no-print"
      style={{
        background:
          'radial-gradient(circle, rgba(56, 189, 248, 0.13) 0%, rgba(99, 102, 241, 0.05) 38%, transparent 68%)',
      }}
    />
  );
};
