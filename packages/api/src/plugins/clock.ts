import fp from "fastify-plugin";
import { SimClock } from "@sccm/shared";
import type { FastifyInstance } from "fastify";

declare module "fastify" {
  interface FastifyInstance {
    clock: SimClock;
  }
}

export const clockPlugin = fp(async (app: FastifyInstance) => {
  const speed = Number(process.env.SIM_SPEED ?? 60);
  app.decorate("clock", new SimClock(speed));
});