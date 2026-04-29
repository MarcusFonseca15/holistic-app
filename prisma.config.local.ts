import path from "path";
import { defineConfig } from "prisma/config";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  schema: "prisma/sqlite/schema.local.prisma",
  // Corrigido de 'datasources' para 'datasource'
  datasource: {
    url: `file:${path.join(__dirname, "prisma/holistik-local.db")}`,
  },
});
