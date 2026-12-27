-- Cloudflare D1 SQL Database Migration Schema
-- Run via Wrangler: npx wrangler d1 execute portfolio-d1 --file=./schema.sql

CREATE TABLE IF NOT EXISTS portfolio_projects (
  id TEXT PRIMARY KEY,
  title TEXT,
  client TEXT,
  company TEXT,
  category TEXT,
  year TEXT,
  description TEXT,
  summary TEXT,
  role TEXT,
  type TEXT,
  tech TEXT,
  deliverables TEXT,
  imageUrl TEXT,
  imageType TEXT,
  liveUrl TEXT,
  accentColor TEXT,
  project_order INTEGER,
  featured INTEGER
);

CREATE TABLE IF NOT EXISTS team_members (
  id TEXT PRIMARY KEY,
  name TEXT,
  role TEXT,
  status TEXT,
  avatar TEXT,
  createdAt TEXT
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS meeting_bookings (
  id TEXT PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT NOT NULL,
  slot_utc TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'rejected', 'cancelled')),
  meeting_link TEXT DEFAULT '',
  reject_reason TEXT DEFAULT '',
  last_email_status TEXT DEFAULT 'pending',
  last_email_error TEXT DEFAULT '',
  last_email_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_meeting_active_slot
  ON meeting_bookings(slot_utc)
  WHERE status IN ('pending', 'confirmed');

CREATE INDEX IF NOT EXISTS idx_meeting_bookings_status_slot
  ON meeting_bookings(status, slot_utc);

CREATE TABLE IF NOT EXISTS admin_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

