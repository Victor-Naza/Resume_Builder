import { Router } from "express";
import { publicPdfController, publicResumeController } from "../controllers/resume.controller.js";

/** Curriculos compartilhados por link: sem login, acesso so pelo token. */
const router = Router();

router.get("/resumes/:token", publicResumeController);
router.get("/resumes/:token/pdf", publicPdfController);

export default router;
