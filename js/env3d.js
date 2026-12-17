// Shared studio lighting + realistic materials (Three.js)
function setupStudio(renderer, scene, exposure = 1.1) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;

  // Studio environment: gradient + softboxes (reflection ke liye)
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#eef2ff"); g.addColorStop(0.46, "#9aaad6");
  g.addColorStop(0.5, "#39436a"); g.addColorStop(1, "#080d1a");
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  const box = (px, py, w, h, col) => {
    const r = x.createRadialGradient(px + w / 2, py + h / 2, 2, px + w / 2, py + h / 2, Math.max(w, h) / 1.3);
    r.addColorStop(0, col); r.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = r; x.fillRect(px - 30, py - 30, w + 60, h + 60);
  };
  box(110, 70, 230, 90, "rgba(255,255,255,1)");
  box(650, 50, 270, 100, "rgba(255,255,255,.95)");
  box(430, 300, 170, 60, "rgba(255,170,90,.85)");
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(tex).texture;
  pm.dispose(); tex.dispose();
}

// Brushed steel: length ki taraf streaks
let _brushed;
function brushedMap() {
  if (_brushed) return _brushed;
  const c = document.createElement("canvas"); c.width = 512; c.height = 64;
  const x = c.getContext("2d");
  for (let i = 0; i < 512; i++) {
    const v = 40 + Math.random() * 50;
    x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 0, 1, 64);
  }
  _brushed = new THREE.CanvasTexture(c);
  _brushed.wrapS = _brushed.wrapT = THREE.RepeatWrapping;
  return _brushed;
}
function steelMat() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xd6dce8, metalness: 1, roughness: 1, roughnessMap: brushedMap(),
    envMapIntensity: 1.5, clearcoat: 0.15, clearcoatRoughness: 0.35,
  });
}

// Rubber: matte + micro bump + halki sheen
let _bump;
function rubberBump() {
  if (_bump) return _bump;
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d"), d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 115 + Math.random() * 50; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  _bump = new THREE.CanvasTexture(c);
  _bump.wrapS = _bump.wrapT = THREE.RepeatWrapping; _bump.repeat.set(10, 5);
  return _bump;
}
function rubberMat(color) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: 0.72, metalness: 0, bumpMap: rubberBump(), bumpScale: 0.5,
    sheen: 0.35, sheenRoughness: 0.7, sheenColor: new THREE.Color(0xffffff),
    clearcoat: 0.08, clearcoatRoughness: 0.7, envMapIntensity: 0.8,
  });
}