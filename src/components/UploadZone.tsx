import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import JSZip from "jszip";
import confetti from "canvas-confetti";
import {
  makeStyles,
  tokens,
  Button,
  Input,
  Textarea,
  Spinner,
  Badge,
} from "@fluentui/react-components";
import {
  ArrowUpload24Filled,
  DocumentCopy24Regular,
  Checkmark24Regular,
  Open24Regular,
  Dismiss24Regular,
} from "@fluentui/react-icons";
import { uploadProject, type Project } from "../api/github";
import { uploadProjectDemo } from "../api/demo";
import { useAuth } from "../auth/AuthProvider";
import { DEMO_MODE } from "../config";

const MAX_SIZE = 50 * 1024 * 1024; // 50 MB

const useStyles = makeStyles({
  container: {
    width: "100%",
    maxWidth: "580px",
    margin: "0 auto",
  },
  dropzone: {
    border: "2px dashed rgba(127, 86, 224, 0.3)",
    borderRadius: "16px",
    padding: "48px 32px",
    textAlign: "center",
    cursor: "pointer",
    transition: "all 0.2s ease",
    backgroundColor: "rgba(18, 18, 30, 0.6)",
    backdropFilter: "blur(8px)",
    ":hover": {
      backgroundColor: "rgba(18, 18, 30, 0.8)",
      border: "2px dashed rgba(127, 86, 224, 0.6)",
    },
  },
  dropzoneActive: {
    border: "2px dashed #7f56e0",
    borderRadius: "16px",
    padding: "48px 32px",
    textAlign: "center",
    cursor: "pointer",
    backgroundColor: "rgba(127, 86, 224, 0.08)",
    backdropFilter: "blur(8px)",
    boxShadow: "0 0 40px rgba(127, 86, 224, 0.15)",
    transform: "scale(1.01)",
    transition: "all 0.2s ease",
  },
  dropIcon: {
    fontSize: "48px",
    marginBottom: "16px",
    display: "block",
  },
  dropTitle: {
    fontSize: "18px",
    fontWeight: 600,
    color: tokens.colorNeutralForeground1,
    marginBottom: "8px",
  },
  dropSubtext: {
    fontSize: "13px",
    color: tokens.colorNeutralForeground2,
    lineHeight: "1.5",
  },
  formSection: {
    marginTop: "20px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    padding: "20px",
    borderRadius: "12px",
    backgroundColor: "rgba(18, 18, 30, 0.6)",
    border: "1px solid rgba(255, 255, 255, 0.06)",
  },
  fileChip: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "10px 14px",
    borderRadius: "8px",
    backgroundColor: "rgba(127, 86, 224, 0.1)",
    border: "1px solid rgba(127, 86, 224, 0.2)",
  },
  fileInfo: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "14px",
    fontWeight: 500,
    color: tokens.colorNeutralForeground1,
  },
  fileSize: {
    fontSize: "12px",
    color: tokens.colorNeutralForeground2,
    fontWeight: 400,
  },
  uploadBtn: {
    marginTop: "4px",
    height: "44px",
    fontSize: "15px",
    fontWeight: 600,
  },
  progress: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "16px",
    padding: "48px 32px",
    borderRadius: "16px",
    backgroundColor: "rgba(18, 18, 30, 0.6)",
    border: "1px solid rgba(255, 255, 255, 0.06)",
    textAlign: "center",
  },
  progressLabel: {
    fontSize: "15px",
    fontWeight: 500,
    color: tokens.colorNeutralForeground2,
  },
  success: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "16px",
    padding: "40px 32px",
    borderRadius: "16px",
    backgroundColor: "rgba(18, 18, 30, 0.6)",
    border: "1px solid rgba(127, 86, 224, 0.2)",
    textAlign: "center",
  },
  successEmoji: {
    fontSize: "48px",
    marginBottom: "4px",
  },
  successTitle: {
    fontSize: "22px",
    fontWeight: 700,
    color: tokens.colorNeutralForeground1,
  },
  successSubtext: {
    fontSize: "14px",
    color: tokens.colorNeutralForeground2,
  },
  linkBox: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    width: "100%",
    maxWidth: "480px",
    padding: "10px 14px",
    borderRadius: "8px",
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    border: "1px solid rgba(255, 255, 255, 0.1)",
  },
  linkText: {
    flex: 1,
    fontSize: "13px",
    color: "#a487f5",
    fontFamily: "monospace",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    textAlign: "left",
  },
  successActions: {
    display: "flex",
    gap: "8px",
    marginTop: "4px",
  },
  error: {
    padding: "12px 16px",
    borderRadius: "8px",
    backgroundColor: "rgba(248, 81, 73, 0.1)",
    border: "1px solid rgba(248, 81, 73, 0.2)",
    color: "#f85149",
    fontSize: "13px",
    textAlign: "left",
    lineHeight: "1.5",
  },
  frameworks: {
    marginTop: "24px",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: "6px",
  },
});

type Stage = "idle" | "form" | "uploading" | "success" | "error";

interface UploadZoneProps {
  onUploadComplete?: () => void;
}

export function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const styles = useStyles();
  const { octokit, user } = useAuth();
  const [stage, setStage] = useState<Stage>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Project | null>(null);
  const [copied, setCopied] = useState(false);
  const [progressText, setProgressText] = useState("");

  const validateZip = useCallback(async (file: File): Promise<string | null> => {
    if (!file.name.toLowerCase().endsWith(".zip")) {
      return "Please upload a .zip file.";
    }
    if (file.size > MAX_SIZE) {
      return `File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is 50 MB.`;
    }
    try {
      const zip = await JSZip.loadAsync(file);
      const hasIndex = Object.keys(zip.files).some(
        (name) => name === "index.html" || name.endsWith("/index.html") && name.split("/").length === 2
      );
      if (!hasIndex) {
        return "No index.html found in the root of your ZIP. Make sure you build your project first (npm run build) and that index.html is at the root level.";
      }
    } catch {
      return "Could not read the ZIP file. It may be corrupted.";
    }
    return null;
  }, []);

  const onDrop = useCallback(
    async (accepted: File[]) => {
      if (accepted.length === 0) return;
      const f = accepted[0];
      setError("");
      setFile(f);

      const validationError = await validateZip(f);
      if (validationError) {
        setError(validationError);
        setFile(null);
        return;
      }

      // Auto-fill name from filename
      const autoName = f.name.replace(/\.zip$/i, "").replace(/[-_]/g, " ");
      setName(autoName);
      setDescription("");
      setStage("form");
    },
    [validateZip]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/zip": [".zip"] },
    maxFiles: 1,
    noClick: stage !== "idle",
    noDrag: stage !== "idle",
  });

  const handleUpload = async () => {
    if (!file || !name.trim()) return;
    setStage("uploading");
    setProgressText("Uploading your project...");

    try {
      if (!user) return;
      setProgressText("Creating blobs...");

      const project = DEMO_MODE
        ? await uploadProjectDemo(file, name.trim(), description.trim(), user.login, user.avatarUrl)
        : await uploadProject(
            octokit!, file, name.trim(), description.trim(),
            user.login, user.avatarUrl
          );
      setResult(project);
      setStage("success");

      // Confetti!
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ["#7f56e0", "#3b82f6", "#ec4899", "#a487f5", "#10b981"],
      });
      setTimeout(() => {
        confetti({
          particleCount: 60,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ["#7f56e0", "#3b82f6", "#a487f5"],
        });
        confetti({
          particleCount: 60,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ["#ec4899", "#7f56e0", "#10b981"],
        });
      }, 300);

      onUploadComplete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
      setStage("form");
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reset = () => {
    setStage("idle");
    setFile(null);
    setName("");
    setDescription("");
    setError("");
    setResult(null);
    setCopied(false);
  };

  const frameworks = [
    "HTML/CSS/JS",
    "React (CRA)",
    "React (Vite)",
    "Angular",
    "Vue.js",
    "Next.js export",
    "Storybook",
    "Web Components",
  ];

  return (
    <div className={styles.container}>
      {/* IDLE: Drag & Drop */}
      {stage === "idle" && (
        <>
          <div
            {...getRootProps()}
            className={isDragActive ? styles.dropzoneActive : styles.dropzone}
          >
            <input {...getInputProps()} />
            <span className={styles.dropIcon}>
              {isDragActive ? "✨" : "📦"}
            </span>
            <div className={styles.dropTitle}>
              {isDragActive ? "Drop it like it's hot!" : "Drop your ZIP here"}
            </div>
            <div className={styles.dropSubtext}>
              or click to browse • Pre-built static site with index.html at root
              <br />
              .zip up to 50 MB
            </div>
          </div>
          {error && <div className={styles.error}>{error}</div>}
          <div className={styles.frameworks}>
            {frameworks.map((fw) => (
              <Badge key={fw} appearance="outline" color="informative" size="medium">
                {fw}
              </Badge>
            ))}
          </div>
        </>
      )}

      {/* FORM: Name + Description */}
      {stage === "form" && file && (
        <div className={styles.formSection}>
          <div className={styles.fileChip}>
            <div className={styles.fileInfo}>
              📦 {file.name}
              <span className={styles.fileSize}>
                ({(file.size / 1024 / 1024).toFixed(1)} MB)
              </span>
            </div>
            <Button
              appearance="subtle"
              size="small"
              icon={<Dismiss24Regular />}
              onClick={reset}
            />
          </div>
          <Input
            placeholder="Project name"
            value={name}
            onChange={(_, d) => setName(d.value)}
            size="large"
            appearance="filled-darker"
          />
          <Textarea
            placeholder="Short description (optional)"
            value={description}
            onChange={(_, d) => setDescription(d.value)}
            size="large"
            appearance="filled-darker"
            resize="vertical"
            rows={2}
          />
          {error && <div className={styles.error}>{error}</div>}
          <Button
            className={styles.uploadBtn}
            appearance="primary"
            icon={<ArrowUpload24Filled />}
            onClick={handleUpload}
            disabled={!name.trim()}
          >
            Upload Project
          </Button>
        </div>
      )}

      {/* UPLOADING: Progress */}
      {stage === "uploading" && (
        <div className={styles.progress}>
          <Spinner size="large" />
          <div className={styles.progressLabel}>{progressText}</div>
        </div>
      )}

      {/* SUCCESS: Link to share */}
      {stage === "success" && result && (
        <div className={styles.success}>
          <div className={styles.successEmoji}>🚀</div>
          <div className={styles.successTitle}>You're live!</div>
          <div className={styles.successSubtext}>
            Your project is now shareable with anyone at Microsoft.
          </div>
          <div className={styles.linkBox}>
            <span className={styles.linkText}>{result.url}</span>
            <Button
              appearance="subtle"
              size="small"
              icon={copied ? <Checkmark24Regular /> : <DocumentCopy24Regular />}
              onClick={handleCopy}
            />
          </div>
          <div className={styles.successActions}>
            <Button
              appearance="primary"
              icon={<Open24Regular />}
              as="a"
              href={result.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Project
            </Button>
            <Button appearance="outline" onClick={reset}>
              Upload Another
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
