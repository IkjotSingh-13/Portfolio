import React, { useEffect, useState } from 'react';
import { Cpu, Download, Sparkles, Terminal } from 'lucide-react';
import type { ShaderTheme, WebGLQuality } from './WebGLStage';

interface NavbarProps {
  quality: WebGLQuality;
  onToggleQuality: () => void;
  theme: ShaderTheme;
  onSelectTheme: (theme: ShaderTheme) => void;
  onOpenTerminal: () => void;
  onDownloadCV: () => void;
  telemetry: { fps: number; particles: number; webgl2: boolean };
}

const NAV_ITEMS = [
  { id: 'hero', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects & 3D Lab' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

const THEME_OPTIONS: Array<{ id: ShaderTheme; label: string; dot: string }> = [
  { id: 'cyan', label: 'Cyber Cyan', dot: 'bg-cyan-400' },
  { id: 'amber', label: 'Solar Amber', dot: 'bg-amber-400' },
  { id: 'violet', label: 'Neural Violet', dot: 'bg-purple-400' },
];

export const Navbar: React.FC<NavbarProps> = ({
  quality,
  onToggleQuality,
  theme,
  onSelectTheme,
  onOpenTerminal,
  onDownloadCV,
  telemetry,
}) => {
  const [activeId, setActiveId] = useState('hero');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
      const scrollPos = window.scrollY + window.innerHeight * 0.35;
      for (let i = NAV_ITEMS.length - 1; i >= 0; i--) {
        const el = document.getElementById(NAV_ITEMS[i].id);
        if (el && el.offsetTop <= scrollPos) {
          setActiveId(NAV_ITEMS[i].id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="fixed top-4 inset-x-0 z-50 px-4 sm:px-6 pointer-events-none">
      <div
        className={`mx-auto max-w-6xl pointer-events-auto rounded-2xl transition-all duration-300 px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3 ${
          scrolled
            ? 'glass-panel shadow-2xl'
            : 'bg-slate-950/35 backdrop-blur-md border border-white/10'
        }`}
      >
        <a
          href="#hero"
          className="flex items-center gap-2.5 font-display font-bold tracking-tight text-slate-100 group shrink-0"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-slate-950 font-mono text-xs font-bold shadow-lg shadow-cyan-500/25 group-hover:scale-105 transition">
            IS
          </span>
          <span className="hidden sm:inline text-sm">Ikjot Singh</span>
        </a>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                  active
                    ? 'bg-cyan-400/15 text-cyan-200 border border-cyan-400/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* Shader Mood Switcher */}
          <div
            className="hidden sm:flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-slate-950/75 border border-slate-800"
            title="Switch WebGL Shader Palette"
          >
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectTheme(opt.id)}
                aria-label={`Switch WebGL theme to ${opt.label}`}
                title={opt.label}
                className={`w-3.5 h-3.5 rounded-full ${opt.dot} transition cursor-pointer ${
                  theme === opt.id
                    ? 'ring-2 ring-white/80 scale-110'
                    : 'opacity-45 hover:opacity-85'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenTerminal}
            title="Open Interactive CV Terminal (Ctrl+K)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-slate-200 transition cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">CLI</span>
            <kbd className="hidden xl:inline px-1.5 py-0.5 text-[10px] rounded bg-slate-950 text-slate-400 border border-slate-800">
              Ctrl+K
            </kbd>
          </button>

          <div className="hidden xl:flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/70 border border-slate-800 font-mono text-[11px] text-slate-400">
            <Cpu className="w-3 h-3 text-cyan-400" />
            <span>{telemetry.webgl2 ? 'WebGL2' : 'WebGL'}</span>
            <span className="text-slate-600">•</span>
            <span className="text-emerald-300">{telemetry.fps} FPS</span>
          </div>

          <button
            type="button"
            onClick={onDownloadCV}
            title="View & Download Ikjot Singh CV PDF"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-400/40 text-xs font-mono text-cyan-200 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-cyan-300" />
            <span>CV</span>
          </button>

          <button
            type="button"
            onClick={onToggleQuality}
            title="Toggle WebGL shader post-processing quality"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-slate-200 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>{quality === 'ultra' ? 'Ultra FX' : 'Balanced'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
