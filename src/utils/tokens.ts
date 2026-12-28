import crypto from "crypto";
import jwt from "jsonwebtoken";
import type { Role } from "../types";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "dev-access-secret-change-me";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "dev-refresh-secret-change-me";
export const ACCESS_TTL = process.env.ACCESS_TOKEN_TTL || "15m";
export const REFRESH_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 7);

export function signAccessToken(user: { id: string; email: string; role: Role }): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, ACCESS_SECRET, {
    expiresIn: ACCESS_TTL as jwt.SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): { id: string; email: string; role: Role } {
  const payload = jwt.verify(token, ACCESS_SECRET) as jwt.JwtPayload;
  return { id: String(payload.sub), email: String(payload.email), role: payload.role as Role };
}

/** Refresh tokens are opaque JWTs; only their SHA-256 hash is stored server-side. */
export function signRefreshToken(userId: string): string {
  return jwt.sign({ sub: userId, jti: crypto.randomUUID() }, REFRESH_SECRET, {
    expiresIn: `${REFRESH_TTL_DAYS}d`,
  });
}

export function verifyRefreshToken(token: string): { userId: string } {
  const payload = jwt.verify(token, REFRESH_SECRET) as jwt.JwtPayload;
  return { userId: String(payload.sub) };
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
