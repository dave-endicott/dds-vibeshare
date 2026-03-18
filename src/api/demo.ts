/**
 * Mock implementation of the GitHub API for local demo/preview mode.
 * Uses localStorage to simulate upload persistence.
 */
import type { Project } from "./github";

const STORAGE_KEY = "dds_vibeshare_demo_projects";

function getProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveProjects(projects: Project[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export async function uploadProjectDemo(
  _file: File,
  name: string,
  description: string,
  author: string,
  authorAvatar: string
): Promise<Project> {
  // Simulate network delay
  await new Promise((r) => setTimeout(r, 1500));

  const project: Project = {
    id: crypto.randomUUID().slice(0, 12),
    name,
    description,
    author,
    authorAvatar,
    uploadDate: new Date().toISOString(),
    url: `#demo-project-${Date.now()}`,
  };

  const projects = getProjects();
  projects.unshift(project);
  saveProjects(projects);

  return project;
}

export async function getMyProjectsDemo(authorLogin: string): Promise<Project[]> {
  await new Promise((r) => setTimeout(r, 300));
  return getProjects().filter(
    (p) => p.author.toLowerCase() === authorLogin.toLowerCase()
  );
}

export async function deleteProjectDemo(
  projectId: string,
  authorLogin: string
): Promise<void> {
  await new Promise((r) => setTimeout(r, 300));
  const projects = getProjects();
  const project = projects.find((p) => p.id === projectId);
  if (!project) throw new Error("Project not found");
  if (project.author.toLowerCase() !== authorLogin.toLowerCase()) {
    throw new Error("You can only delete your own projects");
  }
  saveProjects(projects.filter((p) => p.id !== projectId));
}
