import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { Octokit } from "@octokit/rest";
import { DEMO_MODE } from "../config";

export interface GitHubUser {
  login: string;
  name: string;
  avatarUrl: string;
  email: string;
}

interface AuthContextValue {
  user: GitHubUser | null;
  octokit: Octokit | null;
  isLoading: boolean;
  signIn: (token: string) => Promise<boolean>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  octokit: null,
  isLoading: true,
  signIn: async () => false,
  signOut: () => {},
});

const TOKEN_KEY = "dds_vibeshare_gh_token";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<GitHubUser | null>(null);
  const [octokit, setOctokit] = useState<Octokit | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const validateAndSetToken = useCallback(async (token: string): Promise<boolean> => {
    try {
      const client = new Octokit({ auth: token });
      const { data } = await client.users.getAuthenticated();
      setUser({
        login: data.login,
        name: data.name || data.login,
        avatarUrl: data.avatar_url,
        email: data.email || "",
      });
      setOctokit(client);
      sessionStorage.setItem(TOKEN_KEY, token);
      return true;
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setOctokit(null);
      return false;
    }
  }, []);

  // Check for stored token on mount (or auto-login in demo mode)
  useEffect(() => {
    if (DEMO_MODE) {
      setUser({
        login: "demo-user",
        name: "Demo User",
        avatarUrl: "https://avatars.githubusercontent.com/u/0?v=4",
        email: "demo@microsoft.com",
      });
      setIsLoading(false);
      return;
    }
    const stored = sessionStorage.getItem(TOKEN_KEY);
    if (stored) {
      validateAndSetToken(stored).finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [validateAndSetToken]);

  const signIn = useCallback(
    async (token: string) => {
      setIsLoading(true);
      const ok = await validateAndSetToken(token);
      setIsLoading(false);
      return ok;
    },
    [validateAndSetToken]
  );

  const signOut = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setOctokit(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, octokit, isLoading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
