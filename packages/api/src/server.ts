import Fastify from "fastify";
import cors from "@fastify/cors";
import { ZodError } from "zod";
import { dbPlugin } from "./plugins/db.js";
import { clockPlugin } from "./plugins/clock.js";
import { healthRoutes } from "./routes/health.js";
import { deviceRoutes } from "./routes/console/devices.js";
import { userRoutes } from "./routes/console/users.js";
import { collectionRoutes } from "./routes/console/collections.js";

export async function buildServer() {
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({ error: "Invalid input", details: error.issues });
    }
    request.log.error(error);
    return reply.status(500).send({ error: "Internal server error" });
  });

  await app.register(cors, { origin: true });
  await app.register(dbPlugin);
  await app.register(clockPlugin);
  await app.register(healthRoutes);
  await app.register(deviceRoutes, { prefix: "/api/console" });
  await app.register(userRoutes, { prefix: "/api/console" });
  await app.register(collectionRoutes, { prefix: "/api/console" });

  return app;
}