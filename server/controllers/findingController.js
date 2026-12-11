import Endpoint from '../models/Endpoint.js';
import Finding from '../models/Finding.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { httpError } from '../utils/httpError.js';
import { searchPattern } from '../utils/searchPattern.js';

const findingFields = [
  'endpointId', 'title', 'severity', 'category', 'owaspCategory',
  'status', 'remediation', 'remediationNotes'
];

function pick(source, fields) {
  return Object.fromEntries(fields
    .filter(field => Object.hasOwn(source, field))
    .map(field => [field, source[field]]));
}

export const listFindings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.severity) filter.severity = req.query.severity;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.endpointId) filter.endpointId = req.query.endpointId;
  if (req.query.search) {
    const search = searchPattern(req.query.search);
    filter.$or = [
      { title: search },
      { category: search },
      { owaspCategory: search },
      { remediation: search }
    ];
  }

  const findings = await Finding.find(filter)
    .populate('endpointId', 'name baseUrl environment')
    .sort({ updatedAt: -1 });
  res.json({ success: true, data: findings });
});

export const createFinding = asyncHandler(async (req, res) => {
  const payload = pick(req.body, findingFields);
  const endpoint = await Endpoint.exists({ _id: payload.endpointId });
  if (!endpoint) throw httpError(400, 'Finding endpoint does not exist');
  const finding = await Finding.create(payload);
  res.status(201).json({ success: true, data: finding });
});

export const getFinding = asyncHandler(async (req, res) => {
  const finding = await Finding.findById(req.params.id).populate('endpointId', 'name baseUrl');
  if (!finding) throw httpError(404, 'Finding not found');
  res.json({ success: true, data: finding });
});

export const updateFinding = asyncHandler(async (req, res) => {
  const payload = pick(req.body, findingFields);
  if (payload.endpointId && !await Endpoint.exists({ _id: payload.endpointId })) {
    throw httpError(400, 'Finding endpoint does not exist');
  }
  const finding = await Finding.findByIdAndUpdate(
    req.params.id,
    payload,
    { new: true, runValidators: true }
  );
  if (!finding) throw httpError(404, 'Finding not found');
  res.json({ success: true, data: finding });
});

export const deleteFinding = asyncHandler(async (req, res) => {
  const finding = await Finding.findByIdAndDelete(req.params.id);
  if (!finding) throw httpError(404, 'Finding not found');
  res.json({ success: true, data: { id: finding.id } });
});
