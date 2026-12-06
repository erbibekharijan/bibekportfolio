import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Play,
} from 'lucide-react';
import type { ProjectCategory, ProjectItem } from '../data/portfolio';
import { SpotlightCard } from './SpotlightCard';

interface ProjectsShowcaseProps {
  projects: ProjectItem[];
  counts: {
    all: number;
    vision: number;
    web: number;
  };
  filter: ProjectCategory;
  onFilterChange: (next: ProjectCategory) => void;
  onOpenModal: (project: ProjectItem, startWithVisual?: boolean) => void;
  onSoundHover?: () => void;
  onSoundClick?: () => void;
}

const SLIDE_VARIANTS = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 48 : -48,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -48 : 48,
    opacity: 0,
  }),
};

export const ProjectsShowcase: React.FC<ProjectsShowcaseProps> = ({
  projects,
  counts,
  filter,
  onFilterChange,
  onOpenModal,
  onSoundHover,
  onSoundClick,
}) => {
  const [[index, direction], setSlide] = React.useState<[number, number]>([0, 0]);
  const [imgFailedMap, setImgFailedMap] = React.useState<Record<string, boolean>>({});

  // Reset slide index cleanly when category filter changes
  React.useEffect(() => {
    setSlide([0, 0]);
  }, [filter, projects.length]);

  const count = projects.length;
  const safeIndex = count > 0 ? ((index % count) + count) % count : 0;
  const activeProject = projects[safeIndex];
  const prevProject = count > 1 ? projects[(safeIndex - 1 + count) % count] : null;
  const nextProject = count > 1 ? projects[(safeIndex + 1) % count] : null;

  const paginate = React.useCallback(
    (delta: number) => {
      if (count <= 1) return;
      onSoundClick?.();
      setSlide(([prev]) => [(prev + delta + count) % count, delta]);
    },
    [count, onSoundClick],
  );

  const jumpTo = (targetIdx: number) => {
    if (targetIdx === safeIndex || count === 0) return;
    onSoundClick?.();
    setSlide([targetIdx, targetIdx > safeIndex ? 1 : -1]);
  };

  if (!activeProject) return null;

  return (
    <div>
      {/* Header + Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="font-mono-tabular text-xs text-[#F87171]">02 · Selected Work</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9]">
            Featured Projects
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#94A3B8]">
            Swipe or step through the carousel to explore projects and launch live interactive demos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 border border-white/15 bg-[#070B12] self-start md:self-auto">
          {(
            [
              ['all', `All (${counts.all})`],
              ['vision', `AI & Vision (${counts.vision})`],
              ['web', `Web & Full-Stack (${counts.web})`],
            ] as Array<[ProjectCategory, string]>
          ).map(([key, label]) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onSoundClick?.();
                  onFilterChange(key);
                }}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#EF4444] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Carousel Stage */}
      <div className="relative">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={activeProject.id}
            custom={direction}
            variants={SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            drag={count > 1 ? 'x' : false}
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragEnd={(_, info) => {
              if (info.offset.x < -55 || info.velocity.x < -300) {
                paginate(1);
              } else if (info.offset.x > 55 || info.velocity.x > 300) {
                paginate(-1);
              }
            }}
          >
            <SpotlightCard onMouseEnter={onSoundHover}>
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Visual Frame */}
                <div
                  onClick={() => onOpenModal(activeProject, true)}
                  className="lg:col-span-7 relative aspect-video lg:aspect-auto lg:min-h-[410px] overflow-hidden bg-[#0A101B] border-b lg:border-b-0 lg:border-r border-white/15 cursor-pointer group"
                >
                  {!imgFailedMap[activeProject.id] ? (
                    <img
                      src={activeProject.image}
                      alt={`${activeProject.title} project preview`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgFailedMap((prev) => ({ ...prev, [activeProject.id]: true }))
                      }
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#04060A] p-8">
                      <span className="font-mono-tabular text-xs text-[#EF4444]">
                        {activeProject.index}
                      </span>
                      <span className="mt-2 font-display text-2xl font-semibold text-[#F1F5F9]">
                        {activeProject.title}
                      </span>
                    </div>
                  )}

                  {/* Measured Bottom Scrim */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#04060A]/90 via-[#04060A]/40 to-transparent"
                  />

                  <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between gap-3">
                    <span className="font-mono-tabular text-xs text-[#F1F5F9]">
                      <span className="text-[#EF4444] font-semibold">{activeProject.index}</span>
                      {' / '}
                      {String(count).padStart(2, '0')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#EF4444] group-hover:bg-[#DC2626] transition-colors">
                      <Play className="w-3 h-3" />
                      <span>Run Live Demo</span>
                    </span>
                  </div>
                </div>

                {/* Details Panel */}
                <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                      <span>
                        <span className="text-[#EF4444] font-medium">{activeProject.index}</span>
                        <span className="text-[#94A3B8]"> · {activeProject.category}</span>
                      </span>
                      <span className="text-[#94A3B8]">{activeProject.year}</span>
                    </div>

                    <h3 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F1F5F9]">
                      {activeProject.title}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[#CBD5E1]">
                      {activeProject.subtitle}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-[#94A3B8]">
                      {activeProject.description}
                    </p>

                    <ul className="mt-5 pt-4 border-t border-white/10 space-y-2">
                      {activeProject.highlights.map((h) => (
                        <li key={h} className="text-xs leading-relaxed text-[#CBD5E1] flex gap-2">
                          <span className="text-[#EF4444] select-none">·</span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-5 border-t border-white/10">
                    <div className="text-xs font-mono-tabular text-[#94A3B8]">
                      {activeProject.stack.join(' · ')}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => onOpenModal(activeProject, true)}
                        className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#EF4444] hover:bg-[#DC2626] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Run Visual</span>
                      </motion.button>

                      <a
                        href={activeProject.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold text-[#04060A] bg-[#E2E8F0] hover:bg-white transition-colors whitespace-nowrap shrink-0"
                      >
                        <Github className="w-3.5 h-3.5" />
                        <span>GitHub</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>

                      {activeProject.liveUrl && (
                        <a
                          href={activeProject.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 text-xs font-medium text-[#F1F5F9] border border-white/20 hover:border-white/50 transition-colors whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Live</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </motion.div>
        </AnimatePresence>

        {/* Carousel Navigation Bar: Prev / Slide Selector Strip / Next */}
        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {/* Numbered Slide Quick Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {projects.map((proj, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => jumpTo(idx)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-mono-tabular border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'border-[#EF4444] bg-[#EF4444]/15 text-white font-semibold'
                      : 'border-white/15 bg-[#06090F] text-[#94A3B8] hover:text-white hover:border-white/35'
                  }`}
                >
                  <span className={active ? 'text-[#EF4444]' : 'text-[#64748B]'}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>{' '}
                  {proj.title.split(' ')[0]}
                </button>
              );
            })}
          </div>

          {/* Prev / Next Arrows with Neighbor Previews */}
          {count > 1 && (
            <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => paginate(-1)}
                aria-label={`Previous project: ${prevProject?.title ?? ''}`}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white border border-white/20 hover:border-[#EF4444] bg-[#070B12] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4 text-[#EF4444]" />
                <span className="hidden sm:inline">{prevProject?.title.split(' ')[0]}</span>
                <span className="sm:hidden">Prev</span>
              </button>

              <button
                type="button"
                onClick={() => paginate(1)}
                aria-label={`Next project: ${nextProject?.title ?? ''}`}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white border border-white/20 hover:border-[#EF4444] bg-[#070B12] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="hidden sm:inline">{nextProject?.title.split(' ')[0]}</span>
                <span className="sm:hidden">Next</span>
                <ChevronRight className="w-4 h-4 text-[#EF4444]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
