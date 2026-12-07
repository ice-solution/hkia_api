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
      required: true,
      unique: true,
      index: true,
    },
    from: {
      type: String,
      required: true,
      trim: true,
    },
    to: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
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
      enum: [1, 2, 3],
      required: true,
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
  },
  { timestamps: true }
);

module.exports = model('Session', sessionSchema);
