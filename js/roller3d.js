// 3D Roller viewer (Three.js)
(function () {
  const modal = document.getElementById("rollerViewModal");
  const canvas = document.getElementById("rv3d");
  let renderer, scene, camera, group, raf, drag = false, px = 0, py = 0, auto = true, dist = 12;

  function init() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
    scene.add(new THREE.AmbientLight(0xffffff, 1.0));
        // Floor (halka gol platform + grid)
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(9, 64),
      new THREE.MeshStandardMaterial({ color: 0x0f1a33, roughness: 0.6, metalness: 0.3, transparent: true, opacity: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.2;
    scene.add(floor);
    const grid = new THREE.GridHelper(18, 18, 0x3b5bdb, 0x22305a);
    grid.position.y = -3.19;
    grid.material.transparent = true; grid.material.opacity = 0.35;
    scene.add(grid);
    // Roller ke neeche soft shadow blob
    const sh = document.createElement("canvas"); sh.width = sh.height = 128;
    const sx = sh.getContext("2d");
    const gr = sx.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, "rgba(0,0,0,.65)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 4),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -3.17;
    scene.add(shadow);
    const k = new THREE.DirectionalLight(0xffffff, 1.6); k.position.set(5, 8, 6); scene.add(k);
    const r = new THREE.PointLight(0xff7a00, 1.2, 80); r.position.set(-8, -3, 6); scene.add(r);

    canvas.addEventListener("pointerdown", (e) => { drag = true; auto = false; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointerup", () => (drag = false));
    canvas.addEventListener("pointermove", (e) => {
      if (!drag || !group) return;
      group.rotation.y += (e.clientX - px) * 0.01;
      group.rotation.x += (e.clientY - py) * 0.01;
      px = e.clientX; py = e.clientY;
    });
    canvas.addEventListener("wheel", (e) => { e.preventDefault(); dist = Math.min(40, Math.max(4, dist + e.deltaY * 0.01)); }, { passive: false });
    // pinch zoom
    let pd = 0;
    canvas.addEventListener("touchmove", (e) => {
      if (e.touches.length !== 2) return;
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pd) dist = Math.min(40, Math.max(4, dist - (d - pd) * 0.03));
      pd = d;
    }, { passive: true });
    canvas.addEventListener("touchend", () => (pd = 0));
  }

  function build(r) {
    if (group) { scene.remove(group); group.traverse((o) => { o.geometry && o.geometry.dispose(); }); }
    group = new THREE.Group();

    // Dimensions (mm). Khali ho to sensible default
    const face = Number(r.face_length) || 700;
    const fin = Number(r.finish_dia) || 60;
    const shell = Number(r.shell_dia) || fin * 0.6;
    const spin = Number(r.spindle_length) || face + 120;

    // Scene me fit karne ke liye scale: sabse lamba hissa = 10 unit
    const s = 10 / Math.max(spin, face);
    const color = ({ black: 0x1b1b1f, white: 0xf3f4f6, red: 0xdc2626, blue: 0x2563eb, green: 0x16a34a,
      yellow: 0xfacc15, grey: 0x9ca3af, orange: 0xf97316 })[(r.color || "").toLowerCase()] || 0x3b5bdb;

    const seg = 64;
    const rubber = new THREE.Mesh(
      new THREE.CylinderGeometry(fin * s / 2, fin * s / 2, face * s, seg),
      new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05 })
    );
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(shell * s / 2, shell * s / 2, face * s + 0.01, seg),
      new THREE.MeshStandardMaterial({ color: 0xb8c0cf, roughness: 0.3, metalness: 0.85 })
    );
    // Rubber ke end par core ka ring dikhane ke liye thoda lamba core
    core.scale.y = 1.0;
    const shaftDia = Math.max(shell * s * 0.45, 0.18);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(shaftDia / 2, shaftDia / 2, spin * s, 32),
      new THREE.MeshStandardMaterial({ color: 0xe5e9f2, roughness: 0.2, metalness: 0.95 })
    );
        group.add(rubber, shaft);

    // Grooves: rubber par patle ring (equal gap)
    const gN = 24;
    const grooveMat = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.9, transparent: true, opacity: 0.28 });
    for (let i = 1; i < gN; i++) {
      const gr = new THREE.Mesh(
        new THREE.CylinderGeometry(fin * s / 2 + 0.004, fin * s / 2 + 0.004, 0.03, seg, 1, true),
        grooveMat
      );
      gr.position.y = -face * s / 2 + (face * s) * (i / gN);
      group.add(gr);
    }

    // Bearing: spindle ke dono end par steel ring
    const bearMat = new THREE.MeshStandardMaterial({ color: 0xc9d1e0, roughness: 0.2, metalness: 0.95 });
    const bR = Math.max(shaftDia * 0.95, 0.3);
    [1, -1].forEach((d) => {
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(bR, bR, 0.28, 40), bearMat);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(shaftDia * 0.62, shaftDia * 0.62, 0.3, 32),
        new THREE.MeshStandardMaterial({ color: 0x1a2236, roughness: 0.5, metalness: 0.6 }));
      const y = d * (spin * s / 2 - 0.45);
      outer.position.y = y; inner.position.y = y;
      group.add(outer, inner);
    });
    // end-cap ring: core dikhe
    const capGeo = new THREE.CylinderGeometry(shell * s / 2, shell * s / 2, 0.04, seg);
    [1, -1].forEach((d) => {
      const cap = new THREE.Mesh(capGeo, core.material);
      cap.position.y = d * (face * s / 2 + 0.02);
      group.add(cap);
    });

        // Dimension labels (sprite)
    function label(text, x, y, z) {
      const c = document.createElement("canvas"); c.width = 256; c.height = 64;
      const t = c.getContext("2d");
      t.fillStyle = "rgba(15,26,51,.85)"; t.roundRect(0, 0, 256, 64, 14); t.fill();
      t.fillStyle = "#fff"; t.font = "bold 26px Arial"; t.textAlign = "center"; t.textBaseline = "middle";
      t.fillText(text, 128, 34);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
      sp.scale.set(2.6, 0.65, 1); sp.position.set(x, y, z);
      group.add(sp);
    }
    label("Face " + face + " mm", 0, 0, fin * s / 2 + 0.9);
    label("Dia " + fin + " mm", fin * s / 2 + 1.6, face * s / 2 + 0.3, 0);

    group.rotation.z = Math.PI / 2;           // aadi (horizontal) rakho
    group.rotation.x = 0.35;
    scene.add(group);
    dist = 13;
    auto = true;
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    if (group && auto) group.rotation.y += 0.008;
    camera.position.set(0, 2, dist);
    camera.lookAt(0, 0, 0);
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
    build(r);
    resize();
    if (!raf) loop();
  };

  function close() {
    modal.classList.add("hidden");
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }
  document.getElementById("rvClose").addEventListener("click", close);
  document.getElementById("rvReset").addEventListener("click", () => {
    if (!group) return;
    group.rotation.set(0.35, 0, Math.PI / 2); dist = 13; auto = true;
  });
  addEventListener("resize", () => renderer && !modal.classList.contains("hidden") && resize());
})();   