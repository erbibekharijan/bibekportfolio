export type SectionId = 'home' | 'overview' | 'projects' | 'skills' | 'about' | 'contact';

export type ProjectCategory = 'all' | 'featured' | 'vision' | 'web';

export interface DynamicDemoSpec {
  modeLabel: string;
  tagline: string;
  pipelineSteps: Array<{
    label: string;
    detail: string;
    latency: string;
  }>;
  metrics: Array<{
    label: string;
    value: string;
  }>;
  sampleCommand: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  domain: 'vision' | 'web';
  category: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  stack: string[];
  year: string;
  repoUrl: string;
  liveUrl?: string;
  highlights: string[];
  featured?: boolean;
  autoSynced?: boolean;
  demoSpec?: DynamicDemoSpec;
}

export interface FeedEventItem {
  id?: string;
  index: string;
  date: string;
  tag: string;
  title: string;
  detail: string;
  location?: string;
  organization?: string;
}

export interface SkillGroup {
  index: string;
  category: string;
  summary: string;
  items: string[];
}

export interface MilestoneItem {
  id?: string;
  period: string;
  title: string;
  organization: string;
  detail: string;
  location: string;
}

export interface ProfileData {
  name: string;
  academicYearLabel: string;
  degreeProgram: string;
  collegeShort: string;
  role: string;
  headline: string;
  shortBio: string;
  currentFocus: string;
  academicStatus: string;
  currentCgpa?: string;
  portraitImage: string;
  location: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  instagramUrl: string;
}

export interface PortfolioState {
  profile: ProfileData;
  latestFeed: FeedEventItem[];
  projects: ProjectItem[];
  skillGroups: SkillGroup[];
  experienceAndHackathons: MilestoneItem[];
  education: MilestoneItem[];
  updatedAt: string;
}

export const PROFILE: ProfileData = {
  name: 'Bibek Harijan',
  academicYearLabel: 'First-Year',
  degreeProgram: 'B.E. CSE',
  collegeShort: 'BMSIT&M Bengaluru',
  role: 'First-Year B.E. CSE Student · BMSIT&M Bengaluru',
  headline: 'Software & Computer Vision Developer.',
  shortBio:
    'I am a first-year B.E. Computer Science & Engineering student at BMS Institute of Technology & Management, Bengaluru (originally from Bardaghat, Nepal). I learn by building real software—combining PyTorch and YOLOv8 computer vision pipelines with clean TypeScript web applications.',
  currentFocus:
    'Focused on algorithms, systems programming, AI/ML engineering, and student hackathon teams.',
  academicStatus: 'Currently in 1st Year',
  currentCgpa: '',
  portraitImage: '/src/assets/images/gh_avatar.jpg',
  location: 'Bengaluru, India · Bardaghat-4, Nawalparasi, Nepal',
  email: 'harijandh@gmail.com',
  githubUrl: 'https://github.com/erbibekharijan',
  linkedinUrl: 'https://www.linkedin.com/in/bibekharijan/',
  instagramUrl: 'https://www.instagram.com/bibekharijan57/',
};

export const LATEST_FEED: FeedEventItem[] = [
  {
    id: 'signal-odyssey',
    index: '01',
    date: '2026',
    tag: '1st Place Winner',
    title: 'Signal Odyssey · BMSIT&M',
    organization: 'Technical Competition · BMSIT&M',
    location: 'BMSIT&M Bengaluru',
    detail:
      'Won 1st Place at Signal Odyssey, solving applied signal processing and engineering challenges at BMSIT&M.',
  },
  {
    id: 'protocol-x',
    index: '02',
    date: '2026',
    tag: 'PALS Technical Event',
    title: 'Protocol X · BMSIT&M',
    organization: 'Organized by PALS · BMSIT&M',
    location: 'BMSIT&M Bengaluru',
    detail:
      'Attended Protocol X organized by PALS at BMSIT&M, collaborating across engineering problem-solving sessions.',
  },
  {
    id: 'decodex-starforge',
    index: '03',
    date: '2026',
    tag: 'National CTF & Hackathon',
    title: 'DecodeX & StarForge 2026',
    organization: 'IEEE SPS & Software Track · BMSIT&M',
    location: 'BMSIT&M Bengaluru',
    detail:
      'Competed in the IEEE SPS DecodeX Signal Processing CTF and the 24-hour national StarForge 2026 hackathon.',
  },
  {
    id: 'unstop-gcloud',
    index: '04',
    date: '2026',
    tag: '10/10 Batches Completed',
    title: 'Unstop × Google Cloud Workshop',
    organization: '10 / 10 Batches Completed',
    location: 'Online · Bengaluru',
    detail:
      'Successfully completed all 10 batches of the Unstop × Google Cloud Workshop on cloud fundamentals and workflows.',
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'astravision',
    index: '01',
    domain: 'vision',
    category: 'Computer Vision · PyTorch',
    title: 'AstraVision',
    subtitle: 'Defence Object Recognition & Grad-CAM',
    description:
      'CPU-first PyTorch classification engine for defence object recognition. Identifies aircraft, drones, helicopters, armoured vehicles, and naval vessels with uncertainty calibration and Grad-CAM heatmaps.',
    image: '/src/assets/images/project_astravision_1796562468982.jpg',
    stack: ['Python', 'PyTorch', 'Grad-CAM', 'Streamlit', 'Docker'],
    year: '2026',
    repoUrl: 'https://github.com/erbibekharijan/AstraVision',
    featured: true,
    highlights: [
      'Five-class defence imagery classifier tuned for CPU inference',
      'Grad-CAM visual attribution & low-confidence uncertainty alerts',
    ],
  },
  {
    id: 'parkingsystem',
    index: '02',
    domain: 'vision',
    category: 'Applied AI · Real-Time Telemetry',
    title: 'ParkingSystem',
    subtitle: 'Hackathon Smart Parking Brain',
    description:
      'Computer vision parking orchestration combining YOLOv8 slot occupancy detection, automated license plate recognition, and live PostgreSQL/Supabase synchronization with a web booking monitor.',
    image: '/src/assets/images/project_parkingsystem_1796562468608.jpg',
    stack: ['Python', 'YOLOv8', 'OpenCV', 'Supabase', 'JavaScript'],
    year: '2026',
    repoUrl: 'https://github.com/erbibekharijan/ParkingSystem',
    featured: true,
    highlights: [
      'YOLOv8m multi-slot occupancy pipeline with interactive polygon marking',
      'Live plate detection synced directly to Supabase slot tables',
    ],
  },
  {
    id: 'mentalist',
    index: '03',
    domain: 'vision',
    category: 'Browser Vision · TypeScript',
    title: 'Mentalist',
    subtitle: 'Cognitive Geometry & Landmark Analysis',
    description:
      'Camera-based observation instrument analyzing 68-point facial landmark geometry—eye aperture, brow tension, blink cadence, and head stability—through an on-device supervised training loop.',
    image: '/src/assets/images/project_mentalist_1796562471243.jpg',
    stack: ['TypeScript', 'React', 'Face-API', 'Recharts', 'Tailwind CSS'],
    year: '2026',
    repoUrl: 'https://github.com/erbibekharijan/mentalist',
    featured: true,
    highlights: [
      'Zero-cloud 68-point facial geometry extraction in the browser',
      'Interactive 8-second Train, Test, and Calibration measurement loop',
    ],
  },
  {
    id: 'mentiondot',
    index: '04',
    domain: 'web',
    category: 'Web Engineering · Privacy-First',
    title: 'MentionDot (MISSED.)',
    subtitle: 'Explainable Conversation Briefing',
    description:
      'Browser-native conversation parser converting high-volume team threads into evidence-backed executive summaries, ranked urgent tasks, calendar cutoffs, and finalized engineering decisions.',
    image: '/src/assets/images/project_mentiondot_1796562469867.jpg',
    stack: ['TypeScript', 'React', 'Node.js', 'Vitest', 'Explainable Rules'],
    year: '2026',
    repoUrl: 'https://github.com/erbibekharijan/MentionDot',
    liveUrl: 'https://mention-dot.vercel.app',
    featured: true,
    highlights: [
      'Deterministic explainable rules running entirely client-side',
      'Separates urgent action items, deadlines, and agreed decisions',
    ],
  },
  {
    id: 'stake',
    index: '05',
    domain: 'web',
    category: 'Full-Stack · Express & Supabase',
    title: 'The Velvet Hall',
    subtitle: 'Syntax & Stakes Fest Platform',
    description:
      'Play-money college fest gaming platform engineered with Express, TypeScript, and Supabase—featuring live table seat availability, instant chip onboarding, and real-time leaderboard synchronization.',
    image: '/src/assets/images/project_velvet_hall_1796562469859.jpg',
    stack: ['TypeScript', 'React', 'Express', 'Supabase', 'Motion'],
    year: '2026',
    repoUrl: 'https://github.com/erbibekharijan/stake',
    liveUrl: 'https://stake-dun-six.vercel.app',
    featured: true,
    highlights: [
      'Full-stack Express & Supabase real-time table state management',
      'Instant fest chip provisioning and multi-table seat tracking',
    ],
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    index: '01',
    category: 'Languages & Foundations',
    summary: 'Typed application logic, systems scripting, and relational querying.',
    items: ['TypeScript', 'Python', 'JavaScript', 'C', 'SQL', 'PHP', 'HTML5 / CSS3'],
  },
  {
    index: '02',
    category: 'AI & Computer Vision',
    summary: 'Real-time spatial inference, facial geometry, and model interpretability.',
    items: ['PyTorch', 'YOLOv8', 'OpenCV', 'Grad-CAM', 'Face-API (68-pt)', 'Streamlit'],
  },
  {
    index: '03',
    category: 'Web & Backend Systems',
    summary: 'Interactive interfaces backed by structured databases and REST APIs.',
    items: ['React 19', 'Canvas2D / Motion', 'Express.js', 'Node.js', 'Tailwind CSS', 'Supabase / PostgreSQL'],
  },
  {
    index: '04',
    category: 'Tooling & Workflows',
    summary: 'Reproducible environments, testing, and rapid deployment pipelines.',
    items: ['Git / GitHub', 'Docker', 'Vite', 'Vitest', 'Vercel', 'Linux CLI'],
  },
];

export const EXPERIENCE_AND_HACKATHONS: MilestoneItem[] = [
  {
    id: 'exp-signal-odyssey',
    period: '2026',
    title: 'Signal Odyssey — 1st Place Winner',
    organization: 'Technical Competition · BMSIT&M',
    detail:
      'Secured 1st Place at Signal Odyssey, competing in technical signal analysis and engineering challenges.',
    location: 'BMSIT&M Bengaluru',
  },
  {
    id: 'exp-protocol-x',
    period: '2026',
    title: 'Protocol X — PALS at BMSIT&M',
    organization: 'Organized by PALS · BMSIT&M',
    detail:
      'Attended Protocol X by PALS at BMSIT&M, participating in interactive engineering sessions, team challenges, and campus innovation talks.',
    location: 'BMSIT&M Bengaluru',
  },
  {
    id: 'exp-unstop-gcloud',
    period: '2026',
    title: 'Unstop × Google Cloud Workshop',
    organization: '10 / 10 Batches Completed',
    detail:
      'Successfully completed all 10 batches of the Unstop × Google Cloud Workshop covering cloud architecture and practical labs.',
    location: 'Online · Bengaluru',
  },
  {
    id: 'exp-decodex',
    period: '2026',
    title: 'DecodeX — Signal Processing & CTF',
    organization: 'IEEE Signal Processing Society · BMSIT&M',
    detail:
      'Attended and competed in the national-level Signal Processing & Capture The Flag technical challenge focused on decoding audio, sensor, and signal datasets.',
    location: 'BMSIT&M Bengaluru',
  },
  {
    id: 'exp-starforge',
    period: '2026',
    title: 'StarForge 24-Hour National Hackathon',
    organization: 'Software Track · BMSIT&M',
    detail:
      'Participated in the 24-hour national-level space-themed hackathon at BMSIT&M, engineering and pitching rapid full-stack and AI software prototypes.',
    location: 'BMSIT&M Bengaluru',
  },
  {
    id: 'exp-dream-tech',
    period: '2024',
    title: 'Web Engineering Foundations',
    organization: 'Dream Technical College',
    detail:
      'Completed intensive hands-on training in HTML5, CSS3, JavaScript, and responsive web fundamentals.',
    location: 'Nawalparasi, Nepal',
  },
];

export const EDUCATION: MilestoneItem[] = [
  {
    id: 'edu-bmsit',
    period: '2025 — Present',
    title: 'B.E. in Computer Science & Engineering',
    organization: 'BMS Institute of Technology & Management (BMSIT&M)',
    detail:
      'First-year undergraduate focused on algorithms, systems programming, AI/ML engineering, and student hackathon teams.',
    location: 'Bengaluru, Karnataka',
  },
  {
    id: 'edu-plus2',
    period: '2023 — 2025',
    title: '+2 Higher Secondary (Science Stream)',
    organization: 'Kumudini English Boarding School',
    detail:
      'Physics, Chemistry, Mathematics, Computer Science, English, and Nepali · Graduated with 3.52 GPA.',
    location: 'Nawalparasi, Nepal',
  },
  {
    id: 'edu-secondary',
    period: '2021 — 2023',
    title: 'Secondary Education (Class 9–10)',
    organization: 'Kumudini English Boarding School',
    detail:
      'Science, Mathematics, Optional Mathematics, and Computer Science · Graduated with 3.75 GPA.',
    location: 'Nawalparasi, Nepal',
  },
];

export const DEFAULT_PORTFOLIO_STATE: PortfolioState = {
  profile: PROFILE,
  latestFeed: LATEST_FEED,
  projects: PROJECTS,
  skillGroups: SKILL_GROUPS,
  experienceAndHackathons: EXPERIENCE_AND_HACKATHONS,
  education: EDUCATION,
  updatedAt: '2026-04-01T00:00:00.000Z',
};
