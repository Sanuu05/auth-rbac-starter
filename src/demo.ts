export const demoHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Auth + RBAC Starter — Live Demo</title>
<style>
  :root { color-scheme: dark; --bg:#070b14; --card:#0e1626; --line:#1e2c47; --text:#e8eef9; --muted:#93a4bf; --accent:#22d3ee; --accent2:#818cf8; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:radial-gradient(900px 500px at 80% -10%,#12304d 0,transparent 60%),radial-gradient(700px 400px at 0% 0%,#1b1f4d 0,transparent 55%),var(--bg); color:var(--text); }
  main { max-width:1060px; margin:0 auto; padding:48px 20px 64px; }
  .badge { display:inline-block; padding:5px 12px; border:1px solid var(--line); border-radius:999px; color:var(--accent); font-size:13px; letter-spacing:.04em; }
  h1 { font-size:clamp(34px,6vw,56px); line-height:1.05; margin:18px 0 12px; }
  h1 span { background:linear-gradient(90deg,var(--accent),var(--accent2)); -webkit-background-clip:text; background-clip:text; color:transparent; }
  .lead { color:var(--muted); font-size:18px; line-height:1.6; max-width:720px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:18px; margin-top:32px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:18px; padding:22px; }
  .card h2 { margin:0 0 6px; font-size:19px; }
  .card p { color:var(--muted); line-height:1.55; font-size:14px; }
  label { display:block; font-size:13px; color:var(--muted); margin:14px 0 6px; }
  input { width:100%; padding:11px 12px; border-radius:10px; border:1px solid var(--line); background:#0a1120; color:var(--text); font-size:15px; }
  button { margin-top:16px; width:100%; padding:12px; border:0; border-radius:11px; font-size:15px; font-weight:650; cursor:pointer; background:linear-gradient(90deg,var(--accent),var(--accent2)); color:#04101c; }
  button.secondary { background:#16233c; color:var(--text); border:1px solid var(--line); }
  button:disabled { opacity:.55; cursor:wait; }
  .row { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  pre { margin:18px 0 0; padding:16px; border-radius:14px; background:#05080f; border:1px solid var(--line); overflow:auto; font-size:13px; line-height:1.55; min-height:120px; white-space:pre-wrap; word-break:break-word; }
  .features { display:flex; flex-wrap:wrap; gap:9px; margin-top:22px; }
  .features span { border:1px solid var(--line); border-radius:999px; padding:6px 12px; font-size:13px; color:var(--muted); }
  code { color:var(--accent); }
  footer { margin-top:36px; color:var(--muted); font-size:14px; line-height:1.7; }
  a { color:var(--accent); }
</style>
</head>
<body>
<main>
  <span class="badge">LIVE DEMO · NODE.JS · EXPRESS · TYPESCRIPT</span>
  <h1>Auth + <span>RBAC</span> Starter</h1>
  <p class="lead">Production-style authentication for SaaS APIs: short-lived JWT access tokens, rotating refresh tokens with reuse detection, and role-based access control with correct status codes — 400, 401, 403, 404, 409.</p>
  <div class="features">
    <span>bcrypt hashing</span><span>Refresh-token rotation</span><span>admin / manager / user roles</span>
    <span>Rate limiting</span><span>Zod validation</span><span>PostgreSQL-ready</span>
  </div>

  <div class="grid">
    <section class="card">
      <h2>1. Register</h2>
      <p>Creates an account. The role is always forced to <code>user</code> — a client can never make itself admin.</p>
      <label for="name">Name</label>
      <input id="name" value="Demo User" autocomplete="name">
      <label for="email">Email</label>
      <input id="email" type="email" autocomplete="email">
      <label for="password">Password (min 8 characters)</label>
      <input id="password" type="password" value="password123" autocomplete="new-password">
      <button id="registerBtn" type="button">Register → 201</button>
    </section>

    <section class="card">
      <h2>2. Login &amp; session</h2>
      <p>Login with the same email and password, then call protected endpoints with your access token.</p>
      <button id="loginBtn" type="button">Login</button>
      <div class="row">
        <button id="meBtn" class="secondary" type="button">GET /me</button>
        <button id="refreshBtn" class="secondary" type="button">Refresh token</button>
      </div>
      <button id="logoutBtn" class="secondary" type="button">Logout</button>
    </section>

    <section class="card">
      <h2>3. Role guard (RBAC)</h2>
      <p>Listing users needs the <code>admin</code> or <code>manager</code> role. As a regular user you should get <strong>403 Forbidden</strong> — that is the guard working, not a bug. Without login it is 401.</p>
      <button id="usersBtn" type="button">GET /api/users (admin/manager)</button>
      <button id="healthBtn" class="secondary" type="button">GET /health</button>
    </section>
  </div>

  <pre id="output">Responses will appear here. Start with Register.</pre>

  <footer>
    Demo data is in-memory and resets when the free-tier service restarts; first load after idle can take ~50 seconds.<br>
    Source: <a href="https://github.com/Sanuu05/auth-rbac-starter">github.com/Sanuu05/auth-rbac-starter</a> ·
    Built by <a href="https://shantanusaha.in">Shantanu Saha</a>, Full-Stack &amp; React Native Developer.
  </footer>
</main>
<script src="/demo.js"></script>
</body>
</html>`;

export const demoJs = `
(function () {
  var out = document.getElementById("output");
  var emailInput = document.getElementById("email");
  emailInput.value = "demo" + Date.now() + "@example.com";
  var accessToken = null;
  var refreshToken = null;

  function show(title, status, data) {
    var copy = JSON.parse(JSON.stringify(data || {}));
    ["accessToken", "refreshToken"].forEach(function (k) {
      if (copy[k]) copy[k] = copy[k].slice(0, 24) + "… (truncated)";
    });
    out.textContent = title + "  →  HTTP " + status + "\\n\\n" + JSON.stringify(copy, null, 2);
  }

  function busy(btn, fn) {
    btn.disabled = true;
    out.textContent = "Calling API… (free tier may take a few seconds to wake)";
    fn().catch(function (e) {
      out.textContent = "Request failed: " + e.message;
    }).then(function () { btn.disabled = false; });
  }

  function call(path, opts) {
    opts = opts || {};
    var headers = { "content-type": "application/json" };
    if (opts.auth && accessToken) headers.authorization = "Bearer " + accessToken;
    return fetch(path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (data.accessToken) accessToken = data.accessToken;
        if (data.refreshToken) refreshToken = data.refreshToken;
        show(opts.title || path, res.status, data);
        return data;
      });
    });
  }

  function creds() {
    return {
      name: document.getElementById("name").value,
      email: emailInput.value,
      password: document.getElementById("password").value
    };
  }

  document.getElementById("registerBtn").onclick = function () {
    var btn = this;
    busy(btn, function () {
      return call("/api/auth/register", { method: "POST", body: creds(), title: "POST /api/auth/register" });
    });
  };
  document.getElementById("loginBtn").onclick = function () {
    var btn = this;
    busy(btn, function () {
      var c = creds();
      return call("/api/auth/login", { method: "POST", body: { email: c.email, password: c.password }, title: "POST /api/auth/login" });
    });
  };
  document.getElementById("meBtn").onclick = function () {
    var btn = this;
    busy(btn, function () { return call("/api/auth/me", { auth: true, title: "GET /api/auth/me" }); });
  };
  document.getElementById("usersBtn").onclick = function () {
    var btn = this;
    busy(btn, function () { return call("/api/users", { auth: true, title: "GET /api/users" }); });
  };
  document.getElementById("refreshBtn").onclick = function () {
    var btn = this;
    busy(btn, function () {
      if (!refreshToken) { out.textContent = "No refresh token yet — register or login first."; return Promise.resolve(); }
      return call("/api/auth/refresh", { method: "POST", body: { refreshToken: refreshToken }, title: "POST /api/auth/refresh (rotation)" });
    });
  };
  document.getElementById("logoutBtn").onclick = function () {
    var btn = this;
    busy(btn, function () {
      if (!refreshToken) { out.textContent = "No session yet — register or login first."; return Promise.resolve(); }
      return call("/api/auth/logout", { method: "POST", auth: true, body: { refreshToken: refreshToken }, title: "POST /api/auth/logout" })
        .then(function () { accessToken = null; refreshToken = null; });
    });
  };
  document.getElementById("healthBtn").onclick = function () {
    var btn = this;
    busy(btn, function () { return call("/health", { title: "GET /health" }); });
  };
})();
`;
