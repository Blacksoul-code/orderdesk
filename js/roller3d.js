// Realistic 3D Roller viewer
(function () {
  const modal = document.getElementById("rollerViewModal");
  const canvas = document.getElementById("rv3d");
  let renderer, scene, camera, rig, holder, plane, raf;
  let drag = false, px = 0, py = 0, vx = 0, vy = 0, auto = true, dist = 13;
  const HOME = { x: 0.22, y: -0.55 };

  function init() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    setupStudio(renderer, scene, 1.15);

    scene.add(new THREE.HemisphereLight(0xdbe4ff, 0x141b30, 0.45));
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(6, 10, 7); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
    key.shadow.radius = 6; key.shadow.bias = -0.0004;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xff9a40, 1.0); rim.position.set(-8, 3, -6); scene.add(rim);
    const fill = new THREE.DirectionalLight(0x8fb0ff, 0.5); fill.position.set(-6, 2, 6); scene.add(fill);

    // Sirf shadow catch karne wala plane
    plane = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.38 }));
    plane.rotation.x = -Math.PI / 2; plane.receiveShadow = true;
    scene.add(plane);

    rig = new THREE.Group(); scene.add(rig);

    canvas.addEventListener("pointerdown", (e) => { drag = true; auto = false; vx = vy = 0; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointerup", () => (drag = false));
    canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      vy = (e.clientX - px) * 0.008; vx = (e.clientY - py) * 0.006;
      px = e.clientX; py = e.clientY;
    });
    canvas.addEventListener("wheel", (e) => { e.preventDefault(); dist = Math.min(34, Math.max(5, dist + e.deltaY * 0.01)); }, { passive: false });
    let pd = 0;
    canvas.addEventListener("touchmove", (e) => {
      if (e.touches.length !== 2) return;
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pd) dist = Math.min(34, Math.max(5, dist - (d - pd) * 0.03));
      pd = d;
    }, { passive: true });
    canvas.addEventListener("touchend", () => (pd = 0));
  }

  // Rubber: kinare halke round (lathe profile)
  function rubberGeo(R, H, e) {
    const pts = [new THREE.Vector2(0, -H / 2), new THREE.Vector2(R - e, -H / 2)];
    for (let i = 1; i <= 6; i++) {
      const a = (i / 6) * Math.PI / 2;
      pts.push(new THREE.Vector2(R - e + Math.sin(a) * e, -H / 2 + e - Math.cos(a) * e));
    }
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI / 2;
      pts.push(new THREE.Vector2(R - e + Math.cos(a) * e, H / 2 - e + Math.sin(a) * e));
    }
    pts.push(new THREE.Vector2(R - e, H / 2), new THREE.Vector2(0, H / 2));
    return new THREE.LatheGeometry(pts, 128);
  }

  function clear() {
    if (!holder) return;
    rig.remove(holder);
    holder.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }

  function build(r) {
    clear();
    const face = Number(r.face_length) || 700;
    const fin = Number(r.finish_dia) || 60;
    const shell = Number(r.shell_dia) || fin * 0.6;
    const spin = Number(r.spindle_length) || face + 120;
    const s = 10 / Math.max(spin, face);

    const colors = { black: 0x17181c, white: 0xe9ebef, red: 0xc42626, blue: 0x2450c8, green: 0x1c8a47,
      yellow: 0xe8b911, grey: 0x8a919e, orange: 0xe8681a };
    const color = colors[(r.color || "").toLowerCase()] || 0x3b5bdb;

    const R = fin * s / 2, H = face * s;
    const e = Math.min(R * 0.08, 0.12);
    const shaftR = Math.max(shell * s * 0.45, 0.18) / 2;

    holder = new THREE.Group();
    const rubber = new THREE.Mesh(rubberGeo(R, H, e), rubberMat(color));
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(shaftR, shaftR, spin * s, 48), steelMat());
    const shMat = steelMat();
    const shL = Math.max(0.1, Math.min(0.5, (spin * s - H) / 4 + 0.2));
    [1, -1].forEach((d) => {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(shaftR * 1.35, shaftR * 1.35, shL, 48), shMat);
      sh.position.y = d * (H / 2 + shL / 2);
      holder.add(sh);
    });
    [rubber, shaft].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    holder.add(rubber, shaft);
    holder.rotation.z = Math.PI / 2;
    rig.add(holder);

    plane.position.y = -R - 0.35;
    rig.rotation.set(HOME.x, HOME.y, 0);
    dist = 13; auto = true; vx = vy = 0;
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    if (auto) rig.rotation.y += 0.0045;
    rig.rotation.y += vy; rig.rotation.x = Math.max(-0.7, Math.min(0.9, rig.rotation.x + vx));
    if (!drag) { vx *= 0.92; vy *= 0.92; }
    camera.position.set(0, 2.2, dist);
    camera.lookAt(0, -0.2, 0);
    renderer.render(scene, camera);
  }

  window.openRoller3D = function (r) {
    if (typeof THREE === "undefined") return toast("3D library load nahi hui", true);
    init();
    modal.classList.remove("hidden");
    document.getElementById("rvTitle").textContent = (r.roller_type || "Roller") + " (ID " + r.roller_no + ")";
    document.getElementById("rvInfo").innerHTML =
      [["Category", r.category], ["Color", r.color], ["Hardness", r.hardness],
       ["Shell Dia", r.shell_dia + " mm"], ["Finish Dia", r.finish_dia + " mm"],
       ["Face Length", r.face_length + " mm"], ["Spindle Length", r.spindle_length + " mm"]]
      .map(([k, v]) => `<div><small>${k}</small><b>${v ?? "-"}</b></div>`).join("");
    build(r); resize();
    if (!raf) loop();
  };

  function close() { modal.classList.add("hidden"); if (raf) { cancelAnimationFrame(raf); raf = null; } }
  document.getElementById("rvClose").addEventListener("click", close);
  document.getElementById("rvReset").addEventListener("click", () => {
    if (!rig) return; rig.rotation.set(HOME.x, HOME.y, 0); dist = 13; auto = true; vx = vy = 0;
  });
  addEventListener("resize", () => renderer && !modal.classList.contains("hidden") && resize());
})();