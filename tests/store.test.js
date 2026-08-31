import test from 'node:test';
import assert from 'node:assert/strict';

import { getDefaultTransform } from '../src/data/catalog.js';
import { createInitialState, sanitizePersistedState } from '../src/state/schema.js';
import { ActionTypes, clampTransform, createStore, reducer } from '../src/state/store.js';

function garment(id, category) {
  return { id, name: id, category, source: 'built-in', imageUrl: `./${id}.svg` };
}

test('預設狀態分開保存男女模特穿搭', () => {
  const state = createInitialState();

  assert.notStrictEqual(state.outfits.woman, state.outfits.man);
  assert.equal(state.mannequin, 'woman');
  assert.equal(state.activeCategory, 'top');
});

test('選擇裙子時移除目前褲子', () => {
  const initial = createInitialState();
  const withBottom = reducer(initial, {
    type: ActionTypes.SELECT_GARMENT,
    garment: garment('pants', 'bottom')
  });
  const withSkirt = reducer(withBottom, {
    type: ActionTypes.SELECT_GARMENT,
    garment: garment('skirt', 'skirt')
  });

  assert.equal(withSkirt.outfits.woman.bottom, null);
  assert.equal(withSkirt.outfits.woman.skirt.id, 'skirt');
  assert.equal(initial.outfits.woman.bottom, null);
});

test('服飾微調值會被限制在安全範圍', () => {
  assert.deepEqual(
    clampTransform({ x: 5, y: -5, scale: 9, rotation: 500, opacity: -1 }),
    { x: 0.75, y: -0.75, scale: 1.8, rotation: 30, opacity: 0.25 }
  );
});

test('男女模特的單品選擇彼此隔離', () => {
  const womanState = reducer(createInitialState(), {
    type: ActionTypes.SELECT_GARMENT,
    garment: garment('linen-top', 'top')
  });
  const manState = reducer(womanState, {
    type: ActionTypes.SET_MANNEQUIN,
    mannequin: 'man'
  });

  assert.equal(manState.outfits.woman.top.id, 'linen-top');
  assert.notEqual(manState.outfits.man.top?.id, 'linen-top');
});

test('移除與重設只影響目前分類', () => {
  const selected = reducer(createInitialState(), {
    type: ActionTypes.SELECT_GARMENT,
    garment: garment('linen-top', 'top')
  });
  const moved = reducer(selected, {
    type: ActionTypes.UPDATE_TRANSFORM,
    transform: { x: 0.5, scale: 1.4 }
  });
  const reset = reducer(moved, { type: ActionTypes.RESET_TRANSFORM });
  const removed = reducer(reset, { type: ActionTypes.REMOVE_GARMENT });

  assert.deepEqual(reset.outfits.woman.top.transform, getDefaultTransform('top', 'woman'));
  assert.equal(removed.outfits.woman.top, null);
});

test('未知動作不通知訂閱者', () => {
  const store = createStore(createInitialState());
  let calls = 0;
  const unsubscribe = store.subscribe(() => { calls += 1; });

  store.dispatch({ type: 'UNKNOWN' });
  assert.equal(calls, 0);
  unsubscribe();
  store.dispatch({ type: ActionTypes.SET_CATEGORY, category: 'headwear' });
  assert.equal(calls, 0);
});

test('無效持久化資料回復安全預設值', () => {
  const state = sanitizePersistedState({ version: 99, mannequin: 'robot' });

  assert.equal(state.version, 1);
  assert.equal(state.mannequin, 'woman');
});

test('持久化服飾的非法轉換值會回到安全範圍', () => {
  const persisted = createInitialState();
  persisted.outfits.woman.top.transform = {
    x: 'not-a-number', y: -99, scale: 999, rotation: Infinity, opacity: -5
  };

  const state = sanitizePersistedState(persisted);

  assert.deepEqual(state.outfits.woman.top.transform, {
    x: 0, y: -0.75, scale: 1.8, rotation: 0, opacity: 0.25
  });
});

test('載入失敗可原子回復原穿搭與選取狀態', () => {
  const selected = reducer(createInitialState(), {
    type: ActionTypes.SELECT_GARMENT,
    garment: garment('new-pants', 'bottom')
  });
  const original = createInitialState();

  const restored = reducer(selected, {
    type: ActionTypes.RESTORE_SELECTION,
    mannequin: 'woman',
    failedGarment: selected.outfits.woman.bottom,
    slots: { bottom: original.outfits.woman.bottom, skirt: original.outfits.woman.skirt },
    activeCategory: original.activeCategory,
    selectedGarmentId: original.selectedGarmentId
  });

  assert.deepEqual(restored.outfits.woman, original.outfits.woman);
  assert.equal(restored.activeCategory, 'top');
  assert.equal(restored.selectedGarmentId, 'top-linen');
});

test('回復失敗上衣不覆蓋稍後成功的裙子選擇', () => {
  const original = createInitialState();
  const pendingTop = reducer(original, {
    type: ActionTypes.SELECT_GARMENT,
    garment: garment('broken-top', 'top')
  });
  const withNewSkirt = reducer(pendingTop, {
    type: ActionTypes.SELECT_GARMENT,
    garment: garment('skirt-new', 'skirt')
  });

  const restored = reducer(withNewSkirt, {
    type: ActionTypes.RESTORE_SELECTION,
    mannequin: 'woman',
    failedGarment: pendingTop.outfits.woman.top,
    slots: { top: original.outfits.woman.top },
    activeCategory: original.activeCategory,
    selectedGarmentId: original.selectedGarmentId
  });

  assert.equal(restored.outfits.woman.top.id, 'top-linen');
  assert.equal(restored.outfits.woman.skirt.id, 'skirt-new');
  assert.equal(restored.activeCategory, 'skirt');
  assert.equal(restored.selectedGarmentId, 'skirt-new');
});
