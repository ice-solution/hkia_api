const crypto = require('crypto');
const Session = require('../models/session');
const { formatHktIso, generateReferenceNo } = require('../utils/time');

const ALLOWED_SCENTS = [1, 2, 3];
const ALLOWED_STATUS = ['incomplete', 'completed'];

const toSessionResponse = (session) => ({
  session_id: session.sessionId,
  reference_no: session.referenceNo,
  from: session.from,
  to: session.to,
  message: session.message,
  lang: session.lang,
  design_date_time: formatHktIso(session.designDateTime),
  scent_selected: session.scentSelected,
  design_status: session.designStatus,
  device_id: session.deviceId,
  location: session.location,
  image_url: session.imageUrl,
  print_data: session.printData,
});

const createSession = async (req, res, next) => {
  try {
    const {
      from,
      to,
      message,
      lang,
      scent_selected: scentSelected,
      device_id: deviceId,
      location,
      design_status: designStatus,
      print_data: printData,
    } = req.body;

    if (!from || !to || typeof message === 'undefined' || message === null || message === '') {
      return res.status(400).json({
        message: 'from、to、message 為必填參數',
      });
    }

    if (typeof scentSelected === 'undefined' || scentSelected === null || scentSelected === '') {
      return res.status(400).json({ message: 'scent_selected 為必填參數' });
    }

    if (!deviceId || !location) {
      return res.status(400).json({ message: 'device_id、location 為必填參數' });
    }

    if (typeof printData === 'undefined' || printData === null) {
      return res.status(400).json({ message: 'print_data 為必填參數' });
    }

    if (typeof printData !== 'object' || Array.isArray(printData)) {
      return res.status(400).json({ message: 'print_data 必須為 JSON object' });
    }

    const numericScent = Number(scentSelected);
    if (!ALLOWED_SCENTS.includes(numericScent)) {
      return res.status(400).json({
        message: 'scent_selected 僅能為 1、2、3 其中之一',
      });
    }

    const status = designStatus || 'incomplete';
    if (!ALLOWED_STATUS.includes(status)) {
      return res.status(400).json({
        message: 'design_status 僅能為 incomplete 或 completed',
      });
    }

    const sessionId = crypto.randomUUID().replace(/-/g, '');
    const sessionLang = lang || 'zh';
    const domain = process.env.DOMAIN || 'http://localhost:3000';
    const shareUrl = `${domain}/?session_id=${sessionId}`;

    let referenceNo;
    let session;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      referenceNo = generateReferenceNo();
      try {
        session = await Session.create({
          sessionId,
          referenceNo,
          from,
          to,
          message: String(message),
          lang: sessionLang,
          designDateTime: new Date(),
          scentSelected: numericScent,
          designStatus: status,
          deviceId,
          location,
          printData,
        });
        break;
      } catch (error) {
        if (error.code === 11000 && error.keyPattern?.referenceNo) {
          continue;
        }
        throw error;
      }
    }

    if (!session) {
      return res.status(500).json({ message: '無法產生唯一 Reference No.，請再試一次' });
    }

    return res.status(201).json({
      ...toSessionResponse(session),
      share_url: shareUrl,
    });
  } catch (error) {
    return next(error);
  }
};

const getSession = async (req, res, next) => {
  try {
    const { session_id: sessionId } = req.query;
    if (!sessionId) {
      return res.status(400).json({ message: 'session_id 為必填 query 參數' });
    }

    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: '找不到對應 session' });
    }

    return res.status(200).json(toSessionResponse(session));
  } catch (error) {
    return next(error);
  }
};

const updateDesignStatus = async (req, res, next) => {
  try {
    const { session_id: sessionId, design_status: designStatus } = req.body;

    if (!sessionId) {
      return res.status(400).json({ message: 'session_id 為必填參數' });
    }

    if (!designStatus || !ALLOWED_STATUS.includes(designStatus)) {
      return res.status(400).json({
        message: 'design_status 僅能為 incomplete 或 completed',
      });
    }

    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: '找不到對應 session' });
    }

    session.designStatus = designStatus;
    await session.save();

    return res.status(200).json(toSessionResponse(session));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createSession,
  getSession,
  updateDesignStatus,
  toSessionResponse,
};
