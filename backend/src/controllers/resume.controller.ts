import type { RequestHandler } from "express";
import { HttpError } from "../lib/errors.js";
import { exportDocx } from "../services/docx.service.js";
import { buildExportBaseName, exportPdf } from "../services/export.service.js";
import {
  createResume,
  createVersion,
  deleteResume,
  deleteResumePermanently,
  emptyTrash,
  listTrash,
  restoreResume,
  disableShare,
  enableShare,
  getPublicResume,
  getPublicResumeForExport,
  getShare,
  setSharePassword,
  unlockShare,
  duplicateResume,
  getResume,
  getResumeForExport,
  listResumes,
  listVersions,
  restoreVersion,
  updateResume
} from "../services/resume.service.js";

const normalizeParam = (value: string | string[] | undefined): string => {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
};

const readResumeId = (raw: string | string[] | undefined): string => {
  const resumeId = normalizeParam(raw);

  if (!resumeId) {
    throw new HttpError(400, "id e obrigatorio");
  }

  return resumeId;
};

export const listResumesController: RequestHandler = async (req, res, next) => {
  try {
    const data = await listResumes(req.auth!.userId);
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const createResumeController: RequestHandler = async (req, res, next) => {
  try {
    const created = await createResume(req.auth!.userId, req.body);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
};

export const getResumeController: RequestHandler = async (req, res, next) => {
  try {
    const resume = await getResume(req.auth!.userId, readResumeId(req.params.id));
    res.json(resume);
  } catch (error) {
    next(error);
  }
};

export const updateResumeController: RequestHandler = async (req, res, next) => {
  try {
    const updated = await updateResume(req.auth!.userId, readResumeId(req.params.id), req.body);
    res.json(updated);
  } catch (error) {
    next(error);
  }
};

export const deleteResumeController: RequestHandler = async (req, res, next) => {
  try {
    await deleteResume(req.auth!.userId, readResumeId(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const duplicateResumeController: RequestHandler = async (req, res, next) => {
  try {
    const duplicate = await duplicateResume(req.auth!.userId, readResumeId(req.params.id));
    res.status(201).json(duplicate);
  } catch (error) {
    next(error);
  }
};

export const listVersionsController: RequestHandler = async (req, res, next) => {
  try {
    const versions = await listVersions(req.auth!.userId, readResumeId(req.params.id));
    res.json(versions);
  } catch (error) {
    next(error);
  }
};

export const createVersionController: RequestHandler = async (req, res, next) => {
  try {
    const version = await createVersion(req.auth!.userId, readResumeId(req.params.id), req.body);
    res.status(201).json(version);
  } catch (error) {
    next(error);
  }
};

export const restoreVersionController: RequestHandler = async (req, res, next) => {
  try {
    const versionId = normalizeParam(req.params.versionId);

    if (!versionId) {
      throw new HttpError(400, "versionId e obrigatorio");
    }

    const restored = await restoreVersion(req.auth!.userId, readResumeId(req.params.id), versionId);
    res.json(restored);
  } catch (error) {
    next(error);
  }
};

export const exportPdfController: RequestHandler = async (req, res, next) => {
  try {
    const resume = await getResumeForExport(req.auth!.userId, readResumeId(req.params.id));
    const fileBaseName = buildExportBaseName(resume);
    const pdf = await exportPdf(resume);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=\"${fileBaseName}.pdf\"`);
    res.send(pdf);
  } catch (error) {
    next(error);
  }
};

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const sendFile = (res: Parameters<RequestHandler>[1], body: Buffer, mime: string, fileName: string) => {
  res.setHeader("Content-Type", mime);
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
  res.send(body);
};

export const exportDocxController: RequestHandler = async (req, res, next) => {
  try {
    const resume = await getResumeForExport(req.auth!.userId, readResumeId(req.params.id));
    sendFile(res, exportDocx(resume), DOCX_MIME, `${buildExportBaseName(resume)}.docx`);
  } catch (error) {
    next(error);
  }
};

export const listTrashController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await listTrash(req.auth!.userId));
  } catch (error) {
    next(error);
  }
};

export const restoreResumeController: RequestHandler = async (req, res, next) => {
  try {
    res.json(await restoreResume(req.auth!.userId, readResumeId(req.params.id)));
  } catch (error) {
    next(error);
  }
};

export const deleteResumePermanentlyController: RequestHandler = async (req, res, next) => {
  try {
    await deleteResumePermanently(req.auth!.userId, readResumeId(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const emptyTrashController: RequestHandler = async (req, res, next) => {
  try {
    await emptyTrash(req.auth!.userId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const getShareController: RequestHandler = async (req, res, next) => {
  try {
    res.json({ share: await getShare(req.auth!.userId, readResumeId(req.params.id)) });
  } catch (error) {
    next(error);
  }
};

export const enableShareController: RequestHandler = async (req, res, next) => {
  try {
    res.status(201).json({ share: await enableShare(req.auth!.userId, readResumeId(req.params.id)) });
  } catch (error) {
    next(error);
  }
};

export const disableShareController: RequestHandler = async (req, res, next) => {
  try {
    await disableShare(req.auth!.userId, readResumeId(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const setSharePasswordController: RequestHandler = async (req, res, next) => {
  try {
    const { password } = req.body as { password: string };
    res.json({ share: await setSharePassword(req.auth!.userId, readResumeId(req.params.id), password) });
  } catch (error) {
    next(error);
  }
};

export const removeSharePasswordController: RequestHandler = async (req, res, next) => {
  try {
    res.json({ share: await setSharePassword(req.auth!.userId, readResumeId(req.params.id), null) });
  } catch (error) {
    next(error);
  }
};

/* Rotas publicas (sem login): so leem pelo token do link. */

/** Acesso liberado pela senha: vem em header para nao aparecer em URL nem em log. */
const readShareAccess = (req: Parameters<RequestHandler>[0]): string | undefined =>
  req.get("x-share-access") || undefined;

export const unlockShareController: RequestHandler = async (req, res, next) => {
  try {
    const { password } = req.body as { password: string };
    res.json(await unlockShare(normalizeParam(req.params.token), password, req.ip ?? "unknown"));
  } catch (error) {
    next(error);
  }
};

export const publicResumeController: RequestHandler = async (req, res, next) => {
  try {
    // ?view=0 nao conta visita (ex.: recarregar a pagina depois de baixar o PDF).
    const countView = req.query.view !== "0";
    res.json(await getPublicResume(normalizeParam(req.params.token), { countView, access: readShareAccess(req) }));
  } catch (error) {
    next(error);
  }
};

export const publicPdfController: RequestHandler = async (req, res, next) => {
  try {
    const resume = await getPublicResumeForExport(normalizeParam(req.params.token), readShareAccess(req));
    sendFile(res, await exportPdf(resume), "application/pdf", `${buildExportBaseName(resume)}.pdf`);
  } catch (error) {
    next(error);
  }
};
