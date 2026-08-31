import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { createStaticServer } from '../scripts/serve.mjs';

async function startFixture(t) {
  const parent = await mkdtemp(path.join(tmpdir(), 'mawari-'));
  const root = path.join(parent, 'public');
  await mkdir(root);
  await writeFile(path.join(root, 'index.html'), '<h1>Mawari</h1>');
  await writeFile(path.join(root, 'app.js'), 'export const ready = true;');
  await writeFile(path.join(parent, 'private.txt'), 'private');
  const server = createStaticServer({ root });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const { port } = server.address();
  return `http://127.0.0.1:${port}`;
}

test('靜態伺服器回傳首頁與正確 MIME', async (t) => {
  const baseUrl = await startFixture(t);

  const htmlResponse = await fetch(`${baseUrl}/`);
  const jsResponse = await fetch(`${baseUrl}/app.js`);

  assert.equal(htmlResponse.status, 200);
  assert.match(htmlResponse.headers.get('content-type'), /text\/html/);
  assert.equal(await htmlResponse.text(), '<h1>Mawari</h1>');
  assert.match(jsResponse.headers.get('content-type'), /text\/javascript/);
  assert.equal(jsResponse.headers.get('x-content-type-options'), 'nosniff');
});

test('靜態伺服器拒絕編碼後的路徑穿越', async (t) => {
  const baseUrl = await startFixture(t);

  const response = await fetch(`${baseUrl}/..%2Fprivate.txt`);

  assert.equal(response.status, 403);
  assert.notEqual(await response.text(), 'private');
});

test('不存在的檔案回傳 404', async (t) => {
  const baseUrl = await startFixture(t);

  const response = await fetch(`${baseUrl}/missing.css`);

  assert.equal(response.status, 404);
});
