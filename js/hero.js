// Dashboard hero ke live numbers
async function loadHero() {
  const h = new Date().getHours();
  const hello = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  document.getElementById("heroHello").textContent = hello;
  const name = (typeof profileUser !== "undefined" && profileUser && profileUser.user_metadata.full_name) || "";
  document.getElementById("heroTitle").textContent = name || "Your workspace";

  const wo = await sb.from("documents").select("id", { count: "exact", head: true });
  const ro = await sb.from("rollers").select("id", { count: "exact", head: true });
  const ma = await sb.from("machines").select("id", { count: "exact", head: true });
  document.getElementById("hWO").textContent = wo.count ?? 0;
  document.getElementById("hRollers").textContent = ro.count ?? 0;
  document.getElementById("hMachines").textContent = ma.count ?? 0;
}