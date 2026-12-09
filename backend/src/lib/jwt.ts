import jwt from "jsonwebtoken";
import { env } from "./env.js";

interface AccessTokenPayload {
  email: string;
}

export const signAccessToken = (userId: string, email: string): string => {
  return jwt.sign({ email } satisfies AccessTokenPayload, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions["expiresIn"]
  });
};

export const verifyAccessToken = (token: string): { userId: string; email: string } => {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload;

  if (!payload.sub || typeof payload.email !== "string") {
    throw new Error("Token inválido");
  }

  return {
    userId: payload.sub,
    email: payload.email
  };
};


/* Acesso a um link publico protegido por senha: vale so para aquele link e aquela senha. */

const SHARE_ACCESS_AUDIENCE = "share-access";
export const SHARE_ACCESS_TTL_SECONDS = 2 * 60 * 60;

export const signShareAccess = (shareToken: string, passwordVersion: string): string =>
  jwt.sign({ v: passwordVersion }, env.JWT_ACCESS_SECRET, {
    subject: shareToken,
    audience: SHARE_ACCESS_AUDIENCE,
    expiresIn: SHARE_ACCESS_TTL_SECONDS
  });

export const isValidShareAccess = (access: string, shareToken: string, passwordVersion: string): boolean => {
  try {
    const payload = jwt.verify(access, env.JWT_ACCESS_SECRET, { audience: SHARE_ACCESS_AUDIENCE, subject: shareToken }) as jwt.JwtPayload;
    return payload.v === passwordVersion;
  } catch {
    return false;
  }
};
