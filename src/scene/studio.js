import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { createMannequin } from './mannequin.js';
import { createGarmentLayer } from './garment-layer.js';

export function createStudio({ canvas, onCameraChange = () => {}, onError = () => {} }) {
  if (!canvas) throw new TypeError('缺少 3D 攝影棚 canvas。');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1.5 : 2));

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xe6e3da, 8, 14);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 1.55, 5.6);

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 8.5;
  controls.minPolarAngle = Math.PI * 0.28;
  controls.maxPolarAngle = Math.PI * 0.72;
  controls.target.set(0, 1.45, 0);

  scene.add(new THREE.HemisphereLight(0xfffdf6, 0x7a817c, 2.1));
  const key = new THREE.DirectionalLight(0xfff1d8, 4.2);
  key.position.set(3.4, 5.2, 4.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9eb8b1, 3.1);
  rim.position.set(-4, 3.4, -3);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 72),
    new THREE.MeshStandardMaterial({ color: 0xdedbd1, roughness: 0.96 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.04;
  floor.receiveShadow = true;
  scene.add(floor);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.008, 8, 128),
    new THREE.MeshBasicMaterial({ color: 0x8d948f, transparent: true, opacity: 0.55 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.005;
  scene.add(ring);

  let mannequinType = null;
  let mannequin = null;
  const layers = new Map();
  let frame = 0;
  let disposed = false;

  function render() {
    frame = 0;
    if (!disposed) renderer.render(scene, camera);
  }

  function requestRender() {
    if (!frame && !disposed) frame = requestAnimationFrame(render);
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) || canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    requestRender();
  }

  function clearLayers() {
    for (const layer of layers.values()) layer?.dispose();
    layers.clear();
  }

  function setMannequin(type) {
    if (type === mannequinType) return;
    clearLayers();
    if (mannequin) {
      scene.remove(mannequin.group);
      mannequin.dispose();
    }
    mannequin = createMannequin(type);
    mannequinType = type;
    scene.add(mannequin.group);
    requestRender();
  }

  function syncGarments(slots) {
    if (!mannequin) return;
    for (const category of ['headwear', 'top', 'bottom', 'skirt']) {
      const garment = slots?.[category] ?? null;
      const existing = layers.get(category);
      if (!garment) {
        if (existing) existing.dispose();
        layers.delete(category);
        continue;
      }
      if (existing?.garmentId === garment.id) {
        existing.updateTransform(garment.transform);
        continue;
      }
      existing?.dispose();
      const layer = createGarmentLayer(garment, mannequin.anchors[category], requestRender);
      layer.garmentId = garment.id;
      layers.set(category, layer);
      scene.add(layer.mesh);
      layer.ready.catch((error) => {
        if (layers.get(category) === layer) {
          layer.dispose();
          layers.delete(category);
        }
        onError(error.message);
      });
    }
    requestRender();
  }

  function resetCamera(distance = 5.6) {
    camera.position.set(0, 1.55, Math.min(8.5, Math.max(3.2, distance)));
    controls.target.set(0, 1.45, 0);
    controls.update();
    onCameraChange(camera.position.distanceTo(controls.target));
    requestRender();
  }

  controls.addEventListener('change', () => {
    onCameraChange(camera.position.distanceTo(controls.target));
    requestRender();
  });
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  return {
    setMannequin,
    syncGarments,
    resetCamera,
    requestRender,
    resize,
    dispose() {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      controls.dispose();
      clearLayers();
      mannequin?.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      ring.geometry.dispose();
      ring.material.dispose();
      renderer.dispose();
    }
  };
}
