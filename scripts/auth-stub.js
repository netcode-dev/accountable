// A stand-in for Supabase Auth with one made-up person, for tests and local trials
import { generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

export const PERSON = { name: "Test Person", email: "test@example.com", password: "stand-in-password" };

const USER = {
  id: "11111111-1111-1111-1111-111111111111",
  aud: "authenticated",
  role: "authenticated",
  email: PERSON.email,
  user_metadata: { name: PERSON.name },
  app_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
};
const LIFETIME_SECONDS = 3600;

const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const keyId = randomUUID();
const refreshTokens = new Set();

const encode = (part) => Buffer.from(JSON.stringify(part)).toString("base64url");

function accessToken(issuer, expiresAt) {
  const claims = {
    iss: issuer,
    aud: USER.aud,
    sub: USER.id,
    email: USER.email,
    user_metadata: USER.user_metadata,
    role: USER.role,
    session_id: randomUUID(),
    exp: expiresAt,
  };
  const body = `${encode({ alg: "ES256", typ: "JWT", kid: keyId })}.${encode(claims)}`;
  const signature = sign("sha256", Buffer.from(body), { key: privateKey, dsaEncoding: "ieee-p1363" });
  return `${body}.${signature.toString("base64url")}`;
}

function session(issuer) {
  const expiresAt = Math.floor(Date.now() / 1000) + LIFETIME_SECONDS;
  const refreshToken = randomUUID();
  refreshTokens.add(refreshToken);
  return {
    access_token: accessToken(issuer, expiresAt),
    token_type: "bearer",
    expires_in: LIFETIME_SECONDS,
    expires_at: expiresAt,
    refresh_token: refreshToken,
    user: USER,
  };
}

function refusal(message) {
  return [400, { code: 400, error_code: "invalid_credentials", msg: message }];
}

function token(grant, body, issuer) {
  if (grant === "password") {
    const known = body.email === PERSON.email && body.password === PERSON.password;
    return known ? [200, session(issuer)] : refusal("Invalid login credentials");
  }
  // A renewal token works once
  return refreshTokens.delete(body.refresh_token) ? [200, session(issuer)] : refusal("Invalid Refresh Token");
}

function reply(method, url, body, issuer) {
  const route = `${method} ${url.pathname}`;
  if (route === "GET /auth/v1/.well-known/jwks.json") {
    const key = { ...publicKey.export({ format: "jwk" }), kid: keyId, alg: "ES256", use: "sig" };
    return [200, { keys: [key] }];
  }
  if (route === "POST /auth/v1/token") return token(url.searchParams.get("grant_type"), body, issuer);
  if (route === "POST /auth/v1/logout") return [204];
  if (route === "GET /auth/v1/user") return [200, USER];
  return [404, { msg: "Not found" }];
}

async function readJson(request) {
  let text = "";
  for await (const chunk of request) text += chunk;
  try {
    return JSON.parse(text || "{}");
  } catch {
    return {};
  }
}

export function startStub(port) {
  const origin = `http://127.0.0.1:${port}`;
  const server = createServer(async (request, response) => {
    // The app is served from another port, so the browser asks permission first
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", request.headers["access-control-request-headers"] ?? "*");
    if (request.method === "OPTIONS") return response.writeHead(204).end();

    const url = new URL(request.url, origin);
    const [status, data] = reply(request.method, url, await readJson(request), `${origin}/auth/v1`);
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(data ? JSON.stringify(data) : undefined);
  });
  return server.listen(port, "127.0.0.1");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  startStub(Number(process.env.AUTH_PORT ?? 8101));
}
