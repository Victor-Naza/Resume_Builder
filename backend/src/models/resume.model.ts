import crypto from "node:crypto";
import { execute, nowIso, queryAll, queryOne } from "../db/index.js";

export interface ResumeRecord {
  id: string;
  userId: string;
  title: string;
  templateId: string;
  content: unknown;
  theme: unknown;
  createdAt: Date;
  updatedAt: Date;
  /** Preenchido quando o curriculo esta na lixeira. */
  deletedAt: Date | null;
}

export interface ResumeVersionRecord {
  id: string;
  resumeId: string;
  name: string;
  snapshot: unknown;
  createdAt: Date;
}

interface ResumeRow {
  id: string;
  user_id: string;
  title: string;
  template_id: string;
  content: string;
  theme: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface ResumeVersionRow {
  id: string;
  resume_id: string;
  name: string;
  snapshot: string;
  created_at: string;
}

const resumeColumns = "id, user_id, title, template_id, content, theme, created_at, updated_at, deleted_at";
const versionColumns = "id, resume_id, name, snapshot, created_at";

const toResumeRecord = (row: ResumeRow): ResumeRecord => ({
  id: row.id,
  userId: row.user_id,
  title: row.title,
  templateId: row.template_id,
  content: JSON.parse(row.content),
  theme: JSON.parse(row.theme),
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
  deletedAt: row.deleted_at ? new Date(row.deleted_at) : null
});

const toResumeVersionRecord = (row: ResumeVersionRow): ResumeVersionRecord => ({
  id: row.id,
  resumeId: row.resume_id,
  name: row.name,
  snapshot: JSON.parse(row.snapshot),
  createdAt: new Date(row.created_at)
});

const findResumeRowById = (resumeId: string): ResumeRow | null =>
  queryOne<ResumeRow>(`SELECT ${resumeColumns} FROM resumes WHERE id = ?`, resumeId);

export const listResumesByUser = async (userId: string): Promise<ResumeRecord[]> => {
  return queryAll<ResumeRow>(
    `SELECT ${resumeColumns} FROM resumes WHERE user_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC`,
    userId
  ).map(toResumeRecord);
};

export const listTrashedResumesByUser = async (userId: string): Promise<ResumeRecord[]> => {
  return queryAll<ResumeRow>(
    `SELECT ${resumeColumns} FROM resumes WHERE user_id = ? AND deleted_at IS NOT NULL ORDER BY deleted_at DESC`,
    userId
  ).map(toResumeRecord);
};

/** Move para a lixeira (null restaura). Nao mexe em updated_at: "editado ha" continua valendo. */
export const setResumeDeletedAt = async (resumeId: string, deletedAt: string | null): Promise<void> => {
  execute("UPDATE resumes SET deleted_at = ? WHERE id = ?", deletedAt, resumeId);
};

/** Apaga de vez o que esta na lixeira ha mais tempo que o limite. */
export const purgeTrashedResumes = async (userId: string, deletedBeforeIso: string): Promise<void> => {
  execute("DELETE FROM resumes WHERE user_id = ? AND deleted_at IS NOT NULL AND deleted_at < ?", userId, deletedBeforeIso);
};

export const emptyTrashByUser = async (userId: string): Promise<void> => {
  execute("DELETE FROM resumes WHERE user_id = ? AND deleted_at IS NOT NULL", userId);
};

export const createResumeRecord = async (input: {
  userId: string;
  title: string;
  templateId: string;
  content: unknown;
  theme: unknown;
}): Promise<ResumeRecord> => {
  const now = nowIso();
  const row: ResumeRow = {
    id: crypto.randomUUID(),
    user_id: input.userId,
    title: input.title,
    template_id: input.templateId,
    content: JSON.stringify(input.content),
    theme: JSON.stringify(input.theme),
    created_at: now,
    updated_at: now,
    deleted_at: null
  };

  execute(
    `INSERT INTO resumes (${resumeColumns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    row.id,
    row.user_id,
    row.title,
    row.template_id,
    row.content,
    row.theme,
    row.created_at,
    row.updated_at,
    row.deleted_at
  );

  return toResumeRecord(row);
};

/** Por padrao ignora o que esta na lixeira. */
export const findResumeByIdAndUser = async (
  resumeId: string,
  userId: string,
  options: { trashed?: boolean } = {}
): Promise<ResumeRecord | null> => {
  const row = queryOne<ResumeRow>(
    `SELECT ${resumeColumns} FROM resumes
      WHERE id = ? AND user_id = ? AND deleted_at IS ${options.trashed ? "NOT NULL" : "NULL"}`,
    resumeId,
    userId
  );

  return row ? toResumeRecord(row) : null;
};

export const updateResumeRecord = async (
  resumeId: string,
  data: {
    title?: string;
    templateId?: string;
    content?: unknown;
    theme?: unknown;
  }
): Promise<ResumeRecord> => {
  execute(
    `UPDATE resumes
        SET title       = COALESCE(?, title),
            template_id = COALESCE(?, template_id),
            content     = COALESCE(?, content),
            theme       = COALESCE(?, theme),
            updated_at  = ?
      WHERE id = ?`,
    typeof data.title === "string" ? data.title : null,
    typeof data.templateId === "string" ? data.templateId : null,
    data.content !== undefined ? JSON.stringify(data.content) : null,
    data.theme !== undefined ? JSON.stringify(data.theme) : null,
    nowIso(),
    resumeId
  );

  const row = findResumeRowById(resumeId);

  if (!row) {
    throw new Error("Resume not found");
  }

  return toResumeRecord(row);
};

export const deleteResumeRecord = async (resumeId: string): Promise<void> => {
  // resume_versions e removido em cascata (ON DELETE CASCADE).
  execute("DELETE FROM resumes WHERE id = ?", resumeId);
};

export const listVersionsByResume = async (resumeId: string): Promise<ResumeVersionRecord[]> => {
  return queryAll<ResumeVersionRow>(
    `SELECT ${versionColumns} FROM resume_versions WHERE resume_id = ? ORDER BY created_at DESC`,
    resumeId
  ).map(toResumeVersionRecord);
};

export const createResumeVersionRecord = async (input: {
  resumeId: string;
  name: string;
  snapshot: unknown;
}): Promise<ResumeVersionRecord> => {
  const row: ResumeVersionRow = {
    id: crypto.randomUUID(),
    resume_id: input.resumeId,
    name: input.name,
    snapshot: JSON.stringify(input.snapshot),
    created_at: nowIso()
  };

  execute(
    `INSERT INTO resume_versions (${versionColumns}) VALUES (?, ?, ?, ?, ?)`,
    row.id,
    row.resume_id,
    row.name,
    row.snapshot,
    row.created_at
  );

  return toResumeVersionRecord(row);
};

export const findVersionByIdAndResume = async (
  versionId: string,
  resumeId: string
): Promise<ResumeVersionRecord | null> => {
  const row = queryOne<ResumeVersionRow>(
    `SELECT ${versionColumns} FROM resume_versions WHERE id = ? AND resume_id = ?`,
    versionId,
    resumeId
  );

  return row ? toResumeVersionRecord(row) : null;
};

/* ---------------------------------- Link publico ---------------------------------- */

export interface ResumeShareRecord {
  resumeId: string;
  token: string;
  views: number;
  createdAt: Date;
  passwordHash: string | null;
  /** Muda a cada troca de senha: invalida acessos liberados com a senha anterior. */
  passwordUpdatedAt: string | null;
}

interface ResumeShareRow {
  resume_id: string;
  token: string;
  views: number;
  created_at: string;
  password_hash: string | null;
  password_updated_at: string | null;
}

const shareColumns = "resume_id, token, views, created_at, password_hash, password_updated_at";

const toShareRecord = (row: ResumeShareRow): ResumeShareRecord => ({
  resumeId: row.resume_id,
  token: row.token,
  views: Number(row.views),
  createdAt: new Date(row.created_at),
  passwordHash: row.password_hash ?? null,
  passwordUpdatedAt: row.password_updated_at ?? null
});

export const findShareByResume = async (resumeId: string): Promise<ResumeShareRecord | null> => {
  const row = queryOne<ResumeShareRow>(`SELECT ${shareColumns} FROM resume_shares WHERE resume_id = ?`, resumeId);
  return row ? toShareRecord(row) : null;
};

export const findShareByToken = async (token: string): Promise<ResumeShareRecord | null> => {
  const row = queryOne<ResumeShareRow>(`SELECT ${shareColumns} FROM resume_shares WHERE token = ?`, token);
  return row ? toShareRecord(row) : null;
};

export const setSharePassword = async (resumeId: string, passwordHash: string | null): Promise<ResumeShareRecord | null> => {
  execute(
    "UPDATE resume_shares SET password_hash = ?, password_updated_at = ? WHERE resume_id = ?",
    passwordHash,
    passwordHash ? nowIso() : null,
    resumeId
  );
  return findShareByResume(resumeId);
};

export const createShareRecord = async (resumeId: string): Promise<ResumeShareRecord> => {
  const row: ResumeShareRow = {
    resume_id: resumeId,
    // 128 bits aleatorios: sem senha, o link e a unica protecao do curriculo publico.
    token: crypto.randomBytes(16).toString("base64url"),
    views: 0,
    created_at: nowIso(),
    password_hash: null,
    password_updated_at: null
  };

  execute(
    "INSERT INTO resume_shares (resume_id, token, views, created_at) VALUES (?, ?, ?, ?)",
    row.resume_id,
    row.token,
    row.views,
    row.created_at
  );
  return toShareRecord(row);
};

export const deleteShareRecord = async (resumeId: string): Promise<void> => {
  execute("DELETE FROM resume_shares WHERE resume_id = ?", resumeId);
};

export const findResumeByShareToken = async (token: string): Promise<ResumeRecord | null> => {
  const row = queryOne<ResumeRow>(
    `SELECT ${resumeColumns.split(", ").map((column) => `r.${column}`).join(", ")}
       FROM resume_shares s JOIN resumes r ON r.id = s.resume_id
      WHERE s.token = ? AND r.deleted_at IS NULL`,
    token
  );
  return row ? toResumeRecord(row) : null;
};

export const incrementShareViews = async (token: string): Promise<void> => {
  execute("UPDATE resume_shares SET views = views + 1 WHERE token = ?", token);
};
