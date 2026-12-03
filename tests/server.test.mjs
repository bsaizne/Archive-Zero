import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { createStaticServer } from '../server.mjs';

let server, origin;
test.before(async () => {
  server = createStaticServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});
test.after(async () => { if (server) server.close(); });

test('active public entries remain available and removed legacy routes return 404', async () => {
  for (const path of ['/', '/index.html', '/js/pa-app.js', '/css/pa.css']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  }
  for (const removed of ['/legacy-tabletop.html', '/legacy-cross-section.html', '/legacy-layouts.html']) {
    const response = await fetch(origin + removed);
    assert.equal(response.status, 404, removed);
  }
});

test('private project documents and tests are not publicly served', async () => {
  for (const path of ['/AGENTS.md', '/PRD.md', '/.agent/STATE.md', '/tests/server.test.mjs', '/server.mjs']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404, path);
  }
});

test('encoded traversal and invalid encoding are rejected', async () => {
  for (const path of ['/%2e%2e/AGENTS.md', '/css/%2e%2e/%2e%2e/AGENTS.md', '/%E0%A4%A']) {
    const response = await fetch(origin + path);
    assert.ok([400,403,404].includes(response.status), path);
  }
});

test('method and host restrictions are enforced', async () => {
  const post = await fetch(origin + '/', { method:'POST' });
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
  const hostStatus = await new Promise((resolve, reject) => {
    const request = http.request(origin + '/', { headers:{ Host:'evil.example' } }, (response) => {
      response.resume();
      resolve(response.statusCode);
    });
    request.on('error', reject);
    request.end();
  });
  assert.equal(hostStatus, 421);
});

test('HEAD and ETag revalidation avoid response bodies', async () => {
  const head = await fetch(origin + '/js/pa-world.js', { method:'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.ok(Number(head.headers.get('content-length')) > 0);
  const first = await fetch(origin + '/js/pa-world.js');
  const etag = first.headers.get('etag');
  assert.ok(etag);
  const cached = await fetch(origin + '/js/pa-world.js', { headers:{ 'If-None-Match':etag } });
  assert.equal(cached.status, 304);
  assert.equal(await cached.text(), '');
});
