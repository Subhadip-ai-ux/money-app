import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response, type NextFunction } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

interface StoredCredential {
  salt: string;
  hash: string;
}

interface SessionRecord {
  createdAt: number;
  expiresAt: number;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
let claimedCredential: StoredCredential | null = null;
const activeSessions = new Map<string, SessionRecord>();

function hashPassword(password: string, salt?: string): StoredCredential {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, record] of activeSessions.entries()) {
    if (record.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
}

function requireAdminToken(req: Request, res: Response, next: NextFunction): void {
  pruneExpiredSessions();
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const session = activeSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Check whether an admin passcode is configured via env or claimed on first run
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envConfigured = getEnvPasscode().length > 0;
    const claimed = claimedCredential !== null;
    res.json({
      configured: envConfigured || claimed,
      authMode: envConfigured ? 'env' : claimed ? 'claimed' : 'setup-required',
    });
  });

  // One-time first-run admin setup (disabled once claimed or when ADMIN_PASSCODE is set)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const envPasscode = getEnvPasscode();
    if (envPasscode.length > 0) {
      res.status(409).json({
        error: 'Admin passcode is already managed by server environment settings.',
      });
      return;
    }
    if (claimedCredential !== null) {
      res.status(409).json({
        error: 'Admin password has already been claimed. Please sign in.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirm = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }
    if (confirm && password !== confirm) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    claimedCredential = hashPassword(password);
    const token = crypto.randomBytes(32).toString('base64url');
    const now = Date.now();
    activeSessions.set(token, { createdAt: now, expiresAt: now + SESSION_TTL_MS });
    res.status(201).json({
      token,
      expiresAt: now + SESSION_TTL_MS,
      authMode: 'claimed',
    });
  });

  // Secure password verification using timingSafeEqual
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || password.length > 128) {
      res.status(400).json({ error: 'Enter a valid admin password.' });
      return;
    }

    const envPasscode = getEnvPasscode();
    let valid = false;

    if (envPasscode.length > 0) {
      const providedDigest = crypto.createHash('sha256').update(password).digest('hex');
      const expectedDigest = crypto.createHash('sha256').update(envPasscode).digest('hex');
      valid = timingSafeEqualHex(providedDigest, expectedDigest);
    } else if (claimedCredential !== null) {
      const candidate = hashPassword(password, claimedCredential.salt);
      valid = timingSafeEqualHex(candidate.hash, claimedCredential.hash);
    } else {
      res.status(409).json({
        error: 'Admin password is not configured yet. Complete first-run setup first.',
      });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    pruneExpiredSessions();
    const token = crypto.randomBytes(32).toString('base64url');
    const now = Date.now();
    activeSessions.set(token, { createdAt: now, expiresAt: now + SESSION_TTL_MS });
    res.json({
      token,
      expiresAt: now + SESSION_TTL_MS,
      authMode: envPasscode.length > 0 ? 'env' : 'claimed',
    });
  });

  app.get('/api/admin/verify', requireAdminToken, (_req: Request, res: Response) => {
    res.json({ valid: true });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ loggedOut: true });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PayMint server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start PayMint server:', err);
  process.exit(1);
});
