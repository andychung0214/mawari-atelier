import test from 'node:test';
import assert from 'node:assert/strict';

import { BUILT_IN_GARMENTS } from '../src/data/catalog.js';
import { createInitialState } from '../src/state/schema.js';
import { buildGarmentCredit, buildViewModel, getNextTabIndex } from '../src/ui/controls.js';

test('檢視模型只顯示目前分類並提供目前服飾轉換值', () => {
  const state = createInitialState();

  const model = buildViewModel(state, BUILT_IN_GARMENTS, []);

  assert.deepEqual(model.visibleGarments.map((item) => item.id), ['top-linen', 'top-wine']);
  assert.equal(model.transformDisabled, false);
  assert.equal(model.activeCategory, 'top');
  assert.deepEqual(model.transform, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 });
});

test('搜尋結果只加入相同分類且保留選取狀態', () => {
  const state = createInitialState();
  state.selectedGarmentId = 'unsplash-shirt';
  const searchResults = [
    { id: 'unsplash-shirt', category: 'top', source: 'unsplash' },
    { id: 'unsplash-hat', category: 'headwear', source: 'unsplash' }
  ];

  const model = buildViewModel(state, BUILT_IN_GARMENTS, searchResults);

  assert.deepEqual(model.visibleGarments.map((item) => item.id), ['top-linen', 'top-wine', 'unsplash-shirt']);
  assert.equal(model.selectedGarmentId, 'unsplash-shirt');
});

test('沒有目前服飾時停用微調並使用中性預設值', () => {
  const state = createInitialState();
  state.activeCategory = 'headwear';
  state.selectedGarmentId = null;

  const model = buildViewModel(state, BUILT_IN_GARMENTS, []);

  assert.equal(model.transformDisabled, true);
  assert.deepEqual(model.transform, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 });
});

test('Unsplash 單品產生完整署名檢視模型', () => {
  const state = createInitialState();
  state.outfits.woman.top = {
    id: 'unsplash-shirt', category: 'top', source: 'unsplash',
    transform: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
    attribution: {
      photographer: 'Tailor',
      photographerUrl: 'https://unsplash.com/@tailor?utm_source=mawari_atelier',
      photoUrl: 'https://unsplash.com/photos/1?utm_source=mawari_atelier',
      providerUrl: 'https://unsplash.com/?utm_source=mawari_atelier'
    }
  };

  const model = buildViewModel(state, BUILT_IN_GARMENTS, []);

  assert.equal(model.attribution.photographer, 'Tailor');
  assert.equal(model.attribution.providerUrl.startsWith('https://unsplash.com/'), true);
});

test('分類分頁支援方向鍵與 Home、End', () => {
  assert.equal(getNextTabIndex(1, 'ArrowRight', 4), 2);
  assert.equal(getNextTabIndex(0, 'ArrowLeft', 4), 3);
  assert.equal(getNextTabIndex(2, 'Home', 4), 0);
  assert.equal(getNextTabIndex(1, 'End', 4), 3);
  assert.equal(getNextTabIndex(1, 'Enter', 4), null);
});

test('Unsplash 搜尋卡提供可連結的攝影者與平台署名', () => {
  const credit = buildGarmentCredit({
    source: 'unsplash',
    attribution: {
      photographer: 'Tailor',
      photographerUrl: 'https://unsplash.com/@tailor?utm_source=mawari_atelier',
      providerUrl: 'https://unsplash.com/?utm_source=mawari_atelier'
    }
  });

  assert.deepEqual(credit, {
    photographer: 'Tailor',
    photographerUrl: 'https://unsplash.com/@tailor?utm_source=mawari_atelier',
    providerUrl: 'https://unsplash.com/?utm_source=mawari_atelier'
  });
});
