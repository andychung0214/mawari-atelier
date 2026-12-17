import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3 } from 'three';
import { BUILT_IN_GARMENTS, getDefaultTransform } from '../src/data/catalog.js';
import { createMannequin } from '../src/scene/mannequin.js';
import { createGarmentLayer } from '../src/scene/garment-layer.js';

for (const type of ['woman', 'man'])
  test(type + ' 內建服飾具備正背面與獨立細節', async () => {
    const model = createMannequin(type);
    for (const item of BUILT_IN_GARMENTS) {
      const transform = getDefaultTransform(item.category, type);
      const layer = createGarmentLayer(
        { ...item, transform },
        model.anchors[item.category],
        undefined,
        { load() {} },
      );
      assert.ok(layer.mesh.children.length >= 3, item.id);
      await layer.ready;
      const box = new Box3().setFromObject(layer.mesh);
      assert.ok(box.min.z < -0.12 && box.max.z > 0.12);
      layer.updateTransform({ ...transform, opacity: 0.5 });
      assert.equal(layer.mesh.children[0].material.opacity, 0.5);
      layer.dispose();
    }
    model.dispose();
  });
