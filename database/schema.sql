-- GridWatch GH database schema
-- Run this file against your PostgreSQL database.

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user'
    CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  city VARCHAR(100),
  neighborhood VARCHAR(120),
  backup_setup VARCHAR(30) NOT NULL DEFAULT 'none'
    CHECK (backup_setup IN ('inverter', 'solar', 'power_bank', 'generator', 'none', 'other')),
  backup_notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS outage_reports (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  city VARCHAR(100) NOT NULL,
  neighborhood VARCHAR(120) NOT NULL,
  status VARCHAR(30) NOT NULL
    CHECK (status IN ('power_on', 'outage', 'low_voltage')),
  estimated_duration VARCHAR(120),
  notes TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_removed BOOLEAN NOT NULL DEFAULT FALSE,
  reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_outage_reports_area_time
  ON outage_reports(city, neighborhood, reported_at DESC);
CREATE INDEX IF NOT EXISTS idx_outage_reports_status_time
  ON outage_reports(status, reported_at DESC);

CREATE TABLE IF NOT EXISTS report_confirmations (
  id BIGSERIAL PRIMARY KEY,
  report_id BIGINT NOT NULL REFERENCES outage_reports(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(report_id, user_id)
);

CREATE TABLE IF NOT EXISTS tips (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(60) NOT NULL,
  content TEXT NOT NULL,
  created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tip_bookmarks (
  id BIGSERIAL PRIMARY KEY,
  tip_id BIGINT NOT NULL REFERENCES tips(id) ON DELETE CASCADE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tip_id, user_id)
);

CREATE TABLE IF NOT EXISTS advisories (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'safety',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  author_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Starter educational content. Safe to run more than once.
INSERT INTO tips (title, category, content)
SELECT 'Protect appliances from voltage fluctuations', 'surge-protection',
       'Use a suitable surge protector or voltage protection device for sensitive electronics. Unplug non-essential devices during severe fluctuations.'
WHERE NOT EXISTS (SELECT 1 FROM tips WHERE title = 'Protect appliances from voltage fluctuations');

INSERT INTO tips (title, category, content)
SELECT 'Manage appliance loads during backup power', 'energy-saving',
       'Prioritize essential appliances, check inverter capacity, and avoid connecting loads beyond the rated output of your backup system.'
WHERE NOT EXISTS (SELECT 1 FROM tips WHERE title = 'Manage appliance loads during backup power');

INSERT INTO tips (title, category, content)
SELECT 'Care for backup batteries', 'battery-care',
       'Follow the battery manufacturer charging guidance, keep terminals clean, provide suitable ventilation, and avoid deep discharging unless the battery is designed for it.'
WHERE NOT EXISTS (SELECT 1 FROM tips WHERE title = 'Care for backup batteries');