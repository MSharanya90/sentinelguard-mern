import test from 'node:test';
import assert from 'node:assert/strict';
import Endpoint from '../models/Endpoint.js';
import Finding from '../models/Finding.js';

test('endpoint schema accepts HTTP URLs and rejects unsupported protocols and enums', () => {
  const valid = new Endpoint({ name: 'Public API', baseUrl: 'https://example.com/v1' });
  assert.equal(valid.validateSync(), undefined);
  assert.ok(new Endpoint({ name: 'Bad URL', baseUrl: 'file:///secret' }).validateSync().errors.baseUrl);
  assert.ok(new Endpoint({
    name: 'Bad environment',
    baseUrl: 'https://example.com',
    environment: 'production'
  }).validateSync().errors.environment);
});

test('finding schema enforces required endpoint, severity, and allowed status', () => {
  const invalid = new Finding({ title: 'Broken authorization', severity: 'Urgent', status: 'Closed' });
  const errors = invalid.validateSync().errors;
  assert.ok(errors.endpointId);
  assert.ok(errors.severity);
  assert.ok(errors.status);
});
