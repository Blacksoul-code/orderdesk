// 3D Roller viewer (Three.js)
(function () {
  const modal = document.getElementById("rollerViewModal");
  const canvas = document.getElementById("rv3d");
  let renderer, scene, camera, group, raf, drag = false, px = 0, py = 0, auto = true, dist = 12;

  function init() {
    if (renderer) return;
     renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);

    // Studio reflection map (code se banaya gaya gradient environment)
    const ec = document.createElement("canvas"); ec.width = 512; ec.height = 256;
    const ex = ec.getContext("2d");
    const eg = ex.createLinearGradient(0, 0, 0, 256);
    eg.addColorStop(0, "#dfe7ff"); eg.addColorStop(0.45, "#8fa3d6");
    eg.addColorStop(0.5, "#2a3558"); eg.addColorStop(1, "#0b1224");
    ex.fillStyle = eg; ex.fillRect(0, 0, 512, 256);
    // softbox patches (reflection me chamak ke liye)
    ex.fillStyle = "rgba(255,255,255,.95)"; ex.fillRect(60, 40, 120, 50); ex.fillRect(340, 30, 110, 60);
    ex.fillStyle = "rgba(255,170,90,.7)"; ex.fillRect(220, 150, 70, 30);
    const envTex = new THREE.CanvasTexture(ec);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.encoding = THREE.sRGBEncoding;
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromEquirectangular(envTex).texture;
    pm.dispose();

    scene.add(new THREE.HemisphereLight(0xdbe4ff, 0x1a2236, 0.55));
    const k = new THREE.DirectionalLight(0xffffff, 1.5); k.position.set(5, 8, 6); scene.add(k);
    const rim = new THREE.DirectionalLight(0xff9a40, 0.9); rim.position.set(-7, 2, -5); scene.add(rim);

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
  // Rubber ke liye halka noise bump texture
  function rubberBump() {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d");
    const d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = 120 + Math.random() * 40;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3);
    return t;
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
      new THREE.MeshPhysicalMaterial({
        color, roughness: 0.62, metalness: 0.0, bumpMap: rubberBump(), bumpScale: 0.6,
        clearcoat: 0.25, clearcoatRoughness: 0.55, envMapIntensity: 0.9,
      })
    );
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(shell * s / 2, shell * s / 2, face * s + 0.01, seg),
      new THREE.MeshStandardMaterial({ color: 0xc4ccda, roughness: 0.22, metalness: 1.0, envMapIntensity: 1.3 })
    );
    // Rubber ke end par core ka ring dikhane ke liye thoda lamba core
    core.scale.y = 1.0;
    const shaftDia = Math.max(shell * s * 0.45, 0.18);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(shaftDia / 2, shaftDia / 2, spin * s, 32),
      new THREE.MeshStandardMaterial({ color: 0xd9dfeb, roughness: 0.18, metalness: 1.0, envMapIntensity: 1.5 })
    );
        group.add(rubber, shaft);

            // Spindle ke dono end par chhota chamfer cone
    const tipMat = shaft.material;
    [1, -1].forEach((d) => {
      const tip = new THREE.Mesh(
        new THREE.CylinderGeometry(d > 0 ? shaftDia * 0.38 : shaftDia * 0.5, d > 0 ? shaftDia * 0.5 : shaftDia * 0.38, 0.16, 32),
        tipMat
      );
      tip.position.y = d * (spin * s / 2 + 0.08);
      group.add(tip);
    });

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