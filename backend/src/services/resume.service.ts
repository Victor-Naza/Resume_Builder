import bcrypt from "bcrypt";
import type {
  PublicResumeDto,
  ShareAccessDto,
  ResumeShareDto,
  CreateResumeInput,
  CreateVersionInput,
  ResumeDto,
  ResumeVersionDto,
  UpdateResumeInput
} from "@curriculo/shared";
import { buildDefaultResumeContent, defaultTheme, TRASH_RETENTION_DAYS } from "@curriculo/shared";
import { HttpError } from "../lib/errors.js";
import { isValidShareAccess, SHARE_ACCESS_TTL_SECONDS, signShareAccess } from "../lib/jwt.js";
import { createRateLimiter } from "../lib/rate-limit.js";
import {
  createShareRecord,
  deleteShareRecord,
  findResumeByShareToken,
  findShareByResume,
  findShareByToken,
  setSharePassword as setSharePasswordRecord,
  incrementShareViews,
  createResumeRecord,
  createResumeVersionRecord,
  deleteResumeRecord,
  emptyTrashByUser,
  findResumeByIdAndUser,
  listTrashedResumesByUser,
  purgeTrashedResumes,
  setResumeDeletedAt,
  findVersionByIdAndResume,
  listResumesByUser,
  listVersionsByResume,
  updateResumeRecord
} from "../models/resume.model.js";
import {
  toPublicResumeDto,
  toResumeShareDto,
  toInputJson,
  toResumeDto,
  toResumeVersionDto,
  toResumeVersionSnapshot
} from "../views/resume.view.js";

const getOwnedResumeOrThrow = async (resumeId: string, userId: string) => {
  const resume = await findResumeByIdAndUser(resumeId, userId);

  if (!resume) {
    throw new HttpError(404, "Curriculo nao encontrado");
  }

  return resume;
};

/** Apaga de vez o que passou do prazo da lixeira. Roda ao listar: sem job agendado. */
const purgeExpiredTrash = async (userId: string) => {
  const limit = new Date(Date.now() - TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await purgeTrashedResumes(userId, limit);
};

export const listResumes = async (userId: string): Promise<ResumeDto[]> => {
  await purgeExpiredTrash(userId);
  const resumes = await listResumesByUser(userId);
  return resumes.map(toResumeDto);
};

export const listTrash = async (userId: string): Promise<ResumeDto[]> => {
  await purgeExpiredTrash(userId);
  const resumes = await listTrashedResumesByUser(userId);
  return resumes.map(toResumeDto);
};

const getTrashedResumeOrThrow = async (resumeId: string, userId: string) => {
  const resume = await findResumeByIdAndUser(resumeId, userId, { trashed: true });
  if (!resume) {
    throw new HttpError(404, "Curriculo nao encontrado na lixeira");
  }
  return resume;
};

export const restoreResume = async (userId: string, resumeId: string): Promise<ResumeDto> => {
  const resume = await getTrashedResumeOrThrow(resumeId, userId);
  await setResumeDeletedAt(resume.id, null);
  return toResumeDto({ ...resume, deletedAt: null });
};

export const deleteResumePermanently = async (userId: string, resumeId: string): Promise<void> => {
  const resume = await getTrashedResumeOrThrow(resumeId, userId);
  await deleteResumeRecord(resume.id);
};

export const emptyTrash = async (userId: string): Promise<void> => {
  await emptyTrashByUser(userId);
};

export const createResume = async (userId: string, input: CreateResumeInput): Promise<ResumeDto> => {
  const resume = await createResumeRecord({
    userId,
    title: input.title,
    templateId: input.templateId,
    content: toInputJson(buildDefaultResumeContent()),
    theme: toInputJson(defaultTheme)
  });

  return toResumeDto(resume);
};

export const getResume = async (userId: string, resumeId: string): Promise<ResumeDto> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);
  return toResumeDto(resume);
};

export const updateResume = async (
  userId: string,
  resumeId: string,
  input: UpdateResumeInput
): Promise<ResumeDto> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);

  const updated = await updateResumeRecord(resume.id, {
    title: input.title,
    templateId: input.templateId,
    content: input.content ? toInputJson(input.content) : undefined,
    theme: input.theme ? toInputJson(input.theme) : undefined
  });

  return toResumeDto(updated);
};

/** Excluir manda para a lixeira; o link publico para de funcionar ate restaurar. */
export const deleteResume = async (userId: string, resumeId: string): Promise<void> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);
  await setResumeDeletedAt(resume.id, new Date().toISOString());
};

export const duplicateResume = async (userId: string, resumeId: string): Promise<ResumeDto> => {
  const source = await getOwnedResumeOrThrow(resumeId, userId);

  const duplicate = await createResumeRecord({
    userId,
    title: `${source.title} (Copia)`,
    templateId: source.templateId,
    content: toInputJson(source.content),
    theme: toInputJson(source.theme)
  });

  return toResumeDto(duplicate);
};

export const listVersions = async (userId: string, resumeId: string): Promise<ResumeVersionDto[]> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);
  const versions = await listVersionsByResume(resume.id);
  return versions.map(toResumeVersionDto);
};

export const createVersion = async (
  userId: string,
  resumeId: string,
  input: CreateVersionInput
): Promise<ResumeVersionDto> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);

  const version = await createResumeVersionRecord({
    resumeId: resume.id,
    name: input.name,
    snapshot: toInputJson(toResumeVersionSnapshot(resume))
  });

  return toResumeVersionDto(version);
};

export const restoreVersion = async (
  userId: string,
  resumeId: string,
  versionId: string
): Promise<ResumeDto> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);
  const version = await findVersionByIdAndResume(versionId, resume.id);

  if (!version) {
    throw new HttpError(404, "Versao nao encontrada");
  }

  const snapshot = toResumeVersionDto(version).snapshot;

  const updated = await updateResumeRecord(resume.id, {
    title: snapshot.title,
    templateId: snapshot.templateId,
    content: toInputJson(snapshot.content),
    theme: toInputJson(snapshot.theme)
  });

  return toResumeDto(updated);
};

export const getResumeForExport = async (userId: string, resumeId: string): Promise<ResumeDto> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);
  return toResumeDto(resume);
};

/* ---------------------------------- Link publico ---------------------------------- */

export const getShare = async (userId: string, resumeId: string): Promise<ResumeShareDto | null> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);
  const share = await findShareByResume(resume.id);
  return share ? toResumeShareDto(share) : null;
};

/** Ativa o link (idempotente: se ja existe, devolve o atual). */
export const enableShare = async (userId: string, resumeId: string): Promise<ResumeShareDto> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);
  const existing = await findShareByResume(resume.id);
  return toResumeShareDto(existing ?? (await createShareRecord(resume.id)));
};

export const disableShare = async (userId: string, resumeId: string): Promise<void> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);
  await deleteShareRecord(resume.id);
};

const PASSWORD_REQUIRED = "PASSWORD_REQUIRED";
/** 10 tentativas de senha a cada 15 min por link e IP. */
const unlockLimiter = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });

export const setSharePassword = async (userId: string, resumeId: string, password: string | null): Promise<ResumeShareDto> => {
  const resume = await getOwnedResumeOrThrow(resumeId, userId);
  if (!(await findShareByResume(resume.id))) {
    throw new HttpError(404, "Ative o link antes de definir uma senha");
  }

  const updated = await setSharePasswordRecord(resume.id, password ? await bcrypt.hash(password, 10) : null);
  return toResumeShareDto(updated!);
};

/** Link ativo e, se tiver senha, acesso liberado. */
const findAccessibleShareOrThrow = async (token: string, access: string | undefined) => {
  const share = token ? await findShareByToken(token) : null;
  const resume = share ? await findResumeByShareToken(token) : null;
  if (!share || !resume) {
    throw new HttpError(404, "Link invalido ou desativado");
  }

  if (share.passwordHash && !(access && isValidShareAccess(access, token, share.passwordUpdatedAt ?? ""))) {
    throw new HttpError(401, "Este currículo é protegido por senha.", PASSWORD_REQUIRED);
  }

  return resume;
};

export const unlockShare = async (token: string, password: string, clientKey: string): Promise<ShareAccessDto> => {
  const share = token ? await findShareByToken(token) : null;
  if (!share) {
    throw new HttpError(404, "Link invalido ou desativado");
  }

  if (!share.passwordHash) {
    // Sem senha: o acesso e livre, mas devolve um token valido para o frontend seguir o mesmo fluxo.
    return { access: signShareAccess(token, ""), expiresInSeconds: SHARE_ACCESS_TTL_SECONDS };
  }

  const limiterKey = `${token}:${clientKey}`;
  const waitSeconds = unlockLimiter.hit(limiterKey);
  if (waitSeconds > 0) {
    throw new HttpError(429, `Muitas tentativas. Tente de novo em ${Math.ceil(waitSeconds / 60)} min.`);
  }

  if (!(await bcrypt.compare(password, share.passwordHash))) {
    throw new HttpError(401, "Senha incorreta.", "WRONG_PASSWORD");
  }

  unlockLimiter.reset(limiterKey);
  return { access: signShareAccess(token, share.passwordUpdatedAt ?? ""), expiresInSeconds: SHARE_ACCESS_TTL_SECONDS };
};

export const getPublicResume = async (
  token: string,
  options: { countView: boolean; access?: string }
): Promise<PublicResumeDto> => {
  const resume = await findAccessibleShareOrThrow(token, options.access);
  if (options.countView) {
    await incrementShareViews(token);
  }
  return toPublicResumeDto(resume);
};

export const getPublicResumeForExport = async (token: string, access?: string): Promise<ResumeDto> =>
  toResumeDto(await findAccessibleShareOrThrow(token, access));
