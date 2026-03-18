import { useState } from "react";
import {
  makeStyles,
  tokens,
  Button,
  Input,
  Link,
  Spinner,
} from "@fluentui/react-components";
import { Key24Regular } from "@fluentui/react-icons";
import { useAuth } from "../auth/AuthProvider";

const useStyles = makeStyles({
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    padding: "24px",
  },
  card: {
    width: "100%",
    maxWidth: "420px",
    padding: "40px 32px",
    borderRadius: "16px",
    backgroundColor: "rgba(18, 18, 30, 0.8)",
    border: "1px solid rgba(255, 255, 255, 0.08)",
    backdropFilter: "blur(12px)",
    textAlign: "center",
  },
  logo: {
    width: "56px",
    height: "56px",
    borderRadius: "14px",
    background: "linear-gradient(135deg, #7f56e0, #3b82f6)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "28px",
    fontWeight: 800,
    color: "#fff",
    margin: "0 auto 20px",
    boxShadow: "0 0 30px rgba(127, 86, 224, 0.3)",
  },
  title: {
    fontSize: "24px",
    fontWeight: 700,
    color: tokens.colorNeutralForeground1,
    marginBottom: "4px",
  },
  titleAccent: {
    background: "linear-gradient(135deg, #a487f5, #3b82f6)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  subtitle: {
    fontSize: "14px",
    color: tokens.colorNeutralForeground2,
    marginBottom: "28px",
    lineHeight: "1.5",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    textAlign: "left",
  },
  label: {
    fontSize: "13px",
    fontWeight: 500,
    color: tokens.colorNeutralForeground2,
  },
  help: {
    fontSize: "12px",
    color: tokens.colorNeutralForeground2,
    lineHeight: "1.5",
    marginTop: "4px",
  },
  error: {
    fontSize: "13px",
    color: "#f85149",
    textAlign: "center",
  },
  btn: {
    marginTop: "4px",
    height: "42px",
    fontWeight: 600,
  },
});

export function LoginScreen() {
  const styles = useStyles();
  const { signIn, isLoading } = useAuth();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;

    setError("");
    setChecking(true);
    const ok = await signIn(token.trim());
    setChecking(false);

    if (!ok) {
      setError("Invalid token. Make sure it has repo scope and hasn't expired.");
    }
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        <Spinner size="large" label="Checking session..." />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.logo}>⚡</div>
        <div className={styles.title}>
          DDS <span className={styles.titleAccent}>VibeShare</span>
        </div>
        <div className={styles.subtitle}>
          Sign in with your GitHub token to upload and share prototypes.
        </div>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div>
            <div className={styles.label}>GitHub Personal Access Token</div>
            <Input
              type="password"
              placeholder="ghp_xxxxxxxxxxxx"
              value={token}
              onChange={(_, d) => setToken(d.value)}
              size="large"
              appearance="filled-darker"
              contentBefore={<Key24Regular />}
              style={{ width: "100%" }}
            />
            <div className={styles.help}>
              Need a token?{" "}
              <Link
                href="https://github.com/settings/tokens/new?scopes=repo&description=DDS+VibeShare"
                target="_blank"
                rel="noopener noreferrer"
                inline
              >
                Generate one here
              </Link>{" "}
              with <strong>repo</strong> scope. Token is stored in your browser session only.
            </div>
          </div>
          {error && <div className={styles.error}>{error}</div>}
          <Button
            className={styles.btn}
            appearance="primary"
            type="submit"
            disabled={!token.trim() || checking}
            icon={checking ? <Spinner size="tiny" /> : undefined}
          >
            {checking ? "Verifying..." : "Sign In"}
          </Button>
        </form>
      </div>
    </div>
  );
}
