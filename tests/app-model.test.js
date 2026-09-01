import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createSelectionRollbackRegistry,
  createUploadGarment,
  createUploadLifecycle,
  resolveSearchQuery
} from '../src/app-model.js';

test('空白搜尋詞會使用目前分類的服飾關鍵字', () => {
  assert.equal(resolveSearchQuery('   ', 'headwear'), 'fashion hat isolated');
  assert.equal(resolveSearchQuery(' linen jacket ', 'top'), 'linen jacket');
});

test('上傳圖片會成為目前分類且具有模特預設轉換值', () => {
  const item = createUploadGarment({
    file: { name: 'my-coat.png' },
    imageUrl: 'blob:coat',
    category: 'top',
    mannequin: 'man',
    id: 'upload-fixed'
  });

  assert.equal(item.id, 'upload-fixed');
  assert.equal(item.name, 'my-coat');
  assert.equal(item.source, 'upload');
  assert.equal(item.category, 'top');
  assert.equal(item.transform.scale, 1.08);
});

test('替換、互斥、移除與清空時立即撤銷對應上傳資源', () => {
  const cleared = [];
  const lifecycle = createUploadLifecycle((mannequin, category) => ({
    clear() { cleared.push(`${mannequin}:${category}`); }
  }));
  const state = {
    mannequin: 'woman', activeCategory: 'top',
    outfits: {
      woman: {
        headwear: null,
        top: { id: 'upload-top', source: 'upload' },
        bottom: null,
        skirt: { id: 'upload-skirt', source: 'upload' }
      }
    }
  };

  lifecycle.beforeSelect(state, { id: 'built-in-top', category: 'top', source: 'built-in' });
  lifecycle.beforeSelect(state, { id: 'pants', category: 'bottom', source: 'built-in' });
  lifecycle.beforeRemove(state);
  lifecycle.beforeResetOutfit(state);

  assert.deepEqual(cleared, [
    'woman:top', 'woman:skirt', 'woman:top', 'woman:top', 'woman:skirt'
  ]);
});

test('跨褲裙候選取代時回滾被取代的上傳網址', () => {
  const rolledBack = [];
  const lifecycle = createUploadLifecycle((mannequin, category) => ({
    rollback(imageUrl) { rolledBack.push([mannequin, category, imageUrl]); }
  }));
  const replaced = {
    id: 'upload-pants', category: 'bottom', source: 'upload', imageUrl: 'blob:pants'
  };

  assert.equal(typeof lifecycle.rollbackReplacedCandidate, 'function');
  lifecycle.rollbackReplacedCandidate('woman', replaced);

  assert.deepEqual(rolledBack, [['woman', 'bottom', 'blob:pants']]);
});

test('單品載入失敗可取回選取前的完整穿搭快照', () => {
  const registry = createSelectionRollbackRegistry();
  const state = {
    mannequin: 'woman', activeCategory: 'skirt', selectedGarmentId: 'old-skirt',
    outfits: { woman: { headwear: null, top: { id: 'top' }, bottom: null, skirt: { id: 'old-skirt' } } }
  };
  const candidate = { id: 'new-pants', category: 'bottom', imageUrl: './pants.png' };

  registry.begin(state, candidate);
  const rollback = registry.settle('woman', candidate);

  assert.deepEqual(rollback.slots, {
    bottom: null,
    skirt: state.outfits.woman.skirt
  });
  assert.equal(rollback.activeCategory, 'skirt');
  assert.equal(rollback.selectedGarmentId, 'old-skirt');
  assert.equal(registry.settle('woman', candidate), null);
});

test('同 slot 候選取代時沿用最後已提交快照', () => {
  const registry = createSelectionRollbackRegistry();
  const stable = {
    mannequin: 'woman', activeCategory: 'top', selectedGarmentId: 'stable-top',
    outfits: { woman: { headwear: null, top: { id: 'stable-top', imageUrl: './stable.png' }, bottom: null, skirt: null } }
  };
  const pending = { id: 'pending-top', category: 'top', imageUrl: 'blob:pending', source: 'upload' };
  const replacement = { id: 'replacement-top', category: 'top', imageUrl: './replacement.png', source: 'built-in' };
  registry.begin(stable, pending);
  const pendingState = {
    ...stable,
    selectedGarmentId: pending.id,
    outfits: { woman: { ...stable.outfits.woman, top: pending } }
  };

  const transition = registry.begin(pendingState, replacement);
  const rollback = registry.settle('woman', replacement);

  assert.equal(transition.replacedGarment.id, 'pending-top');
  assert.equal(rollback.slots.top.id, 'stable-top');
});

test('褲子與裙子候選共用同一個下身交易', () => {
  const registry = createSelectionRollbackRegistry();
  const stable = {
    mannequin: 'woman', activeCategory: 'skirt', selectedGarmentId: 'stable-skirt',
    outfits: { woman: { headwear: null, top: null, bottom: null, skirt: { id: 'stable-skirt', imageUrl: './skirt.png' } } }
  };
  const pants = { id: 'pending-pants', category: 'bottom', imageUrl: 'blob:pants', source: 'upload' };
  const skirt = { id: 'next-skirt', category: 'skirt', imageUrl: './next-skirt.png', source: 'built-in' };
  registry.begin(stable, pants);

  const transition = registry.begin({
    ...stable,
    activeCategory: 'bottom',
    outfits: { woman: { ...stable.outfits.woman, bottom: pants, skirt: null } }
  }, skirt);
  const rollback = registry.settle('woman', skirt);

  assert.equal(transition.replacedGarment.id, 'pending-pants');
  assert.equal(rollback.slots.skirt.id, 'stable-skirt');
  assert.equal(rollback.slots.bottom, null);
});
