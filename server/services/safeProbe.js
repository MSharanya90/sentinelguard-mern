import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { performance } from 'node:perf_hooks';
import { httpError } from '../utils/httpError.js';

const REQUIRED_HEADERS = [
  'strict-transport-security',
  'x-content-type-options',
  'x-frame-options'
];

function ipv4Number(address) {
  return address.split('.').reduce((result, part) => (result * 256) + Number(part), 0);
}

function inIpv4Range(address, network, prefix) {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (ipv4Number(address) & mask) === (ipv4Number(network) & mask);
}

function expandIpv6(address) {
  const mapped = address.toLowerCase().split('%')[0];
  const halves = mapped.split('::');
  const left = halves[0] ? halves[0].split(':') : [];
  let right = halves.length > 1 && halves[1] ? halves[1].split(':') : [];

  if (right.length && right[right.length - 1].includes('.')) {
    const bytes = right.pop().split('.').map(Number);
    right.push(((bytes[0] << 8) | bytes[1]).toString(16));
    right.push(((bytes[2] << 8) | bytes[3]).toString(16));
  }
  if (left.length && left[left.length - 1].includes('.')) {
    const bytes = left.pop().split('.').map(Number);
    left.push(((bytes[0] << 8) | bytes[1]).toString(16));
    left.push(((bytes[2] << 8) | bytes[3]).toString(16));
  }

  const missing = 8 - left.length - right.length;
  return [...left, ...Array(Math.max(0, missing)).fill('0'), ...right]
    .map(part => parseInt(part || '0', 16));
}

function inIpv6Range(address, network, prefix) {
  const value = expandIpv6(address);
  const base = expandIpv6(network);
  const wholeWords = Math.floor(prefix / 16);
  const remainingBits = prefix % 16;

  for (let index = 0; index < wholeWords; index += 1) {
    if (value[index] !== base[index]) return false;
  }
  if (!remainingBits) return true;
  const mask = (0xffff << (16 - remainingBits)) & 0xffff;
  return (value[wholeWords] & mask) === (base[wholeWords] & mask);
}

export function isPublicAddress(address) {
  const family = net.isIP(address);
  if (family === 4) {
    const blockedRanges = [
      ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10],
      ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
      ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24],
      ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
      ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]
    ];
    return !blockedRanges.some(([network, prefix]) => inIpv4Range(address, network, prefix));
  }

  if (family === 6) {
    const blockedRanges = [
      ['::', 128], ['::1', 128], ['::ffff:0:0', 96], ['64:ff9b::', 96],
      ['64:ff9b:1::', 48], ['100::', 64], ['2001::', 23],
      ['2001:db8::', 32], ['2002::', 16],
      ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]
    ];
    if (!inIpv6Range(address, '2000::', 3) ||
      blockedRanges.some(([network, prefix]) => inIpv6Range(address, network, prefix))) {
      return false;
    }

    if (inIpv6Range(address, '::ffff:0:0', 96)) {
      const words = expandIpv6(address);
      return isPublicAddress(`${words[6] >> 8}.${words[6] & 255}.${words[7] >> 8}.${words[7] & 255}`);
    }
    return true;
  }

  return false;
}

export async function resolvePublicTarget(hostname) {
  const family = net.isIP(hostname);
  let addresses;
  try {
    addresses = family
      ? [{ address: hostname, family }]
      : await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw httpError(400, 'Endpoint hostname could not be resolved');
  }

  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw httpError(400, 'Probe target resolves to a private or reserved address');
  }

  return addresses[0];
}

function requestOnce(url, method, address, timeoutMs) {
  const transport = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const request = transport.request(url, {
      method,
      agent: false,
      lookup(hostname, options, callback) {
        callback(null, address.address, address.family);
      },
      timeout: timeoutMs,
      headers: { 'User-Agent': 'SentinelGuard-Health-Probe/1.0' }
    }, response => {
      response.resume();
      resolve({ statusCode: response.statusCode || 0, headers: response.headers });
    });

    request.setTimeout(timeoutMs, () => {
      request.destroy(httpError(504, 'Probe timed out'));
    });
    request.once('error', reject);
    request.end();
  });
}

export async function probeUrl(target, { timeoutMs = 5000 } = {}) {
  let url;
  try {
    url = new URL(target);
  } catch {
    throw httpError(400, 'Probe target must be a valid HTTP or HTTPS URL');
  }

  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw httpError(400, 'Probe target must be a credential-free HTTP or HTTPS URL');
  }

  const address = await resolvePublicTarget(url.hostname.replace(/^\[|\]$/g, ''));
  const startedAt = performance.now();
  let response = await requestOnce(url, 'HEAD', address, timeoutMs);

  if (response.statusCode === 405 || response.statusCode === 501) {
    response = await requestOnce(url, 'GET', address, timeoutMs);
  }

  const missingHeaders = REQUIRED_HEADERS.filter(header => !response.headers[header]);
  return {
    statusCode: response.statusCode,
    latencyMs: Math.round(performance.now() - startedAt),
    missingHeaders
  };
}
