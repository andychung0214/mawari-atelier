import test from 'node:test';
import assert from 'node:assert/strict';

import { createUploadGarment, resolveSearchQuery } from '../src/app-model.js';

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
