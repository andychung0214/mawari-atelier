import {
  createSelectionRollbackRegistry,
  createUploadGarment,
  createUploadLifecycle,
  resolveSearchQuery
} from './app-model.js';
import { BUILT_IN_GARMENTS } from './data/catalog.js';
import { loadState, saveState } from './services/persistence.js';
import { createObjectUrlManager, decodeImageFile, validateUploadFile } from './services/upload.js';
import {
  createLatestRequestGuard,
  searchUnsplash,
  trackUnsplashDownload
} from './services/unsplash.js';
import { createStore, ActionTypes } from './state/store.js';
import { createControls } from './ui/controls.js';

const fatalError = document.querySelector('[data-role="fatal-error"]');
const canvas = document.querySelector('#studio-canvas');
const loaded = loadState(window.localStorage);
loaded.state.preferences.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = createStore(loaded.state);
const searchGuard = createLatestRequestGuard();
const uploadManagers = new Map();
let studio = null;
let accessKeyInMemory = '';
let currentSearchController = null;
let persistTimer = 0;

function dispatchStatus(message, tone = 'neutral') {
  store.dispatch({ type: ActionTypes.SET_STATUS, message, tone });
}

function uploadManagerFor(mannequin, category) {
  const key = `${mannequin}:${category}`;
  if (!uploadManagers.has(key)) uploadManagers.set(key, createObjectUrlManager());
  return uploadManagers.get(key);
}

const uploadLifecycle = createUploadLifecycle(uploadManagerFor);
const selectionRollbacks = createSelectionRollbackRegistry();

const controls = createControls({
  root: document,
  callbacks: {
    onMannequinChange(mannequin) {
      selectionRollbacks.clearMannequin(store.getState().mannequin);
      store.dispatch({ type: ActionTypes.SET_MANNEQUIN, mannequin });
      dispatchStatus(`已切換為${mannequin === 'woman' ? '女性' : '男性'}模特。`, 'success');
    },
    onCategoryChange(category) {
      store.dispatch({ type: ActionTypes.SET_CATEGORY, category });
    },
    onGarmentSelect(garment) {
      const state = store.getState();
      const current = state.outfits[state.mannequin][garment.category];
      if (current?.id === garment.id && current?.imageUrl === garment.imageUrl) {
        dispatchStatus(`「${garment.name}」已在目前穿搭中。`);
        return;
      }
      const transition = selectionRollbacks.begin(state, garment);
      uploadLifecycle.rollbackReplacedCandidate(state.mannequin, transition.replacedGarment);
      store.dispatch({ type: ActionTypes.SELECT_GARMENT, garment });
      dispatchStatus(`正在套用「${garment.name}」…`);
    },
    onTransformChange(transform) {
      store.dispatch({ type: ActionTypes.UPDATE_TRANSFORM, transform });
    },
    onRemove() {
      const state = store.getState();
      selectionRollbacks.clearSlot(state.mannequin, state.activeCategory);
      uploadLifecycle.beforeRemove(state);
      store.dispatch({ type: ActionTypes.REMOVE_GARMENT });
      dispatchStatus('已移除目前單品。');
    },
    onResetGarment() {
      store.dispatch({ type: ActionTypes.RESET_TRANSFORM });
      dispatchStatus('單品位置已還原。');
    },
    onResetOutfit() {
      const state = store.getState();
      selectionRollbacks.clearMannequin(state.mannequin);
      uploadLifecycle.beforeResetOutfit(state);
      store.dispatch({ type: ActionTypes.RESET_OUTFIT });
      dispatchStatus('目前模特的穿搭已清空。');
    },
    onResetCamera() {
      studio?.resetCamera();
      dispatchStatus('視角已回到正面全身。');
    },
    async onUnsplashSearch({ accessKey, query }) {
      accessKeyInMemory = String(accessKey ?? '').trim();
      currentSearchController?.abort();
      currentSearchController = new AbortController();
      const requestId = searchGuard.begin();
      const state = store.getState();
      controls.setBusy(true);
      try {
        const results = await searchUnsplash({
          accessKey: accessKeyInMemory,
          query: resolveSearchQuery(query, state.activeCategory),
          category: state.activeCategory,
          signal: currentSearchController.signal
        });
        if (!searchGuard.isLatest(requestId)) return;
        controls.setSearchResults(results);
        dispatchStatus(results.length
          ? `找到 ${results.length} 件 Unsplash 單品。`
          : '沒有找到合適結果，請換一組關鍵字。', results.length ? 'success' : 'neutral');
      } catch (error) {
        if (error?.name !== 'AbortError' && searchGuard.isLatest(requestId)) {
          dispatchStatus(error.message || 'Unsplash 搜尋失敗。', 'error');
        }
      } finally {
        if (searchGuard.isLatest(requestId)) controls.setBusy(false);
      }
    },
    async onUpload(file) {
      const validation = validateUploadFile(file);
      if (!validation.ok) {
        dispatchStatus(validation.error, 'error');
        return;
      }
      try {
        await decodeImageFile(file);
        const state = store.getState();
        const manager = uploadManagerFor(state.mannequin, state.activeCategory);
        const imageUrl = manager.stage(file);
        const garment = createUploadGarment({
          file,
          imageUrl,
          category: state.activeCategory,
          mannequin: state.mannequin
        });
        const transition = selectionRollbacks.begin(state, garment);
        uploadLifecycle.rollbackReplacedCandidate(state.mannequin, transition.replacedGarment);
        store.dispatch({ type: ActionTypes.SELECT_GARMENT, garment });
        dispatchStatus(`正在套用「${garment.name}」…`);
      } catch (error) {
        dispatchStatus(error.message || '圖片無法解碼，請選擇其他檔案。', 'error');
      }
    }
  }
});

function schedulePersist(state) {
  window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    const result = saveState(window.localStorage, state);
    if (!result.ok) controls.announce(result.error, 'error');
  }, 180);
}

const unsubscribe = store.subscribe((state) => {
  controls.render(state, BUILT_IN_GARMENTS);
  studio?.setMannequin(state.mannequin);
  studio?.syncGarments(state.outfits[state.mannequin]);
  schedulePersist(state);
});

controls.render(store.getState(), BUILT_IN_GARMENTS);
if (loaded.warning) controls.announce(loaded.warning, 'neutral');

async function startStudio() {
  try {
    const { createStudio } = await import('./scene/studio.js');
    studio = createStudio({
      canvas,
      onCameraChange(distance) {
        store.dispatch({ type: ActionTypes.SET_CAMERA_DISTANCE, distance });
      },
      onGarmentReady({ garment }) {
        const state = store.getState();
        const previous = selectionRollbacks.settle(state.mannequin, garment);
        if (!previous) return;
        if (garment.source === 'upload') {
          uploadManagerFor(previous.mannequin, garment.category).commit(garment.imageUrl);
        }
        uploadLifecycle.beforeSelect({
          mannequin: previous.mannequin,
          outfits: { [previous.mannequin]: previous.outfit }
        }, garment);
        dispatchStatus(garment.source === 'upload'
          ? `已載入「${garment.name}」。重新整理後不會保留本機圖片。`
          : `已換上「${garment.name}」。`, 'success');
        if (garment.source === 'unsplash') {
          trackUnsplashDownload({
            accessKey: accessKeyInMemory,
            downloadLocation: garment.downloadLocation
          }).then(({ ok }) => {
            if (!ok) controls.announce('單品已套用，但 Unsplash 使用追蹤暫時無法送出。', 'neutral');
          });
        }
      },
      onError(message, detail) {
        const state = store.getState();
        const rollback = detail?.garment
          ? selectionRollbacks.settle(state.mannequin, detail.garment)
          : null;
        if (rollback) {
          if (detail.garment.source === 'upload') {
            uploadManagerFor(rollback.mannequin, detail.garment.category).rollback(detail.garment.imageUrl);
          }
          store.dispatch({
            type: ActionTypes.RESTORE_SELECTION,
            mannequin: rollback.mannequin,
            failedGarment: detail.garment,
            slots: rollback.slots,
            activeCategory: rollback.activeCategory,
            selectedGarmentId: rollback.selectedGarmentId
          });
        }
        dispatchStatus(message, 'error');
      }
    });
    const state = store.getState();
    studio.setMannequin(state.mannequin);
    studio.syncGarments(state.outfits[state.mannequin]);
    studio.resetCamera(state.preferences.cameraDistance);
  } catch (error) {
    fatalError.hidden = false;
    fatalError.textContent = '無法載入 3D 函式庫。請檢查網路與 WebGL 支援後重新整理。';
    controls.announce(error.message || '3D 攝影棚啟動失敗。', 'error');
  }
}

startStudio();

window.addEventListener('beforeunload', () => {
  window.clearTimeout(persistTimer);
  saveState(window.localStorage, store.getState());
  currentSearchController?.abort();
  unsubscribe();
  controls.dispose();
  studio?.dispose();
  selectionRollbacks.clear();
  uploadManagers.forEach((manager) => manager.clear());
  accessKeyInMemory = '';
}, { once: true });
