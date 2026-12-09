const { Schema, model } = require('mongoose');

const sessionSchema = new Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    referenceNo: {
      type: String,
      default: null,
      uppercase: true,
      unique: true,
      sparse: true,
      index: true,
    },
    from: {
      type: String,
      default: null,
      trim: true,
    },
    to: {
      type: String,
      default: null,
      trim: true,
    },
    message: {
      type: String,
      default: null,
      trim: true,
    },
    lang: {
      type: String,
      default: 'zh',
      trim: true,
    },
    designDateTime: {
      type: Date,
      required: true,
      default: Date.now,
    },
    scentSelected: {
      type: Number,
      default: null,
      validate: {
        validator: (value) => value === null || value === undefined || [1, 2, 3].includes(value),
        message: 'scentSelected 僅能為 1、2、3',
      },
    },
    designStatus: {
      type: String,
      enum: ['incomplete', 'completed'],
      default: 'incomplete',
    },
    deviceId: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    imageUrl: {
      type: String,
      default: null,
      trim: true,
    },
    printData: {
      type: Schema.Types.Mixed,
      default: null,
    },
    printStatus: {
      type: String,
      enum: ['pending', 'printed', 'failed', null],
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = model('Session', sessionSchema);
