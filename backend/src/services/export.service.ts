import type { ResumeDto } from "@curriculo/shared";
import puppeteer from "puppeteer";
import { HttpError } from "../lib/errors.js";
import { env } from "../lib/env.js";
import { sanitizeFilename } from "../views/templates/utils.js";

const dateTag = (): string => new Date().toISOString().slice(0, 10);

/** Pagina do frontend que renderiza o curriculo para impressao (mesmo componente do preview). */
const printUrl = (): string => `${(env.PRINT_URL ?? env.WEB_URL).replace(/\/+$/, "")}/print`;

const RENDER_TIMEOUT_MS = 20_000;
/** Cada PDF abre um Chrome: limita quantos rodam juntos (o link publico tambem gera PDF). */
const MAX_CONCURRENT_EXPORTS = 2;
let runningExports = 0;

export const buildExportBaseName = (resume: ResumeDto): string => {
  const source = resume.content.header.fullName || resume.title || "Curriculo";
  return `Curriculo_${sanitizeFilename(source)}_${dateTag()}`;
};

/**
 * Gera o PDF abrindo a rota /print do frontend: o PDF usa exatamente o mesmo template e a mesma
 * paginacao do preview. O curriculo e injetado na pagina antes de ela carregar.
 */
export const exportPdf = async (resume: ResumeDto): Promise<Buffer> => {
  if (runningExports >= MAX_CONCURRENT_EXPORTS) {
    throw new HttpError(429, "Muitos PDFs sendo gerados agora. Tente de novo em alguns segundos.");
  }

  runningExports += 1;
  try {
    return await renderPdf(resume);
  } finally {
    runningExports -= 1;
  }
};

const renderPdf = async (resume: ResumeDto): Promise<Buffer> => {
  const launchOptions: Parameters<typeof puppeteer.launch>[0] = {
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  };

  if (env.PUPPETEER_EXECUTABLE_PATH && env.PUPPETEER_EXECUTABLE_PATH.trim().length > 0) {
    launchOptions.executablePath = env.PUPPETEER_EXECUTABLE_PATH.trim();
  }

  let browser: Awaited<ReturnType<typeof puppeteer.launch>>;
  try {
    browser = await puppeteer.launch(launchOptions);
  } catch (error) {
    // Comum depois de atualizar o puppeteer: a versao nova procura um Chrome que nao foi baixado.
    console.error("Falha ao abrir o Chrome para gerar o PDF:", error);
    throw new HttpError(
      503,
      "Nao foi possivel abrir o Chrome para gerar o PDF. Configure PUPPETEER_EXECUTABLE_PATH no backend/.env " +
        "ou rode `npx puppeteer browsers install chrome`."
    );
  }

  try {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument((data: ResumeDto) => {
      (window as unknown as { __RESUME_PRINT__: ResumeDto }).__RESUME_PRINT__ = data;
    }, resume);

    const url = printUrl();
    try {
      await page.goto(url, { waitUntil: "load", timeout: RENDER_TIMEOUT_MS });
    } catch {
      throw new HttpError(503, `Nao foi possivel abrir ${url} para gerar o PDF. O frontend esta rodando? (PRINT_URL/WEB_URL)`);
    }

    try {
      await page.waitForFunction("window.__RESUME_PRINT_READY__ === true", { timeout: RENDER_TIMEOUT_MS });
    } catch {
      throw new HttpError(503, "A pagina de impressao nao terminou de renderizar o curriculo");
    }

    return Buffer.from(await page.pdf({ printBackground: true, preferCSSPageSize: true }));
  } finally {
    await browser.close();
  }
};
