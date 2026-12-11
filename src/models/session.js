const { Schema, model } = require('mongoose');

const sessionSchema = new Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    // Start 時唔寫呢個 field；Commit 先生成。
    // unique + partialFilter：只對真正有字串嘅 referenceNo 做唯一約束。
    referenceNo: {
      type: String,
      uppercase: true,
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
