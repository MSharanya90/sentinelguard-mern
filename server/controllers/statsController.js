import Endpoint from '../models/Endpoint.js';
import Finding from '../models/Finding.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

export const getStats = asyncHandler(async (req, res) => {
  const [totalEndpoints, openCriticalHigh, totalFindings, resolvedFindings] = await Promise.all([
    Endpoint.countDocuments(),
    Finding.countDocuments({ severity: { $in: ['Critical', 'High'] }, status: { $ne: 'Resolved' } }),
    Finding.countDocuments(),
    Finding.countDocuments({ status: 'Resolved' })
  ]);
  const resolutionRate = totalFindings
    ? Math.round((resolvedFindings / totalFindings) * 100)
    : 0;

  res.json({
    success: true,
    data: { totalEndpoints, openCriticalHigh, resolutionRate, totalFindings, resolvedFindings }
  });
});
