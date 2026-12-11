import mongoose from 'mongoose';

const endpointSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Endpoint name is required'],
    trim: true,
    maxlength: 120
  },
  baseUrl: {
    type: String,
    required: [true, 'Endpoint URL is required'],
    trim: true,
    validate: {
      validator(value) {
        try {
          const url = new URL(value);
          return ['http:', 'https:'].includes(url.protocol);
        } catch {
          return false;
        }
      },
      message: 'Endpoint URL must be a valid HTTP or HTTPS URL'
    }
  },
  method: {
    type: String,
    enum: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    default: 'GET'
  },
  environment: {
    type: String,
    enum: ['prod', 'staging', 'dev'],
    default: 'dev'
  },
  owner: {
    type: String,
    trim: true,
    maxlength: 120
  },
  authType: {
    type: String,
    trim: true,
    default: 'None',
    maxlength: 80
  },
  lastCheckedAt: Date,
  lastStatusCode: Number,
  latencyMs: Number
}, { timestamps: true });

export default mongoose.model('Endpoint', endpointSchema);
