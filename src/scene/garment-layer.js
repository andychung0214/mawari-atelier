import * as THREE from 'three';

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
    for (const item of materials.filter(Boolean)) {
      for (const value of Object.values(item)) {
        if (value?.isTexture) value.dispose();
      }
      item.dispose();
    }
  });
}

export function createGarmentLayer(garment, anchorConfig, onTextureReady = () => {}) {
  const geometry = createCurvedPlaneGeometry(...anchorConfig.size, anchorConfig.curve);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.78,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    alphaTest: 0.015
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = `garment-${garment.category}-${garment.id}`;
  mesh.renderOrder = 5;
  applyGarmentTransform(mesh, garment.transform, anchorConfig);

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const ready = new Promise((resolve, reject) => {
    loader.load(garment.imageUrl, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      material.map = texture;
      material.color.setHex(0xffffff);
      material.opacity = mesh.userData.opacity;
      material.needsUpdate = true;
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
      disposeObject3D(mesh);
      mesh.removeFromParent();
    }
  };
}
