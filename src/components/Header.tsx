import {
  makeStyles,
  tokens,
  Button,
  Avatar,
  Tooltip,
} from "@fluentui/react-components";
import { SignOut24Regular } from "@fluentui/react-icons";
import { useAuth } from "../auth/AuthProvider";

const useStyles = makeStyles({
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 32px",
    borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
    backdropFilter: "blur(12px)",
    backgroundColor: "rgba(10, 10, 18, 0.6)",
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  logo: {
    width: "36px",
    height: "36px",
    borderRadius: "10px",
    background: "linear-gradient(135deg, #7f56e0, #3b82f6)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "18px",
    fontWeight: 800,
    color: "#fff",
    boxShadow: "0 0 20px rgba(127, 86, 224, 0.3)",
  },
  title: {
    fontSize: "18px",
    fontWeight: 700,
    color: tokens.colorNeutralForeground1,
    letterSpacing: "-0.3px",
  },
  titleAccent: {
    background: "linear-gradient(135deg, #a487f5, #3b82f6)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  userArea: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  greeting: {
    fontSize: "14px",
    color: tokens.colorNeutralForeground2,
    fontWeight: 500,
  },
  greetingName: {
    color: tokens.colorNeutralForeground1,
    fontWeight: 600,
  },
});

export function Header() {
  const styles = useStyles();
  const { user, signOut } = useAuth();

  const firstName = user?.name.split(" ")[0] || user?.login || "";

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <div className={styles.logo}>{'\u26A1'}</div>
        <span className={styles.title}>
          DDS <span className={styles.titleAccent}>VibeShare</span>
        </span>
      </div>
      <div className={styles.userArea}>
        {user && (
          <>
            <span className={styles.greeting}>
              Hey, <span className={styles.greetingName}>{firstName}</span>!
            </span>
            <Avatar
              image={{ src: user.avatarUrl }}
              name={user.name}
              size={32}
              color="brand"
            />
            <Tooltip content="Sign out" relationship="label">
              <Button
                appearance="subtle"
                icon={<SignOut24Regular />}
                size="small"
                onClick={signOut}
              />
            </Tooltip>
          </>
        )}
      </div>
    </header>
  );
}
