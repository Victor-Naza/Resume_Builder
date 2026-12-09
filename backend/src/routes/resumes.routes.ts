import { Router } from "express";
import {
  createResumeSchema,
  createVersionSchema,
  sharePasswordSchema,
  updateResumeSchema
} from "@curriculo/shared";
import {
  createResumeController,
  createVersionController,
  deleteResumeController,
  deleteResumePermanentlyController,
  emptyTrashController,
  listTrashController,
  restoreResumeController,
  disableShareController,
  enableShareController,
  exportDocxController,
  getShareController,
  duplicateResumeController,
  exportPdfController,
  getResumeController,
  listResumesController,
  listVersionsController,
  removeSharePasswordController,
  restoreVersionController,
  setSharePasswordController,
  updateResumeController
} from "../controllers/resume.controller.js";
import { requireAuth } from "../middleware/require-auth.js";
import { validateBody } from "../middleware/validate-body.js";

const router = Router();
router.use(requireAuth);

router.get("/", listResumesController);
// Lixeira: antes de "/:id" para "trash" nao ser lido como id.
router.get("/trash", listTrashController);
router.delete("/trash", emptyTrashController);
router.post("/", validateBody(createResumeSchema), createResumeController);
router.get("/:id", getResumeController);
router.put("/:id", validateBody(updateResumeSchema), updateResumeController);
router.delete("/:id", deleteResumeController);
router.post("/:id/restore", restoreResumeController);
router.delete("/:id/permanent", deleteResumePermanentlyController);
router.post("/:id/duplicate", duplicateResumeController);
router.get("/:id/versions", listVersionsController);
router.post("/:id/versions", validateBody(createVersionSchema), createVersionController);
router.post("/:id/versions/:versionId/restore", restoreVersionController);
router.get("/:id/export/pdf", exportPdfController);
router.get("/:id/export/docx", exportDocxController);
router.get("/:id/share", getShareController);
router.post("/:id/share", enableShareController);
router.delete("/:id/share", disableShareController);
router.put("/:id/share/password", validateBody(sharePasswordSchema), setSharePasswordController);
router.delete("/:id/share/password", removeSharePasswordController);

export default router;
