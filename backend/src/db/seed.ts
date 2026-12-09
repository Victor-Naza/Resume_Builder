import bcrypt from "bcrypt";
import { createUser, findUserByEmail } from "../models/auth.model.js";

export const DEMO_USER = {
  name: "Usuario Demo",
  email: "demo@curriculo.com",
  password: "123456"
} as const;

/** Cria o usuario demo (o mesmo que a tela de login preenche) se ele ainda nao existir. */
export const seedDemoUser = async (): Promise<boolean> => {
  if (await findUserByEmail(DEMO_USER.email)) {
    return false;
  }

  await createUser({
    name: DEMO_USER.name,
    email: DEMO_USER.email,
    passwordHash: await bcrypt.hash(DEMO_USER.password, 10)
  });

  return true;
};
