import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const garmentDirectory = new URL('../assets/garments/', import.meta.url);

test('內建 SVG 單品具備 WebGL 紋理所需的固有尺寸', async () => {
  const files = (await readdir(garmentDirectory)).filter((name) => name.endsWith('.svg'));
  assert.equal(files.length, 8);

  for (const file of files) {
    const source = await readFile(new URL(file, garmentDirectory), 'utf8');
    const root = source.match(/^<svg\b[^>]*>/)?.[0] ?? '';
    assert.match(root, /\bwidth="400"/, `${file} 缺少 width`);
    assert.match(root, /\bheight="600"/, `${file} 缺少 height`);
    assert.match(root, /\bviewBox="0 0 400 600"/, `${file} 缺少 viewBox`);
  }
});
