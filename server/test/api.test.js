import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../app.js';

test('API returns structured errors for invalid IDs, filters, and JSON payloads', async t => {
  const server = app.listen(0);
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise(resolve => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const invalidId = await fetch(`${baseUrl}/api/endpoints/not-an-id`);
  assert.equal(invalidId.status, 400);
  assert.equal((await invalidId.json()).success, false);

  const castableButNotObjectId = await fetch(`${baseUrl}/api/endpoints/123456789012`);
  assert.equal(castableButNotObjectId.status, 400);

  const invalidFilter = await fetch(`${baseUrl}/api/findings?severity=Urgent`);
  assert.equal(invalidFilter.status, 400);
  assert.equal((await invalidFilter.json()).error.message, 'Invalid severity filter');

  const invalidBody = await fetch(`${baseUrl}/api/endpoints`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"name":'
  });
  assert.equal(invalidBody.status, 400);
  assert.equal((await invalidBody.json()).error.message, 'Malformed JSON request body');

  const nullBody = await fetch(`${baseUrl}/api/endpoints`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: 'null'
  });
  assert.equal(nullBody.status, 400);
  assert.equal((await nullBody.json()).error.message, 'Request body must be a JSON object');
});
