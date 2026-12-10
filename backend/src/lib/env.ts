import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3333),
  DATABASE_PATH: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(16).default("local_dev_jwt_secret_12345"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().default(14),
  WEB_URL: z.string().url().default("http://localhost:3001"),
  /** Onde o gerador de PDF abre a rota /print do frontend. Padrao: WEB_URL. */
  PRINT_URL: z.string().url().optional(),
  PUPPETEER_EXECUTABLE_PATH: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().default("gpt-4.1-mini")
});

export const env = envSchema.parse(process.env);

