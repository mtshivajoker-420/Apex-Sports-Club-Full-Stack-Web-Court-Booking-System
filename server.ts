import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { buildProjectReportDocx, ReportMetadata } from './server/reportDocx.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const STANDARD_TIME_SLOTS = [
  '06:00 - 07:00',
  '07:00 - 08:00',
  '08:00 - 09:00',
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '14:00 - 15:00',
  '15:00 - 16:00',
  '16:00 - 17:00',
  '17:00 - 18:00',
  '18:00 - 19:00',
  '19:00 - 20:00',
  '20:00 - 21:00',
  '21:00 - 22:00',
];

const BADMINTON_SYNTHETIC_IMG = '/src/assets/images/badminton_court_1797267357847.jpg';
const BADMINTON_MAPLE_IMG = '/src/assets/images/badminton_maple_court_1797268193202.jpg';
const TENNIS_HARD_IMG = '/src/assets/images/tennis_court_1797267358413.jpg';
const TENNIS_CLAY_IMG = '/src/assets/images/tennis_clay_court_1797268193399.jpg';

// ---------------------------------------------------------------------------
// SQLite Relational Database Setup (5 Core Tables)
// ---------------------------------------------------------------------------
const dbDir = path.resolve(__dirname, 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const db = new DatabaseSync(path.join(dbDir, 'sports_club.db'));
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    user_id       INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name     TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    phone         TEXT NOT NULL,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    salt          TEXT NOT NULL,
    status        TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS admin (
    admin_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name     TEXT NOT NULL,
    username      TEXT NOT NULL UNIQUE,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    salt          TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS courts (
    court_id            INTEGER PRIMARY KEY AUTOINCREMENT,
    court_number        TEXT NOT NULL UNIQUE,
    court_name          TEXT NOT NULL,
    sport_type          TEXT NOT NULL CHECK (sport_type IN ('BADMINTON', 'TENNIS')),
    court_type          TEXT NOT NULL,
    price_per_hour      REAL NOT NULL,
    availability_status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (availability_status IN ('AVAILABLE', 'MAINTENANCE', 'UNAVAILABLE')),
    image_url           TEXT NOT NULL,
    description         TEXT,
    created_at          TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS bookings (
    booking_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_code    TEXT NOT NULL UNIQUE,
    user_id         INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    court_id        INTEGER NOT NULL REFERENCES courts(court_id) ON DELETE CASCADE,
    booking_date    TEXT NOT NULL,
    time_slot       TEXT NOT NULL,
    total_price     REAL NOT NULL,
    booking_status  TEXT NOT NULL DEFAULT 'PENDING' CHECK (booking_status IN ('PENDING', 'APPROVED', 'CONFIRMED', 'REJECTED', 'CANCELLED')),
    notes           TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE UNIQUE INDEX IF NOT EXISTS uq_active_court_slot
    ON bookings(court_id, booking_date, time_slot)
    WHERE booking_status IN ('PENDING', 'APPROVED', 'CONFIRMED');

  CREATE TABLE IF NOT EXISTS payments (
    payment_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_ref TEXT NOT NULL UNIQUE,
    booking_id      INTEGER NOT NULL UNIQUE REFERENCES bookings(booking_id) ON DELETE CASCADE,
    user_id         INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    amount          REAL NOT NULL,
    payment_method  TEXT NOT NULL CHECK (payment_method IN ('CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'CLUB_WALLET')),
    payment_status  TEXT NOT NULL DEFAULT 'PAID' CHECK (payment_status IN ('PAID', 'PENDING', 'REFUNDED', 'FAILED')),
    paid_at         TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// ---------------------------------------------------------------------------
// Password Hashing & Session Helpers
// ---------------------------------------------------------------------------
function hashPassword(plain: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPassword(plain: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(plain, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

interface SessionPayload {
  id: number;
  username: string;
  fullName: string;
  role: 'member' | 'admin';
  exp: number;
}

function signToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function dateOffsetIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Seed Initial Courts, Sample Members & Sample Bookings (Idempotent)
// ---------------------------------------------------------------------------
function seedDatabase() {
  const courtCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM courts').get() as { cnt: number };
  if (courtCountRow.cnt === 0) {
    const insertCourt = db.prepare(`
      INSERT INTO courts (court_number, court_name, sport_type, court_type, price_per_hour, availability_status, image_url, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertCourt.run('B-01', 'Emerald Championship Court 1', 'BADMINTON', 'Indoor Synthetic Mat (BWF Pro)', 550.0, 'AVAILABLE', BADMINTON_SYNTHETIC_IMG, 'Air-conditioned tournament arena with anti-glare LED lighting.');
    insertCourt.run('B-02', 'Emerald Maple Court 2', 'BADMINTON', 'Indoor Sprung Maple Wood', 650.0, 'AVAILABLE', BADMINTON_MAPLE_IMG, 'Shock-absorbent hardwood floor ideal for competitive singles and doubles.');
    insertCourt.run('B-03', 'Emerald Club Court 3', 'BADMINTON', 'Indoor Acrylic Cushion', 500.0, 'MAINTENANCE', BADMINTON_SYNTHETIC_IMG, 'Scheduled net tension and floor resurfacing maintenance.');
    insertCourt.run('T-01', 'Grand Slam Blue Court 1', 'TENNIS', 'Outdoor Hard Court (ITF Pro)', 1000.0, 'AVAILABLE', TENNIS_HARD_IMG, 'Tournament-grade acrylic hard surface with evening floodlights.');
    insertCourt.run('T-02', 'Pavilion Clay-Hybrid Court 2', 'TENNIS', 'Outdoor Clay-Hybrid', 1250.0, 'AVAILABLE', TENNIS_CLAY_IMG, 'Low-impact clay-hybrid court shaded by east club trees.');
    insertCourt.run('T-03', 'Center Pavilion Court 3', 'TENNIS', 'All-Weather Acrylic Hard Court', 1500.0, 'AVAILABLE', TENNIS_HARD_IMG, 'Championship center court with cushioned pro perimeter.');
  } else {
    // Migrate legacy USD-denominated seeded records (< ₹100) to INR rates
    const legacyCourts = db
      .prepare('SELECT COUNT(*) AS cnt FROM courts WHERE price_per_hour < 100')
      .get() as { cnt: number };
    if (legacyCourts.cnt > 0) {
      const rateMap: Array<[string, number]> = [
        ['B-01', 550.0],
        ['B-02', 650.0],
        ['B-03', 500.0],
        ['T-01', 1000.0],
        ['T-02', 1250.0],
        ['T-03', 1500.0],
      ];
      const updateCourtRate = db.prepare(
        'UPDATE courts SET price_per_hour = ? WHERE court_number = ? AND price_per_hour < 100'
      );
      for (const [num, inrRate] of rateMap) {
        updateCourtRate.run(inrRate, num);
      }
      db.exec(`
        UPDATE bookings
        SET total_price = (SELECT c.price_per_hour FROM courts c WHERE c.court_id = bookings.court_id)
        WHERE total_price < 100;
        UPDATE payments
        SET amount = (SELECT b.total_price FROM bookings b WHERE b.booking_id = payments.booking_id)
        WHERE amount < 100;
      `);
    }
  }

  const userCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number };
  if (userCountRow.cnt === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (full_name, email, phone, username, password_hash, salt, status)
      VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')
    `);
    const u1 = hashPassword('Member@123');
    insertUser.run('Alex Morgan', 'alex.morgan@example.com', '+91-98201-23488', 'alex_morgan', u1.hash, u1.salt);
    const u2 = hashPassword('Member@123');
    insertUser.run('Priya Nair', 'priya.nair@example.com', '+91-98450-39144', 'priya_nair', u2.hash, u2.salt);
    const u3 = hashPassword('Member@123');
    insertUser.run('Daniel Lee', 'daniel.lee@example.com', '+91-99001-84211', 'daniel_lee', u3.hash, u3.salt);
  }

  const bookingCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM bookings').get() as { cnt: number };
  if (bookingCountRow.cnt === 0) {
    const insertBooking = db.prepare(`
      INSERT INTO bookings (booking_code, user_id, court_id, booking_date, time_slot, total_price, booking_status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertPayment = db.prepare(`
      INSERT INTO payments (transaction_ref, booking_id, user_id, amount, payment_method, payment_status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const seedRows = [
      { code: 'BK-2026-1001', userId: 1, courtId: 1, date: dateOffsetIso(-4), slot: '07:00 - 08:00', price: 550.0, status: 'CONFIRMED', notes: 'Morning singles drill', txn: 'TXN-900101', method: 'CREDIT_CARD', payStatus: 'PAID' },
      { code: 'BK-2026-1002', userId: 1, courtId: 4, date: dateOffsetIso(2), slot: '17:00 - 18:00', price: 1000.0, status: 'APPROVED', notes: 'Evening tennis session', txn: 'TXN-900102', method: 'UPI', payStatus: 'PAID' },
      { code: 'BK-2026-1003', userId: 2, courtId: 2, date: dateOffsetIso(1), slot: '18:00 - 19:00', price: 650.0, status: 'PENDING', notes: 'Doubles warm-up match', txn: 'TXN-900103', method: 'CLUB_WALLET', payStatus: 'PAID' },
      { code: 'BK-2026-1004', userId: 3, courtId: 5, date: dateOffsetIso(-2), slot: '08:00 - 09:00', price: 1250.0, status: 'CONFIRMED', notes: 'Weekend clay rally', txn: 'TXN-900104', method: 'DEBIT_CARD', payStatus: 'PAID' },
      { code: 'BK-2026-1005', userId: 2, courtId: 1, date: dateOffsetIso(3), slot: '09:00 - 10:00', price: 550.0, status: 'CANCELLED', notes: 'Rescheduled trip', txn: 'TXN-900105', method: 'CREDIT_CARD', payStatus: 'REFUNDED' },
    ];

    for (const s of seedRows) {
      const res = insertBooking.run(s.code, s.userId, s.courtId, s.date, s.slot, s.price, s.status, s.notes);
      insertPayment.run(s.txn, Number(res.lastInsertRowid), s.userId, s.price, s.method, s.payStatus);
    }
  }
}

seedDatabase();

// ---------------------------------------------------------------------------
// Input Validation Helpers
// ---------------------------------------------------------------------------
const EMAIL_RE = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_RE = /^[+0-9\-()\s]{7,20}$/;
const USERNAME_RE = /^[A-Za-z0-9_]{4,30}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidBookableDate(dateStr: string): boolean {
  if (!DATE_RE.test(dateStr)) return false;
  const todayStr = dateOffsetIso(0);
  const maxStr = dateOffsetIso(60);
  return dateStr >= todayStr && dateStr <= maxStr;
}

// ---------------------------------------------------------------------------
// Express App & Auth Middleware
// ---------------------------------------------------------------------------
interface AuthedRequest extends Request {
  auth?: SessionPayload;
}

function extractBearer(req: Request): SessionPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7).trim());
}

function requireMember(req: AuthedRequest, res: Response, next: NextFunction) {
  const auth = extractBearer(req);
  if (!auth || auth.role !== 'member') {
    res.status(401).json({ error: 'Member sign-in required.' });
    return;
  }
  const user = db.prepare('SELECT user_id, status FROM users WHERE user_id = ?').get(auth.id) as
    | { user_id: number; status: string }
    | undefined;
  if (!user || user.status !== 'ACTIVE') {
    res.status(403).json({ error: 'Member account is inactive or suspended.' });
    return;
  }
  req.auth = auth;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const auth = extractBearer(req);
  if (!auth || auth.role !== 'admin') {
    res.status(401).json({ error: 'Administrator sign-in required.' });
    return;
  }
  req.auth = auth;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Courts Catalog
  app.get('/api/courts', (req, res) => {
    const sport = typeof req.query.sport === 'string' ? req.query.sport.toUpperCase() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';

    let sql = 'SELECT * FROM courts WHERE 1=1';
    const params: string[] = [];
    if (sport === 'BADMINTON' || sport === 'TENNIS') {
      sql += ' AND sport_type = ?';
      params.push(sport);
    }
    if (status === 'AVAILABLE' || status === 'MAINTENANCE' || status === 'UNAVAILABLE') {
      sql += ' AND availability_status = ?';
      params.push(status);
    }
    sql += ' ORDER BY sport_type ASC, court_number ASC';

    const courts = db.prepare(sql).all(...params);
    res.json({ courts });
  });

  // Public Time-Slot Availability Checker
  app.get('/api/bookings/availability', (req, res) => {
    const courtId = Number(req.query.courtId);
    const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';

    if (!Number.isInteger(courtId) || courtId <= 0 || !DATE_RE.test(date)) {
      res.status(400).json({ error: 'Valid courtId and date (YYYY-MM-DD) are required.' });
      return;
    }

    const rows = db
      .prepare(
        `SELECT time_slot FROM bookings
         WHERE court_id = ? AND booking_date = ?
         AND booking_status IN ('PENDING', 'APPROVED', 'CONFIRMED')`
      )
      .all(courtId, date) as Array<{ time_slot: string }>;

    const bookedSlots = rows.map((r) => r.time_slot);
    res.json({ standardSlots: STANDARD_TIME_SLOTS, bookedSlots });
  });

  // Member Registration
  app.post('/api/auth/register', (req, res) => {
    const fullName = String(req.body?.fullName || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = String(req.body?.phone || '').trim();
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!PHONE_RE.test(phone)) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (!USERNAME_RE.test(username)) {
      res.status(400).json({ error: 'Username must be 4-30 characters (letters, numbers, underscores).' });
      return;
    }
    if (password.length < 6 || password.length > 64) {
      res.status(400).json({ error: 'Password must be between 6 and 64 characters.' });
      return;
    }

    const dupUser = db.prepare('SELECT 1 FROM users WHERE username = ?').get(username);
    if (dupUser) {
      res.status(409).json({ error: `Username '${username}' is already taken.` });
      return;
    }
    const dupEmail = db.prepare('SELECT 1 FROM users WHERE LOWER(email) = ?').get(email);
    if (dupEmail) {
      res.status(409).json({ error: `An account with email '${email}' already exists.` });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const result = db
      .prepare(
        `INSERT INTO users (full_name, email, phone, username, password_hash, salt, status)
         VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`
      )
      .run(fullName, email, phone, username, hash, salt);

    const userId = Number(result.lastInsertRowid);
    const user = db
      .prepare('SELECT user_id, full_name, email, phone, username, status, created_at FROM users WHERE user_id = ?')
      .get(userId) as {
      user_id: number;
      full_name: string;
      email: string;
      phone: string;
      username: string;
      status: string;
      created_at: string;
    };

    const token = signToken({
      id: user.user_id,
      username: user.username,
      fullName: user.full_name,
      role: 'member',
    });

    res.status(201).json({ token, role: 'member', user });
  });

  // Member Login
  app.post('/api/auth/login', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const row = db
      .prepare(
        'SELECT user_id, full_name, email, phone, username, password_hash, salt, status, created_at FROM users WHERE username = ?'
      )
      .get(username) as
      | {
          user_id: number;
          full_name: string;
          email: string;
          phone: string;
          username: string;
          password_hash: string;
          salt: string;
          status: string;
          created_at: string;
        }
      | undefined;

    if (!row || !verifyPassword(password, row.salt, row.password_hash)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }
    if (row.status !== 'ACTIVE') {
      res.status(403).json({ error: 'Your member account is currently suspended. Contact administration.' });
      return;
    }

    const token = signToken({
      id: row.user_id,
      username: row.username,
      fullName: row.full_name,
      role: 'member',
    });

    res.json({
      token,
      role: 'member',
      user: {
        user_id: row.user_id,
        full_name: row.full_name,
        email: row.email,
        phone: row.phone,
        username: row.username,
        status: row.status,
        created_at: row.created_at,
      },
    });
  });

  // Member Forgot Password Reset
  app.post('/api/auth/forgot-password', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const newPassword = String(req.body?.newPassword || '');

    if (!USERNAME_RE.test(username) || !EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Please provide a valid username and registered email address.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 64) {
      res.status(400).json({ error: 'New password must be between 6 and 64 characters.' });
      return;
    }

    const user = db
      .prepare('SELECT user_id FROM users WHERE username = ? AND LOWER(email) = ?')
      .get(username, email) as { user_id: number } | undefined;

    if (!user) {
      res.status(404).json({ error: 'No matching member found for that username and email.' });
      return;
    }

    const { hash, salt } = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ?, salt = ? WHERE user_id = ?').run(hash, salt, user.user_id);
    res.json({ message: 'Password updated successfully. You may now sign in.' });
  });

  // Admin Portal Status (supports env ADMIN_PASSCODE or first-run inline claim)
  app.get('/api/auth/admin/status', (_req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      res.json({ requiresSetup: false, mode: 'env_passcode' });
      return;
    }
    const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM admin').get() as { cnt: number };
    res.json({
      requiresSetup: countRow.cnt === 0,
      mode: countRow.cnt === 0 ? 'claim_required' : 'claimed',
    });
  });

  // First-Run Inline Admin Account Claim (locked once claimed or if ADMIN_PASSCODE is set)
  app.post('/api/auth/admin/claim', (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      res.status(403).json({ error: 'Admin setup is locked because ADMIN_PASSCODE is configured.' });
      return;
    }

    const fullName = String(req.body?.fullName || '').trim();
    const username = String(req.body?.username || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (fullName.length < 2 || !USERNAME_RE.test(username) || !EMAIL_RE.test(email) || password.length < 6) {
      res.status(400).json({ error: 'Provide valid full name, username (4+ chars), email, and password (6+ chars).' });
      return;
    }

    try {
      db.exec('BEGIN IMMEDIATE');
      const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM admin').get() as { cnt: number };
      if (countRow.cnt > 0) {
        db.exec('ROLLBACK');
        res.status(409).json({ error: 'An administrator account has already been claimed.' });
        return;
      }

      const { hash, salt } = hashPassword(password);
      const result = db
        .prepare('INSERT INTO admin (full_name, username, email, password_hash, salt) VALUES (?, ?, ?, ?, ?)')
        .run(fullName, username, email, hash, salt);
      db.exec('COMMIT');

      const adminId = Number(result.lastInsertRowid);
      const token = signToken({ id: adminId, username, fullName, role: 'admin' });
      res.status(201).json({
        token,
        role: 'admin',
        admin: { admin_id: adminId, full_name: fullName, username, email },
      });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to claim admin account.' });
    }
  });

  // Admin Login
  app.post('/api/auth/admin/login', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      res.status(400).json({ error: 'Administrator username and passcode/password are required.' });
      return;
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      const inputBuf = Buffer.from(password, 'utf8');
      const expectedBuf = Buffer.from(envPasscode, 'utf8');
      if (inputBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(inputBuf, expectedBuf)) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }
      const token = signToken({ id: 1, username, fullName: 'Club Administrator', role: 'admin' });
      res.json({
        token,
        role: 'admin',
        admin: { admin_id: 1, full_name: 'Club Administrator', username, email: 'admin@apexsportsclub.com' },
      });
      return;
    }

    const adminRow = db
      .prepare('SELECT admin_id, full_name, username, email, password_hash, salt FROM admin WHERE username = ?')
      .get(username) as
      | { admin_id: number; full_name: string; username: string; email: string; password_hash: string; salt: string }
      | undefined;

    if (!adminRow || !verifyPassword(password, adminRow.salt, adminRow.password_hash)) {
      res.status(401).json({ error: 'Invalid administrator username or password.' });
      return;
    }

    const token = signToken({
      id: adminRow.admin_id,
      username: adminRow.username,
      fullName: adminRow.full_name,
      role: 'admin',
    });

    res.json({
      token,
      role: 'admin',
      admin: {
        admin_id: adminRow.admin_id,
        full_name: adminRow.full_name,
        username: adminRow.username,
        email: adminRow.email,
      },
    });
  });

  // -------------------------------------------------------------------------
  // Member Booking & History Routes
  // -------------------------------------------------------------------------
  app.get('/api/bookings/my', requireMember, (req: AuthedRequest, res) => {
    const bookings = db
      .prepare(
        `SELECT b.*, c.court_number, c.court_name, c.sport_type, c.court_type, c.image_url,
                COALESCE(p.payment_status, 'PENDING') AS payment_status,
                COALESCE(p.payment_method, '-') AS payment_method,
                COALESCE(p.transaction_ref, '-') AS transaction_ref
         FROM bookings b
         JOIN courts c ON b.court_id = c.court_id
         LEFT JOIN payments p ON b.booking_id = p.booking_id
         WHERE b.user_id = ?
         ORDER BY b.booking_date DESC, b.time_slot ASC`
      )
      .all(req.auth!.id);
    res.json({ bookings });
  });

  app.post('/api/bookings', requireMember, (req: AuthedRequest, res) => {
    const courtId = Number(req.body?.courtId);
    const bookingDate = String(req.body?.bookingDate || '').trim();
    const timeSlot = String(req.body?.timeSlot || '').trim();
    const paymentMethod = String(req.body?.paymentMethod || 'CREDIT_CARD').toUpperCase();
    const accountRef = String(req.body?.accountRef || '').trim();
    const notes = String(req.body?.notes || '').trim().slice(0, 255);

    if (!Number.isInteger(courtId) || courtId <= 0) {
      res.status(400).json({ error: 'Please select a valid court.' });
      return;
    }
    if (!isValidBookableDate(bookingDate)) {
      res.status(400).json({ error: 'Booking date must be between today and 60 days ahead.' });
      return;
    }
    if (!STANDARD_TIME_SLOTS.includes(timeSlot)) {
      res.status(400).json({ error: 'Please select a valid 1-hour time slot.' });
      return;
    }
    if (!['CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'CLUB_WALLET'].includes(paymentMethod)) {
      res.status(400).json({ error: 'Unsupported payment method.' });
      return;
    }
    if (accountRef.length < 4) {
      res.status(400).json({ error: 'Please provide valid payment card or account details.' });
      return;
    }

    try {
      db.exec('BEGIN IMMEDIATE');

      const court = db
        .prepare('SELECT * FROM courts WHERE court_id = ?')
        .get(courtId) as
        | {
            court_id: number;
            court_number: string;
            court_name: string;
            sport_type: string;
            price_per_hour: number;
            availability_status: string;
          }
        | undefined;

      if (!court) {
        db.exec('ROLLBACK');
        res.status(404).json({ error: 'Selected court does not exist.' });
        return;
      }
      if (court.availability_status !== 'AVAILABLE') {
        db.exec('ROLLBACK');
        res.status(409).json({ error: `Court ${court.court_number} is currently ${court.availability_status}.` });
        return;
      }

      const conflict = db
        .prepare(
          `SELECT 1 FROM bookings
           WHERE court_id = ? AND booking_date = ? AND time_slot = ?
           AND booking_status IN ('PENDING', 'APPROVED', 'CONFIRMED')`
        )
        .get(courtId, bookingDate, timeSlot);

      if (conflict) {
        db.exec('ROLLBACK');
        res.status(409).json({ error: `Court ${court.court_number} is already booked on ${bookingDate} (${timeSlot}).` });
        return;
      }

      const rand = crypto.randomInt(1000, 9999);
      const bookingCode = `BK-${bookingDate.slice(0, 4)}-${rand}${Date.now() % 100}`;
      const txnRef = `TXN-${crypto.randomInt(100000, 999999)}`;

      const bookingRes = db
        .prepare(
          `INSERT INTO bookings (booking_code, user_id, court_id, booking_date, time_slot, total_price, booking_status, notes)
           VALUES (?, ?, ?, ?, ?, ?, 'CONFIRMED', ?)`
        )
        .run(bookingCode, req.auth!.id, courtId, bookingDate, timeSlot, court.price_per_hour, notes);

      const bookingId = Number(bookingRes.lastInsertRowid);

      db.prepare(
        `INSERT INTO payments (transaction_ref, booking_id, user_id, amount, payment_method, payment_status)
         VALUES (?, ?, ?, ?, ?, 'PAID')`
      ).run(txnRef, bookingId, req.auth!.id, court.price_per_hour, paymentMethod);

      db.exec('COMMIT');

      const created = db
        .prepare(
          `SELECT b.*, c.court_number, c.court_name, c.sport_type, c.court_type, c.image_url,
                  p.payment_status, p.payment_method, p.transaction_ref
           FROM bookings b
           JOIN courts c ON b.court_id = c.court_id
           JOIN payments p ON b.booking_id = p.booking_id
           WHERE b.booking_id = ?`
        )
        .get(bookingId);

      res.status(201).json({ booking: created });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      const message = err instanceof Error ? err.message : 'Unable to complete booking.';
      if (message.includes('UNIQUE')) {
        res.status(409).json({ error: 'This court and time slot was just reserved. Please pick another slot.' });
        return;
      }
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/bookings/:id/cancel', requireMember, (req: AuthedRequest, res) => {
    const bookingId = Number(req.params.id);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      res.status(400).json({ error: 'Invalid booking ID.' });
      return;
    }

    try {
      db.exec('BEGIN IMMEDIATE');
      const existing = db
        .prepare('SELECT booking_id, user_id, booking_date, booking_status FROM bookings WHERE booking_id = ?')
        .get(bookingId) as
        | { booking_id: number; user_id: number; booking_date: string; booking_status: string }
        | undefined;

      if (!existing || existing.user_id !== req.auth!.id) {
        db.exec('ROLLBACK');
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }
      if (existing.booking_status === 'CANCELLED' || existing.booking_status === 'REJECTED') {
        db.exec('ROLLBACK');
        res.status(400).json({ error: `Booking is already ${existing.booking_status}.` });
        return;
      }
      if (existing.booking_date < dateOffsetIso(0)) {
        db.exec('ROLLBACK');
        res.status(400).json({ error: 'Past bookings cannot be cancelled.' });
        return;
      }

      db.prepare("UPDATE bookings SET booking_status = 'CANCELLED' WHERE booking_id = ?").run(bookingId);
      db.prepare("UPDATE payments SET payment_status = 'REFUNDED' WHERE booking_id = ? AND payment_status = 'PAID'").run(bookingId);
      db.exec('COMMIT');

      res.json({ message: 'Booking cancelled and payment marked as refunded.' });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to cancel booking.' });
    }
  });

  // -------------------------------------------------------------------------
  // Administrator Routes
  // -------------------------------------------------------------------------
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const totalUsers = (db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number }).cnt;
    const totalCourts = (db.prepare('SELECT COUNT(*) AS cnt FROM courts').get() as { cnt: number }).cnt;
    const totalBookings = (db.prepare('SELECT COUNT(*) AS cnt FROM bookings').get() as { cnt: number }).cnt;
    const pendingBookings = (
      db.prepare("SELECT COUNT(*) AS cnt FROM bookings WHERE booking_status = 'PENDING'").get() as { cnt: number }
    ).cnt;
    const revenueRow = db
      .prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE payment_status = 'PAID'")
      .get() as { total: number };

    res.json({
      totalUsers,
      totalCourts,
      totalBookings,
      pendingBookings,
      totalRevenue: Number(revenueRow.total || 0),
    });
  });

  app.get('/api/admin/bookings', requireAdmin, (_req, res) => {
    const bookings = db
      .prepare(
        `SELECT b.*, u.username, u.full_name AS user_full_name, u.email AS user_email,
                c.court_number, c.court_name, c.sport_type,
                COALESCE(p.payment_status, 'PENDING') AS payment_status,
                COALESCE(p.transaction_ref, '-') AS transaction_ref
         FROM bookings b
         JOIN users u ON b.user_id = u.user_id
         JOIN courts c ON b.court_id = c.court_id
         LEFT JOIN payments p ON b.booking_id = p.booking_id
         ORDER BY b.created_at DESC, b.booking_id DESC`
      )
      .all();
    res.json({ bookings });
  });

  app.patch('/api/admin/bookings/:id/status', requireAdmin, (req, res) => {
    const bookingId = Number(req.params.id);
    const status = String(req.body?.status || '').toUpperCase();
    if (!Number.isInteger(bookingId) || !['APPROVED', 'REJECTED', 'CONFIRMED'].includes(status)) {
      res.status(400).json({ error: 'Valid booking ID and target status (APPROVED / REJECTED) required.' });
      return;
    }

    try {
      db.exec('BEGIN IMMEDIATE');
      const existing = db.prepare('SELECT booking_id FROM bookings WHERE booking_id = ?').get(bookingId);
      if (!existing) {
        db.exec('ROLLBACK');
        res.status(404).json({ error: 'Booking not found.' });
        return;
      }
      db.prepare('UPDATE bookings SET booking_status = ? WHERE booking_id = ?').run(status, bookingId);
      if (status === 'REJECTED') {
        db.prepare("UPDATE payments SET payment_status = 'REFUNDED' WHERE booking_id = ? AND payment_status = 'PAID'").run(bookingId);
      }
      db.exec('COMMIT');
      res.json({ message: `Booking status updated to ${status}.` });
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update booking.' });
    }
  });

  app.post('/api/admin/courts', requireAdmin, (req, res) => {
    const courtNumber = String(req.body?.courtNumber || '').trim();
    const courtName = String(req.body?.courtName || '').trim();
    const sportType = String(req.body?.sportType || '').toUpperCase();
    const courtType = String(req.body?.courtType || '').trim();
    const pricePerHour = Number(req.body?.pricePerHour);
    const availabilityStatus = String(req.body?.availabilityStatus || 'AVAILABLE').toUpperCase();
    const description = String(req.body?.description || '').trim();

    if (!courtNumber || !courtName || !['BADMINTON', 'TENNIS'].includes(sportType) || !courtType) {
      res.status(400).json({ error: 'Court number, name, sport type, and surface type are required.' });
      return;
    }
    if (!Number.isFinite(pricePerHour) || pricePerHour < 100 || pricePerHour > 25000) {
      res.status(400).json({ error: 'Price per hour must be between ₹100 and ₹25,000.' });
      return;
    }
    if (!['AVAILABLE', 'MAINTENANCE', 'UNAVAILABLE'].includes(availabilityStatus)) {
      res.status(400).json({ error: 'Invalid availability status.' });
      return;
    }

    const imageUrl = sportType === 'TENNIS' ? TENNIS_HARD_IMG : BADMINTON_SYNTHETIC_IMG;

    try {
      const result = db
        .prepare(
          `INSERT INTO courts (court_number, court_name, sport_type, court_type, price_per_hour, availability_status, image_url, description)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(courtNumber, courtName, sportType, courtType, pricePerHour, availabilityStatus, imageUrl, description);
      const court = db.prepare('SELECT * FROM courts WHERE court_id = ?').get(Number(result.lastInsertRowid));
      res.status(201).json({ court });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add court.';
      if (msg.includes('UNIQUE')) {
        res.status(409).json({ error: `Court number '${courtNumber}' already exists.` });
        return;
      }
      res.status(500).json({ error: msg });
    }
  });

  app.put('/api/admin/courts/:id', requireAdmin, (req, res) => {
    const courtId = Number(req.params.id);
    const courtNumber = String(req.body?.courtNumber || '').trim();
    const courtName = String(req.body?.courtName || '').trim();
    const sportType = String(req.body?.sportType || '').toUpperCase();
    const courtType = String(req.body?.courtType || '').trim();
    const pricePerHour = Number(req.body?.pricePerHour);
    const availabilityStatus = String(req.body?.availabilityStatus || 'AVAILABLE').toUpperCase();
    const description = String(req.body?.description || '').trim();

    if (!Number.isInteger(courtId) || !courtNumber || !courtName || !['BADMINTON', 'TENNIS'].includes(sportType) || !courtType) {
      res.status(400).json({ error: 'Valid court details are required.' });
      return;
    }
    if (!Number.isFinite(pricePerHour) || pricePerHour < 100 || pricePerHour > 25000) {
      res.status(400).json({ error: 'Price per hour must be between ₹100 and ₹25,000.' });
      return;
    }
    if (!['AVAILABLE', 'MAINTENANCE', 'UNAVAILABLE'].includes(availabilityStatus)) {
      res.status(400).json({ error: 'Invalid availability status.' });
      return;
    }

    try {
      const existing = db.prepare('SELECT image_url FROM courts WHERE court_id = ?').get(courtId) as
        | { image_url: string }
        | undefined;
      if (!existing) {
        res.status(404).json({ error: 'Court not found.' });
        return;
      }
      const imageUrl = existing.image_url || (sportType === 'TENNIS' ? TENNIS_HARD_IMG : BADMINTON_SYNTHETIC_IMG);
      db.prepare(
        `UPDATE courts
         SET court_number = ?, court_name = ?, sport_type = ?, court_type = ?,
             price_per_hour = ?, availability_status = ?, image_url = ?, description = ?
         WHERE court_id = ?`
      ).run(courtNumber, courtName, sportType, courtType, pricePerHour, availabilityStatus, imageUrl, description, courtId);
      const updated = db.prepare('SELECT * FROM courts WHERE court_id = ?').get(courtId);
      res.json({ court: updated });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update court.';
      if (msg.includes('UNIQUE')) {
        res.status(409).json({ error: `Court number '${courtNumber}' is already in use.` });
        return;
      }
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/admin/courts/:id', requireAdmin, (req, res) => {
    const courtId = Number(req.params.id);
    if (!Number.isInteger(courtId)) {
      res.status(400).json({ error: 'Invalid court ID.' });
      return;
    }
    const result = db.prepare('DELETE FROM courts WHERE court_id = ?').run(courtId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Court not found.' });
      return;
    }
    res.json({ message: 'Court deleted successfully.' });
  });

  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    const users = db
      .prepare('SELECT user_id, full_name, email, phone, username, status, created_at FROM users ORDER BY created_at DESC')
      .all();
    res.json({ users });
  });

  app.patch('/api/admin/users/:id/status', requireAdmin, (req, res) => {
    const userId = Number(req.params.id);
    const status = String(req.body?.status || '').toUpperCase();
    if (!Number.isInteger(userId) || !['ACTIVE', 'SUSPENDED'].includes(status)) {
      res.status(400).json({ error: 'Valid user ID and status (ACTIVE / SUSPENDED) required.' });
      return;
    }
    const result = db.prepare('UPDATE users SET status = ? WHERE user_id = ?').run(status, userId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    res.json({ message: `Member status updated to ${status}.` });
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId)) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    const result = db.prepare('DELETE FROM users WHERE user_id = ?').run(userId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    res.json({ message: 'Member account removed.' });
  });

  app.get('/api/admin/payments', requireAdmin, (_req, res) => {
    const payments = db
      .prepare(
        `SELECT p.*, b.booking_code, u.full_name AS member_name, c.court_name
         FROM payments p
         JOIN bookings b ON p.booking_id = b.booking_id
         JOIN users u ON p.user_id = u.user_id
         JOIN courts c ON b.court_id = c.court_id
         ORDER BY p.paid_at DESC, p.payment_id DESC`
      )
      .all();
    res.json({ payments });
  });

  // -------------------------------------------------------------------------
  // Genuine Word (.docx) Micro Project Report Export
  // -------------------------------------------------------------------------
  const sanitizeMetaField = (val: unknown, fallback: string): string => {
    if (typeof val !== 'string') return fallback;
    const cleaned = val.trim().slice(0, 180);
    return cleaned.length > 0 ? cleaned : fallback;
  };

  const handleDocxExport = async (meta: ReportMetadata, res: Response) => {
    try {
      const buffer = await buildProjectReportDocx(meta);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Sports_Club_Badminton_Tennis_Court_Booking_Report.docx"'
      );
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to generate Word (.docx) report.',
      });
    }
  };

  app.get('/api/report/docx', async (_req, res) => {
    await handleDocxExport({}, res);
  });

  app.post('/api/report/docx', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const meta: ReportMetadata = {
      collegeName: sanitizeMetaField(body.collegeName, '[NAME OF THE COLLEGE]'),
      affiliatedBy: sanitizeMetaField(body.affiliatedBy, '[Affiliated to / Approved by: VTU / AICTE]'),
      collegeAddress: sanitizeMetaField(body.collegeAddress, '[COLLEGE ADDRESS]'),
      studentNames: sanitizeMetaField(body.studentNames, '[STUDENT NAME(S)]'),
      studentUsns: sanitizeMetaField(body.studentUsns, '[USN / ROLL NUMBER(S)]'),
      guideName: sanitizeMetaField(body.guideName, '[FACULTY NAME]'),
      guideDesignation: sanitizeMetaField(body.guideDesignation, '[DESIGNATION]'),
      academicYear: sanitizeMetaField(body.academicYear, '2026 – 2027'),
      reportDate: sanitizeMetaField(body.reportDate, '14-12-2026'),
    };
    await handleDocxExport(meta, res);
  });

  // Vite Dev Middleware vs Static Dist
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Apex Sports Club web server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
