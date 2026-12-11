import mongoose from 'mongoose';

const findingSchema = new mongoose.Schema({
  endpointId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Endpoint',
    required: [true, 'Finding endpoint is required']
  },
  title: {
    type: String,
    required: [true, 'Finding title is required'],
    trim: true,
    maxlength: 200
  },
  severity: {
    type: String,
    enum: ['Critical', 'High', 'Medium', 'Low'],
    required: [true, 'Finding severity is required']
  },
  category: {
    type: String,
    enum: [
      'BOLA',
      'Missing Security Headers',
      'Rate Limiting',
      'Auth Misconfiguration',
      'Latency',
      'Other'
    ],
    default: 'Other'
  },
  owaspCategory: {
    type: String,
    trim: true,
    maxlength: 120
  },
  status: {
    type: String,
    enum: ['Open', 'Investigating', 'Resolved'],
    default: 'Open'
  },
  remediation: {
    type: String,
    trim: true,
    maxlength: 4000
  },
  remediationNotes: {
    type: String,
    trim: true,
    maxlength: 4000
  }
}, { timestamps: true });

export default mongoose.model('Finding', findingSchema);
