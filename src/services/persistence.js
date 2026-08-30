import { createInitialState, sanitizePersistedState } from '../state/schema.js';

export const STORAGE_KEY = 'mawari-atelier:v1';

function persistableGarment(garment) {
  if (!garment || garment.source === 'upload') return null;
  const safe = {
    id: garment.id,
    name: garment.name,
    category: garment.category,
    source: garment.source,
    imageUrl: garment.imageUrl,
    thumbnailUrl: garment.thumbnailUrl,
    transform: garment.transform ? { ...garment.transform } : undefined
  };
  if (garment.source === 'unsplash') {
    safe.attribution = garment.attribution ? {
      photographer: garment.attribution.photographer,
      photographerUrl: garment.attribution.photographerUrl,
      photoUrl: garment.attribution.photoUrl,
      providerUrl: garment.attribution.providerUrl
    } : undefined;
    safe.downloadLocation = garment.downloadLocation;
  }
  return safe;
}

export function toPersistableState(state) {
  const outfits = { woman: {}, man: {} };
  for (const mannequin of ['woman', 'man']) {
    for (const category of ['headwear', 'top', 'bottom', 'skirt']) {
      outfits[mannequin][category] = persistableGarment(state.outfits?.[mannequin]?.[category]);
    }
  }
  return {
    version: state.version,
    mannequin: state.mannequin,
    activeCategory: state.activeCategory,
    outfits,
    selectedGarmentId: state.selectedGarmentId ?? null,
    preferences: {
      reducedMotion: Boolean(state.preferences?.reducedMotion),
      cameraDistance: state.preferences?.cameraDistance
    }
  };
}

export function loadState(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return { state: createInitialState(), warning: null };
    return { state: sanitizePersistedState(JSON.parse(raw)), warning: null };
  } catch {
    return {
      state: createInitialState(),
      warning: '瀏覽器無法讀取先前穿搭，已改用預設內容。'
    };
  }
}

export function saveState(storage = globalThis.localStorage, state) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(toPersistableState(state)));
    return { ok: true };
  } catch {
    return { ok: false, error: '目前無法儲存穿搭，但你仍可繼續操作。' };
  }
}
