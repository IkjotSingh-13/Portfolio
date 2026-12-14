import React, { useEffect, useRef, useState } from 'react';
import { Terminal, X } from 'lucide-react';
import { PROFILE, PROJECTS, SKILL_GROUPS } from '../data/cv';
import type { ShaderTheme } from './WebGLStage';
import type { LabMode } from './ProjectLab3D';

interface CommandTerminalProps {
  open: boolean;
  onClose: () => void;
  onSelectTheme: (theme: ShaderTheme) => void;
  onLaunchLab: (mode: LabMode) => void;
  onDownloadCV: () => void;
}

interface LogEntry {
  cmd: string;
  lines: string[];
}

const QUICK_COMMANDS = ['whoami', 'education', 'projects', 'skills', 'cv', 'lab cube', 'contact'];

export const CommandTerminal: React.FC<CommandTerminalProps> = ({
  open,
  onClose,
  onSelectTheme,
  onLaunchLab,
  onDownloadCV,
}) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<LogEntry[]>([
    {
      cmd: 'boot --ikjot-cv',
      lines: [
        'Ikjot Singh Interactive CV Shell v2.0',
        'Type "help" or click a quick command below to explore CV data, switch WebGL themes, or launch 3D Lab scenes.',
      ],
    },
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  const execute = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    let lines: string[] = [];

    if (lower === 'help') {
      lines = [
        'Commands: whoami | education | projects | skills | interests | contact | cv | clear',
        'WebGL Controls: theme cyan | theme amber | theme violet',
        '3D Lab Launch: lab cube | lab wiki | lab pipeline | lab cloth',
      ];
    } else if (lower === 'cv' || lower === 'download') {
      onDownloadCV();
      onClose();
      return;
    } else if (lower === 'clear') {
      setHistory([]);
      setInput('');
      return;
    } else if (lower === 'whoami') {
      lines = [
        `${PROFILE.name} — ${PROFILE.role}`,
        PROFILE.location,
        PROFILE.summary,
        `Experience: ${PROFILE.experience.title} (${PROFILE.experience.period})`,
      ];
    } else if (lower === 'education') {
      lines = [
        `${PROFILE.education.institution}`,
        `${PROFILE.education.degree}`,
        `${PROFILE.education.semester} | ${PROFILE.education.graduation} | CGPA: ${PROFILE.education.cgpa}/${PROFILE.education.cgpaScale}`,
      ];
    } else if (lower === 'projects') {
      lines = PROJECTS.map((p) => `[${p.index}] ${p.title} (${p.status}) — ${p.tech.join(', ')}`);
    } else if (lower === 'skills') {
      lines = SKILL_GROUPS.map((g) => `${g.title}: ${g.items.join(', ')}`);
    } else if (lower === 'interests') {
      lines = PROFILE.interests.map((i) => `• ${i.title}: ${i.description}`);
    } else if (lower === 'contact') {
      lines = [
        `Email: ${PROFILE.email}`,
        `Phone: ${PROFILE.phone}`,
        `GitHub: ${PROFILE.github}`,
        `LinkedIn: ${PROFILE.linkedin}`,
      ];
    } else if (lower.startsWith('theme ')) {
      const arg = lower.replace('theme ', '').trim();
      if (arg === 'cyan' || arg === 'amber' || arg === 'violet') {
        onSelectTheme(arg);
        lines = [`WebGL Shader Theme switched to "${arg}".`];
      } else {
        lines = ['Unknown theme. Use: theme cyan | theme amber | theme violet'];
      }
    } else if (lower.startsWith('lab ')) {
      const arg = lower.replace('lab ', '').trim();
      if (arg === 'cube' || arg === 'wiki' || arg === 'pipeline' || arg === 'cloth') {
        onLaunchLab(arg);
        onClose();
        return;
      }
      lines = ['Unknown 3D Lab mode. Use: lab cube | lab wiki | lab pipeline | lab cloth'];
    } else {
      lines = [`Command not found: "${trimmed}". Try "help", "projects", "skills", or "theme amber".`];
    }

    setHistory((prev) => [...prev, { cmd: trimmed, lines }]);
    setInput('');
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Interactive CV Terminal"
    >
      <div
        className="w-full max-w-2xl glass-panel rounded-3xl overflow-hidden shadow-2xl border border-cyan-400/30"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <span className="font-mono text-xs text-slate-200">
              ikjot@portfolio:~ — Interactive CV Terminal
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close terminal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          ref={scrollRef}
          className="h-72 overflow-y-auto p-5 space-y-4 font-mono text-xs bg-[#03060f]/90"
        >
          {history.map((entry, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="text-cyan-300">
                <span className="text-emerald-400">➜</span> {entry.cmd}
              </div>
              <div className="pl-4 space-y-1 text-slate-300 leading-relaxed">
                {entry.lines.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Command Pills */}
        <div className="px-5 py-2.5 bg-slate-950/75 border-t border-slate-800/80 flex flex-wrap gap-1.5">
          {QUICK_COMMANDS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => execute(q)}
              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-cyan-500/20 border border-slate-800 hover:border-cyan-400/40 font-mono text-[11px] text-slate-300 hover:text-cyan-200 transition cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            execute(input);
          }}
          className="px-5 py-3 bg-slate-950 flex items-center gap-2 border-t border-slate-800"
        >
          <span className="font-mono text-xs text-emerald-400">➜</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Type a command (e.g., "projects", "theme amber", "lab cloth")...'
            className="flex-1 bg-transparent text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/35 font-mono text-[11px] text-cyan-200 cursor-pointer"
          >
            Run
          </button>
        </form>
      </div>
    </div>
  );
};
