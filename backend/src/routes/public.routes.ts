import { Router } from "express";
import { shareUnlockSchema } from "@curriculo/shared";
import {
  publicPdfController,
  publicResumeController,
  unlockShareController
} from "../controllers/resume.controller.js";
import { validateBody } from "../middleware/validate-body.js";

/** Curriculos compartilhados por link: sem login, acesso so pelo token (e pela senha, se houver). */
const router = Router();

router.get("/resumes/:token", publicResumeController);
router.get("/resumes/:token/pdf", publicPdfController);
router.post("/resumes/:token/unlock", validateBody(shareUnlockSchema), unlockShareController);

export default router;
