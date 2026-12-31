import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import { 
  aggregateClientHealth, 
  aggregateDeploymentCompliance, 
  aggregateUpdateCompliance 
} from "@sccm/engine";

const ExportQuerySchema = z.object({
  type: z.enum(["client-health", "deployments", "updates"]),
});

export async function reportRoutes(app: FastifyInstance) {
  app.get("/reports/summary", async () => {
    const [devices, assignments, updateStates] = await Promise.all([
      app.db.device.findMany({ select: { clientState: true } }),
      app.db.policyAssignment.findMany({ select: { status: true } }),
      app.db.deviceUpdateState.findMany({ select: { state: true } }),
    ]);

    return {
      clientHealth: aggregateClientHealth(devices),
      deploymentCompliance: aggregateDeploymentCompliance(assignments),
      updateCompliance: aggregateUpdateCompliance(updateStates),
    };
    });

  app.get("/reports/export", async (request, reply: FastifyReply) => {
    const query = ExportQuerySchema.parse(request.query);
    const now = app.clock.now().toISOString();

    let csv = "Timestamp,Report Type,Category,Count\n";

    if (query.type === "client-health") {
      const devices = await app.db.device.findMany({ select: { clientState: true } });
      const summary = aggregateClientHealth(devices);
      csv += `${now},Client Health,Total,${summary.total}\n`;
      csv += `${now},Client Health,Active,${summary.active}\n`;
      csv += `${now},Client Health,Inactive,${summary.inactive}\n`;
      csv += `${now},Client Health,No Client,${summary.noClient}\n`;
    } else if (query.type === "deployments") {
      const assignments = await app.db.policyAssignment.findMany({ select: { status: true } });
      const summary = aggregateDeploymentCompliance(assignments);
      csv += `${now},Deployment Compliance,Total,${summary.total}\n`;
      csv += `${now},Deployment Compliance,Success,${summary.success}\n`;
      csv += `${now},Deployment Compliance,In Progress,${summary.inProgress}\n`;
      csv += `${now},Deployment Compliance,Error,${summary.error}\n`;
      csv += `${now},Deployment Compliance,Unknown,${summary.unknown}\n`;
    } else if (query.type === "updates") {
      const states = await app.db.deviceUpdateState.findMany({ select: { state: true } });
      const summary = aggregateUpdateCompliance(states);
      csv += `${now},Update Compliance,Total,${summary.total}\n`;
      csv += `${now},Update Compliance,Installed,${summary.installed}\n`;
      csv += `${now},Update Compliance,Required,${summary.required}\n`;
      csv += `${now},Update Compliance,Unknown,${summary.unknown}\n`;
      csv += `${now},Update Compliance,Failed,${summary.failed}\n`;
    }

    return reply
      .header("Content-Type", "text/csv")
      .header("Content-Disposition", `attachment; filename="${query.type}-report-${Date.now()}.csv"`)
      .send(csv);
  });
}