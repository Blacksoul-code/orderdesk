// Profile: naam, phone, photo, password
const $pf = (id) => document.getElementById(id);
let profileUser = null;

function initials(name, email) {
  const s = (name || email || "U").trim();
  const p = s.split(/\s+/);
  return ((p[0][0] || "U") + (p[1] ? p[1][0] : "")).toUpperCase();
}

// Avatar dikhao (photo ho to image, warna initials)
function paintAvatar(el, url, text) {
  el.style.backgroundImage = url ? `url("${url}")` : "";
  el.textContent = url ? "" : text;
}

async function loadProfile() {
  const { data } = await sb.auth.getUser();
  profileUser = data.user;
  if (!profileUser) return;
  const m = profileUser.user_metadata || {};
  const ini = initials(m.full_name, profileUser.email);
  let url = null;
  if (m.avatar_path) url = await storageApi.urlOf(m.avatar_path);

  $pf("prName").value = m.full_name || "";
  $pf("prPhone").value = m.phone || "";
  $pf("prRole").value = m.role || "";
  $pf("prEmail").value = profileUser.email;
  $pf("profEmailLine").textContent = profileUser.email;
  $pf("chipName").textContent = m.full_name || "Profile";
  $pf("chipEmail").textContent = profileUser.email;
  paintAvatar($pf("chipAvatar"), url, ini);
  paintAvatar($pf("profAvatar"), url, ini);
    if (typeof loadHero === "function") loadHero();
}

// Profile save
$pf("profileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const phone = $pf("prPhone").value.trim();
  if (phone && !/^\d{10}$/.test(phone)) return toast("Phone number must be 10 digits.", true);
  const btn = $pf("profileSaveBtn");
  btn.disabled = true;
  const { error } = await sb.auth.updateUser({
    data: { full_name: $pf("prName").value.trim(), phone, role: $pf("prRole").value.trim() },
  });
  btn.disabled = false;
  if (error) return toast("Save error: " + error.message, true);
  toast("Profile saved successfully.");
  loadProfile();
});

// Password
$pf("passForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const a = $pf("prPass1").value, b = $pf("prPass2").value;
  if (a.length < 8) return toast("Password must be at least 8 characters.", true);
  if (a !== b) return toast("Passwords do not match.", true);
  const btn = $pf("passSaveBtn");
  btn.disabled = true;
  const { error } = await sb.auth.updateUser({ password: a });
  btn.disabled = false;
  if (error) return toast("Password error: " + error.message, true);
  $pf("passForm").reset();
  toast("Password changed successfully");
});

// Photo
$pf("avatarPick").addEventListener("click", () => $pf("avatarInput").click());
$pf("avatarInput").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const blob = await drawingBlob(f, 400);               // drawings.js ka resize helper
    const { path, error } = await storageApi.uploadDrawing(blob);
    if (error) throw error;
    const { error: e2 } = await sb.auth.updateUser({ data: { avatar_path: path } });
    if (e2) throw e2;
    toast("Photo uploaded successfully.");
    loadProfile();
  } catch (err) {
    toast("Photo error: " + err.message, true);
  }
  e.target.value = "";
});
$pf("avatarRemove").addEventListener("click", async () => {
  const { error } = await sb.auth.updateUser({ data: { avatar_path: null } });
  if (error) return toast(error.message, true);
  loadProfile();
});

// Sidebar chip click
$pf("profileChip").addEventListener("click", () => showView("profile"));