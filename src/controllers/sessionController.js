const crypto = require('crypto');
const Session = require('../models/session');
const { formatHktIso, generateReferenceNo } = require('../utils/time');
const { emitPrintJob } = require('../services/printerHub');

const ALLOWED_SCENTS = [1, 2, 3];

const buildShareUrl = (sessionId) => {
  const domain = process.env.DOMAIN || 'http://localhost:3000';
  return `${domain}/?session_id=${sessionId}`;
};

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
  print_status: session.printStatus,
  device_id: session.deviceId,
  location: session.location,
  image_url: session.imageUrl,
  print_data: session.printData,
});

const parsePrintData = (raw) => {
  if (typeof raw === 'undefined' || raw === null || raw === '') {
    return { error: 'print_data 為必填參數' };
  }

  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return { value: raw };
  }

  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return { error: 'print_data 必須為 JSON object' };
      }
      return { value: parsed };
    } catch (_error) {
      return { error: 'print_data 必須為有效 JSON object' };
    }
  }

  return { error: 'print_data 必須為 JSON object' };
};

const assignUniqueReferenceNo = async (session) => {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const referenceNo = generateReferenceNo();
    session.referenceNo = referenceNo;
    try {
      await session.save();
      return referenceNo;
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.referenceNo) {
        continue;
      }
      throw error;
    }
  }
  return null;
};

/** 遊戲開始：只收 device_id + location，建立 incomplete session */
const startSession = async (req, res, next) => {
  try {
    const { device_id: deviceId, location, lang } = req.body;

    if (!deviceId || !location) {
      return res.status(400).json({ message: 'device_id、location 為必填參數' });
    }

    const sessionId = crypto.randomUUID().replace(/-/g, '');
    const session = await Session.create({
      sessionId,
      deviceId,
      location,
      lang: lang || 'zh',
      designDateTime: new Date(),
      designStatus: 'incomplete',
      referenceNo: null,
    });

    return res.status(201).json({
      session_id: session.sessionId,
      reference_no: session.referenceNo,
      design_status: session.designStatus,
      device_id: session.deviceId,
      location: session.location,
      design_date_time: formatHktIso(session.designDateTime),
      share_url: buildShareUrl(session.sessionId),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * 最終提交：帶 start 時的 session_id + 其餘欄位 + 圖片
 * 成功後自動 design_status = completed，並生成 6 位大寫 reference_no
 */
const commitSession = async (req, res, next) => {
  try {
    const {
      session_id: sessionId,
      from,
      to,
      message,
      lang,
      scent_selected: scentSelected,
      print_data: printDataRaw,
    } = req.body;

    if (!sessionId) {
      return res.status(400).json({ message: 'session_id 為必填參數' });
    }

    if (!from || !to || typeof message === 'undefined' || message === null || message === '') {
      return res.status(400).json({ message: 'from、to、message 為必填參數' });
    }

    if (typeof scentSelected === 'undefined' || scentSelected === null || scentSelected === '') {
      return res.status(400).json({ message: 'scent_selected 為必填參數' });
    }

    const numericScent = Number(scentSelected);
    if (!ALLOWED_SCENTS.includes(numericScent)) {
      return res.status(400).json({ message: 'scent_selected 僅能為 1、2、3 其中之一' });
    }

    const printDataResult = parsePrintData(printDataRaw);
    if (printDataResult.error) {
      return res.status(400).json({ message: printDataResult.error });
    }

    if (!req.file) {
      return res.status(400).json({ message: '請上傳圖片檔案（欄位名稱：image）' });
    }

    const session = await Session.findOne({ sessionId });
    if (!session) {
      return res.status(404).json({ message: '找不到對應 session，請先呼叫 /sessions/start' });
    }

    if (session.designStatus === 'completed') {
      return res.status(409).json({ message: '此 session 已經完成提交' });
    }

    const domain = process.env.DOMAIN || 'http://localhost:3000';
    const imageUrl = `${domain}/uploads/${req.file.filename}`;

    session.from = from;
    session.to = to;
    session.message = String(message);
    session.lang = lang || session.lang || 'zh';
    session.scentSelected = numericScent;
    session.printData = printDataResult.value;
    session.imageUrl = imageUrl;
    session.designStatus = 'completed';
    session.printStatus = 'pending';

    const referenceNo = await assignUniqueReferenceNo(session);
    if (!referenceNo) {
      return res.status(500).json({ message: '無法產生唯一 Reference No.，請再試一次' });
    }

    const payload = toSessionResponse(session);
    emitPrintJob(session.location, payload);

    return res.status(200).json({
      ...payload,
      share_url: buildShareUrl(session.sessionId),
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

module.exports = {
  startSession,
  commitSession,
  getSession,
  toSessionResponse,
};
