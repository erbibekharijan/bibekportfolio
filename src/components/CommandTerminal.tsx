import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Terminal, X } from 'lucide-react';
import type { PortfolioState, ProjectItem } from '../data/portfolio';

interface CommandTerminalProps {
  open: boolean;
  soundEnabled: boolean;
  portfolio: PortfolioState;
  onClose: () => void;
  onRunProject: (project: ProjectItem) => void;
  onOpenAdmin: () => void;
  onToggleSound: () => void;
  onKeySound?: () => void;
}

interface LogEntry {
  id: number;
  command?: string;
  lines: string[];
  accent?: boolean;
  projectLink?: ProjectItem;
}

const QUICK_COMMANDS = [
  'whoami',
  'projects',
  'run astravision',
  'skills',
  'events',
  'sound',
  'hire',
];

export const CommandTerminal: React.FC<CommandTerminalProps> = ({
  open,
  soundEnabled,
  portfolio,
  onClose,
  onRunProject,
  onOpenAdmin,
  onToggleSound,
  onKeySound,
}) => {
  const { profile, projects, skillGroups, latestFeed, experienceAndHackathons } = portfolio;

  const [input, setInput] = React.useState('');
  const [entries, setEntries] = React.useState<LogEntry[]>([
    {
      id: 1,
      lines: [
        'Bibek Harijan Interactive Portfolio Shell',
        'Type "help" or tap any quick command below to inspect codebases and run live visuals.',
      ],
    },
  ]);

  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const nextIdRef = React.useRef<number>(2);

  React.useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  const appendEntry = (entry: Omit<LogEntry, 'id'>) => {
    const id = nextIdRef.current++;
    setEntries((prev) => [...prev, { ...entry, id }]);
  };

  const executeCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;
    const lower = cmd.toLowerCase();

    if (lower === 'clear' || lower === 'cls') {
      setEntries([]);
      return;
    }

    if (lower === 'admin') {
      appendEntry({
        command: cmd,
        accent: true,
        lines: ['Opening secured console...'],
      });
      onClose();
      onOpenAdmin();
      return;
    }

    if (lower === 'help') {
      appendEntry({
        command: cmd,
        lines: [
          'Available commands:',
          '  whoami             Identity, college & engineering focus',
          `  projects           List all ${projects.length} repositories`,
          '  run <name>         Launch interactive visual for any repository',
          '  skills             Core languages, AI/CV & full-stack tooling',
          '  events             Hackathons & technical challenges',
          '  sound              Toggle Web Audio synthesizer',
          '  hire               Copy email & show direct recruiter links',
          '  clear              Clear terminal output',
        ],
      });
      return;
    }

    if (lower === 'whoami') {
      appendEntry({
        command: cmd,
        accent: true,
        lines: [
          `${profile.name} — ${profile.role}`,
          `Origin: ${profile.location}`,
          profile.shortBio,
        ],
      });
      return;
    }

    if (lower === 'projects' || lower === 'ls') {
      appendEntry({
        command: cmd,
        lines: projects.map(
          (p) => `${p.index}. ${p.title} (${p.stack.slice(0, 3).join(', ')}) — run ${p.id}`,
        ),
      });
      return;
    }

    if (lower.startsWith('run ')) {
      const target = lower.replace(/^run\s+/, '').trim();
      const matched = projects.find(
        (p) =>
          p.id.toLowerCase().includes(target) ||
          p.title.toLowerCase().includes(target),
      );
      if (matched) {
        appendEntry({
          command: cmd,
          accent: true,
          lines: [`Launching live interactive simulator for ${matched.title}...`],
          projectLink: matched,
        });
        onClose();
        onRunProject(matched);
      } else {
        appendEntry({
          command: cmd,
          lines: [
            `Project "${target}" not found. Try: ${projects.slice(0, 8).map((p) => p.id).join(', ')}.`,
          ],
        });
      }
      return;
    }

    if (lower === 'skills') {
      appendEntry({
        command: cmd,
        lines: skillGroups.map((g) => `${g.category}: ${g.items.join(' · ')}`),
      });
      return;
    }

    if (lower === 'events' || lower === 'hackathons') {
      appendEntry({
        command: cmd,
        lines: [
          ...latestFeed.map((e) => `[${e.date}] ${e.title} — ${e.detail}`),
          `Milestones logged: ${experienceAndHackathons.length}`,
        ],
      });
      return;
    }

    if (lower === 'sound') {
      onToggleSound();
      appendEntry({
        command: cmd,
        accent: true,
        lines: [`Spatial Web Audio toggled ${soundEnabled ? 'OFF' : 'ON'}.`],
      });
      return;
    }

    if (lower === 'hire' || lower === 'contact') {
      void navigator.clipboard?.writeText(profile.email);
      appendEntry({
        command: cmd,
        accent: true,
        lines: [
          `Email copied to clipboard: ${profile.email}`,
          `GitHub:    ${profile.githubUrl}`,
          `LinkedIn:  ${profile.linkedinUrl}`,
          `Instagram: ${profile.instagramUrl}`,
        ],
      });
      return;
    }

    appendEntry({
      command: cmd,
      lines: [`Unknown command "${cmd}". Type "help" or tap a quick command below.`],
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(input);
    setInput('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-label="Interactive Developer Shell"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-3 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90dvh] flex flex-col bg-[#05080F] border border-white/25 text-[#F1F5F9] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-white/15 shrink-0">
              <div className="flex items-center gap-2.5 text-xs font-mono-tabular min-w-0">
                <Terminal className="w-4 h-4 text-[#EF4444] shrink-0" />
                <span className="text-[#F1F5F9] font-medium truncate">
                  Bibek Harijan · Interactive Shell
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close developer shell"
                className="p-1.5 text-[#94A3B8] hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Output History */}
            <div
              ref={scrollRef}
              className="flex-1 min-h-[180px] max-h-72 overflow-y-auto p-4 sm:p-5 space-y-4 font-mono-tabular text-xs leading-relaxed bg-[#04060A]"
            >
              {entries.map((entry) => (
                <div key={entry.id} className="space-y-1 min-w-0">
                  {entry.command && (
                    <div className="text-[#CBD5E1] break-words">
                      <span className="text-[#EF4444]">bibek@bmsit:~$</span> {entry.command}
                    </div>
                  )}
                  <div className={entry.accent ? 'text-[#F1F5F9]' : 'text-[#94A3B8]'}>
                    {entry.lines.map((line, i) => (
                      <div key={i} className="whitespace-pre-wrap break-words">
                        {line}
                      </div>
                    ))}
                  </div>
                  {entry.projectLink && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onRunProject(entry.projectLink!);
                      }}
                      className="mt-1 inline-flex items-center gap-1 text-[#EF4444] hover:underline cursor-pointer"
                    >
                      <span>Open {entry.projectLink.title}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Quick Tap Commands */}
            <div className="px-4 sm:px-5 py-2.5 border-t border-white/10 bg-[#070B12] flex flex-wrap gap-1.5 shrink-0">
              {QUICK_COMMANDS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    onKeySound?.();
                    executeCommand(q);
                  }}
                  className="px-2.5 py-1 text-[11px] font-mono-tabular text-[#CBD5E1] hover:text-white border border-white/15 hover:border-[#EF4444]/60 bg-[#05080F] transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Command Input */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 px-4 sm:px-5 py-3 border-t border-white/15 bg-[#05080F] shrink-0"
            >
              <span className="font-mono-tabular text-xs text-[#EF4444] shrink-0 hidden sm:inline">
                bibek@bmsit:~$
              </span>
              <span className="font-mono-tabular text-xs text-[#EF4444] shrink-0 sm:hidden">
                ~$
              </span>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => {
                  onKeySound?.();
                  setInput(e.target.value);
                }}
                placeholder='Type "help", "projects", or "run astravision"...'
                aria-label="Terminal command input"
                className="flex-1 min-w-0 bg-transparent text-xs font-mono-tabular text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-semibold bg-[#EF4444] text-white hover:bg-[#DC2626] transition-colors cursor-pointer shrink-0"
              >
                Run
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
