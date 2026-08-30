import * as THREE from 'three';

const ANCHORS = Object.freeze({
  woman: Object.freeze({
    headwear: { position: [0, 2.98, 0.2], size: [0.92, 0.62], curve: 0.07 },
    top: { position: [0, 1.92, 0.36], size: [1.36, 1.24], curve: 0.19 },
    bottom: { position: [0, 0.76, 0.31], size: [1.08, 1.42], curve: 0.15 },
    skirt: { position: [0, 1.02, 0.33], size: [1.35, 1.32], curve: 0.18 }
  }),
  man: Object.freeze({
    headwear: { position: [0, 3.02, 0.21], size: [0.98, 0.66], curve: 0.08 },
    top: { position: [0, 1.94, 0.38], size: [1.52, 1.3], curve: 0.21 },
    bottom: { position: [0, 0.77, 0.32], size: [1.18, 1.46], curve: 0.16 },
    skirt: { position: [0, 1.02, 0.34], size: [1.42, 1.34], curve: 0.19 }
  })
});

function material(color, roughness = 0.72) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.8
  });
}

function addMesh(group, geometry, bodyMaterial, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, bodyMaterial.clone());
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function createTorsoGeometry(type) {
  const radii = type === 'woman'
    ? [[0.35, -0.62], [0.43, -0.42], [0.38, -0.14], [0.47, 0.18], [0.56, 0.48], [0.43, 0.64]]
    : [[0.39, -0.64], [0.45, -0.44], [0.47, -0.08], [0.57, 0.25], [0.64, 0.52], [0.46, 0.66]];
  const points = radii.map(([radius, y]) => new THREE.Vector2(radius, y));
  return new THREE.LatheGeometry(points, 40);
}

export function createMannequin(type = 'woman') {
  if (!Object.hasOwn(ANCHORS, type)) {
    throw new RangeError('模特類型必須是 woman 或 man。');
  }

  const group = new THREE.Group();
  group.name = `mannequin-${type}`;
  const body = material(type === 'woman' ? 0xd9d2c4 : 0xd4cec2);
  const joint = material(0xc9c1b4, 0.82);

  addMesh(group, new THREE.SphereGeometry(0.31, 40, 28), body, [0, 2.88, 0], [0.9, 1.08, 0.92]);
  addMesh(group, new THREE.CylinderGeometry(0.105, 0.125, 0.25, 24), joint, [0, 2.56, 0]);
  addMesh(group, createTorsoGeometry(type), body, [0, 1.91, 0]);
  addMesh(group, new THREE.SphereGeometry(0.42, 32, 20), body, [0, 1.23, 0], type === 'woman' ? [1.1, 0.72, 0.78] : [1.05, 0.7, 0.8]);

  const shoulderX = type === 'woman' ? 0.52 : 0.61;
  for (const side of [-1, 1]) {
    addMesh(group, new THREE.CapsuleGeometry(0.1, 0.78, 8, 18), body, [side * shoulderX, 1.88, 0], [1, 1, 1], [0, 0, side * -0.07]);
    addMesh(group, new THREE.SphereGeometry(0.105, 20, 14), joint, [side * shoulderX, 1.36, 0]);
    addMesh(group, new THREE.CapsuleGeometry(0.09, 0.66, 8, 18), body, [side * shoulderX, 1.04, 0.01]);
    addMesh(group, new THREE.SphereGeometry(0.11, 20, 14), joint, [side * shoulderX, 0.6, 0.03], [0.72, 1.1, 0.8]);

    const hipX = type === 'woman' ? 0.24 : 0.26;
    addMesh(group, new THREE.CapsuleGeometry(0.145, 0.9, 8, 20), body, [side * hipX, 0.69, 0]);
    addMesh(group, new THREE.SphereGeometry(0.14, 20, 14), joint, [side * hipX, 0.12, 0]);
    addMesh(group, new THREE.BoxGeometry(0.3, 0.12, 0.54), body, [side * hipX, 0.03, 0.12], [1, 1, 1]);
  }

  body.dispose();
  joint.dispose();

  return {
    group,
    anchors: structuredClone(ANCHORS[type]),
    dispose() {
      group.traverse((object) => {
        if (!object.isMesh) return;
        object.geometry?.dispose();
        if (Array.isArray(object.material)) object.material.forEach((item) => item.dispose());
        else object.material?.dispose();
      });
      group.clear();
    }
  };
}
