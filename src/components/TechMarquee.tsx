import React from 'react';

const MARQUEE_ITEMS = [
  'PYTHON',
  'OPENCV',
  'THREE.JS & WEBGL2',
  'GLSL SHADERS',
  'AI & ML ALGORITHMS',
  'BLENDER 3D MODELLING',
  'MCP INTEGRATIONS',
  'REACT & TAILWIND',
  'DOCKER',
  'SQL & NOSQL DBMS',
  'AUTOMATED PIPELINES',
  'PROMPT ENGINEERING',
];

export const TechMarquee: React.FC = () => {
  return (
    <div
      className="relative overflow-hidden py-4 border-y border-slate-800/70 bg-slate-950/45 backdrop-blur-sm select-none"
      aria-label="Core technical capabilities"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-[#040711] to-transparent z-10" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-[#040711] to-transparent z-10" />

      <div className="animate-marquee-left items-center gap-8">
        {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
          <div key={`${item}-${idx}`} className="flex items-center gap-8 shrink-0">
            <span className="font-mono text-xs sm:text-sm tracking-[0.22em] text-slate-300/90 hover:text-cyan-300 transition">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400/70" />
          </div>
        ))}
      </div>
    </div>
  );
};
