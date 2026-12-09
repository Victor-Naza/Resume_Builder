import { Router } from "express";
import multer from "multer";
import { aiRewriteSchema } from "@curriculo/shared";
import { analyzeImportController, listProvidersController, rewriteController } from "../controllers/ai.controller.js";
import { requireAuth } from "../middleware/require-auth.js";
import { validateBody } from "../middleware/validate-body.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }
});

router.use(requireAuth);

router.get("/providers", listProvidersController);
// Multipart com `file` ou JSON/multipart com `text`. Nao salva nada.
router.post("/import", upload.single("file"), analyzeImportController);
router.post("/rewrite", validateBody(aiRewriteSchema), rewriteController);

export default router;
