import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import { validateToken } from "../lib/auth.js";
import { listProjectsByAuthor } from "../lib/storage.js";

async function myProjectsHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  const user = await validateToken(request);
  if (!user) {
    return { status: 401, body: "Unauthorized" };
  }

  try {
    const projects = await listProjectsByAuthor(user.email);
    return {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projects),
    };
  } catch (err) {
    context.error("Error listing projects:", err);
    return { status: 500, body: "Internal server error" };
  }
}

app.http("myProjects", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "my-projects",
  handler: myProjectsHandler,
});
