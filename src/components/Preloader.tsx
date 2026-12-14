import React, { useEffect, useState } from 'react';

export const Preloader: React.FC = () => {
  const [progress, setProgress] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [removed, setRemoved] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    if (removed) return;

    let current = 0;
    const interval = setInterval(() => {
      current += Math.floor(Math.random() * 24) + 22;
      if (current >= 100) {
        current = 100;
        setProgress(100);
        clearInterval(interval);
        setTimeout(() => setHidden(true), 120);
        setTimeout(() => setRemoved(true), 680);
      } else {
        setProgress(current);
      }
    }, 55);

    return () => clearInterval(interval);
  }, [removed]);

  if (removed) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] bg-[#03060f] flex flex-col items-center justify-center px-6 transition-transform duration-700 ease-[cubic-bezier(0.77,0,0.175,1)] ${
        hidden ? '-translate-y-full pointer-events-none' : 'translate-y-0'
      }`}
    >
      <div className="w-full max-w-sm space-y-5">
        <div className="flex items-center justify-between font-mono text-xs text-cyan-300">
          <span className="tracking-[0.2em] uppercase">IKJOT.SINGH // WEBGL2</span>
          <span>{progress}%</span>
        </div>

        <div className="h-1 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 via-indigo-400 to-amber-400 transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between font-mono text-[11px] text-slate-500">
          <span>Compiling GLSL Shaders...</span>
          <button
            type="button"
            onClick={() => {
              setHidden(true);
              setTimeout(() => setRemoved(true), 500);
            }}
            className="text-slate-400 hover:text-cyan-300 underline underline-offset-4 cursor-pointer"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
};
