import { HttpRequest } from "@azure/functions";
import * as jwt from "jsonwebtoken";
import jwksClient from "jwks-rsa";

const tenantId = process.env.AZURE_TENANT_ID || "72f988bf-86f1-41af-91ab-2d7cd011db47";
const clientId = process.env.AZURE_CLIENT_ID || "";

const jwks = jwksClient({
  jwksUri: `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`,
  cache: true,
  rateLimit: true,
});

function getSigningKey(kid: string): Promise<string> {
  return new Promise((resolve, reject) => {
    jwks.getSigningKey(kid, (err, key) => {
      if (err) return reject(err);
      resolve(key!.getPublicKey());
    });
  });
}

export interface UserInfo {
  name: string;
  email: string;
  oid: string;
}

/**
 * Validate Azure AD JWT token from the Authorization header.
 * Returns user info or null if invalid/missing.
 * 
 * In local dev mode (no CLIENT_ID configured), returns a mock user.
 */
export async function validateToken(request: HttpRequest): Promise<UserInfo | null> {
  // Local dev fallback: if no client ID configured, return mock user
  if (!clientId || clientId === "YOUR_CLIENT_ID") {
    return {
      name: "Local Developer",
      email: "localdev@microsoft.com",
      oid: "local-dev-oid",
    };
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.decode(token, { complete: true });
    if (!decoded || !decoded.header.kid) return null;

    const signingKey = await getSigningKey(decoded.header.kid);

    const verified = jwt.verify(token, signingKey, {
      audience: clientId,
      issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
      algorithms: ["RS256"],
    }) as jwt.JwtPayload;

    return {
      name: (verified.name as string) || "Unknown",
      email: (verified.preferred_username as string) || (verified.email as string) || "",
      oid: (verified.oid as string) || "",
    };
  } catch {
    return null;
  }
}
