import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, ExternalLink, Github, X } from 'lucide-react';
import type { ProjectItem } from '../data/portfolio';
import { ProjectVisualRunner } from './ProjectVisualRunner';

interface ProjectModalProps {
  project: ProjectItem | null;
  initialMode?: 'visual' | 'overview';
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  initialMode = 'visual',
  onClose,
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  const [mode, setMode] = React.useState<'visual' | 'overview'>(initialMode);

  React.useEffect(() => {
    setImgFailed(false);
    setMode(initialMode);
  }, [project?.id, initialMode]);

  React.useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key={project.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto bg-[#070B12] border border-white/20 text-[#F1F5F9]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-white/15">
              <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#94A3B8] min-w-0 flex-1">
                <span className="text-[#EF4444] font-medium shrink-0">{project.index}</span>
                <span aria-hidden="true" className="shrink-0">·</span>
                <span className="truncate">{project.category}</span>
                <span aria-hidden="true" className="shrink-0">·</span>
                <span className="shrink-0">{project.year}</span>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <div className="flex items-center gap-1 p-0.5 border border-white/15 bg-[#05080F]">
                  <button
                    type="button"
                    onClick={() => setMode('visual')}
                    className={`min-h-[34px] px-2.5 sm:px-3 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      mode === 'visual'
                        ? 'bg-[#EF4444] text-white'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    Interactive Visual
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('overview')}
                    className={`min-h-[34px] px-2.5 sm:px-3 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      mode === 'overview'
                        ? 'bg-[#E2E8F0] text-[#04060A]'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    Preview Image
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close project details"
                  className="p-2 text-[#94A3B8] hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Visual Showcase Area */}
            <div className="border-b border-white/15">
              {mode === 'visual' ? (
                <div className="p-4 sm:p-6 bg-[#04060A]">
                  <ProjectVisualRunner project={project} />
                </div>
              ) : (
                <div className="relative aspect-video w-full overflow-hidden bg-[#04060A]">
                  {!imgFailed ? (
                    <img
                      src={project.image}
                      alt={`${project.title} visual showcase`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className={`w-full h-full ${
                        project.image.startsWith('/generated/') ||
                        project.image.startsWith('data:image/svg+xml')
                          ? 'object-contain bg-[#04060A]'
                          : 'object-cover'
                      }`}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#04060A] p-6 text-center">
                      <span className="font-mono-tabular text-xs text-[#EF4444]">{project.index}</span>
                      <span className="mt-1 font-display text-xl font-semibold text-[#F1F5F9]">
                        {project.title}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Body */}
            <div className="p-5 sm:p-8">
              <h3
                id="project-modal-title"
                className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F1F5F9]"
              >
                {project.title}
              </h3>
              <p className="mt-1 text-sm font-medium text-[#CBD5E1]">{project.subtitle}</p>
              <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-[#94A3B8]">
                {project.description}
              </p>

              <div className="mt-6 pt-5 border-t border-white/15">
                <div className="text-xs font-mono-tabular text-[#64748B] mb-3">
                  Key Engineering Details
                </div>
                <ul className="space-y-2">
                  {project.highlights.map((item) => (
                    <li key={item} className="text-sm text-[#CBD5E1] flex gap-2.5">
                      <span className="text-[#EF4444] select-none">·</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs font-mono-tabular text-[#94A3B8]">
                  {project.stack.join(' · ')}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold text-[#04060A] bg-[#E2E8F0] hover:bg-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub Repository</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>

                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-medium text-[#F1F5F9] border border-white/20 hover:border-white/50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Live Deployment</span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
