import React from 'react';
import { Check, Copy, ExternalLink, Play, RefreshCw } from 'lucide-react';
import type { ProjectItem } from '../data/portfolio';

interface ProjectVisualRunnerProps {
  project: ProjectItem;
}

export const ProjectVisualRunner: React.FC<ProjectVisualRunnerProps> = ({ project }) => {
  switch (project.id) {
    case 'astravision':
      return <AstraVisionSimulator />;
    case 'parkingsystem':
      return <ParkingSystemSimulator />;
    case 'mentalist':
      return <MentalistSimulator />;
    case 'mentiondot':
      return <MentionDotSimulator liveUrl={project.liveUrl} />;
    case 'stake':
      return <StakeSimulator liveUrl={project.liveUrl} />;
    default:
      return <DynamicRepoSimulator project={project} />;
  }
};

/* -------------------------------------------------------------------------- */
/* 1. AstraVision: 5-class defence object classifier + Grad-CAM overlay        */
/* -------------------------------------------------------------------------- */
const ASTRA_SAMPLES = [
  {
    label: 'aircraft',
    title: 'Fixed-Wing Combat Aircraft',
    scores: [
      { cls: 'aircraft', pct: 91 },
      { cls: 'drone', pct: 6 },
      { cls: 'helicopter', pct: 2 },
      { cls: 'military-vehicle', pct: 1 },
      { cls: 'naval', pct: 0 },
    ],
    hotspot: { x: 52, y: 46 },
  },
  {
    label: 'drone',
    title: 'Tactical UAV / Drone',
    scores: [
      { cls: 'drone', pct: 86 },
      { cls: 'aircraft', pct: 10 },
      { cls: 'helicopter', pct: 3 },
      { cls: 'military-vehicle', pct: 1 },
      { cls: 'naval', pct: 0 },
    ],
    hotspot: { x: 48, y: 50 },
  },
  {
    label: 'helicopter',
    title: 'Rotary-Wing Helicopter',
    scores: [
      { cls: 'helicopter', pct: 88 },
      { cls: 'drone', pct: 7 },
      { cls: 'aircraft', pct: 4 },
      { cls: 'military-vehicle', pct: 1 },
      { cls: 'naval', pct: 0 },
    ],
    hotspot: { x: 50, y: 38 },
  },
  {
    label: 'military-vehicle',
    title: 'Armoured Ground Vehicle',
    scores: [
      { cls: 'military-vehicle', pct: 93 },
      { cls: 'naval', pct: 4 },
      { cls: 'helicopter', pct: 2 },
      { cls: 'drone', pct: 1 },
      { cls: 'aircraft', pct: 0 },
    ],
    hotspot: { x: 55, y: 58 },
  },
  {
    label: 'naval',
    title: 'Naval Surface Vessel',
    scores: [
      { cls: 'naval', pct: 89 },
      { cls: 'military-vehicle', pct: 6 },
      { cls: 'helicopter', pct: 3 },
      { cls: 'drone', pct: 2 },
      { cls: 'aircraft', pct: 0 },
    ],
    hotspot: { x: 46, y: 54 },
  },
];

const AstraVisionSimulator: React.FC = () => {
  const [sampleIdx, setSampleIdx] = React.useState(0);
  const [gradCam, setGradCam] = React.useState(true);
  const sample = ASTRA_SAMPLES[sampleIdx];

  return (
    <div className="bg-[#05080F] border border-white/15 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <div className="font-mono-tabular text-xs text-[#94A3B8]">
            Interactive PyTorch Classifier Preview
          </div>
          <div className="font-display text-sm font-semibold text-[#F1F5F9]">
            Select target class &amp; toggle Grad-CAM attribution
          </div>
        </div>
        <button
          type="button"
          onClick={() => setGradCam((v) => !v)}
          className={`px-3 py-1.5 text-xs font-mono-tabular border transition-colors cursor-pointer ${
            gradCam
              ? 'bg-[#E2E8F0] text-[#04060A] border-[#E2E8F0]'
              : 'bg-transparent text-[#CBD5E1] border-white/20 hover:border-white/50'
          }`}
        >
          {gradCam ? 'Grad-CAM: ON' : 'Grad-CAM: OFF'}
        </button>
      </div>

      {/* Target selector */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {ASTRA_SAMPLES.map((s, idx) => (
          <button
            key={s.label}
            type="button"
            onClick={() => setSampleIdx(idx)}
            className={`px-3 py-1.5 text-xs font-mono-tabular border transition-colors cursor-pointer ${
              idx === sampleIdx
                ? 'border-white/50 bg-[#121A2B] text-white'
                : 'border-white/10 text-[#94A3B8] hover:text-white'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Visual viewport */}
        <div className="md:col-span-6 relative aspect-video border border-white/15 bg-[#090E19] overflow-hidden flex items-center justify-center">
          {/* Vector silhouette per class */}
          <svg viewBox="0 0 240 135" className="w-full h-full">
            <defs>
              <radialGradient id="gradcamHeat" cx={`${sample.hotspot.x}%`} cy={`${sample.hotspot.y}%`} r="32%">
                <stop offset="0%" stopColor="rgba(239,68,68,0.68)" />
                <stop offset="48%" stopColor="rgba(245,158,11,0.38)" />
                <stop offset="100%" stopColor="rgba(59,130,246,0)" />
              </radialGradient>
            </defs>
            {/* Reference grid */}
            <path d="M0 45h240M0 90h240M80 0v135M160 0v135" stroke="rgba(148,163,184,0.1)" strokeWidth="1" />
            {sample.label === 'aircraft' && (
              <polygon
                points="45,76 115,62 150,36 168,36 146,64 196,60 205,68 150,76 165,98 148,98 122,79 62,84"
                fill="#94A3B8"
                fillOpacity="0.35"
                stroke="#E2E8F0"
                strokeWidth="1.4"
              />
            )}
            {sample.label === 'drone' && (
              <g stroke="#E2E8F0" strokeWidth="1.4" fill="#94A3B8" fillOpacity="0.35">
                <polygon points="55,68 120,62 185,68 120,74" />
                <rect x="108" y="54" width="24" height="24" rx="2" />
                <line x1="65" y1="68" x2="65" y2="54" />
                <line x1="175" y1="68" x2="175" y2="54" />
              </g>
            )}
            {sample.label === 'helicopter' && (
              <g stroke="#E2E8F0" strokeWidth="1.4" fill="#94A3B8" fillOpacity="0.35">
                <line x1="48" y1="42" x2="178" y2="42" strokeWidth="2" />
                <line x1="113" y1="42" x2="113" y2="56" />
                <ellipse cx="113" cy="68" rx="34" ry="15" />
                <line x1="147" y1="68" x2="195" y2="62" />
                <line x1="195" y1="54" x2="195" y2="70" />
              </g>
            )}
            {sample.label === 'military-vehicle' && (
              <g stroke="#E2E8F0" strokeWidth="1.4" fill="#94A3B8" fillOpacity="0.35">
                <rect x="64" y="68" width="108" height="24" rx="4" />
                <rect x="86" y="52" width="56" height="16" rx="2" />
                <line x1="142" y1="58" x2="196" y2="55" strokeWidth="2.2" />
              </g>
            )}
            {sample.label === 'naval' && (
              <g stroke="#E2E8F0" strokeWidth="1.4" fill="#94A3B8" fillOpacity="0.35">
                <polygon points="44,82 198,82 182,98 56,98" />
                <rect x="88" y="60" width="52" height="22" />
                <line x1="114" y1="42" x2="114" y2="60" />
              </g>
            )}
            {gradCam && <rect x="0" y="0" width="240" height="135" fill="url(#gradcamHeat)" />}
            {/* Bounding box */}
            <rect
              x="40"
              y="32"
              width="160"
              height="74"
              fill="none"
              stroke="rgba(226,232,240,0.65)"
              strokeDasharray="4 3"
              strokeWidth="1"
            />
          </svg>
          <div className="absolute bottom-2 left-2.5 font-mono-tabular text-[11px] text-[#E2E8F0]">
            Predicted: {sample.label} ({sample.scores[0].pct}%)
          </div>
        </div>

        {/* Confidence bars */}
        <div className="md:col-span-6 space-y-2.5">
          <div className="text-xs font-medium text-[#CBD5E1]">{sample.title}</div>
          {sample.scores.map((row) => (
            <div key={row.cls} className="space-y-1">
              <div className="flex justify-between text-xs font-mono-tabular text-[#94A3B8]">
                <span>{row.cls}</span>
                <span>{row.pct}%</span>
              </div>
              <div className="h-1.5 bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#E2E8F0] transition-all duration-300"
                  style={{ width: `${row.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. ParkingSystem: YOLOv8 Smart Parking bay monitor & plate reader          */
/* -------------------------------------------------------------------------- */
interface BayState {
  id: string;
  occupied: boolean;
  plate: string;
}

const INITIAL_BAYS: BayState[] = [
  { id: 'S-01', occupied: true, plate: 'KA-01-MX-4821' },
  { id: 'S-02', occupied: false, plate: '—' },
  { id: 'S-03', occupied: true, plate: 'KA-04-ER-9012' },
  { id: 'S-04', occupied: false, plate: '—' },
  { id: 'S-05', occupied: true, plate: 'KA-05-BL-3318' },
  { id: 'S-06', occupied: false, plate: '—' },
];

const RANDOM_PLATES = ['KA-01-TR-7740', 'KA-03-BM-1024', 'KA-53-VS-8891', 'KA-02-CP-5419'];

const ParkingSystemSimulator: React.FC = () => {
  const [bays, setBays] = React.useState<BayState[]>(INITIAL_BAYS);
  const [lastPlate, setLastPlate] = React.useState('KA-05-BL-3318');

  const toggleBay = (idx: number) => {
    setBays((prev) =>
      prev.map((b, i) => {
        if (i !== idx) return b;
        if (b.occupied) return { ...b, occupied: false, plate: '—' };
        const nextPlate = RANDOM_PLATES[Math.floor(Math.random() * RANDOM_PLATES.length)];
        setLastPlate(nextPlate);
        return { ...b, occupied: true, plate: nextPlate };
      }),
    );
  };

  const openCount = bays.filter((b) => !b.occupied).length;

  return (
    <div className="bg-[#05080F] border border-white/15 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <div className="font-mono-tabular text-xs text-[#94A3B8]">
            YOLOv8 Slot Occupancy &amp; Plate Sync Simulation
          </div>
          <div className="font-display text-sm font-semibold text-[#F1F5F9]">
            Click any bay polygon to simulate vehicle entry or exit
          </div>
        </div>
        <div className="font-mono-tabular text-xs text-[#E2E8F0]">
          Available: {openCount} / {bays.length}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {bays.map((bay, idx) => (
          <button
            key={bay.id}
            type="button"
            onClick={() => toggleBay(idx)}
            className={`p-4 border text-left transition-colors cursor-pointer ${
              bay.occupied
                ? 'border-amber-400/45 bg-amber-500/10 hover:bg-amber-500/15'
                : 'border-emerald-400/45 bg-emerald-500/10 hover:bg-emerald-500/15'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-mono-tabular">
              <span className="text-[#F1F5F9]">{bay.id}</span>
              <span className={bay.occupied ? 'text-amber-300' : 'text-emerald-300'}>
                {bay.occupied ? 'Occupied' : 'Free'}
              </span>
            </div>
            <div className="mt-3 font-mono-tabular text-xs text-[#CBD5E1]">{bay.plate}</div>
          </button>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-[#94A3B8]">
        <span>Last ANPR Plate Read: {lastPlate}</span>
        <span>Supabase Slot Sync: Ready</span>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Mentalist: 68-point facial landmark geometry live visualizer            */
/* -------------------------------------------------------------------------- */
const MentalistSimulator: React.FC = () => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [targetLetter, setTargetLetter] = React.useState('A');
  const [phase, setPhase] = React.useState<'Train' | 'Test'>('Train');

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;

    // Approximate 68-landmark face coordinates normalized in [0..1]
    const basePoints: Array<[number, number]> = [];
    // Jawline (17)
    for (let i = 0; i < 17; i++) {
      const a = Math.PI * (0.12 + (i / 16) * 0.76);
      basePoints.push([0.5 - Math.cos(a) * 0.28, 0.42 + Math.sin(a) * 0.4]);
    }
    // Brows (10)
    for (let i = 0; i < 5; i++) basePoints.push([0.3 + i * 0.035, 0.34 - Math.sin((i / 4) * Math.PI) * 0.03]);
    for (let i = 0; i < 5; i++) basePoints.push([0.56 + i * 0.035, 0.34 - Math.sin((i / 4) * Math.PI) * 0.03]);
    // Nose bridge + base (9)
    for (let i = 0; i < 4; i++) basePoints.push([0.5, 0.38 + i * 0.06]);
    for (let i = 0; i < 5; i++) basePoints.push([0.44 + i * 0.03, 0.6]);
    // Eyes (12)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      basePoints.push([0.37 + Math.cos(a) * 0.05, 0.42 + Math.sin(a) * 0.025]);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      basePoints.push([0.63 + Math.cos(a) * 0.05, 0.42 + Math.sin(a) * 0.025]);
    }
    // Mouth (20)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      basePoints.push([0.5 + Math.cos(a) * 0.1, 0.71 + Math.sin(a) * 0.04]);
    }

    const draw = () => {
      t += 0.03;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = '#070B13';
      ctx.fillRect(0, 0, w, h);

      const jitterX = Math.sin(t * 0.8) * 3;
      const jitterY = Math.cos(t * 0.6) * 2;

      // Connect contour segments
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 17; i++) {
        const [nx, ny] = basePoints[i];
        const px = nx * w + jitterX;
        const py = ny * h + jitterY;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Landmark nodes
      for (let i = 0; i < basePoints.length; i++) {
        const [nx, ny] = basePoints[i];
        const blink = i >= 36 && i < 48 ? Math.sin(t * 1.4) * 1.5 : 0;
        const px = nx * w + jitterX;
        const py = ny * h + jitterY + blink;
        ctx.fillStyle = i >= 36 && i < 48 ? '#93C5FD' : '#F1F5F9';
        ctx.beginPath();
        ctx.arc(px, py, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="bg-[#05080F] border border-white/15 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <div className="font-mono-tabular text-xs text-[#94A3B8]">
            68-Point Cognitive Geometry Visualizer
          </div>
          <div className="font-display text-sm font-semibold text-[#F1F5F9]">
            Live facial landmark vector tracking ({phase} Loop · Target &ldquo;{targetLetter}&rdquo;)
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(['Train', 'Test'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setPhase(mode)}
              className={`px-3 py-1 text-xs font-mono-tabular border cursor-pointer ${
                phase === mode
                  ? 'bg-[#E2E8F0] text-[#04060A] border-[#E2E8F0]'
                  : 'border-white/20 text-[#94A3B8] hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-6 border border-white/15 overflow-hidden">
          <canvas ref={canvasRef} width={360} height={220} className="w-full h-auto block" />
        </div>
        <div className="md:col-span-6 space-y-3">
          <div className="text-xs font-mono-tabular text-[#94A3B8]">Focus Letter Sample</div>
          <div className="flex flex-wrap gap-1.5">
            {['A', 'E', 'M', 'S', 'X'].map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setTargetLetter(l)}
                className={`w-8 h-8 text-xs font-mono-tabular border cursor-pointer ${
                  targetLetter === l
                    ? 'border-white bg-[#131C2E] text-white'
                    : 'border-white/15 text-[#94A3B8] hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="pt-2 border-t border-white/10 space-y-1.5 text-xs font-mono-tabular text-[#CBD5E1]">
            <div>Eye Aperture Ratio: 0.31 rad</div>
            <div>Brow Tension Delta: +0.08</div>
            <div>Head Stability: 98.2% steady</div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. MentionDot (MISSED.): Browser thread-to-briefing parser                 */
/* -------------------------------------------------------------------------- */
const SAMPLE_THREADS = [
  {
    name: 'Hackathon Team Sync',
    raw: `Alex: Pushing final YOLOv8 weights by 6pm today.\nPriya: URGENT - API staging auth token expired, need fix before demo.\nBibek: Let's finalize React + Supabase for the booking monitor.\nAlex: Demo freeze is tomorrow 10:00 AM.`,
    summary: 'YOLOv8 weights push scheduled for 6 PM; staging auth fix blocking demo.',
    actNow: 'Refresh expired staging auth token before demo.',
    deadline: 'Demo freeze tomorrow at 10:00 AM.',
    decision: 'Standardized booking monitor on React + Supabase.',
  },
  {
    name: 'Lab Submission Thread',
    raw: `Prof: Upload your Dockerfiles by Friday 5 PM.\nRohan: @bibek can you verify CPU inference latency on AstraVision?\nBibek: Confirmed, Grad-CAM exports clean PNG heatmaps under 400ms.`,
    summary: 'Dockerized CPU inference verified under 400ms for Grad-CAM outputs.',
    actNow: '@bibek confirm final Dockerfile tag in repo.',
    deadline: 'Dockerfile upload due Friday 5:00 PM.',
    decision: 'CPU-first PyTorch profile selected for grading.',
  },
];

const MentionDotSimulator: React.FC<{ liveUrl?: string }> = ({ liveUrl }) => {
  const [threadIdx, setThreadIdx] = React.useState(0);
  const t = SAMPLE_THREADS[threadIdx];

  return (
    <div className="bg-[#05080F] border border-white/15 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <div className="font-mono-tabular text-xs text-[#94A3B8]">
            Client-Side Briefing Engine (MISSED.)
          </div>
          <div className="font-display text-sm font-semibold text-[#F1F5F9]">
            Switch sample group threads to inspect extracted briefings
          </div>
        </div>
        <div className="flex items-center gap-2">
          {SAMPLE_THREADS.map((item, idx) => (
            <button
              key={item.name}
              type="button"
              onClick={() => setThreadIdx(idx)}
              className={`px-3 py-1 text-xs font-mono-tabular border cursor-pointer ${
                idx === threadIdx
                  ? 'bg-[#E2E8F0] text-[#04060A] border-[#E2E8F0]'
                  : 'border-white/20 text-[#94A3B8] hover:text-white'
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="min-w-0 border border-white/10 bg-[#080C16] p-3.5">
          <div className="text-[11px] font-mono-tabular text-[#64748B] mb-2">Raw Thread</div>
          <pre className="whitespace-pre-wrap break-words text-xs leading-relaxed text-[#94A3B8] font-sans">
            {t.raw}
          </pre>
        </div>

        <div className="min-w-0 border border-white/10 bg-[#080C16] p-3.5 space-y-2.5 text-xs break-words">
          <div>
            <span className="font-mono-tabular text-[#64748B]">Summary: </span>
            <span className="text-[#F1F5F9]">{t.summary}</span>
          </div>
          <div>
            <span className="font-mono-tabular text-amber-300">Act Now: </span>
            <span className="text-[#CBD5E1]">{t.actNow}</span>
          </div>
          <div>
            <span className="font-mono-tabular text-[#93C5FD]">Deadline: </span>
            <span className="text-[#CBD5E1]">{t.deadline}</span>
          </div>
          <div>
            <span className="font-mono-tabular text-emerald-300">Decision: </span>
            <span className="text-[#CBD5E1]">{t.decision}</span>
          </div>
        </div>
      </div>

      {liveUrl && (
        <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E2E8F0] hover:text-white"
          >
            <span>Open Full App on Vercel</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. The Velvet Hall (Stake): Live fest table & chip leaderboard simulator   */
/* -------------------------------------------------------------------------- */
const StakeSimulator: React.FC<{ liveUrl?: string }> = ({ liveUrl }) => {
  const [chips, setChips] = React.useState(1200);
  const [handResult, setHandResult] = React.useState<string>('Ready at Table 01 · Velvet Lounge');

  const dealHand = () => {
    const delta = Math.random() > 0.45 ? 150 : -100;
    setChips((c) => Math.max(100, c + delta));
    setHandResult(
      delta > 0
        ? `Won +${delta} play chips (Flush draw cleared)`
        : `Lost ${Math.abs(delta)} play chips (Folded turn)`,
    );
  };

  return (
    <div className="bg-[#05080F] border border-white/15 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <div className="font-mono-tabular text-xs text-[#94A3B8]">
            Fest Play-Money Table Preview
          </div>
          <div className="font-display text-sm font-semibold text-[#F1F5F9]">
            {handResult}
          </div>
        </div>
        <div className="font-mono-tabular text-sm font-semibold text-[#E2E8F0]">
          Stack: {chips} Chips
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3.5 border border-white/10 bg-[#080C16]">
          <div className="font-mono-tabular text-[#64748B]">Table 01 · Hold&apos;em</div>
          <div className="mt-1 font-display text-sm text-[#F1F5F9]">5 / 6 Seats Taken</div>
        </div>
        <div className="p-3.5 border border-white/10 bg-[#080C16]">
          <div className="font-mono-tabular text-[#64748B]">Table 02 · Blackjack</div>
          <div className="mt-1 font-display text-sm text-[#F1F5F9]">3 / 5 Seats Taken</div>
        </div>
        <div className="p-3.5 border border-white/10 bg-[#080C16] flex items-center justify-between">
          <button
            type="button"
            onClick={dealHand}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 bg-[#E2E8F0] text-[#04060A] font-semibold cursor-pointer hover:bg-white transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Play Sample Hand</span>
          </button>
        </div>
      </div>

      {liveUrl && (
        <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E2E8F0] hover:text-white"
          >
            <span>Open Live Fest App</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. DynamicRepoSimulator: Interactive Architecture Sandbox for Synced Repos */
/* -------------------------------------------------------------------------- */
const DynamicRepoSimulator: React.FC<{ project: ProjectItem }> = ({ project }) => {
  const spec = project.demoSpec ?? {
    modeLabel: 'Interactive Repository Sandbox',
    tagline: `Execution walkthrough for ${project.title}`,
    pipelineSteps: [
      {
        label: 'Initialize Runtime',
        detail: `Loads ${project.stack.slice(0, 2).join(' + ')} modules from repository.`,
        latency: '14ms',
      },
      {
        label: 'Execute Core Logic',
        detail: project.highlights[0] ?? project.description,
        latency: '32ms',
      },
      {
        label: 'Emit Verified Result',
        detail: project.highlights[1] ?? 'Produces structured output and completes run cleanly.',
        latency: '12ms',
      },
    ],
    metrics: [
      { label: 'Domain', value: project.domain === 'vision' ? 'AI / Vision' : 'Web / Full-Stack' },
      { label: 'Primary Stack', value: project.stack[0] ?? 'TypeScript' },
      { label: 'Year', value: project.year },
    ],
    sampleCommand: `git clone ${project.repoUrl}.git`,
  };

  const [activeStep, setActiveStep] = React.useState(0);
  const [running, setRunning] = React.useState(false);
  const [copiedCmd, setCopiedCmd] = React.useState(false);

  const runSequence = () => {
    setRunning(true);
    setActiveStep(0);
    spec.pipelineSteps.forEach((_, idx) => {
      window.setTimeout(() => {
        setActiveStep(idx);
        if (idx === spec.pipelineSteps.length - 1) {
          setRunning(false);
        }
      }, idx * 420);
    });
  };

  const copyCommand = () => {
    void navigator.clipboard?.writeText(spec.sampleCommand);
    setCopiedCmd(true);
    window.setTimeout(() => setCopiedCmd(false), 1800);
  };

  const currentStage = spec.pipelineSteps[activeStep] ?? spec.pipelineSteps[0];

  return (
    <div className="bg-[#05080F] border border-white/15 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <div className="font-mono-tabular text-xs text-[#94A3B8]">{spec.modeLabel}</div>
          <div className="font-display text-sm font-semibold text-[#F1F5F9]">{spec.tagline}</div>
        </div>
        <button
          type="button"
          onClick={runSequence}
          disabled={running}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-60 text-white transition-colors cursor-pointer"
        >
          <Play className="w-3 h-3" />
          <span>{running ? 'Running...' : 'Step Pipeline'}</span>
        </button>
      </div>

      {/* Stage selector */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {spec.pipelineSteps.map((step, idx) => {
          const active = idx === activeStep;
          return (
            <button
              key={step.label}
              type="button"
              onClick={() => setActiveStep(idx)}
              className={`p-3 border text-left transition-colors cursor-pointer ${
                active
                  ? 'border-[#EF4444] bg-[#EF4444]/12 text-white'
                  : 'border-white/15 bg-[#070B13] text-[#94A3B8] hover:text-white'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                <span className={active ? 'text-[#EF4444]' : 'text-[#64748B]'}>
                  0{idx + 1}
                </span>
                <span>{step.latency}</span>
              </div>
              <div className="mt-1.5 text-xs font-medium text-[#F1F5F9]">{step.label}</div>
            </button>
          );
        })}
      </div>

      {/* Active stage trace + metrics */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-7 min-w-0 border border-white/10 bg-[#04060A] p-3.5">
          <div className="font-mono-tabular text-[11px] text-[#EF4444]">
            Stage 0{activeStep + 1} · {currentStage?.label}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1] break-words">
            {currentStage?.detail}
          </p>
        </div>

        <div className="md:col-span-5 min-w-0 border border-white/10 bg-[#04060A] p-3.5 space-y-2 text-xs font-mono-tabular">
          {spec.metrics.map((m) => (
            <div key={m.label} className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-[#94A3B8] truncate">{m.label}</span>
              <span className="text-[#F1F5F9] shrink-0">{m.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#94A3B8] min-w-0 w-full sm:w-auto sm:flex-1">
          <code className="text-[#CBD5E1] truncate min-w-0 flex-1">{spec.sampleCommand}</code>
          <button
            type="button"
            onClick={copyCommand}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] border border-white/15 hover:border-white/40 text-[#CBD5E1] hover:text-white cursor-pointer shrink-0"
          >
            {copiedCmd ? <Check className="w-3 h-3 text-[#EF4444]" /> : <Copy className="w-3 h-3" />}
            <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {project.liveUrl && (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E2E8F0] hover:text-white shrink-0"
          >
            <span>Open Live Deployment</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </div>
  );
};
