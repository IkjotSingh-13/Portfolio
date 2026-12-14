import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Box,
  Briefcase,
  Check,
  Code2,
  Copy,
  Cpu,
  Database,
  Download,
  ExternalLink,
  GraduationCap,
  Layers,
  Mail,
  Phone,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import {
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
  triggerCVDownload,
  type ProjectItem,
} from './data/cv';
import { type ShaderTheme, type WebGLQuality, WebGLStage } from './components/WebGLStage';
import { Navbar } from './components/Navbar';
import { PortraitShowcase } from './components/PortraitShowcase';
import { type LabMode, ProjectLab3D } from './components/ProjectLab3D';
import { CustomCursor } from './components/CustomCursor';
import { Preloader } from './components/Preloader';
import { TechMarquee } from './components/TechMarquee';
import { ChapterRail } from './components/ChapterRail';
import { MagneticButton } from './components/MagneticButton';
import { CommandTerminal } from './components/CommandTerminal';
import { CVModal } from './components/CVModal';

const GitHubIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

const LinkedInIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
  </svg>
);

gsap.registerPlugin(ScrollTrigger);

const CURRENT_YEAR = new Date().getFullYear();

export function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [quality, setQuality] = useState<WebGLQuality>('balanced');
  const [theme, setTheme] = useState<ShaderTheme>('cyan');
  const [telemetry, setTelemetry] = useState({ fps: 60, particles: 3600, webgl2: true });
  const [labMode, setLabMode] = useState<LabMode>('cube');
  const [activeSkillFilter, setActiveSkillFilter] = useState<string>('all');
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [cvModalOpen, setCvModalOpen] = useState(false);

  const handleDownloadCV = useCallback(() => {
    setCvModalOpen(true);
    triggerCVDownload();
  }, []);

  const handleTelemetry = useCallback(
    (stats: { fps: number; particles: number; webgl2: boolean }) => {
      setTelemetry(stats);
    },
    []
  );

  const copyText = async (text: string, field: 'email' | 'phone') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTerminalOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 24,
        opacity: 0,
        duration: 0.8,
        delay: 0.25,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      });

      // Continuous scroll-linked top progress hairline
      if (progressBarRef.current) {
        gsap.to(progressBarRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
          },
        });
      }

      // Continuous scroll-along parallax on hero & portrait
      gsap.to('.hero-scroll-parallax', {
        y: -48,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.6,
        },
      });

      gsap.to('.portrait-scroll-parallax', {
        y: -72,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 0.7,
        },
      });

      // Continuous scroll-linked section header glide + rotating architectural emblem
      gsap.utils.toArray<HTMLElement>('.scroll-glide-header').forEach((el) => {
        gsap.fromTo(
          el,
          { x: -24, opacity: 0.45 },
          {
            x: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top 92%',
              end: 'top 52%',
              scrub: 0.5,
            },
          }
        );
      });

      gsap.to('.scroll-spin-emblem', {
        rotation: 180,
        ease: 'none',
        scrollTrigger: {
          trigger: rootRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.4,
        },
      });

      gsap.utils.toArray<HTMLElement>('.reveal-on-scroll').forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const handleProjectLabLaunch = (project: ProjectItem) => {
    if (project.labMode) {
      setLabMode(project.labMode);
      const labEl = document.getElementById('webgl-lab');
      labEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleTerminalLabLaunch = (mode: LabMode) => {
    setLabMode(mode);
    const labEl = document.getElementById('webgl-lab');
    labEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const visibleSkillGroups =
    activeSkillFilter === 'all'
      ? SKILL_GROUPS
      : SKILL_GROUPS.filter((g) => g.id === activeSkillFilter);

  const skillIcon = (id: string) => {
    switch (id) {
      case 'programming':
        return <Terminal className="w-4 h-4 text-cyan-400" />;
      case 'web':
        return <Layers className="w-4 h-4 text-teal-400" />;
      case 'aiml':
        return <Cpu className="w-4 h-4 text-indigo-400" />;
      case 'databases':
        return <Database className="w-4 h-4 text-amber-400" />;
      case 'tools':
        return <Wrench className="w-4 h-4 text-sky-400" />;
      default:
        return <Box className="w-4 h-4 text-pink-400" />;
    }
  };

  return (
    <div ref={rootRef} className="relative min-h-screen text-slate-100 hud-grid-bg">
      {/* Top Scroll Progress Hairline */}
      <div
        ref={progressBarRef}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-[60] origin-left scale-x-0 bg-gradient-to-r from-cyan-400 via-indigo-400 to-amber-400 no-print"
      />

      {/* Boot Shader Preloader */}
      <Preloader />

      {/* Persistent Full-Viewport WebGL2 Shader Stage */}
      <WebGLStage quality={quality} theme={theme} onTelemetry={handleTelemetry} />

      {/* Mouse Spotlight & Ring */}
      <CustomCursor />

      {/* Architectural Chapter Progress Rail */}
      <ChapterRail />

      {/* Interactive CV Terminal (Ctrl+K) */}
      <CommandTerminal
        open={terminalOpen}
        onClose={() => setTerminalOpen(false)}
        onSelectTheme={setTheme}
        onLaunchLab={handleTerminalLabLaunch}
        onDownloadCV={handleDownloadCV}
      />

      {/* Final CV Preview & PDF Download Modal */}
      <CVModal open={cvModalOpen} onClose={() => setCvModalOpen(false)} />

      {/* Floating Glass HUD Navigation */}
      <Navbar
        quality={quality}
        onToggleQuality={() => setQuality((q) => (q === 'ultra' ? 'balanced' : 'ultra'))}
        theme={theme}
        onSelectTheme={setTheme}
        onOpenTerminal={() => setTerminalOpen(true)}
        onDownloadCV={handleDownloadCV}
        telemetry={telemetry}
      />

      <main className="relative z-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-28 pb-16 space-y-24 sm:space-y-32">
        {/* ================================================================ */}
        {/* 01 / HERO SECTION                                                */}
        {/* ================================================================ */}
        <section id="hero" className="min-h-[82vh] flex items-center py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center w-full">
            {/* Left Editorial Intro */}
            <div className="lg:col-span-7 space-y-6 hero-scroll-parallax">
              <div className="hero-reveal flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-panel text-xs font-mono text-cyan-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  B.E. CSE (AI &amp; ML) • Chitkara University • Class of 2029
                </span>
              </div>

              <div className="hero-reveal space-y-3">
                <p className="font-mono text-xs sm:text-sm uppercase tracking-[0.22em] text-slate-400">
                  Creative Technologist &amp; AI/ML Engineer
                </p>
                <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.02]">
                  <span className="text-gradient-hero">IKJOT SINGH</span>
                </h1>
                <p className="text-base sm:text-lg text-cyan-100/90 font-medium max-w-2xl">
                  {PROFILE.role}
                </p>
              </div>

              <p className="hero-reveal text-slate-300/90 text-base sm:text-lg leading-relaxed max-w-xl">
                {PROFILE.tagline}
              </p>

              {/* Quick Metrics Strip */}
              <div className="hero-reveal grid grid-cols-3 gap-3 max-w-lg pt-1">
                <div className="glass-panel rounded-2xl p-3.5">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    CGPA
                  </div>
                  <div className="font-display text-2xl font-bold text-amber-300 mt-0.5">
                    {PROFILE.education.cgpa}
                    <span className="text-xs font-normal text-slate-400">
                      /{PROFILE.education.cgpaScale}
                    </span>
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-3.5">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    Semester
                  </div>
                  <div className="font-display text-2xl font-bold text-cyan-300 mt-0.5">
                    3rd
                    <span className="text-xs font-normal text-slate-400"> / 2029</span>
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-3.5">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    3D Labs
                  </div>
                  <div className="font-display text-2xl font-bold text-indigo-300 mt-0.5">
                    4
                    <span className="text-xs font-normal text-slate-400"> Live</span>
                  </div>
                </div>
              </div>

              {/* Magnetic Action CTAs */}
              <div className="hero-reveal flex flex-wrap items-center gap-3 pt-2">
                <MagneticButton>
                  <a
                    href="#projects"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-semibold text-sm shadow-lg shadow-cyan-500/25 hover:brightness-110 transition"
                  >
                    Explore Projects &amp; 3D Lab
                    <ArrowDownRight className="w-4 h-4" />
                  </a>
                </MagneticButton>

                <MagneticButton strength={0.2}>
                  <button
                    type="button"
                    onClick={() => setTerminalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl glass-panel glass-panel-hover text-sm font-mono text-emerald-300 cursor-pointer"
                  >
                    <Terminal className="w-4 h-4" />
                    Open CLI
                  </button>
                </MagneticButton>

                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl glass-panel glass-panel-hover text-sm font-medium text-slate-200"
                >
                  <GitHubIcon className="w-4 h-4 text-cyan-300" />
                  GitHub
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>

                <a
                  href={PROFILE.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl glass-panel glass-panel-hover text-sm font-medium text-slate-200"
                >
                  <LinkedInIcon className="w-4 h-4 text-indigo-300" />
                  LinkedIn
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                </a>
                <button
                  type="button"
                  onClick={handleDownloadCV}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl glass-panel glass-panel-hover text-sm font-medium text-amber-200 border border-amber-400/30 cursor-pointer no-print"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  Download CV
                </button>
              </div>
            </div>

            {/* Right 3D Interactive Portrait Card */}
            <div className="lg:col-span-5 hero-reveal portrait-scroll-parallax">
              <PortraitShowcase />
            </div>
          </div>
        </section>

        {/* Scroll-linked visual cue */}
        <div className="flex items-center justify-center gap-3 -mt-12 text-[11px] font-mono uppercase tracking-[0.26em] text-slate-500 no-print">
          <span className="h-px w-10 bg-gradient-to-r from-transparent to-cyan-400/50" />
          <span className="inline-block scroll-spin-emblem text-cyan-400">✦</span>
          <span>Scroll to traverse 3D space</span>
          <span className="h-px w-10 bg-gradient-to-l from-transparent to-cyan-400/50" />
        </div>
      </main>

      {/* Full-bleed Kinetic Capabilities Marquee */}
      <div className="relative z-20">
        <TechMarquee />
      </div>

      <main className="relative z-20 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-24 pb-20 space-y-28 sm:space-y-36">
        {/* ================================================================ */}
        {/* 02 / ABOUT, EDUCATION & INTERESTS                                */}
        {/* ================================================================ */}
        <section id="about" className="space-y-8">
          <div className="scroll-glide-header flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.24em] text-cyan-400">
                02 / Profile &amp; Academics
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">
                Engineering Intelligence &amp; Practical Systems
              </h2>
            </div>
            <p className="text-xs font-mono text-slate-400 max-w-xs">
              Focused on independent software engineering, computer vision, and agentic pipelines.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Education Card */}
            <div className="reveal-on-scroll lg:col-span-7 glass-panel glass-panel-hover rounded-3xl p-6 sm:p-8 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-cyan-400/10 border border-cyan-400/25 text-xs font-mono text-cyan-300">
                    <GraduationCap className="w-4 h-4" />
                    Education
                  </div>
                  <span className="font-mono text-xs text-slate-400">
                    {PROFILE.education.graduation}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold text-slate-100">
                    {PROFILE.education.institution}
                  </h3>
                  <p className="text-cyan-200/90 font-medium mt-1">
                    {PROFILE.education.degree}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <span className="px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/70 text-xs font-mono text-slate-300">
                    {PROFILE.education.semester}
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-xs font-mono text-amber-200 font-semibold">
                    CGPA: {PROFILE.education.cgpa} / {PROFILE.education.cgpaScale}
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-800/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                    <Briefcase className="w-3.5 h-3.5" />
                    {PROFILE.experience.title}
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 font-mono text-[10px] text-emerald-300">
                    {PROFILE.experience.period}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {PROFILE.experience.bullets.map((b) => (
                    <li
                      key={b}
                      className="flex items-start gap-2 text-xs sm:text-sm text-slate-300 leading-relaxed"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-1" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Technical Interests Cards */}
            <div className="reveal-on-scroll lg:col-span-5 flex flex-col gap-4">
              {PROFILE.interests.map((interest) => (
                <div
                  key={interest.title}
                  className="glass-panel glass-panel-hover rounded-2xl p-5 flex items-start gap-4"
                >
                  <div className="mt-0.5 p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-400/25 text-indigo-300 shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-display font-semibold text-sm sm:text-base text-slate-100">
                        {interest.title}
                      </h4>
                      <span className="px-2 py-0.5 rounded-md bg-slate-800/80 font-mono text-[10px] text-cyan-300">
                        {interest.tag}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                      {interest.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 03 / SELECTED PROJECTS + INTERACTIVE 3D WEBGL LAB                */}
        {/* ================================================================ */}
        <section id="projects" className="space-y-10">
          <div className="scroll-glide-header flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.24em] text-cyan-400">
                03 / Selected Projects &amp; 3D Simulation
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">
                Built From First Principles
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md">
              Explore 4 interactive WebGL 3D simulations — Rubik&apos;s Solver, Wiki Path Graph, Video Pipeline &amp; Cloth Try-On Mesh.
            </p>
          </div>

          {/* Interactive 3D Lab */}
          <div id="webgl-lab" className="reveal-on-scroll">
            <ProjectLab3D mode={labMode} onModeChange={setLabMode} />
          </div>

          {/* 5 CV Project Cards with System Architecture Blueprint Strips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PROJECTS.map((project, idx) => (
              <article
                key={project.id}
                className={`reveal-on-scroll glass-panel glass-panel-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between ${
                  idx === 4 ? 'md:col-span-2' : ''
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700/80 text-slate-300">
                        {project.index}
                      </span>
                      <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        {project.category}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono ${
                        project.status === 'In Progress'
                          ? 'bg-purple-500/15 text-purple-200 border border-purple-400/35'
                          : 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/30'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          project.status === 'In Progress'
                            ? 'bg-purple-400 animate-pulse'
                            : 'bg-emerald-400'
                        }`}
                      />
                      {project.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-100">
                      {project.title}
                    </h3>
                    <p className="text-xs font-mono text-cyan-300/90 mt-1">
                      {project.subtitle}
                    </p>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    {project.description}
                  </p>

                  {/* Architecture Flow Blueprint Strip */}
                  <div className="rounded-2xl bg-slate-950/60 border border-slate-800/80 p-3">
                    <div className="font-mono text-[10px] uppercase tracking-widest text-slate-500 mb-2">
                      Architecture Flow
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {project.architecture.map((step, sIdx) => (
                        <div key={step} className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700/70 font-mono text-[11px] text-cyan-200/90">
                            {step}
                          </span>
                          {sIdx < project.architecture.length - 1 && (
                            <ArrowRight className="w-3 h-3 text-slate-600" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <ul className="space-y-1.5">
                    {project.highlights.map((h) => (
                      <li
                        key={h}
                        className="flex items-start gap-2 text-xs sm:text-sm text-slate-400"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {project.tech.map((t) => (
                      <span
                        key={t}
                        className="px-2.5 py-1 rounded-lg bg-slate-900/75 border border-slate-800 text-[11px] font-mono text-slate-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  {project.labMode && (
                    <button
                      type="button"
                      onClick={() => handleProjectLabLaunch(project)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-400/35 text-xs font-mono text-cyan-200 transition cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Launch in 3D Lab
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 04 / TECHNICAL SKILLS CONSTELLATION                              */}
        {/* ================================================================ */}
        <section id="skills" className="space-y-8">
          <div className="scroll-glide-header flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-[0.24em] text-cyan-400">
                04 / Technical Arsenal
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">
                Languages, AI, Databases &amp; 3D
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveSkillFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono transition cursor-pointer ${
                  activeSkillFilter === 'all'
                    ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                    : 'glass-panel text-slate-400 hover:text-slate-200'
                }`}
              >
                All ({SKILL_GROUPS.length})
              </button>
              {SKILL_GROUPS.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => setActiveSkillFilter(grp.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono transition cursor-pointer ${
                    activeSkillFilter === grp.id
                      ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                      : 'glass-panel text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {grp.title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleSkillGroups.map((group) => (
              <div
                key={group.id}
                className="reveal-on-scroll glass-panel glass-panel-hover rounded-3xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                      {skillIcon(group.id)}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-base text-slate-100">
                        {group.title}
                      </h3>
                      <p className="font-mono text-[11px] text-slate-400">
                        {group.badge}
                      </p>
                    </div>
                  </div>
                  <Code2 className="w-4 h-4 text-slate-600" />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {group.items.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1.5 rounded-xl bg-slate-950/75 border border-slate-800/90 hover:border-cyan-400/40 text-xs font-medium text-slate-200 transition"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ================================================================ */}
        {/* 05 / CONTACT & COLLABORATION                                     */}
        {/* ================================================================ */}
        <section id="contact" className="reveal-on-scroll">
          <div className="glass-panel rounded-[2rem] p-7 sm:p-10 relative overflow-hidden">
            <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
            <div className="absolute -left-24 -bottom-24 w-72 h-72 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />

            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <span className="font-mono text-xs uppercase tracking-[0.24em] text-cyan-400">
                  05 / Get In Touch
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-100">
                  Let&apos;s Build Something Intelligent Together
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  Always excited to collaborate on AI/ML pipelines, computer vision systems,
                  MCP agent workflows, or challenging software engineering internships.
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <MagneticButton>
                    <a
                      href={`mailto:${PROFILE.email}`}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-semibold text-sm shadow-lg shadow-cyan-500/20 hover:brightness-110 transition"
                    >
                      <Mail className="w-4 h-4" />
                      Send Email
                    </a>
                  </MagneticButton>
                  <button
                    type="button"
                    onClick={handleDownloadCV}
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-sm font-medium text-amber-200 transition cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-amber-300" />
                    Download CV
                  </button>
                  <a
                    href={PROFILE.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-sm font-medium text-slate-200 transition"
                  >
                    <LinkedInIcon className="w-4 h-4 text-indigo-300" />
                    LinkedIn
                  </a>
                  <a
                    href={PROFILE.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-sm font-medium text-slate-200 transition"
                  >
                    <GitHubIcon className="w-4 h-4 text-cyan-300" />
                    GitHub
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3">
                <button
                  type="button"
                  onClick={() => copyText(PROFILE.email, 'email')}
                  className="w-full text-left p-4 rounded-2xl bg-slate-950/70 hover:bg-slate-900/85 border border-slate-800 hover:border-cyan-400/40 transition flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-xl bg-cyan-500/15 text-cyan-300 shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        Email
                      </div>
                      <div className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                        {PROFILE.email}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-cyan-300 shrink-0">
                    {copiedField === 'email' ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => copyText(PROFILE.phone, 'phone')}
                  className="w-full text-left p-4 rounded-2xl bg-slate-950/70 hover:bg-slate-900/85 border border-slate-800 hover:border-cyan-400/40 transition flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-300 shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        Phone
                      </div>
                      <div className="text-xs sm:text-sm font-medium text-slate-100">
                        {PROFILE.phone}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-indigo-300 shrink-0">
                    {copiedField === 'phone' ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-20 border-t border-slate-800/70 bg-slate-950/60 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p className="font-mono">
            © {CURRENT_YEAR} Ikjot Singh • B.E. CSE (AI &amp; ML), Chitkara University
          </p>
          <p className="font-mono text-[11px] text-slate-500">
            WebGL2 + Custom GLSL Shaders ({telemetry.particles} particles) • Press Ctrl+K for CLI
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
