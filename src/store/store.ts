import type { RefreshSession, User } from "../types";

/**
 * Store interface. The demo ships an in-memory implementation so the project
 * runs with zero setup. For production, implement this same interface with
 * PostgreSQL (see schema.sql) — routes and services do not change.
 */
export interface Store {
  createUser(user: User): Promise<User>;
  findUserByEmail(email: string): Promise<User | null>;
  findUserById(id: string): Promise<User | null>;
  listUsers(): Promise<User[]>;
  updateUserRole(id: string, role: User["role"]): Promise<User | null>;
  createSession(session: RefreshSession): Promise<RefreshSession>;
  findSessionByTokenHash(tokenHash: string): Promise<RefreshSession | null>;
  revokeSession(id: string): Promise<void>;
  revokeAllUserSessions(userId: string): Promise<void>;
}

export class InMemoryStore implements Store {
  private users = new Map<string, User>();
  private sessions = new Map<string, RefreshSession>();

  async createUser(user: User): Promise<User> {
    this.users.set(user.id, user);
    return user;
  }
  async findUserByEmail(email: string): Promise<User | null> {
    for (const u of this.users.values()) if (u.email === email) return u;
    return null;
  }
  async findUserById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }
  async listUsers(): Promise<User[]> {
    return [...this.users.values()];
  }
  async updateUserRole(id: string, role: User["role"]): Promise<User | null> {
    const u = this.users.get(id);
    if (!u) return null;
    u.role = role;
    return u;
  }
  async createSession(session: RefreshSession): Promise<RefreshSession> {
    this.sessions.set(session.id, session);
    return session;
  }
  async findSessionByTokenHash(tokenHash: string): Promise<RefreshSession | null> {
    for (const s of this.sessions.values()) if (s.tokenHash === tokenHash) return s;
    return null;
  }
  async revokeSession(id: string): Promise<void> {
    const s = this.sessions.get(id);
    if (s) s.revokedAt = new Date().toISOString();
  }
  async revokeAllUserSessions(userId: string): Promise<void> {
    for (const s of this.sessions.values())
      if (s.userId === userId && !s.revokedAt) s.revokedAt = new Date().toISOString();
  }
}

export const store: Store = new InMemoryStore();
