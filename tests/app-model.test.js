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

test('單品載入失敗可取回選取前的完整穿搭快照', () => {
  const registry = createSelectionRollbackRegistry();
  const state = {
    mannequin: 'woman', activeCategory: 'skirt', selectedGarmentId: 'old-skirt',
    outfits: { woman: { headwear: null, top: { id: 'top' }, bottom: null, skirt: { id: 'old-skirt' } } }
  };
  const candidate = { id: 'new-pants', category: 'bottom', imageUrl: './pants.png' };

  registry.begin(state, candidate);
  const rollback = registry.settle('woman', candidate);

  assert.deepEqual(rollback.outfit, state.outfits.woman);
  assert.notStrictEqual(rollback.outfit, state.outfits.woman);
  assert.equal(rollback.activeCategory, 'skirt');
  assert.equal(rollback.selectedGarmentId, 'old-skirt');
  assert.equal(registry.settle('woman', candidate), null);
});
