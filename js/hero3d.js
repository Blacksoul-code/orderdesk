// Dashboard hero: ghoomta 3D roller + live numbers
(function () {
  const canvas = document.getElementById("hero3d");
  if (!canvas || typeof THREE === "undefined") return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { canvas.style.display = "none"; return; }

  const mobile = matchMedia("(max-width: 900px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !mobile });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 1.2, 11);
  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const k = new THREE.DirectionalLight(0xffffff, 1.7); k.position.set(4, 6, 6); scene.add(k);
  const o = new THREE.PointLight(0xff7a00, 1.3, 40); o.position.set(-6, -2, 5); scene.add(o);

  const g = new THREE.Group();
  const seg = mobile ? 32 : 64;
  g.add(
    new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 5, seg),
      new THREE.MeshStandardMaterial({ color: 0x3b5bdb, roughness: 0.3, metalness: 0.55 })),
    new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 7.5, 24),
      new THREE.MeshStandardMaterial({ color: 0xe5e9f2, roughness: 0.2, metalness: 0.95 }))
  );
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.33, 1.33, 0.4, seg),
    new THREE.MeshStandardMaterial({ color: 0xff7a00, roughness: 0.4, metalness: 0.2 }));
  band.position.y = 1.4; g.add(band);
  g.rotation.z = Math.PI / 2.4;
  scene.add(g);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);

  let raf, mx = 0;
  canvas.parentElement.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width - 0.5;
  });
  function loop() {
    raf = requestAnimationFrame(loop);
    g.rotation.x += 0.01;
    g.rotation.y += (mx * 1.2 - g.rotation.y) * 0.05;
    renderer.render(scene, camera);
  }

  // Sirf dashboard dikhe tab chalao
  const view = document.getElementById("view-dashboard");
  function sync() {
    const show = !view.classList.contains("hidden") && !document.hidden &&
      !document.getElementById("appScreen").classList.contains("hidden");
    if (show && !raf) { resize(); loop(); }
    if (!show && raf) { cancelAnimationFrame(raf); raf = null; }
  }
  new MutationObserver(sync).observe(view, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(sync).observe(document.getElementById("appScreen"), { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", sync);
  sync();
})();

// Hero ke live numbers
async function loadHero() {
  const h = new Date().getHours();
  const hello = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  document.getElementById("heroHello").textContent = hello;
  const name = (typeof profileUser !== "undefined" && profileUser && profileUser.user_metadata.full_name) || "";
  document.getElementById("heroTitle").textContent = name ? name : "Your workspace";

  const wo = await sb.from("documents").select("id", { count: "exact", head: true }).eq("doc_type", "work_order");
  const ro = await sb.from("rollers").select("id", { count: "exact", head: true });
  const ma = await sb.from("machines").select("id", { count: "exact", head: true });
  document.getElementById("hWO").textContent = wo.count ?? 0;
  document.getElementById("hRollers").textContent = ro.count ?? 0;
  document.getElementById("hMachines").textContent = ma.count ?? 0;
}