const crypto = require("crypto");
const { get, run } = require("./db");

function hashPassword(password) {
  return crypto
    .scryptSync(password, "sistema-monitoramento", 64)
    .toString("hex");
}

function readSessionToken(request) {
  const directCookie = request?.cookies?.get?.("sessionToken")?.value;
  if (directCookie) return directCookie;

  const directHeader = request?.headers?.get?.("x-session-token");
  if (directHeader) return directHeader.trim();

  const candidates = [];
  if (request?.cookies?.get)
    candidates.push(request.cookies.get("sessionToken"));

  if (request instanceof Request) {
    if (typeof request.headers?.get === "function") {
      candidates.push(request.headers.get("cookie"));
      candidates.push(request.headers.get("Cookie"));
      candidates.push(request.headers.get("authorization"));
      candidates.push(request.headers.get("x-session-token"));
      candidates.push(request.headers.get("X-Session-Token"));
    }
    if (typeof request.headers?.entries === "function") {
      for (const [name, value] of request.headers.entries()) {
        if (
          ["cookie", "authorization", "x-session-token"].includes(
            name.toLowerCase(),
          )
        ) {
          candidates.push(value);
        }
      }
    }
  }

  if (typeof request?.headers?.get === "function") {
    candidates.push(request.headers.get("cookie"));
    candidates.push(request.headers.get("Cookie"));
    candidates.push(request.headers.get("authorization"));
    candidates.push(request.headers.get("x-session-token"));
    candidates.push(request.headers.get("X-Session-Token"));
  }

  if (request?.headers?.cookie) candidates.push(request.headers.cookie);
  if (request?.headers?.Cookie) candidates.push(request.headers.Cookie);
  if (request?.headers?.authorization)
    candidates.push(request.headers.authorization);
  if (request?.headers?.["x-session-token"])
    candidates.push(request.headers["x-session-token"]);
  if (request?.headers?.["X-Session-Token"])
    candidates.push(request.headers["X-Session-Token"]);
  if (request?.cookie) candidates.push(request.cookie);
  if (request?.cookies) candidates.push(request.cookies);

  for (const candidate of candidates) {
    if (!candidate) continue;
    const value = typeof candidate === "string" ? candidate : candidate?.value;
    if (!value) continue;

    if (String(value).toLowerCase().startsWith("bearer ")) {
      return String(value).slice(7).trim();
    }

    const raw = String(value);
    if (raw.toLowerCase().startsWith("sessiontoken=")) {
      return decodeURIComponent(raw.slice("sessiontoken=".length));
    }

    const rawParts = raw.split(";").map((item) => item.trim());
    const token = rawParts.find((item) =>
      item.toLowerCase().startsWith("sessiontoken="),
    );
    if (token) return decodeURIComponent(token.slice("sessiontoken=".length));
  }

  return null;
}

async function authenticate(request) {
  const token = readSessionToken(request);
  if (!token) return null;
  return get(
    `SELECT users.id, users.username, users.name, users.role
    FROM sessions JOIN users ON users.id = sessions.user_id
    WHERE sessions.token = ? AND sessions.expires_at > CURRENT_TIMESTAMP`,
    [token],
  );
}

function sessionCookie(token) {
  return {
    name: "sessionToken",
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 8,
    path: "/",
  };
}

async function recordHistory(user, action, detail) {
  await run(
    'INSERT INTO history (date, user, action, detail) VALUES (?, ?, ?, ?)',
    [new Date().toISOString(), user?.username || 'sistema', action, detail],
  );
}

module.exports = { authenticate, hashPassword, recordHistory, readSessionToken, run, sessionCookie };
