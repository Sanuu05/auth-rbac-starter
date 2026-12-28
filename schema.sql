-- PostgreSQL schema for production use.
-- The demo runs on an in-memory store implementing the same interface
-- (src/store/store.ts). Swap in a Postgres implementation of that interface
-- and nothing in the routes changes.

CREATE TYPE user_role AS ENUM ('admin', 'manager', 'user');

CREATE TABLE users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_users_email ON users (email);

CREATE TABLE refresh_sessions (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE, -- SHA-256 of the refresh token, never the token itself
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_sessions_user ON refresh_sessions (user_id);
CREATE INDEX idx_sessions_token_hash ON refresh_sessions (token_hash);
