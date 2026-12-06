import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  GitBranch,
  GraduationCap,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type { PortfolioState } from '../data/portfolio';

interface AdminModalProps {
  open: boolean;
  portfolio: PortfolioState;
  onPortfolioUpdated: (nextState: PortfolioState) => void;
  onClose: () => void;
}

interface AuthStatus {
  configuredViaEnv: boolean;
  claimed: boolean;
  needsInitialSetup: boolean;
  githubCommitEnabled: boolean;
  authenticated: boolean;
}

type AdminTab = 'github' | 'event' | 'education';

const ACADEMIC_YEARS: Array<
  'First-Year' | 'Second-Year' | 'Third-Year' | 'Fourth-Year' | 'Graduate'
> = ['First-Year', 'Second-Year', 'Third-Year', 'Fourth-Year', 'Graduate'];

const EVENT_OUTCOMES = [
  '1st Place Winner',
  'Finalist / Runner-Up',
  'Participated',
  'Completed / Certified',
];

export const AdminModal: React.FC<AdminModalProps> = ({
  open,
  portfolio,
  onPortfolioUpdated,
  onClose,
}) => {
  // Token kept strictly in React memory (never persisted to localStorage or logged)
  const [authToken, setAuthToken] = React.useState<string>('');
  const [status, setStatus] = React.useState<AuthStatus | null>(null);
  const [statusLoading, setStatusLoading] = React.useState(false);

  // Auth form states
  const [passcodeInput, setPasscodeInput] = React.useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = React.useState('');
  const [authError, setAuthError] = React.useState('');
  const [authSubmitting, setAuthSubmitting] = React.useState(false);

  // Workspace tabs & feedback
  const [activeTab, setActiveTab] = React.useState<AdminTab>('github');
  const [feedback, setFeedback] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const [projectSearch, setProjectSearch] = React.useState('');

  // Event / Hackathon form states
  const [eventTitle, setEventTitle] = React.useState('');
  const [eventOutcome, setEventOutcome] = React.useState('Participated');
  const [eventDate, setEventDate] = React.useState(String(new Date().getFullYear()));
  const [eventOrg, setEventOrg] = React.useState('');
  const [eventLocation, setEventLocation] = React.useState('BMSIT&M Bengaluru');
  const [eventDetail, setEventDetail] = React.useState('');

  // Education & Academic Year form states
  const [yearLabel, setYearLabel] = React.useState<
    'First-Year' | 'Second-Year' | 'Third-Year' | 'Fourth-Year' | 'Graduate'
  >('Second-Year');
  const [completedNote, setCompletedNote] = React.useState(
    'Completed First Year · Promoted to Second Year B.E. CSE',
  );
  const [eduPeriod, setEduPeriod] = React.useState('2025 — Present');
  const [eduCgpa, setEduCgpa] = React.useState(portfolio.profile.currentCgpa ?? '');
  const [eduFocus, setEduFocus] = React.useState(portfolio.profile.currentFocus);

  React.useEffect(() => {
    if (!open) return;
    setFeedback(null);
    setAuthError('');
    setEduCgpa(portfolio.profile.currentCgpa ?? '');
    setEduFocus(portfolio.profile.currentFocus);

    const fetchStatus = async () => {
      setStatusLoading(true);
      try {
        const res = await fetch('/api/admin/status', {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        if (res.ok) {
          const data = (await res.json()) as AuthStatus;
          setStatus(data);
          if (!data.authenticated && authToken) {
            setAuthToken('');
          }
        }
      } catch {
        setAuthError('Could not connect to portfolio server.');
      } finally {
        setStatusLoading(false);
      }
    };

    void fetchStatus();
  }, [open, authToken, portfolio.profile.currentCgpa, portfolio.profile.currentFocus]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const isClaim = Boolean(status?.needsInitialSetup);
    if (isClaim) {
      if (passcodeInput.trim().length < 8) {
        setAuthError('Choose a passcode with at least 8 characters.');
        return;
      }
      if (passcodeInput !== confirmPasscodeInput) {
        setAuthError('Passcodes do not match.');
        return;
      }
    } else if (!passcodeInput.trim()) {
      setAuthError('Enter your admin passcode.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = isClaim ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Authentication failed.');
        return;
      }
      setAuthToken(data.token);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setStatus((prev) =>
        prev
          ? { ...prev, claimed: true, needsInitialSetup: false, authenticated: true }
          : prev,
      );
    } catch {
      setAuthError('Network error communicating with server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSyncGitHub = async () => {
    setBusyAction('sync');
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/sync-github', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as {
        scannedCount?: number;
        addedProjects?: Array<{ title: string }>;
        state?: PortfolioState;
        githubCommitted?: boolean;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 401) setAuthToken('');
        setFeedback({ ok: false, text: data.error ?? 'GitHub sync failed.' });
        return;
      }
      if (data.state) onPortfolioUpdated(data.state);
      const addedCount = data.addedProjects?.length ?? 0;
      const commitNote = data.githubCommitted ? ' and committed to GitHub' : '';
      if (addedCount === 0) {
        setFeedback({
          ok: true,
          text: `Scanned ${data.scannedCount ?? 0} repositories under erbibekharijan. All repositories are already synced.`,
        });
      } else {
        const names = data.addedProjects!.map((p) => p.title).join(', ');
        setFeedback({
          ok: true,
          text: `Imported ${addedCount} new repository project(s) (${names}) with themed artwork & interactive demos${commitNote}.`,
        });
      }
    } catch {
      setFeedback({ ok: false, text: 'Network error while syncing GitHub.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRefreshCovers = async () => {
    setBusyAction('refresh-covers');
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/refresh-covers', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as {
        refreshedCount?: number;
        state?: PortfolioState;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 401) setAuthToken('');
        setFeedback({ ok: false, text: data.error ?? 'Could not refresh covers.' });
        return;
      }
      if (data.state) onPortfolioUpdated(data.state);
      setFeedback({
        ok: true,
        text:
          data.refreshedCount && data.refreshedCount > 0
            ? `Regenerated ${data.refreshedCount} synced project cover(s) with clean safe-margin framing.`
            : 'All current projects already use static artwork.',
      });
    } catch {
      setFeedback({ ok: false, text: 'Network error while refreshing covers.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleFeatured = async (id: string, nextFeatured: boolean) => {
    setBusyAction(`feat-${id}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/projects/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ featured: nextFeatured }),
      });
      const data = (await res.json()) as { state?: PortfolioState; error?: string };
      if (!res.ok) {
        if (res.status === 401) setAuthToken('');
        setFeedback({ ok: false, text: data.error ?? 'Could not update project.' });
        return;
      }
      if (data.state) onPortfolioUpdated(data.state);
    } catch {
      setFeedback({ ok: false, text: 'Network error updating project.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('event');
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: eventTitle,
          outcome: eventOutcome,
          date: eventDate,
          organization: eventOrg || 'Technical Event',
          location: eventLocation || 'Bengaluru, India',
          detail: eventDetail,
        }),
      });
      const data = (await res.json()) as {
        state?: PortfolioState;
        githubCommitted?: boolean;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 401) setAuthToken('');
        setFeedback({ ok: false, text: data.error ?? 'Could not add event.' });
        return;
      }
      if (data.state) onPortfolioUpdated(data.state);
      setEventTitle('');
      setEventOrg('');
      setEventDetail('');
      setFeedback({
        ok: true,
        text: `Added "${eventTitle}" to both Latest Feed and Hackathons & Background${data.githubCommitted ? ' (committed to GitHub)' : ''}.`,
      });
    } catch {
      setFeedback({ ok: false, text: 'Network error while saving event.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpdateEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('education');
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/education', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          academicYearLabel: yearLabel,
          completedYearNote: completedNote,
          period: eduPeriod,
          cgpa: eduCgpa,
          currentFocus: eduFocus,
        }),
      });
      const data = (await res.json()) as {
        state?: PortfolioState;
        githubCommitted?: boolean;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 401) setAuthToken('');
        setFeedback({ ok: false, text: data.error ?? 'Could not update education.' });
        return;
      }
      if (data.state) onPortfolioUpdated(data.state);
      setFeedback({
        ok: true,
        text: `Updated profile role & education record to ${yearLabel}${data.githubCommitted ? ' (committed to GitHub)' : ''}.`,
      });
    } catch {
      setFeedback({ ok: false, text: 'Network error while updating education.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteItem = async (kind: 'project' | 'event', id: string) => {
    setBusyAction(`del-${id}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/items/${kind}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { state?: PortfolioState; error?: string };
      if (!res.ok) {
        if (res.status === 401) setAuthToken('');
        setFeedback({ ok: false, text: data.error ?? 'Delete failed.' });
        return;
      }
      if (data.state) onPortfolioUpdated(data.state);
      setFeedback({ ok: true, text: 'Entry removed cleanly.' });
    } catch {
      setFeedback({ ok: false, text: 'Network error deleting entry.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSelectYearPreset = (
    yr: 'First-Year' | 'Second-Year' | 'Third-Year' | 'Fourth-Year' | 'Graduate',
  ) => {
    setYearLabel(yr);
    if (yr === 'Second-Year') {
      setCompletedNote('Completed First Year · Promoted to Second Year B.E. CSE');
    } else if (yr === 'Third-Year') {
      setCompletedNote('Completed Second Year · Third Year B.E. CSE');
    } else if (yr === 'Fourth-Year') {
      setCompletedNote('Completed Third Year · Final Year B.E. CSE');
    } else if (yr === 'Graduate') {
      setCompletedNote('Completed B.E. Computer Science & Engineering');
    } else {
      setCompletedNote('First-year undergraduate');
    }
  };

  const isAuthenticated = Boolean(authToken && status?.authenticated !== false);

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
          aria-labelledby="admin-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-3 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto bg-[#070B12] border border-white/20 text-[#F1F5F9]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-white/15">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-[#EF4444]" />
                <h2
                  id="admin-modal-title"
                  className="font-mono-tabular text-xs sm:text-sm font-medium text-[#F1F5F9]"
                >
                  Portfolio Admin · Server-Protected Control
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthToken('');
                      setFeedback(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono-tabular text-[#CBD5E1] hover:text-white border border-white/15 hover:border-white/40 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 text-[#EF4444]" />
                    <span>Sign Out</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close admin panel"
                  className="p-2 text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!isAuthenticated ? (
              <div className="p-6 sm:p-8 max-w-md mx-auto">
                <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#F87171]">
                  <ShieldCheck className="w-4 h-4 text-[#EF4444]" />
                  <span>
                    {status?.needsInitialSetup
                      ? 'One-Time Initial Setup'
                      : 'Server Passcode Required'}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-2xl font-semibold text-[#F1F5F9]">
                  {status?.needsInitialSetup
                    ? 'Create your admin passcode'
                    : 'Unlock Portfolio Admin'}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                  {status?.needsInitialSetup
                    ? 'No password is stored in frontend code or browser storage. Your passcode is salted and hashed strictly on the server.'
                    : 'Verified server-side with constant-time hash comparison. Session tokens remain in active memory only.'}
                </p>

                <form onSubmit={(e) => void handleClaimOrLogin(e)} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="admin-passcode"
                      className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                    >
                      {status?.needsInitialSetup ? 'New Admin Passcode (min 8 chars)' : 'Admin Passcode'}
                    </label>
                    <input
                      id="admin-passcode"
                      type="password"
                      autoComplete={status?.needsInitialSetup ? 'new-password' : 'current-password'}
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="Enter secure passcode..."
                      className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                    />
                  </div>

                  {status?.needsInitialSetup && (
                    <div>
                      <label
                        htmlFor="admin-passcode-confirm"
                        className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                      >
                        Confirm Passcode
                      </label>
                      <input
                        id="admin-passcode-confirm"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPasscodeInput}
                        onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                        placeholder="Re-enter passcode..."
                        className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                      />
                    </div>
                  )}

                  {authError && (
                    <div className="p-3 text-xs border border-[#EF4444]/60 bg-[#EF4444]/10 text-[#FCA5A5]">
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting || statusLoading}
                    className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white transition-colors cursor-pointer"
                  >
                    {authSubmitting
                      ? 'Verifying...'
                      : status?.needsInitialSetup
                        ? 'Set Passcode & Open Admin'
                        : 'Unlock Admin Panel'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="p-5 sm:p-6 space-y-6">
                {/* Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 border border-white/15 bg-[#04060A]">
                  {(
                    [
                      ['github', 'Sync GitHub', GitBranch],
                      ['event', 'Add Hackathon / Event', Trophy],
                      ['education', 'Academic Year & Bio', GraduationCap],
                    ] as const
                  ).map(([key, label, Icon]) => {
                    const active = activeTab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setActiveTab(key);
                          setFeedback(null);
                        }}
                        className={`inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#EF4444] text-white'
                            : 'text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                {feedback && (
                  <div
                    className={`p-3.5 text-xs flex items-start gap-2.5 border ${
                      feedback.ok
                        ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-200'
                        : 'border-[#EF4444]/60 bg-[#EF4444]/10 text-[#FCA5A5]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{feedback.text}</span>
                  </div>
                )}

                {/* TAB 1: GITHUB REPO SYNC */}
                {activeTab === 'github' && (
                  <div className="space-y-5">
                    <div className="p-5 border border-white/15 bg-[#04060A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="font-mono-tabular text-xs text-[#F87171]">
                          github.com/erbibekharijan
                        </div>
                        <h3 className="mt-1 font-display text-lg font-semibold text-[#F1F5F9]">
                          Automatic Repository Detection &amp; Import
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#94A3B8] max-w-lg">
                          Scans your public GitHub repositories, summarizes new projects with
                          lightweight server-side AI, creates a themed obsidian &amp; crimson visual
                          card, and wires a live interactive runner.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleRefreshCovers()}
                          disabled={busyAction !== null}
                          title="Regenerate SVG cover artwork for synced repos"
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2.5 text-xs font-medium border border-white/20 hover:border-white/50 disabled:opacity-60 text-[#CBD5E1] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#EF4444]" />
                          <span>
                            {busyAction === 'refresh-covers' ? 'Refreshing...' : 'Fix Covers'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleSyncGitHub()}
                          disabled={busyAction !== null}
                          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-xs font-semibold bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${busyAction === 'sync' ? 'animate-spin' : ''}`}
                          />
                          <span>{busyAction === 'sync' ? 'Scanning GitHub...' : 'Sync GitHub'}</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-[#94A3B8] mb-2.5">
                        <span>Active Portfolio Projects ({portfolio.projects.length})</span>
                        <span>
                          {status?.githubCommitEnabled
                            ? 'GitHub Commit Persistence: Connected'
                            : 'Persistence: Local Server Store'}
                        </span>
                      </div>

                      {portfolio.projects.length > 6 && (
                        <div className="relative mb-2.5">
                          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={projectSearch}
                            onChange={(e) => setProjectSearch(e.target.value)}
                            placeholder="Filter projects by name or stack..."
                            className="w-full min-h-[36px] pl-8 pr-3 py-1.5 text-xs font-mono-tabular bg-[#04060A] border border-white/15 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                          />
                        </div>
                      )}

                      <div className="max-h-72 overflow-y-auto border border-white/15 divide-y divide-white/10 bg-[#04060A]">
                        {portfolio.projects
                          .filter((p) => {
                            const q = projectSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              p.title.toLowerCase().includes(q) ||
                              p.stack.some((s) => s.toLowerCase().includes(q))
                            );
                          })
                          .map((p) => (
                            <div
                              key={p.id}
                              className="px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs"
                            >
                              <div className="min-w-0 flex-1 truncate">
                                <span className="font-mono-tabular text-[#EF4444] mr-2">
                                  {p.index}
                                </span>
                                <span className="font-medium text-[#F1F5F9]">{p.title}</span>
                                <span className="text-[#64748B] ml-2 hidden sm:inline">
                                  · {p.stack.slice(0, 3).join(', ')}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleFeatured(p.id, !p.featured)}
                                  disabled={busyAction === `feat-${p.id}`}
                                  title={p.featured ? 'Unpin from Featured' : 'Pin to Featured'}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] border cursor-pointer ${
                                    p.featured
                                      ? 'border-[#EF4444]/60 bg-[#EF4444]/15 text-[#FCA5A5]'
                                      : 'border-white/10 text-[#94A3B8] hover:text-white hover:border-white/30'
                                  }`}
                                >
                                  <Star className={`w-3 h-3 ${p.featured ? 'fill-current' : ''}`} />
                                  <span>{p.featured ? 'Featured' : 'Pin'}</span>
                                </button>
                                {portfolio.projects.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteItem('project', p.id)}
                                    disabled={busyAction === `del-${p.id}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] text-[#94A3B8] hover:text-[#FCA5A5] border border-white/10 hover:border-[#EF4444]/50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Remove</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: ADD HACKATHON / EVENT */}
                {activeTab === 'event' && (
                  <div className="space-y-6">
                    <form onSubmit={(e) => void handleAddEvent(e)} className="space-y-4">
                      <p className="text-xs text-[#94A3B8]">
                        Submitting here automatically publishes the update to BOTH{' '}
                        <span className="text-[#F1F5F9]">Latest Feed</span> (Overview) and{' '}
                        <span className="text-[#F1F5F9]">Hackathons &amp; Technical Challenges</span>{' '}
                        (Credentials).
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="evt-title"
                            className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                          >
                            Hackathon / Event Name
                          </label>
                          <input
                            id="evt-title"
                            type="text"
                            required
                            value={eventTitle}
                            onChange={(e) => setEventTitle(e.target.value)}
                            placeholder="e.g. Smart India Hackathon 2026"
                            className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="evt-outcome"
                            className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                          >
                            Did you win or participate?
                          </label>
                          <select
                            id="evt-outcome"
                            value={eventOutcome}
                            onChange={(e) => setEventOutcome(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] focus:outline-none"
                          >
                            {EVENT_OUTCOMES.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="evt-date"
                            className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                          >
                            Date / Year
                          </label>
                          <input
                            id="evt-date"
                            type="text"
                            required
                            value={eventDate}
                            onChange={(e) => setEventDate(e.target.value)}
                            placeholder="e.g. Nov 2026"
                            className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="evt-location"
                            className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                          >
                            Venue / Location
                          </label>
                          <input
                            id="evt-location"
                            type="text"
                            value={eventLocation}
                            onChange={(e) => setEventLocation(e.target.value)}
                            placeholder="e.g. BMSIT&M Bengaluru"
                            className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="evt-org"
                          className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                        >
                          Organizer / Track
                        </label>
                        <input
                          id="evt-org"
                          type="text"
                          value={eventOrg}
                          onChange={(e) => setEventOrg(e.target.value)}
                          placeholder="e.g. IEEE SPS / PALS / National Hackathon"
                          className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="evt-detail"
                          className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                        >
                          What Happened &amp; Description
                        </label>
                        <textarea
                          id="evt-detail"
                          rows={3}
                          required
                          value={eventDetail}
                          onChange={(e) => setEventDetail(e.target.value)}
                          placeholder="Describe what you built, solved, or presented..."
                          className="w-full px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={busyAction === 'event'}
                        className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 text-xs font-semibold bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                          {busyAction === 'event' ? 'Publishing...' : 'Publish Event to Portfolio'}
                        </span>
                      </button>
                    </form>

                    <div>
                      <div className="text-xs font-mono-tabular text-[#94A3B8] mb-2">
                        Recent Feed &amp; Hackathon Entries ({portfolio.latestFeed.length})
                      </div>
                      <div className="max-h-64 overflow-y-auto border border-white/15 divide-y divide-white/10 bg-[#04060A]">
                        {portfolio.latestFeed.map((item) => (
                          <div
                            key={item.id || item.index}
                            className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0 truncate">
                              <span className="font-mono-tabular text-[#EF4444] mr-2">
                                {item.index}
                              </span>
                              <span className="text-[#F1F5F9] font-medium">{item.title}</span>
                              <span className="text-[#64748B] ml-2">· {item.tag}</span>
                            </div>
                            {item.id && portfolio.latestFeed.length > 1 && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteItem('event', item.id!)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-[#94A3B8] hover:text-[#FCA5A5] border border-white/10 hover:border-[#EF4444]/50 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Remove</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 3: ACADEMIC YEAR & EDUCATION UPDATER */}
                {activeTab === 'education' && (
                  <form onSubmit={(e) => void handleUpdateEducation(e)} className="space-y-4">
                    <p className="text-xs text-[#94A3B8]">
                      Advancing your academic year updates the Hero badge, Bio text,{' '}
                      <span className="font-mono-tabular text-[#F1F5F9]">profile.ts</span> snippet,
                      Summary Brief, and your B.E. CSE row in Education simultaneously.
                    </p>

                    <div>
                      <div className="text-xs font-mono-tabular text-[#CBD5E1] mb-2">
                        Select Current Academic Standing
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ACADEMIC_YEARS.map((yr) => {
                          const active = yearLabel === yr;
                          return (
                            <button
                              key={yr}
                              type="button"
                              onClick={() => handleSelectYearPreset(yr)}
                              className={`min-h-[38px] px-3 py-1.5 text-xs font-mono-tabular border cursor-pointer transition-colors ${
                                active
                                  ? 'border-[#EF4444] bg-[#EF4444] text-white font-semibold'
                                  : 'border-white/20 bg-[#04060A] text-[#CBD5E1] hover:border-white/45'
                              }`}
                            >
                              {yr}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="edu-completed"
                          className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                        >
                          Milestone Note (e.g. Completed First Year)
                        </label>
                        <input
                          id="edu-completed"
                          type="text"
                          value={completedNote}
                          onChange={(e) => setCompletedNote(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="edu-period"
                          className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                        >
                          Degree Period
                        </label>
                        <input
                          id="edu-period"
                          type="text"
                          value={eduPeriod}
                          onChange={(e) => setEduPeriod(e.target.value)}
                          placeholder="2025 — Present"
                          className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="edu-cgpa"
                        className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                      >
                        Current CGPA / SGPA (optional)
                      </label>
                      <input
                        id="edu-cgpa"
                        type="text"
                        value={eduCgpa}
                        onChange={(e) => setEduCgpa(e.target.value)}
                        placeholder="e.g. 9.2 CGPA"
                        className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] placeholder-[#64748B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="edu-focus"
                        className="block text-xs font-mono-tabular text-[#CBD5E1] mb-1.5"
                      >
                        Core Coursework &amp; Engineering Focus
                      </label>
                      <textarea
                        id="edu-focus"
                        rows={3}
                        value={eduFocus}
                        onChange={(e) => setEduFocus(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-[#04060A] border border-white/20 focus:border-[#EF4444] text-[#F1F5F9] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busyAction === 'education'}
                      className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 text-xs font-semibold bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white cursor-pointer"
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>
                        {busyAction === 'education'
                          ? 'Updating...'
                          : `Save as ${yearLabel} B.E. CSE`}
                      </span>
                    </button>
                  </form>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
