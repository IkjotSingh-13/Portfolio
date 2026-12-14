import React, { useEffect } from 'react';
import { Download, ExternalLink, FileText, X } from 'lucide-react';
import { PROFILE } from '../data/cv';

interface CVModalProps {
  open: boolean;
  onClose: () => void;
}

export const CVModal: React.FC<CVModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Ikjot Singh Final CV Preview"
    >
      <div
        className="w-full max-w-4xl h-[88vh] glass-panel rounded-3xl overflow-hidden flex flex-col border border-cyan-400/30 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-slate-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-300">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="font-display font-semibold text-sm text-slate-100">
                {PROFILE.cvPdfName}
              </div>
              <div className="font-mono text-[11px] text-slate-400">
                Ikjot Singh • AI/ML Intern | Computer Science &amp; Engineering
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={PROFILE.cvPdfPath}
              download={PROFILE.cvPdfName}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 text-slate-950 font-semibold text-xs hover:brightness-110 transition"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </a>
            <a
              href={PROFILE.cvPdfPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-cyan-300" />
              Open Tab
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer"
              aria-label="Close CV preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Embedded Real PDF Document */}
        <div className="flex-1 bg-slate-900/90 relative">
          <iframe
            src={`${PROFILE.cvPdfPath}#view=FitH`}
            title="Ikjot Singh Final CV PDF"
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
};
