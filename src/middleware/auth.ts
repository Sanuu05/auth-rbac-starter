import type { NextFunction, Request, Response } from "express";
import type { Role } from "../types";
import { forbidden, unauthorized } from "../utils/errors";
import { verifyAccessToken } from "../utils/tokens";

/** Authentication: who are you? Missing/invalid token -> 401. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return next(unauthorized("Missing bearer token"));
  try {
    req.user = verifyAccessToken(header.slice("Bearer ".length));
    next();
  } catch {
    next(unauthorized("Invalid or expired token"));
  }
}

/** Authorization: are you allowed? Wrong role -> 403. */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };
}
