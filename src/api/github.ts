import type { Octokit } from "@octokit/rest";
import JSZip from "jszip";
import { GITHUB_OWNER, GITHUB_REPO, GITHUB_BRANCH, getProjectsBaseUrl } from "../config";

export interface Project {
  id: string;
  name: string;
  description: string;
  author: string;
  authorAvatar: string;
  uploadDate: string;
  url: string;
}

interface Manifest {
  projects: Project[];
}

const MANIFEST_PATH = "projects/_index.json";

/**
 * Read the projects manifest from gh-pages branch.
 */
async function getManifest(octokit: Octokit): Promise<Manifest> {
  try {
    const { data } = await octokit.repos.getContent({
      owner: GITHUB_OWNER,
      repo: GITHUB_REPO,
      path: MANIFEST_PATH,
      ref: GITHUB_BRANCH,
    });
    if ("content" in data && data.content) {
      return JSON.parse(atob(data.content.replace(/\n/g, "")));
    }
  } catch {
    // Manifest doesn't exist yet
  }
  return { projects: [] };
}

/**
 * Get the current commit SHA for the gh-pages branch.
 */
async function getBranchSha(octokit: Octokit): Promise<string> {
  const { data } = await octokit.git.getRef({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    ref: `heads/${GITHUB_BRANCH}`,
  });
  return data.object.sha;
}

/**
 * Upload a project ZIP to the gh-pages branch via Git Data API.
 * Creates all blobs, a tree, and a single commit.
 */
export async function uploadProject(
  octokit: Octokit,
  file: File,
  name: string,
  description: string,
  author: string,
  authorAvatar: string
): Promise<Project> {
  const projectId = crypto.randomUUID().slice(0, 12);
  const prefix = `projects/${projectId}`;

  // 1. Extract ZIP
  const zip = await JSZip.loadAsync(file);
  const entries: { path: string; content: Uint8Array }[] = [];

  for (const [relativePath, zipEntry] of Object.entries(zip.files)) {
    if (zipEntry.dir) continue;
    // Skip hidden files except .htaccess
    const basename = relativePath.split("/").pop() || "";
    if (basename.startsWith(".") && basename !== ".htaccess") continue;

    const content = await zipEntry.async("uint8array");
    entries.push({ path: relativePath, content });
  }

  // 2. Get current branch state
  const baseSha = await getBranchSha(octokit);
  const { data: baseCommit } = await octokit.git.getCommit({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    commit_sha: baseSha,
  });

  // 3. Create blobs for all files (batched)
  const treeItems: { path: string; mode: "100644"; type: "blob"; sha: string }[] = [];

  for (const entry of entries) {
    const { data: blob } = await octokit.git.createBlob({
      owner: GITHUB_OWNER,
      repo: GITHUB_REPO,
      content: uint8ArrayToBase64(entry.content),
      encoding: "base64",
    });
    treeItems.push({
      path: `${prefix}/${entry.path}`,
      mode: "100644",
      type: "blob",
      sha: blob.sha,
    });
  }

  // 4. Create project metadata
  const project: Project = {
    id: projectId,
    name,
    description,
    author,
    authorAvatar,
    uploadDate: new Date().toISOString(),
    url: `${getProjectsBaseUrl()}/${projectId}/`,
  };

  // Add _meta.json blob
  const metaBlob = await octokit.git.createBlob({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    content: btoa(JSON.stringify(project, null, 2)),
    encoding: "base64",
  });
  treeItems.push({
    path: `${prefix}/_meta.json`,
    mode: "100644",
    type: "blob",
    sha: metaBlob.data.sha,
  });

  // 5. Update manifest
  const manifest = await getManifest(octokit);
  manifest.projects.unshift(project);
  const manifestBlob = await octokit.git.createBlob({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    content: btoa(JSON.stringify(manifest, null, 2)),
    encoding: "base64",
  });
  treeItems.push({
    path: MANIFEST_PATH,
    mode: "100644",
    type: "blob",
    sha: manifestBlob.data.sha,
  });

  // 6. Create tree
  const { data: tree } = await octokit.git.createTree({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    base_tree: baseCommit.tree.sha,
    tree: treeItems,
  });

  // 7. Create commit
  const { data: commit } = await octokit.git.createCommit({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    message: `📦 Add project: ${name}`,
    tree: tree.sha,
    parents: [baseSha],
  });

  // 8. Update branch ref
  await octokit.git.updateRef({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    ref: `heads/${GITHUB_BRANCH}`,
    sha: commit.sha,
  });

  return project;
}

/**
 * Get projects from the manifest, optionally filtered by author.
 */
export async function getMyProjects(
  octokit: Octokit,
  authorLogin: string
): Promise<Project[]> {
  const manifest = await getManifest(octokit);
  return manifest.projects.filter(
    (p) => p.author.toLowerCase() === authorLogin.toLowerCase()
  );
}

/**
 * Delete a project from gh-pages branch.
 */
export async function deleteProject(
  octokit: Octokit,
  projectId: string,
  authorLogin: string
): Promise<void> {
  // 1. Verify ownership via manifest
  const manifest = await getManifest(octokit);
  const project = manifest.projects.find((p) => p.id === projectId);
  if (!project) throw new Error("Project not found");
  if (project.author.toLowerCase() !== authorLogin.toLowerCase()) {
    throw new Error("You can only delete your own projects");
  }

  // 2. Get current branch state
  const baseSha = await getBranchSha(octokit);
  const { data: baseCommit } = await octokit.git.getCommit({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    commit_sha: baseSha,
  });

  // 3. List all files in the project directory
  let filePaths: string[] = [];
  try {
    const { data } = await octokit.repos.getContent({
      owner: GITHUB_OWNER,
      repo: GITHUB_REPO,
      path: `projects/${projectId}`,
      ref: GITHUB_BRANCH,
    });
    if (Array.isArray(data)) {
      filePaths = data.map((f) => f.path);
    }
  } catch {
    // Directory may not exist
  }

  // 4. Create tree that deletes the files (set sha to null)
  const treeItems: { path: string; mode: "100644"; type: "blob"; sha: string | null }[] =
    filePaths.map((path) => ({
      path,
      mode: "100644" as const,
      type: "blob" as const,
      sha: null,
    }));

  // 5. Update manifest (remove the project)
  manifest.projects = manifest.projects.filter((p) => p.id !== projectId);
  const manifestBlob = await octokit.git.createBlob({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    content: btoa(JSON.stringify(manifest, null, 2)),
    encoding: "base64",
  });
  treeItems.push({
    path: MANIFEST_PATH,
    mode: "100644",
    type: "blob",
    sha: manifestBlob.data.sha,
  });

  // 6. Create tree, commit, update ref
  const { data: tree } = await octokit.git.createTree({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    base_tree: baseCommit.tree.sha,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tree: treeItems as any,
  });

  const { data: commit } = await octokit.git.createCommit({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    message: `🗑️ Remove project: ${project.name}`,
    tree: tree.sha,
    parents: [baseSha],
  });

  await octokit.git.updateRef({
    owner: GITHUB_OWNER,
    repo: GITHUB_REPO,
    ref: `heads/${GITHUB_BRANCH}`,
    sha: commit.sha,
  });
}

/**
 * Convert Uint8Array to base64 string
 */
function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
