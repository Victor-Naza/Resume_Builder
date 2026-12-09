import type { Request, Response, NextFunction } from "express";
import { HttpError } from "../lib/errors.js";
import { verifyAccessToken } from "../lib/jwt.js";

export const requireAuth = (req: Request, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    next(new HttpError(401, "Autenticacao necessaria"));
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();

  try {
    req.auth = verifyAccessToken(token);
    next();
  } catch {
    // 401 faz o frontend tentar o refresh token automaticamente (models/client.ts).
    next(new HttpError(401, "Token invalido ou expirado"));
  }
};
