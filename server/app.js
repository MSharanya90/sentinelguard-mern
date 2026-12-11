import cors from 'cors';
import express from 'express';
import endpointRoutes from './routes/endpointRoutes.js';
import findingRoutes from './routes/findingRoutes.js';
import { getStats } from './controllers/statsController.js';
import { asyncHandler } from './middleware/asyncHandler.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { httpError } from './utils/httpError.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '100kb', strict: false }));
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method) &&
    (req.body === null || typeof req.body !== 'object' || Array.isArray(req.body))) {
    return next(httpError(400, 'Request body must be a JSON object'));
  }
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

app.use('/api/endpoints', endpointRoutes);
app.use('/api/findings', findingRoutes);
app.get('/api/stats', asyncHandler(getStats));
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
