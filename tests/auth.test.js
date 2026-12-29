const { test, before, after } = require("node:test");
const assert = require("node:assert");
const { app } = require("../dist/app");

let server, base, access, refresh;

before(async () => {
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const call = async (path, opts = {}) => {
  const res = await fetch(base + path, { headers: { "content-type": "application/json", ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) }, method: opts.method || "GET", body: opts.body ? JSON.stringify(opts.body) : undefined });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};

test("register -> 201 with tokens, role forced to user", async () => {
  const r = await call("/api/auth/register", { method: "POST", body: { name: "Test User", email: "test@example.com", password: "password123", role: "admin" } });
  assert.equal(r.status, 201);
  assert.equal(r.json.user.role, "user");
  assert.ok(r.json.accessToken && r.json.refreshToken);
  access = r.json.accessToken; refresh = r.json.refreshToken;
});
test("duplicate email -> 409", async () => {
  const r = await call("/api/auth/register", { method: "POST", body: { name: "Test User", email: "test@example.com", password: "password123" } });
  assert.equal(r.status, 409);
});
test("validation -> 400", async () => {
  const r = await call("/api/auth/register", { method: "POST", body: { name: "T", email: "bad", password: "short" } });
  assert.equal(r.status, 400);
});
test("wrong password -> 401, same message as unknown email", async () => {
  const a = await call("/api/auth/login", { method: "POST", body: { email: "test@example.com", password: "wrongpassword" } });
  const b = await call("/api/auth/login", { method: "POST", body: { email: "nobody@example.com", password: "wrongpassword" } });
  assert.equal(a.status, 401); assert.equal(b.status, 401);
  assert.equal(a.json.error, b.json.error);
});
test("me without token -> 401, with token -> 200", async () => {
  assert.equal((await call("/api/auth/me")).status, 401);
  const r = await call("/api/auth/me", { token: access });
  assert.equal(r.status, 200); assert.equal(r.json.user.email, "test@example.com");
});
test("user role listing users -> 403", async () => {
  assert.equal((await call("/api/users", { token: access })).status, 403);
});
test("refresh rotation: old token reuse revokes all", async () => {
  const r = await call("/api/auth/refresh", { method: "POST", body: { refreshToken: refresh } });
  assert.equal(r.status, 200);
  const reuse = await call("/api/auth/refresh", { method: "POST", body: { refreshToken: refresh } });
  assert.equal(reuse.status, 401);
  const newest = await call("/api/auth/refresh", { method: "POST", body: { refreshToken: r.json.refreshToken } });
  assert.equal(newest.status, 401);
});
test("unknown route -> 404", async () => {
  assert.equal((await call("/nope")).status, 404);
});
test("root serves demo page, health ok", async () => {
  const root = await fetch(base + "/");
  assert.equal(root.status, 200);
  assert.match(root.headers.get("content-type"), /text\/html/);
  assert.match(await root.text(), /Auth \+ RBAC Starter/);
  const js = await fetch(base + "/demo.js");
  assert.equal(js.status, 200);
  assert.equal((await call("/health")).status, 200);
});
