import { buildServer } from "./server.js";

async function main() {
  const port = Number(process.env.API_PORT ?? 4000);
  const app = await buildServer();
  try {
    await app.listen({ port, host: "0.0.0.0" });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

main();