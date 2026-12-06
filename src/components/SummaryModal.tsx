import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Github, Instagram, Linkedin, Mail, Printer, X } from 'lucide-react';
import type { PortfolioState } from '../data/portfolio';

interface SummaryModalProps {
  open: boolean;
  portfolio: PortfolioState;
  onClose: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({ open, portfolio, onClose }) => {
  const { profile, latestFeed, projects, skillGroups } = portfolio;

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="summary-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-[#070B12] border border-white/20 text-[#F1F5F9]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-4 border-b border-white/15">
              <span className="font-mono-tabular text-xs text-[#F87171]">
                Portfolio Overview · 15-Second Brief
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#CBD5E1] hover:text-white border border-white/15 hover:border-white/40 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#EF4444]" />
                  <span>Print Brief</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close summary"
                  className="p-2 text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-8 space-y-6">
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={profile.portraitImage}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-cover border border-[#EF4444]/60 shrink-0"
                />
                <div className="min-w-0">
                  <h2
                    id="summary-modal-title"
                    className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#EF4444] break-words"
                  >
                    {profile.name}
                  </h2>
                  <p className="mt-0.5 text-xs font-mono-tabular text-[#CBD5E1] break-words">{profile.role}</p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#CBD5E1]">{profile.shortBio}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/15">
                <div className="min-w-0">
                  <div className="text-xs font-mono-tabular text-[#F87171] mb-2">
                    Recent Events &amp; Hackathons
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#CBD5E1]">
                    {latestFeed.slice(0, 6).map((e) => (
                      <li key={e.id || e.index} className="break-words">
                        <span className="text-[#F1F5F9] font-medium">{e.title}</span> — {e.tag}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="min-w-0">
                  <div className="text-xs font-mono-tabular text-[#F87171] mb-2">
                    {projects.length} GitHub Repositories
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#CBD5E1]">
                    {projects.slice(0, 6).map((p) => (
                      <li key={p.id}>
                        <span className="text-[#F1F5F9] font-medium">{p.title}</span> —{' '}
                        {p.stack.slice(0, 2).join(', ')}
                      </li>
                    ))}
                    {projects.length > 6 && (
                      <li className="text-[#94A3B8] font-mono-tabular pt-0.5">
                        +{projects.length - 6} more repositories in catalog
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="pt-4 border-t border-white/15">
                <div className="text-xs font-mono-tabular text-[#64748B] mb-2">Core Stack</div>
                <p className="text-xs font-mono-tabular leading-relaxed text-[#CBD5E1]">
                  {skillGroups.flatMap((g) => g.items.slice(0, 3)).join(' · ')}
                </p>
              </div>

              <div className="pt-4 border-t border-white/15 flex flex-wrap items-center gap-4 text-xs font-mono-tabular">
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex items-center gap-1.5 text-[#F1F5F9] hover:underline"
                >
                  <Mail className="w-3.5 h-3.5 text-[#EF4444]" />
                  <span>{profile.email}</span>
                </a>
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-white"
                >
                  <Github className="w-3.5 h-3.5" />
                  <span>GitHub</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-white"
                >
                  <Linkedin className="w-3.5 h-3.5" />
                  <span>LinkedIn</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
                <a
                  href={profile.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-white"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  <span>Instagram</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
