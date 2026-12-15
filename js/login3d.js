// Login screen ka 3D background: ghoomta roller + floating rings
(function () {
  const canvas = document.getElementById("bg3d");
  if (!canvas || typeof THREE === "undefined") return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const mobile = matchMedia("(max-width: 900px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !mobile });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0.6, 9);

  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(4, 6, 5); scene.add(key);
  const rim = new THREE.PointLight(0xff7a00, 1.4, 30); rim.position.set(-5, -2, 4); scene.add(rim);

  // Roller: shaft + rubber body
  const roller = new THREE.Group();
  const seg = mobile ? 32 : 64;
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.1, 4.2, seg),
    new THREE.MeshStandardMaterial({ color: 0x3b5bdb, roughness: 0.3, metalness: 0.55 })
  );
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 6, 32),
    new THREE.MeshStandardMaterial({ color: 0xcfd6e4, roughness: 0.25, metalness: 0.95 })
  );
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 0.35, seg),
    new THREE.MeshStandardMaterial({ color: 0xff7a00, roughness: 0.4, metalness: 0.2 })
  );
  stripe.position.y = 1.2;
  roller.add(body, shaft, stripe);
  roller.rotation.z = Math.PI / 2.6;
  roller.position.set(3.4, 0, 0);
  scene.add(roller);

  // Floating rings (gear jaise)
  const rings = [];
  for (let i = 0; i < (mobile ? 4 : 7); i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(0.4 + Math.random() * 0.5, 0.09, 16, 48),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0x3b5bdb : 0xff7a00, roughness: 0.35, metalness: 0.6 })
    );
r.position.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 8, -3 - Math.random() * 3);
    r.userData = { s: 0.2 + Math.random() * 0.5, f: Math.random() * 6 };
    scene.add(r); rings.push(r);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    roller.position.x = w < 800 ? 0 : 5.2;
    roller.position.y = w < 800 ? 3.6 : 0.2;
    roller.scale.setScalar(w < 800 ? 0.55 : 0.95);
  }
  addEventListener("resize", resize); resize();

  let mx = 0, my = 0;
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });

  let raf, t = 0;
  function loop() {
    raf = requestAnimationFrame(loop);
    t += 0.01;
    roller.rotation.x += 0.012;
    roller.rotation.y = Math.sin(t) * 0.3;
    rings.forEach((r) => {
      r.rotation.x += 0.004 * r.userData.s * 10;
      r.rotation.y += 0.006 * r.userData.s * 10;
      r.position.y += Math.sin(t * r.userData.s + r.userData.f) * 0.004;
    });
    camera.position.x += (mx * 1.5 - camera.position.x) * 0.04;
    camera.position.y += (0.6 - my * 1.2 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  // Sirf login screen dikhe tab chalao (battery bachane ke liye)
  const screen = document.getElementById("loginScreen");
  function sync() {
    const show = !screen.classList.contains("hidden") && !document.hidden;
    if (show && !raf) { resize(); loop(); }
    if (!show && raf) { cancelAnimationFrame(raf); raf = null; }
  }
  new MutationObserver(sync).observe(screen, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", sync);
  sync();
})();