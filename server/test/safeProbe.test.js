import test from 'node:test';
import assert from 'node:assert/strict';
import { isPublicAddress, probeUrl, resolvePublicTarget } from '../services/safeProbe.js';

test('public address validation rejects private, local, and reserved ranges', () => {
  for (const address of [
    '0.1.2.3', '10.0.0.1', '100.64.0.1', '127.0.0.1', '169.254.1.1',
    '172.20.1.1', '192.168.1.1', '198.18.0.1', '224.0.0.1', '255.255.255.255',
    '::', '::1', 'fc00::1', 'fe80::1', 'ff02::1', '2001:db8::1',
    '::ffff:127.0.0.1', '2001:db8::1', '2001:0::1'
  ]) {
    assert.equal(isPublicAddress(address), false, `${address} should not be probeable`);
  }

  assert.equal(isPublicAddress('8.8.8.8'), true);
  assert.equal(isPublicAddress('2001:4860:4860::8888'), true);
});

test('DNS names resolving to loopback are rejected before a connection is attempted', async () => {
  await assert.rejects(resolvePublicTarget('localhost'), {
    statusCode: 400,
    message: 'Probe target resolves to a private or reserved address'
  });
  await assert.rejects(probeUrl('http://127.0.0.1:5000'), {
    statusCode: 400,
    message: 'Probe target resolves to a private or reserved address'
  });
});

test('probe rejects non-HTTP schemes and credentials', async () => {
  await assert.rejects(probeUrl('file:///etc/passwd'), { statusCode: 400 });
  await assert.rejects(probeUrl('http://user:pass@example.com'), { statusCode: 400 });
});
