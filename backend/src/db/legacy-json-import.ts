import bcrypt from "bcrypt";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDb, packageRoot, transaction } from "./index.js";

/**
 * Importa uma unica vez o antigo `data/local-db.json` para o SQLite.
 * Depois de importar, o arquivo e renomeado para `local-db.json.migrated` (fica como backup).
 */

interface LegacyDb {
  users?: Array<{
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    createdAt: string;
    updatedAt: string;
  }>;
  refreshTokens?: Array<{
    id: string;
    tokenHash: string;
    userId: string;
    expiresAt: string;
    revokedAt: string | null;
    createdAt: string;
  }>;
  passwordResetTokens?: Array<{
    id: string;
    token: string;
    userId: string;
    expiresAt: string;
    usedAt: string | null;
    createdAt: string;
  }>;
  resumes?: Array<{
    id: string;
    userId: string;
    title: string;
    templateId: string;
    content: unknown;
    theme: unknown;
    createdAt: string;
    updatedAt: string;
  }>;
  resumeVersions?: Array<{
    id: string;
    resumeId: string;
    name: string;
    snapshot: unknown;
    createdAt: string;
  }>;
}

// Versoes antigas da API gravavam curriculos sem login no usuario ficticio "local-user".
const LEGACY_ANONYMOUS_USER_ID = "local-user";
const LEGACY_ANONYMOUS_EMAIL = "local@curriculo.dev";

const defaultLegacyPath = path.join(packageRoot, "data", "local-db.json");

export const importLegacyJsonIfPresent = (legacyPath: string = defaultLegacyPath): void => {
  if (!fs.existsSync(legacyPath)) {
    return;
  }

  const legacy = JSON.parse(fs.readFileSync(legacyPath, "utf8")) as LegacyDb;
  const db = getDb();
  const users = legacy.users ?? [];
  const resumes = legacy.resumes ?? [];
  const userIds = new Set(users.map((user) => user.id));
  const needsAnonymousUser = resumes.some((resume) => resume.userId === LEGACY_ANONYMOUS_USER_ID);
  const resumeIds = new Set<string>();

  transaction(() => {
    const insertUser = db.prepare(
      "INSERT OR IGNORE INTO users (id, name, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
    );

    for (const user of users) {
      insertUser.run(user.id, user.name, user.email, user.passwordHash, user.createdAt, user.updatedAt);
    }

    if (needsAnonymousUser && !userIds.has(LEGACY_ANONYMOUS_USER_ID)) {
      // Senha aleatoria e desconhecida: use "Esqueci minha senha" com local@curriculo.dev
      // para assumir esta conta (o link de reset aparece no console da API).
      const now = new Date().toISOString();
      insertUser.run(
        LEGACY_ANONYMOUS_USER_ID,
        "Usuario Local",
        LEGACY_ANONYMOUS_EMAIL,
        bcrypt.hashSync(crypto.randomBytes(32).toString("hex"), 10),
        now,
        now
      );
      userIds.add(LEGACY_ANONYMOUS_USER_ID);
    }

    const insertRefresh = db.prepare(
      "INSERT OR IGNORE INTO refresh_tokens (id, token_hash, user_id, expires_at, revoked_at, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const token of legacy.refreshTokens ?? []) {
      if (userIds.has(token.userId)) {
        insertRefresh.run(token.id, token.tokenHash, token.userId, token.expiresAt, token.revokedAt, token.createdAt);
      }
    }

    const insertReset = db.prepare(
      "INSERT OR IGNORE INTO password_reset_tokens (id, token, user_id, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    );
    for (const token of legacy.passwordResetTokens ?? []) {
      if (userIds.has(token.userId)) {
        insertReset.run(token.id, token.token, token.userId, token.expiresAt, token.usedAt, token.createdAt);
      }
    }

    const insertResume = db.prepare(
      "INSERT OR IGNORE INTO resumes (id, user_id, title, template_id, content, theme, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    for (const resume of resumes) {
      if (!userIds.has(resume.userId)) {
        continue;
      }

      insertResume.run(
        resume.id,
        resume.userId,
        resume.title,
        resume.templateId,
        JSON.stringify(resume.content),
        JSON.stringify(resume.theme),
        resume.createdAt,
        resume.updatedAt
      );
      resumeIds.add(resume.id);
    }

    const insertVersion = db.prepare(
      "INSERT OR IGNORE INTO resume_versions (id, resume_id, name, snapshot, created_at) VALUES (?, ?, ?, ?, ?)"
    );
    for (const version of legacy.resumeVersions ?? []) {
      if (resumeIds.has(version.resumeId)) {
        insertVersion.run(version.id, version.resumeId, version.name, JSON.stringify(version.snapshot), version.createdAt);
      }
    }
  });

  fs.renameSync(legacyPath, `${legacyPath}.migrated`);
  console.log(
    `[db] local-db.json importado para o SQLite (${users.length} usuarios, ${resumeIds.size} curriculos). Backup: local-db.json.migrated`
  );

  if (needsAnonymousUser) {
    console.log(
      `[db] Curriculos criados sem login foram atribuidos a ${LEGACY_ANONYMOUS_EMAIL}. Use "Esqueci minha senha" para acessa-los.`
    );
  }
};
