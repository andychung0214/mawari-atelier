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
    },
    rollbackReplacedCandidate(mannequin, garment) {
      if (garment?.source === 'upload') {
        getManager(mannequin, garment.category).rollback(garment.imageUrl);
      }
    }
  };
}

function candidateKey(garment) {
  return `${garment.id}\u0000${garment.imageUrl}`;
}

export function createSelectionRollbackRegistry() {
  const records = new Map();
  const slotKey = (mannequin, category) => `${mannequin}:${['bottom', 'skirt'].includes(category) ? 'lower' : category}`;
  return {
    begin(state, garment) {
      const key = slotKey(state.mannequin, garment.category);
      const existing = records.get(key);
      if (existing) {
        const replacedGarment = existing.candidateGarment;
        existing.candidateKey = candidateKey(garment);
        existing.candidateGarment = garment;
        return { replacedGarment };
      }
      const affectedCategories = ['bottom', 'skirt'].includes(garment.category)
        ? ['bottom', 'skirt']
        : [garment.category];
      const outfit = { ...state.outfits[state.mannequin] };
      records.set(key, {
        candidateKey: candidateKey(garment),
        candidateGarment: garment,
        mannequin: state.mannequin,
        outfit,
        slots: Object.fromEntries(affectedCategories.map((category) => [category, outfit[category]])),
        activeCategory: state.activeCategory,
        selectedGarmentId: state.selectedGarmentId
      });
      return { replacedGarment: null };
    },
    settle(mannequin, garment) {
      const key = slotKey(mannequin, garment.category);
      const record = records.get(key);
      if (!record || record.candidateKey !== candidateKey(garment)) return null;
      records.delete(key);
      return record;
    },
    clearSlot(mannequin, category) {
      records.delete(slotKey(mannequin, category));
    },
    clearMannequin(mannequin) {
      for (const category of ['headwear', 'top', 'lower']) {
        records.delete(slotKey(mannequin, category));
      }
    },
    clear() {
      records.clear();
    }
  };
}
