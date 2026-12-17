import * as THREE from 'three';
import { tailor } from './wardrobe.js';
import { findBuiltInGarment } from '../data/catalog.js';

export function createCurvedPlaneGeometry(width, height, curve = 0.15) {
  const geometry = new THREE.PlaneGeometry(width, height, 12, 12);
  const positions = geometry.attributes.position;
  const halfWidth = width / 2;
  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const normalized = Math.min(1, Math.abs(x) / halfWidth);
    positions.setZ(index, curve * (1 - normalized ** 1.7));
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

export function applyGarmentTransform(mesh, transform, anchorConfig) {
  const safe = {
    x: Number.isFinite(transform?.x) ? transform.x : 0,
    y: Number.isFinite(transform?.y) ? transform.y : 0,
    scale: Number.isFinite(transform?.scale) ? transform.scale : 1,
    rotation: Number.isFinite(transform?.rotation) ? transform.rotation : 0,
    opacity: Number.isFinite(transform?.opacity) ? transform.opacity : 1
  };
  mesh.position.set(
    anchorConfig.position[0] + safe.x * anchorConfig.size[0],
    anchorConfig.position[1] + safe.y * anchorConfig.size[1],
    anchorConfig.position[2]
  );
  mesh.scale.setScalar(safe.scale);
  mesh.rotation.z = THREE.MathUtils.degToRad(safe.rotation);
  mesh.userData.opacity = safe.opacity;
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  materials.filter(Boolean).forEach((item) => { item.opacity = safe.opacity; });
}

export function disposeObject3D(root) {
  root.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry?.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    const textures = new Set();
    for (const item of materials.filter(Boolean)) {
      for (const value of Object.values(item)) {
        if (value?.isTexture) textures.add(value);
      }
      item.dispose();
    }
    textures.forEach((texture) => texture.dispose());
  });
}

export function createGarmentLayer(garment, anchorConfig, onTextureReady = () => {}, textureLoader = new THREE.TextureLoader()) {
  const pattern = garment.source === 'built-in' && findBuiltInGarment(garment.id);
  if (pattern) {
    const layer = tailor({...pattern, transform:garment.transform},anchorConfig);
    return {...layer, dispose() {
      layer.mesh.removeFromParent();
      disposeObject3D(layer.mesh);
    }};
  }
  const geometry = createCurvedPlaneGeometry(...anchorConfig.size, anchorConfig.curve);
  const frontMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.78,
    transparent: true,
    opacity: 0,
    side: THREE.FrontSide,
    depthWrite: false,
    alphaTest: 0.015
  });
  const backMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x69746f,
    roughness: 0.9,
    transparent: true,
    opacity: 0,
    side: THREE.BackSide,
    depthWrite: false
  });
  geometry.clearGroups();
  geometry.addGroup(0, geometry.index.count, 0);
  geometry.addGroup(0, geometry.index.count, 1);
  const mesh = new THREE.Mesh(geometry, [frontMaterial, backMaterial]);
  mesh.name = `garment-${garment.category}-${garment.id}`;
  mesh.renderOrder = 5;
  applyGarmentTransform(mesh, garment.transform, anchorConfig);
  mesh.visible = false;

  let disposed = false;
  textureLoader.setCrossOrigin?.('anonymous');
  const ready = new Promise((resolve, reject) => {
    textureLoader.load(garment.imageUrl, (texture) => {
      if (disposed) {
        texture.dispose();
        resolve(mesh);
        return;
      }
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      frontMaterial.map = texture;
      backMaterial.map = texture;
      frontMaterial.opacity = mesh.userData.opacity;
      backMaterial.opacity = mesh.userData.opacity;
      frontMaterial.needsUpdate = true;
      backMaterial.needsUpdate = true;
      mesh.visible = true;
      onTextureReady();
      resolve(mesh);
    }, undefined, () => {
      reject(new Error(`無法載入單品圖片：${garment.name}`));
    });
  });

  return {
    mesh,
    ready,
    updateTransform(transform) {
      applyGarmentTransform(mesh, transform, anchorConfig);
      onTextureReady();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeObject3D(mesh);
      mesh.removeFromParent();
    }
  };
}
