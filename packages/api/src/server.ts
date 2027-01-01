import Fastify from "fastify";
import cors from "@fastify/cors";
import { ZodError } from "zod";
import { dbPlugin } from "./plugins/db.js";
import { clockPlugin } from "./plugins/clock.js";
import { healthRoutes } from "./routes/health.js";
import { deviceRoutes } from "./routes/console/devices.js";
import { userRoutes } from "./routes/console/users.js";
import { collectionRoutes } from "./routes/console/collections.js";
import { clientPushRoutes } from "./routes/console/clientPush.js";
import { mpClientInstallRoutes } from "./routes/mp/clientInstall.js";
import { mpHeartbeatRoutes } from "./routes/mp/heartbeat.js";
import { mpLogsRoutes } from "./routes/mp/logs.js";
import { administrationRoutes } from "./routes/console/administration.js";
import { monitoringRoutes } from "./routes/console/monitoring.js";
import { startDiscoveryService } from "./services/discovery.js";
import { startCollectionEvaluationService } from "./services/collectionEvaluation.js";
import { startContentDistribution } from './services/contentDistribution.js';
import { deploymentRoutes } from './routes/console/deployments.js';
import { mpPolicyRoutes } from "./routes/mp/policy.js";
import { applicationRoutes } from "./routes/console/applications.js";
import { deploymentTypeRoutes } from "./routes/console/deploymentTypes.js";
import { contentRoutes } from "./routes/console/contents.js";
import { startSupSync } from "./services/supSync.js";
import { mpUpdatesRoutes } from "./routes/mp/updates.js";
import { updateRoutes } from "./routes/console/updates.js";
import { adrRoutes } from "./routes/console/adrs.js";
import { reportRoutes } from "./routes/console/reports.js";
import { complianceRoutes } from "./routes/console/compliance.js";
import { mpComplianceRoutes } from "./routes/mp/compliance.js";
import { configItemRoutes } from "./routes/console/configItems.js";
import { pxeRoutes } from "./routes/mp/pxe.js";
import { taskSequenceRoutes } from "./routes/console/taskSequences.js";
import { scenarioRoutes } from "./routes/console/scenarios.js";
import { fixActionRoutes } from "./routes/console/fixActions.js";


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
  await app.register(clientPushRoutes, { prefix: "/api/console" });
  await app.register(mpClientInstallRoutes, { prefix: "/api/mp" });
  await app.register(mpHeartbeatRoutes, { prefix: "/api/mp" });
  await app.register(mpLogsRoutes, { prefix: "/api/mp" });
  await app.register(administrationRoutes, { prefix: "/api/console" });
  await app.register(monitoringRoutes, { prefix: "/api/console" });
  await app.register(deploymentRoutes, { prefix: '/api/console' });
  await app.register(mpPolicyRoutes, { prefix: "/api/mp" });
  await app.register(applicationRoutes, { prefix: "/api/console" });
  await app.register(deploymentTypeRoutes, { prefix: "/api/console" });
  await app.register(contentRoutes, { prefix: "/api/console" });
  await app.register(mpUpdatesRoutes, { prefix: "/api/mp" });
  await app.register(updateRoutes, { prefix: "/api/console" });
  await app.register(adrRoutes, { prefix: "/api/console" });
  await app.register(reportRoutes, { prefix: "/api/console" });
  await app.register(complianceRoutes, { prefix: "/api/console" });
  await app.register(pxeRoutes, { prefix: "/api/mp" });
  await app.register(mpComplianceRoutes, { prefix: "/api/mp" });
  await app.register(configItemRoutes, { prefix: "/api/console" });
  await app.register(taskSequenceRoutes, { prefix: "/api/console" });
  await app.register(scenarioRoutes, { prefix: "/api/console" });
  await app.register(fixActionRoutes, { prefix: "/api/console" });

 if (process.env.NODE_ENV !== "test") {
    startDiscoveryService(app.db, app.clock);
    startCollectionEvaluationService(app.db, app.clock);
    await startContentDistribution(app.db, app.clock);
    startSupSync(app.db, app.clock);
    
  }
    
  return app;
}



