import type {
  PublicResumeDto,
  ResumeContent,
  ResumeDto,
  ResumeShareDto,
  ResumeTheme,
  ResumeVersionDto,
  ResumeVersionSnapshot,
  TemplateId
} from "@curriculo/shared";
import type { ResumeRecord, ResumeShareRecord, ResumeVersionRecord } from "../models/resume.model.js";

const fromJson = <T>(value: unknown): T => {
  return value as T;
};

export const toResumeDto = (resume: ResumeRecord): ResumeDto => ({
  id: resume.id,
  userId: resume.userId,
  title: resume.title,
  templateId: resume.templateId as TemplateId,
  content: fromJson<ResumeContent>(resume.content),
  theme: fromJson<ResumeTheme>(resume.theme),
  createdAt: resume.createdAt.toISOString(),
  updatedAt: resume.updatedAt.toISOString(),
  deletedAt: resume.deletedAt ? resume.deletedAt.toISOString() : null
});

export const toResumeShareDto = (share: ResumeShareRecord): ResumeShareDto => ({
  token: share.token,
  views: share.views,
  createdAt: share.createdAt.toISOString(),
  passwordProtected: Boolean(share.passwordHash)
});

export const toPublicResumeDto = (resume: ResumeRecord): PublicResumeDto => ({
  title: resume.title,
  templateId: resume.templateId as TemplateId,
  content: fromJson<ResumeContent>(resume.content),
  theme: fromJson<ResumeTheme>(resume.theme),
  updatedAt: resume.updatedAt.toISOString()
});

export const toResumeVersionDto = (version: ResumeVersionRecord): ResumeVersionDto => ({
  id: version.id,
  resumeId: version.resumeId,
  name: version.name,
  snapshot: fromJson<ResumeVersionSnapshot>(version.snapshot),
  createdAt: version.createdAt.toISOString()
});

export const toResumeVersionSnapshot = (resume: ResumeRecord): ResumeVersionSnapshot => ({
  title: resume.title,
  templateId: resume.templateId as TemplateId,
  content: fromJson<ResumeContent>(resume.content),
  theme: fromJson<ResumeTheme>(resume.theme)
});

export const toInputJson = (value: unknown): unknown => {
  return value;
};