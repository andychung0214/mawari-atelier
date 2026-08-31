import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialState } from '../src/state/schema.js';
import { loadState, saveState, toPersistableState } from '../src/services/persistence.js';
import { createObjectUrlManager, validateUploadFile } from '../src/services/upload.js';
import {
  buildSearchUrl,
  createLatestRequestGuard,
  mapUnsplashError,
  normalizeUnsplashResponse,
  searchUnsplash,
  trackUnsplashDownload
} from '../src/services/unsplash.js';

const completePhoto = {
  id: 'photo-1',
  alt_description: 'linen shirt',
  urls: {
    raw: 'https://images.example/raw.jpg',
    full: 'https://images.example/full.jpg',
    regular: 'https://images.example/regular.jpg',
    small: 'https://images.example/small.jpg',
    thumb: 'https://images.example/thumb.jpg'
  },
  links: {
    self: 'https://api.unsplash.com/photos/photo-1',
    html: 'https://unsplash.com/photos/photo-1',
    download: 'https://unsplash.com/photos/photo-1/download',
    download_location: 'https://api.unsplash.com/photos/photo-1/download'
  },
  user: {
    id: 'person-1',
    name: 'Tailor',
    username: 'tailor',
    links: { html: 'https://unsplash.com/@tailor' }
  }
};

test('持久化時移除上傳單品與任何金鑰欄位', () => {
  const state = createInitialState();
  state.unsplashAccessKey = 'never-store-this';
  state.outfits.woman.top = {
    id: 'upload-1', category: 'top', source: 'upload', imageUrl: 'blob:local'
  };

  const saved = toPersistableState(state);

  assert.equal(saved.outfits.woman.top, null);
  assert.equal('unsplashAccessKey' in saved, false);
  assert.equal(JSON.stringify(saved).includes('never-store-this'), false);
  assert.equal(JSON.stringify(saved).includes('blob:local'), false);
});

test('Unsplash 署名只持久化公開欄位', () => {
  const state = createInitialState();
  state.outfits.woman.top = {
    id: 'unsplash-photo-1',
    name: 'linen shirt',
    category: 'top',
    source: 'unsplash',
    imageUrl: 'https://images.example/regular.jpg',
    downloadLocation: 'https://api.unsplash.com/photos/photo-1/download',
    attribution: {
      photographer: 'Tailor',
      photographerUrl: 'https://unsplash.com/@tailor',
      photoUrl: 'https://unsplash.com/photos/photo-1',
      providerUrl: 'https://unsplash.com/',
      secretKey: 'must-not-persist'
    },
    transform: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 }
  };

  const serialized = JSON.stringify(toPersistableState(state));

  assert.equal(serialized.includes('must-not-persist'), false);
  assert.equal(serialized.includes('secretKey'), false);
  assert.equal(serialized.includes('Tailor'), true);
});

test('storage 失敗時回傳警告但不丟出例外', () => {
  const brokenStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota'); }
  };

  const loaded = loadState(brokenStorage);
  const saved = saveState(brokenStorage, createInitialState());

  assert.equal(loaded.state.mannequin, 'woman');
  assert.match(loaded.warning, /瀏覽器/);
  assert.equal(saved.ok, false);
  assert.match(saved.error, /儲存/);
});

test('上傳只接受允許圖片且限制 8 MiB', () => {
  assert.equal(validateUploadFile({ type: 'image/png', size: 128 }).ok, true);
  assert.match(validateUploadFile({ type: 'text/html', size: 128 }).error, /PNG、JPG 或 WebP/);
  assert.match(validateUploadFile({ type: 'image/png', size: 9 * 1024 * 1024 }).error, /8 MiB/);
});

test('Object URL 替換與清除會撤銷舊資源', () => {
  const revoked = [];
  let sequence = 0;
  const manager = createObjectUrlManager({
    createObjectURL() { sequence += 1; return `blob:test-${sequence}`; },
    revokeObjectURL(url) { revoked.push(url); }
  });

  assert.equal(manager.replace({}), 'blob:test-1');
  assert.equal(manager.replace({}), 'blob:test-2');
  manager.clear();

  assert.deepEqual(revoked, ['blob:test-1', 'blob:test-2']);
  assert.equal(manager.current, null);
});

test('Object URL 候選可提交或回滾而不提前撤銷目前資源', () => {
  const revoked = [];
  let sequence = 0;
  const manager = createObjectUrlManager({
    createObjectURL() { sequence += 1; return `blob:stage-${sequence}`; },
    revokeObjectURL(url) { revoked.push(url); }
  });

  const first = manager.stage({});
  manager.commit(first);
  const failed = manager.stage({});
  manager.rollback(failed);

  assert.equal(manager.current, first);
  assert.deepEqual(revoked, [failed]);

  const next = manager.stage({});
  manager.commit(next);
  assert.equal(manager.current, next);
  assert.deepEqual(revoked, [failed, first]);
});

test('Unsplash 搜尋 URL 使用 portrait 與高內容過濾', () => {
  const url = new URL(buildSearchUrl({ query: 'linen top', page: 2, perPage: 12 }));

  assert.equal(url.pathname, '/search/photos');
  assert.equal(url.searchParams.get('query'), 'linen top');
  assert.equal(url.searchParams.get('orientation'), 'portrait');
  assert.equal(url.searchParams.get('content_filter'), 'high');
  assert.equal(url.searchParams.get('per_page'), '12');
});

test('Unsplash 回應正規化為可署名衣櫥單品', () => {
  const [item] = normalizeUnsplashResponse({ results: [completePhoto] }, 'top');

  assert.equal(item.id, 'unsplash-photo-1');
  assert.equal(item.category, 'top');
  assert.equal(item.attribution.photographer, 'Tailor');
  assert.match(item.attribution.photographerUrl, /utm_source=mawari_atelier/);
  assert.equal(item.downloadLocation, completePhoto.links.download_location);
});

test('Unsplash 錯誤提供可行動的繁體中文訊息', () => {
  assert.match(mapUnsplashError(401), /Access Key/);
  assert.match(mapUnsplashError(403), /權限/);
  assert.match(mapUnsplashError(429), /稍後/);
});

test('搜尋使用 Client-ID header 且不把金鑰放入 URL', async () => {
  let observed;
  const fetchImpl = async (url, options) => {
    observed = { url: String(url), options };
    return new Response(JSON.stringify({ results: [completePhoto] }), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };

  const results = await searchUnsplash({
    fetchImpl, accessKey: 'runtime-test-key', query: 'linen', category: 'top'
  });

  assert.equal(results.length, 1);
  assert.equal(observed.options.headers.Authorization, 'Client-ID runtime-test-key');
  assert.equal(observed.url.includes('runtime-test-key'), false);
});

test('套用照片時呼叫 API 提供的下載追蹤位置', async () => {
  let observed;
  const fetchImpl = async (url, options) => {
    observed = { url, options };
    return new Response('{}', { status: 200 });
  };

  await trackUnsplashDownload({
    fetchImpl,
    accessKey: 'runtime-test-key',
    downloadLocation: completePhoto.links.download_location
  });

  assert.equal(observed.url, completePhoto.links.download_location);
  assert.equal(observed.options.headers.Authorization, 'Client-ID runtime-test-key');
});

test('只接受最新搜尋請求結果', () => {
  const guard = createLatestRequestGuard();
  const first = guard.begin();
  const second = guard.begin();

  assert.equal(guard.isLatest(first), false);
  assert.equal(guard.isLatest(second), true);
});
