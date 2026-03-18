import { useState } from "react";
import { FluentProvider } from "@fluentui/react-components";
import { vibeTheme } from "./theme";
import { AuthProvider, useAuth } from "./auth/AuthProvider";
import { LoginScreen } from "./components/LoginScreen";
import { Header } from "./components/Header";
import { UploadZone } from "./components/UploadZone";
import { MyProjects } from "./components/MyProjects";

function AppContent() {
  const { user, isLoading } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);

  // Show login screen if not authenticated
  if (!user && !isLoading) {
    return (
      <>
        <div className="app-bg" />
        <div className="app-content">
          <LoginScreen />
        </div>
      </>
    );
  }

  return (
    <>
      <div className="app-bg" />
      <div className="app-content">
        <Header />
        <main
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            padding: "60px 24px 40px",
          }}
        >
          {/* Hero tagline */}
          <div style={{ textAlign: "center", marginBottom: "40px" }}>
            <h1
              style={{
                fontSize: "42px",
                fontWeight: 800,
                letterSpacing: "-1.5px",
                lineHeight: 1.15,
                marginBottom: "12px",
              }}
            >
              Build it.{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #7f56e0, #3b82f6)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                Ship it.
              </span>{" "}
              Share it.
            </h1>
            <p
              style={{
                fontSize: "16px",
                color: "#a0a0b8",
                maxWidth: "460px",
                margin: "0 auto",
                lineHeight: 1.5,
              }}
            >
              Upload your prototypes and spark new ideas together.
              <br />
              Join your team in pushing the boundaries of what's possible.
            </p>
          </div>

          <UploadZone onUploadComplete={() => setRefreshKey((k) => k + 1)} />
          <MyProjects refreshKey={refreshKey} />
        </main>

        {/* Minimal footer */}
        <footer
          style={{
            textAlign: "center",
            padding: "20px",
            fontSize: "12px",
            color: "#555570",
            borderTop: "1px solid rgba(255,255,255,0.04)",
          }}
        >
          Direct Digital Sales &middot; Consumer Marketing Organization &middot; Microsoft
        </footer>
      </div>
    </>
  );
}

export default function App() {
  return (
    <FluentProvider theme={vibeTheme}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </FluentProvider>
  );
}
