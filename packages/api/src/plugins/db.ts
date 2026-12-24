import fp from "fastify-plugin";
import { PrismaClient } from "@prisma/client";
import type { FastifyInstance } from "fastify";

declare module "fastify" {
  interface FastifyInstance {
    db: PrismaClient;
  }
}

export const dbPlugin = fp(async (app: FastifyInstance) => {
  const db = new PrismaClient();
  app.decorate("db", db);
  app.addHook("onClose", async () => {
    await db.$disconnect();
  });
});