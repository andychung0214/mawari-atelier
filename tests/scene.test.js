import test from 'node:test';
import assert from 'node:assert/strict';
import { BackSide, FrontSide, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Vector3 } from 'three';

import { createMannequin } from '../src/scene/mannequin.js';
import {
  applyGarmentTransform,
  createGarmentLayer,
  createCurvedPlaneGeometry,
  disposeObject3D
} from '../src/scene/garment-layer.js';

test('男女模特都提供四個有效服飾錨點', () => {
  for (const type of ['woman', 'man']) {
    const mannequin = createMannequin(type);

    assert.deepEqual(Object.keys(mannequin.anchors), ['headwear', 'top', 'bottom', 'skirt']);
    assert.ok(mannequin.group.children.length >= 8);
    for (const anchor of Object.values(mannequin.anchors)) {
      assert.equal(anchor.position.length, 3);
      assert.ok(anchor.size[0] > 0);
      assert.ok(anchor.size[1] > 0);
    }
    mannequin.dispose();
  }
});

test('未知模特類型會被拒絕', () => {
  assert.throws(() => createMannequin('robot'), /woman|man/);
});

test('服飾錨點的整個平面位於對應身體表面之前', () => {
  for (const type of ['woman', 'man']) {
    const mannequin = createMannequin(type);
    mannequin.group.updateMatrixWorld(true);
    for (const anchor of Object.values(mannequin.anchors)) {
      const halfHeight = anchor.size[1] / 2;
      const lower = anchor.position[1] - halfHeight;
      const upper = anchor.position[1] + halfHeight;
      let surfaceDepth = -Infinity;
      for (const mesh of mannequin.group.children) {
        const positions = mesh.geometry.attributes.position;
        for (let index = 0; index < positions.count; index += 1) {
          const vertex = new Vector3().fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld);
          if (vertex.y >= lower && vertex.y <= upper) surfaceDepth = Math.max(surfaceDepth, vertex.z);
        }
      }

      assert.ok(anchor.position[2] >= surfaceDepth + 0.025,
        `${type} anchor z=${anchor.position[2]} 必須在 body z=${surfaceDepth} 之前`);
    }
    mannequin.dispose();
  }
});

test('服飾平面中央比兩側更靠前形成淺弧面', () => {
  const geometry = createCurvedPlaneGeometry(2, 1, 0.2);
  const positions = geometry.attributes.position;
  const center = positions.getZ(84);
  const edge = positions.getZ(78);

  assert.ok(center > edge);
  assert.equal(positions.count, 169);
  geometry.dispose();
});

test('服飾轉換相對於錨點套用位置比例與角度', () => {
  const mesh = new Object3D();
  const anchor = { position: [0, 1.5, 0.3], size: [1.4, 1.2], curve: 0.2 };

  applyGarmentTransform(mesh, {
    x: 0.5, y: -0.25, scale: 1.25, rotation: 15, opacity: 0.7
  }, anchor);

  assert.equal(mesh.position.x, 0.7);
  assert.equal(mesh.position.y, 1.2);
  assert.equal(mesh.position.z, 0.3);
  assert.equal(mesh.scale.x, 1.25);
  assert.ok(Math.abs(mesh.rotation.z - Math.PI / 12) < 0.000001);
  assert.equal(mesh.userData.opacity, 0.7);
});

test('資源釋放會處理 geometry 與 material', () => {
  const root = new Object3D();
  const geometry = new PlaneGeometry(1, 1);
  const material = new MeshBasicMaterial();
  let geometryDisposed = false;
  let materialDisposed = false;
  geometry.dispose = () => { geometryDisposed = true; };
  material.dispose = () => { materialDisposed = true; };
  root.add(new Mesh(geometry, material));

  disposeObject3D(root);

  assert.equal(geometryDisposed, true);
  assert.equal(materialDisposed, true);
});

test('載入中釋放圖層會處理稍後完成的 texture', async () => {
  let complete;
  let textureDisposed = false;
  let renderCalls = 0;
  const loader = {
    setCrossOrigin() {},
    load(_url, onLoad) { complete = onLoad; }
  };
  const layer = createGarmentLayer(
    { id: 'late', name: '延遲單品', category: 'top', imageUrl: './late.png', transform: {} },
    { position: [0, 1, 0.5], size: [1, 1], curve: 0.1 },
    () => { renderCalls += 1; },
    loader
  );

  layer.dispose();
  complete({
    dispose() { textureDisposed = true; }
  });
  await layer.ready;

  assert.equal(textureDisposed, true);
  assert.equal(renderCalls, 0);
});

test('服飾載入前保持隱藏，正面顯示圖片且背面使用低彩度背板', async () => {
  let complete;
  const layer = createGarmentLayer(
    { id: 'front-back', name: '雙面單品', category: 'top', imageUrl: './item.png', transform: {} },
    { position: [0, 1, 0.5], size: [1, 1], curve: 0.1 },
    () => {},
    { setCrossOrigin() {}, load(_url, onLoad) { complete = onLoad; } }
  );
  assert.equal(layer.mesh.visible, false);

  const texture = { dispose() {} };
  complete(texture);
  await layer.ready;

  assert.equal(layer.mesh.visible, true);
  assert.equal(layer.mesh.material[0].side, FrontSide);
  assert.equal(layer.mesh.material[0].map, texture);
  assert.equal(layer.mesh.material[1].side, BackSide);
  assert.equal(layer.mesh.material[1].map, texture);
  layer.dispose();
});
