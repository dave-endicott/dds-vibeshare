// GitHub repo where projects are stored and served via GitHub Pages
export const GITHUB_OWNER = import.meta.env.VITE_GITHUB_OWNER || "daendico_microsoft";
export const GITHUB_REPO = import.meta.env.VITE_GITHUB_REPO || "dds-vibehub";
export const GITHUB_BRANCH = "gh-pages";

// Enable demo mode for local preview without GitHub credentials
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

// Base URL for served projects (GitHub Pages URL)
export function getProjectsBaseUrl(): string {
  return import.meta.env.VITE_PROJECTS_BASE_URL || `https://${GITHUB_OWNER}.github.io/${GITHUB_REPO}/projects`;
}
