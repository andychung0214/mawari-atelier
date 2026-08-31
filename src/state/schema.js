import { findBuiltInGarment, getDefaultTransform } from '../data/catalog.js';

export const SCHEMA_VERSION = 1;
export const MANNEQUINS = Object.freeze(['woman', 'man']);
export const GARMENT_CATEGORIES = Object.freeze(['headwear', 'top', 'bottom', 'skirt']);

export function createEmptySlots() {
  return { headwear: null, top: null, bottom: null, skirt: null };
}

function clamp(value, minimum, maximum, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
}

export function clampTransform(transform = {}) {
  return {
    x: clamp(transform.x, -0.75, 0.75, 0),
    y: clamp(transform.y, -0.75, 0.75, 0),
    scale: clamp(transform.scale, 0.6, 1.8, 1),
    rotation: clamp(transform.rotation, -30, 30, 0),
    opacity: clamp(transform.opacity, 0.25, 1, 1)
  };
}

function withTransform(garment, mannequin) {
  return garment ? {
    ...garment,
    transform: clampTransform({ ...getDefaultTransform(garment.category, mannequin), ...garment.transform })
  } : null;
}

function createDefaultOutfit(mannequin) {
  const slots = createEmptySlots();
  slots.top = withTransform(findBuiltInGarment(mannequin === 'woman' ? 'top-linen' : 'top-wine'), mannequin);
  slots.bottom = withTransform(findBuiltInGarment(mannequin === 'woman' ? 'skirt-copper' : 'pants-ink'), mannequin);
  if (slots.bottom?.category === 'skirt') {
    slots.skirt = slots.bottom;
    slots.bottom = null;
  }
  return slots;
}

export function createInitialState() {
  return {
    version: SCHEMA_VERSION,
    mannequin: 'woman',
    activeCategory: 'top',
    outfits: {
      woman: createDefaultOutfit('woman'),
      man: createDefaultOutfit('man')
    },
    selectedGarmentId: 'top-linen',
    preferences: {
      reducedMotion: false,
      cameraDistance: 5.6
    },
    status: { tone: 'neutral', message: '選一件單品，開始你的穿搭。' }
  };
}

function sanitizeGarment(value, category, mannequin) {
  if (!value || typeof value !== 'object' || value.category !== category) return null;
  if (!['built-in', 'unsplash'].includes(value.source)) return null;
  if (typeof value.id !== 'string' || typeof value.imageUrl !== 'string') return null;
  return withTransform({
    id: value.id,
    name: typeof value.name === 'string' ? value.name : '未命名單品',
    category,
    source: value.source,
    imageUrl: value.imageUrl,
    thumbnailUrl: typeof value.thumbnailUrl === 'string' ? value.thumbnailUrl : value.imageUrl,
    attribution: value.source === 'unsplash' ? value.attribution : undefined,
    downloadLocation: value.source === 'unsplash' ? value.downloadLocation : undefined,
    transform: value.transform && typeof value.transform === 'object' ? value.transform : undefined
  }, mannequin);
}

export function sanitizePersistedState(value) {
  if (!value || typeof value !== 'object' || value.version !== SCHEMA_VERSION) {
    return createInitialState();
  }
  if (!MANNEQUINS.includes(value.mannequin) || !GARMENT_CATEGORIES.includes(value.activeCategory)) {
    return createInitialState();
  }

  const state = createInitialState();
  state.mannequin = value.mannequin;
  state.activeCategory = value.activeCategory;
  for (const mannequin of MANNEQUINS) {
    const sourceSlots = value.outfits?.[mannequin];
    if (!sourceSlots || typeof sourceSlots !== 'object') continue;
    const slots = createEmptySlots();
    for (const category of GARMENT_CATEGORIES) {
      slots[category] = sanitizeGarment(sourceSlots[category], category, mannequin);
    }
    if (slots.bottom && slots.skirt) slots.skirt = null;
    state.outfits[mannequin] = slots;
  }
  state.selectedGarmentId = typeof value.selectedGarmentId === 'string' ? value.selectedGarmentId : null;
  if (Number.isFinite(value.preferences?.cameraDistance)) {
    state.preferences.cameraDistance = Math.min(8.5, Math.max(3.2, value.preferences.cameraDistance));
  }
  return state;
}
