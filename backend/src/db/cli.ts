import "dotenv/config";
import { closeDb, getDatabasePath, getDb } from "./index.js";
import { importLegacyJsonIfPresent } from "./legacy-json-import.js";
import { DEMO_USER, seedDemoUser } from "./seed.js";

// Uso: node dist/db/cli.js migrate | seed
const command = process.argv[2];

const main = async () => {
  if (command === "migrate") {
    getDb();
    importLegacyJsonIfPresent();
    console.log(`[db] Migracoes aplicadas em ${getDatabasePath()}`);
    return;
  }

  if (command === "seed") {
    getDb();
    const created = await seedDemoUser();
    console.log(
      created
        ? `[db] Usuario demo criado: ${DEMO_USER.email} / ${DEMO_USER.password}`
        : `[db] Usuario demo ja existe: ${DEMO_USER.email}`
    );
    return;
  }

  console.error("Comando desconhecido. Use: migrate | seed");
  process.exitCode = 1;
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(closeDb);
