import type { DatabaseSync } from "node:sqlite";

/**
 * Migracoes em ordem. Nunca edite uma migracao ja publicada: adicione uma nova no fim.
 * A versao aplicada fica em `PRAGMA user_version`.
 *
 * O SQL evita recursos exclusivos do SQLite para facilitar a futura troca por Postgres:
 * datas em TEXT ISO-8601 (UTC) e JSON em TEXT.
 */
const migrations: string[] = [
  `
  CREATE TABLE users (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL,
    updated_at    TEXT NOT NULL
  );

  CREATE TABLE refresh_tokens (
    id         TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);

  CREATE TABLE password_reset_tokens (
    id         TEXT PRIMARY KEY,
    token      TEXT NOT NULL UNIQUE,
    user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    used_at    TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_password_reset_tokens_user ON password_reset_tokens(user_id);

  CREATE TABLE resumes (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title       TEXT NOT NULL,
    template_id TEXT NOT NULL,
    content     TEXT NOT NULL,
    theme       TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
  );
  CREATE INDEX idx_resumes_user_updated ON resumes(user_id, updated_at DESC);

  CREATE TABLE resume_versions (
    id         TEXT PRIMARY KEY,
    resume_id  TEXT NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    snapshot   TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX idx_resume_versions_resume_created ON resume_versions(resume_id, created_at DESC);
  `,
  // 2: link publico (um por curriculo). Apagar a linha desativa o link; um novo token invalida o antigo.
  `
  CREATE TABLE resume_shares (
    resume_id  TEXT PRIMARY KEY REFERENCES resumes(id) ON DELETE CASCADE,
    token      TEXT NOT NULL UNIQUE,
    views      INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  `,
  // 3: senha opcional do link publico. password_updated_at invalida acessos liberados com a senha anterior.
  `
  ALTER TABLE resume_shares ADD COLUMN password_hash TEXT;
  ALTER TABLE resume_shares ADD COLUMN password_updated_at TEXT;
  `,
  // 4: lixeira. deleted_at preenchido = curriculo na lixeira (some das listas e o link publico para).
  `
  ALTER TABLE resumes ADD COLUMN deleted_at TEXT;
  CREATE INDEX idx_resumes_user_deleted ON resumes(user_id, deleted_at);
  `
];

export const runMigrations = (db: DatabaseSync): void => {
  const row = db.prepare("PRAGMA user_version").get() as { user_version: number };
  const current = Number(row.user_version);

  for (let index = current; index < migrations.length; index += 1) {
    db.exec("BEGIN IMMEDIATE");

    try {
      db.exec(migrations[index]);
      db.exec(`PRAGMA user_version = ${index + 1}`);
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw new Error(`Falha ao aplicar migracao ${index + 1}: ${(error as Error).message}`);
    }
  }
};
