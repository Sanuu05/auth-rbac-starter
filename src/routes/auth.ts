import bcrypt from "bcryptjs";
import crypto from "crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import { store } from "../store/store";
import type { PublicUser, User } from "../types";
import { conflict, notFound, unauthorized } from "../utils/errors";
import { hashToken, REFRESH_TTL_DAYS, signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/tokens";

const router = Router();

/** Brute-force protection on credential endpoints. */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts, try again later" },
});

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().transform((e) => e.toLowerCase()),
  password: z.string().min(8).max(128),
});
const loginSchema = z.object({
  email: z.string().email().transform((e) => e.toLowerCase()),
  password: z.string().min(1),
});
const refreshSchema = z.object({ refreshToken: z.string().min(1) });

const toPublic = (u: User): PublicUser => {
  const { passwordHash: _omit, ...rest } = u;
  return rest;
};

async function issueTokens(user: User) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user.id);
  await store.createSession({
    id: crypto.randomUUID(),
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_DAYS * 86400_000).toISOString(),
    revokedAt: null,
    createdAt: new Date().toISOString(),
  });
  return { accessToken, refreshToken };
}

router.post("/register", authLimiter, async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    if (await store.findUserByEmail(input.email)) throw conflict("Email already registered");
    const user: User = {
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, 12),
      role: "user", // never trust a role sent by the client
      createdAt: new Date().toISOString(),
    };
    await store.createUser(user);
    const tokens = await issueTokens(user);
    res.status(201).json({ user: toPublic(user), ...tokens });
  } catch (e) {
    next(e);
  }
});

router.post("/login", authLimiter, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const user = await store.findUserByEmail(input.email);
    // Same message for unknown email and wrong password: no user enumeration.
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash)))
      throw unauthorized("Invalid email or password");
    const tokens = await issueTokens(user);
    res.json({ user: toPublic(user), ...tokens });
  } catch (e) {
    next(e);
  }
});

/**
 * Refresh-token rotation: every refresh revokes the old token and issues a new
 * pair. Reusing an already-rotated token revokes all sessions (theft signal).
 */
router.post("/refresh", authLimiter, async (req, res, next) => {
  try {
    const { refreshToken } = refreshSchema.parse(req.body);
    let userId: string;
    try {
      userId = verifyRefreshToken(refreshToken).userId;
    } catch {
      throw unauthorized("Invalid or expired refresh token");
    }
    const session = await store.findSessionByTokenHash(hashToken(refreshToken));
    if (!session) throw unauthorized("Invalid or expired refresh token");
    if (session.revokedAt) {
      await store.revokeAllUserSessions(userId);
      throw unauthorized("Refresh token reuse detected, all sessions revoked");
    }
    if (new Date(session.expiresAt).getTime() < Date.now()) throw unauthorized("Refresh token expired");
    const user = await store.findUserById(userId);
    if (!user) throw notFound("User not found");
    await store.revokeSession(session.id);
    const tokens = await issueTokens(user);
    res.json({ user: toPublic(user), ...tokens });
  } catch (e) {
    next(e);
  }
});

router.post("/logout", requireAuth, async (req, res, next) => {
  try {
    const { refreshToken } = refreshSchema.parse(req.body);
    const session = await store.findSessionByTokenHash(hashToken(refreshToken));
    if (session) await store.revokeSession(session.id);
    res.json({ message: "Logged out" });
  } catch (e) {
    next(e);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await store.findUserById(req.user!.id);
    if (!user) throw notFound("User not found");
    res.json({ user: toPublic(user) });
  } catch (e) {
    next(e);
  }
});

export default router;
