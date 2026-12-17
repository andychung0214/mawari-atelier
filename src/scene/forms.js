import * as T from 'three';

// Each horizontal section is [height, half-width, half-depth, centre X, centre Z].
export function tools(group) {
  function add(geometry, color, metalness = 0) {
    const material = new T.MeshStandardMaterial({
      color,
      metalness,
      roughness: metalness ? 0.32 : 0.79,
      side: T.DoubleSide,
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  function oval(color, x, y, z, w, h, d, angle = 0, metal = 0) {
    const mesh = add(new T.SphereGeometry(1, 32, 20), color, metal);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.rotation.z = angle;
    return mesh;
  }

  function form(color, rows, folds = 0, amount = 0.01) {
    const vertices = [],
      indices = [];
    const count = folds ? 128 : 64;
    const curves = [1, 2, 3, 4].map(
      (k) =>
        new T.SplineCurve(rows.map((row, i) => new T.Vector2(i, row[k] ?? 0))),
    );
    const levels = (rows.length - 1) * 5;
    for (let i = 0; i <= levels; i++) {
      const t = i / levels;
      const [w, d, x, z] = curves.map((c) => c.getPoint(t).y);
      const h = T.MathUtils.lerp(rows[0][0], rows.at(-1)[0], t);
      const j = Math.min(rows.length - 2, Math.floor(t * (rows.length - 1)));
      const y = T.MathUtils.lerp(
        rows[j][0],
        rows[j + 1][0],
        t * (rows.length - 1) - j,
      );
      for (let k = 0; k < count; k++) {
        const a = (k * 2 * Math.PI) / count;
        const ripple = folds
          ? amount *
            (0.75 * Math.sin(folds * a + 0.45 * Math.sin(8 * h)) +
              0.25 * Math.sin(7 * a + 12 * h))
          : 0;
        vertices.push(
          x + (w + ripple) * Math.sin(a),
          y,
          z + (d + ripple) * Math.cos(a),
        );
        if (i) {
          const p = i * count + k,
            q = i * count + ((k + 1) % count);
          indices.push(p - count, q - count, p, p, q - count, q);
        }
      }
    }
    const last = levels * count;
    for (let i = 1; i < count - 1; i++)
      indices.push(0, i + 1, i, last, last + i, last + i + 1);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return add(geo, color);
  }
  function cord(color, points, r = 0.005, metal = 0) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    return add(new T.TubeGeometry(path, 32, r, 8), color, metal);
  }
  return { form, oval, cord };
}

export function sculpt(group, male) {
  const { form, oval, cord } = tools(group);
  const skin = 0xcab39b,
    leather = 0x281f1c,
    gold = 0xbf9051;
  const shoulder = male ? 0.356 : 0.303;
  form(skin, [
    [1.29, 0.14, 0.11],
    [1.43, 0.284, 0.187],
    [1.59, 0.273, 0.179],
    [1.8, male ? 0.243 : 0.19, 0.14],
    [2.02, male ? 0.284 : 0.234, 0.167],
    [2.19, male ? 0.317 : 0.258, 0.18, 0, 0.013],
    [2.33, shoulder, 0.145],
    [2.4, shoulder * 0.84, 0.114],
    [2.46, 0.137, 0.099],
    [2.52, 0.087, 0.091],
    [2.68, 0.094, 0.096],
  ]);
  form(skin, [
    [2.565, 0.047, 0.061, 0, 0.085],
    [2.61, 0.101, 0.112, 0, 0.047],
    [2.69, 0.137, 0.146, 0, 0.02],
    [2.77, 0.151, 0.17],
    [2.87, 0.148, 0.171],
    [2.96, 0.11, 0.13],
    [3, 0.024, 0.03],
  ]);
  oval(skin, 0, 2.735, 0.163, 0.022, 0.061, 0.028);
  oval(skin, 0, 2.699, 0.18, 0.025, 0.019, 0.023);
  cord(
    0x956e5b,
    [
      [-0.037, 2.65, 0.162],
      [0, 2.647, 0.169],
      [0.037, 2.65, 0.162],
    ],
    0.003,
  );
  for (const s of [-1, 1]) {
    oval(skin, s * 0.146, 2.731, 0, 0.022, 0.047, 0.031);
    cord(
      0x755443,
      [
        [s * 0.029, 2.765, 0.168],
        [s * 0.063, 2.762, 0.156],
        [s * 0.092, 2.77, 0.136],
      ],
      0.004,
    );
    cord(
      0x705345,
      [
        [s * 0.028, 2.804, 0.17],
        [s * 0.067, 2.817, 0.154],
        [s * 0.101, 2.806, 0.129],
      ],
      0.006,
    );
    oval(gold, s * 0.154, 2.685, 0.02, 0.012, 0.015, 0.012, 0, 0.7);
    const a = s * shoulder;
    form(skin, [
      [1.23, 0.021, 0.026, a + s * 0.095, 0.078],
      [1.34, 0.044, 0.063, a + s * 0.103, 0.067],
      [1.45, 0.043, 0.049, a + s * 0.109, 0.044],
      [1.65, 0.069, 0.076, a + s * 0.095, 0],
      [1.85, 0.066, 0.068, a + s * 0.073, -0.034],
      [2.1, 0.083, 0.092, a + s * 0.036],
      [2.29, 0.095, 0.107, a],
      [2.38, 0.046, 0.065, a - s * 0.017],
    ]);
    for (let i = 0; i < 4; i++)
      oval(
        skin,
        a + s * 0.093,
        1.224 + 0.009 * Math.abs(i - 1),
        0.036 + i * 0.027,
        0.018,
        0.088 - i * 0.005,
        0.014,
        -s * 0.11,
      );
    oval(skin, a + s * 0.077, 1.324, 0.124, 0.024, 0.065, 0.024, -s * 0.26);
    const x = s * 0.15;
    form(skin, [
      [0.073, 0.055, 0.066, x],
      [0.22, 0.052, 0.067, x],
      [0.52, 0.096, 0.105, x, -0.024],
      [0.72, 0.082, 0.087, x, 0.018],
      [0.83, 0.094, 0.105, x, 0.028],
      [1.09, 0.126, 0.131, x],
      [1.37, 0.147, 0.156, x - s * 0.013],
      [1.52, 0.111, 0.119, x - s * 0.012],
    ]);
    form(leather, [
      [0.002, 0.094, 0.2, x, 0.096],
      [0.043, 0.097, 0.203, x, 0.096],
      [0.092, 0.093, 0.192, x, 0.091],
      [0.133, 0.084, 0.132, x, 0.048],
      [0.194, 0.07, 0.082, x],
      [0.218, 0.069, 0.08, x],
    ]);
    form(0x151514, [
      [0, 0.096, 0.203, x, 0.096],
      [0.038, 0.1, 0.208, x, 0.096],
    ]);
    oval(gold, x, 0.121, 0.197, 0.058, 0.009, 0.012, 0, 0.65);
  }
}
