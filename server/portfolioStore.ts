import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  DEFAULT_PORTFOLIO_STATE,
  type DynamicDemoSpec,
  type FeedEventItem,
  type MilestoneItem,
  type PortfolioState,
  type ProjectItem,
} from '../src/data/portfolio.ts';

const GITHUB_OWNER = 'erbibekharijan';
const ROOT_DIR = process.cwd();
const BUNDLED_DATA_DIR = path.resolve(ROOT_DIR, 'data');
const TMP_DATA_DIR = '/tmp/bibek-portfolio-data';
const GENERATED_DIR = path.resolve(ROOT_DIR, 'public', 'generated');

function resolveWritableDataDir(): string {
  try {
    fs.mkdirSync(BUNDLED_DATA_DIR, { recursive: true });
    fs.accessSync(BUNDLED_DATA_DIR, fs.constants.W_OK);
    return BUNDLED_DATA_DIR;
  } catch {
    fs.mkdirSync(TMP_DATA_DIR, { recursive: true });
    return TMP_DATA_DIR;
  }
}

const DATA_DIR = resolveWritableDataDir();
const STATE_FILE = path.resolve(DATA_DIR, 'portfolio-state.json');
const BUNDLED_STATE_FILE = path.resolve(BUNDLED_DATA_DIR, 'portfolio-state.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

// Ephemeral in-memory fallback for signing session tokens when SESSION_SECRET env is unset
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

interface AdminAuthRecord {
  passwordHash: string;
  claimedAt: string;
}

export interface SessionPayload {
  sub: 'admin';
  iat: number;
  exp: number;
}

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SESSION_SECRET;
}

function ensureSafePath(baseDir: string, targetPath: string): string {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (
    resolvedTarget !== resolvedBase &&
    !resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)
  ) {
    throw new Error('Unsafe file path rejected.');
  }
  return resolvedTarget;
}

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  try {
    fs.mkdirSync(GENERATED_DIR, { recursive: true });
  } catch {
    // Ignore when running on read-only serverless FS
  }
}

function cloneDefaultState(): PortfolioState {
  return JSON.parse(JSON.stringify(DEFAULT_PORTFOLIO_STATE)) as PortfolioState;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function isValidHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* Auth Helpers (Server-Only Secrets & Scrypt Hashing)                        */
/* -------------------------------------------------------------------------- */

function readAuthRecord(): AdminAuthRecord | null {
  try {
    const safePath = ensureSafePath(DATA_DIR, AUTH_FILE);
    if (!fs.existsSync(safePath)) return null;
    const raw = fs.readFileSync(safePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminAuthRecord>;
    if (typeof parsed.passwordHash === 'string' && parsed.passwordHash.includes(':')) {
      return {
        passwordHash: parsed.passwordHash,
        claimedAt: typeof parsed.claimedAt === 'string' ? parsed.claimedAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function hashPassword(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyHashedPassword(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexDigest] = parts;
  if (!salt || !hexDigest) return false;
  const expectedBuf = Buffer.from(hexDigest, 'hex');
  const actualBuf = crypto.scryptSync(passcode, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function constantTimeCompareEnv(input: string, envSecret: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envSecret).digest();
  return crypto.timingSafeEqual(a, b);
}

export function getAuthStatus(): {
  configuredViaEnv: boolean;
  claimed: boolean;
  needsInitialSetup: boolean;
  githubCommitEnabled: boolean;
} {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim() ?? '';
  const record = readAuthRecord();
  const configuredViaEnv = envPasscode.length > 0;
  const claimed = configuredViaEnv || record !== null;
  const githubCommitEnabled = Boolean(
    process.env.GITHUB_TOKEN?.trim() && process.env.GITHUB_REPO?.trim(),
  );
  return {
    configuredViaEnv,
    claimed,
    needsInitialSetup: !claimed,
    githubCommitEnabled,
  };
}

export function claimInitialAdminPasscode(passcode: string): { ok: boolean; error?: string } {
  const status = getAuthStatus();
  if (status.claimed) {
    return { ok: false, error: 'Admin access is already configured.' };
  }
  const clean = passcode.trim();
  if (clean.length < 8 || clean.length > 128) {
    return { ok: false, error: 'Passcode must be between 8 and 128 characters.' };
  }
  ensureDirs();
  const safePath = ensureSafePath(DATA_DIR, AUTH_FILE);
  const record: AdminAuthRecord = {
    passwordHash: hashPassword(clean),
    claimedAt: new Date().toISOString(),
  };
  fs.writeFileSync(safePath, JSON.stringify(record, null, 2), 'utf8');
  return { ok: true };
}

export function verifyAdminPasscode(passcode: string): boolean {
  const clean = passcode.trim();
  if (!clean) return false;

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode && envPasscode.length > 0) {
    return constantTimeCompareEnv(clean, envPasscode);
  }

  const record = readAuthRecord();
  if (!record) return false;
  return verifyHashedPassword(clean, record.passwordHash);
}

export function issueSessionToken(): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    sub: 'admin',
    iat: now,
    exp: now + 60 * 60 * 4, // 4 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token?: string): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as Partial<SessionPayload>;
    const now = Math.floor(Date.now() / 1000);
    if (parsed.sub !== 'admin' || typeof parsed.exp !== 'number' || parsed.exp < now) {
      return null;
    }
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Portfolio State Store & Optional GitHub Repository Commit Persistence      */
/* -------------------------------------------------------------------------- */

function normalizeIndices(state: PortfolioState): PortfolioState {
  state.projects = state.projects.map((p, i) => ({
    ...p,
    index: String(i + 1).padStart(2, '0'),
  }));
  state.latestFeed = state.latestFeed.map((e, i) => ({
    ...e,
    index: String(i + 1).padStart(2, '0'),
  }));
  state.updatedAt = new Date().toISOString();
  return state;
}

export function loadPortfolioState(): PortfolioState {
  ensureDirs();
  const safePath = ensureSafePath(DATA_DIR, STATE_FILE);
  const sourcePath = fs.existsSync(safePath)
    ? safePath
    : fs.existsSync(BUNDLED_STATE_FILE)
      ? BUNDLED_STATE_FILE
      : null;

  if (!sourcePath) {
    const seeded = normalizeIndices(cloneDefaultState());
    try {
      fs.writeFileSync(safePath, JSON.stringify(seeded, null, 2), 'utf8');
    } catch {
      // Ignore write errors in read-only edge runtimes
    }
    return seeded;
  }

  try {
    const raw = fs.readFileSync(sourcePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PortfolioState>;
    const fallback = cloneDefaultState();
    return {
      profile: { ...fallback.profile, ...(parsed.profile ?? {}) },
      latestFeed: Array.isArray(parsed.latestFeed) ? parsed.latestFeed : fallback.latestFeed,
      projects: Array.isArray(parsed.projects) ? parsed.projects : fallback.projects,
      skillGroups: Array.isArray(parsed.skillGroups) ? parsed.skillGroups : fallback.skillGroups,
      experienceAndHackathons: Array.isArray(parsed.experienceAndHackathons)
        ? parsed.experienceAndHackathons
        : fallback.experienceAndHackathons,
      education: Array.isArray(parsed.education) ? parsed.education : fallback.education,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : fallback.updatedAt,
    };
  } catch {
    return cloneDefaultState();
  }
}

async function commitFileToGitHub(
  repoPath: string,
  contentUtf8: string,
  commitMessage: string,
): Promise<{ committed: boolean; note?: string }> {
  const token = process.env.GITHUB_TOKEN?.trim();
  const repo = process.env.GITHUB_REPO?.trim();
  if (!token || !repo) {
    return { committed: false };
  }

  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
    return { committed: false, note: 'Invalid GITHUB_REPO format (expected owner/repo).' };
  }

  const cleanRepoPath = repoPath.replace(/^\/+/, '');
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${cleanRepoPath}`;

  try {
    let existingSha: string | undefined;
    const headResp = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'bibek-portfolio-admin',
      },
    });
    if (headResp.ok) {
      const existing = (await headResp.json()) as { sha?: string };
      existingSha = existing.sha;
    }

    const putResp = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'bibek-portfolio-admin',
      },
      body: JSON.stringify({
        message: commitMessage,
        content: Buffer.from(contentUtf8, 'utf8').toString('base64'),
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });

    if (!putResp.ok) {
      return {
        committed: false,
        note: `GitHub API returned ${putResp.status} while committing ${cleanRepoPath}.`,
      };
    }

    return { committed: true };
  } catch (err) {
    return {
      committed: false,
      note: err instanceof Error ? err.message : 'GitHub commit error.',
    };
  }
}

export async function savePortfolioState(
  nextState: PortfolioState,
  commitMessage: string,
): Promise<{ state: PortfolioState; githubCommitted: boolean; githubNote?: string }> {
  ensureDirs();
  const normalized = normalizeIndices(nextState);
  const serialized = JSON.stringify(normalized, null, 2);
  const safePath = ensureSafePath(DATA_DIR, STATE_FILE);
  fs.writeFileSync(safePath, serialized, 'utf8');

  const ghResult = await commitFileToGitHub(
    'data/portfolio-state.json',
    serialized,
    commitMessage,
  );

  return {
    state: normalized,
    githubCommitted: ghResult.committed,
    githubNote: ghResult.note,
  };
}

/* -------------------------------------------------------------------------- */
/* Themed Architectural SVG Visual Generator (16:9 Obsidian & Crimson)        */
/* -------------------------------------------------------------------------- */

type VisualMotif = 'radar' | 'grid' | 'network' | 'terminal' | 'waves';

function generateThemedSvg(
  projectTitle: string,
  category: string,
  stack: string[],
  motif: VisualMotif,
): string {
  const title = escapeXml(projectTitle.slice(0, 32));
  const cat = escapeXml(category.slice(0, 40));
  const stackLine = escapeXml(stack.slice(0, 4).join(' · '));

  let geometry = '';
  if (motif === 'radar') {
    geometry = `
      <circle cx="480" cy="240" r="145" fill="none" stroke="#EF4444" stroke-opacity="0.32" stroke-width="1.5"/>
      <circle cx="480" cy="240" r="95" fill="none" stroke="#94A3B8" stroke-opacity="0.25" stroke-width="1" stroke-dasharray="5 5"/>
      <circle cx="480" cy="240" r="46" fill="none" stroke="#EF4444" stroke-opacity="0.65" stroke-width="1.5"/>
      <line x1="310" y1="240" x2="650" y2="240" stroke="#94A3B8" stroke-opacity="0.2" stroke-width="1"/>
      <line x1="480" y1="75" x2="480" y2="405" stroke="#94A3B8" stroke-opacity="0.2" stroke-width="1"/>
      <path d="M480 240 L592 148 A145 145 0 0 1 625 240 Z" fill="#EF4444" fill-opacity="0.14"/>
      <rect x="405" y="165" width="150" height="120" fill="none" stroke="#F87171" stroke-width="1.4" stroke-dasharray="6 4"/>
      <circle cx="526" cy="202" r="5" fill="#EF4444"/>
    `;
  } else if (motif === 'network') {
    geometry = `
      <g stroke="#94A3B8" stroke-opacity="0.3" stroke-width="1.2">
        <line x1="250" y1="150" x2="440" y2="210"/>
        <line x1="250" y1="290" x2="440" y2="210"/>
        <line x1="250" y1="150" x2="440" y2="310"/>
        <line x1="440" y1="210" x2="650" y2="165"/>
        <line x1="440" y1="310" x2="650" y2="275"/>
        <line x1="440" y1="210" x2="650" y2="275"/>
      </g>
      <circle cx="250" cy="150" r="8" fill="#0F172A" stroke="#E2E8F0" stroke-width="1.6"/>
      <circle cx="250" cy="290" r="8" fill="#0F172A" stroke="#E2E8F0" stroke-width="1.6"/>
      <circle cx="440" cy="210" r="11" fill="#EF4444" fill-opacity="0.25" stroke="#EF4444" stroke-width="2"/>
      <circle cx="440" cy="310" r="9" fill="#0F172A" stroke="#94A3B8" stroke-width="1.6"/>
      <circle cx="650" cy="165" r="9" fill="#0F172A" stroke="#EF4444" stroke-width="1.6"/>
      <circle cx="650" cy="275" r="9" fill="#0F172A" stroke="#E2E8F0" stroke-width="1.6"/>
    `;
  } else if (motif === 'waves') {
    geometry = `
      <path d="M120 260 Q 240 160, 360 250 T 600 220 T 840 245" fill="none" stroke="#EF4444" stroke-width="2.2" stroke-opacity="0.85"/>
      <path d="M120 280 Q 250 340, 380 250 T 620 275 T 840 230" fill="none" stroke="#94A3B8" stroke-width="1.2" stroke-opacity="0.45"/>
      <path d="M120 240 Q 220 210, 340 260 T 580 190 T 840 265" fill="none" stroke="#E2E8F0" stroke-width="1" stroke-opacity="0.25"/>
      <rect x="410" y="170" width="140" height="140" fill="none" stroke="#EF4444" stroke-opacity="0.35" stroke-dasharray="4 4"/>
    `;
  } else if (motif === 'terminal') {
    geometry = `
      <rect x="210" y="105" width="540" height="270" fill="#060A12" stroke="#FFFFFF" stroke-opacity="0.18"/>
      <line x1="210" y1="142" x2="750" y2="142" stroke="#FFFFFF" stroke-opacity="0.14"/>
      <rect x="232" y="119" width="10" height="10" fill="#EF4444"/>
      <rect x="250" y="119" width="10" height="10" fill="#475569"/>
      <rect x="268" y="119" width="10" height="10" fill="#475569"/>
      <rect x="240" y="172" width="190" height="10" fill="#EF4444" fill-opacity="0.72"/>
      <rect x="240" y="200" width="330" height="8" fill="#CBD5E1" fill-opacity="0.35"/>
      <rect x="240" y="224" width="280" height="8" fill="#94A3B8" fill-opacity="0.28"/>
      <rect x="240" y="248" width="390" height="8" fill="#94A3B8" fill-opacity="0.24"/>
      <rect x="240" y="288" width="140" height="26" fill="#EF4444" fill-opacity="0.18" stroke="#EF4444" stroke-opacity="0.75"/>
    `;
  } else {
    geometry = `
      <rect x="230" y="115" width="500" height="250" fill="none" stroke="#FFFFFF" stroke-opacity="0.16"/>
      <rect x="260" y="145" width="135" height="88" fill="#EF4444" fill-opacity="0.12" stroke="#EF4444" stroke-opacity="0.7"/>
      <rect x="415" y="145" width="135" height="88" fill="#0F172A" stroke="#FFFFFF" stroke-opacity="0.18"/>
      <rect x="570" y="145" width="130" height="88" fill="#0F172A" stroke="#FFFFFF" stroke-opacity="0.18"/>
      <rect x="260" y="250" width="290" height="85" fill="#0F172A" stroke="#FFFFFF" stroke-opacity="0.18"/>
      <rect x="570" y="250" width="130" height="85" fill="#EF4444" fill-opacity="0.08" stroke="#EF4444" stroke-opacity="0.45"/>
    `;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">
  <defs>
    <radialGradient id="crimsonGlow" cx="50%" cy="44%" r="54%">
      <stop offset="0%" stop-color="#EF4444" stop-opacity="0.20"/>
      <stop offset="55%" stop-color="#0B1220" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#04060A" stop-opacity="1"/>
    </radialGradient>
    <pattern id="dotGrid" width="32" height="32" patternUnits="userSpaceOnUse">
      <circle cx="1.5" cy="1.5" r="1" fill="#94A3B8" fill-opacity="0.22"/>
    </pattern>
  </defs>
  <rect width="960" height="540" fill="#04060A"/>
  <rect width="960" height="540" fill="url(#dotGrid)"/>
  <rect width="960" height="540" fill="url(#crimsonGlow)"/>
  <g stroke="#FFFFFF" stroke-opacity="0.06" stroke-width="1">
    <line x1="0" y1="135" x2="960" y2="135"/>
    <line x1="0" y1="405" x2="960" y2="405"/>
    <line x1="160" y1="0" x2="160" y2="540"/>
    <line x1="800" y1="0" x2="800" y2="540"/>
  </g>
  ${geometry}
  <text x="64" y="72" fill="#EF4444" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" letter-spacing="1">${cat}</text>
  <text x="64" y="454" fill="#F1F5F9" font-family="system-ui, -apple-system, sans-serif" font-weight="600" font-size="38">${title}</text>
  <text x="64" y="488" fill="#94A3B8" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16">${stackLine}</text>
</svg>`;
}

/* -------------------------------------------------------------------------- */
/* GitHub Repository Scanner + Lightweight Server-Side Gemini Structuring     */
/* -------------------------------------------------------------------------- */

interface GitHubRepoApi {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  topics?: string[];
  homepage: string | null;
  fork: boolean;
  archived: boolean;
  stargazers_count: number;
  updated_at: string;
  pushed_at: string;
}

function buildFallbackProject(
  repo: GitHubRepoApi,
  readmeText: string,
  indexNum: number,
): { project: ProjectItem; motif: VisualMotif } {
  const textBlob = `${repo.name} ${repo.description ?? ''} ${(repo.topics ?? []).join(' ')} ${readmeText}`.toLowerCase();
  const isVision =
    /vision|yolo|pytorch|opencv|camera|face|landmark|detection|model|ml|ai|neural|grad-cam/.test(
      textBlob,
    );
  const domain: 'vision' | 'web' = isVision ? 'vision' : 'web';
  const lang = repo.language?.trim() || (domain === 'vision' ? 'Python' : 'TypeScript');
  const cleanTitle = repo.name
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const stackSet = new Set<string>([lang]);
  for (const topic of repo.topics ?? []) {
    if (stackSet.size < 5) stackSet.add(topic);
  }
  if (stackSet.size < 3) {
    stackSet.add(domain === 'vision' ? 'Applied AI' : 'Full-Stack');
    stackSet.add('GitHub');
  }

  const stack = Array.from(stackSet).slice(0, 5);
  const description =
    repo.description?.trim() ||
    `${cleanTitle} repository on GitHub engineered with ${stack.slice(0, 3).join(', ')}.`;

  const slug = repo.name.toLowerCase().replace(/[^a-z0-9-_]/g, '-');
  const year = (repo.pushed_at || repo.updated_at || '').slice(0, 4) || String(new Date().getFullYear());
  const category = `${domain === 'vision' ? 'Applied AI & Vision' : 'Web Engineering'} · ${lang}`;
  const motif: VisualMotif = domain === 'vision' ? 'radar' : 'terminal';

  const demoSpec: DynamicDemoSpec = {
    modeLabel: domain === 'vision' ? 'Inference & Pipeline Runner' : 'Application Architecture Runner',
    tagline: `Interactive stage simulation derived from ${repo.full_name}`,
    pipelineSteps: [
      {
        label: 'Ingest Input',
        detail: `Loads structured payload or raw stream for ${cleanTitle}.`,
        latency: '14ms',
      },
      {
        label: domain === 'vision' ? 'Feature Extraction' : 'Core Processing',
        detail: `Executes primary ${lang} pipeline (${stack.slice(0, 2).join(' + ')}).`,
        latency: '38ms',
      },
      {
        label: 'Output & Sync',
        detail: 'Formats deterministic result cards and logs execution trace.',
        latency: '11ms',
      },
    ],
    metrics: [
      { label: 'Primary Runtime', value: lang },
      { label: 'Domain Track', value: domain === 'vision' ? 'AI / CV' : 'Web / Systems' },
      { label: 'Repository Year', value: year },
    ],
    sampleCommand: `git clone ${repo.html_url}.git`,
  };

  const project: ProjectItem = {
    id: slug,
    index: String(indexNum).padStart(2, '0'),
    domain,
    category,
    title: cleanTitle,
    subtitle: `${lang} Open-Source Repository`,
    description,
    image: `/generated/${slug}.svg`,
    stack,
    year,
    repoUrl: repo.html_url,
    liveUrl: isValidHttpUrl(repo.homepage ?? undefined) ? (repo.homepage as string) : undefined,
    highlights: [
      `Built with ${stack.slice(0, 3).join(', ')} and maintained at github.com/${repo.full_name}`,
      domain === 'vision'
        ? 'Designed for real-time model inspection and reproducible local execution'
        : 'Structured architecture ready for interactive deployment and collaboration',
    ],
    autoSynced: true,
    demoSpec,
  };

  return { project, motif };
}

async function structureRepoWithGemini(
  repo: GitHubRepoApi,
  readmeText: string,
  indexNum: number,
): Promise<{ project: ProjectItem; motif: VisualMotif }> {
  const fallback = buildFallbackProject(repo, readmeText, indexNum);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return fallback;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const prompt = `Analyze this GitHub repository for a developer portfolio.
Repository Name: ${repo.name}
Description: ${repo.description ?? 'None'}
Primary Language: ${repo.language ?? 'Unknown'}
Topics: ${(repo.topics ?? []).join(', ') || 'None'}
Homepage: ${repo.homepage ?? 'None'}
README excerpt:
${readmeText.slice(0, 3200) || 'No README provided.'}

Return structured, factual engineering portfolio metadata in English.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            domain: { type: Type.STRING, enum: ['vision', 'web'] },
            category: { type: Type.STRING },
            description: { type: Type.STRING },
            stack: { type: Type.ARRAY, items: { type: Type.STRING } },
            highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            visualMotif: {
              type: Type.STRING,
              enum: ['radar', 'grid', 'network', 'terminal', 'waves'],
            },
            modeLabel: { type: Type.STRING },
            tagline: { type: Type.STRING },
            pipelineSteps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  detail: { type: Type.STRING },
                  latency: { type: Type.STRING },
                },
                required: ['label', 'detail', 'latency'],
              },
            },
            metrics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  value: { type: Type.STRING },
                },
                required: ['label', 'value'],
              },
            },
            sampleCommand: { type: Type.STRING },
          },
          required: [
            'title',
            'subtitle',
            'domain',
            'category',
            'description',
            'stack',
            'highlights',
            'visualMotif',
            'modeLabel',
            'tagline',
            'pipelineSteps',
            'metrics',
            'sampleCommand',
          ],
        },
      },
    });

    const text = response.text;
    if (!text) return fallback;
    const data = JSON.parse(text) as {
      title: string;
      subtitle: string;
      domain: 'vision' | 'web';
      category: string;
      description: string;
      stack: string[];
      highlights: string[];
      visualMotif: VisualMotif;
      modeLabel: string;
      tagline: string;
      pipelineSteps: Array<{ label: string; detail: string; latency: string }>;
      metrics: Array<{ label: string; value: string }>;
      sampleCommand: string;
    };

    const slug = fallback.project.id;
    const project: ProjectItem = {
      ...fallback.project,
      domain: data.domain === 'vision' ? 'vision' : 'web',
      title: data.title?.trim() || fallback.project.title,
      subtitle: data.subtitle?.trim() || fallback.project.subtitle,
      category: data.category?.trim() || fallback.project.category,
      description: data.description?.trim() || fallback.project.description,
      stack:
        Array.isArray(data.stack) && data.stack.length > 0
          ? data.stack.slice(0, 5)
          : fallback.project.stack,
      highlights:
        Array.isArray(data.highlights) && data.highlights.length > 0
          ? data.highlights.slice(0, 3)
          : fallback.project.highlights,
      image: `/generated/${slug}.svg`,
      autoSynced: true,
      demoSpec: {
        modeLabel: data.modeLabel || fallback.project.demoSpec!.modeLabel,
        tagline: data.tagline || fallback.project.demoSpec!.tagline,
        pipelineSteps:
          Array.isArray(data.pipelineSteps) && data.pipelineSteps.length > 0
            ? data.pipelineSteps.slice(0, 4)
            : fallback.project.demoSpec!.pipelineSteps,
        metrics:
          Array.isArray(data.metrics) && data.metrics.length > 0
            ? data.metrics.slice(0, 3)
            : fallback.project.demoSpec!.metrics,
        sampleCommand: data.sampleCommand || fallback.project.demoSpec!.sampleCommand,
      },
    };

    const validMotifs: VisualMotif[] = ['radar', 'grid', 'network', 'terminal', 'waves'];
    const motif = validMotifs.includes(data.visualMotif) ? data.visualMotif : fallback.motif;
    return { project, motif };
  } catch {
    return fallback;
  }
}

export async function syncGitHubRepositories(): Promise<{
  scannedCount: number;
  addedProjects: ProjectItem[];
  state: PortfolioState;
  githubCommitted: boolean;
  githubNote?: string;
}> {
  const current = loadPortfolioState();
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'bibek-portfolio-sync',
  };
  if (process.env.GITHUB_TOKEN?.trim()) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }

  const resp = await fetch(
    `https://api.github.com/users/${GITHUB_OWNER}/repos?sort=updated&per_page=30`,
    { headers },
  );
  if (!resp.ok) {
    throw new Error(`GitHub API error (${resp.status}) while scanning ${GITHUB_OWNER} repos.`);
  }

  const repos = (await resp.json()) as GitHubRepoApi[];
  const existingUrlSet = new Set(
    current.projects.map((p) => p.repoUrl.toLowerCase().replace(/\/+$/, '')),
  );
  const existingIdSet = new Set(current.projects.map((p) => p.id.toLowerCase()));

  // Ignore profile README repo, forks without changes, and already-tracked projects
  const newRepos = repos.filter((r) => {
    if (r.archived || r.fork) return false;
    if (r.name.toLowerCase() === GITHUB_OWNER.toLowerCase()) return false;
    const normalizedUrl = r.html_url.toLowerCase().replace(/\/+$/, '');
    const slug = r.name.toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    return !existingUrlSet.has(normalizedUrl) && !existingIdSet.has(slug);
  });

  if (newRepos.length === 0) {
    return {
      scannedCount: repos.length,
      addedProjects: [],
      state: current,
      githubCommitted: false,
    };
  }

  const addedProjects: ProjectItem[] = [];
  let runningIdx = current.projects.length;

  for (const repo of newRepos.slice(0, 6)) {
    runningIdx += 1;
    let readmeText = '';
    try {
      const readmeResp = await fetch(
        `https://api.github.com/repos/${GITHUB_OWNER}/${encodeURIComponent(repo.name)}/readme`,
        {
          headers: {
            ...headers,
            Accept: 'application/vnd.github.raw+json',
          },
        },
      );
      if (readmeResp.ok) {
        readmeText = await readmeResp.text();
      }
    } catch {
      readmeText = '';
    }

    const { project, motif } = await structureRepoWithGemini(repo, readmeText, runningIdx);
    const svgXml = generateThemedSvg(project.title, project.category, project.stack, motif);

    ensureDirs();
    try {
      const safeSvgPath = ensureSafePath(GENERATED_DIR, path.join(GENERATED_DIR, `${project.id}.svg`));
      fs.writeFileSync(safeSvgPath, svgXml, 'utf8');
    } catch {
      // On read-only serverless filesystems (e.g. Vercel), embed inline SVG URI so image renders cleanly right away
      project.image = `data:image/svg+xml;base64,${Buffer.from(svgXml, 'utf8').toString('base64')}`;
    }
    await commitFileToGitHub(
      `public/generated/${project.id}.svg`,
      svgXml,
      `chore(portfolio): add generated cover for ${project.title}`,
    );

    addedProjects.push(project);
  }

  const updatedState: PortfolioState = {
    ...current,
    projects: [...current.projects, ...addedProjects],
  };

  const saved = await savePortfolioState(
    updatedState,
    `feat(portfolio): sync ${addedProjects.length} GitHub project(s)`,
  );

  return {
    scannedCount: repos.length,
    addedProjects,
    state: saved.state,
    githubCommitted: saved.githubCommitted,
    githubNote: saved.githubNote,
  };
}

/* -------------------------------------------------------------------------- */
/* Event / Hackathon Creation & Academic Year Progression                     */
/* -------------------------------------------------------------------------- */

export interface NewEventInput {
  title: string;
  outcome: string;
  date: string;
  organization: string;
  location: string;
  detail: string;
}

export async function addHackathonEvent(input: NewEventInput): Promise<{
  state: PortfolioState;
  githubCommitted: boolean;
  githubNote?: string;
}> {
  const title = input.title.trim().slice(0, 120);
  const outcome = input.outcome.trim().slice(0, 60) || 'Participated';
  const date = input.date.trim().slice(0, 32) || String(new Date().getFullYear());
  const organization = input.organization.trim().slice(0, 120) || 'Engineering Event';
  const location = input.location.trim().slice(0, 100) || 'Bengaluru, India';
  const detail = input.detail.trim().slice(0, 500);

  if (!title || !detail) {
    throw new Error('Event title and description are required.');
  }

  const eventId = `evt-${Date.now()}`;
  const current = loadPortfolioState();

  const newFeedItem: FeedEventItem = {
    id: eventId,
    index: '01',
    date,
    tag: outcome,
    title,
    organization,
    location,
    detail,
  };

  const milestoneTitle =
    outcome.toLowerCase().includes('win') || outcome.toLowerCase().includes('1st')
      ? `${title} — ${outcome}`
      : title;

  const newMilestone: MilestoneItem = {
    id: eventId,
    period: date,
    title: milestoneTitle,
    organization: outcome === 'Participated' ? organization : `${outcome} · ${organization}`,
    detail,
    location,
  };

  const updatedState: PortfolioState = {
    ...current,
    latestFeed: [newFeedItem, ...current.latestFeed],
    experienceAndHackathons: [newMilestone, ...current.experienceAndHackathons],
  };

  return savePortfolioState(updatedState, `feat(portfolio): add hackathon event "${title}"`);
}

export async function removePortfolioItem(
  kind: 'event' | 'project',
  itemId: string,
): Promise<{
  state: PortfolioState;
  githubCommitted: boolean;
  githubNote?: string;
}> {
  const current = loadPortfolioState();
  const cleanId = itemId.trim();
  if (!cleanId) throw new Error('Item id is required.');

  if (kind === 'event') {
    const updatedState: PortfolioState = {
      ...current,
      latestFeed: current.latestFeed.filter((f) => f.id !== cleanId),
      experienceAndHackathons: current.experienceAndHackathons.filter((m) => m.id !== cleanId),
    };
    return savePortfolioState(updatedState, `chore(portfolio): remove event ${cleanId}`);
  }

  // Only allow deleting auto-synced or additional repos if >1 remain
  if (current.projects.length <= 1) {
    throw new Error('At least one project must remain on the portfolio.');
  }
  const updatedState: PortfolioState = {
    ...current,
    projects: current.projects.filter((p) => p.id !== cleanId),
  };
  return savePortfolioState(updatedState, `chore(portfolio): remove project ${cleanId}`);
}

export interface EducationUpdateInput {
  academicYearLabel: 'First-Year' | 'Second-Year' | 'Third-Year' | 'Fourth-Year' | 'Graduate';
  completedYearNote: string;
  period: string;
  cgpa?: string;
  currentFocus: string;
}

const VALID_YEARS = new Set([
  'First-Year',
  'Second-Year',
  'Third-Year',
  'Fourth-Year',
  'Graduate',
]);

export async function updateAcademicProgress(input: EducationUpdateInput): Promise<{
  state: PortfolioState;
  githubCommitted: boolean;
  githubNote?: string;
}> {
  if (!VALID_YEARS.has(input.academicYearLabel)) {
    throw new Error('Invalid academic year selection.');
  }

  const current = loadPortfolioState();
  const yearLabel = input.academicYearLabel;
  const degreeProgram = current.profile.degreeProgram || 'B.E. CSE';
  const collegeShort = current.profile.collegeShort || 'BMSIT&M Bengaluru';
  const cgpaClean = input.cgpa?.trim().slice(0, 32) ?? '';
  const focusClean =
    input.currentFocus.trim().slice(0, 280) || current.profile.currentFocus;
  const completedClean = input.completedYearNote.trim().slice(0, 120);
  const periodClean = input.period.trim().slice(0, 48) || '2025 — Present';

  const roleText =
    yearLabel === 'Graduate'
      ? `${degreeProgram} Graduate · ${collegeShort}`
      : `${yearLabel} ${degreeProgram} Student · ${collegeShort}`;

  const yearLower = yearLabel.toLowerCase();
  const shortBio =
    yearLabel === 'Graduate'
      ? `I am a B.E. Computer Science & Engineering graduate from BMS Institute of Technology & Management, Bengaluru (originally from Bardaghat, Nepal). I learn by building real software—combining PyTorch and YOLOv8 computer vision pipelines with clean TypeScript web applications.`
      : `I am a ${yearLower} B.E. Computer Science & Engineering student at BMS Institute of Technology & Management, Bengaluru (originally from Bardaghat, Nepal). I learn by building real software—combining PyTorch and YOLOv8 computer vision pipelines with clean TypeScript web applications.`;

  const detailSegments = [
    completedClean || `${yearLabel} undergraduate`,
    focusClean,
    cgpaClean ? `Current Score: ${cgpaClean}` : '',
  ].filter(Boolean);

  const updatedEducation = current.education.map((edu, idx) => {
    if (idx !== 0) return edu;
    return {
      ...edu,
      period: periodClean,
      title:
        yearLabel === 'Graduate'
          ? 'B.E. in Computer Science & Engineering (Completed)'
          : `B.E. in Computer Science & Engineering (${yearLabel})`,
      detail: detailSegments.join(' · '),
    };
  });

  const updatedState: PortfolioState = {
    ...current,
    profile: {
      ...current.profile,
      academicYearLabel: yearLabel,
      role: roleText,
      shortBio,
      academicStatus: completedClean || `${yearLabel} in progress`,
      currentCgpa: cgpaClean,
      currentFocus: focusClean,
    },
    education: updatedEducation,
  };

  return savePortfolioState(
    updatedState,
    `feat(portfolio): update academic progress to ${yearLabel}`,
  );
}
