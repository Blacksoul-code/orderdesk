const $ = (id) => document.getElementById(id);

// ---------- Loader ----------
const loaderEl = document.getElementById("loader");
const topLoad = document.getElementById("topbarLoad");
function showLoader(light = true) {
  loaderEl.classList.toggle("page", light);
  loaderEl.classList.remove("hide");
  if (light) { topLoad.classList.remove("done"); topLoad.classList.add("on"); }
}
function hideLoader() {
  topLoad.classList.add("done");
  setTimeout(() => topLoad.classList.remove("on", "done"), 300);
  loaderEl.classList.add("hide");
}

// Chhota message popup
function toast(msg, isError = false) {
  const t = $("toast");
  t.textContent = msg;
  t.className = "toast" + (isError ? " err" : "");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add("hidden"), 3000);
}

// Page badlo
function showView(name) {
  const popupOf = { "machine-add": "view-machines", "brand-add": "view-brands", "category-add": "view-categories" };
  document.querySelectorAll(".view").forEach((v) => {
    v.classList.toggle("hidden", popupOf[name] !== v.id);
  });
  $("view-" + name).classList.remove("hidden");
  document.querySelectorAll(".navbtn").forEach((b) =>
    b.classList.toggle("active", b.dataset.view === name)
  );
  $("machineMenuBtn").classList.toggle("active",
    ["brands", "brand-add", "machine-add", "machines", "machine-detail", "categories", "category-add"].includes(name));
  $("machineDropdown").classList.remove("open");
    $("profileChip").classList.toggle("on", name === "profile");

  // Page badalte waqt halka loader
  const reload = {
    dashboard: loadDashboard,
    docs: loadDocs,
    parties: loadParties,
    items: loadItems,
    brands: loadBrands,
    machines: loadMachines,
    categories: loadCategories,
  }[name];
  if (reload) {
    showLoader(true);
    Promise.resolve(reload()).finally(() => setTimeout(hideLoader, 250));
  }
}

// Upar ke tab buttons
document.querySelectorAll(".navbtn").forEach((b) =>
  b.addEventListener("click", () => showView(b.dataset.view))
);

// Dropdown ke options
document.querySelectorAll(".ddbtn").forEach((b) =>
  b.addEventListener("click", () => showView(b.dataset.view))
);
// Mobile par tap se dropdown khule/band ho
$("machineMenuBtn").addEventListener("click", () => $("machineDropdown").classList.toggle("open"));

// Login ya app screen dikhao
let loadedFor = null;
function showScreen(session, force = false) {
  const askPass = !force && needsPassword(session);
  $("loginScreen").classList.toggle("hidden", !!session);
  $("setPassScreen").classList.toggle("hidden", !askPass);
  $("appScreen").classList.toggle("hidden", !session || askPass);
  if (session && !askPass && loadedFor !== session.user.id) {
    loadedFor = session.user.id;
    loadSettings();
    loadMasters();
    loadDocs();
    loadMachineData();
    loadCategories();
    loadDashboard();
    loadProfile();
  }
  if (!session) loadedFor = null;
}

// ---------- Login / Signup / Google / Password set ----------
let signupMode = false;

function setMode(signup) {
  signupMode = signup;
  $("tabLogin").classList.toggle("on", !signup);
  $("tabSignup").classList.toggle("on", signup);
  $("password2").classList.toggle("hidden", !signup);
  $("password2").required = signup;
  $("loginBtn").textContent = signup ? "Create account" : "Login";
  $("password").autocomplete = signup ? "new-password" : "current-password";
  $("loginMsg").textContent = "";
  $("loginMsg").className = "error";
}
$("tabLogin").addEventListener("click", () => setMode(false));
$("tabSignup").addEventListener("click", () => setMode(true));

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("loginMsg");
  msg.textContent = "";
  msg.className = "error";
  const email = $("email").value.trim();
  const pass = $("password").value;

  if (signupMode) {
    if (pass.length < 8) return (msg.textContent = "Password must be at least 8 characters long.");
    if (pass !== $("password2").value) return (msg.textContent = "Passwords do not match.");
  }
  $("loginBtn").disabled = true;
  const { data, error } = signupMode ? await authApi.signup(email, pass) : await authApi.login(email, pass);
  $("loginBtn").disabled = false;

  if (error) return (msg.textContent = error.message);
  if (signupMode && !data.session) {
    // Email confirm on ho to
    msg.className = "ok";
    msg.textContent = "Account created! A confirmation link has been sent to your email. Click the link to verify your email, then log in.";
  }
});

// Google
$("googleBtn").addEventListener("click", async () => {
  const { error } = await authApi.google();
  if (error) $("loginMsg").textContent = error.message;
});

// Forgot password
$("forgotLink").addEventListener("click", async (e) => {
  e.preventDefault();
  const email = $("email").value.trim();
  if (!email) return ($("loginMsg").textContent = "Enter your email first, then click 'Forgot Password'.");
  const { error } = await authApi.reset(email);
  $("loginMsg").className = error ? "error" : "ok";
  $("loginMsg").textContent = error ? error.message : "Password reset link has been sent to your email.";
});

// Google user: password set screen
function needsPassword(session) {
  if (!session) return false;
  const u = session.user;
  const viaGoogle = (u.app_metadata.providers || []).includes("google");
  const hasEmailId = (u.identities || []).some((i) => i.provider === "email");
  return viaGoogle && !hasEmailId && !u.user_metadata.pass_skipped;
}

$("setPassForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const a = $("spPass1").value, b = $("spPass2").value;
  if (a.length < 8) return ($("spMsg").textContent = "Password must be at least 8 characters long.");
  if (a !== b) return ($("spMsg").textContent = "Passwords do not match.");
  $("spBtn").disabled = true;
  const { error } = await sb.auth.updateUser({ password: a });
  $("spBtn").disabled = false;
  if (error) return ($("spMsg").textContent = error.message);
  toast("Password set successfully.");
  $("setPassScreen").classList.add("hidden");
  const s = await authApi.getSession();
  showScreen(s, true);
});

$("spSkip").addEventListener("click", async () => {
  await sb.auth.updateUser({ data: { pass_skipped: true } });
  $("setPassScreen").classList.add("hidden");
  const s = await authApi.getSession();
  showScreen(s, true);
});


$("logoutBtn").addEventListener("click", () => authApi.logout());
sb.auth.onAuthStateChange((_e, session) => showScreen(session));

// Pehli baar app khulne par poora loader, session check ke baad hatao
showLoader(false);
authApi.getSession().then(showScreen).finally(() => setTimeout(hideLoader, 400));

// ---------- Dark mode ----------
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("theme", t);
  $("themeBtn").textContent = t === "dark" ? "☀️ Light mode" : "🌙 Dark mode";
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", t === "dark" ? "#0b1220" : "#3b5bdb");
}
$("themeBtn").addEventListener("click", () => {
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
});
applyTheme(document.documentElement.getAttribute("data-theme") || "light");

// ---------- Mobile bottom nav ----------
const moreSheet = $("moreSheet");
function closeMore() { moreSheet.classList.add("hidden"); }
function syncBottom(name) {
  document.querySelectorAll("#bottomNav [data-view]").forEach((b) =>
    b.classList.toggle("on", b.dataset.view === name));
}
document.querySelectorAll("#bottomNav [data-view]").forEach((b) =>
  b.addEventListener("click", () => { closeMore(); showView(b.dataset.view); syncBottom(b.dataset.view); }));
$("fabNew").addEventListener("click", () => { closeMore(); $("newDocBtn").click(); });
$("moreBtn").addEventListener("click", () => moreSheet.classList.toggle("hidden"));
moreSheet.querySelector(".moreback").addEventListener("click", closeMore);
moreSheet.querySelectorAll("[data-view]").forEach((b) =>
  b.addEventListener("click", () => { closeMore(); showView(b.dataset.view); syncBottom(""); }));
$("moreTheme").addEventListener("click", () => { closeMore(); $("themeBtn").click(); });
$("moreLogout").addEventListener("click", () => { closeMore(); $("logoutBtn").click(); });