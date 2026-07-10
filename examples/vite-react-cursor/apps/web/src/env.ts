import { z } from "zod";

/**
 * Runtime env validation. Reference secrets by NAME only — never inline values.
 * The build fails fast if a required variable is missing or malformed.
 */
const schema = z.object({
  // Format is still validated; the default keeps the app runnable before a
  // real .env is provided (copy .env.example → .env for dev/prod values).
  VITE_API_BASE_URL: z.string().url().default("http://localhost:3000"),
});

export const env = schema.parse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
});
