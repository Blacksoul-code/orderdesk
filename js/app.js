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
function showScreen(session) {
  $("loginScreen").classList.toggle("hidden", !!session);
  $("appScreen").classList.toggle("hidden", !session);
  if (session && loadedFor !== session.user.id) {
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

// Login
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("loginMsg").textContent = "";
  $("loginBtn").disabled = true;
  const { error } = await authApi.login($("email").value.trim(), $("password").value);
  $("loginBtn").disabled = false;
  if (error) $("loginMsg").textContent = error.message;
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