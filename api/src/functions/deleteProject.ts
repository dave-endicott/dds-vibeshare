import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { validateToken } from "../lib/auth.js";
import { getProjectMeta, deleteProjectBlobs } from "../lib/storage.js";

async function deleteProjectHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  const user = await validateToken(request);
  if (!user) {
    return { status: 401, body: "Unauthorized" };
  }

  const projectId = request.params.id;
  if (!projectId || !/^[a-zA-Z0-9_-]+$/.test(projectId)) {
    return { status: 400, body: "Invalid project ID" };
  }

  try {
    // Check ownership
    const meta = await getProjectMeta(projectId);
    if (!meta) {
      return { status: 404, body: "Project not found" };
    }
    if (meta.authorEmail.toLowerCase() !== user.email.toLowerCase()) {
      return { status: 403, body: "You can only delete your own projects" };
    }

    await deleteProjectBlobs(projectId);

    return { status: 200, body: "Deleted" };
  } catch (err) {
    context.error("Error deleting project:", err);
    return { status: 500, body: "Internal server error" };
  }
}

app.http("deleteProject", {
  methods: ["DELETE"],
  authLevel: "anonymous",
  route: "projects/{id}",
  handler: deleteProjectHandler,
});
