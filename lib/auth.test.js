const test = require("node:test");
const assert = require("node:assert/strict");
const { get, run } = require("./db");
const { authenticate } = require("./auth");
const databaseAvailable = Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);

test("authenticate reads session token from cookie header", { skip: !databaseAvailable }, async () => {
  const user = await get("SELECT id FROM users WHERE username = ?", ["admin"]);
  assert.ok(user, "admin user should exist");

  const token = `header-token-test-${Date.now()}`;
  await run(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, CURRENT_TIMESTAMP + INTERVAL '1 hour')`,
    [token, user.id],
  );

  const request = {
    headers: {
      get(name) {
        return name === "cookie" ? `sessionToken=${token}` : null;
      },
    },
  };

  const session = await authenticate(request);
  assert.ok(session, "session should be found from cookie header");
  assert.equal(session.username, "admin");
});

test("authenticate reads session token from authorization header", { skip: !databaseAvailable }, async () => {
  const user = await get("SELECT id FROM users WHERE username = ?", ["admin"]);
  assert.ok(user, "admin user should exist");

  const token = `auth-header-test-${Date.now()}`;
  await run(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, CURRENT_TIMESTAMP + INTERVAL '1 hour')`,
    [token, user.id],
  );

  const request = {
    headers: {
      get(name) {
        return name === "authorization" ? `Bearer ${token}` : null;
      },
    },
  };

  const session = await authenticate(request);
  assert.ok(session, "session should be found from authorization header");
  assert.equal(session.username, "admin");
});

test("authenticate reads session token from a Fetch request header", { skip: !databaseAvailable }, async () => {
  const user = await get("SELECT id FROM users WHERE username = ?", ["admin"]);
  assert.ok(user, "admin user should exist");

  const token = `fetch-request-token-test-${Date.now()}`;
  await run(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, CURRENT_TIMESTAMP + INTERVAL '1 hour')`,
    [token, user.id],
  );

  const request = new Request("http://localhost/api/processes", {
    headers: { "x-session-token": token },
  });

  const session = await authenticate(request);
  assert.ok(session, "session should be found from a Fetch request header");
  assert.equal(session.username, "admin");
});
