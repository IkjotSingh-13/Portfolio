import React, { useRef, useState } from 'react';
import { Award, GraduationCap, MapPin } from 'lucide-react';
import { PROFILE } from '../data/cv';

export const PortraitShowcase: React.FC = () => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const ry = (px - 0.5) * 16;
    const rx = (0.5 - py) * 16;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100 });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <div
      className="relative flex items-center justify-center perspective-[1200px]"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Ambient outer radial glow */}
      <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-tr from-cyan-500/20 via-indigo-500/15 to-amber-500/15 blur-2xl pointer-events-none" />

      <div
        ref={cardRef}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition:
            tilt.rx === 0 && tilt.ry === 0
              ? 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 0.1s ease-out',
        }}
        className="relative w-full max-w-[360px] sm:max-w-[390px] rounded-[2rem] glass-panel p-3 sm:p-3.5 will-change-transform"
      >
        {/* Specular dynamic glare */}
        <div
          className="pointer-events-none absolute inset-0 rounded-[2rem] opacity-60 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(56, 189, 248, 0.22), transparent 55%)`,
          }}
        />

        {/* Portrait frame */}
        <div className="relative overflow-hidden rounded-[1.5rem] border border-slate-700/50 bg-slate-900 aspect-[4/4.3]">
          <img
            src={PROFILE.portraitPath}
            alt="Ikjot Singh — Computer Science Engineering (AI & ML)"
            className="w-full h-full object-cover object-top scale-[1.01] transition-transform duration-700 hover:scale-[1.04]"
          />

          {/* Subtle bottom gradient for badge legibility */}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent pointer-events-none" />

          {/* Corner HUD ticks */}
          <span className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-cyan-400/70 rounded-tl-md pointer-events-none" />
          <span className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-cyan-400/70 rounded-tr-md pointer-events-none" />

          {/* Status overlay inside frame */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md border border-cyan-400/30 text-[11px] font-mono text-cyan-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              3rd Sem • AI &amp; ML
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/80 backdrop-blur-md border border-amber-400/35 text-[11px] font-mono text-amber-200">
              <Award className="w-3 h-3 text-amber-400" />
              CGPA {PROFILE.education.cgpa}
            </div>
          </div>
        </div>

        {/* Bottom metadata bar */}
        <div className="mt-3 px-2 pb-1 flex items-center justify-between text-xs text-slate-300">
          <div className="flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-medium">Chitkara University</span>
          </div>
          <div className="flex items-center gap-1 text-slate-400 font-mono text-[11px]">
            <MapPin className="w-3 h-3 text-indigo-400" />
            2025 – 2029
          </div>
        </div>
      </div>
    </div>
  );
};
