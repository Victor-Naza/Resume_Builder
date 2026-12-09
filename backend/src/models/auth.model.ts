import crypto from "node:crypto";
import { execute, nowIso, queryOne, transaction } from "../db/index.js";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

interface RefreshTokenRecord {
  id: string;
  tokenHash: string;
  userId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

interface PasswordResetTokenRecord {
  id: string;
  token: string;
  userId: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

export interface RefreshTokenWithUser extends RefreshTokenRecord {
  user: UserRecord;
}

export interface PasswordResetTokenWithUser extends PasswordResetTokenRecord {
  user: UserRecord;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

interface RefreshTokenJoinRow {
  token_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
  token_created_at: string;
}

interface PasswordResetJoinRow {
  token_id: string;
  token: string;
  expires_at: string;
  used_at: string | null;
  token_created_at: string;
}

const userColumns = "u.id, u.name, u.email, u.password_hash, u.created_at, u.updated_at";

const toUserRecord = (row: UserRow): UserRecord => ({
  id: row.id,
  name: row.name,
  email: row.email,
  passwordHash: row.password_hash,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at)
});

const toDateOrNull = (value: string | null): Date | null => (value ? new Date(value) : null);

export const findUserByEmail = async (email: string): Promise<UserRecord | null> => {
  const row = queryOne<UserRow>(`SELECT ${userColumns} FROM users u WHERE u.email = ?`, email);
  return row ? toUserRecord(row) : null;
};

export const findUserById = async (userId: string): Promise<UserRecord | null> => {
  const row = queryOne<UserRow>(`SELECT ${userColumns} FROM users u WHERE u.id = ?`, userId);
  return row ? toUserRecord(row) : null;
};

export const createUser = async (input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<UserRecord> => {
  const now = nowIso();
  const row: UserRow = {
    id: crypto.randomUUID(),
    name: input.name,
    email: input.email,
    password_hash: input.passwordHash,
    created_at: now,
    updated_at: now
  };

  execute(
    "INSERT INTO users (id, name, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    row.id,
    row.name,
    row.email,
    row.password_hash,
    row.created_at,
    row.updated_at
  );

  return toUserRecord(row);
};

export const createRefreshToken = async (input: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}): Promise<void> => {
  execute(
    "INSERT INTO refresh_tokens (id, token_hash, user_id, expires_at, revoked_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)",
    crypto.randomUUID(),
    input.tokenHash,
    input.userId,
    input.expiresAt.toISOString(),
    nowIso()
  );
};

export const findValidRefreshTokenWithUser = async (
  tokenHash: string
): Promise<RefreshTokenWithUser | null> => {
  const row = queryOne<RefreshTokenJoinRow & UserRow>(
    `SELECT t.id AS token_id, t.token_hash, t.expires_at, t.revoked_at, t.created_at AS token_created_at,
            ${userColumns}
       FROM refresh_tokens t
       JOIN users u ON u.id = t.user_id
      WHERE t.token_hash = ? AND t.revoked_at IS NULL AND t.expires_at > ?`,
    tokenHash,
    nowIso()
  );

  if (!row) {
    return null;
  }

  return {
    id: row.token_id,
    tokenHash: row.token_hash,
    userId: row.id,
    expiresAt: new Date(row.expires_at),
    revokedAt: toDateOrNull(row.revoked_at),
    createdAt: new Date(row.token_created_at),
    user: toUserRecord(row)
  };
};

export const revokeRefreshToken = async (refreshTokenId: string): Promise<void> => {
  execute(
    "UPDATE refresh_tokens SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL",
    nowIso(),
    refreshTokenId
  );
};

export const revokeRefreshTokenByHash = async (tokenHash: string): Promise<void> => {
  execute(
    "UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL",
    nowIso(),
    tokenHash
  );
};

export const createPasswordResetToken = async (input: {
  token: string;
  userId: string;
  expiresAt: Date;
}): Promise<void> => {
  execute(
    "INSERT INTO password_reset_tokens (id, token, user_id, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)",
    crypto.randomUUID(),
    input.token,
    input.userId,
    input.expiresAt.toISOString(),
    nowIso()
  );
};

export const findValidPasswordResetTokenWithUser = async (
  token: string
): Promise<PasswordResetTokenWithUser | null> => {
  const row = queryOne<PasswordResetJoinRow & UserRow>(
    `SELECT t.id AS token_id, t.token, t.expires_at, t.used_at, t.created_at AS token_created_at,
            ${userColumns}
       FROM password_reset_tokens t
       JOIN users u ON u.id = t.user_id
      WHERE t.token = ? AND t.used_at IS NULL AND t.expires_at > ?`,
    token,
    nowIso()
  );

  if (!row) {
    return null;
  }

  return {
    id: row.token_id,
    token: row.token,
    userId: row.id,
    expiresAt: new Date(row.expires_at),
    usedAt: toDateOrNull(row.used_at),
    createdAt: new Date(row.token_created_at),
    user: toUserRecord(row)
  };
};

export const completePasswordReset = async (input: {
  userId: string;
  passwordResetTokenId: string;
  passwordHash: string;
}): Promise<void> => {
  const now = nowIso();

  transaction((db) => {
    db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
      input.passwordHash,
      now,
      input.userId
    );
    db.prepare("UPDATE password_reset_tokens SET used_at = ? WHERE id = ?").run(
      now,
      input.passwordResetTokenId
    );
    db.prepare(
      "UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL"
    ).run(now, input.userId);
  });
};
