import React, { useEffect, useState } from 'react';

const CHAPTERS = [
  { id: 'hero', code: '01', label: 'Intro' },
  { id: 'about', code: '02', label: 'Profile' },
  { id: 'projects', code: '03', label: 'Projects' },
  { id: 'skills', code: '04', label: 'Arsenal' },
  { id: 'contact', code: '05', label: 'Connect' },
];

export const ChapterRail: React.FC = () => {
  const [active, setActive] = useState('hero');
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      setProgress(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));

      const marker = window.scrollY + window.innerHeight * 0.4;
      for (let i = CHAPTERS.length - 1; i >= 0; i--) {
        const el = document.getElementById(CHAPTERS[i].id);
        if (el && el.offsetTop <= marker) {
          setActive(CHAPTERS[i].id);
          break;
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <aside
      aria-label="Page chapters"
      className="hidden xl:flex fixed right-6 top-1/2 -translate-y-1/2 z-40 flex-col items-end gap-3"
    >
      <div className="glass-panel rounded-2xl px-3 py-4 flex flex-col gap-3">
        {CHAPTERS.map((ch) => {
          const isCurrent = active === ch.id;
          return (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              className="group flex items-center justify-end gap-2.5 text-right"
            >
              <span
                className={`font-mono text-[10px] uppercase tracking-widest transition ${
                  isCurrent
                    ? 'text-cyan-300 font-semibold'
                    : 'text-slate-500 group-hover:text-slate-300'
                }`}
              >
                {ch.code} {ch.label}
              </span>
              <span
                className={`h-2 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'w-5 bg-cyan-400 shadow-[0_0_10px_rgba(56,189,248,0.8)]'
                    : 'w-2 bg-slate-700 group-hover:bg-slate-400'
                }`}
              />
            </a>
          );
        })}

        <div className="mt-1 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
          <span>DEPTH</span>
          <span className="text-cyan-300">{Math.round(progress)}%</span>
        </div>
      </div>
    </aside>
  );
};
