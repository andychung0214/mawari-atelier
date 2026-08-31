import { CATEGORIES, getDefaultTransform } from './data/catalog.js';

export function resolveSearchQuery(query, category) {
  const custom = String(query ?? '').trim();
  if (custom) return custom;
  return CATEGORIES.find((item) => item.id === category)?.query ?? 'fashion clothing isolated';
}

export function createUploadGarment({ file, imageUrl, category, mannequin, id }) {
  const rawName = String(file?.name ?? '本機單品');
  const name = rawName.replace(/\.[^.]+$/, '').trim().slice(0, 80) || '本機單品';
  const generatedId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return {
    id: id || `upload-${generatedId}`,
    name,
    category,
    source: 'upload',
    imageUrl,
    thumbnailUrl: imageUrl,
    transform: getDefaultTransform(category, mannequin)
  };
}

export function createUploadLifecycle(getManager) {
  function clearIfUpload(state, mannequin, category) {
    if (state.outfits?.[mannequin]?.[category]?.source === 'upload') {
      getManager(mannequin, category).clear();
    }
  }

  return {
    beforeSelect(state, garment) {
      const mannequin = state.mannequin;
      if (garment.source !== 'upload') clearIfUpload(state, mannequin, garment.category);
      if (garment.category === 'bottom') clearIfUpload(state, mannequin, 'skirt');
      if (garment.category === 'skirt') clearIfUpload(state, mannequin, 'bottom');
    },
    beforeRemove(state) {
      clearIfUpload(state, state.mannequin, state.activeCategory);
    },
    beforeResetOutfit(state) {
      for (const category of ['headwear', 'top', 'bottom', 'skirt']) {
        clearIfUpload(state, state.mannequin, category);
      }
    }
  };
}
