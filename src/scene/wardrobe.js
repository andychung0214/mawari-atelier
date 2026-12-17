import * as T from 'three';
import { tools } from './forms.js';
import { getDefaultTransform } from '../data/catalog.js';

export function tailor(item, anchor) {
  const mesh = new T.Group();
  const { form, oval, cord } = tools(mesh);
  const male = anchor.type === 'man';
  const c = new T.Color(item.palette);
  const edge = c.clone().multiplyScalar(0.62);
  const trim = 0x372821,
    gold = 0xd6ac67;
  const shoulder = male ? 0.356 : 0.303;
  const pivot = anchor.position[1];
  const defaults = getDefaultTransform(item.category, anchor.type);
  if (item.category === 'headwear') {
    const wide = item.id === 'hat-ink';
    const r = wide ? 0.335 : 0.24;
    form(
      c,
      [
        [2.84, r, 0.98 * r],
        [2.851, r, 0.98 * r],
        [2.883, 0.166, 0.19],
      ],
      12,
      0.003,
    );
    form(c, [
      [2.858, 0.177, 0.196],
      [2.98, 0.165, 0.181],
      [3.044, wide ? 0.151 : 0.117, 0.149],
      [3.06, wide ? 0.12 : 0.04, 0.099],
    ]);
    form(trim, [
      [2.868, 0.18, 0.2],
      [2.916, 0.176, 0.194],
    ]);
    oval(gold, 0.125, 2.892, 0.144, 0.029, 0.018, 0.018, 0, 0.7);
  } else if (item.category === 'top') {
    const jacket = item.id === 'top-wine';
    const waist = male ? 0.292 : 0.263;
    const chest = male ? 0.349 : 0.292;
    const hem = jacket ? 1.68 : 1.595;
    form(
      c,
      [
        [hem, 0.316, 0.227],
        [hem + 0.044, 0.315, 0.225],
        [1.83, waist, 0.197],
        [2.04, chest - 0.02, 0.211],
        [2.2, chest, 0.236, 0, 0.012],
        [2.34, shoulder + 0.032, 0.188],
        [2.403, shoulder * 0.88, 0.15],
        [2.47, 0.116, 0.115],
      ],
      17,
      0.008,
    );
    form(
      edge,
      [
        [hem - 0.004, 0.319, 0.23],
        [hem + 0.017, 0.32, 0.231],
      ],
      17,
      0.005,
    );
    form(c, [
      [2.438, 0.155, 0.139],
      [2.49, 0.113, 0.119],
      [2.531, 0.11, 0.117],
    ]);
    for (const s of [-1, 1]) {
      const x = s * shoulder;
      const end = jacket ? 1.48 : 1.88;
      const offset = jacket ? 0.106 : 0.073;
      form(
        c,
        [
          [end, 0.104, 0.115, x + s * offset, -0.006],
          [end + 0.09, 0.118, 0.129, x + s * offset, -0.01],
          [2.1, 0.112, 0.124, x + s * 0.037],
          [2.302, 0.115, 0.132, x],
          [2.385, 0.074, 0.098, x - s * 0.021],
          [2.402, 0.04, 0.062, x - s * 0.04],
        ],
        11,
        0.007,
      );
      form(edge, [
        [end - 0.015, 0.106, 0.12, x + s * offset],
        [end + 0.034, 0.112, 0.125, x + s * offset],
      ]);
      cord(
        edge,
        [
          [s * 0.09, 2.504, 0.076],
          [s * 0.132, 2.415, 0.139],
          [s * 0.082, 2.319, 0.199],
          [0, 2.226, 0.254],
        ],
        0.022,
      );
      cord(
        edge,
        [
          [s * 0.26, 2.32, -0.13],
          [s * 0.15, 2.29, -0.191],
          [0, 2.28, -0.216],
        ],
        0.004,
      );
    }
    cord(
      edge,
      [
        [0, hem, 0.236],
        [0, 1.83, 0.208],
        [0, 2.04, 0.223],
        [0, 2.23, 0.258],
      ],
      0.011,
    );
    for (const [y, z] of [
      [1.74, 0.227],
      [1.87, 0.218],
      [2, 0.228],
      [2.13, 0.259],
      [2.24, 0.262],
    ])
      oval(gold, 0, y, z, 0.016, 0.016, 0.009, 0, 0.65);
  } else {
    if (item.category === 'bottom') {
      const w = item.id === 'pants-ink' ? 0.151 : 0.117;
      for (const s of [-1, 1]) {
        const x = s * 0.155;
        form(
          c,
          [
            [0.148, w, 0.149, x],
            [0.203, w + 0.004, 0.159, x],
            [0.259, w - 0.006, 0.144, x],
            [0.533, w, 0.15, x, -0.016],
            [0.802, w + 0.003, 0.15, x, 0.022],
            [1.09, 0.15, 0.169, x],
            [1.322, 0.159, 0.186, x - s * 0.007],
            [1.51, 0.149, 0.18, x - s * 0.015],
          ],
          13,
          0.006,
        );
        form(edge, [
          [0.146, w + 0.002, 0.151, x],
          [0.168, w + 0.005, 0.155, x],
        ]);
        cord(
          edge,
          [
            [x, 0.168, 0.158],
            [x, 0.54, 0.143],
            [x, 0.8, 0.18],
            [x, 1.29, 0.194],
          ],
          0.003,
        );
      }
      form(
        c,
        [
          [1.257, 0.178, 0.145],
          [1.36, 0.283, 0.193],
          [1.465, 0.306, 0.21],
          [1.74, 0.257, 0.174],
        ],
        16,
        0.006,
      );
    } else {
      const pleats = item.id === 'skirt-copper';
      const hem = pleats ? 0.306 : 0.568;
      form(
        c,
        [
          [hem, 0.444, 0.335],
          [hem + 0.045, 0.442, 0.33],
          [1.03, 0.359, 0.253],
          [1.44, 0.316, 0.218],
          [1.74, 0.256, 0.176],
        ],
        pleats ? 32 : 12,
        pleats ? 0.018 : 0.009,
      );
      form(
        edge,
        [
          [hem - 0.006, 0.447, 0.338],
          [hem + 0.016, 0.447, 0.338],
        ],
        pleats ? 32 : 12,
        pleats ? 0.018 : 0.009,
      );
      if (!pleats)
        cord(
          edge,
          [
            [0.19, 1.56, 0.193],
            [0.097, 1.17, 0.253],
            [-0.128, hem, 0.335],
          ],
          0.009,
        );
    }
    form(trim, [
      [1.594, 0.323, 0.237],
      [1.674, 0.322, 0.235],
    ]);
    oval(gold, 0, 1.632, 0.24, 0.055, 0.031, 0.01, 0, 0.72);
    oval(trim, 0, 1.632, 0.249, 0.04, 0.021, 0.007);
  }
  for (const child of mesh.children) child.position.y -= pivot;
  function updateTransform(t = defaults) {
    mesh.position.set(
      t.x * anchor.size[0],
      pivot + (t.y - defaults.y) * anchor.size[1],
      0,
    );
    mesh.scale.setScalar(t.scale / defaults.scale);
    mesh.rotation.z = T.MathUtils.degToRad(t.rotation);
    for (const { material } of mesh.children) {
      material.opacity = t.opacity;
      material.transparent = t.opacity < 1;
    }
  }
  updateTransform(item.transform);
  return { mesh, ready: Promise.resolve(mesh), updateTransform };
}
