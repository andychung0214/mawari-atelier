import test from 'node:test';
import assert from 'node:assert/strict';

import { createLayerManager } from '../src/scene/layer-manager.js';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function garment(id, category = 'top') {
  return { id, category, imageUrl: `./${id}.png`, transform: { scale: 1 } };
}

test('候選圖片成功前保留既有圖層，失敗後不重試相同單品', async () => {
  const pending = new Map();
  const created = [];
  const disposed = [];
  const errors = [];
  const ready = [];
  const manager = createLayerManager({
    categories: ['top'],
    addMesh() {},
    createLayer(item) {
      const wait = deferred();
      pending.set(item.id, wait);
      created.push(item.id);
      return {
        mesh: {}, ready: wait.promise,
        updateTransform() {},
        dispose() { disposed.push(item.id); }
      };
    },
    onError(message, detail) { errors.push([message, detail]); },
    onReady(detail) { ready.push(detail); }
  });

  manager.sync({ top: garment('original') }, { top: {} });
  pending.get('original').resolve();
  await Promise.resolve();
  manager.sync({ top: garment('broken') }, { top: {} });
  assert.deepEqual(disposed, []);
  pending.get('broken').reject(new Error('壞圖片'));
  await Promise.resolve();
  await Promise.resolve();
  manager.sync({ top: garment('broken') }, { top: {} });

  assert.deepEqual(created, ['original', 'broken']);
  assert.deepEqual(disposed, ['broken']);
  assert.equal(ready[0].garment.id, 'original');
  assert.equal(errors[0][0], '壞圖片');
  assert.equal(errors[0][1].garment.id, 'broken');
  assert.equal(errors[0][1].activeGarment.id, 'original');
  assert.equal(manager.getActiveId('top'), 'original');
});

test('候選載入中改回已啟用單品會取消候選並回報 ready', async () => {
  const waits = new Map();
  const ready = [];
  const disposed = [];
  const manager = createLayerManager({
    categories: ['top'], addMesh() {}, onReady(detail) { ready.push(detail.garment.id); },
    createLayer(item) {
      const wait = deferred();
      waits.set(item.id, wait);
      return { mesh: {}, ready: wait.promise, updateTransform() {}, dispose() { disposed.push(item.id); } };
    }
  });
  manager.sync({ top: garment('A') }, { top: {} });
  waits.get('A').resolve();
  await Promise.resolve();
  manager.sync({ top: garment('B') }, { top: {} });

  manager.sync({ top: garment('A') }, { top: {} });

  assert.deepEqual(ready, ['A', 'A']);
  assert.deepEqual(disposed, ['B']);
  assert.equal(manager.getActiveId('top'), 'A');
});

test('褲裙互換時候選成功前保留既有下身圖層', async () => {
  const waits = new Map();
  const disposed = [];
  const manager = createLayerManager({
    categories: ['bottom', 'skirt'],
    addMesh() {},
    createLayer(item) {
      const wait = deferred();
      waits.set(item.id, wait);
      return { mesh: {}, ready: wait.promise, updateTransform() {}, dispose() { disposed.push(item.id); } };
    }
  });
  const skirt = garment('skirt-A', 'skirt');
  const pants = garment('pants-B', 'bottom');
  manager.sync({ bottom: null, skirt }, { bottom: {}, skirt: {} });
  waits.get('skirt-A').resolve();
  await Promise.resolve();

  manager.sync({ bottom: pants, skirt: null }, { bottom: {}, skirt: {} });

  assert.deepEqual(disposed, []);
  assert.equal(manager.getActiveId('skirt'), 'skirt-A');
  waits.get('pants-B').resolve();
  await Promise.resolve();
  assert.deepEqual(disposed, ['skirt-A']);
  assert.equal(manager.getActiveId('bottom'), 'pants-B');
});
