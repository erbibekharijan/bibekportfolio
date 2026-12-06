import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Check, Code2, Copy, Globe, Terminal } from 'lucide-react';
import { LATEST_FEED, PROFILE } from '../data/portfolio';
import { SpotlightCard } from './SpotlightCard';

interface BentoShowcaseProps {
  onOpenShell: () => void;
  onSoundClick?: () => void;
  onSoundHover?: () => void;
}

const CODE_SNIPPET = `export const engineer = {
  name: "Bibek Harijan",
  degree: "B.E. Computer Science & Engineering (Year 1)",
  university: "BMSIT&M, Bengaluru",
  hometown: "Bardaghat-4, Nawalparasi, Nepal",
  focus: ["Computer Vision", "Applied AI", "Full-Stack TypeScript"],
  stack: ["PyTorch", "YOLOv8", "OpenCV", "React", "Express", "Supabase"],
  achievements: ["1st Place · Signal Odyssey", "10/10 Batches · Unstop x Google Cloud"],
  events: ["Protocol X (PALS BMSIT)", "DecodeX (IEEE SPS CTF)", "StarForge 2026"],
  github: "https://github.com/erbibekharijan",
  availableFor: "Internships & Engineering Teams",
} as const;`;

export const BentoShowcase: React.FC<BentoShowcaseProps> = ({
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

  const handleCopySnippet = () => {
    onSoundClick?.();
    void navigator.clipboard?.writeText(CODE_SNIPPET);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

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
        className="lg:col-span-7 p-6 sm:p-7"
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
              Most first-year students stay inside coursework. I ship end-to-end projects—from
              CPU-first PyTorch Grad-CAM defence classifiers and YOLOv8 smart parking pipelines to
              TypeScript + Supabase web platforms built in 24-hour national hackathons.
            </p>
            <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-mono-tabular text-[#EF4444]">1st Place</div>
                <div className="mt-1 text-[#CBD5E1]">Signal Odyssey @ BMSIT&amp;M</div>
              </div>
              <div>
                <div className="font-mono-tabular text-[#EF4444]">10 / 10 Batches</div>
                <div className="mt-1 text-[#CBD5E1]">Unstop × Google Cloud</div>
              </div>
              <div>
                <div className="font-mono-tabular text-[#EF4444]">05 Repositories</div>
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
              <code>{CODE_SNIPPET}</code>
            </pre>
          </div>
        )}
      </SpotlightCard>

      {/* Cell 2: Live Bengaluru Clock, Timezone & Instant Shell Launcher */}
      <SpotlightCard
        className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between"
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
            Studying B.E. Computer Science &amp; Engineering at BMSIT&amp;M. Originally from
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
        className="lg:col-span-12 p-6 sm:p-7"
        spotlightColor="rgba(226, 232, 240, 0.08)"
        onMouseEnter={onSoundHover}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <span className="font-mono-tabular text-xs">
            <span className="text-[#EF4444]">Latest Feed</span>
            <span className="text-[#94A3B8]"> · Events &amp; Hackathons</span>
          </span>
          <a
            href={PROFILE.linkedinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-mono-tabular text-[#94A3B8] hover:text-white transition-colors"
          >
            <span>LinkedIn Activity</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LATEST_FEED.map((item) => (
            <div
              key={item.index}
              className="p-4 border border-white/10 bg-[#04060A]/80"
            >
              <div className="flex items-center justify-between gap-2 font-mono-tabular text-[11px]">
                <span>
                  <span className="text-[#EF4444] font-medium">{item.index}</span>
                  <span className="text-[#94A3B8]"> · {item.tag}</span>
                </span>
                <span className="text-[#64748B]">{item.date}</span>
              </div>
              <div className="mt-2 font-display text-sm font-semibold text-[#F1F5F9]">
                {item.title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </SpotlightCard>
    </motion.div>
  );
};
