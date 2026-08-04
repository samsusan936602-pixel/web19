import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const readProjectFile = file => readFile(new URL(`../../${file}`, import.meta.url), 'utf8');

test('production entrypoint loads the deployed product catalogue', async () => {
  const source = await readProjectFile('server/src/server.js');
  assert.match(source, /data\/products\.json/);
  assert.match(source, /createCatalogue/);
});

test('Nginx proxies the API and maps /checkout to the embedded checkout page', async () => {
  const source = await readProjectFile('deploy/nginx/dannyarvex.com.conf');
  assert.match(source, /location \/api\//);
  assert.match(source, /proxy_pass http:\/\/127\.0\.0\.1:3000/);
  assert.match(source, /location = \/checkout/);
});

test('systemd service keeps payment secrets outside the deployed release', async () => {
  const source = await readProjectFile('deploy/systemd/dannyarvex-payments.service');
  assert.match(source, /EnvironmentFile=\/etc\/dannyarvex\/payments\.env/);
  assert.match(source, /ReadWritePaths=\/var\/lib\/dannyarvex-payments/);
});
