import * as THREE from 'three';
import { sculpt } from './forms.js';

const ANCHORS = Object.freeze({
  woman: Object.freeze({
    headwear: { position: [0, 2.98, 0.36], size: [0.92, 0.62], curve: 0.07 },
    top: { position: [0, 1.92, 0.7], size: [1.36, 1.24], curve: 0.19 },
    bottom: { position: [0, 0.76, 0.49], size: [1.08, 1.42], curve: 0.15 },
    skirt: { position: [0, 1.02, 0.49], size: [1.35, 1.32], curve: 0.18 }
  }),
  man: Object.freeze({
    headwear: { position: [0, 3.02, 0.37], size: [0.98, 0.66], curve: 0.08 },
    top: { position: [0, 1.94, 0.7], size: [1.52, 1.3], curve: 0.21 },
    bottom: { position: [0, 0.77, 0.49], size: [1.18, 1.46], curve: 0.16 },
    skirt: { position: [0, 1.02, 0.49], size: [1.42, 1.34], curve: 0.19 }
  })
});

export function createMannequin(type = 'woman') {
  if (!Object.hasOwn(ANCHORS,type)) throw new RangeError('模特類型必須是 woman 或 man。');
  const group = new THREE.Group();
  group.name = 'mannequin-' + type;
  sculpt(group,type === 'man');
  const anchors = structuredClone(ANCHORS[type]);
  for (const anchor of Object.values(anchors)) anchor.type = type;

  return {
    group,
    anchors,
    dispose() {
      group.traverse((object) => {
        if (!object.isMesh) return;
        object.geometry?.dispose();
        if (Array.isArray(object.material)) object.material.forEach((item) => item.dispose());
        else object.material?.dispose();
      });
      group.clear();
    }
  };
}
