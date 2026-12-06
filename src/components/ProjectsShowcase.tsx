import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  LayoutGrid,
  Layers,
  Play,
  Search,
  Star,
  X,
} from 'lucide-react';
import type { ProjectCategory, ProjectItem } from '../data/portfolio';
import { SpotlightCard } from './SpotlightCard';

interface ProjectsShowcaseProps {
  projects: ProjectItem[];
  counts: {
    all: number;
    featured: number;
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

const CATALOG_PAGE_SIZE = 6;

function isSvgCover(src: string): boolean {
  return src.startsWith('/generated/') || src.startsWith('data:image/svg+xml');
}

function buildWindowedIndices(total: number, active: number): Array<number | 'ellipsis-left' | 'ellipsis-right'> {
  if (total <= 6) {
    return Array.from({ length: total }, (_, i) => i);
  }
  const result: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [0];
  const start = Math.max(1, active - 1);
  const end = Math.min(total - 2, active + 1);

  if (start > 1) result.push('ellipsis-left');
  for (let i = start; i <= end; i += 1) {
    result.push(i);
  }
  if (end < total - 2) result.push('ellipsis-right');
  result.push(total - 1);
  return result;
}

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
  const [viewMode, setViewMode] = React.useState<'stage' | 'catalog'>(() =>
    counts.all > 6 ? 'catalog' : 'stage',
  );
  const [userPickedMode, setUserPickedMode] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [catalogPage, setCatalogPage] = React.useState(0);

  // Automatically default to paginated Catalog when fetched portfolio has >6 projects
  React.useEffect(() => {
    if (!userPickedMode) {
      setViewMode(counts.all > 6 ? 'catalog' : 'stage');
    }
  }, [counts.all, userPickedMode]);

  // Reset slide index and page cleanly when category filter or search changes
  React.useEffect(() => {
    setSlide([0, 0]);
    setCatalogPage(0);
  }, [filter, projects.length]);

  React.useEffect(() => {
    setCatalogPage(0);
  }, [searchQuery]);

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

  const searchedCatalogProjects = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.stack.some((s) => s.toLowerCase().includes(q)),
    );
  }, [projects, searchQuery]);

  const totalCatalogPages = Math.max(1, Math.ceil(searchedCatalogProjects.length / CATALOG_PAGE_SIZE));
  const safeCatalogPage = Math.min(catalogPage, totalCatalogPages - 1);
  const pagedCatalogProjects = searchedCatalogProjects.slice(
    safeCatalogPage * CATALOG_PAGE_SIZE,
    safeCatalogPage * CATALOG_PAGE_SIZE + CATALOG_PAGE_SIZE,
  );

  const filterTabs = React.useMemo(() => {
    const tabs: Array<[ProjectCategory, string]> = [['all', `All (${counts.all})`]];
    if (counts.featured > 0 && (counts.all > 6 || counts.featured < counts.all)) {
      tabs.push(['featured', `Featured (${counts.featured})`]);
    }
    tabs.push(['vision', `AI & Vision (${counts.vision})`]);
    tabs.push(['web', `Web & Full-Stack (${counts.web})`]);
    return tabs;
  }, [counts]);

  const windowedIndices = React.useMemo(
    () => buildWindowedIndices(count, safeIndex),
    [count, safeIndex],
  );

  if (!activeProject) return null;

  return (
    <div>
      {/* Header + Filter & View Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div>
          <p className="font-mono-tabular text-xs text-[#F87171]">02 · Selected Work</p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9]">
            Featured Projects
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#94A3B8]">
            {viewMode === 'stage'
              ? 'Swipe or step through the stage to explore projects and launch live interactive demos.'
              : 'Browse, filter, and search across all synced repositories with paginated cards.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto max-w-full">
          <div className="flex flex-wrap items-center gap-1 p-1 border border-white/15 bg-[#070B12] max-w-full">
            {filterTabs.map(([key, label]) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onSoundClick?.();
                    onFilterChange(key);
                  }}
                  className={`min-h-[36px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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

          <div
            role="group"
            aria-label="Project layout mode"
            className="flex items-center gap-1 p-1 border border-white/15 bg-[#070B12]"
          >
            <button
              type="button"
              onClick={() => {
                onSoundClick?.();
                setUserPickedMode(true);
                setViewMode('stage');
              }}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'stage'
                  ? 'bg-[#E2E8F0] text-[#04060A] font-semibold'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Stage</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSoundClick?.();
                setUserPickedMode(true);
                setViewMode('catalog');
              }}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'catalog'
                  ? 'bg-[#E2E8F0] text-[#04060A] font-semibold'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Catalog ({count})</span>
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'stage' ? (
        /* Main Carousel Stage */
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
                    className="lg:col-span-7 min-w-0 relative aspect-video lg:aspect-auto lg:min-h-[410px] overflow-hidden bg-[#04060A] border-b lg:border-b-0 lg:border-r border-white/15 cursor-pointer group flex items-center justify-center"
                  >
                    {!imgFailedMap[activeProject.id] ? (
                      <img
                        src={activeProject.image}
                        alt={`${activeProject.title} project preview`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setImgFailedMap((prev) => ({ ...prev, [activeProject.id]: true }))
                        }
                        className={`w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
                          isSvgCover(activeProject.image)
                            ? 'object-contain bg-[#04060A]'
                            : 'object-cover'
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#04060A] p-8 text-center">
                        <span className="font-mono-tabular text-xs text-[#EF4444]">
                          {activeProject.index}
                        </span>
                        <span className="mt-2 font-display text-2xl font-semibold text-[#F1F5F9] break-words">
                          {activeProject.title}
                        </span>
                      </div>
                    )}

                    {/* Measured Bottom Scrim */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#04060A]/90 via-[#04060A]/40 to-transparent"
                    />

                    <div className="absolute bottom-3 left-3.5 right-3.5 sm:bottom-4 sm:left-5 sm:right-5 flex items-center justify-between gap-3">
                      <span className="font-mono-tabular text-xs text-[#F1F5F9]">
                        <span className="text-[#EF4444] font-semibold">{activeProject.index}</span>
                        {' / '}
                        {String(count).padStart(2, '0')}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white bg-[#EF4444] group-hover:bg-[#DC2626] transition-colors">
                        <Play className="w-3 h-3" />
                        <span>Run Live Demo</span>
                      </span>
                    </div>
                  </div>

                  {/* Details Panel */}
                  <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                        <span className="truncate">
                          <span className="text-[#EF4444] font-medium">{activeProject.index}</span>
                          <span className="text-[#94A3B8]"> · {activeProject.category}</span>
                        </span>
                        <span className="text-[#94A3B8] shrink-0">{activeProject.year}</span>
                      </div>

                      <h3 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F1F5F9] break-words">
                        {activeProject.title}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-[#CBD5E1] break-words">
                        {activeProject.subtitle}
                      </p>
                      <p className="mt-4 text-sm leading-relaxed text-[#94A3B8] line-clamp-4 break-words">
                        {activeProject.description}
                      </p>

                      <ul className="mt-5 pt-4 border-t border-white/10 space-y-2">
                        {activeProject.highlights.slice(0, 3).map((h) => (
                          <li key={h} className="text-xs leading-relaxed text-[#CBD5E1] flex gap-2">
                            <span className="text-[#EF4444] select-none shrink-0">·</span>
                            <span className="break-words">{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 pt-5 border-t border-white/10">
                      <div className="text-xs font-mono-tabular text-[#94A3B8] truncate">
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

          {/* Windowed Carousel Navigation Bar (scales cleanly to 30+ projects without wrapping walls) */}
          <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {windowedIndices.map((slot) => {
                if (typeof slot === 'string') {
                  return (
                    <span
                      key={slot}
                      className="px-2 py-1.5 text-xs font-mono-tabular text-[#64748B] select-none"
                    >
                      ···
                    </span>
                  );
                }
                const proj = projects[slot];
                if (!proj) return null;
                const active = slot === safeIndex;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => jumpTo(slot)}
                    title={proj.title}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-mono-tabular border transition-colors cursor-pointer whitespace-nowrap max-w-[155px] truncate ${
                      active
                        ? 'border-[#EF4444] bg-[#EF4444]/15 text-white font-semibold'
                        : 'border-white/15 bg-[#06090F] text-[#94A3B8] hover:text-white hover:border-white/35'
                    }`}
                  >
                    <span className={active ? 'text-[#EF4444]' : 'text-[#64748B]'}>
                      {String(slot + 1).padStart(2, '0')}
                    </span>{' '}
                    {proj.title.split(' ')[0]}
                  </button>
                );
              })}

              {count > 6 && (
                <button
                  type="button"
                  onClick={() => {
                    onSoundClick?.();
                    setUserPickedMode(true);
                    setViewMode('catalog');
                  }}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-mono-tabular border border-white/15 bg-[#070B12] text-[#CBD5E1] hover:text-white hover:border-[#EF4444] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Browse All ({count})
                </button>
              )}
            </div>

            {count > 1 && (
              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => paginate(-1)}
                  aria-label={`Previous project: ${prevProject?.title ?? ''}`}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white border border-white/20 hover:border-[#EF4444] bg-[#070B12] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4 text-[#EF4444]" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {prevProject?.title.split(' ')[0]}
                  </span>
                  <span className="sm:hidden">Prev</span>
                </button>

                <button
                  type="button"
                  onClick={() => paginate(1)}
                  aria-label={`Next project: ${nextProject?.title ?? ''}`}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white border border-white/20 hover:border-[#EF4444] bg-[#070B12] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {nextProject?.title.split(' ')[0]}
                  </span>
                  <span className="sm:hidden">Next</span>
                  <ChevronRight className="w-4 h-4 text-[#EF4444]" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Paginated Searchable Catalog Grid (scales effortlessly to 10, 20, 30+ repos) */
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects by title, stack, or domain..."
                aria-label="Search projects"
                className="w-full min-h-[40px] pl-9 pr-9 py-2 text-xs font-mono-tabular bg-[#070B12] border border-white/15 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear project search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="font-mono-tabular text-xs text-[#94A3B8]">
              Showing {pagedCatalogProjects.length} of {searchedCatalogProjects.length} projects
            </div>
          </div>

          {pagedCatalogProjects.length === 0 ? (
            <div className="p-10 border border-white/15 bg-[#06090F] text-center space-y-2">
              <div className="font-display text-base text-[#F1F5F9]">No matching repositories</div>
              <p className="text-xs text-[#94A3B8]">
                Try clearing your search or switching category filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {pagedCatalogProjects.map((proj) => {
                const originalIdx = projects.findIndex((p) => p.id === proj.id);
                return (
                  <SpotlightCard
                    key={proj.id}
                    className="flex flex-col justify-between overflow-hidden"
                    onMouseEnter={onSoundHover}
                  >
                    <div>
                      <div
                        onClick={() => onOpenModal(proj, true)}
                        className="relative aspect-video w-full overflow-hidden bg-[#04060A] border-b border-white/15 cursor-pointer group flex items-center justify-center"
                      >
                        {!imgFailedMap[proj.id] ? (
                          <img
                            src={proj.image}
                            alt={`${proj.title} preview`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImgFailedMap((prev) => ({ ...prev, [proj.id]: true }))
                            }
                            className={`w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
                              isSvgCover(proj.image)
                                ? 'object-contain bg-[#04060A]'
                                : 'object-cover'
                            }`}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#04060A] p-4 text-center">
                            <span className="font-mono-tabular text-xs text-[#EF4444]">
                              {proj.index}
                            </span>
                            <span className="mt-1 font-display text-base font-semibold text-[#F1F5F9]">
                              {proj.title}
                            </span>
                          </div>
                        )}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#04060A]/90 to-transparent"
                        />
                        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                          <span className="text-[#F1F5F9]">
                            <span className="text-[#EF4444] font-semibold">{proj.index}</span> ·{' '}
                            {proj.year}
                          </span>
                          {proj.featured && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#EF4444]/20 border border-[#EF4444]/50 text-[#FCA5A5]">
                              <Star className="w-2.5 h-2.5 fill-current" />
                              <span>Featured</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-5">
                        <div className="text-[11px] font-mono-tabular text-[#94A3B8] truncate">
                          {proj.category}
                        </div>
                        <h3 className="mt-1.5 font-display text-lg font-semibold text-[#F1F5F9] truncate">
                          {proj.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#94A3B8] line-clamp-3 break-words">
                          {proj.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-white/10 space-y-3">
                      <div className="text-[11px] font-mono-tabular text-[#94A3B8] truncate">
                        {proj.stack.slice(0, 4).join(' · ')}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenModal(proj, true)}
                          className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-semibold text-white bg-[#EF4444] hover:bg-[#DC2626] transition-colors cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Demo</span>
                        </button>
                        {originalIdx >= 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              onSoundClick?.();
                              setUserPickedMode(true);
                              setSlide([originalIdx, 1]);
                              setViewMode('stage');
                            }}
                            className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white border border-white/15 hover:border-white/40 transition-colors cursor-pointer"
                          >
                            <span>Focus</span>
                          </button>
                        )}
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white border border-white/15 hover:border-white/40 transition-colors ml-auto"
                        >
                          <Github className="w-3 h-3" />
                          <span>Code</span>
                        </a>
                      </div>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          )}

          {totalCatalogPages > 1 && (
            <div className="pt-2 flex items-center justify-between gap-3">
              <div className="font-mono-tabular text-xs text-[#94A3B8]">
                Page {safeCatalogPage + 1} of {totalCatalogPages}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeCatalogPage === 0}
                  onClick={() => {
                    onSoundClick?.();
                    setCatalogPage((p) => Math.max(0, p - 1));
                  }}
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white disabled:opacity-40 border border-white/20 bg-[#070B12] cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5 text-[#EF4444]" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={safeCatalogPage >= totalCatalogPages - 1}
                  onClick={() => {
                    onSoundClick?.();
                    setCatalogPage((p) => Math.min(totalCatalogPages - 1, p + 1));
                  }}
                  className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white disabled:opacity-40 border border-white/20 bg-[#070B12] cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#EF4444]" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
