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
