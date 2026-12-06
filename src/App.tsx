import React from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  FileText,
  Github,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  Terminal,
  X,
} from 'lucide-react';
import { AdminModal } from './components/AdminModal';
import { BentoShowcase } from './components/BentoShowcase';
import { CommandTerminal } from './components/CommandTerminal';
import { CursorReticle } from './components/CursorReticle';
import { Magnetic } from './components/Magnetic';
import { PlatinumButton } from './components/PlatinumButton';
import { ProjectModal } from './components/ProjectModal';
import { ProjectsShowcase } from './components/ProjectsShowcase';
import { ReactiveGridBackdrop } from './components/ReactiveGridBackdrop';
import { ScrambleText } from './components/ScrambleText';
import { SpotlightCard } from './components/SpotlightCard';
import { SummaryModal } from './components/SummaryModal';
import { VisionPortrait } from './components/VisionPortrait';
import {
  DEFAULT_PORTFOLIO_STATE,
  type PortfolioState,
  type ProjectCategory,
  type ProjectItem,
  type SectionId,
} from './data/portfolio';
import { SpatialAudioEngine } from './three/audio';

const NAV_ITEMS: Array<{ id: SectionId; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'overview', label: 'Overview' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

const MARQUEE_TOP = [
  'PyTorch',
  'YOLOv8',
  'OpenCV',
  'Grad-CAM',
  'TypeScript',
  'React 19',
  'Express.js',
  'Supabase',
  'Docker',
];

const MARQUEE_BOTTOM = [
  '1st Place · Signal Odyssey',
  'Protocol X (PALS)',
  'DecodeX',
  'Unstop × Google Cloud (10/10)',
  'StarForge 2026',
  'AstraVision',
  'ParkingSystem',
  'Mentalist (68-pt)',
  'BMSIT&M Bengaluru',
];

export default function App() {
  const audioRef = React.useRef<SpatialAudioEngine | null>(null);

  const [portfolio, setPortfolio] = React.useState<PortfolioState>(DEFAULT_PORTFOLIO_STATE);
  const [activeSection, setActiveSection] = React.useState<SectionId>('home');
  const [projectFilter, setProjectFilter] = React.useState<ProjectCategory>('all');
  const [selectedProject, setSelectedProject] = React.useState<ProjectItem | null>(null);
  const [modalMode, setModalMode] = React.useState<'visual' | 'overview'>('visual');
  const [summaryOpen, setSummaryOpen] = React.useState<boolean>(false);
  const [terminalOpen, setTerminalOpen] = React.useState<boolean>(false);
  const [adminOpen, setAdminOpen] = React.useState<boolean>(() =>
    typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/admin',
  );
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = React.useState<boolean>(false);
  const [copiedEmail, setCopiedEmail] = React.useState<boolean>(false);
  const [portraitFailed, setPortraitFailed] = React.useState<boolean>(false);
  const [showAllMilestones, setShowAllMilestones] = React.useState<boolean>(false);

  const {
    profile,
    latestFeed,
    projects,
    skillGroups,
    experienceAndHackathons,
    education,
  } = portfolio;

  React.useEffect(() => {
    let cancelled = false;
    fetch('/api/portfolio')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PortfolioState | null) => {
        if (!cancelled && data && data.profile && Array.isArray(data.projects)) {
          setPortfolio(data);
        }
      })
      .catch(() => {
        // Fallback smoothly to initial seeded defaults
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  // Initialize Web Audio synthesizer
  React.useEffect(() => {
    const audio = new SpatialAudioEngine();
    audio.setEnabled(false);
    audioRef.current = audio;
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for Developer Shell
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setTerminalOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Track active section as user scrolls naturally
  React.useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      Boolean,
    ) as HTMLElement[];

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as SectionId);
        }
      },
      { rootMargin: '-22% 0px -48% 0px', threshold: [0.1, 0.35, 0.6] },
    );

    for (const s of sections) observer.observe(s);
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: SectionId) => {
    setMobileMenuOpen(false);
    if (soundEnabled) {
      audioRef.current?.playClickTick();
    }
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Sync /admin URL path smoothly
  const openAdminPanel = React.useCallback(() => {
    setAdminOpen(true);
    try {
      if (window.location.pathname.replace(/\/+$/, '') !== '/admin') {
        window.history.pushState(null, '', '/admin');
      }
    } catch {
      // Ignore history restriction in embedded frames
    }
  }, []);

  const closeAdminPanel = React.useCallback(() => {
    setAdminOpen(false);
    try {
      if (window.location.pathname.replace(/\/+$/, '') === '/admin') {
        window.history.pushState(null, '', '/');
      }
    } catch {
      // Ignore history restriction in embedded frames
    }
  }, []);

  React.useEffect(() => {
    const onPopState = () => {
      const isAtAdmin = window.location.pathname.replace(/\/+$/, '') === '/admin';
      setAdminOpen(isAtAdmin);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Play tactile click sound across all interactive controls when Sound is ON
  React.useEffect(() => {
    if (!soundEnabled) return;
    const onGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest('button, a');
      if (!interactive || interactive.hasAttribute('data-sound-toggle')) return;
      audioRef.current?.playClickTick();
    };
    document.addEventListener('click', onGlobalClick, true);
    return () => document.removeEventListener('click', onGlobalClick, true);
  }, [soundEnabled]);

  const handleToggleSound = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = await audio.toggleAsync();
    setSoundEnabled(next);
  };

  const handleCopyEmail = () => {
    if (soundEnabled) audioRef.current?.playClickTick();
    void navigator.clipboard?.writeText(profile.email);
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleInspectProject = (project: ProjectItem, startWithVisual = true) => {
    if (soundEnabled) audioRef.current?.playCtaSwell();
    setModalMode(startWithVisual ? 'visual' : 'overview');
    setSelectedProject(project);
  };

  const projectCounts = React.useMemo(
    () => ({
      all: projects.length,
      featured: projects.filter((p) => p.featured).length,
      vision: projects.filter((p) => p.domain === 'vision').length,
      web: projects.filter((p) => p.domain === 'web').length,
    }),
    [projects],
  );

  const filteredProjects =
    projectFilter === 'all'
      ? projects
      : projectFilter === 'featured'
        ? projects.filter((p) => p.featured)
        : projects.filter((p) => p.domain === projectFilter);

  return (
    <div className="relative min-h-screen bg-[#04060A] text-[#F1F5F9]">
      {/* Precision Desktop Cursor Reticle */}
      <CursorReticle />

      {/* Top Crimson Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] bg-[#EF4444] origin-left z-50 pointer-events-none"
        style={{ scaleX: smoothScrollProgress }}
      />

      {/* Pointer & Tap-Reactive Architectural Dot-Grid Backdrop */}
      <ReactiveGridBackdrop />

      {/* Sticky Portfolio Header */}
      <header className="sticky top-0 z-40 border-b border-white/15 bg-[#04060A]/94">
        <div className="max-w-6xl mx-auto px-4 sm:px-5 md:px-10 py-3 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Brand lockup with thumbnail + crimson surname */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="flex items-center gap-3 shrink-0 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
          >
            {!portraitFailed && (
              <img
                src={profile.portraitImage}
                alt={profile.name}
                referrerPolicy="no-referrer"
                onError={() => setPortraitFailed(true)}
                className="w-8 h-8 object-cover border border-[#EF4444]/65 shrink-0"
              />
            )}
            <span className="font-display text-base sm:text-lg font-semibold tracking-tight whitespace-nowrap">
              <span className="text-[#F1F5F9]">Bibek </span>
              <span className="text-[#EF4444]">Harijan</span>
            </span>
          </a>

          {/* Zone 2: Single-line Desktop Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                  className={`relative py-1 transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    active ? 'text-white' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#EF4444] transition-transform duration-200 origin-left ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Shell Trigger (Desktop) / Summary + Drawer (Mobile) */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (soundEnabled) audioRef.current?.playClickTick();
                setTerminalOpen(true);
              }}
              className="inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 text-xs font-mono-tabular font-medium text-[#F1F5F9] border border-white/20 hover:border-[#EF4444] bg-[#070B12] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Terminal className="w-3.5 h-3.5 text-[#EF4444]" />
              <span>Shell</span>
            </button>
          </div>

          <div className="flex md:hidden items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (soundEnabled) audioRef.current?.playClickTick();
                setSummaryOpen(true);
              }}
              className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-white bg-[#EF4444] cursor-pointer whitespace-nowrap shrink-0"
            >
              Summary
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="p-2 text-[#F1F5F9] border border-white/20 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Android Expandable Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="md:hidden border-t border-white/15 bg-[#06090F] px-5 py-4 space-y-2"
            >
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                  className={`flex items-center justify-between py-2.5 px-3 text-sm font-medium border ${
                    activeSection === item.id
                      ? 'border-[#EF4444]/60 text-white bg-[#EF4444]/10'
                      : 'border-white/10 text-[#CBD5E1]'
                  }`}
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#94A3B8]" />
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setTerminalOpen(true);
                }}
                className="w-full flex items-center justify-between py-2.5 px-3 text-sm font-mono-tabular border border-[#EF4444]/50 text-[#F1F5F9] bg-[#0B101B] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[#EF4444]" />
                  <span>Open Interactive Shell</span>
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#EF4444]" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Scrollable Portfolio Content */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-5 md:px-10 overflow-x-clip">
        {/* HERO SECTION — Live Computer Vision Portrait at top on Android, right on desktop */}
        <section id="home" className="pt-8 sm:pt-14 lg:pt-16 pb-14 sm:pb-16 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="order-1 lg:order-2 lg:col-span-5 min-w-0 flex justify-center lg:justify-end"
            >
              <VisionPortrait
                src={profile.portraitImage}
                name={profile.name}
                onSoundSwitch={() => soundEnabled && audioRef.current?.playClickTick()}
              />
            </motion.div>

            {/* Left Editorial Intro */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="order-2 lg:order-1 lg:col-span-7 min-w-0"
            >
              <p className="font-mono-tabular text-xs tracking-wide text-[#CBD5E1]">
                {profile.role}
              </p>

              <h1
                className="mt-3 font-display text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight leading-[1.06] text-[#F1F5F9]"
                style={{ textWrap: 'balance' }}
              >
                <ScrambleText
                  text={profile.name}
                  className="text-[#EF4444]"
                  onTriggerSound={() => soundEnabled && audioRef.current?.playKeyTick()}
                />
                <span className="block text-[#F1F5F9] mt-1">{profile.headline}</span>
              </h1>

              <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-[#CBD5E1] max-w-xl">
                {profile.shortBio}
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs font-mono-tabular text-[#94A3B8]">
                <MapPin className="w-3.5 h-3.5 text-[#EF4444]" />
                <span>{profile.location}</span>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3 sm:gap-4">
                <Magnetic>
                  <PlatinumButton
                    label="View Projects"
                    href="#projects"
                    onClick={() => {
                      if (soundEnabled) audioRef.current?.playCtaSwell();
                    }}
                  />
                </Magnetic>
                <Magnetic strength={0.22}>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => {
                      if (soundEnabled) audioRef.current?.playClickTick();
                      setSummaryOpen(true);
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-medium text-[#F1F5F9] border border-[#EF4444]/60 hover:border-[#EF4444] bg-[#070B12] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <FileText className="w-4 h-4 text-[#EF4444]" />
                    <span>Quick Summary</span>
                  </motion.button>
                </Magnetic>
                <Magnetic strength={0.22}>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => {
                      if (soundEnabled) audioRef.current?.playClickTick();
                      setTerminalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-mono-tabular font-medium text-[#CBD5E1] hover:text-white border border-white/20 hover:border-white/50 bg-[#070B12] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Terminal className="w-4 h-4 text-[#EF4444]" />
                    <span>Open Shell</span>
                  </motion.button>
                </Magnetic>
              </div>

              {/* Direct Social Links */}
              <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-mono-tabular text-[#94A3B8]">
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 py-1 hover:text-white transition-colors"
                >
                  <Github className="w-3.5 h-3.5 text-[#EF4444]" />
                  <span>GitHub</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 py-1 hover:text-white transition-colors"
                >
                  <Linkedin className="w-3.5 h-3.5 text-[#EF4444]" />
                  <span>LinkedIn</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
                <a
                  href={profile.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 py-1 hover:text-white transition-colors"
                >
                  <Instagram className="w-3.5 h-3.5 text-[#EF4444]" />
                  <span>Instagram</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
                <a
                  href={`mailto:${profile.email}`}
                  className="inline-flex items-center gap-1.5 py-1 hover:text-white transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-[#EF4444]" />
                  <span>{profile.email}</span>
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* DUAL COUNTER-SCROLLING ARCHITECTURAL MARQUEE */}
        <div
          aria-hidden="true"
          className="border-y border-white/10 py-3.5 space-y-2 overflow-hidden select-none"
        >
          <div className="marquee-track font-mono-tabular text-xs text-[#94A3B8]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-6 pr-6">
                {MARQUEE_TOP.map((item) => (
                  <span key={`t-${dup}-${item}`} className="inline-flex items-center gap-6 whitespace-nowrap">
                    <span className={item === 'PyTorch' || item === 'TypeScript' ? 'text-[#EF4444] font-medium' : ''}>
                      {item}
                    </span>
                    <span className="text-white/25">·</span>
                  </span>
                ))}
              </div>
            ))}
          </div>

          <div className="marquee-track-reverse font-display text-sm font-medium text-[#CBD5E1]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-7 pr-7">
                {MARQUEE_BOTTOM.map((item) => (
                  <span key={`b-${dup}-${item}`} className="inline-flex items-center gap-7 whitespace-nowrap">
                    <span className={item === 'AstraVision' || item === 'StarForge 2026' ? 'text-[#F87171]' : ''}>
                      {item}
                    </span>
                    <span className="text-white/20">·</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* 01 · BENTO OVERVIEW GRID */}
        <section id="overview" className="py-16 sm:py-20 scroll-mt-20">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-mono-tabular text-xs text-[#F87171]">01 · At a Glance</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9]">
                Profile &amp; Latest Feed
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Switch between prose and <span className="font-mono-tabular text-[#F1F5F9]">profile.ts</span> or open the <span className="font-mono-tabular text-[#F1F5F9]">⌘K</span> interactive shell.
            </p>
          </div>

          <BentoShowcase
            profile={profile}
            latestFeed={latestFeed}
            projectCount={projects.length}
            onOpenShell={() => setTerminalOpen(true)}
            onSoundClick={() => soundEnabled && audioRef.current?.playClickTick()}
            onSoundHover={() => soundEnabled && audioRef.current?.playHoverTick()}
          />
        </section>

        {/* 02 · FEATURED PROJECTS — SWIPEABLE CAROUSEL + LIVE STAGE */}
        <section id="projects" className="py-16 sm:py-20 border-t border-white/15 scroll-mt-20">
          <ProjectsShowcase
            projects={filteredProjects}
            counts={projectCounts}
            filter={projectFilter}
            onFilterChange={setProjectFilter}
            onOpenModal={handleInspectProject}
            onSoundHover={() => soundEnabled && audioRef.current?.playHoverTick()}
            onSoundClick={() => soundEnabled && audioRef.current?.playClickTick()}
          />
        </section>

        {/* 03 · SKILLS SECTION */}
        <section id="skills" className="py-16 sm:py-20 border-t border-white/15 scroll-mt-20">
          <div className="mb-10">
            <p className="font-mono-tabular text-xs text-[#F87171]">03 · Technical Stack</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9]">
              Core Skills &amp; Engineering Tools
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {skillGroups.map((group) => (
              <SpotlightCard
                key={group.index}
                className="p-6 sm:p-7"
                onMouseEnter={() => soundEnabled && audioRef.current?.playHoverTick()}
              >
                <div className="font-mono-tabular text-xs text-[#EF4444]">{group.index}</div>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#F1F5F9]">
                  {group.category}
                </h3>
                <p className="mt-1.5 text-sm text-[#94A3B8]">{group.summary}</p>
                <p className="mt-4 pt-4 border-t border-white/10 text-xs sm:text-[13px] font-mono-tabular leading-relaxed text-[#E2E8F0]">
                  {group.items.join(' · ')}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </section>

        {/* 04 · HACKATHONS & EDUCATION SECTION */}
        <section id="about" className="py-16 sm:py-20 border-t border-white/15 scroll-mt-20">
          <div className="mb-10">
            <p className="font-mono-tabular text-xs text-[#F87171]">
              04 · Background &amp; Credentials
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9]">
              Hackathons, Experience &amp; Education
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#94A3B8] max-w-2xl">
              From Nawalparasi, Nepal to Bengaluru, India—building practical software in computer
              vision, hackathons, and full-stack TypeScript while studying Computer Science &amp;
              Engineering at BMSIT&amp;M.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="min-w-0">
              <h3 className="font-display text-base font-semibold text-[#F1F5F9] mb-4">
                Hackathons &amp; Technical Challenges
              </h3>
              <div className="border border-white/15 bg-[#06090F]/94 divide-y divide-white/15">
                {(showAllMilestones
                  ? experienceAndHackathons
                  : experienceAndHackathons.slice(0, 6)
                ).map((item) => (
                  <div key={item.id || item.title} className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
                      <span className="text-[#EF4444] font-medium">{item.period}</span>
                      <span className="text-[#94A3B8]">{item.location}</span>
                    </div>
                    <h4 className="mt-2 font-display text-lg font-semibold text-[#F1F5F9] break-words">
                      {item.title}
                    </h4>
                    <div className="mt-0.5 text-xs font-medium text-[#CBD5E1] break-words">
                      {item.organization}
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8] break-words">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
              {experienceAndHackathons.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllMilestones((v) => !v)}
                  className="mt-3 w-full py-2.5 text-xs font-mono-tabular text-[#CBD5E1] hover:text-white border border-white/15 hover:border-[#EF4444] bg-[#06090F] transition-colors cursor-pointer"
                >
                  {showAllMilestones
                    ? 'Show recent 6 milestones'
                    : `Show all ${experienceAndHackathons.length} milestones`}
                </button>
              )}
            </div>

            <div className="min-w-0">
              <h3 className="font-display text-base font-semibold text-[#F1F5F9] mb-4">
                Academic Education
              </h3>
              <div className="border border-white/15 bg-[#06090F]/94 divide-y divide-white/15">
                {education.map((item) => (
                  <div key={item.id || item.period + item.title} className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
                      <span className="text-[#EF4444] font-medium">{item.period}</span>
                      <span className="text-[#94A3B8]">{item.location}</span>
                    </div>
                    <h4 className="mt-2 font-display text-lg font-semibold text-[#F1F5F9] break-words">
                      {item.title}
                    </h4>
                    <div className="mt-0.5 text-xs font-medium text-[#CBD5E1] break-words">
                      {item.organization}
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8] break-words">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 05 · CONTACT & FOOTER SECTION */}
        <section id="contact" className="py-16 sm:py-20 border-t border-white/15 scroll-mt-20">
          <SpotlightCard className="p-5 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 min-w-0">
                <p className="font-mono-tabular text-xs text-[#F87171]">05 · Contact</p>
                <h2
                  className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9]"
                  style={{ textWrap: 'balance' }}
                >
                  Let&apos;s build something meaningful together.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] max-w-md">
                  Open to software engineering internships, hackathon teams, and applied AI /
                  computer vision collaborations in Bengaluru and remotely.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <Magnetic>
                    <PlatinumButton
                      label="Email Bibek"
                      href={`mailto:${profile.email}`}
                      onClick={() => {
                        if (soundEnabled) audioRef.current?.playCtaSwell();
                      }}
                    />
                  </Magnetic>
                  <button
                    type="button"
                    onClick={() => {
                      if (soundEnabled) audioRef.current?.playClickTick();
                      setSummaryOpen(true);
                    }}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white border border-white/20 hover:border-white/45 transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#EF4444]" />
                    <span>View Hiring Brief</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 min-w-0 border border-white/15 divide-y divide-white/10">
                <div className="flex items-center justify-between gap-3 px-4 py-3.5 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <Mail className="w-4 h-4 text-[#EF4444] shrink-0" />
                    <a
                      href={`mailto:${profile.email}`}
                      className="font-mono-tabular text-xs sm:text-sm text-[#F1F5F9] hover:underline truncate"
                    >
                      {profile.email}
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1.5 min-h-[36px] px-2 text-xs text-[#94A3B8] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#EF4444]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-white/[0.03] transition-colors min-w-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Github className="w-4 h-4 text-[#EF4444] shrink-0" />
                    <span className="text-sm text-[#F1F5F9] truncate">github.com/erbibekharijan</span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
                </a>

                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-white/[0.03] transition-colors min-w-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Linkedin className="w-4 h-4 text-[#EF4444] shrink-0" />
                    <span className="text-sm text-[#F1F5F9] truncate">linkedin.com/in/bibekharijan</span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
                </a>

                <a
                  href={profile.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-white/[0.03] transition-colors min-w-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Instagram className="w-4 h-4 text-[#EF4444] shrink-0" />
                    <span className="text-sm text-[#F1F5F9] truncate">instagram.com/bibekharijan57</span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
                </a>
              </div>
            </div>
          </SpotlightCard>

          <footer className="mt-10 pb-20 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
            <span>
              © 2026 <span className="text-[#EF4444]">{profile.name}</span> · BMSIT&amp;M Bengaluru
            </span>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => scrollToSection('home')}
                className="inline-flex items-center gap-1.5 min-h-[36px] text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5 text-[#EF4444]" />
                <span>Back to Top</span>
              </button>
            </div>
          </footer>
        </section>
      </main>

      {/* Borderless, Frameless Fixed Bottom-Left "Sound On / Sound Off" Control */}
      <button
        type="button"
        data-sound-toggle="true"
        onClick={() => void handleToggleSound()}
        aria-pressed={soundEnabled}
        aria-label={soundEnabled ? 'Turn sound off' : 'Turn sound on'}
        className="fixed bottom-4 left-4 z-40 border-0 bg-[#04060A]/80 backdrop-blur-sm px-2 py-1 inline-flex items-center gap-2 font-mono-tabular text-xs text-[#F1F5F9] hover:text-white transition-colors cursor-pointer select-none"
      >
        <span aria-hidden="true" className="inline-flex items-end gap-[2px] h-3">
          {[0, 1, 2, 3].map((bar) => (
            <span
              key={bar}
              className={`w-[2px] ${
                soundEnabled ? 'bg-[#EF4444] eq-bar h-3' : 'bg-[#64748B] h-[3px]'
              }`}
              style={
                soundEnabled
                  ? { animationDelay: `${bar * 140}ms` }
                  : undefined
              }
            />
          ))}
        </span>
        <span className={soundEnabled ? 'text-[#F1F5F9]' : 'text-[#94A3B8]'}>
          {soundEnabled ? 'Sound On' : 'Sound Off'}
        </span>
      </button>

      {/* Interactive Developer Shell (Cmd+K / Ctrl+K) */}
      <CommandTerminal
        open={terminalOpen}
        soundEnabled={soundEnabled}
        portfolio={portfolio}
        onClose={() => setTerminalOpen(false)}
        onRunProject={(project) => handleInspectProject(project, true)}
        onOpenAdmin={openAdminPanel}
        onToggleSound={() => void handleToggleSound()}
        onKeySound={() => soundEnabled && audioRef.current?.playKeyTick()}
      />

      {/* Overall Summary Modal */}
      <SummaryModal
        open={summaryOpen}
        portfolio={portfolio}
        onClose={() => setSummaryOpen(false)}
      />

      {/* Project Inspection & Interactive Visual Modal */}
      <ProjectModal
        project={selectedProject}
        initialMode={modalMode}
        onClose={() => setSelectedProject(null)}
      />

      {/* Server-Protected Admin Console */}
      <AdminModal
        open={adminOpen}
        portfolio={portfolio}
        onPortfolioUpdated={(next) => setPortfolio(next)}
        onClose={closeAdminPanel}
      />
    </div>
  );
}
