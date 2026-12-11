import Endpoint from '../models/Endpoint.js';
import Finding from '../models/Finding.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { probeUrl } from '../services/safeProbe.js';
import { httpError } from '../utils/httpError.js';
import { searchPattern } from '../utils/searchPattern.js';

const endpointFields = ['name', 'baseUrl', 'method', 'environment', 'owner', 'authType'];

function pick(source, fields) {
  return Object.fromEntries(fields
    .filter(field => Object.hasOwn(source, field))
    .map(field => [field, source[field]]));
}

export const listEndpoints = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.environment) filter.environment = req.query.environment;
  if (req.query.search) {
    const search = searchPattern(req.query.search);
    filter.$or = [
      { name: search },
      { baseUrl: search },
      { owner: search }
    ];
  }

  const endpoints = await Endpoint.find(filter).sort({ updatedAt: -1 });
  res.json({ success: true, data: endpoints });
});

export const createEndpoint = asyncHandler(async (req, res) => {
  const endpoint = await Endpoint.create(pick(req.body, endpointFields));
  res.status(201).json({ success: true, data: endpoint });
});

export const getEndpoint = asyncHandler(async (req, res) => {
  const endpoint = await Endpoint.findById(req.params.id);
  if (!endpoint) throw httpError(404, 'Endpoint not found');
  res.json({ success: true, data: endpoint });
});

export const updateEndpoint = asyncHandler(async (req, res) => {
  const endpoint = await Endpoint.findByIdAndUpdate(
    req.params.id,
    pick(req.body, endpointFields),
    { new: true, runValidators: true }
  );
  if (!endpoint) throw httpError(404, 'Endpoint not found');
  res.json({ success: true, data: endpoint });
});

export const deleteEndpoint = asyncHandler(async (req, res) => {
  const endpoint = await Endpoint.findByIdAndDelete(req.params.id);
  if (!endpoint) throw httpError(404, 'Endpoint not found');
  await Finding.deleteMany({ endpointId: endpoint._id });
  res.json({ success: true, data: { id: endpoint.id } });
});

export const probeEndpoint = asyncHandler(async (req, res) => {
  const endpoint = await Endpoint.findById(req.params.id);
  if (!endpoint) throw httpError(404, 'Endpoint not found');

  const result = await probeUrl(endpoint.baseUrl);
  endpoint.lastCheckedAt = new Date();
  endpoint.lastStatusCode = result.statusCode;
  endpoint.latencyMs = result.latencyMs;
  await endpoint.save();

  for (const header of result.missingHeaders) {
    const title = `Missing ${header} security header`;
    await Finding.updateOne(
      { endpointId: endpoint._id, title, status: { $ne: 'Resolved' } },
      {
        $setOnInsert: {
          endpointId: endpoint._id,
          title,
          severity: 'Medium',
          category: 'Missing Security Headers',
          owaspCategory: 'Security Misconfiguration',
          status: 'Open',
          remediation: `Configure the ${header} response header for this endpoint.`
        }
      },
      { upsert: true, runValidators: true }
    );
  }

  res.json({ success: true, data: { endpoint, probe: result } });
});
