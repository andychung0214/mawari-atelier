export const CATEGORIES = Object.freeze([
  { id: 'headwear', label: '帽子', query: 'fashion hat isolated' },
  { id: 'top', label: '上衣', query: 'fashion top clothing isolated' },
  { id: 'bottom', label: '褲子', query: 'fashion pants isolated' },
  { id: 'skirt', label: '裙子', query: 'fashion skirt isolated' }
]);

export const BUILT_IN_GARMENTS = Object.freeze([
  { id: 'hat-sage', name: '苔庭圓帽', category: 'headwear', source: 'built-in', imageUrl: './assets/garments/hat-sage.svg', palette: '#65766B' },
  { id: 'hat-ink', name: '墨線寬簷帽', category: 'headwear', source: 'built-in', imageUrl: './assets/garments/hat-ink.svg', palette: '#1E2524' },
  { id: 'top-linen', name: '米紙亞麻衫', category: 'top', source: 'built-in', imageUrl: './assets/garments/top-linen.svg', palette: '#E9E3D6' },
  { id: 'top-wine', name: '酒藏短襟', category: 'top', source: 'built-in', imageUrl: './assets/garments/top-wine.svg', palette: '#743F48' },
  { id: 'pants-ink', name: '墨褶寬褲', category: 'bottom', source: 'built-in', imageUrl: './assets/garments/pants-ink.svg', palette: '#29312F' },
  { id: 'pants-sage', name: '青苔直筒褲', category: 'bottom', source: 'built-in', imageUrl: './assets/garments/pants-sage.svg', palette: '#66776B' },
  { id: 'skirt-copper', name: '銅砂長裙', category: 'skirt', source: 'built-in', imageUrl: './assets/garments/skirt-copper.svg', palette: '#A66A45' },
  { id: 'skirt-indigo', name: '藍染裹裙', category: 'skirt', source: 'built-in', imageUrl: './assets/garments/skirt-indigo.svg', palette: '#31485C' }
]);

const TRANSFORM_DEFAULTS = Object.freeze({
  woman: Object.freeze({
    headwear: { x: 0, y: 0.02, scale: 1, rotation: 0, opacity: 1 },
    top: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
    bottom: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
    skirt: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 }
  }),
  man: Object.freeze({
    headwear: { x: 0, y: 0.03, scale: 1.04, rotation: 0, opacity: 1 },
    top: { x: 0, y: 0, scale: 1.08, rotation: 0, opacity: 1 },
    bottom: { x: 0, y: 0, scale: 1.04, rotation: 0, opacity: 1 },
    skirt: { x: 0, y: 0, scale: 1.06, rotation: 0, opacity: 1 }
  })
});

export function getDefaultTransform(category, mannequin = 'woman') {
  const defaults = TRANSFORM_DEFAULTS[mannequin]?.[category];
  if (!defaults) {
    throw new RangeError(`未知的服飾錨點：${mannequin}/${category}`);
  }
  return { ...defaults };
}

export function findBuiltInGarment(id) {
  return BUILT_IN_GARMENTS.find((garment) => garment.id === id) ?? null;
}
