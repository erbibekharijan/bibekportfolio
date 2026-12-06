import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Check, Code2, Copy, Globe, Terminal } from 'lucide-react';
import type { FeedEventItem, ProfileData } from '../data/portfolio';
import { SpotlightCard } from './SpotlightCard';

interface BentoShowcaseProps {
  profile: ProfileData;
  latestFeed: FeedEventItem[];
  projectCount: number;
  onOpenShell: () => void;
  onSoundClick?: () => void;
  onSoundHover?: () => void;
}

export const BentoShowcase: React.FC<BentoShowcaseProps> = ({
  profile,
  latestFeed,
  projectCount,
  onOpenShell,
  onSoundClick,
  onSoundHover,
}) => {
  const [viewMode, setViewMode] = React.useState<'overview' | 'code'>('overview');
  const [copiedCode, setCopiedCode] = React.useState(false);
  const [istTime, setIstTime] = React.useState<string>('');

  React.useEffect(() => {
    const updateClock = () => {
      const formatter = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      setIstTime(formatter.format(new Date()));
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, []);

  const yearCodeLabel =
    profile.academicYearLabel === 'Graduate'
      ? 'Graduate'
      : profile.academicYearLabel.replace('-Year', ' Year');

  const topAchievements = latestFeed
    .slice(0, 2)
    .map((f) => `${f.tag} · ${f.title.split('·')[0].trim()}`);

  const codeSnippet = React.useMemo(
    () => `export const engineer = {
  name: "${profile.name}",
  degree: "B.E. Computer Science & Engineering (${yearCodeLabel})",
  university: "${profile.collegeShort}",
  hometown: "Bardaghat-4, Nawalparasi, Nepal",
  focus: ["Computer Vision", "Applied AI", "Full-Stack TypeScript"],
  stack: ["PyTorch", "YOLOv8", "OpenCV", "React", "Express", "Supabase"],
  achievements: ${JSON.stringify(topAchievements)},
  projects: ${projectCount},
  github: "${profile.githubUrl}",
  availableFor: "Internships & Engineering Teams",
} as const;`,
    [profile.name, profile.collegeShort, profile.githubUrl, yearCodeLabel, projectCount, topAchievements],
  );

  const handleCopySnippet = () => {
    onSoundClick?.();
    void navigator.clipboard?.writeText(codeSnippet);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const leadItem = latestFeed[0];
  const yearProse =
    profile.academicYearLabel === 'Graduate'
      ? 'undergraduate engineering'
      : `${profile.academicYearLabel.toLowerCase()} students`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="grid grid-cols-1 lg:grid-cols-12 gap-5"
    >
      {/* Cell 1: Interactive Human / Code Bio Switcher */}
      <SpotlightCard
        className="lg:col-span-7 min-w-0 p-5 sm:p-7"
        onMouseEnter={onSoundHover}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-mono-tabular">
            <Code2 className="w-4 h-4 text-[#EF4444]" />
            <span className="text-[#F1F5F9]">Interactive Engineer Profile</span>
          </div>

          <div className="flex items-center gap-1 p-0.5 border border-white/15 bg-[#04060A]">
            <button
              type="button"
              onClick={() => {
                onSoundClick?.();
                setViewMode('overview');
              }}
              className={`min-h-[32px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'overview'
                  ? 'bg-[#EF4444] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => {
                onSoundClick?.();
                setViewMode('code');
              }}
              className={`min-h-[32px] px-3 py-1 text-xs font-mono-tabular transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'code'
                  ? 'bg-[#E2E8F0] text-[#04060A] font-semibold'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              profile.ts
            </button>
          </div>
        </div>

        {viewMode === 'overview' ? (
          <div className="mt-5 space-y-4">
            <h3 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F1F5F9]">
              Building production computer vision &amp; full-stack products early.
            </h3>
            <p className="text-sm leading-relaxed text-[#94A3B8]">
              Most {yearProse} stay inside coursework. I ship end-to-end projects—from CPU-first
              PyTorch Grad-CAM defence classifiers and YOLOv8 smart parking pipelines to TypeScript +
              Supabase web platforms built in 24-hour national hackathons.
            </p>
            <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-mono-tabular text-[#EF4444]">
                  {leadItem ? leadItem.tag : '1st Place'}
                </div>
                <div className="mt-1 text-[#CBD5E1]">
                  {leadItem ? leadItem.title : 'Signal Odyssey @ BMSIT&M'}
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-[#EF4444]">
                  {profile.academicYearLabel}
                </div>
                <div className="mt-1 text-[#CBD5E1]">
                  {profile.currentCgpa
                    ? `${profile.degreeProgram} · ${profile.currentCgpa}`
                    : profile.academicStatus || `${profile.degreeProgram} @ BMSIT&M`}
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-[#EF4444]">
                  {String(projectCount).padStart(2, '0')} Repositories
                </div>
                <div className="mt-1 text-[#CBD5E1]">Open-source on GitHub</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-center justify-between gap-2 mb-2 text-xs font-mono-tabular text-[#94A3B8]">
              <span>src/data/profile.ts</span>
              <button
                type="button"
                onClick={handleCopySnippet}
                className="inline-flex items-center gap-1.5 text-xs text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#EF4444]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy TS</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 border border-white/10 bg-[#04060A] overflow-x-auto text-xs font-mono-tabular leading-relaxed text-[#CBD5E1]">
              <code>{codeSnippet}</code>
            </pre>
          </div>
        )}
      </SpotlightCard>

      {/* Cell 2: Live Bengaluru Clock, Timezone & Instant Shell Launcher */}
      <SpotlightCard
        className="lg:col-span-5 min-w-0 p-5 sm:p-7 flex flex-col justify-between"
        spotlightColor="rgba(226, 232, 240, 0.1)"
        onMouseEnter={onSoundHover}
      >
        <div>
          <div className="flex items-center justify-between gap-3 text-xs font-mono-tabular text-[#94A3B8]">
            <span className="inline-flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-[#EF4444]" />
              <span>Bengaluru, India · IST</span>
            </span>
            <span>UTC+05:30</span>
          </div>

          <div className="mt-4 font-mono-tabular text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9]">
            {istTime || '—'}
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
            {profile.academicYearLabel} {profile.degreeProgram} at BMSIT&amp;M. Originally from
            Bardaghat, Nawalparasi, Nepal.
          </p>
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-mono-tabular text-[#CBD5E1]">
            Prefer keyboard navigation?
          </div>
          <button
            type="button"
            onClick={() => {
              onSoundClick?.();
              onOpenShell();
            }}
            className="inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 text-xs font-mono-tabular font-semibold text-white bg-[#EF4444] hover:bg-[#DC2626] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Launch Shell (⌘K)</span>
          </button>
        </div>
      </SpotlightCard>

      {/* Cell 3: Full-Width Latest Feed (Events & Hackathons Participated) */}
      <SpotlightCard
        className="lg:col-span-12 min-w-0 p-5 sm:p-7"
        spotlightColor="rgba(226, 232, 240, 0.08)"
        onMouseEnter={onSoundHover}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <span className="font-mono-tabular text-xs">
            <span className="text-[#EF4444]">Latest Feed</span>
            <span className="text-[#94A3B8]"> · Events &amp; Hackathons</span>
          </span>
          <a
            href={profile.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-mono-tabular text-[#94A3B8] hover:text-white transition-colors"
          >
            <span>LinkedIn Activity</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {latestFeed.slice(0, 8).map((item) => (
            <div
              key={item.id || `${item.index}-${item.title}`}
              className="min-w-0 p-4 border border-white/10 bg-[#04060A]/80"
            >
              <div className="flex items-center justify-between gap-2 font-mono-tabular text-[11px]">
                <span className="truncate">
                  <span className="text-[#EF4444] font-medium">{item.index}</span>
                  <span className="text-[#94A3B8]"> · {item.tag}</span>
                </span>
                <span className="text-[#64748B] shrink-0">{item.date}</span>
              </div>
              <div className="mt-2 font-display text-sm font-semibold text-[#F1F5F9] break-words">
                {item.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8] break-words">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </SpotlightCard>
    </motion.div>
  );
};
