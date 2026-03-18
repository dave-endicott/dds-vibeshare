import { useEffect, useState } from "react";
import {
  makeStyles,
  tokens,
  Button,
  Tooltip,
  Dialog,
  DialogTrigger,
  DialogSurface,
  DialogTitle,
  DialogBody,
  DialogActions,
  DialogContent,
  Spinner,
} from "@fluentui/react-components";
import {
  DocumentCopy24Regular,
  Delete24Regular,
  Open24Regular,
  Checkmark24Regular,
} from "@fluentui/react-icons";
import { getMyProjects, deleteProject, type Project } from "../api/github";
import { getMyProjectsDemo, deleteProjectDemo } from "../api/demo";
import { useAuth } from "../auth/AuthProvider";
import { DEMO_MODE } from "../config";

const useStyles = makeStyles({
  container: {
    width: "100%",
    maxWidth: "580px",
    margin: "0 auto",
    marginTop: "40px",
  },
  heading: {
    fontSize: "14px",
    fontWeight: 600,
    color: tokens.colorNeutralForeground2,
    textTransform: "uppercase" as const,
    letterSpacing: "0.5px",
    marginBottom: "12px",
  },
  list: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  item: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 16px",
    borderRadius: "10px",
    backgroundColor: "rgba(18, 18, 30, 0.6)",
    border: "1px solid rgba(255, 255, 255, 0.06)",
    transition: "all 0.15s ease",
    ":hover": {
      backgroundColor: "rgba(18, 18, 30, 0.9)",
      border: "1px solid rgba(127, 86, 224, 0.15)",
    },
  },
  itemInfo: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    minWidth: 0,
    flex: 1,
  },
  itemName: {
    fontSize: "14px",
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  itemDate: {
    fontSize: "12px",
    color: tokens.colorNeutralForeground2,
  },
  itemActions: {
    display: "flex",
    gap: "4px",
    flexShrink: 0,
    marginLeft: "12px",
  },
  empty: {
    textAlign: "center" as const,
    padding: "32px 16px",
    fontSize: "14px",
    color: tokens.colorNeutralForeground2,
    lineHeight: "1.5",
  },
  emptyEmoji: {
    fontSize: "32px",
    display: "block",
    marginBottom: "8px",
  },
});

interface MyProjectsProps {
  refreshKey: number;
}

export function MyProjects({ refreshKey }: MyProjectsProps) {
  const styles = useStyles();
  const { octokit, user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    const fetchProjects = DEMO_MODE
      ? getMyProjectsDemo(user.login)
      : octokit ? getMyProjects(octokit, user.login) : Promise.resolve([]);
    fetchProjects
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, [refreshKey, octokit, user]);

  const handleCopy = async (url: string, id: string) => {
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    setDeletingId(id);
    try {
      if (DEMO_MODE) {
        await deleteProjectDemo(id, user.login);
      } else if (octokit) {
        await deleteProject(octokit, id, user.login);
      }
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch {
      // Could show a toast here
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <Spinner size="small" label="Loading your projects..." />
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.empty}>
          <span className={styles.emptyEmoji}>🧑‍💻</span>
          Nothing here yet — drop your first build above!
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.heading}>Your Projects</div>
      <div className={styles.list}>
        {projects.map((project) => (
          <div key={project.id} className={styles.item}>
            <div className={styles.itemInfo}>
              <div className={styles.itemName}>{project.name}</div>
              <div className={styles.itemDate}>{formatDate(project.uploadDate)}</div>
            </div>
            <div className={styles.itemActions}>
              <Tooltip content="Open project" relationship="label">
                <Button
                  appearance="subtle"
                  size="small"
                  icon={<Open24Regular />}
                  as="a"
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              </Tooltip>
              <Tooltip content={copiedId === project.id ? "Copied!" : "Copy link"} relationship="label">
                <Button
                  appearance="subtle"
                  size="small"
                  icon={copiedId === project.id ? <Checkmark24Regular /> : <DocumentCopy24Regular />}
                  onClick={() => handleCopy(project.url, project.id)}
                />
              </Tooltip>
              <Dialog>
                <DialogTrigger disableButtonEnhancement>
                  <Tooltip content="Delete project" relationship="label">
                    <Button
                      appearance="subtle"
                      size="small"
                      icon={<Delete24Regular />}
                    />
                  </Tooltip>
                </DialogTrigger>
                <DialogSurface>
                  <DialogBody>
                    <DialogTitle>Delete "{project.name}"?</DialogTitle>
                    <DialogContent>
                      This will permanently remove the project and its shareable link.
                      This action cannot be undone.
                    </DialogContent>
                    <DialogActions>
                      <DialogTrigger disableButtonEnhancement>
                        <Button appearance="secondary">Cancel</Button>
                      </DialogTrigger>
                      <Button
                        appearance="primary"
                        onClick={() => handleDelete(project.id)}
                        disabled={deletingId === project.id}
                        style={{ backgroundColor: "#f85149" }}
                      >
                        {deletingId === project.id ? "Deleting..." : "Delete"}
                      </Button>
                    </DialogActions>
                  </DialogBody>
                </DialogSurface>
              </Dialog>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
