import {
  BlobServiceClient,
  StorageSharedKeyCredential,
  ContainerClient,
} from "@azure/storage-blob";

const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING || "UseDevelopmentStorage=true";
const containerName = process.env.AZURE_STORAGE_CONTAINER || "$web";
const projectsBaseUrl = process.env.PROJECTS_BASE_URL || "";

let containerClient: ContainerClient | undefined;

function getContainerClient(): ContainerClient {
  if (!containerClient) {
    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    containerClient = blobServiceClient.getContainerClient(containerName);
  }
  return containerClient;
}

export interface ProjectMeta {
  id: string;
  name: string;
  description: string;
  author: string;
  authorEmail: string;
  uploadDate: string;
  url: string;
}

export function getProjectUrl(projectId: string): string {
  // In production, this comes from the storage static website URL or custom domain
  if (projectsBaseUrl) {
    return `${projectsBaseUrl}/${projectId}/`;
  }
  return `/projects/${projectId}/`;
}

/**
 * Upload a single blob to storage
 */
export async function uploadBlob(path: string, content: Buffer, contentType: string): Promise<void> {
  const client = getContainerClient();
  const blockBlob = client.getBlockBlobClient(path);
  await blockBlob.uploadData(content, {
    blobHTTPHeaders: { blobContentType: contentType },
  });
}

/**
 * Read project metadata from _meta.json sidecar
 */
export async function getProjectMeta(projectId: string): Promise<ProjectMeta | null> {
  try {
    const client = getContainerClient();
    const blob = client.getBlockBlobClient(`projects/${projectId}/_meta.json`);
    const response = await blob.download();
    const body = await streamToString(response.readableStreamBody!);
    return JSON.parse(body) as ProjectMeta;
  } catch {
    return null;
  }
}

/**
 * List all projects for a given user email
 */
export async function listProjectsByAuthor(authorEmail: string): Promise<ProjectMeta[]> {
  const client = getContainerClient();
  const projects: ProjectMeta[] = [];

  // List all _meta.json blobs under projects/
  for await (const blob of client.listBlobsFlat({ prefix: "projects/" })) {
    if (blob.name.endsWith("/_meta.json")) {
      try {
        const blockBlob = client.getBlockBlobClient(blob.name);
        const response = await blockBlob.download();
        const body = await streamToString(response.readableStreamBody!);
        const meta = JSON.parse(body) as ProjectMeta;
        if (meta.authorEmail.toLowerCase() === authorEmail.toLowerCase()) {
          projects.push(meta);
        }
      } catch {
        // Skip corrupted metadata
      }
    }
  }

  // Sort by upload date descending (newest first)
  projects.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
  return projects;
}

/**
 * Delete all blobs for a project
 */
export async function deleteProjectBlobs(projectId: string): Promise<void> {
  const client = getContainerClient();
  const prefix = `projects/${projectId}/`;

  for await (const blob of client.listBlobsFlat({ prefix })) {
    await client.getBlockBlobClient(blob.name).delete();
  }
}

async function streamToString(stream: NodeJS.ReadableStream): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf-8");
}
