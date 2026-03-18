import { app, HttpRequest, HttpResponseInit, InvocationContext } from "@azure/functions";
import AdmZip from "adm-zip";
import * as crypto from "crypto";
import { validateToken } from "../lib/auth.js";
import { uploadBlob, getProjectUrl, type ProjectMeta } from "../lib/storage.js";
import * as path from "path";

const MAX_SIZE = 50 * 1024 * 1024; // 50 MB
const ALLOWED_EXTENSIONS = new Set([
  ".html", ".htm", ".css", ".js", ".mjs", ".jsx", ".ts", ".tsx",
  ".json", ".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico",
  ".woff", ".woff2", ".ttf", ".eot", ".otf",
  ".map", ".txt", ".md", ".xml", ".webmanifest",
  ".mp4", ".webm", ".ogg", ".mp3", ".wav",
  ".pdf", ".glb", ".gltf",
]);

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html",
  ".htm": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".eot": "application/vnd.ms-fontobject",
  ".otf": "font/otf",
  ".map": "application/json",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".xml": "application/xml",
  ".webmanifest": "application/manifest+json",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".pdf": "application/pdf",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
};

function getMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return MIME_TYPES[ext] || "application/octet-stream";
}

/**
 * Validate that a zip entry path is safe (no zip-slip / path traversal)
 */
function isSafePath(entryName: string): boolean {
  const normalized = path.normalize(entryName);
  // Must not start with .. or contain ../ or ..\
  if (normalized.startsWith("..") || normalized.includes("../") || normalized.includes("..\\")) {
    return false;
  }
  // Must not be an absolute path
  if (path.isAbsolute(normalized)) {
    return false;
  }
  return true;
}

async function uploadHandler(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  // Authenticate
  const user = await validateToken(request);
  if (!user) {
    return { status: 401, body: "Unauthorized" };
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const projectName = (formData.get("name") as string || "").trim();
    const description = (formData.get("description") as string || "").trim();

    if (!file) {
      return { status: 400, body: "No file uploaded" };
    }
    if (!projectName) {
      return { status: 400, body: "Project name is required" };
    }
    if (projectName.length > 100) {
      return { status: 400, body: "Project name must be 100 characters or less" };
    }
    if (description.length > 500) {
      return { status: 400, body: "Description must be 500 characters or less" };
    }
    if (file.size > MAX_SIZE) {
      return { status: 400, body: "File exceeds 50 MB limit" };
    }

    // Read ZIP into buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let zip: AdmZip;
    try {
      zip = new AdmZip(buffer);
    } catch {
      return { status: 400, body: "Invalid ZIP file" };
    }

    const entries = zip.getEntries();

    // Check for index.html at root
    const hasIndex = entries.some((e) => {
      const name = e.entryName.replace(/^\//, "");
      return name === "index.html" || (name.split("/").length === 2 && name.endsWith("/index.html"));
    });
    if (!hasIndex) {
      return { status: 400, body: "No index.html found at root of ZIP. Build your project first (npm run build)." };
    }

    // Generate project ID
    const projectId = crypto.randomBytes(9).toString("base64url");
    const prefix = `projects/${projectId}`;

    // Extract and upload all entries
    for (const entry of entries) {
      if (entry.isDirectory) continue;

      // Zip-slip prevention
      if (!isSafePath(entry.entryName)) {
        context.warn(`Skipping unsafe path: ${entry.entryName}`);
        continue;
      }

      const ext = path.extname(entry.entryName).toLowerCase();
      // Skip hidden files and unsupported types for security
      const basename = path.basename(entry.entryName);
      if (basename.startsWith(".") && basename !== ".htaccess") continue;

      const blobPath = `${prefix}/${entry.entryName}`;
      const content = entry.getData();
      const contentType = getMimeType(entry.entryName);

      await uploadBlob(blobPath, content, contentType);
    }

    // Create metadata sidecar
    const meta: ProjectMeta = {
      id: projectId,
      name: projectName,
      description,
      author: user.name,
      authorEmail: user.email,
      uploadDate: new Date().toISOString(),
      url: getProjectUrl(projectId),
    };

    await uploadBlob(
      `${prefix}/_meta.json`,
      Buffer.from(JSON.stringify(meta, null, 2)),
      "application/json"
    );

    return {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(meta),
    };
  } catch (err) {
    context.error("Upload error:", err);
    return { status: 500, body: "Internal server error" };
  }
}

app.http("upload", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "upload",
  handler: uploadHandler,
});
