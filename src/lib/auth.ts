import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { openAPI } from "better-auth/plugins";

import { prisma } from "./prisma";

export { prisma };

export const auth = betterAuth({
  emailAndPassword: { enabled: true },
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  plugins: [openAPI()],
  experimental: { joins: true },
});
