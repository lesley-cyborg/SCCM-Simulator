app.post('/deployments/:id/evaluate', async (request, reply) => {
  const { id } = request.params as { id: string };
  await compileAndSavePolicy(app.db, id);
  return { success: true };
});