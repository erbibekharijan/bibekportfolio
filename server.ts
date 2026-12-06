import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  addHackathonEvent,
  claimInitialAdminPasscode,
  getAuthStatus,
  issueSessionToken,
  loadPortfolioState,
  removePortfolioItem,
  syncGitHubRepositories,
  updateAcademicProgress,
  verifyAdminPasscode,
  verifySessionToken,
} from './server/portfolioStore.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Sliding-window rate limiter for auth endpoints
const authAttempts = new Map<string, number[]>();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 12;

function checkAuthRateLimit(req: Request, res: Response): boolean {
  const ip = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
  const now = Date.now();
  const history = (authAttempts.get(ip) ?? []).filter((ts) => now - ts < AUTH_WINDOW_MS);
  if (history.length >= AUTH_MAX_ATTEMPTS) {
    res.status(429).json({
      error: 'Too many authentication attempts. Please wait a few minutes and try again.',
    });
    return false;
  }
  history.push(now);
  authAttempts.set(ip, history);
  return true;
}

function extractBearer(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Unauthorized. Sign in as admin to continue.' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '512kb' }));

  // Ensure generated assets folder is served directly even if created dynamically at runtime
  const generatedDir = path.resolve(process.cwd(), 'public', 'generated');
  fs.mkdirSync(generatedDir, { recursive: true });
  app.use('/generated', express.static(generatedDir));

  /* ----------------------------- Public Portfolio --------------------------- */
  app.get('/api/portfolio', (_req: Request, res: Response) => {
    try {
      const state = loadPortfolioState();
      res.json(state);
    } catch {
      res.status(500).json({ error: 'Failed to load portfolio state.' });
    }
  });

  /* ----------------------------- Admin Auth Routes -------------------------- */
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const status = getAuthStatus();
    const session = verifySessionToken(extractBearer(req));
    res.json({
      ...status,
      authenticated: Boolean(session),
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    if (!checkAuthRateLimit(req, res)) return;
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = claimInitialAdminPasscode(passcode);
    if (!result.ok) {
      const code = result.error?.includes('already configured') ? 409 : 400;
      res.status(code).json({ error: result.error });
      return;
    }
    const token = issueSessionToken();
    res.status(201).json({ token, authenticated: true });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    if (!checkAuthRateLimit(req, res)) return;
    const status = getAuthStatus();
    if (status.needsInitialSetup) {
      res.status(409).json({
        error: 'No admin passcode configured yet. Complete initial setup first.',
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (!verifyAdminPasscode(passcode)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    const token = issueSessionToken();
    res.json({ token, authenticated: true });
  });

  /* --------------------------- Protected Mutations -------------------------- */
  app.post('/api/admin/sync-github', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const result = await syncGitHubRepositories();
      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'GitHub sync failed.',
      });
    }
  });

  app.post('/api/admin/events', requireAdmin, async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const result = await addHackathonEvent({
        title: typeof body.title === 'string' ? body.title : '',
        outcome: typeof body.outcome === 'string' ? body.outcome : 'Participated',
        date: typeof body.date === 'string' ? body.date : String(new Date().getFullYear()),
        organization: typeof body.organization === 'string' ? body.organization : '',
        location: typeof body.location === 'string' ? body.location : '',
        detail: typeof body.detail === 'string' ? body.detail : '',
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not add event.',
      });
    }
  });

  app.post('/api/admin/education', requireAdmin, async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const result = await updateAcademicProgress({
        academicYearLabel: body.academicYearLabel,
        completedYearNote:
          typeof body.completedYearNote === 'string' ? body.completedYearNote : '',
        period: typeof body.period === 'string' ? body.period : '2025 — Present',
        cgpa: typeof body.cgpa === 'string' ? body.cgpa : '',
        currentFocus: typeof body.currentFocus === 'string' ? body.currentFocus : '',
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not update education details.',
      });
    }
  });

  app.delete('/api/admin/items/:kind/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const kind = req.params.kind === 'project' ? 'project' : req.params.kind === 'event' ? 'event' : null;
      if (!kind) {
        res.status(400).json({ error: 'Invalid item kind.' });
        return;
      }
      const result = await removePortfolioItem(kind, req.params.id);
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not delete item.',
      });
    }
  });

  /* -------------------------- Vite Dev / Static Prod ------------------------ */
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portfolio server running at http://0.0.0.0:${PORT}`);
  });
}

void startServer();
